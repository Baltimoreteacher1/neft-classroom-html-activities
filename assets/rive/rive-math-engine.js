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

const LESSON_ASSETS = new Set([
  "long-division",
  "fraction-groups",
  "decimal-place",
  "exponent-grow",
  "factor-multiple",
  "data-shape",
]);
const gcd = (x, y) => (y ? gcd(y, x % y) : Math.abs(x));
const median = (sorted) => {
  if (!sorted.length) return 0;
  const m = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[m] : (sorted[m - 1] + sorted[m]) / 2;
};

/**
 * The Rive `status` highlight for an outcome. It draws a trap only where the asset's art depicts the misconception the
 * lesson's prompt names; otherwise a miss stays neutral ("exploring" / the asset's resting state). Never decides
 * correctness: `outcome` comes from the host's own check.
 */
export function detectMathMisconception({
  assetId,
  model = {},
  result = {},
  outcome = "exploring",
} = {}) {
  const status = coachStatus(outcome);
  if (status === "solved") return "solved";
  if (status !== "miss") return "exploring";
  const key = modelKey(model);
  if (assetId === "math-balance") return "unbalanced";
  if (assetId === "algebra-tiles")
    return key === "expression:distribute" ? "partial_distribute" : "exploring";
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
  // the lesson-specific companions each draw their own lesson's misconception as "miss"
  if (LESSON_ASSETS.has(assetId)) return "miss";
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
      status: outcome === "solved" ? "solved" : balanced ? "balanced" : "unbalanced",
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

  // ---- lesson-specific companions: every value below is the lab model's own number, normalized ----
  if (assetId === "long-division") {
    const q = b > 0 ? a / b : 0;
    const whole = Math.floor(q + 1e-9);
    return {
      groups: Math.min(12, whole),
      groupFrac: a > 0 ? clamp(b / a, 0, 1) : 0,
      remainderFrac: a > 0 ? clamp((a - whole * b) / a, 0, 1) : 0,
      moreGroups: whole > 12,
      decimalShift: !Number.isInteger(a) || !Number.isInteger(b),
      status,
    };
  }

  if (assetId === "fraction-groups") {
    const serving = c > 0 ? b / c : 0;
    const q = serving > 0 ? a / serving : 0;
    const whole = Math.floor(q + 1e-9);
    return {
      supplyFrac: clamp(a / 8, 0, 1),
      servingFrac: clamp(serving / 8, 0, 1),
      groups: Math.min(16, whole),
      partialFrac: clamp(q - whole, 0, 1),
      moreGroups: whole > 16,
      status,
    };
  }

  if (assetId === "decimal-place") {
    // receipt: price × items; columns: the sum or difference the column model computed (its own result.value)
    const total = Number.isFinite(result?.value) ? result.value : a * b;
    const cents = Math.round(Math.abs(total) * 100);
    return {
      tens: Math.min(9, Math.floor(cents / 1000)),
      ones: Math.floor(cents / 100) % 10,
      tenths: Math.floor(cents / 10) % 10,
      hundredths: cents % 10,
      status,
    };
  }

  if (assetId === "exponent-grow") {
    const base = Math.max(1, a);
    const exp = clamp(Math.round(b), 1, 5);
    const power = base ** exp;
    const h = (k) => (k <= exp ? clamp(base ** k / power, 0, 1) : 0);
    return {
      shown: exp,
      h1: h(1),
      h2: h(2),
      h3: h(3),
      h4: h(4),
      h5: h(5),
      productH: clamp((base * exp) / power, 0, 1),
      addH: clamp(c / Math.max(1, power + c), 0, 1),
      status,
    };
  }

  if (assetId === "factor-multiple") {
    const g = gcd(Math.round(a), Math.round(b)) || 1;
    const lcm = (a * b) / g;
    const shown = Math.min(lcm, 180);
    return {
      mode: model.mode === "lcm" ? "lcm" : "gcf",
      stepA: clamp(a / shown, 0, 1),
      stepB: clamp(b / shown, 0, 1),
      meet: clamp(lcm / shown, 0, 1),
      lenA: clamp(a / 36, 0, 1),
      lenB: clamp(b / 36, 0, 1),
      blockFrac: clamp(g / 36, 0, 1),
      status,
    };
  }

  if (assetId === "data-shape") {
    const sorted = [...nums].sort((x, y) => x - y);
    const counts = [0, 0, 0, 0, 0, 0];
    for (const v of sorted) counts[Math.min(5, Math.floor(clamp(v, 0, 50) / (50 / 6)))]++;
    const top = Math.max(1, ...counts);
    const half = Math.floor(sorted.length / 2);
    const pick = (k, fallback) => (Number.isFinite(result?.[k]) ? result[k] : fallback);
    const pos = (v) => clamp(v / 50, 0, 1);
    return {
      mode: model.mode === "box" ? "box" : model.mode === "spread" ? "spread" : "histogram",
      b1: counts[0] / top,
      b2: counts[1] / top,
      b3: counts[2] / top,
      b4: counts[3] / top,
      b5: counts[4] / top,
      b6: counts[5] / top,
      minPos: pos(pick("min", sorted[0] ?? 0)),
      q1Pos: pos(pick("q1", median(sorted.slice(0, half)))),
      medPos: pos(pick("median", median(sorted))),
      q3Pos: pos(pick("q3", median(sorted.slice(Math.ceil(sorted.length / 2))))),
      maxPos: pos(pick("max", sorted.at(-1) ?? 0)),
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
  {
    assetId,
    model = {},
    lang = () => "en",
    showFamilyPrompts = false,
    showWida = true,
    describe = null,
    initial = {},
  } = {},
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
    borderRadius: "8px",
    // design tokens where the host has them (Family Practice: assets/design/family/tokens.css), else the lab's palette
    border: "1px solid var(--fm-border, #cbd5e1)",
    background: "var(--fm-sunken, #f8fafc)",
    color: "var(--fm-text, #1e293b)",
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
    if (widaEl) widaEl.textContent = showWida ? `WIDA · ${esol.wida}` : "";
    if (promptEl) {
      promptEl.textContent = esol.prompt;
      promptEl.lang = l === "es" ? "es" : "en";
    }
    if (familyEl) {
      familyEl.innerHTML = esol.familyPrompts.map((q) => `<li>${q}</li>`).join("");
    }
    // a host where the readout would give away the answer (Family Practice predicts first) passes its own words
    const eq = describe ? describe(l) : state.result?.equation || `${model.kind || assetId}`;
    fbEl.setAttribute("aria-label", `${eq}. ${esol.prompt}`);
    fbEl.textContent = eq;
  }

  host.dataset.riveValues = JSON.stringify(initialProps);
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
      host.dataset.riveValues = JSON.stringify(mapped);
      renderCoach(mapped);
      return mapped;
    },
    setFeedback(outcome, { op = "idle", hintLevel } = {}) {
      state.outcome = outcome;
      state.op = op;
      if (typeof hintLevel === "number") state.hintLevel = hintLevel;
      const mapped = mapMathStateToRive(assetId, state);
      for (const [k, v] of Object.entries(mapped)) ctl.set(k, v);
      host.dataset.riveValues = JSON.stringify(mapped);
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
      host.dataset.riveValues = JSON.stringify(mapped);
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
 * Family Practice "See it move" (#hw_motion): the lesson's Rive companion under the lesson's own animated figure, which
 * stays as the fallback. Ungraded (predict, test, talk): the coach only explores, never marks a miss. It follows the
 * figure: whenever the family changes a number, the figure's own values are read back and re-mapped.
 */
export function attachMotionRive(stage, key, values, langFn) {
  if (!stage || !key) return null;
  const [kind, mode = ""] = String(key).split(":");
  const model = { kind, mode, values };
  const assetId = riveAssetForModel(model);
  if (!assetId) return null;
  const doc = stage.ownerDocument;
  const box = doc.createElement("div");
  box.className = "hw-motion-rive";
  // beside the stage, not inside it: the lesson's figure mounts into the stage asynchronously and owns its children
  stage.after(box);
  const ctl = createRiveMathController(box, {
    assetId,
    model,
    lang: langFn,
    showFamilyPrompts: true,
    showWida: false,
    describe: (l) =>
      l === "es"
        ? "Un dibujo en movimiento con los mismos números que el modelo de arriba."
        : "A moving picture of the same numbers as the model above.",
    initial: { values },
  });
  // the lab's own evaluator gives the readout values some companions draw (sums, statistics)
  let evaluate = null;
  import("/curriculum/learning-labs/shared/math.mjs")
    .then((m) => {
      evaluate = m.evaluate;
      follow();
    })
    .catch(() => {});
  const current = () => {
    const view = doc.defaultView?.hwMotionView;
    const v = typeof view?.values === "function" ? view.values() : null;
    return Array.isArray(v) && v.length ? v : values;
  };
  const follow = () => {
    const v = current().map(Number);
    let result = {};
    try {
      if (evaluate) result = evaluate(model, v);
    } catch {}
    ctl.sync({ values: v, result });
  };
  const later = () => setTimeout(follow, 0);
  const card = stage.parentElement || stage;
  card.addEventListener("input", later);
  card.addEventListener("click", later);
  new MutationObserver(() => ctl.sync({})).observe(doc.body, {
    attributes: true,
    attributeFilter: ["class"],
  });
  return ctl;
}

/**
 * Boot hook for /lessons/<id>/homework, called by curriculum/family-connections/shared/family-shell.js once a Rive host
 * exists: the practice card's stage (#hw_v4_card, built when the family starts practising) for the Family Math Guide,
 * and the "See it move" stage (Try Together) for the lesson's companion. Neither exists on first view, so no page pays
 * for Rive until the family opens one. Hosts that appear later are attached when they appear.
 */
export function bootFamilyHomeworkRive(doc) {
  if (!doc?.body) return;
  let guide = false;
  let motion = false;
  const attach = () => {
    if (!guide && doc.querySelector("#hw_v4_card .hw-v4-stage")) {
      guide = true;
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
    const host = doc.getElementById("hw_motion");
    const stage = host?.querySelector("[data-motion-stage]");
    if (!motion && stage && !host.querySelector(".hw-motion-rive")) {
      motion = true;
      const key = host.getAttribute("data-k") || "";
      const values = (host.getAttribute("data-v") || "")
        .split(",")
        .map(Number)
        .filter(Number.isFinite);
      const langFn = () => (doc.body.classList.contains("lang-mode-es") ? "es" : "en");
      attachMotionRive(stage, key, values, langFn);
    }
    return guide && motion;
  };
  if (attach() || typeof MutationObserver !== "function") return;
  const mo = new MutationObserver(() => attach() && mo.disconnect());
  mo.observe(doc.body, { childList: true, subtree: true });
}
