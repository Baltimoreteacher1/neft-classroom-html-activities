// Science of Reading Rive stage controllers (docs/rive/README.md).
//
// Two licensed Rive state-machine companions bring phonics to life while preserving 100% HTML/SVG
// meaning underneath when Rive is off, loading, unsupported, or prefers-reduced-motion is active:
//   1. "phonics-mouth" (rive/phonics-mouth/) — Speech-to-Print Articulation & Voiced Throat-Buzz Coach
//   2. "blending-train" (rive/blending-train/) — Continuous Blending Track & Magic Silent-E Arch
//
// Host JS computes every articulatory feature, phoneme count, blend percentage, and check verdict.
// Rive never evaluates answers or stores text.

let stagePromise = null;
const loadStage = () => (stagePromise ||= import("/assets/rive/rive-stage.js").catch(() => null));

function createProxy(host, assetId, fallback, initialValues) {
  const queued = { ...initialValues };
  const proxy = {
    inner: null,
    disposed: false,
    set(key, value) {
      queued[key] = value;
      if (host?.dataset) host.dataset[`rive_${key}`] = String(value);
      this.inner?.set(key, value);
    },
    fire(name) {
      if (host?.dataset) host.dataset.riveLastTrigger = name;
      this.inner?.fire(name);
    },
    dispose() {
      this.disposed = true;
      this.inner?.dispose();
    },
  };
  if (host?.dataset) {
    for (const [k, v] of Object.entries(initialValues)) {
      host.dataset[`rive_${k}`] = String(v);
    }
  }
  loadStage().then((mod) => {
    if (!mod || proxy.disposed || !host?.isConnected) return;
    proxy.inner = mod.mountRiveAsset(host, assetId, {
      fallback,
      values: { ...queued },
    });
  });
  return proxy;
}

/** Map any phoneme / articulation descriptor to deterministic Mouth Coach view-model properties. */
export function mouthValuesFor(item = {}) {
  const rawShape = String(item.shape || "open").toLowerCase();
  const shapeMap = {
    smile: "smile",
    open: "open",
    "open-wide": "open_wide",
    open_wide: "open_wide",
    round: "round",
    "tight-round": "pursed",
    pursed: "pursed",
    "lip-teeth": "lip_teeth",
    lip_teeth: "lip_teeth",
    closed: "closed_lips",
    closed_lips: "closed_lips",
    tongue: "tongue_tip",
    tongue_tip: "tongue_tip",
  };
  const airflowMap = {
    none: "none",
    vowel: "stream",
    puff: "puff",
    stop: "puff",
    stream: "stream",
    fricative: "stream",
    glide: "stream",
    nasal: "nasal",
  };
  return {
    mouthShape: shapeMap[rawShape] || "open",
    airflow: airflowMap[String(item.airflow || "stream").toLowerCase()] || "stream",
    voiced: item.voiced !== false,
    speaking: Boolean(item.speaking),
  };
}

/** Map a word's phoneme/grapheme boxes & blend state to deterministic BlendingTrain view-model properties. */
export function blendingValuesFor(opts = {}) {
  const boxesTotal = Math.max(2, Math.min(4, Number(opts.boxesTotal) || 3));
  const boxesFilled = Math.max(0, Math.min(boxesTotal, Number(opts.boxesFilled) ?? boxesTotal));
  const blendProgress = Math.max(0, Math.min(100, Math.round(Number(opts.blendProgress) || 0)));
  return {
    boxesTotal,
    boxesFilled,
    blendProgress,
    magicE: Boolean(opts.magicE),
    wordComplete: Boolean(opts.wordComplete),
  };
}

const activeControllers = new WeakMap();

export function mountPhonicsMouthRive(root, selector = "[data-sor-mouth-stage]", item = {}) {
  const host = root?.querySelector?.(selector);
  if (!host) return null;
  activeControllers.get(host)?.dispose();
  const fallback = host.querySelector("[data-sor-rive-fallback]") || host.firstElementChild;
  const ctl = createProxy(host, "phonics-mouth", fallback, mouthValuesFor(item));
  activeControllers.set(host, ctl);
  return ctl;
}

export function mountBlendingTrainRive(root, selector = "[data-sor-blend-stage]", opts = {}) {
  const host = root?.querySelector?.(selector);
  if (!host) return null;
  activeControllers.get(host)?.dispose();
  const fallback = host.querySelector("[data-sor-rive-fallback]") || host.firstElementChild;
  const ctl = createProxy(host, "blending-train", fallback, blendingValuesFor(opts));
  activeControllers.set(host, ctl);
  return ctl;
}
