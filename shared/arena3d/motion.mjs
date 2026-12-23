// Motion preference and frame-rate independent motion math shared by the 3D activities.
// A student's own choice ("full" or "calm") wins; without one, the device setting decides.

const KEY = "ewl-motion";
const reducedQuery = () => globalThis.matchMedia?.("(prefers-reduced-motion: reduce)");

export function storedMotion() {
  try {
    const value = globalThis.localStorage?.getItem(KEY);
    return value === "full" || value === "calm" ? value : null;
  } catch {
    return null;
  }
}

export function prefersCalm() {
  const stored = storedMotion();
  return stored ? stored === "calm" : Boolean(reducedQuery()?.matches);
}

export function rememberMotion(calm) {
  try {
    globalThis.localStorage?.setItem(KEY, calm ? "calm" : "full");
  } catch {
    // Private browsing: the choice lasts for this page only.
  }
}

/** Fraction of the remaining distance to cover this frame. Identical feel at 30, 60 or 120 fps. */
export const blend = (lambda, dt) => 1 - Math.exp(-lambda * dt);
export const damp = (value, goal, lambda, dt) => value + (goal - value) * blend(lambda, dt);

export function dampAngle(value, goal, lambda, dt) {
  const turn = Math.atan2(Math.sin(goal - value), Math.cos(goal - value));
  return value + turn * blend(lambda, dt);
}

export const ease = {
  linear: (t) => t,
  outCubic: (t) => 1 - (1 - t) ** 3,
  inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  outBack: (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2,
  outElastic: (t) => (t === 0 || t === 1 ? t : 2 ** (-10 * t) * Math.sin((t * 10 - 0.75) * 2.0944) + 1),
};

/** A tiny tween list driven by the stage clock, so nothing runs on its own timer. */
export function createTweens() {
  let list = [];
  return {
    add({ duration = 0.4, delay = 0, curve = ease.outCubic, update, done, key }) {
      if (key) list = list.filter((tween) => tween.key !== key);
      list.push({ duration, delay, curve, update, done, key, age: 0 });
    },
    tick(dt) {
      if (!list.length) return false;
      const finished = [];
      for (const tween of list) {
        tween.age += dt;
        const t = Math.min(1, Math.max(0, (tween.age - tween.delay) / tween.duration));
        if (tween.age >= tween.delay) tween.update(tween.curve(t), t);
        if (t >= 1) finished.push(tween);
      }
      list = list.filter((tween) => !finished.includes(tween));
      for (const tween of finished) tween.done?.();
      return true;
    },
    /** Jumps every tween to its end state. Used when motion is switched to calm. */
    finish() {
      const pending = list;
      list = [];
      for (const tween of pending) {
        tween.update(1, 1);
        tween.done?.();
      }
    },
    get busy() {
      return list.length > 0;
    },
  };
}

const PROMPT = {
  note: ["Motion is off to match your device setting.", "El movimiento está apagado por la configuración de tu dispositivo."],
  button: ["Turn motion on", "Activar movimiento"],
};

/**
 * Shows a small chip over a 3D view when motion is off only because of the device setting, so the
 * student can opt in. Returns the chip, or null when they already chose.
 */
export function offerMotion(container, { lang = "en", onEnable } = {}) {
  container.querySelector(":scope > .motion-offer")?.remove();
  if (!prefersCalm() || storedMotion()) return null;
  const pick = ([en, es], element) => {
    element.dataset.en = en;
    element.dataset.es = es;
    element.textContent = lang === "es" ? es : en;
    return element;
  };
  const chip = document.createElement("div");
  chip.className = "motion-offer";
  chip.style.cssText =
    "position:absolute;left:50%;bottom:12px;transform:translateX(-50%);z-index:5;display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center;width:max-content;max-width:calc(100% - 24px);padding:8px 10px 8px 14px;border-radius:999px;border:1px solid #3d6b8a;background:rgba(6,14,30,.92);color:#eef7ff;font:600 0.85rem/1.3 system-ui,sans-serif";
  const button = pick(PROMPT.button, document.createElement("button"));
  button.type = "button";
  button.style.cssText =
    "min-height:36px;padding:6px 16px;border:0;border-radius:999px;background:#ffd56b;color:#10203a;font:800 0.85rem system-ui,sans-serif;cursor:pointer";
  button.addEventListener("click", () => {
    rememberMotion(false);
    chip.remove();
    onEnable?.();
  });
  // The chip sits over the view, so it can be closed without changing the motion setting.
  const close = document.createElement("button");
  close.type = "button";
  close.textContent = "×";
  close.setAttribute("aria-label", lang === "es" ? "Cerrar" : "Close");
  close.style.cssText =
    "min-width:36px;min-height:36px;border:0;border-radius:999px;background:transparent;color:#eef7ff;font:700 1.2rem system-ui,sans-serif;cursor:pointer";
  close.addEventListener("click", () => chip.remove());
  chip.append(pick(PROMPT.note, document.createElement("span")), button, close);
  if (getComputedStyle(container).position === "static") container.style.position = "relative";
  container.append(chip);
  return chip;
}
