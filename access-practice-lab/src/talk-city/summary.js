// Talk to Bridge City: the end-of-conversation summary. Every observation is computed from the learner's own turns
// and is true of the transcript; nothing is a score, a level or a judgement of correctness.
import { detect } from "../lang/errors.js";
import { findPhrase, tokenize } from "../lang/text.js";

const SEQUENCE = [
  "first",
  "then",
  "next",
  "after that",
  "finally",
  "last",
  "at the end",
  "before",
  "after",
];
const REASON = ["because", "since", "so that"];
const COMPARE = ["than", "both", "the same", "different", "alike", "similar"];
const DIRECTIONS = [
  "left",
  "right",
  "straight",
  "next to",
  "across",
  "past",
  "behind",
  "in front of",
  "turn",
  "corner",
  "between",
  "near",
];
const POLITE = ["please", "thank you", "thanks", "excuse me"];
const QUESTION_START =
  /^(?:can|could|may|where|what|how|why|when|which|who|do|does|is|are|will|would)\b/i;
const SKIP_IN_BEST = new Set([
  "capital-punct",
  "comma-splice",
  "fragment-subordinate",
  "vague-word",
]);

const found = (text, list) => list.filter((p) => findPhrase(text, p).length);
const quoteList = (words, lang) => words.map((w) => `“${w}”`).join(lang === "es" ? " y " : " and ");

/** Learner turns that were English attempts (not a Spanish turn or a request to repeat). */
export function englishTurns(state) {
  return state.transcript.filter(
    (t) => t.who === "student" && !["spanish", "repair"].includes(t.branch),
  );
}

/** The learner's best sentence: the longest English turn with no high-confidence slip, joining words counted extra. */
export function bestSentence(state) {
  let best = null;
  for (const t of englishTurns(state)) {
    const words = tokenize(t.text).length;
    if (words < 2) continue;
    const slips = detect(t.text).filter(
      (h) => h.confidence === "high" && !SKIP_IN_BEST.has(h.id),
    ).length;
    const joins = found(t.text, [...REASON, ...SEQUENCE, "and", "but", "than", "or"]).length;
    const score = words + 4 * joins - 8 * slips;
    if (!best || score > best.score) best = { text: t.text, score };
  }
  return best?.text || null;
}

/**
 * Two or three true observations, in the order that fits the scene's language goal. `name` is the character's name.
 * Returns [{ id, en, es }].
 */
export function observations(scene, state, name) {
  const turns = englishTurns(state);
  const all = turns.map((t) => t.text).join(" \n ");
  const out = [];
  const add = (id, en, es) => out.push({ id, en, es });

  const asked = turns.filter((t) => t.branch !== "offtopic").some((t) => /\?\s*$/.test(t.text) || QUESTION_START.test(t.text.trim()));
  const reasons = found(all, REASON);
  const seq = found(all, SEQUENCE);
  const cmp = found(all, COMPARE);
  const dirs = found(all, DIRECTIONS);
  const polite = found(all, POLITE);
  const idx = state.transcript.findIndex((t) => t.who === "student" && t.branch === "spanish");
  const triedEnglish =
    idx >= 0 &&
    state.transcript
      .slice(idx + 1)
      .some((t) => t.who === "student" && ["match", "partial"].includes(t.branch));
  const repaired = state.transcript.some((t) => t.who === "student" && t.branch === "repair");

  const rules = {
    question: () =>
      asked &&
      add(
        "question",
        "You asked a question to get help or find out more.",
        "Hiciste una pregunta para pedir ayuda o saber más.",
      ),
    reason: () =>
      reasons.length &&
      add(
        "reason",
        `You used ${quoteList(reasons.slice(0, 2), "en")} to give a reason.`,
        `Usaste ${quoteList(reasons.slice(0, 2), "es")} para dar una razón.`,
      ),
    sequence: () =>
      seq.length &&
      add(
        "sequence",
        `You used order words: ${quoteList(seq.slice(0, 3), "en")}.`,
        `Usaste palabras de orden: ${quoteList(seq.slice(0, 3), "es")}.`,
      ),
    compare: () =>
      cmp.length &&
      add(
        "compare",
        `You compared with ${quoteList(cmp.slice(0, 2), "en")}.`,
        `Comparaste con ${quoteList(cmp.slice(0, 2), "es")}.`,
      ),
    directions: () =>
      dirs.length &&
      add(
        "directions",
        `You used direction words: ${quoteList(dirs.slice(0, 3), "en")}.`,
        `Usaste palabras de dirección: ${quoteList(dirs.slice(0, 3), "es")}.`,
      ),
    english: () =>
      triedEnglish &&
      add(
        "english",
        "After the English model, you tried it in English.",
        "Después del modelo en inglés, lo intentaste en inglés.",
      ),
    repair: () =>
      repaired &&
      add(
        "repair",
        `You asked ${name} to say it again when you needed to. That keeps a conversation going.`,
        `Le pediste a ${name} que lo dijera otra vez cuando lo necesitaste. Así sigue la conversación.`,
      ),
    polite: () =>
      polite.length &&
      add(
        "polite",
        `You used ${quoteList(polite.slice(0, 2), "en")}.`,
        `Usaste ${quoteList(polite.slice(0, 2), "es")}.`,
      ),
  };
  const ORDER = {
    "ask-for-help": ["question", "polite", "reason", "english", "repair", "sequence"],
    "give-directions": ["directions", "sequence", "question", "english", "repair", "reason"],
    "explain-process": ["sequence", "reason", "english", "repair", "question", "compare"],
    "opinion-reason": ["reason", "compare", "english", "repair", "question", "polite"],
    retell: ["sequence", "reason", "english", "repair", "question", "compare"],
    compare: ["compare", "reason", "english", "repair", "question", "sequence"],
  };
  for (const id of ORDER[scene.klu] || ORDER["opinion-reason"]) {
    if (out.length >= 3) break;
    rules[id]();
  }
  if (out.length < 2 && turns.length)
    add(
      "answers",
      `You answered ${turns.length} ${turns.length === 1 ? "time" : "times"} in English.`,
      `Respondiste ${turns.length} ${turns.length === 1 ? "vez" : "veces"} en inglés.`,
    );
  if (out.length < 2 && turns.length) {
    const longest = Math.max(...turns.map((t) => tokenize(t.text).length));
    add(
      "longest",
      `Your longest answer had ${longest} ${longest === 1 ? "word" : "words"}.`,
      `Tu respuesta más larga tuvo ${longest} ${longest === 1 ? "palabra" : "palabras"}.`,
    );
  }
  return out.slice(0, 3);
}

/** Everything the end screen shows: observations, best sentence, and whether any help was used. */
export function summarize(scene, state, name) {
  return {
    observations: observations(scene, state, name),
    best: bestSentence(state),
    independent: !state.supported,
    turns: englishTurns(state).length,
  };
}
