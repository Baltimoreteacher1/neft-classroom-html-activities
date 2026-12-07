// Future Language mission partner, animated with Rive (rive/partner/, contract rive/partner/contract.json).
//
// renderCharacterSVG() wraps each character portrait in <span data-fl-char data-mood data-accent>. This module
// upgrades every such host that appears in the page: the Rive partner draws over the SVG with the mood the
// language-to-action engine computed (evaluateResponse().characterMood), in the mission's accent colour. The SVG
// stays as the fallback and keeps the accessible name. `talking` is true only while the character's line is
// really being spoken (see speakAsCharacter).
// The shared adapter (assets/rive/rive-stage.js) is loaded lazily, the first time a partner portrait appears. The
// literal site-root path keeps it external to the lab bundle, so every surface shares one copy of the adapter.
let stage = null;
const loadStage = () => (stage ||= import("/assets/rive/rive-stage.js").catch(() => null));

const live = new Map(); // host -> controller

function hydrate(host) {
  if (live.has(host)) return;
  const svg = host.querySelector("svg");
  // Placeholder controller until the adapter arrives; values written meanwhile are replayed.
  const queued = {};
  const proxy = {
    inner: null,
    set(k, v) {
      queued[k] = v;
      this.inner?.set(k, v);
    },
    dispose() {
      this.disposed = true;
      this.inner?.dispose();
    },
  };
  live.set(host, proxy);
  loadStage().then((m) => {
    if (!m || proxy.disposed || !host.isConnected) return;
    proxy.inner = m.mountRiveAsset(host, "partner", {
      fallback: svg,
      values: {
        mood: host.dataset.mood || "curious",
        accent: host.dataset.accent || "#0d7a74",
        talking: false,
        ...queued,
      },
    });
  });
}


function sweep() {
  for (const [host, ctl] of live) {
    if (!host.isConnected) {
      ctl.dispose();
      live.delete(host);
    }
  }
  for (const host of document.querySelectorAll("[data-fl-char]")) hydrate(host);
}

let observer = null;
/** Start upgrading partner portraits in `root` (idempotent). Re-renders are picked up automatically. */
export function startPartnerRive(root = document.body) {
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

/** Mark the partner in `scope` as talking while `speech` (the promise speak() returns) is playing. */
export function speakAsCharacter(scope, speech) {
  const host = scope?.querySelector?.("[data-fl-char]");
  const ctl = host && live.get(host);
  if (!ctl) return speech;
  ctl.set("talking", true);
  return Promise.resolve(speech).finally(() => live.get(host)?.set("talking", false));
}
