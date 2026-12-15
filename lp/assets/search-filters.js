// /search/ filters as data: which URL parameter carries each one, how an entry matches, what to do with an entry that has
// no tag for a filter, which filter to relax when nothing is left, and the link to the same search in the Practice Lab.
// Pure (no DOM), so tools/lp/search-filters.test.mjs can drive it. A separate module from search-core.js, so a visitor
// whose service worker still holds an older search-core.js never gets a module that lacks these exports.

/** id = URL parameter. `get` reads an entry's tag: a value, a list, or undefined when the entry has none. */
export const FILTERS = Object.freeze([
  { id: "type", get: (e) => e.k },
  { id: "grades", get: (e) => e.g },
  { id: "skill", get: (e) => e.dom },
  { id: "area", get: (e) => (e.a === "Language Arts" ? "English Language Arts" : e.a) },
  { id: "level", get: (e) => e.pl },
  { id: "use", get: (e) => e.klu },
]);

// "Kindergarten–Grade 3" is wider than the one page tagged with it: the Grades 2–3 pages belong to it too.
const WIDER = { "kindergarten-grade-3": ["kindergarten-grade-3", "grades-2-3"] };

/** The filters in a URL. `allowed` is { id: [values] }, so an unknown or old value is dropped, never shown as chosen. */
export function readFilters(params, allowed) {
  return Object.fromEntries(
    FILTERS.map(({ id }) => {
      const v = params.get(id) || "";
      return [id, allowed[id]?.includes(v) ? v : ""];
    }),
  );
}

/** `params` with the query and filters written in. Anything else there (the page's ?lang=) is kept. */
export function writeSearch(params, q, filters) {
  const out = new URLSearchParams(params);
  const set = (k, v) => (v ? out.set(k, v) : out.delete(k));
  set("q", q.trim());
  for (const { id } of FILTERS) set(id, filters[id]);
  return out;
}

export const activeFilters = (filters) => FILTERS.filter(({ id }) => filters[id]).map(({ id }) => id);

/** "yes", "no", or "untagged" when nothing rules the entry out but a chosen filter has no tag to check. */
export function filterMatch(entry, filters) {
  let untagged = false;
  for (const { id, get } of FILTERS) {
    const want = filters[id];
    if (!want) continue;
    const have = get(entry);
    if (have === undefined || have === null || have.length === 0) {
      untagged = true;
      continue;
    }
    const accept = WIDER[want] || [want];
    if (!(Array.isArray(have) ? have : [have]).some((v) => accept.includes(v))) return "no";
  }
  return untagged ? "untagged" : "yes";
}

/** The chosen filters this entry has no tag for. */
export const missingTags = (entry, filters) =>
  FILTERS.filter(({ id, get }) => filters[id] && !get(entry)?.length).map(({ id }) => id);

/**
 * Which single filter to turn off, most results first: [{ id, count }]. `entries` already match the words. Empty when no
 * one filter is the cause; the caller then offers to clear them all.
 */
export function relaxations(entries, filters) {
  return activeFilters(filters)
    .map((id) => {
      const rest = { ...filters, [id]: "" };
      return { id, count: entries.filter((e) => filterMatch(e, rest) === "yes").length };
    })
    .filter((r) => r.count > 0)
    .sort((a, b) => b.count - a.count);
}

const LAB_GRADES = { "grades-2-3": "2-3", "grades-4-5": "3-5", "grades-6-8": "6-8" };

/**
 * The same search in the Practice Lab. Grades map to the lab's groups (its Grades 4–5 practice sits in "Grades 3–5");
 * Kindergarten–Grade 3 spans three lab groups, so it opens all grades. Content area, level and language use have no
 * equal there and are left out, never guessed.
 */
export function labSearchHref({ q = "", filters = {}, lang = "" } = {}) {
  const p = new URLSearchParams();
  if (q.trim()) p.set("q", q.trim());
  const grades = LAB_GRADES[filters.grades];
  if (grades) p.set("grades", grades);
  else p.set("all", "1");
  if (filters.skill) p.set("skill", filters.skill[0].toUpperCase() + filters.skill.slice(1));
  if (lang === "es" || lang === "en") p.set("lang", lang);
  return `/access-practice-lab/search?${p}`;
}
