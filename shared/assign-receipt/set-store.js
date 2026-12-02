// Sets a teacher has built, kept in this browser only (never sent anywhere). The Class data importer reads them back so a
// pasted code can be shown under the set's own name and activities. A set holds activity ids and a label: no student data.
import { MAX_ACTIVITIES } from "./code.js";
import { setIdOf, validateSet } from "./set.js";

export const SETS_KEY = "accessTeacher:v1:assignSets";
const MAX_SAVED = 30;

const read = (storage) => {
  try {
    const list = JSON.parse(storage.getItem(SETS_KEY) || "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
};

/** Saved sets, newest first, each { ids, label, setId, savedAt }. Anything malformed is dropped. */
export function savedSets(storage = globalThis.localStorage) {
  const out = [];
  for (const s of read(storage || { getItem: () => null })) {
    if (
      !Array.isArray(s?.ids) ||
      !s.ids.length ||
      s.ids.length > MAX_ACTIVITIES ||
      !s.ids.every((id) => typeof id === "string")
    )
      continue;
    out.push({
      ids: s.ids,
      label: typeof s.label === "string" ? s.label.slice(0, 40) : "",
      setId: setIdOf(s.ids),
      savedAt: Number(s.savedAt) || 0,
    });
  }
  return out;
}

/** setId -> { ids, label } for parseReceiptText. */
export const setsMap = (storage) =>
  new Map(savedSets(storage).map((s) => [s.setId, { ids: s.ids, label: s.label }]));

/** Save (or refresh) a validated set. Returns false when storage refuses or the set is invalid. */
export function saveSet(set, storage = globalThis.localStorage, registry = null) {
  const v = validateSet(set, registry);
  if (!v.ok) return false;
  const rest = savedSets(storage).filter((s) => s.setId !== v.setId);
  try {
    storage.setItem(
      SETS_KEY,
      JSON.stringify(
        [{ ids: v.ids, label: v.label, savedAt: Date.now() }, ...rest].slice(0, MAX_SAVED),
      ),
    );
    return true;
  } catch {
    return false;
  }
}
