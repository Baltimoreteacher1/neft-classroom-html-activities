// Assign recommended practice to a class code. Builds the exact payload the class endpoint already accepts
// (POST /api/class/settings { assignments }, validated by shared/class-platform/contract.js), refuses to go over the
// 30-assignment limit instead of dropping older ones, and can undo by removing only what it added. The endpoint has no
// per-student or per-group audience, so an assignment is for the whole class; only activity ids, titles, app-relative
// paths and an optional due date are sent. No names, levels or scores.
import { createTeacherClient } from "../../shared/class-platform/client.js";
import { LIMITS, validateSettings } from "../../shared/class-platform/contract.js";
import { loadClass } from "./classlink.js";

const DUE = /^\d{4}-\d{2}-\d{2}$/;

/** The unique class-assignable items among recommendations (an item with `assign` set). */
export function assignableItems(items) {
  const seen = new Set();
  return items.filter((i) => i?.assign && !seen.has(i.assign.id) && seen.add(i.assign.id));
}

/**
 * What would be sent. `current` is the class's assignment list, `items` the chosen recommendation items, `due` an
 * optional YYYY-MM-DD, `today` the date to compare it with.
 * @returns {{ ok: boolean, error?: string, list: object[], add: object[], already: string[], room: number }}
 */
export function planAssignment({ current = [], items = [], due = "", today = "" }) {
  const have = new Set(current.map((a) => a.id));
  const picks = assignableItems(items);
  const already = picks.filter((i) => have.has(i.assign.id)).map((i) => i.assign.title);
  const fresh = picks.filter((i) => !have.has(i.assign.id));
  const room = LIMITS.maxAssignments - current.length;
  const base = { list: current, add: [], already, room };
  if (due && (!DUE.test(due) || (today && due < today)))
    return { ...base, ok: false, error: "invalid-due" };
  if (!fresh.length) return { ...base, ok: false, error: "nothing-new" };
  if (fresh.length > room) return { ...base, ok: false, error: "over-limit" };
  const add = fresh.map((i) => ({
    id: i.assign.id,
    title: i.assign.title,
    path: i.assign.path,
    due: due || null,
  }));
  const list = [...current, ...add];
  const v = validateSettings({ assignments: list }, "language");
  return v.ok ? { ...base, ok: true, list, add } : { ...base, ok: false, error: v.error };
}

/** The lines the teacher confirms before anything is sent. */
export function describePlan(plan, cls) {
  const where = `${cls.title || "My class"} (${cls.code})`;
  return {
    heading: `Add ${plan.add.length} assignment${plan.add.length === 1 ? "" : "s"} to ${where}`,
    who: "Every student in this class will see them. The class service has no group or single-student option.",
    lines: plan.add.map((a) => (a.due ? `${a.title} (due ${a.due})` : a.title)),
    count: `${plan.list.length - plan.add.length} existing, ${plan.add.length} new, limit ${LIMITS.maxAssignments}.`,
  };
}

const ERRORS = {
  "nothing-new": "Every selected activity is already assigned to this class.",
  "over-limit": "That would pass the 30-assignment limit. Remove some assignments in the Teacher Hub first.",
  "invalid-due": "The due date is not valid, or it is in the past.",
};
export const errorText = (code) => ERRORS[code] || `The class could not be updated (${code}).`;

const defaults = {
  load: loadClass,
  save: (cls, assignments) =>
    createTeacherClient({ code: cls.code, passcode: cls.passcode }).settings({ assignments }),
};

/**
 * Re-read the class (so a change since the preview is not overwritten), re-plan and send.
 * @returns {{ ok: boolean, error?: string, added: string[], titles: string[] }}
 */
export async function sendAssignment(cls, { items, due, today }, deps = defaults) {
  const cur = await deps.load(cls);
  if (!cur.ok) return { ok: false, error: cur.error, added: [], titles: [] };
  const plan = planAssignment({ current: cur.assignments, items, due, today });
  if (!plan.ok) return { ok: false, error: plan.error, added: [], titles: [] };
  const res = await deps.save(cls, plan.list);
  return res.ok
    ? { ok: true, added: plan.add.map((a) => a.id), titles: plan.add.map((a) => a.title) }
    : { ok: false, error: res.error || `HTTP ${res.httpStatus}`, added: [], titles: [] };
}

/** Undo: remove only the ids that were added, from whatever the class holds now. */
export async function undoAssignment(cls, ids, deps = defaults) {
  const cur = await deps.load(cls);
  if (!cur.ok) return { ok: false, error: cur.error, removed: 0 };
  const drop = new Set(ids);
  const list = cur.assignments.filter((a) => !drop.has(a.id));
  const removed = cur.assignments.length - list.length;
  if (!removed) return { ok: true, removed: 0 };
  const res = await deps.save(cls, list);
  return res.ok
    ? { ok: true, removed }
    : { ok: false, error: res.error || `HTTP ${res.httpStatus}`, removed: 0 };
}
