// Language Studio play layer: a short lift-and-glow on the tile the student just got right. It listens to the shared
// answer signals (studio-signals.js) and never judges an answer; the activity already did. Skipped under reduced motion.
// The river-town banner that used to sit above every activity is gone: it was the same scene for every text. Pictures
// now come from the activity's own words (shared/activity-tools/topic-pictures.js).
import { reducedMotion } from "./studio-core.js";

const WIN_CLASS = "sp-win";

/** `signals` comes from watchAnswers(stage). Returns { finish(), dispose() }. */
export function mountPlay({ signals }) {
  const reduced = reducedMotion();
  const timers = new Set();
  let done = false;
  const glow = (el) => {
    if (reduced || !el?.classList || el.classList.contains("st-feedback")) return;
    el.classList.remove(WIN_CLASS);
    void el.offsetWidth; // restart the animation when the same tile wins twice
    el.classList.add(WIN_CLASS);
    const id = window.setTimeout(() => {
      timers.delete(id);
      el.classList.remove(WIN_CLASS);
    }, 900);
    timers.add(id);
  };
  const off = signals.on((e) => {
    if (!done && e.type === "right") glow(e.target);
  });
  return {
    finish() {
      done = true;
    },
    dispose() {
      off();
      for (const id of timers) window.clearTimeout(id);
      timers.clear();
    },
  };
}
