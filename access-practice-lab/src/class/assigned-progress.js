// Progress medallion for assigned work (rive/progress/, contract rive/progress/contract.json) on the Student Hub.
// Pure: no DOM, no storage. It turns what the hub already knows (the class's released list and the ids this device
// finished) into the numbers the medallion draws. Never draws a due date, `overdue`, a score, a streak or a rank.
import { progressView } from "../progress-model.js";
import { nextStepModel } from "./next-step.js";

/**
 * { done, total, progress, level, openIds, doneIds } for the released work, or null when nothing is assigned
 * (the hub then shows nothing new). Open = released, has a link, not a draft: the same rule as nextStepModel.
 */
export function assignedProgress(assignments, done = [], now = Date.now()) {
  const doneSet = new Set(done);
  const open = nextStepModel(assignments, [], now).todo.map((a) => a.id);
  if (!open.length) return null;
  const doneIds = open.filter((id) => doneSet.has(id));
  const v = progressView({ done: doneIds.length, total: open.length });
  return { ...v, openIds: open, doneIds };
}

/**
 * True only when this host looked before and an assignment it already listed as unfinished is finished now. Work that
 * was already done when it first appeared (a late release) and the first look of a session never stamp.
 */
export function assignmentCompleted(before, now) {
  if (!before || !now) return false;
  const was = new Set(before.openIds);
  const wasDone = new Set(before.doneIds);
  return now.doneIds.some((id) => was.has(id) && !wasDone.has(id));
}

/** A short key for one class, so a session that switches class never compares two lists. Not reversible. */
export function classKey(code) {
  let h = 5381;
  for (const ch of String(code || "")) h = ((h * 33) ^ ch.charCodeAt(0)) >>> 0;
  return h.toString(36);
}

/** The spoken form: the panel's own heading and the strip's count, both already written in EN and ES. */
export const assignedLabel = (S, v) =>
  `${S("From your teacher", "De tu maestro o maestra")}: ${S(`${v.done} of ${v.total} done`, `${v.done} de ${v.total} hechas`)}`;
