// Shared EduWonderLab Rive Mathematics Engine
//
// Connects authoritative JavaScript math models (Learning Labs, Practice Studios,
// and Family Practice) to EduWonderLab's 7 reusable Rive assets via assets/rive/rive-stage.js.
//
// Core architectural guarantees:
//   1. Math logic in JS remains the sole source of truth; Rive only visualizes state.
//   2. Every host renders a complete semantic HTML/SVG fallback first (zero CLS, WCAG 2.2 AA).
//   3. Watermarked (Free-plan) assets stay off for ordinary visitors; ?rive=preview enables them.
//   4. Reduced motion, slow networks, or Rive errors keep the interactive fallback seamlessly usable.
import { mountRiveAsset, prefersReducedMotion, riveAllowed } from "./rive-stage.js";

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, Number.isFinite(n) ? n : lo));
const norm = (n, lo, hi) => (hi === lo ? 0.5 : clamp((Number(n) - lo) / (hi - lo), 0, 1));

/** Maps Learning Lab `model.kind` (or `kind:mode`) to a reusable Rive curriculum asset id. */
export const MODEL_TO_RIVE = Object.freeze({
  balance: "math-balance",
  inequality: "math-balance",
  expression: "algebra-tiles",
  factors: "algebra-tiles",
  power: "algebra-tiles",
  fraction: "algebra-tiles",
  array: "algebra-tiles",
  ratio: "ratio-percent",
  rate: "ratio-percent",
  conversion: "ratio-percent",
  percent: "ratio-percent",
  line: "number-coord",
  coordinates: "number-coord",
  growth: "number-coord",
  area: "geometry-morph",
  solid: "geometry-morph",
  data: "stats-balance",
  decimal: "stats-balance",
  division: "stats-balance",
});

export function riveAssetForModel(model) {
  if (!model || typeof model !== "object") return null;
  if (model.kind === "growth" && (model.mode === "ratio-graph" || model.mode === "rider")) {
    return "ratio-percent";
  }
  return MODEL_TO_RIVE[model.kind] || null;
}

export function riveAssetForUnit(unit) {
  const map = {
    2: "stats-balance",
    3: "ratio-percent",
    4: "ratio-percent",
    5: "geometry-morph",
    6: "algebra-tiles",
    7: "number-coord",
    8: "math-balance",
    9: "number-coord",
  };
  return map[Number(unit)] || null;
}

/**
 * Deterministic misconception classifier for mathematical reasoning feedback.
 * Never reveals the answer; returns a structured category + WIDA/TWR bilingual cue.
 */
export function detectMathMisconception({
  assetId,
  model = {},
  result = {},
  outcome = "exploring",
  direction = null,
} = {}) {
  if (outcome === "solved" || outcome === "correct") return "solved";
  if (outcome !== "miss" && outcome !== "incorrect") return "exploring";
  if (assetId === "math-balance") {
    if (result && typeof result.value === "number" && result.value !== 0) return "unbalanced";
    return "misconception";
  }
  if (assetId === "algebra-tiles") {
    return model.mode === "distribute" ? "partial_distribute" : "unlike_terms";
  }
  if (assetId === "ratio-percent") return "additive_trap";
  if (assetId === "number-coord") {
    return model.kind === "coordinates" ? "reversed_coords" : "sign_flip";
  }
  if (assetId === "geometry-morph") {
    return model.kind === "solid" ? "volume_sa_trap" : "perimeter_trap";
  }
  if (assetId === "stats-balance") return "mean_median_trap";
  return direction ? "exploring" : "exploring";
}

/**
 * WIDA Key Language Uses (Explain, Argue, Inform, Narrate) + The Writing Revolution
 * (Because/But/So) + bilingual Family Discussion prompts per Rive asset & state.
 */
const ESOL_PROMPTS = Object.freeze({
  "math-balance": {
    wida: "Explain",
    en: {
      exploring:
        "What changed on each side? Notice how the beam responds to keep both sides equal.",
      unbalanced:
        "The sides are not equal yet. Try adjusting so both sides match—because equal operations keep the scale level.",
      misconception:
        "Check both sides of the equation. If you change one side, what must happen to the other?",
      solved: "Balanced! Explain it: Both sides are equal because ___.",
      family: ["What changed?", "What stayed the same?", "How do you know both sides are equal?"],
    },
    es: {
      exploring:
        "¿Qué cambió en cada lado? Observa cómo responde la balanza para mantener ambos lados iguales.",
      unbalanced:
        "Los lados aún no son iguales. Ajusta para que coincidan, porque las operaciones iguales mantienen el equilibrio.",
      misconception:
        "Revisa ambos lados de la ecuación. Si cambias un lado, ¿qué debe pasar en el otro?",
      solved: "¡Equilibrada! Explícalo: Ambos lados son iguales porque ___.",
      family: [
        "¿Qué cambió?",
        "¿Qué se mantuvo igual?",
        "¿Cómo sabes que ambos lados son iguales?",
      ],
    },
  },
  "algebra-tiles": {
    wida: "Argue",
    en: {
      exploring: "Compare the equal groups with the expanded tiles. What stays the same?",
      partial_distribute:
        "Look closely at the constant tiles. Every group needs to be multiplied—not only the variable term.",
      unlike_terms:
        "Compare the tile shapes. Variable tiles and unit tiles represent different terms, so they cannot be merged.",
      solved: "Equivalent expressions! Complete: These forms are equivalent because ___, so ___.",
      family: ["What changed?", "What stayed the same?", "Can you explain another way?"],
    },
    es: {
      exploring: "Compara los grupos iguales con las fichas expandidas. ¿Qué se mantiene igual?",
      partial_distribute:
        "Mira las fichas de unidad. Cada grupo debe multiplicarse, no solo el término con variable.",
      unlike_terms:
        "Compara las formas. Las fichas de variable y de unidad son términos distintos, así que no se combinan.",
      solved: "¡Expresiones equivalentes! Completa: Son equivalentes porque ___, así que ___.",
      family: ["¿Qué cambió?", "¿Qué se mantuvo igual?", "¿Puedes explicarlo de otra manera?"],
    },
  },
  "ratio-percent": {
    wida: "Explain",
    en: {
      exploring: "Watch how both bars scale together. Is the relationship multiplying or adding?",
      additive_trap:
        "Check the scale factor: equivalent ratios multiply both parts by the same number, but adding changes the relationship.",
      solved:
        "Proportional match! Explain: When I multiply one quantity by ___, the other changes by ___.",
      family: ["What changed?", "What stayed the same?", "How do you know?"],
    },
    es: {
      exploring: "Observa cómo cambian ambas barras juntas. ¿La relación multiplica o suma?",
      additive_trap:
        "Revisa el factor de escala: las razones equivalentes multiplican ambas partes por el mismo número, pero sumar cambia la relación.",
      solved:
        "¡Relación proporcional! Explica: Cuando multiplico una cantidad por ___, la otra cambia por ___.",
      family: ["¿Qué cambió?", "¿Qué se mantuvo igual?", "¿Cómo lo sabes?"],
    },
  },
  "number-coord": {
    wida: "Inform",
    en: {
      exploring: "Notice the marker's direction from zero and its unsigned distance bar below.",
      reversed_coords:
        "Check the order (x, y): move horizontally along x first, then vertically along y.",
      sign_flip:
        "Compare direction and distance: negative numbers sit left/below zero, but distance from zero is always positive.",
      solved: "Exact location! Describe it: The point is at ___ because it moves ___ from zero.",
      family: ["What changed?", "What stayed the same?", "How do you know?"],
    },
    es: {
      exploring: "Observa la dirección desde cero y la barra de distancia sin signo abajo.",
      reversed_coords:
        "Revisa el orden (x, y): primero muévete horizontalmente en x y luego verticalmente en y.",
      sign_flip:
        "Compara dirección y distancia: los negativos están a la izquierda o abajo de cero, pero la distancia siempre es positiva.",
      solved: "¡Ubicación exacta! Descríbela: El punto está en ___ porque se mueve ___ desde cero.",
      family: ["¿Qué cambió?", "¿Qué se mantuvo igual?", "¿Cómo lo sabes?"],
    },
  },
  "geometry-morph": {
    wida: "Argue",
    en: {
      exploring:
        "Watch how moving a piece changes the outline, but does it change the space inside?",
      perimeter_trap:
        "Check what you are measuring: perimeter traces the outside edges, whereas area counts square units inside.",
      volume_sa_trap:
        "Separate surface area from volume: surface area covers the outside faces, but volume fills the space inside.",
      solved: "Measurement confirmed! Explain: The area/surface stays ___ because ___.",
      family: ["What changed?", "What stayed the same?", "How do you know?"],
    },
    es: {
      exploring:
        "Observa cómo mover una pieza cambia el contorno, pero ¿cambia el espacio interior?",
      perimeter_trap:
        "Revisa qué mides: el perímetro rodea los bordes, mientras que el área cuenta las unidades cuadradas dentro.",
      volume_sa_trap:
        "Separa área superficial y volumen: el área superficial cubre las caras externas, pero el volumen llena el interior.",
      solved: "¡Medida confirmada! Explica: El área o superficie es ___ porque ___.",
      family: ["¿Qué cambió?", "¿Qué se mantuvo igual?", "¿Cómo lo sabes?"],
    },
  },
  "stats-balance": {
    wida: "Argue",
    en: {
      exploring: "Compare the teal mean fulcrum and the blue median bar as values move.",
      mean_median_trap:
        "Watch the extreme value: an outlier pulls the mean strongly, but the median stays near the middle.",
      solved: "Data insight! Complete: The mean moved ___ because ___, but the median ___.",
      family: ["What changed?", "What stayed the same?", "How do you know?"],
    },
    es: {
      exploring:
        "Compara el fulcro verde de la media con la barra azul de la mediana al mover los datos.",
      mean_median_trap:
        "Observa el valor extremo: un valor atípico jala mucho la media, pero la mediana se queda cerca del centro.",
      solved:
        "¡Hallazgo de datos! Completa: La media se movió ___ porque ___, pero la mediana ___.",
      family: ["¿Qué cambió?", "¿Qué se mantuvo igual?", "¿Cómo lo sabes?"],
    },
  },
});

export function getEsolSupport(assetId, status = "exploring", lang = "en") {
  const entry = ESOL_PROMPTS[assetId] || ESOL_PROMPTS["ratio-percent"];
  const locale = lang === "es" ? entry.es : entry.en;
  const text = locale[status] || locale.exploring;
  return {
    wida: entry.wida,
    prompt: text,
    familyPrompts: locale.family,
  };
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
  const status = detectMathMisconception({ assetId, model, values: nums, result, outcome });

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
            : status === "misconception"
              ? "misconception"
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
    const posX = clamp(a / 10, -1, 1);
    const posY =
      mode === "number_line"
        ? 0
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

  function renderCoach(mapped) {
    const l = typeof lang === "function" ? lang() : lang || "en";
    const esol = getEsolSupport(assetId, mapped.status || "exploring", l);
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
