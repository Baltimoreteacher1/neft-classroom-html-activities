// Vocabulary popups: the entries a page hands to lp/assets/words.js (picture + simple definition, optional Spanish).
// A page's own vocabulary is the source: unit `vocabulary`, reading/listening glossary, speaking/writing glossary.
// Pictures come from shared/bcpss/term-pictures.json (BCPSS term bank) and tools/lp/data/term-pictures.json (LP-only
// terms); a term with no picture fails the build, so no popup ever opens without one.
import fs from "node:fs";
import path from "node:path";
import { termSlug } from "../../../bcpss-teachers/bcpss-term-match.js";
import { icon } from "./icons.mjs";
import { html, raw } from "./util.mjs";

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

/** Word cards a student reads first: picture, word, one tap to hear it, plain meaning, Spanish. `entries` from wordEntries. */
export const vocabCards = (entries) =>
  html`<ul class="lp-vocab-list">${entries.map(
    (w) => html`<li class="lp-vocab-card">
  <span class="lp-vocab-pic" role="img" aria-label="${w.alt}">${w.emoji}</span>
  <div class="lp-vocab-body">
  <p class="lp-vocab-term"><strong>${w.term}</strong><button type="button" class="lp-vocab-hear" data-say="${w.term}" aria-label="Hear the word" data-i18n-label="vocab.hear">${raw(icon("speaker"))}</button></p>
  <p class="lp-vocab-def">${w.def}</p>
  ${w.es ? html`<p class="lp-vocab-es" lang="es">${w.es}${w.esDef ? html` · ${w.esDef}` : ""}</p>` : ""}
  </div></li>`,
  )}</ul>`;

/** Glossary words that appear in a piece of text (a question, a task), whole word with a plain ending, in the order
 *  the glossary lists them. Only entries with a Spanish word qualify, because the point is the Spanish. */
export function keyWordsIn(text, glossary, max = 4) {
  const found = [];
  for (const w of glossary || []) {
    if (!w.es || !w.term) continue;
    const t = w.term.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (new RegExp(`(^|[^a-z])${t}(s|es|d|ed|ing)?(?![a-z])`, "i").test(text || "")) found.push(w);
    if (found.length >= max) break;
  }
  return found;
}
