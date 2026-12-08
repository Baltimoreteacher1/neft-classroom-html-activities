// Rive stage: the one runtime adapter every Rive experience on eduwonderlab.com and thelanguagepage.com uses.
//
// Contract (docs/rive/README.md):
//   - The page always renders a working HTML/SVG version first. Rive is an enhancement drawn on top of it; when
//     Rive is off, slow, unsupported or broken, the page simply keeps what it already shows.
//   - Rive never owns meaning. The host computes state (a mood, a tilt, a solved gate) from its own model and
//     writes it to the file's view model by property name. Rive only draws it.
//   - Nothing loads until the host element is near the viewport, the user has not asked for reduced motion, and
//     the kill switch is not set. The runtime (self-hosted, no CDN) loads once per page and is shared.
//   - Playback pauses when the canvas is off screen or the tab is hidden, and every instance can be disposed.
//
// Kill switch, checked in this order: <html data-rive="off">, ?rive=off|on (remembered on this device),
// localStorage "rive:off" = "1".
//
// Licensing gate: a .riv published from a Free Rive workspace plays a Rive splash screen (rive.app/pricing). The
// manifest records that per asset ("watermarked": true) and such assets do NOT mount for ordinary visitors; the
// page keeps its static version. ?rive=preview (remembered on this device; ?rive=on clears it) shows them anyway,
// splash included, so the work can be reviewed. Republishing from a paid workspace flips the flag and turns every
// experience on with no code change. Never hide or crop the splash.

const VERSION = "2.57.1";
// Site-root paths, not import.meta.url: the Practice Lab bundles a copy of this module into its own chunk, where a
// module-relative URL would point inside /access-practice-lab/. Every host is served from the site root.
const ORIGIN = typeof location !== "undefined" ? location.origin : "http://localhost";
const BASE = new URL(`/assets/vendor/rive-canvas-lite-${VERSION}/`, ORIGIN);
export const RIVE_RUNTIME = Object.freeze({
  version: VERSION,
  js: new URL("rive.js", BASE).href,
  wasm: new URL("rive.wasm", BASE).href,
  fallbackWasm: new URL("rive_fallback.wasm", BASE).href,
});

const LOAD_TIMEOUT_MS = 8000;
const OFF_KEY = "rive:off";
const PREVIEW_KEY = "rive:preview";

function storage(fn) {
  try {
    return fn(globalThis.localStorage);
  } catch {
    return null;
  }
}

/** Reads ?rive=off|on once and remembers it on this device, so a teacher can turn Rive off for a whole class. */
function readQueryPreference() {
  try {
    const v = new URL(location.href).searchParams.get("rive");
    if (v === "off") storage((s) => s.setItem(OFF_KEY, "1"));
    if (v === "on") storage((s) => (s.removeItem(OFF_KEY), s.removeItem(PREVIEW_KEY)));
    if (v === "preview") storage((s) => (s.removeItem(OFF_KEY), s.setItem(PREVIEW_KEY, "1")));
  } catch {}
}
readQueryPreference();

export function prefersReducedMotion() {
  return Boolean(globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
}

/** Whether this device asked to see watermarked (Free-plan) assets. */
export function previewWatermarked() {
  return storage((s) => s.getItem(PREVIEW_KEY)) === "1";
}

/** Whether this browser can run Rive and nobody switched it off (the kill switches, not a motion preference). */
export function riveEnabled() {
  if (typeof document === "undefined" || typeof HTMLCanvasElement === "undefined") return false;
  if (document.documentElement.dataset.rive === "off") return false;
  if (storage((s) => s.getItem(OFF_KEY)) === "1") return false;
  return typeof WebAssembly === "object";
}

/** Whether this adapter may run on this page right now. Reduced motion means the static version, always. */
export function riveAllowed() {
  return riveEnabled() && !prefersReducedMotion();
}

let runtimePromise = null;
/** Loads the self-hosted runtime once. Resolves to the global `rive` namespace or rejects. */
export function loadRuntime() {
  if (globalThis.rive?.Rive) return Promise.resolve(configure(globalThis.rive));
  runtimePromise ||= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = RIVE_RUNTIME.js;
    s.async = true;
    s.dataset.riveRuntime = VERSION;
    s.onload = () =>
      globalThis.rive?.Rive
        ? resolve(configure(globalThis.rive))
        : reject(new Error("rive runtime missing"));
    s.onerror = () => reject(new Error("rive runtime failed to load"));
    document.head.append(s);
  }).catch((err) => {
    runtimePromise = null; // a later mount may try again (e.g. after the network comes back)
    throw err;
  });
  return runtimePromise;
}

function configure(rive) {
  // Never reach for a CDN: the primary and fallback wasm come from this origin, and the threaded build is off.
  const L = rive.RuntimeLoader;
  if (L && !configure.done) {
    L.setWasmUrl(RIVE_RUNTIME.wasm);
    L.setWasmFallbackUrl?.(RIVE_RUNTIME.fallbackWasm);
    L.setWasmThreadsUrl?.(null);
    configure.done = true;
  }
  return rive;
}

/** Writes one value to a view model instance by property name. Returns false when the file has no such property. */
function writeValue(vmi, name, value) {
  if (!vmi) return false;
  if (typeof value === "boolean") {
    const p = vmi.boolean(name);
    if (p) p.value = value;
    return Boolean(p);
  }
  if (typeof value === "number") {
    const p = vmi.number(name);
    if (p && Number.isFinite(value)) p.value = value;
    return Boolean(p);
  }
  if (typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value)) {
    const c = vmi.color?.(name);
    if (c) c.value = (0xff000000 | Number.parseInt(value.slice(1), 16)) >>> 0;
    return Boolean(c);
  }
  if (typeof value === "string") {
    const e = vmi.enum(name);
    if (e) {
      e.value = value;
      return true;
    }
    const s = vmi.string?.(name);
    if (s) s.value = value;
    return Boolean(s);
  }
  return false;
}

/**
 * Mounts a Rive file over a host element that already shows the static version.
 *
 *   host        element that holds the fallback; the canvas is added inside it
 *   src         URL of the .riv (from assets/rive/manifest.json)
 *   artboard    artboard name; stateMachine  state machine name
 *   values      initial view model values, { name: value }
 *   fallback    the element to hide once Rive has drawn (default: host's first child)
 *   onReady/onFail  callbacks; onFail receives the reason and the page keeps its fallback
 *
 * Returns { ready: Promise<boolean>, set(name, value), fire(name), dispose(), get active() }.
 */
export function mountRive(
  host,
  { src, artboard, stateMachine, values = {}, fallback, onReady, onFail } = {},
) {
  const pending = { ...values };
  let instance = null;
  let vmi = null;
  let disposed = false;
  let active = false;
  let io = null;
  let ro = null;
  let canvas = null;
  let visible = false;
  let settle;
  const ready = new Promise((r) => (settle = r));
  const fb = fallback === undefined ? host.firstElementChild : fallback;

  const fail = (reason) => {
    if (disposed) return;
    host.dataset.rive = "fallback";
    teardown();
    settle(false);
    onFail?.(reason);
  };

  const onVisibility = () => {
    if (!instance) return;
    if (document.hidden || !visible) instance.pause();
    else instance.play();
  };

  function teardown() {
    io?.disconnect();
    ro?.disconnect();
    document.removeEventListener("visibilitychange", onVisibility);
    try {
      instance?.cleanup();
    } catch {}
    instance = null;
    vmi = null;
    canvas?.remove();
    canvas = null;
    active = false;
    if (fb) fb.style.opacity = "";
  }

  async function start() {
    let rive;
    try {
      rive = await loadRuntime();
    } catch (err) {
      fail(String(err?.message || err));
      return;
    }
    if (disposed) return;
    canvas = document.createElement("canvas");
    canvas.className = "rive-stage-canvas";
    canvas.setAttribute("aria-hidden", "true"); // the host's HTML carries the meaning, never the canvas
    canvas.tabIndex = -1;
    // Overlay the canvas exactly on the fallback's box, so swapping costs no layout shift.
    if (getComputedStyle(host).position === "static") host.style.position = "relative";
    Object.assign(canvas.style, { position: "absolute", display: "block", pointerEvents: "none" });
    const place = () => {
      if (!canvas) return;
      const box = fb || host;
      const w = fb ? fb.offsetWidth || fb.getBoundingClientRect().width : host.clientWidth;
      const h = fb ? fb.offsetHeight || fb.getBoundingClientRect().height : host.clientHeight;
      const hr = host.getBoundingClientRect();
      const br = box.getBoundingClientRect();
      Object.assign(canvas.style, {
        left: `${fb ? br.left - hr.left - host.clientLeft : 0}px`,
        top: `${fb ? br.top - hr.top - host.clientTop : 0}px`,
        width: `${w}px`,
        height: `${h}px`,
      });
    };
    place();
    host.append(canvas);
    const timer = setTimeout(() => fail("timeout"), LOAD_TIMEOUT_MS);
    try {
      instance = new rive.Rive({
        src,
        canvas,
        artboard,
        stateMachine,
        autoplay: true,
        autoBind: true,
        layout: new rive.Layout({ fit: rive.Fit.Contain, alignment: rive.Alignment.Center }),
        onLoad: () => {
          clearTimeout(timer);
          if (disposed) return;
          instance.resizeDrawingSurfaceToCanvas();
          vmi = instance.viewModelInstance;
          for (const [k, v] of Object.entries(pending)) writeValue(vmi, k, v);
          active = true;
          host.dataset.rive = "on";
          if (fb) fb.style.opacity = "0"; // stays in layout and in the accessibility tree; Rive draws over it
          onVisibility();
          settle(true);
          onReady?.();
        },
        onLoadError: () => {
          clearTimeout(timer);
          fail("load-error");
        },
      });
    } catch (err) {
      clearTimeout(timer);
      fail(String(err?.message || err));
      return;
    }
    ro = new ResizeObserver(() => {
      place();
      instance?.resizeDrawingSurfaceToCanvas();
    });
    ro.observe(host);
    if (fb) ro.observe(fb);
    document.addEventListener("visibilitychange", onVisibility);
  }

  if (!src || !riveAllowed()) {
    host.dataset.rive = "fallback";
    settle(false);
  } else {
    host.dataset.rive = "waiting";
    let started = false;
    io = new IntersectionObserver(
      (entries) => {
        visible = entries.some((e) => e.isIntersecting);
        if (visible && !started) {
          started = true;
          start();
        } else onVisibility();
      },
      { rootMargin: "200px" },
    );
    io.observe(host);
  }

  return {
    ready,
    get active() {
      return active;
    },
    /** Set a view model property by name. Safe before load (queued) and after a fallback (ignored). */
    set(name, value) {
      pending[name] = value;
      if (vmi) writeValue(vmi, name, value);
    },
    /** Fire a view model trigger by name. */
    fire(name) {
      try {
        vmi?.trigger(name)?.trigger();
      } catch {}
    },
    dispose() {
      disposed = true;
      teardown();
      delete host.dataset.rive;
      settle(false);
    },
  };
}

/** Reads the asset manifest once; returns the entry for `id` (src resolved against the manifest URL). */
let manifestPromise = null;
export async function riveAsset(id) {
  const url = new URL("/assets/rive/manifest.json", ORIGIN);
  manifestPromise ||= fetch(url, { credentials: "same-origin" })
    .then((r) => (r.ok ? r.json() : { assets: {} }))
    .catch(() => ({ assets: {} }));
  const m = await manifestPromise;
  const a = m.assets?.[id];
  return a ? { ...a, src: new URL(a.file, url).href } : null;
}

/**
 * The call every host makes: resolve `id` in the manifest, apply the licensing gate, then mount.
 * Returns the same controller shape as mountRive, usable immediately (values set before load are queued).
 */
export function mountRiveAsset(host, id, opts = {}) {
  const pending = { ...(opts.values || {}) };
  let inner = null;
  let disposed = false;
  let settle;
  const ready = new Promise((r) => (settle = r));
  const fallbackOut = (reason) => {
    host.dataset.rive = "fallback";
    host.dataset.riveReason = reason;
    settle(false);
    opts.onFail?.(reason);
  };
  if (!riveAllowed()) fallbackOut("not-allowed");
  else {
    riveAsset(id).then((asset) => {
      if (disposed) return;
      if (!asset) return fallbackOut("no-asset");
      if (asset.watermarked && !previewWatermarked()) return fallbackOut("watermarked");
      inner = mountRive(host, {
        ...opts,
        src: asset.src,
        artboard: opts.artboard || asset.artboard,
        stateMachine: opts.stateMachine || asset.stateMachine,
        values: pending,
      });
      inner.ready.then(settle);
    });
  }
  return {
    ready,
    get active() {
      return Boolean(inner?.active);
    },
    set(name, value) {
      pending[name] = value;
      inner?.set(name, value);
    },
    fire(name) {
      inner?.fire(name);
    },
    dispose() {
      disposed = true;
      inner?.dispose();
      settle(false);
    },
  };
}
