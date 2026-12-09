// Build-a-sentence warm-up: the learner puts word chips in order to make ONE natural sentence.
// The sentence is the first sentence of the task's own example answer (short, no repeated word, starts with a capital).
// A task with no such sentence gets no warm-up: a frame filled with a guessed word would not read naturally.
// Chips are shuffled but never start in the right order. Only the order is checked, never whether the idea is right.
// Pure functions: Node tests import this.
import { exampleFor } from "./support-data.js";

const SENTENCE_END = /[.?!]$/;
const MAX_WORDS = 10;
const hash = (s) => [...String(s)].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
const bare = (w) => w.toLowerCase().replace(/[^\p{L}\p{N}'’-]/gu, "");
const capital = (w) => /^["“]?\p{Lu}/u.test(w);

/** A deterministic shuffle that never returns the answer order (for 2 or more chips). */
function shuffle(items, seed) {
  if (items.length < 2) return items.slice();
  let h = hash(seed) || 1;
  for (let attempt = 0; attempt < 40; attempt++) {
    const out = items.slice();
    for (let i = out.length - 1; i > 0; i--) {
      h = (h * 1103515245 + 12345) >>> 0;
      const j = h % (i + 1);
      [out[i], out[j]] = [out[j], out[i]];
    }
    if (out.some((chip, i) => chip !== items[i])) return out;
  }
  return [...items.slice(1), items[0]];
}

const unique = (words) => new Set(words.map(bare)).size === words.length;

/** Sentences of the example answers: the learner's level first, each answer from its first sentence on. */
function modelSentences(a, level) {
  const models = [exampleFor(a, level), a.models?.A, a.models?.B, a.models?.C].filter(Boolean);
  return models.flatMap((m) => String(m).replace(/\s+/g, " ").match(/[^.?!]+[.?!]/g)?.map((x) => x.trim()) || []);
}

/** { answer: [word,...], end, chips: [{id,text}] } or null when no natural sentence can be built for the task. */
export function buildPlan(a, level = "B") {
  for (const sentence of modelSentences(a, level)) {
    const end = sentence.slice(-1);
    const words = sentence.slice(0, -1).split(/\s+/).filter(Boolean);
    if (words.length < 3 || words.length > MAX_WORDS || !capital(words[0]) || !unique(words) || /,\s+\p{Lu}/u.test(sentence)) continue; // a comma then a capital is a greeting, not a sentence
    const chips = words.map((text, i) => ({ id: `w${i}`, text }));
    return { answer: chips.map((c) => c.id), end, chips: shuffle(chips, a.id) };
  }
  return null;
}

/** Does this order of chip ids make the sentence? */
export const isInOrder = (plan, ids) => Boolean(plan) && ids.length === plan.answer.length && ids.every((id, i) => id === plan.answer[i]);

/** The built sentence as text, with its end mark. */
export const sentenceOf = (plan, ids) => {
  const byId = new Map(plan.chips.map((c) => [c.id, c.text]));
  return `${ids.map((id) => byId.get(id)).filter(Boolean).join(" ")}${plan.end}`;
};
