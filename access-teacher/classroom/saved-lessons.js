// The teacher's saved lessons (access-teacher/classroom/), newest first, on this device only. Pure list functions plus
// a small storage wrapper: a full or blocked browser store returns false so the page can say so.
export const SAVED_KEY = "accessTeacher:v1:classroomLessons";
export const MAX_SAVED = 30;
const FIELDS = ["grade", "topic", "question", "words", "use"];

const clean = (x) => {
  if (!x || typeof x !== "object" || typeof x.id !== "string" || typeof x.topic !== "string" || !x.topic.trim()) return null;
  const out = { id: x.id, unit: typeof x.unit === "string" ? x.unit : "", edits: {}, unitTerms: [] };
  for (const f of FIELDS) out[f] = typeof x[f] === "string" ? x[f] : "";
  if (x.edits && typeof x.edits === "object") out.edits = x.edits;
  if (Array.isArray(x.unitTerms)) out.unitTerms = x.unitTerms;
  return out;
};

export function readSaved(store = globalThis.localStorage) {
  try {
    const list = JSON.parse(store.getItem(SAVED_KEY) || "[]");
    return Array.isArray(list) ? list.map(clean).filter(Boolean).slice(0, MAX_SAVED) : [];
  } catch {
    return [];
  }
}

export function writeSaved(list, store = globalThis.localStorage) {
  try {
    store.setItem(SAVED_KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}

/** The same grade and topic is the same lesson: saving again updates it and moves it to the top. */
export const savedId = (state) => `${state.grade}:${state.topic.trim().toLowerCase()}`;
export function withSaved(list, state) {
  const row = clean({ ...state, id: savedId(state) });
  return row ? [row, ...list.filter((x) => x.id !== row.id)].slice(0, MAX_SAVED) : list;
}
export const withoutSaved = (list, id) => list.filter((x) => x.id !== id);
