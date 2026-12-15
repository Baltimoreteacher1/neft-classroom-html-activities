// Changes to a lesson, as pure functions. Any change after approval starts a new revision with the approvals cleared;
// links and files already handed out carry their own copy, so they keep the revision a teacher approved.
import { APPROVALS, cleanLesson, problems, text } from "./schema.js";

const hasSpanish = (v) => Array.isArray(v) ? v.some(hasSpanish) : v && typeof v === "object" ? (typeof v.es === "string" && Boolean(v.es.trim()) && "en" in v) || Object.entries(v).some(([k, x]) => k !== "teacher" && hasSpanish(x)) : false;
/** What a person has to check for this lesson. A lesson with no Spanish or pictures has nothing to check there. */
export function needed(lesson) {
  const { teacher, ...open } = lesson;
  return APPROVALS.filter((k) => (k === "translation" ? hasSpanish(open) || lesson.words.some((w) => w.es) : k === "assets" ? lesson.scenes.some((s) => s.image || s.kind === "activity") : true));
}
export const approved = (lesson) => lesson.teacher.approvedRev === lesson.rev && needed(lesson).every((k) => lesson.teacher.approvals[k]);

/** A lesson may go to students when it runs, no scene has an open question and a person approved this revision. */
export function canShare(lesson) {
  const p = problems(lesson);
  return !p.stop.length && !p.ask.some((a) => a.scene) && approved(lesson);
}

export function change(lesson, fn, now = new Date().toISOString()) {
  const draft = structuredClone(lesson);
  const out = fn(draft) || draft;
  if (lesson.teacher.approvedRev === lesson.rev) out.rev = lesson.rev + 1;
  out.teacher.approvals = {};
  out.updated = now;
  return cleanLesson(out) || lesson;
}
export function approve(lesson, key, on, now = new Date().toISOString()) {
  const out = structuredClone(lesson);
  out.teacher.approvals[key] = on;
  out.teacher.approvedRev = needed(out).every((k) => out.teacher.approvals[k]) ? out.rev : 0;
  out.updated = now;
  return cleanLesson(out);
}
/** Edit one scene by hand: it is marked as the teacher's, and its questions are theirs to settle. */
export const editScene = (lesson, id, fn) =>
  change(lesson, (l) => {
    const s = l.scenes.find((x) => x.id === id);
    if (!s) return l;
    fn(s);
    s.teacher.edited = true;
  });
export const move = (lesson, id, step) =>
  change(lesson, (l) => {
    const i = l.scenes.findIndex((s) => s.id === id);
    const j = i + step;
    if (i < 0 || j < 0 || j >= l.scenes.length) return l;
    [l.scenes[i], l.scenes[j]] = [l.scenes[j], l.scenes[i]];
    // A branch that would now lead backwards is dropped: students always move forward.
    const at = new Map(l.scenes.map((s, n) => [s.id, n]));
    for (const s of l.scenes) for (const [k, to] of Object.entries(s.route)) if (to !== "end" && at.get(to) <= at.get(s.id)) delete s.route[k];
  });
/** Take a scene out. Anything that led to it leads to wherever it led. */
export const remove = (lesson, id) =>
  change(lesson, (l) => {
    const gone = l.scenes.find((s) => s.id === id);
    const to = gone?.route.next || "";
    l.scenes = l.scenes.filter((s) => s.id !== id);
    for (const s of l.scenes) for (const [k, v] of Object.entries(s.route)) if (v === id) to && to !== s.id ? (s.route[k] = to) : delete s.route[k];
  });
const fresh = (l, role) => {
  for (let n = 1; ; n++) if (!l.scenes.some((s) => s.id === `x${n}-${role}`)) return `x${n}-${role}`;
};
export const activityScene = (row, id) => ({
  id, role: "activity", kind: "activity", ref: row.id.replace(/[^A-Za-z0-9._-]/g, "-"), href: row.u, name: text({ en: row.t, es: row.es }, 120), minutes: row.min || 10,
  title: text({ en: row.t, es: row.es }, 90), prompt: { en: "Open the activity. Come back here when you finish.", es: "Abre la actividad. Vuelve aquí cuando termines." },
  teacher: { purpose: "Students practice with an activity from this site.", evidence: "What they finish in the activity itself.", origin: "activity", notes: "", flags: [] },
});
/** Swap a scene for an activity this site already has. The lesson keeps its path. */
export const replaceWithActivity = (lesson, id, row) =>
  change(lesson, (l) => {
    const i = l.scenes.findIndex((s) => s.id === id);
    if (i < 0) return l;
    const { route, side } = l.scenes[i];
    l.scenes[i] = { ...activityScene(row, id), side, route: route.next ? { next: route.next } : {} };
  });
export const addScene = (lesson, scene, after) =>
  change(lesson, (l) => {
    const i = l.scenes.findIndex((s) => s.id === after);
    l.scenes.splice(i < 0 ? l.scenes.length : i + 1, 0, { ...scene, id: fresh(l, scene.role || scene.kind) });
  });
/** Leave every Spanish line out of the lesson. Word translations go too. */
export const dropSpanish = (lesson) =>
  change(lesson, (l) => {
    const strip = (v) => {
      if (Array.isArray(v)) v.forEach(strip);
      else if (v && typeof v === "object") {
        if ("en" in v) delete v.es;
        Object.values(v).forEach(strip);
      }
    };
    strip(l);
    for (const w of l.words) w.es = "";
  });
