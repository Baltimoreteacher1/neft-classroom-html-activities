// Pure rules for the skill room (src/views/room.js): today's three-step path and the progress-ring memory. No DOM and
// no storage, so tools/access-room-studio.test.mjs can check every rule in node.
//
//  * Real data only. Steps point at activities that exist in the room's (grade-focused) list; nothing here
//    invents progress, and a finished activity is never called mastered.
//  * Exactly three steps at most (Warm up, Main, Stretch), so the room never opens with a wall of choices.
//  * The celebration memory lives in this module for this visit only: no new storage key, nothing leaves the tab.

/** Bands with a Context Lab (src/views/domain-lab.js). */
export const CONTEXT_BANDS = ["3-5", "6-8"];

/** Minutes in an activity's time label ("5 min", "6-8 min"); unknown sorts last. */
export function minutesOf(time) {
  const m = /(\d+)/.exec(String(time ?? ""));
  return m ? Number(m[1]) : Number.POSITIVE_INFINITY;
}

/**
 * The warm-up: the shortest activity that is not done and is not the main one (first in teaching order on a tie).
 * When every other activity is done, a short finished one comes back as a review.
 */
export function pickWarmUp(list, isDone, mainId) {
  const main = list.find((a) => a?.id === mainId);
  // Two activities can share a title; the warm-up should never look like the main step.
  const others = list.filter((a) => a && a.id !== mainId && a.title !== main?.title);
  if (!others.length) return null;
  const shortest = (items) =>
    items.reduce((best, a) => (minutesOf(a.time) < minutesOf(best.time) ? a : best), items[0]);
  const open = others.filter((a) => !isDone(a.id));
  if (open.length) return { activity: shortest(open), review: false };
  return { activity: shortest(others), review: true };
}

/**
 * Today's path: [warm, main, stretch], each { kind, activity?, href?, done, review }.
 * `stretch` is a link the view builds (Context Lab) or null; without it the next open activity stretches instead.
 */
export function pathToday({ list, isDone, main, stretch = null }) {
  if (!main) return [];
  const steps = [];
  const warm = pickWarmUp(list, isDone, main.id);
  if (warm)
    steps.push({
      kind: "warm",
      activity: warm.activity,
      done: isDone(warm.activity.id),
      review: warm.review,
    });
  steps.push({ kind: "main", activity: main, done: isDone(main.id), review: false });
  if (stretch) steps.push({ kind: "stretch", href: stretch, done: false, review: false });
  else {
    const used = new Set(steps.map((s) => s.activity.id));
    const more = list.find((a) => !used.has(a.id) && !isDone(a.id));
    if (more) steps.push({ kind: "stretch", activity: more, done: false, review: false });
  }
  return steps.slice(0, 3);
}

/**
 * Ring memory for this visit. Returns how many more activities are done than when this room was last drawn in
 * this tab (0 on the first visit, when nothing went up, or after progress was cleared).
 */
export function ringAdvance(memory, key, done) {
  const before = memory.get(key);
  memory.set(key, done);
  return typeof before === "number" && done > before ? done - before : 0;
}
