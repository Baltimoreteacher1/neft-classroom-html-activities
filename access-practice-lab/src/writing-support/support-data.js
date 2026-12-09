// What the writing helpers show for one task, built only from the task's own data (vocabulary, frames, models,
// hint, support). Nothing here writes an answer for the learner. Pure functions: Node tests import this.
import { bankKey } from "../lang/analyze.js";
import { connectorJob, emojiFor } from "./word-art.js";

const plain = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Spanish and English words that look alike help a reader guess the meaning (park / parque). */
export function isCognate(en, es) {
  const a = plain(en).replace(/[^a-z]/g, "");
  const b = plain(es).replace(/[^a-z]/g, "");
  if (a.length < 4 || b.length < 4) return false;
  let n = 0;
  while (n < a.length && n < b.length && a[n] === b[n]) n++;
  return n >= 4 || (n >= 3 && Math.abs(a.length - b.length) <= 2);
}

const splitEs = (raw) => {
  const m = String(raw || "").match(/^([^:]+):\s*(.*)$/);
  return m ? { word: m[1].trim(), def: m[2].trim() } : { word: "", def: String(raw || "") };
};

/** Word cards: only the task's own vocabulary terms. Each has a symbol or a letter tile, a simple meaning, the Spanish word and a cognate flag. */
export function wordCards(a) {
  const seen = new Set();
  return (a.vocabulary || [])
    .map(([raw, def, es]) => ({ word: bankKey(raw), def: String(def || "").trim(), es: splitEs(es) }))
    .filter((v) => v.word && v.word.split(/\s+/).length <= 3 && v.def && !seen.has(v.word) && seen.add(v.word))
    .map((v) => {
      const job = connectorJob(v.word);
      return {
        word: v.word,
        emoji: emojiFor(v.word) || (job ? "🔗" : ""),
        letter: v.word[0].toUpperCase(),
        def: v.def,
        defEs: v.es.def || v.def,
        es: v.es.word,
        cognate: Boolean(v.es.word && isCognate(v.word, v.es.word)),
      };
    });
}

/** Three hints, one tap each: a question first, then the task's own hint, then its own support line. */
export function hintLadder(a, organizer) {
  const first = organizer.boxes[0];
  return [
    { en: `Start small. ${first.hint.en}`, es: `Empieza poco a poco. ${first.hint.es}` },
    a.hint ? { en: a.hint, es: null } : null,
    a.support ? { en: a.support, es: null } : a.frames?.[0] ? { en: `Try this start: ${a.frames[0]}`, es: `Prueba este inicio: ${a.frames[0]}` } : null,
  ].filter(Boolean);
}

/** The collapsed example answer at the learner's level, or the nearest one the task has. */
export function exampleFor(a, level) {
  const m = a.models || {};
  return m[level] || m.B || m.A || m.C || "";
}

export const SENSES = [
  { id: "see", emoji: "👀", en: "see", es: "ver", frame: "I can see ___." },
  { id: "hear", emoji: "👂", en: "hear", es: "oír", frame: "I can hear ___." },
  { id: "feel", emoji: "✋", en: "feel", es: "sentir", frame: "It feels ___." },
  { id: "think", emoji: "💭", en: "think", es: "pensar", frame: "I think ___ because ___." },
];
