// The mastery cycle, as pure functions over one gallery's saved record:
// worked example -> guided (2 correct) -> independent (3 in a row, or 80% of the last 8).
// Only a first answer to a fresh item is recorded. Looking at a hint is never counted as an error.
export const GUIDED_GOAL = 2;
export const STREAK_GOAL = 3;
export const WINDOW = 8;
export const WINDOW_GOAL = 0.8;
export const STAGES = ["worked", "guided", "independent"];

export const freshGallery = () => ({ stage: "worked", guided: 0, log: [], n: 0, lit: false, challenge: 0, sealed: false, finds: [0, 0, 0], misses: {} });

export function streak(log) {
  let s = 0;
  for (let i = log.length - 1; i >= 0 && log[i]; i--) s++;
  return s;
}
export function hasMastery(log) {
  if (streak(log) >= STREAK_GOAL) return true;
  const last = log.slice(-WINDOW);
  return last.length === WINDOW && last.filter(Boolean).length / WINDOW >= WINDOW_GOAL;
}

export const finishWorked = (g) => (g.stage === "worked" ? { ...g, stage: "guided" } : g);

/** Record one first answer. Returns the next gallery record; `lit` never turns off again. */
export function recordAnswer(g, ok, code = null) {
  const next = { ...g, n: g.n + 1, misses: { ...g.misses } };
  if (!ok && code) next.misses[code] = (next.misses[code] ?? 0) + 1;
  if (g.stage === "guided") {
    next.guided = g.guided + (ok ? 1 : 0);
    if (next.guided >= GUIDED_GOAL) next.stage = "independent";
    return next;
  }
  next.log = [...g.log, ok ? 1 : 0].slice(-WINDOW);
  if (g.stage === "independent" && hasMastery(next.log)) next.lit = true;
  return next;
}

/** 0..1, for the progress dial. */
export function progress(g) {
  if (g.lit) return 1;
  if (g.stage === "worked") return 0;
  if (g.stage === "guided") return 0.15 + (0.25 * g.guided) / GUIDED_GOAL;
  return 0.4 + 0.2 * Math.min(STREAK_GOAL - 1, streak(g.log)) + 0.0;
}
