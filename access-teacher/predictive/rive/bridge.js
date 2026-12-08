// WIDA Data Studio Rive bridge: the one way a graphic is mounted on this page (docs/rive-pipeline.md).
//
// Rive is presentation only. Every number written here was computed by the studio engine; this module only
// copies values into a file's view model. Any failure leaves the DOM version in place, logs one console.debug
// line and never throws into the app.
//
// Why not mountRiveAsset(): the studio needs the full canvas runtime (layouts, semantics, lists), keeps its
// graphics under reduced motion (each file has a still path driven by prefersReducedMotion) and re-renders its
// whole panel on every change, so instances are swept by DOM connection.
import { riveEnabled } from "/assets/rive/rive-stage.js";
import { onPrefs, readPrefs } from "./prefs.js";

export const RUNTIME_DIR = "/assets/vendor/rive-canvas-2.58.0/";
export const WASM_URL = `${RUNTIME_DIR}rive.wasm`;
const MANIFEST_URL = "/assets/rive/manifest.json";
const TIMEOUT_MS = 8000;

const handles = new Set();
const files = new Map();
let runtimePromise = null;
let manifestPromise = null;

export const riveOn = () => riveEnabled() && !readPrefs().lowData;

function preload(href, as) {
  if (document.querySelector(`link[rel="preload"][href="${href}"]`)) return;
  const l = Object.assign(document.createElement("link"), { rel: "preload", href, as });
  l.crossOrigin = "anonymous";
  document.head.append(l);
}

/** The self-hosted runtime, loaded and warmed once. */
export function loadRuntime() {
  runtimePromise ||= new Promise((resolve, reject) => {
    preload(WASM_URL, "fetch");
    const s = document.createElement("script");
    s.src = `${RUNTIME_DIR}rive.js`;
    s.async = true;
    s.onerror = () => reject(new Error("runtime script failed"));
    s.onload = async () => {
      try {
        const rive = globalThis.rive;
        rive.RuntimeLoader.setWasmUrl(WASM_URL);
        rive.RuntimeLoader.setWasmFallbackUrl?.(`${RUNTIME_DIR}rive_fallback.wasm`);
        // awaitInstance never settles when the wasm cannot be fetched, so it needs its own deadline.
        const late = new Promise((_, no) => setTimeout(() => no(new Error("wasm timeout")), TIMEOUT_MS));
        await Promise.race([rive.RuntimeLoader.awaitInstance(), late]);
        resolve(rive);
      } catch (e) {
        reject(e);
      }
    };
    document.head.append(s);
  });
  return runtimePromise;
}

export function manifest() {
  manifestPromise ||= fetch(MANIFEST_URL, { credentials: "same-origin" }).then((r) =>
    r.ok ? r.json() : Promise.reject(new Error(`manifest ${r.status}`)),
  );
  return manifestPromise;
}

/** One parsed RiveFile per asset, shared by every instance. */
function riveFile(rive, src) {
  if (!files.has(src)) {
    const p = new Promise((resolve, reject) => {
      const file = new rive.RiveFile({
        src,
        enableRiveAssetCDN: false,
        // Hold one reference of our own: the runtime frees a file when its last instance is cleaned up, and this
        // cache must outlive every re-render.
        onLoad: () => {
          file.getInstance();
          resolve(file);
        },
        onLoadError: () => reject(new Error(`cannot load ${src}`)),
      });
      file.init().catch(reject);
    });
    p.catch(() => files.delete(src));
    files.set(src, p);
  }
  return files.get(src);
}

const ACCESSOR = {
  number: "number",
  string: "string",
  boolean: "boolean",
  color: "color",
  enum: "enum",
  trigger: "trigger",
  list: "list",
  viewModel: "viewModel",
};

/** The contract's properties the loaded view model does not expose with the right type. */
export function missingProperties(vmi, properties) {
  const missing = [];
  for (const [name, spec] of Object.entries(properties || {})) {
    let found = null;
    try {
      found = vmi?.[ACCESSOR[spec.type]]?.(name);
    } catch {}
    if (!found) missing.push(`${name}:${spec.type}`);
  }
  return missing;
}

const argb = (hex) => (0xff000000 | Number.parseInt(hex.slice(1), 16)) >>> 0;

/**
 * Writes a plain object into a view model instance, typed by the contract. Lists are replaced from arrays of
 * plain objects, using the item view model named in the contract. Values are copied, never altered.
 */
function writeProps(vmi, props, spec, file) {
  for (const [name, value] of Object.entries(props)) {
    const s = spec?.[name];
    if (!s || value === undefined || value === null) continue;
    if (s.type === "trigger") {
      if (value) vmi.trigger(name)?.trigger();
      continue;
    }
    if (s.type === "list") {
      writeList(vmi.list(name), value, s, file);
      continue;
    }
    if (s.type === "viewModel") {
      writeProps(vmi.viewModel(name), value, s.fields, file);
      continue;
    }
    const p = vmi[ACCESSOR[s.type]]?.(name);
    if (!p) continue;
    if (s.type === "number") {
      if (Number.isFinite(value)) p.value = value;
    } else if (s.type === "color") p.value = argb(value);
    else p.value = value;
  }
}

function writeList(list, items, spec, file) {
  if (!list) return;
  while (list.length) list.removeInstanceAt(list.length - 1);
  const vm = file.viewModelByName(spec.item);
  for (const item of items) {
    const row = vm?.instance();
    if (!row) return;
    writeProps(row, item, spec.fields, file);
    list.addInstance(row);
  }
}

/**
 * Mount one graphic into `host` (an empty box the caller sized with CSS).
 *   id          manifest id; artboard / stateMachine override the manifest's
 *   bind        initial view model values, typed by the manifest entry's properties
 *   label       semantic label for a meaningful graphic; omit for decoration (aria-hidden, no semantics)
 *   interactive true when the file has pointer listeners
 *   fallback()  called once if Rive cannot draw; ready(handle) once it has
 *   events      { changeName: fn(value) } observers on view model properties (trigger, number, enum, boolean)
 * Returns { update(props), setVisible(bool), destroy(), ready: Promise<boolean>, value(name) }.
 */
export function mountRive(host, { id, artboard, stateMachine, bind = {}, label, interactive = false, fallback, events = {}, onRiveEvent, fit = "layout" }) {
  let instance = null;
  let vmi = null;
  let spec = null;
  let file = null;
  let io = null;
  let ro = null;
  let offPrefs = null;
  let canvas = null;
  let near = false;
  let wanted = true;
  let dead = false;
  let settle;
  const pending = { ...bind };
  const observed = [];
  const stats = { id, artboard, frames: 0, state: "waiting" };
  const ready = new Promise((r) => (settle = r));

  const playing = () => wanted && near && !document.hidden;
  function sync() {
    if (!instance) return;
    if (playing()) instance.startRendering();
    else instance.stopRendering();
    stats.state = playing() ? "on" : "paused";
  }

  function teardown() {
    io?.disconnect();
    ro?.disconnect();
    offPrefs?.();
    document.removeEventListener("visibilitychange", sync);
    for (const [p, fn] of observed) {
      try {
        p.off(fn);
      } catch {}
    }
    observed.length = 0;
    try {
      instance?.cleanup();
    } catch {}
    instance = vmi = null;
    canvas?.remove();
    canvas = null;
  }

  function fail(reason) {
    if (dead) return;
    dead = true;
    console.debug(`rive ${id}: ${reason}; keeping the page version`);
    teardown();
    stats.state = "fallback";
    host.dataset.rive = "fallback";
    handles.delete(handle);
    settle(false);
    try {
      fallback?.();
    } catch {}
  }

  async function start() {
    try {
      const [rive, m] = await Promise.all([loadRuntime(), manifest()]);
      const asset = m.assets?.[id];
      if (!asset) throw new Error("no manifest entry");
      if (asset.watermarked) throw new Error("watermarked asset");
      spec = asset.properties;
      file = await riveFile(rive, new URL(asset.file, new URL(MANIFEST_URL, location.origin)).href);
      if (dead) return;
      canvas = document.createElement("canvas");
      canvas.className = "pi-rive-canvas";
      if (!label) canvas.setAttribute("aria-hidden", "true");
      host.append(canvas);
      const options = {
        riveFile: file,
        canvas,
        artboard: artboard || asset.artboard,
        stateMachine: stateMachine || asset.stateMachine,
        autoplay: true,
        autoBind: true,
        enableSettling: true,
        enableRiveAssetCDN: false,
        shouldDisableRiveListeners: !interactive,
        layout: new rive.Layout(
          fit === "layout" ? { fit: rive.Fit.Layout, layoutScaleFactor: 1 } : { fit: rive.Fit[fit === "cover" ? "Cover" : "Contain"] },
        ),
        onAdvance: () => stats.frames++,
        onLoadError: () => fail("load error"),
        onLoad: () => {
          try {
            vmi = instance.viewModelInstance;
            const missing = missingProperties(vmi, spec);
            if (missing.length) return fail(`contract mismatch ${missing.join(", ")}`);
            instance.resizeDrawingSurfaceToCanvas();
            apply({ ...readPrefs(), ...pending });
            for (const [name, fn] of Object.entries(events)) {
              const p = vmi[ACCESSOR[spec[name]?.type]]?.(name);
              if (!p) continue;
              const cb = () => fn(p.value);
              p.on(cb);
              observed.push([p, cb]);
            }
            if (onRiveEvent) instance.on(rive.EventType.RiveEvent, (e) => onRiveEvent(e.data?.name, e.data));
            offPrefs = onPrefs((prefs) => apply(prefs));
            host.dataset.rive = "on";
            sync();
            settle(true);
          } catch (e) {
            fail(e.message);
          }
        },
      };
      // Experimental runtime API: a runtime without it ignores the options and the DOM text still stands.
      if (label && rive.SemanticMode) {
        options.semanticsMode = rive.SemanticMode.Enabled;
        options.semanticsOptions = { riveCanvasLabel: label };
      }
      if (label) {
        canvas.setAttribute("role", "img");
        canvas.setAttribute("aria-label", label);
      }
      instance = new rive.Rive(options);
      ro = new ResizeObserver(() => instance?.resizeDrawingSurfaceToCanvas());
      ro.observe(host);
    } catch (e) {
      fail(e?.message || String(e));
    }
  }

  function apply(props) {
    Object.assign(pending, props);
    if (!vmi) return;
    try {
      writeProps(vmi, props, spec, file);
      // A settled state machine does not repaint on its own.
      if (playing()) instance.startRendering();
    } catch (e) {
      console.debug(`rive ${id}: update ignored (${e.message})`);
    }
  }

  const handle = {
    ready,
    stats,
    host,
    update: apply,
    value(name) {
      return vmi?.[ACCESSOR[spec?.[name]?.type]]?.(name)?.value;
    },
    setVisible(v) {
      wanted = Boolean(v);
      sync();
    },
    destroy() {
      if (dead) return;
      dead = true;
      teardown();
      stats.state = "destroyed";
      delete host.dataset.rive;
      handles.delete(handle);
      settle(false);
    },
  };

  if (!riveOn()) {
    queueMicrotask(() => fail("switched off"));
    return handle;
  }
  handles.add(handle);
  host.dataset.rive = "waiting";
  let started = false;
  io = new IntersectionObserver(
    (entries) => {
      near = entries.some((e) => e.isIntersecting);
      if (near && !started) {
        started = true;
        start();
      } else sync();
    },
    { rootMargin: "120px" },
  );
  io.observe(host);
  document.addEventListener("visibilitychange", sync);
  return handle;
}

/** Destroys every instance whose host left the page (the studio replaces its panel on each render). */
export function sweep() {
  for (const h of [...handles]) if (!h.host.isConnected) h.destroy();
}

/** Read-only view for the browser gates. */
export const liveInstances = () => [...handles].map((h) => ({ ...h.stats, connected: h.host.isConnected }));
globalThis.lpRiveDebug = { liveInstances };
