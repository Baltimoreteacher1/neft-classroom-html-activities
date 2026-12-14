// Language Studio answer signals: the ONE place that turns what an activity already showed into events.
// The coach (studio-coach.js) and the game layer (studio-play.js) both subscribe; neither judges an answer.
//   - a feedback line turning .st-feedback--ok, or a choice turning .is-ok / .is-right    -> "right"
//   - a feedback line turning .st-feedback--no, or a choice turning .is-no                 -> "retry"
//   - a NEW message written into a feedback line that is already ok / no                    -> "right" / "retry"
//     (two right answers in a row keep the same class, so the class alone would miss the second)
//   - a hint button press (.sg-hints__btn)                                                 -> "hint"
//   - a meter (.sg-meter aria-valuenow / aria-valuemax)                                    -> "progress" (0..100)
// Every event carries `target`: the element the student acted on, so effects can start where the answer is.

/** Answer mood after a class change on one element, or null when the change carries no answer state. */
export function moodFromClasses(el) {
  const c = el?.classList;
  if (!c) return null;
  if (
    c.contains("st-feedback--ok") ||
    c.contains("is-right") ||
    (c.contains("is-ok") && !c.contains("sg-dot"))
  )
    return "right";
  if (c.contains("st-feedback--no") || (c.contains("is-no") && !c.contains("sg-dot")))
    return "retry";
  return null;
}

/** 0..100 from an ARIA progress meter, or null. */
export function meterPercent(el) {
  const now = Number(el?.getAttribute?.("aria-valuenow"));
  const max = Number(el?.getAttribute?.("aria-valuemax"));
  if (!Number.isFinite(now) || !Number.isFinite(max) || max <= 0) return null;
  return Math.round((Math.max(0, Math.min(now, max)) / max) * 100);
}

const OK_WAS = /(st-feedback--ok|is-ok|is-right)/;
const NO_WAS = /(st-feedback--no|is-no)/;
const FEEDBACK = "st-feedback";

/**
 * Watch one activity stage. Returns { on(fn) -> off, dispose() }. `fn` receives
 * { type: "right" | "retry" | "hint" | "progress", target, percent? }.
 */
export function watchAnswers(stage) {
  const listeners = new Set();
  let lastTouched = null;
  let lastTouchedAt = 0;
  const emit = (event) => {
    for (const fn of listeners) {
      try {
        fn(event);
      } catch (err) {
        console.warn("[studio] answer listener failed", err);
      }
    }
  };
  // Where the student acted: a feedback line sits away from the tile, so prefer the recent touch.
  const actedOn = (fallback) => {
    if (fallback && !fallback.classList.contains(FEEDBACK)) return fallback;
    const fresh = lastTouched && stage.contains(lastTouched) && Date.now() - lastTouchedAt < 4000;
    return fresh ? lastTouched : fallback;
  };
  const touch = (el) => {
    if (!el) return;
    lastTouched = el;
    lastTouchedAt = Date.now();
  };
  const onPointer = (e) => {
    touch(
      e.target.closest?.("button, [role='button'], [draggable], .sg-chip, .sg-card, .sg-blank"),
    );
  };
  const onClick = (e) => {
    if (e.target.closest?.(".sg-hints__btn")) emit({ type: "hint", target: e.target });
  };
  const onKey = (e) => {
    if (e.key === "Enter" || e.key === " ") touch(e.target);
  };
  stage.addEventListener("pointerdown", onPointer, true);
  stage.addEventListener("click", onClick);
  stage.addEventListener("keydown", onKey, true);

  const observer = new MutationObserver((records) => {
    let mood = null;
    let target = null;
    for (const r of records) {
      if (r.type === "childList") {
        // A fresh message in a feedback line that already shows ok / no is a new answer.
        const line = r.target;
        if (!line.classList?.contains(FEEDBACK) || !r.addedNodes.length) continue;
        const next = moodFromClasses(line);
        if (next === "right" && mood !== "right") [mood, target] = ["right", line];
        else if (next === "retry" && !mood) [mood, target] = ["retry", line];
        continue;
      }
      if (r.attributeName === "aria-valuenow" && r.target.classList?.contains("sg-meter")) {
        const p = meterPercent(r.target);
        if (p != null) emit({ type: "progress", target: r.target, percent: p });
        continue;
      }
      if (r.attributeName !== "class") continue;
      const was = r.oldValue || "";
      const next = moodFromClasses(r.target);
      // Only a NEW answer state counts: re-renders that keep the same class are not events.
      if (next === "right" && !OK_WAS.test(was)) {
        // A tile beats the feedback line as the place the answer happened.
        if (mood !== "right" || target?.classList.contains(FEEDBACK)) target = r.target;
        mood = "right";
      } else if (next === "retry" && !NO_WAS.test(was) && mood !== "right") {
        if (!target || target.classList.contains(FEEDBACK)) target = r.target;
        mood = "retry";
      }
    }
    if (mood) emit({ type: mood, target: actedOn(target) });
  });
  observer.observe(stage, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeOldValue: true,
    attributeFilter: ["class", "aria-valuenow"],
  });

  return {
    on(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    dispose() {
      observer.disconnect();
      listeners.clear();
      stage.removeEventListener("pointerdown", onPointer, true);
      stage.removeEventListener("click", onClick);
      stage.removeEventListener("keydown", onKey, true);
    },
  };
}
