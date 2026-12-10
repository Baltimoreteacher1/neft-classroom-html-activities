// Math Literacy Studio: the Rive hosts for the Language Compass (rive/mls-compass) and the Sentence Bridge
// (rive/mls-bridge). Contracts: rive/mls-compass/contract.json, rive/mls-bridge/contract.json.
//
// compassHTML() / bridgeHTML() render the static picture (quest-art.js SVG) inside a host that states the state in
// words. That is the whole experience without Rive. startQuestRive(root) upgrades every host on the page through the
// shared adapter (assets/rive/rive-stage.js mountRiveAsset: lazy runtime, licensing gate, reduced motion, off-screen
// pause, fallback). The host page owns every number; these functions only forward them.
import { BRIDGE, bridgeSVG, compassSVG, planksLit } from "./quest-art.js";
import { html, raw } from "../util.js";

let stage = null;
const loadStage = () => (stage ||= import("/assets/rive/rive-stage.js").catch(() => null));
const live = new Map(); // host element -> { kind, inner, disposed }

/** Static compass inside its host. `values` = { listen, speak, read, write, focus }; `label` = the state in words. */
export function compassHTML(values, label, { cls = "", caption = "" } = {}) {
  return html`<figure class="mlq-compass ${cls}">
    <div
      class="mlq-art"
      role="img"
      aria-label="${label}"
      data-mlq-rive="compass"
      data-values="${JSON.stringify(values)}"
    >
      ${raw(compassSVG(values))}
    </div>
    ${caption ? html`<figcaption class="fine">${caption}</figcaption>` : ""}
  </figure>`;
}

/** Static bridge. `progress` 0..1 of phrases in place. */
export function bridgeHTML(progress, label, crossed = false) {
  return html`<div
    class="mlq-art mlq-bridge"
    role="img"
    aria-label="${label}"
    data-mlq-rive="bridge"
    data-progress="${String(progress)}"
    data-crossed="${crossed ? "1" : ""}"
  >
    ${raw(bridgeSVG({ progress, crossed }))}
  </div>`;
}

/** The bridge deck lights whole planks only, so Rive gets the same rounded share the SVG draws. */
const deckShare = (p) => planksLit(p) / BRIDGE.slots;

function hydrate(host) {
  if (live.has(host)) return;
  const kind = host.dataset.mlqRive;
  const proxy = { kind, inner: null, disposed: false };
  live.set(host, proxy);
  loadStage().then((m) => {
    if (!m || proxy.disposed || !host.isConnected) return;
    if (kind === "compass") {
      let v = {};
      try {
        v = JSON.parse(host.dataset.values || "{}");
      } catch {}
      proxy.inner = m.mountRiveAsset(host, "mls-compass", {
        fallback: host.querySelector("svg"),
        values: v,
      });
    } else {
      const p = Number(host.dataset.progress) || 0;
      proxy.inner = m.mountRiveAsset(host, "mls-bridge", {
        fallback: host.querySelector("svg"),
        values: { progress: host.dataset.crossed ? 1 : deckShare(p) },
      });
      // a bridge that is already complete when it appears shows the walker across without replaying the walk
      if (host.dataset.crossed)
        proxy.inner.ready.then((on) => on && !proxy.disposed && proxy.inner.fire("cross"));
    }
  });
}

function sweep() {
  for (const [host, p] of live)
    if (!host.isConnected) {
      p.disposed = true;
      p.inner?.dispose();
      live.delete(host);
    }
}

/** Upgrade every compass and bridge host under `root` (call after each render). */
export function startQuestRive(root = document) {
  sweep();
  for (const host of root.querySelectorAll("[data-mlq-rive]")) hydrate(host);
}

/** Dispose every instance (view unmount). */
export function stopQuestRive() {
  for (const [, p] of live) {
    p.disposed = true;
    p.inner?.dispose();
  }
  live.clear();
}

const each = (kind, fn) => {
  for (const [host, p] of live) if (p.kind === kind && host.isConnected) fn(p, host);
};

/** Write new compass numbers (and keep the static SVG and accessible name in step). */
export function updateCompass(values, label) {
  each("compass", (p, host) => {
    host.dataset.values = JSON.stringify(values);
    if (label) host.setAttribute("aria-label", label);
    if (!p.inner?.active) {
      const svg = host.querySelector("svg");
      if (svg) svg.outerHTML = compassSVG(values);
    }
    for (const [k, v] of Object.entries(values)) p.inner?.set(k, v);
  });
}
export const setCompassFocus = (focus) => each("compass", (p) => p.inner?.set("focus", focus));
export const setCompassAudio = (on) => each("compass", (p) => p.inner?.set("audio", Boolean(on)));
export const celebrateCompass = () => each("compass", (p) => p.inner?.fire("celebrate"));

/** Bridge: new share, and the trigger the host decided (`wobble` on a refused tile, `cross` on completion). */
export function updateBridge(progress, label, trigger = "") {
  each("bridge", (p, host) => {
    host.dataset.progress = String(progress);
    if (label) host.setAttribute("aria-label", label);
    if (!p.inner?.active) {
      const svg = host.querySelector("svg");
      if (svg) svg.outerHTML = bridgeSVG({ progress, crossed: trigger === "cross" });
    }
    p.inner?.set("progress", deckShare(progress));
    if (trigger) p.inner?.fire(trigger);
  });
}
