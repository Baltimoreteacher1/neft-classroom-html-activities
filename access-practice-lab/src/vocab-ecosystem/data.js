// Vocabulary ecosystem · content loader and public registration interface.
//
// A future lesson joins the ecosystem by calling:
//
//   import { registerVocabulary, enhanceVocabulary } from "../vocab-ecosystem/registry.js";
//   registerVocabulary([{ id: "seed", word: "seed", simpleDefinition: "…", … }], { source: "Science · Unit 3" });
//   enhanceVocabulary(root);   // turns <span data-vocab="seed">seed</span> into a help button
//
// The same contract works from a plain page:
//   window.LPVocab.registerVocabulary([...], { source: "…" });
//   window.LPVocab.enhanceVocabulary(document.querySelector("main"));
//
// Rules: supply an id, word, simpleDefinition, exampleSentence, gradeBands,
// subject, imageAlt when there is an image, and a source. Tools
// tools/validate-vocab-ecosystem.mjs checks the shipped bank and every view
// against these rules.
import { BASE } from "../util.js";
import { normalizeItem } from "./model.js";

const CACHE = new Map();

async function json(path, fallback) {
  if (!CACHE.has(path)) {
    CACHE.set(
      path,
      fetch(`${BASE}/content/vocab-ecosystem/${path}`, { credentials: "same-origin" })
        .then((response) => (response.ok ? response.json() : fallback))
        .catch(() => fallback),
    );
  }
  return CACHE.get(path);
}

export async function loadBank() {
  const data = await json("vocabulary.json", { items: [] });
  return (data.items || []).map(normalizeItem).filter(Boolean);
}

export async function loadPassages() {
  const data = await json("passages.json", { items: [] });
  return (data.items || []).filter((p) => p && p.id && Array.isArray(p.paragraphs));
}

export async function loadTeacherPrograms() {
  return json("classroom-programs.json", {
    FIVE_DAY_ROUTINE: [],
    FALSE_FRIENDS: [],
    INTERVENTION_TRACKS: [],
  });
}

export function bankIndex(items) {
  const byWord = new Map();
  for (const item of items) {
    byWord.set(item.id, item);
    byWord.set(item.word.toLowerCase(), item);
    for (const form of item.forms || []) byWord.set(form.toLowerCase(), item);
  }
  return byWord;
}
