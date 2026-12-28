// The language rules of a student lesson (view.js draws them). Pure: no DOM, no storage, no network, no AI.
//
// The idea: Sol missed class. Sol knows only what the student says, so the student's own sentences fill Sol's notes and
// the gaps stay visible. Sol reacts to what is there: which key words were used and whether the sentences do the job the
// language use asks for (a reason to Explain, a claim and a reason to Argue, alike AND different to Compare, an order to
// Narrate). Sol never says an idea is true or false, right or wrong, and never comments on spelling, grammar or accent:
// this code cannot know the topic, and the page says so. No score, level, percent or timer.
import { wordIn } from "../quick-builder/set.js";
import { isEarly } from "./lesson.js";

/** Ways to connect two key words, by language use: [English, Spanish]. The student edits the sentence they make. */
export const LINKS = Object.freeze({
  inform: [
    ["is part of", "es parte de"],
    ["is a kind of", "es un tipo de"],
    ["has", "tiene"],
    ["is used for", "se usa para"],
    ["is found in", "se encuentra en"],
  ],
  explain: [
    ["causes", "causa"],
    ["helps make", "ayuda a formar"],
    ["needs", "necesita"],
    ["changes into", "se convierte en"],
    ["happens before", "pasa antes de"],
  ],
  argue: [
    ["is a reason for", "es una razón para"],
    ["is more important than", "es más importante que"],
    ["helps", "ayuda a"],
    ["is a problem for", "es un problema para"],
    ["is better than", "es mejor que"],
  ],
  compare: [
    ["is like", "es como"],
    ["is different from", "es diferente de"],
    ["is more than", "es más que"],
    ["is less than", "es menos que"],
    ["works with", "funciona con"],
  ],
  narrate: [
    ["comes before", "viene antes de"],
    ["comes after", "viene después de"],
    ["leads to", "lleva a"],
    ["changes", "cambia"],
    ["meets", "se encuentra con"],
  ],
});

export const MAX_LINKS = 12;
export const MAX_LINE = 160;
export const MAX_ANSWER = 1200;
export const goalLinks = (lesson) => (isEarly(lesson) ? 2 : 3);

const cap = (s) => s.charAt(0).toLocaleUpperCase() + s.slice(1);
export const linkSentence = (a, phrase, b) => `${cap(a)} ${phrase} ${b}.`;

/** Finds a key word in a text, also in its plural or singular, or with a short ending. */
export const uses = (text, word) => Boolean(wordIn(text, word) || (/[^s]s$/i.test(word) && word.length > 3 && wordIn(text, word.slice(0, -1))));
export const sentencesOf = (text) =>
  (String(text || "").match(/[^.!?\n]+[.!?]*/g) || []).map((s) => s.trim()).filter((s) => /[\p{L}\p{N}]/u.test(s));

/** Words nobody has connected yet, in lesson order. */
export const loose = (lesson, links) => lesson.words.map((r) => r.w).filter((w) => !links.some((l) => l.a === w || l.b === w));

/** Where each word sits on the map, on an oval in a 100 x 64 box, starting at the top. */
export function mapSpots(n) {
  return Array.from({ length: n }, (_, i) => {
    const turn = (i / n) * 2 * Math.PI - Math.PI / 2;
    return { x: Math.round((50 + 32 * Math.cos(turn)) * 10) / 10, y: Math.round((32 + 24 * Math.sin(turn)) * 10) / 10 };
  });
}

const has = (text, words) => words.some((w) => wordIn(text, w));
const count = (text, words) => words.filter((w) => wordIn(text, w)).length;
const REASON = ["because", "so", "since", "therefore", "as a result", "cause", "make", "lead to", "leads to", "that is why", "this means"];
const CLAIM = ["I think", "I believe", "I claim", "I argue", "I agree", "I disagree", "should", "best", "better", "most important"];
const PROOF = ["because", "since", "reason", "evidence", "shows", "for example", "prove", "proves"];
const ALIKE = ["both", "same", "alike", "similar", "like", "too", "also"];
const UNLIKE = ["but", "different", "however", "while", "than", "unlike", "differ", "difference"];
const ORDER = ["first", "then", "next", "after", "before", "later", "finally", "last", "when", "at the end", "in the end", "at the beginning"];

/** The part of the job still missing for a language use, or "" when it is all there. */
export function missingMove(use, text) {
  if (use === "explain") return has(text, REASON) ? "" : "reason";
  if (use === "argue") return !has(text, CLAIM) ? "claim" : has(text, PROOF) ? "" : "reason";
  if (use === "compare") return !has(text, ALIKE) ? "alike" : has(text, UNLIKE) ? "" : "different";
  if (use === "narrate") return count(text, ORDER) >= 2 ? "" : "order";
  return sentencesOf(text).length >= 2 ? "" : "another";
}

/** What Sol could write down from the student's answer: for each key word, the student's own first sentence with it. */
export function notesFrom(lesson, text) {
  const lines = sentencesOf(text);
  return lesson.words.map((r) => ({ w: r.w, line: lines.find((s) => uses(s, r.w)) || "" }));
}

const ASK = {
  reason: ["You told me what happens. Why does it happen? Try “because”.", "Me dijiste qué pasa. ¿Por qué pasa? Prueba con “because”."],
  claim: ["What do YOU think? Start with “I think”.", "¿Qué piensas TÚ? Empieza con “I think”."],
  alike: ["How are they alike? Try “both”.", "¿En qué se parecen? Prueba con “both”."],
  different: ["Now I know how they are alike. How are they different? Try “but”.", "Ya sé en qué se parecen. ¿En qué son diferentes? Prueba con “but”."],
  order: ["I am not sure what came first. Try “first” and “then”.", "No sé qué pasó primero. Prueba con “first” y “then”."],
  another: ["That is one fact. Can you tell me one more?", "Ese es un dato. ¿Me dices uno más?"],
};

/**
 * Sol's reply to an answer. `kind`: "empty" | "more" | "words" | "move" | "word" | "clear". `event` is the
 * character-state event, `line` the words [en, es], and `word` the key word Sol asks about, when there is one.
 * `fresh` holds the words the student marked as new: Sol asks for one of those first, so a new word gets used.
 */
export function solReply(lesson, text, { fresh = [] } = {}) {
  const body = String(text || "").trim();
  if (!body) return { kind: "empty", event: "enter", line: ["I missed class. What did you learn?", "Falté a clase. ¿Qué aprendiste?"] };
  const notes = notesFrom(lesson, body);
  const open = notes.filter((n) => !n.line).map((n) => n.w);
  const used = notes.length - open.length;
  const next = open.find((w) => fresh.includes(w)) || open[0] || "";
  if (!used)
    return { kind: "words", event: "unclear", word: next, line: [`I do not see today's words yet. What can you tell me about “${next}”?`, `Todavía no veo las palabras de hoy. ¿Qué me dices de “${next}”?`] };
  if ((body.match(/[\p{L}\p{N}]+/gu) || []).length < (isEarly(lesson) ? 5 : 10))
    return { kind: "more", event: "partial", line: ["Good start. Tell me a little more.", "Buen comienzo. Cuéntame un poco más."] };
  const gap = missingMove(lesson.use, body);
  if (gap) return { kind: "move", event: "partial", gap, line: ASK[gap] };
  const enough = Math.min(isEarly(lesson) ? 2 : 3, lesson.words.length);
  if (used < enough || open.some((w) => fresh.includes(w)))
    return {
      kind: "word",
      event: "partial",
      word: next,
      line: fresh.includes(next)
        ? [`That helps. “${next}” was new for you today. How does it fit?`, `Eso ayuda. “${next}” era nueva para ti hoy. ¿Cómo encaja?`]
        : [`That helps. My notes for “${next}” are still empty. How does it fit?`, `Eso ayuda. Mis notas sobre “${next}” siguen vacías. ¿Cómo encaja?`],
    };
  return {
    kind: "clear",
    event: "correct",
    line: ["Thank you! Now I can read my notes and tell someone else.", "¡Gracias! Ahora puedo leer mis notas y contárselo a alguien más."],
  };
}

/** Plain text of a finished lesson page: what the student copies, or shares with a class they joined. */
export function workText(lesson, work, question) {
  const lines = [`Topic: ${lesson.topic}`, `Question: ${question}`, ""];
  if (work.links.length) lines.push("My idea map:", ...work.links.map((l) => `- ${l.s}`), "");
  const last = work.drafts.at(-1) || work.draft;
  if (last) lines.push("My answer:", last, "");
  if (work.drafts.length > 1) lines.push("My first try:", work.drafts[0], "");
  const now = (w) => (work.later[w] === "yes" ? "I can use it now" : work.later[w] === "not" ? "not yet" : "new today");
  const fresh = lesson.words.map((r) => r.w).filter((w) => work.sort[w] === "new");
  if (fresh.length) lines.push("Words that were new for me:", ...fresh.map((w) => `- ${w}: ${now(w)}`), "");
  if (work.ask) lines.push(`I still wonder: ${work.ask}`);
  return lines.join("\n").trim();
}
