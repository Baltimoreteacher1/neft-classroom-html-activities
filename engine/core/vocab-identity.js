/**
 * Two vocabulary cards can name one idea ("Ratio table" / "Ratio Tables",
 * "Distributive Property" / "The Distributive Property"). Word lists keep both,
 * because saved family work is keyed by position in those lists. Matching and
 * multiple-choice surfaces use this so neither card is marked wrong.
 */

/** The one normalised vocabulary key. Singularises by dropping a final "s". */
export const vocabKey = (term) =>
  String(term || "")
    .toLowerCase()
    .replace(/s$/, "")
    .trim();

/** Identity of a vocabulary card: a plural or a leading "The" is not a second idea. */
export const termIdentity = (term) => vocabKey(String(term || "").replace(/^\s*(the|an?)\s+/i, ""));

/** The first card of each idea, in list order; its blank fields come from the twin. */
export function uniqueTerms(list) {
  const kept = new Map();
  for (const entry of list || []) {
    const key = termIdentity(entry.term) || entry;
    const first = kept.get(key);
    if (!first) {
      kept.set(key, { ...entry });
      continue;
    }
    for (const [name, value] of Object.entries(entry)) {
      if (first[name] === undefined || first[name] === "") first[name] = value;
    }
  }
  return [...kept.values()];
}
