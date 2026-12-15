// The week plan: one record per week in the Teacher Workspace store. Every page that says "Add to this week" uses these
// functions, so an activity lands in the same plan wherever it was found.
import { cleanPlan } from "./workspace-store.js";

export function mondayOf(iso) {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export function addDays(iso, n) {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
const uid = (p) => `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
/** On Saturday and Sunday "this week" is the week about to start. */
export const teachingWeek = (today) => {
  const day = new Date(`${today}T12:00:00`).getDay();
  return mondayOf(day === 6 ? addDays(today, 2) : day === 0 ? addDays(today, 1) : today);
};
export const planById = (ws, id) => ws.state.plans.find((p) => p.id === id) || null;
export const currentPlan = (ws, today) => {
  const weekOf = teachingWeek(today);
  return ws.state.plans.find((p) => p.id === ws.state.lastPlan && p.weekOf === weekOf) || ws.state.plans.find((p) => p.weekOf === weekOf) || null;
};
export const lastPlan = (ws) => planById(ws, ws.state.lastPlan) || ws.state.plans.toSorted((a, b) => b.updated.localeCompare(a.updated))[0] || null;

/** Catalog ids carry a colon (lab:…); every item keeps its id exactly as the catalog has it. */
const item = (kind, ref, over = {}) => ({ id: uid("i"), kind, ref, day: 0, support: "frames", note: "", done: false, ...over });
/** The first school day with nothing planned, else the day with the fewest items. Days already past are not offered. */
export function freeDay(plan, today = "") {
  const n = [0, 1, 2, 3, 4].map((d) =>
    today && addDays(plan.weekOf, d) < today && addDays(plan.weekOf, 4) >= today
      ? Infinity
      : plan.items.filter((i) => i.day === d).length,
  );
  return n.indexOf(Math.min(...n));
}
export function createPlan(ws, { today, weekOf = teachingWeek(today), title = "", from } = {}) {
  const plan = cleanPlan({ id: uid("plan"), title, weekOf, items: [], note: "", updated: new Date().toISOString(), from });
  ws.update((s) => {
    s.plans.unshift(plan);
    s.lastPlan = plan.id;
  });
  return plan.id;
}
/** Change one plan. Returns false when the browser could not save. */
export const editPlan = (ws, id, fn) =>
  ws.update((s) => {
    const p = s.plans.find((x) => x.id === id);
    if (!p) return;
    fn(p);
    p.updated = new Date().toISOString();
    s.lastPlan = id;
  });
function add(ws, items, { today, plan, from } = {}) {
  const id = (plan && planById(ws, plan)?.id) || currentPlan(ws, today)?.id || createPlan(ws, { today, from });
  if (planById(ws, id).items.length + items.length > 60) return false; // a week holds 60 items
  const saved = editPlan(ws, id, (p) => {
    for (const i of items) p.items.push({ ...i, day: i.day ?? freeDay(p, today) });
    if (from && !p.from) p.from = from;
  });
  return saved && id; // false: the browser could not save, and the caller says so
}
/** @returns the plan's id */
export const addActivityToWeek = (ws, ref, { today, plan, support = "frames", from, day } = {}) => {
  ws.touchRecent(ref);
  return add(ws, [item("activity", ref, { support, day })], { today, plan, from });
};
export const addLessonToWeek = (ws, lesson, { today, plan, day } = {}) => add(ws, [item("lesson", lesson.id, { rev: lesson.rev, day })], { today, plan });
/** A pack adds one item per session, on the days the pack names. */
export const addPackToWeek = (ws, pack, { today, plan } = {}) =>
  add(ws, (pack.sessions?.length ? pack.sessions : [{}]).map((s, i) => item("pack", pack.id, { day: Number.isInteger(s.day) ? s.day : Math.min(i, 4), rev: Number.isInteger(pack.rev) ? pack.rev : 1, ...(s.id ? { session: s.id } : {}) })), { today, plan });

/** The same plan for another week: notes and choices stay, "done" marks and class results do not. */
export function copyWeek(ws, id, weekOf) {
  const old = planById(ws, id);
  if (!old) return "";
  const copy = { ...structuredClone(old), id: uid("plan"), weekOf, updated: new Date().toISOString(), items: old.items.map((i) => ({ ...i, id: uid("i"), done: false })) };
  ws.update((s) => {
    s.plans.unshift(copy);
    s.lastPlan = copy.id;
  });
  return copy.id;
}

// What a teacher says happened, and the one next move it suggests. A count and a reason, never a score or a level.
export const OUTCOMES = ["first", "support", "stuck", "skipped"];
/** "extend" | "practice" | "reteach" | "look" | "" . Fewer than three students is a reason to look, not to decide. */
export function nextMove(review) {
  if (!review || !OUTCOMES.includes(review.outcome) || review.outcome === "skipped") return "";
  const n = Number(review.n);
  if (n > 0 && n < 3) return "look";
  return { first: "extend", support: "practice", stuck: "reteach" }[review.outcome];
}
