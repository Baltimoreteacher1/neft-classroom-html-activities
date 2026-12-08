// Future Language Lab: the Language-to-Action Engine in motion (rive/fl-engine/, contract rive/fl-engine/contract.json).
//
// The hero renders <figure data-fl-engine="{json}"> around renderEngineSVG(). The JSON holds the view-model values
// engineValues() computed from the learner's evidence and lab filter. This module draws the Rive engine over that
// SVG through the shared adapter; the SVG stays as the fallback (reduced motion, Rive off, watermarked, failure).
//
// The explore view re-renders its whole page on every interaction, so each render brings a new host. To keep the
// change visible (a star filling, the focus moving), a new host mounts with the values the previous host showed,
// then receives the new ones once ready, and the file's interpolators and transitions carry the motion.
let stage = null;
const loadStage = () => (stage ||= import("/assets/rive/rive-stage.js").catch(() => null));

let current = null; // { host, ctl }
let lastShown = null;

function parseValues(host) {
  try {
    const v = JSON.parse(host.dataset.flEngine || "{}");
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}

function mount(host) {
  const values = parseValues(host);
  const from = lastShown ? { ...lastShown } : values;
  const entry = { host, ctl: null, disposed: false };
  current = entry;
  lastShown = values;
  loadStage().then((m) => {
    if (!m || entry.disposed || !host.isConnected) return;
    entry.ctl = m.mountRiveAsset(host, "fl-engine", {
      fallback: host.querySelector("svg"),
      values: from,
    });
    entry.ctl.ready?.then((ok) => {
      if (!ok || entry.disposed) return;
      for (const [k, v] of Object.entries(values)) if (from[k] !== v) entry.ctl.set(k, v);
    });
  });
}

function sweep() {
  const host = document.querySelector("[data-fl-engine]");
  if (current && current.host !== host) {
    current.disposed = true;
    current.ctl?.dispose();
    current = null;
  }
  if (host && !current) mount(host);
}

let observer = null;
/** Start drawing the engine over the hero constellation (idempotent); re-renders are picked up automatically. */
export function startEngineRive(root = document.body) {
  sweep();
  if (observer) return;
  let queued = false;
  observer = new MutationObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      sweep();
    });
  });
  observer.observe(root, { childList: true, subtree: true });
}
