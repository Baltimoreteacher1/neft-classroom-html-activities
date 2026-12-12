// TWR for one unit: the writing sets built from that unit's own lessons (one per strategy, in learning order:
// build sentences -> join ideas -> write a paragraph), read from the generated index twr-sets.json
// (tools/build-twr-unit-index.mjs, from access-practice-lab/content/twr/units). Pure functions plus one lazy fetch;
// units.js renders the result.

/** Classroom grade -> the lab's picker band (?grades=). */
export function twrPickerBand(grade) {
  const g = String(grade ?? "");
  if (g === "K" || g === "1") return g;
  if (g === "2" || g === "3") return "2-3";
  if (g === "4" || g === "5") return "4-5";
  return "6-8";
}

const query = (grade) => new URLSearchParams({ grades: twrPickerBand(grade), from: "teacher" });

/** The deep link that opens one unit set, with the teacher bar on. */
export const twrSetUrl = (set, grade) =>
  `/access-practice-lab/twr/${encodeURIComponent(set.slug)}/${encodeURIComponent(set.id)}?${query(grade)}`;

/** The unit's TWR page: its six sets and its lessons, each with the sets that practise it. */
export const twrUnitUrl = (unitId, grade) =>
  `/access-practice-lab/twr/unit/${encodeURIComponent(unitId)}?${query(grade)}`;

/**
 * The unit's own TWR path: `{ page, writing, lessons, sets }` with a `url` on every set, or null when the index has
 * no sets for the unit (the view then shows nothing rather than sets about another topic).
 */
export function unitTwr(index, unitId, grade) {
  const u = index?.units?.[unitId];
  if (!u?.sets?.length) return null;
  return {
    page: twrUnitUrl(unitId, grade),
    writing: u.writing,
    lessons: u.lessons || [],
    sets: u.sets.map((s) => ({ ...s, url: twrSetUrl(s, grade) })),
  };
}

let indexPromise = null;
/** The generated set index, fetched once per page. Resolves to null when it cannot load. */
export function loadTwrIndex(fetcher = (...a) => fetch(...a)) {
  indexPromise ||= Promise.resolve(fetcher(new URL("./twr-sets.json", import.meta.url).href))
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null);
  return indexPromise;
}
