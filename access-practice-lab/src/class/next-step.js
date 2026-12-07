// The student's next assigned step, from what this device already knows. Pure logic only (no DOM, no network), so the
// home tile (next-step-ui.js) and the tests share it. Three jobs:
//   1. Keep the class's assignment list on this device, so a reload (or no connection) still shows it. The list is
//      what the teacher assigned (ids, titles, links, due dates); it holds no student data and no key, and it is keyed
//      by class code, so a different class never inherits it.
//   2. Pick the one next step: released work not yet done, earliest due date first.
//   3. Say how far along the learner is, as counts.
import { isAvailable } from "../../../shared/class-platform/assignment-lifecycle.js";

/** Outside the lab's progress namespace like the link itself, but still matched by "Start fresh" (accessPracticeLab...). */
export const ASSIGNMENTS_KEY = "accessPracticeLabClass:v1:assignments";
const MAX_SAVED = 60;
const PATH_OK = /^\/[\w\-./?=&%]{0,200}$/;

const clean = (a) => {
  if (!a || typeof a.id !== "string" || !a.id) return null;
  const path =
    typeof a.path === "string" && PATH_OK.test(a.path) && !a.path.startsWith("//") ? a.path : "";
  return {
    id: a.id,
    title: String(a.title || "").slice(0, 80),
    path,
    due: typeof a.due === "string" && /^\d{4}-\d{2}-\d{2}$/.test(a.due) ? a.due : null,
    ...(typeof a.availableFrom === "string" ? { availableFrom: a.availableFrom } : {}),
    ...(a.draft === true ? { draft: true } : {}),
  };
};
export const cleanList = (list) =>
  Array.isArray(list) ? list.map(clean).filter(Boolean).slice(0, MAX_SAVED) : [];

/** Save the class's current list under its code. No code (not joined) clears it. Never throws. */
export function saveAssignments(code, list, store) {
  try {
    if (!code) store.remove(ASSIGNMENTS_KEY);
    else
      store.set(
        ASSIGNMENTS_KEY,
        JSON.stringify({ code, savedAt: Date.now(), list: cleanList(list) }),
      );
  } catch {
    // Storage can be blocked or full: the in-memory list still works for this page.
  }
}

/** The saved list for this class code, or [] (a different class, junk, or nothing saved). Never throws. */
export function loadAssignments(code, store) {
  try {
    const saved = JSON.parse(store.get(ASSIGNMENTS_KEY) || "null");
    if (!code || !saved || saved.code !== code) return [];
    return cleanList(saved.list);
  } catch {
    return [];
  }
}

/** YYYY-MM-DD in UTC, the date form the class server and `isAvailable` use. */
export const utcDay = (now = Date.now()) => new Date(now).toISOString().slice(0, 10);

/**
 * What the tile shows: the released assignments, how many are done, and the one to do next.
 * `done` is the set of assignment ids this device has finished (languageSummary().assignmentsDone).
 */
export function nextStepModel(assignments, done = [], now = Date.now()) {
  const doneSet = new Set(done);
  const today = utcDay(now);
  const open = cleanList(assignments).filter((a) => a.path && isAvailable(a, today));
  const todo = open
    .map((a, i) => ({ a, i }))
    .filter(({ a }) => !doneSet.has(a.id))
    .sort((x, y) => (x.a.due || "9999-99-99").localeCompare(y.a.due || "9999-99-99") || x.i - y.i)
    .map(({ a }) => a);
  const doneCount = open.length - todo.length;
  return {
    total: open.length,
    doneCount,
    remaining: todo.length,
    next: todo[0] || null,
    todo,
    overdue: Boolean(todo[0]?.due && todo[0].due < today),
    allDone: open.length > 0 && todo.length === 0,
  };
}
