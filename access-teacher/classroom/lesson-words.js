// Key words with a meaning and Spanish for the student lesson (access-teacher/classroom/). The teacher types the words;
// this fills in what the site already has (its glossary, or the open unit's own vocabulary) and never overwrites what
// the teacher typed, including a field they cleared on purpose. Pure functions plus one loader for the site's files.
import {
  buildLexicon,
  matchTopic,
  suggestedWords,
  wordKey,
} from "../../access-practice-lab/src/topic-studio/model.js";
import { cleanWords } from "./frames.js";

const CONTENT = "/access-practice-lab/content";
const own = (edit, field) => (edit && Object.hasOwn(edit, field) ? edit[field] : null);

/**
 * One row per key word: { key, w, m, s, mFrom, sFrom } where from is "you" | "unit" | "glossary" | "".
 * `edits` is the teacher's own text by word key; `unitTerms` is [{ w, m, s }]; `lexicon` is buildLexicon()'s result.
 */
export function wordRows(words, { edits = {}, unitTerms = [], lexicon = null } = {}) {
  const unit = new Map(unitTerms.map((t) => [wordKey(t.w), t]));
  return cleanWords(words).map((w) => {
    const key = wordKey(w) || w.toLowerCase();
    const u = unit.get(key);
    const g = lexicon?.get(w);
    const pick = (field, fromUnit, fromGlossary) => {
      const mine = own(edits[key], field);
      if (mine !== null) return [mine, "you"];
      if (fromUnit) return [fromUnit, "unit"];
      return fromGlossary ? [fromGlossary, "glossary"] : ["", ""];
    };
    const [m, mFrom] = pick("m", u?.m, g?.def);
    const [s, sFrom] = pick("s", u?.s, g?.es);
    return { key, w, m, s, mFrom, sFrom };
  });
}

/** Words the site suggests for a topic that are not on the list yet, at most `max`. */
export function wordsForTopic(topic, library, have = [], max = 8) {
  if (!library || !String(topic || "").trim()) return [];
  const { topic: hit } = matchTopic(topic, library.table);
  if (!hit) return [];
  const taken = new Set([...have.map(wordKey), wordKey(topic)]);
  return suggestedWords(hit, library.lexicon)
    .map((x) => x.term)
    .filter((t) => !taken.has(wordKey(t)))
    .slice(0, max);
}

let loading = null;
/** The site's glossary and topic table, fetched once, when the kit is first used. A failure can be tried again. */
export function loadLibrary(fetcher = fetch) {
  const get = async (path) => {
    const res = await fetcher(`${CONTENT}/${path}`);
    if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
    return res.json();
  };
  loading ||= Promise.all([get("glossary.json"), get("subjects-index.json"), get("topic-studio/topics.json")])
    .then(([glossary, subjectsIndex, table]) => ({ table, lexicon: buildLexicon({ glossary, subjectsIndex }) }))
    .catch((e) => {
      loading = null;
      throw e;
    });
  return loading;
}
