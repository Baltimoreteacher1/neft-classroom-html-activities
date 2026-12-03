// Vocabulary popups: the entries a page hands to lp/assets/words.js (picture + simple definition, optional Spanish).
// A page's own vocabulary is the source: unit `vocabulary`, reading/listening glossary, speaking/writing glossary.
// Pictures come from shared/bcpss/term-pictures.json (BCPSS term bank) and tools/lp/data/term-pictures.json (LP-only
// terms); a term with no picture fails the build, so no popup ever opens without one.
import fs from "node:fs";
import path from "node:path";
import { termSlug } from "../../../bcpss-teachers/bcpss-term-match.js";

const readJson = (p) => JSON.parse(fs.readFileSync(p, "utf8"));

export function loadTermPictures(root) {
  const lp = path.join(root, "tools/lp/data/term-pictures.json");
  return {
    ...readJson(path.join(root, "shared/bcpss/term-pictures.json")),
    ...(fs.existsSync(lp) ? readJson(lp) : {}),
  };
}

/** The popup entries for one page. `list`: [{ term, definition, es, esDefinition }]. */
export function wordEntries(list, pictures, where) {
  return (list || []).map((w) => {
    const pic = pictures[termSlug(w.term)];
    if (!pic?.emoji)
      throw new Error(
        `${where}: no picture for "${w.term}" (add it to tools/lp/data/term-pictures.json)`,
      );
    return {
      term: w.term,
      def: w.definition,
      emoji: pic.emoji,
      alt: pic.alt,
      ...(w.es ? { es: w.es } : {}),
      ...(w.esDefinition ? { esDef: w.esDefinition } : {}),
    };
  });
}

/** Every vocabulary list a practice set carries. */
export const setGlossary = (set) =>
  set.passage?.glossary || set.script?.glossary || set.glossary || [];
