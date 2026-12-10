// Rive in the Book Maker (src/book/maker.js), through the one adapter (assets/rive/rive-stage.js, loaded lazily):
//   book-maker  the student's book growing as they write (rive/book-maker/contract.json)
//   voice-mic   the microphone that answers the student's own loudness while they record narration
//   lp-coach    the book coach (mounted by maker.js through lp/assets/coach-stage.js)
// Each host shows a static SVG first and keeps it as the fallback (Rive off, loading, unsupported, reduced motion).
// Canvases are decorative: the page dots, word meter and recorder buttons carry the same state in words.
let stage = null;
const loadStage = () => (stage ||= import("/assets/rive/rive-stage.js").catch(() => null));

const BOOK_SVG = `<svg class="mk-book-svg" viewBox="0 0 360 160" aria-hidden="true" focusable="false"><rect x="0" y="0" width="360" height="160" rx="18" fill="#eaf5f3"/><rect x="78" y="19" width="204" height="98" rx="8" fill="#1fa6a2"/><rect x="88" y="23" width="92" height="86" rx="4" fill="#fffbf0"/><rect x="180" y="23" width="92" height="86" rx="4" fill="#fffbf0"/><rect x="178" y="22" width="4" height="88" rx="2" fill="#17324d"/><rect x="99" y="33" width="70" height="46" rx="4" fill="#d9f0ec"/><circle cx="150" cy="44" r="7" fill="#f2c15b"/><g fill="#e6e0cf"><rect x="192" y="36" width="70" height="4" rx="2"/><rect x="192" y="50" width="70" height="4" rx="2"/><rect x="192" y="64" width="70" height="4" rx="2"/><rect x="192" y="78" width="44" height="4" rx="2"/></g></svg>`;

const MIC_SVG = `<svg class="mk-mic-svg" viewBox="0 0 48 48" aria-hidden="true" focusable="false"><circle cx="24" cy="24" r="22" fill="#fdf0ea"/><rect x="18" y="10" width="12" height="20" rx="6" fill="#c85a38"/><path d="M13 23a11 11 0 0 0 22 0M24 34v5" fill="none" stroke="#17324d" stroke-width="2.4" stroke-linecap="round"/></svg>`;

/** A controller that queues values until the Rive instance exists, and works (as a no-op) without one. */
function lazyMount(host, id, fallback, values) {
  const queued = { ...values };
  const fires = [];
  const proxy = {
    inner: null,
    disposed: false,
    set(k, v) {
      queued[k] = v;
      this.inner?.set(k, v);
    },
    fire(k) {
      if (this.inner) this.inner.ready.then((ok) => ok && !this.disposed && this.inner.fire(k));
      else fires.push(k);
    },
    dispose() {
      this.disposed = true;
      this.inner?.dispose();
    },
  };
  loadStage().then((m) => {
    if (!m || proxy.disposed || !host.isConnected) return;
    proxy.inner = m.mountRiveAsset(host, id, { fallback, values: queued });
    proxy.inner.ready.then((ok) => {
      if (ok && !proxy.disposed) for (const k of fires.splice(0)) proxy.inner.fire(k);
    });
  });
  return proxy;
}

export const bookHostHTML = () =>
  `<div class="mk-book" data-mk-book aria-hidden="true">${BOOK_SVG}</div>`;

/** The growing book. values: { pagesTotal, pagesDone, current, ink }. Triggers: flip, added, finish. */
export function mountBook(host, values) {
  if (!host) return null;
  return lazyMount(host, "book-maker", host.querySelector(".mk-book-svg"), values);
}

export const micHostHTML = () =>
  `<span class="mk-mic" data-mk-mic aria-hidden="true">${MIC_SVG}</span>`;

/** The recording microphone: `level` follows the student's loudness (0-1), `recording` while the mic is open. */
export function mountMic(host) {
  if (!host) return null;
  return lazyMount(host, "voice-mic", host.querySelector(".mk-mic-svg"), {
    level: 0,
    recording: true,
    modelPlaying: false,
    playing: false,
  });
}
