// What this device remembers about the grammar program: finished lessons, first tries, and the learner's own sentence.
// Local only. First tries are kept apart from retries, and nothing here is a level or a score.
import { PREFIX } from "../store.js";
import { safeJson, storage, todayISO } from "../util.js";

export const PROGRAM_KEY = `${PREFIX}:grammar-program`;
const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
export function normalizeStudio(value) {
  const v = obj(value);
  return {
    at: Math.min(3, Math.max(0, Math.trunc(Number(v.at)) || 0)),
    solved: v.solved === true,
    turn: Math.max(0, Math.trunc(Number(v.turn)) || 0),
  };
}
export function normalizeProgram(value) {
  const v = obj(value);
  const lessons = {};
  for (const [id, raw] of Object.entries(obj(v.lessons))) {
    const r = obj(raw);
    lessons[id] = {
      at: Math.max(0, Math.trunc(Number(r.at)) || 0),
      tab: typeof r.tab === "string" ? r.tab : "",
      first: Object.fromEntries(
        Object.entries(obj(r.first)).map(([k, x]) => [k, x ? 1 : 0]),
      ),
      text: String(r.text || "").slice(0, 1500),
      checks: Array.isArray(r.checks) ? r.checks.filter(Number.isInteger) : [],
      done: typeof r.done === "string" ? r.done : "",
      studio: normalizeStudio(r.studio),
    };
  }
  return { grade: typeof v.grade === "string" ? v.grade : "", recent: typeof v.recent === "string" ? v.recent : "", lessons };
}
export const loadProgram = () => normalizeProgram(safeJson(storage.get(PROGRAM_KEY), {}));
export const saveProgram = (state) => storage.set(PROGRAM_KEY, JSON.stringify(state));

export const lessonKey = (grade, lesson) => `${grade.key}:${lesson.id}`;
const blank = () => ({ at: 0, tab: "", first: {}, text: "", checks: [], done: "", studio: normalizeStudio(null) });
export const recordOf = (state, key) => state.lessons[key] || blank();
export function patchRecord(key, patch) {
  const state = loadProgram();
  state.lessons[key] = { ...recordOf(state, key), ...patch };
  saveProgram(state);
  return state.lessons[key];
}
/** Only the first answer to an activity is kept; later tries never change it. */
export function noteFirst(key, activityId, right) {
  const rec = recordOf(loadProgram(), key);
  if (activityId in rec.first) return rec;
  return patchRecord(key, { first: { ...rec.first, [activityId]: right ? 1 : 0 } });
}
export const finishLesson = (key) => patchRecord(key, { done: todayISO(), at: 0, tab: "" });
export function rememberGrade(id) {
  const state = loadProgram();
  if (state.grade !== id) saveProgram({ ...state, grade: id });
}
export const missesIn = (rec) => Object.values(rec.first).filter((x) => !x).length;

/** Remember the last opened lesson without changing its completion status. */
export function rememberLesson(key) {
  const state = loadProgram();
  if (state.recent !== key) saveProgram({ ...state, recent: key });
}
