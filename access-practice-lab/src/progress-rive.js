// Progress medallion host (rive/progress/, contract rive/progress/contract.json) for the Journey Map and the Passport.
//
// progressFigureHTML() renders the static medallion: an inline SVG ring, three pips and a star, inside a host that
// states the progress in words (role=img + aria-label, in the lab's EN / ES / EN+ES mode) with a short visible
// caption. That SVG is the whole experience without Rive. startProgressRive() upgrades every such host on the page:
// the shared adapter draws the Rive medallion over the SVG and the host's numbers are written to its view model.
// Nothing here writes progress anywhere: the numbers come from progress-model.js, read from the saved records.
//
// The stamp trigger fires when the milestone count (missions complete / stamps) is higher than the count this page
// session last showed for the same view and band. The memory is a module variable, so the first view of a session
// never fires, and nothing is stored.
import { progressCaption, progressSentence, stampEarned } from "./progress-model.js";
import { html, raw } from "./util.js";

const R = 56;
const CX = 120;
const CY = 82;
const PIPS = [96, 120, 144];

/** The static medallion. `kind` is "journey" or "passport"; `v` is a progressView(). */
export function progressFigureHTML(I, kind, v, band) {
  const pct = Math.round(v.progress * 1000) / 10;
  const pips = PIPS.map(
    (x, i) => `<circle class="pr-pip${v.level > i ? " is-lit" : ""}" cx="${x}" cy="160" r="7"/>`,
  ).join("");
  const svg = raw(
    `<svg class="pr-svg" viewBox="0 0 240 180" width="240" height="180" aria-hidden="true" focusable="false">` +
      `<circle class="pr-track" cx="${CX}" cy="${CY}" r="${R}"/>` +
      `<circle class="pr-arc" cx="${CX}" cy="${CY}" r="${R}" pathLength="100" stroke-dasharray="${pct} 100" transform="rotate(-90 ${CX} ${CY})"/>` +
      `<circle class="pr-disc" cx="${CX}" cy="${CY}" r="34"/>` +
      `<path class="pr-star" d="M120 62 L125.9 73.9 L139 75.8 L129.5 85.1 L131.8 98.2 L120 92 L108.2 98.2 L110.5 85.1 L101 75.8 L114.1 73.9 Z"/>` +
      pips +
      `</svg>`,
  );
  return html`<figure class="pr-figure pr-${kind}">
    <div
      class="pr-stage"
      role="img"
      aria-label="${progressSentence(I.S, kind, v)}"
      data-progress-rive="${kind}"
      data-band="${band}"
      data-progress="${String(v.progress)}"
      data-level="${String(v.level)}"
      data-milestones="${String(v.milestones)}"
    >
      ${svg}
    </div>
    <figcaption class="pr-caption" aria-hidden="true">${progressCaption(I.S, kind, v)}</figcaption>
  </figure>`;
}

let stage = null;
const loadStage = () => (stage ||= import("/assets/rive/rive-stage.js").catch(() => null));

const live = new Map(); // host -> controller
const seen = new Map(); // `${kind}:${band}` -> milestone count last shown this session

function hydrate(host) {
  if (live.has(host)) return;
  const kind = host.dataset.progressRive;
  const key = `${kind}:${host.dataset.band || ""}`;
  const milestones = Number(host.dataset.milestones) || 0;
  const stamp = stampEarned(seen.get(key), milestones);
  seen.set(key, milestones);
  if (stamp) host.dataset.stamp = "earned"; // the host's own decision, readable without Rive
  const proxy = {
    inner: null,
    disposed: false,
    dispose() {
      this.disposed = true;
      this.inner?.dispose();
    },
  };
  live.set(host, proxy);
  loadStage().then((m) => {
    if (!m || proxy.disposed || !host.isConnected) return;
    proxy.inner = m.mountRiveAsset(host, "progress", {
      fallback: host.querySelector("svg"),
      values: {
        progress: Number(host.dataset.progress) || 0,
        level: Number(host.dataset.level) || 0,
      },
    });
    if (stamp) proxy.inner.ready.then((on) => on && !proxy.disposed && proxy.inner.fire("stamp"));
  });
}

function sweep() {
  for (const [host, ctl] of live) {
    if (!host.isConnected) {
      ctl.dispose();
      live.delete(host);
    }
  }
  for (const host of document.querySelectorAll("[data-progress-rive]")) hydrate(host);
}

let observer = null;
/** Upgrade every progress medallion in `root` (idempotent); re-renders are picked up automatically. */
export function startProgressRive(root = document.body) {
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

/** Dispose every medallion and stop watching (the view is leaving). */
export function stopProgressRive() {
  observer?.disconnect();
  observer = null;
  for (const ctl of live.values()) ctl.dispose();
  live.clear();
}
