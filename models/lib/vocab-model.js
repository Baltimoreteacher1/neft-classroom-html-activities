// Vocabulary model for the Visual Model Builder (models/lib/vocab-model.js).
// Terms come from the Pocket Reference (data/ewl/pocket-reference.json, built from the lesson configs): each has
// an EN/ES definition, an example, a non-example, a picture key and a sentence frame. Nothing is authored here.

export const SOURCE = "/data/ewl/pocket-reference.json";

/** Only entries with everything the demonstration shows are offered. */
export function usable(entry) {
  return Boolean(
    entry &&
    /^[a-z0-9-]{1,60}$/.test(entry.id) &&
    entry.term &&
    entry.termEs &&
    entry.definition &&
    entry.definitionEs &&
    entry.example &&
    entry.nonExample &&
    entry.frame?.en &&
    entry.frame?.es,
  );
}

/** Usable entries, sorted by term, de-duplicated by id. */
export function usableEntries(data) {
  const seen = new Set();
  return (data?.entries || [])
    .filter((e) => usable(e) && !seen.has(e.id) && seen.add(e.id))
    .sort((a, b) => a.term.localeCompare(b.term));
}

export const findEntry = (entries, id) => entries.find((e) => e.id === id) || null;

export async function loadEntries(fetcher = globalThis.fetch) {
  const res = await fetcher(SOURCE);
  if (!res.ok) throw new Error(`vocabulary data ${res.status}`);
  return usableEntries(await res.json());
}

/**
 * The two cards a student sorts, in a fixed order that depends on the term (so the example is not always first),
 * and the check for a student's choice.
 */
export function sortCards(entry) {
  const cards = [
    { key: "ex", text: entry.example, kind: "example" },
    { key: "non", text: entry.nonExample, kind: "non" },
  ];
  const h = [...entry.id].reduce((s, c) => s + c.charCodeAt(0), 0);
  return h % 2 ? cards.reverse() : cards;
}

export const checkSort = (card, choice) => card.kind === choice;
