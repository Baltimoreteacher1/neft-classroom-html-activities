// A student's lessons and their work, on this device only. The key is outside accessPracticeLab:v1:* on purpose (the
// Quick Set rule, quick-builder/store.js): that prefix is what a joined student's class copy and Passport code carry.
// "Start everything fresh" and class sign-out clear every accessPracticeLab* key, this one included.
import { safeJson, storage } from "../util.js";
import { MAX_ANSWER, MAX_LINE, MAX_LINKS } from "./engine.js";
import { lessonId, readLesson } from "./lesson.js";

export const KEY = "accessPracticeLabLocal:v1:myLessons";
export const STEPS = Object.freeze(["words", "map", "say", "tell", "done"]);
const MAX_LESSONS = 8;
const MAX_DRAFTS = 6;

const str = (v, max) => (typeof v === "string" ? v.slice(0, max) : "");
const oneOf = (v, list, other) => (list.includes(v) ? v : other);

/** A student's work read defensively: anything unknown becomes a safe start, never a broken page. */
export function cleanWork(raw, lesson) {
  const r = raw && typeof raw === "object" ? raw : {};
  const words = lesson.words.map((x) => x.w);
  const pick = (from, ok) => Object.fromEntries(words.filter((w) => ok.includes(from?.[w])).map((w) => [w, from[w]]));
  return {
    step: oneOf(r.step, STEPS, "words"),
    sort: pick(r.sort, ["know", "think", "new"]),
    mean: Object.fromEntries(words.filter((w) => str(r.mean?.[w], MAX_LINE)).map((w) => [w, str(r.mean[w], MAX_LINE)])),
    links: (Array.isArray(r.links) ? r.links : [])
      .filter((l) => words.includes(l?.a) && words.includes(l?.b) && l.a !== l.b && str(l.s, MAX_LINE))
      .slice(0, MAX_LINKS)
      .map((l) => ({ a: l.a, b: l.b, s: str(l.s, MAX_LINE) })),
    level: oneOf(r.level, ["more", "some", "own"], "more"),
    said: { help: r.said?.help === true, own: r.said?.own === true },
    draft: str(r.draft, MAX_ANSWER),
    drafts: (Array.isArray(r.drafts) ? r.drafts : []).map((d) => str(d, MAX_ANSWER)).filter(Boolean).slice(0, MAX_DRAFTS),
    later: pick(r.later, ["yes", "not"]),
    ask: str(r.ask, MAX_LINE),
  };
}

/** Lessons on this device, newest first: { id, lesson, work, at }. Each is read again through the strict reader. */
export function lessons() {
  const list = safeJson(storage.get(KEY), []);
  return (Array.isArray(list) ? list : []).flatMap((row) => {
    const lesson = readLesson(row?.lesson);
    return lesson ? [{ id: lessonId(lesson), lesson, work: cleanWork(row.work, lesson), at: Number(row.at) || 0 }] : [];
  });
}
export const lessonById = (id) => lessons().find((x) => x.id === id) || null;

export function keep(lesson, work) {
  const id = lessonId(lesson);
  const rest = lessons().filter((x) => x.id !== id);
  const rows = [{ lesson, work, at: Date.now() }, ...rest.map(({ lesson: l, work: w, at }) => ({ lesson: l, work: w, at }))];
  return storage.set(KEY, JSON.stringify(rows.slice(0, MAX_LESSONS)));
}

/** Drafts keep the first try and the most recent ones, so a student can always see where they started. */
export function addDraft(work, text) {
  const body = str(text, MAX_ANSWER).trim();
  if (!body || work.drafts.at(-1) === body) return work.drafts;
  const next = [...work.drafts, body];
  return next.length > MAX_DRAFTS ? [next[0], ...next.slice(-(MAX_DRAFTS - 1))] : next;
}
