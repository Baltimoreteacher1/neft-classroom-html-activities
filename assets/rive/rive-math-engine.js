// Shared EduWonderLab Rive Mathematics Engine
//
// Connects authoritative JavaScript math models (Learning Labs, Practice Studios,
// and Family Practice) to EduWonderLab's reusable Rive assets via assets/rive/rive-stage.js.
// WHICH asset a model gets, and what the coach says, live in ./rive-map.mjs (pure; also read by
// validate:rive-alignment and the inventory). Where no asset shows the lesson's mathematics there is none.
//
// Core architectural guarantees:
//   1. Math logic in JS remains the sole source of truth; Rive only visualizes state.
//   2. Every host renders a complete semantic HTML/SVG fallback first (zero CLS, WCAG 2.2 AA).
//   3. Watermarked (Free-plan) assets stay off for ordinary visitors; ?rive=preview enables them.
//   4. Reduced motion, slow networks, or Rive errors keep the interactive fallback seamlessly usable.
import { coachStatus, coachText, modelKey, riveAssetForModel } from "./rive-map.mjs";
import { mountRiveAsset, prefersReducedMotion, riveAllowed } from "./rive-stage.js";

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, Number.isFinite(n) ? n : lo));
const norm = (n, lo, hi) => (hi === lo ? 0.5 : clamp((Number(n) - lo) / (hi - lo), 0, 1));

export { RIVE_MAP, riveAssetForModel } from "./rive-map.mjs";

/**
 * The Rive `status` highlight for an outcome. It draws a trap only where the asset's art depicts the misconception the
 * lesson's prompt names; otherwise a miss stays neutral ("exploring" / the asset's resting state). Never decides
 * correctness: `outcome` comes from the host's own check.
 */
export function detectMathMisconception({ assetId, model = {}, result = {}, outcome = "exploring" } = {}) {
  const status = coachStatus(outcome);
  if (status === "solved") return "solved";
  if (status !== "miss") return "exploring";
  const key = modelKey(model);
  if (assetId === "math-balance") return "unbalanced";
  if (assetId === "algebra-tiles") return key === "expression:distribute" ? "partial_distribute" : "exploring";
  if (assetId === "ratio-percent")
    return ["ratio", "conversion", "growth"].includes(model.kind) ? "additive_trap" : "exploring";
  if (assetId === "number-coord") {
    if (model.kind === "coordinates") return "reversed_coords";
    if (model.kind === "line") return "sign_flip";
    return "exploring";
  }
  if (assetId === "geometry-morph") {
    if (model.kind === "solid") return "volume_sa_trap";
    if (key === "area:parallelogram") return "perimeter_trap";
    return "exploring";
  }
  if (assetId === "stats-balance") return key === "data:outlier" ? "mean_median_trap" : "exploring";
  return "exploring";
}

/** Bilingual coach text for this lesson's model (rive-map.mjs RIVE_PROMPTS). Null when the pair has no words. */
export function getEsolSupport(assetId, model, outcome = "exploring", lang = "en") {
  return coachText(assetId, model, outcome, lang);
}

/**
 * Pure deterministic mapper: converts authoritative JS mathematical state into
 * Rive ViewModel properties for the chosen curriculum asset.
 */
export function mapMathStateToRive(
  assetId,
  { model = {}, values = [], result = {}, outcome = "exploring", op = "idle" } = {},
) {
  const nums = Array.isArray(values) ? values.map(Number).filter(Number.isFinite) : [];
  const a = nums[0] ?? 0;
  const b = nums[1] ?? 0;
  const c = nums[2] ?? 0;
  const status = detectMathMisconception({ assetId, model, result, outcome });

  if (assetId === "math-balance") {
    const lhs = Number.isFinite(result?.lhs) ? result.lhs : a;
    const rhs = Number.isFinite(result?.rhs) ? result.rhs : b || 10;
    const diff = Number.isFinite(result?.value) ? result.value : lhs - rhs;
    const scale = Math.max(10, Math.abs(lhs) + Math.abs(rhs));
    const balanced = Math.abs(diff) < 1e-6;
    return {
      tilt: balanced ? 0 : clamp(-diff / Math.max(8, scale * 0.5), -1, 1),
      leftLoad: clamp(Math.abs(lhs) / Math.max(1, scale), 0.1, 1),
      rightLoad: clamp(Math.abs(rhs) / Math.max(1, scale), 0.1, 1),
      status:
        outcome === "solved"
          ? "solved"
          : balanced
            ? "balanced"
            : "unbalanced",
      op,
    };
  }

  if (assetId === "algebra-tiles") {
    const groups = clamp(Math.round(a || 3), 1, 6);
    const distributed = outcome === "solved" || Boolean(model.mode === "distribute" && c > 0);
    return {
      groups,
      xScale: norm(Math.abs(c || a || 4), 0, 12),
      unitScale: norm(Math.abs(b || 4), 0, 12),
      distributed,
      status: status === "exploring" ? (distributed ? "expanded" : "grouped") : status,
    };
  }

  if (assetId === "ratio-percent") {
    const mode =
      model.kind === "percent"
        ? "percent"
        : model.kind === "rate" || model.mode === "unit-rate"
          ? "rate_compare"
          : "tape";
    const maxVal = Math.max(10, Math.abs(a), Math.abs(b), 1);
    const pct =
      model.kind === "percent" ? clamp(a / 100, 0, 1) : clamp(a / Math.max(1, a + b), 0, 1);
    return {
      partA: clamp(Math.abs(a) / maxVal, 0.05, 1),
      partB: clamp(Math.abs(b || maxVal * 0.5) / maxVal, 0.05, 1),
      percent: pct,
      mode,
      status,
    };
  }

  if (assetId === "number-coord") {
    const mode =
      model.kind === "coordinates"
        ? "coordinate"
        : model.kind === "growth"
          ? "io_machine"
          : "number_line";
    // growth: the point is (input, output) of the lesson's own rule y = a·x + b, at x = values[2]
    const out = Number.isFinite(result?.value) ? result.value : a * c + b;
    // (Units 1 and 10 growth labs keep the earlier placement, unchanged at Joel's word.)
    const unit9 = model.kind === "growth" && ["table", "weather", "fees"].includes(model.mode);
    const posX = unit9 ? clamp(c / 12, 0, 1) : clamp(a / 10, -1, 1);
    const posY =
      mode === "number_line"
        ? 0
        : unit9
          ? clamp(out / 108, 0, 1)
          : clamp(model.kind === "growth" ? (result?.value ?? b) / 40 : b / 10, -1, 1);
    const magnitude = clamp(Math.hypot(posX, posY) / 1.414, 0, 1);
    return { posX, posY, magnitude, mode, status };
  }

  if (assetId === "geometry-morph") {
    const mode =
      model.kind === "solid"
        ? "prism_net"
        : model.mode === "triangle"
          ? "triangle"
          : "parallelogram";
    return {
      baseScale: norm(a || 6, 1, 15),
      heightScale: norm(b || 5, 1, 12),
      morph: outcome === "solved" ? 1 : norm(c || 0, 0, 10),
      mode,
      status,
    };
  }

  if (assetId === "stats-balance") {
    const sorted = [...nums].sort((x, y) => x - y);
    const lo = Math.min(0, sorted[0] ?? 0);
    const hi = Math.max(10, sorted[sorted.length - 1] ?? 10);
    const mean = Number.isFinite(result?.mean)
      ? result.mean
      : nums.length
        ? nums.reduce((s, n) => s + n, 0) / nums.length
        : 5;
    const median = Number.isFinite(result?.median)
      ? result.median
      : sorted.length
        ? sorted[Math.floor(sorted.length / 2)]
        : 5;
    const outlier = sorted.length ? sorted[sorted.length - 1] : hi;
    const spread = Number.isFinite(result?.iqr)
      ? norm(result.iqr, 0, hi - lo || 10)
      : norm((sorted[sorted.length - 1] ?? 6) - (sorted[0] ?? 2), 0, Math.max(10, hi - lo));
    return {
      meanPos: norm(mean, lo, hi),
      medianPos: norm(median, lo, hi),
      outlierPos: norm(outlier, lo, hi),
      spread,
      status,
    };
  }

  return {};
}

/**
 * Mounts a synchronized Rive Mathematics companion inside `host`, complete with
 * semantic HTML fallback, WIDA/TWR bilingual ESOL prompt, reduced-motion handling,
 * and lifecycle disposal.
 */
export function createRiveMathController(
  host,
  { assetId, model = {}, lang = () => "en", showFamilyPrompts = false, initial = {} } = {},
) {
  if (!host || !assetId) {
    return {
      sync() {},
      setFeedback() {},
      reset() {},
      snapshot() {
        return null;
      },
      dispose() {},
    };
  }
  const state = {
    assetId,
    model,
    values: [...(initial.values || model.values || [])],
    result: initial.result || {},
    outcome: "exploring",
    op: "idle",
    hintLevel: 0,
  };

  host.classList.add("ewl-rive-math");
  host.dataset.riveAsset = assetId;
  host.innerHTML =
    `<div class="ewl-rive-math__frame">` +
    `<div class="ewl-rive-math__stage">` +
    `<div class="ewl-rive-math__fallback" role="img" aria-label="Interactive math visual"></div>` +
    `</div>` +
    `<div class="ewl-rive-math__coach" aria-live="polite">` +
    `<span class="ewl-rive-math__wida"></span>` +
    `<p class="ewl-rive-math__prompt"></p>` +
    (showFamilyPrompts ? `<ul class="ewl-rive-math__family"></ul>` : "") +
    `</div>` +
    `</div>`;

  const stageEl = host.querySelector(".ewl-rive-math__stage");
  const fbEl = host.querySelector(".ewl-rive-math__fallback");
  const widaEl = host.querySelector(".ewl-rive-math__wida");
  const promptEl = host.querySelector(".ewl-rive-math__prompt");
  const familyEl = host.querySelector(".ewl-rive-math__family");

  Object.assign(stageEl.style, {
    position: "relative",
    width: "100%",
    maxWidth: "360px",
    aspectRatio: "360 / 170",
    margin: "0 auto",
  });
  Object.assign(fbEl.style, {
    width: "100%",
    height: "100%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: "12px",
    border: "1px solid #cbd5e1",
    background: "#f8fafc",
    color: "#1e293b",
    fontSize: "13px",
    padding: "8px 12px",
    boxSizing: "border-box",
    textAlign: "center",
  });

  const initialProps = mapMathStateToRive(assetId, state);
  const ctl = mountRiveAsset(stageEl, assetId, {
    fallback: fbEl,
    values: initialProps,
  });

  function renderCoach() {
    const l = typeof lang === "function" ? lang() : lang || "en";
    const esol = getEsolSupport(assetId, state.model, state.outcome, l);
    if (!esol) return;
    if (widaEl) widaEl.textContent = `WIDA · ${esol.wida}`;
    if (promptEl) {
      promptEl.textContent = esol.prompt;
      promptEl.lang = l === "es" ? "es" : "en";
    }
    if (familyEl) {
      familyEl.innerHTML = esol.familyPrompts.map((q) => `<li>${q}</li>`).join("");
    }
    const eq = state.result?.equation || `${model.kind || assetId}`;
    fbEl.setAttribute("aria-label", `${eq}. ${esol.prompt}`);
    fbEl.textContent = eq;
  }

  renderCoach(initialProps);

  return {
    get active() {
      return ctl.active;
    },
    sync(next = {}) {
      if (next.values) state.values = [...next.values];
      if (next.result) state.result = next.result;
      if (next.model) state.model = next.model;
      if (next.outcome) state.outcome = next.outcome;
      if (next.op) state.op = next.op;
      const mapped = mapMathStateToRive(assetId, state);
      for (const [k, v] of Object.entries(mapped)) ctl.set(k, v);
      renderCoach(mapped);
      return mapped;
    },
    setFeedback(outcome, { op = "idle", hintLevel } = {}) {
      state.outcome = outcome;
      state.op = op;
      if (typeof hintLevel === "number") state.hintLevel = hintLevel;
      const mapped = mapMathStateToRive(assetId, state);
      for (const [k, v] of Object.entries(mapped)) ctl.set(k, v);
      renderCoach(mapped);
      return mapped;
    },
    reset(initialValues) {
      state.outcome = "exploring";
      state.op = "idle";
      state.hintLevel = 0;
      if (initialValues) state.values = [...initialValues];
      const mapped = mapMathStateToRive(assetId, state);
      for (const [k, v] of Object.entries(mapped)) ctl.set(k, v);
      renderCoach(mapped);
      return mapped;
    },
    snapshot() {
      return {
        assetId,
        values: [...state.values],
        outcome: state.outcome,
        hintLevel: state.hintLevel,
        reducedMotion: prefersReducedMotion(),
        riveAllowed: riveAllowed(),
      };
    },
    dispose() {
      ctl.dispose();
    },
  };
}

/**
 * Mounts the reusable bilingual Family Math Guide (`family-guide.riv`) over an
 * existing Family Practice avatar/buddy host without shifting layout.
 */
export function createFamilyGuideController(host, { fallback, accent = "#0d7a74" } = {}) {
  if (!host) {
    return { setMood() {}, setStage() {}, setProgress() {}, setSpeaking() {}, dispose() {} };
  }
  const ctl = mountRiveAsset(host, "family-guide", {
    fallback,
    values: {
      mood: "welcoming",
      mouthOpen: false,
      progress: 0,
      stage: "see",
      accent,
    },
  });
  return {
    get active() {
      return ctl.active;
    },
    ready: ctl.ready,
    setMood(mood) {
      ctl.set("mood", mood);
    },
    setStage(stage) {
      ctl.set("stage", stage);
    },
    setProgress(p) {
      ctl.set("progress", clamp(Number(p), 0, 1));
    },
    setSpeaking(speaking) {
      ctl.set("mouthOpen", Boolean(speaking));
    },
    setAccent(hex) {
      if (typeof hex === "string" && /^#[0-9a-f]{6}$/i.test(hex)) ctl.set("accent", hex);
    },
    dispose() {
      ctl.dispose();
    },
  };
}

/**
 * Lazy-loaded Family Practice binder (keeps homework-v4 bundle weight near zero).
 * Connects #hw_v4_card .hw-v4-stage to family-guide.riv and tracks mood, goal progress, and tab stage.
 */
export function attachFamilyGuide(doc, body, getSnapshot) {
  const stage = doc.querySelector("#hw_v4_card .hw-v4-stage");
  if (!stage) return null;
  const fb = stage.querySelector(".hw-v4-buddy");
  const guide = createFamilyGuideController(stage, { fallback: fb });
  const MOOD_MAP = {
    sleep: "resting",
    idle: "welcoming",
    think: "encouraging",
    cheer: "celebrating",
  };
  const TAB_STAGE = {
    connect: ["see", "explaining"],
    explore: ["try_together", "demonstrating"],
    check: ["try_solo", "listening"],
    improve: ["explain", "thinking"],
    done: ["explain", "celebrating"],
  };
  const sync = () => {
    const snap = typeof getSnapshot === "function" ? getSnapshot() : { done: 0, goal: 4 };
    guide.setProgress(Math.min(1, snap.done / Math.max(1, snap.goal)));
    const rawMood = fb?.dataset?.mood;
    if (rawMood && MOOD_MAP[rawMood]) guide.setMood(MOOD_MAP[rawMood]);
  };
  sync();
  if (typeof MutationObserver === "function") {
    if (fb)
      new MutationObserver(sync).observe(fb, {
        attributes: true,
        attributeFilter: ["data-mood", "data-level"],
      });
    new MutationObserver(() => {
      const pair = TAB_STAGE[body.dataset.activeTab];
      if (pair) {
        guide.setStage(pair[0]);
        guide.setMood(pair[1]);
      }
    }).observe(body, { attributes: true, attributeFilter: ["data-active-tab"] });
  }
  return guide;
}

/**
 * Lazy-loaded Family Practice Explore (#hw_motion) Rive concept companion binder.
 */
export function attachMotionRive(stage, key, values, langFn) {
  if (!stage || !key) return null;
  const [kind, mode = ""] = String(key).split(":");
  const model = { kind, mode, values };
  const assetId = riveAssetForModel(model);
  if (!assetId) return null;
  const box = stage.ownerDocument.createElement("div");
  box.className = "hw-motion-rive";
  stage.appendChild(box);
  return createRiveMathController(box, {
    assetId,
    model,
    lang: langFn,
    showFamilyPrompts: true,
    initial: { values },
  });
}

/**
 * Zero-bloat boot hook invoked by curriculum/family-connections/shared/family-shell.js
 * on every /lessons/<id>/homework.html page. Observes #hw_v4_card and #hw_motion so
 * family-guide.riv and the lesson's math Rive companion attach lazily with 0 KB added
 * to the blocking homework bundles.
 */
export function bootFamilyHomeworkRive(doc) {
  if (!doc || !doc.body) return;
  let guideAttached = false;
  let motionAttached = false;
  const tryAttach = () => {
    if (!guideAttached && doc.querySelector("#hw_v4_card .hw-v4-stage")) {
      guideAttached = true;
      const snapFn = () => {
        try {
          if (typeof globalThis.hwGoalSnapshot === "function") return globalThis.hwGoalSnapshot();
        } catch {}
        const all = doc.querySelectorAll(".problem-section");
        const done = doc.querySelectorAll(
          ".problem-section.correct, .problem-section.reviewed",
        ).length;
        return { done, goal: Math.max(1, Math.min(5, all.length)) };
      };
      attachFamilyGuide(doc, doc.body, snapFn);
    }
    const motionHost = doc.getElementById("hw_motion");
    const motionStage = motionHost?.querySelector("[data-motion-stage]");
    if (!motionAttached && motionStage && !motionStage.querySelector(".hw-motion-rive")) {
      motionAttached = true;
      const key = motionHost.getAttribute("data-k") || "";
      const values = (motionHost.getAttribute("data-v") || "")
        .split(",")
        .map(Number)
        .filter(Number.isFinite);
      const langFn = () => (doc.body.classList.contains("lang-mode-es") ? "es" : "en");
      attachMotionRive(motionStage, key, values, langFn);
    }
  };
  tryAttach();
  if (typeof MutationObserver === "function") {
    const mo = new MutationObserver(() => {
      tryAttach();
      if (guideAttached && motionAttached) mo.disconnect();
    });
    mo.observe(doc.body, { childList: true, subtree: true });
  }
}
