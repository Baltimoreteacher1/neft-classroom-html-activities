// Meet the Artists: pure logic for the five stations, no DOM. Tested in tools/art-museum-masters.test.mjs.
//
// 1 Bring it back  describing the faded artwork restores the detail each matched word names (Word Brush)
// 2 Wake the art   things inside the artwork speak; the learner answers them
// 3 Ask the artist the learner forms questions; the artist answers from documented facts
// 4 Be the artist  a visitor interviews the learner, who answers in the first person as the artist
// 5 Studio card    an opinion with a reason; mints a card for the learner's Studio Wall
//
// Saved only on the device (STORE_PREFIX + band), rebuilt by cleanMasters so unknown ids and bad values are dropped.
import { BAND_DEMAND } from "./model.js";
import { CREDITS } from "./masters-credits.js";
import { WORKS_A } from "./masters-data-a.js";
import { WORKS_B } from "./masters-data-b.js";
import { WORKS_C } from "./masters-data-c.js";
import { WORKS_D } from "./masters-data-d.js";
import { WORKS_E } from "./masters-data-e.js";
import { BAND_PICKS } from "./masters-bands.js";

export const STATIONS = Object.freeze(["brush", "wake", "ask", "become", "card"]);
export const INTENTS = Object.freeze([
  "who",
  "when",
  "where",
  "how",
  "why",
  "colors",
  "feel",
  "hard",
  "secret",
]);
export const GENRES = Object.freeze([
  "painting",
  "print",
  "photo",
  "sculpture",
  "textile",
  "book",
  "scroll",
  "comic",
  "abstract",
  "ancient",
]);
export const STORE_PREFIX = "accessPracticeLab:v1:art-artists:";
/** Restoring this many of the five details finishes "Bring it back". */
export const BRUSH_GOAL = 3;
/** Asking about this many different things finishes "Ask the artist". */
export const ASK_GOAL = 3;
const MAX_TEXT = 600;

const toRegion = ([x, y, r, label, words]) => ({ x, y, r, label, words: words.split("|") });
const toVoice = ([x, y, who, says, reply]) => ({ x, y, who, says, reply });
function normalizeWork(w) {
  const answers = {};
  for (const intent of INTENTS) {
    const [en, es, facts] = w.answers[intent];
    answers[intent] = { en, es, facts: facts.split("|") };
  }
  return Object.freeze({
    ...w,
    regions: w.regions.map(toRegion),
    voices: w.voices.map(toVoice),
    answers,
    credit: CREDITS[w.id],
  });
}

export const WORKS = Object.freeze(
  [...WORKS_A, ...WORKS_B, ...WORKS_C, ...WORKS_D, ...WORKS_E].map(normalizeWork),
);
export const workOf = (id) => WORKS.find((w) => w.id === id) || null;
export const worksIn = (genre) =>
  GENRES.includes(genre) ? WORKS.filter((w) => w.tags.includes(genre)) : WORKS;
/** Grade bands a work is picked for (it stays open to every band; this only decides what is shown first). */
export const bandsOf = (work) => BAND_PICKS[work.id] || [];
export const isPickFor = (work, band) => bandsOf(work).includes(band);
/** The whole collection with this band's picks first, each group in collection order. */
export const worksFor = (band) => [
  ...WORKS.filter((w) => isPickFor(w, band)),
  ...WORKS.filter((w) => !isPickFor(w, band)),
];
export const imageOf = (work, size = "full") =>
  `masterworks/${size === "thumb" ? "thumbs/" : ""}${work.id}.webp`;

// ── words ────────────────────────────────────────────────────────────────────────────────────────────────────────────
export const normalizeText = (text) =>
  String(text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[’']/g, "'")
    .replace(/[^a-z0-9',\- ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
export const countWords = (text) => normalizeText(text).split(" ").filter(Boolean).length;

/** A rough stem so "waves", "boats", "swirling" and "carved" meet "wave", "boat", "swirl" and "carve". */
export function stem(word) {
  let w = normalizeText(word).replace(/'s$/, "");
  if (w.length > 4 && w.endsWith("ies")) w = `${w.slice(0, -3)}y`;
  else if (w.length > 4 && /(ches|shes|xes|sses)$/.test(w)) w = w.slice(0, -2);
  else if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) w = w.slice(0, -1);
  if (w.length > 5 && w.endsWith("ing")) w = w.slice(0, -3);
  else if (w.length > 4 && w.endsWith("ed")) w = w.slice(0, -2);
  if (w.length > 3 && w.endsWith("e")) w = w.slice(0, -1);
  return w;
}

function closeEnough(a, b) {
  if (a === b) return true;
  if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1) return false;
  if (a.length === b.length) {
    // Two neighbouring letters swapped ("mountian") counts as one slip.
    const diff = [...a].map((ch, k) => (ch === b[k] ? -1 : k)).filter((k) => k >= 0);
    if (diff.length === 2 && diff[1] === diff[0] + 1 && a[diff[0]] === b[diff[1]] && a[diff[1]] === b[diff[0]]) return true;
  }
  // One letter added, dropped or changed: forgive a small spelling slip on longer words.
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
      continue;
    }
    if (++edits > 1) return false;
    if (a.length > b.length) i++;
    else if (b.length > a.length) j++;
    else {
      i++;
      j++;
    }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}

/** Does the text use this word or phrase? Phrases ("mount fuji") match as phrases; single words match by stem. */
export function usesWord(text, target) {
  const clean = normalizeText(text);
  const t = normalizeText(target);
  if (!t) return false;
  if (t.includes(" ")) return ` ${clean} `.includes(` ${t} `);
  const want = stem(t);
  return clean.split(/[ ,]+/).some((tok) => tok && closeEnough(stem(tok), want));
}
const usesAny = (text, words) => words.some((w) => usesWord(text, w));

// ── 1 Bring it back ─────────────────────────────────────────────────────────────────────────────────────────────────
/** Indexes of the regions that this description names. */
export const brushMatches = (work, text) =>
  work.regions.map((r, i) => (usesAny(text, r.words) ? i : -1)).filter((i) => i >= 0);

/** A hint that points at an unrestored region without giving the word away: where to look and the first letter. */
export function brushHint(work, restored) {
  const i = work.regions.findIndex((_, n) => !restored.includes(n));
  if (i < 0) return null;
  const r = work.regions[i];
  const v = r.y < 34 ? ["top", "arriba"] : r.y > 66 ? ["bottom", "abajo"] : ["middle", "centro"];
  const h = r.x < 34 ? ["left", "izquierda"] : r.x > 66 ? ["right", "derecha"] : ["", ""];
  const where = { en: h[0] ? `${v[0]} ${h[0]}` : v[0], es: h[1] ? `${v[1]}, a la ${h[1]}` : v[1] };
  return { index: i, where, letter: r.words[0][0].toUpperCase() };
}

// ── 3 Ask the artist ────────────────────────────────────────────────────────────────────────────────────────────────
const QWORDS = [
  "what",
  "why",
  "how",
  "where",
  "when",
  "who",
  "which",
  "whose",
  "whom",
  "do",
  "does",
  "did",
  "is",
  "are",
  "was",
  "were",
  "can",
  "could",
  "would",
  "will",
  "have",
  "has",
  "should",
  "may",
];
// Checked in this order: "how did you feel" is about feelings, "why blue" is about colors.
const INTENT_CUES = [
  ["feel", /\b(feel|feels|feeling|feelings|mood|emotion|emotions|happy|sad|scared|angry|calm)\b/],
  ["colors", /\b(colou?rs?|blue|red|green|yellow|orange|black|white|brown|gold|pink)\b/],
  [
    "hard",
    /\b(hard|hardest|difficult|problem|problems|challenge|easy|mistake|mistakes|struggle)\b/,
  ],
  [
    "secret",
    /\b(secret|secrets|surprise|fun fact|interesting|special|hidden|hide|favorite|favourite)\b/,
  ],
  ["why", /\b(why|reason|purpose|inspire|inspired)\b/],
  ["when", /\b(when|year|years|how old|long ago|date|century|age)\b/],
  ["where", /\b(where|country|city|live|lived|from|place|town)\b/],
  ["who", /\b(who are you|your name|who were you|name|called|yourself|about you)\b/],
  [
    "how",
    /\b(how|make|made|making|create|created|tool|tools|material|materials|brush|brushes|carve|technique|use|used)\b/,
  ],
];

/** Is this shaped like a question? Starts with a question word, ends with "?", or both. */
export function questionShape(text) {
  const clean = normalizeText(text);
  const first = clean.split(" ")[0] || "";
  const startsRight = QWORDS.includes(first) || clean.startsWith("to what extent");
  const endsRight = /\?\s*$/.test(String(text || ""));
  return { startsRight, endsRight, isQuestion: startsRight || endsRight, words: countWords(text) };
}

/**
 * What the artist does with a learner's question.
 *   { kind: "answer", intent, tip }  answer it (tip: "end with ?" when the question mark is missing)
 *   { kind: "detail", region }      the question names a detail but asks nothing known: the artist asks back
 *   { kind: "notQuestion" }         a statement, not a question: the artist asks for a question
 *   { kind: "unknown" }             a question the artist cannot answer: offer the topics
 */
export function routeQuestion(work, text) {
  const shape = questionShape(text);
  if (shape.words === 0) return { kind: "empty" };
  if (!shape.isQuestion) return { kind: "notQuestion" };
  const clean = normalizeText(text);
  const tip = shape.endsRight ? "" : "mark";
  const hit = INTENT_CUES.find(([, re]) => re.test(clean));
  const region = work.regions.findIndex((r) => usesAny(text, r.words));
  // "What is the tower?" names a detail with no stronger cue: answer with a question back, like a good teacher.
  if (
    region >= 0 &&
    (!hit ||
      (hit[0] === "how" && !/\b(make|made|paint|painted|create|created|draw|drew)\b/.test(clean)))
  )
    return { kind: "detail", region, tip };
  if (hit) return { kind: "answer", intent: hit[0], tip };
  if (/^what (did|do) you (paint|make|draw|show|create)|^what is (it|this)/.test(clean))
    return { kind: "answer", intent: "why", tip };
  return { kind: "unknown", tip };
}

/** Ready-made questions, one per intent, for early bands and for "Need an idea?". */
export const QUESTION_CARDS = Object.freeze({
  who: { en: "Who are you?", es: "¿Quién eres?" },
  when: { en: "When did you make it?", es: "¿Cuándo lo hiciste?" },
  where: { en: "Where did you make it?", es: "¿Dónde lo hiciste?" },
  how: { en: "How did you make it?", es: "¿Cómo lo hiciste?" },
  why: { en: "Why did you make it?", es: "¿Por qué lo hiciste?" },
  colors: { en: "What colors did you use?", es: "¿Qué colores usaste?" },
  feel: { en: "How should it make me feel?", es: "¿Cómo me debería hacer sentir?" },
  hard: { en: "What was hard for you?", es: "¿Qué fue difícil para ti?" },
  secret: { en: "Can you tell me a secret about it?", es: "¿Me cuentas un secreto de la obra?" },
});

// ── 4 Be the artist ─────────────────────────────────────────────────────────────────────────────────────────────────
/** The three visitor questions and the intents whose facts answer each one. */
export const VISITOR = Object.freeze([
  {
    q: {
      en: "Hello! Who are you, and where are you from?",
      es: "¡Hola! ¿Quién eres y de dónde eres?",
    },
    intents: ["who", "where"],
  },
  {
    q: { en: "How did you make this artwork?", es: "¿Cómo hiciste esta obra?" },
    intents: ["how", "colors"],
  },
  {
    q: {
      en: "Why did you make it? What should people feel?",
      es: "¿Por qué la hiciste? ¿Qué debería sentir la gente?",
    },
    intents: ["why", "feel", "secret"],
  },
]);

const becomeMin = (band) => Math.max(3, Math.round((BAND_DEMAND[band]?.minWords ?? 8) * 0.75));
const FIRST_PERSON = /\b(i|i'm|im|i've|ive|my|me|mine|myself|we|our|us)\b/;

/** Facts that answer visitor question `q`, taken from the artist's own answers. */
export const factsFor = (work, q) => [
  ...new Set(VISITOR[q].intents.flatMap((i) => work.answers[i].facts)),
];

/** Check an answer given in character. Needs the first person, one true fact for the question, and enough words. */
export function checkBecome(band, work, q, text) {
  const words = countWords(text);
  const firstPerson = FIRST_PERSON.test(normalizeText(text));
  const fact = usesAny(text, factsFor(work, q));
  const need = becomeMin(band);
  return { ok: firstPerson && fact && words >= need, firstPerson, fact, words, need };
}

/** Early bands pick which line the artist would say: this artist's answer and two from other artists. */
export function becomeChoices(work, q) {
  const intent = VISITOR[q].intents[0];
  const at = WORKS.findIndex((w) => w.id === work.id);
  const others = [WORKS[(at + 7) % WORKS.length], WORKS[(at + 13) % WORKS.length]];
  const lines = [work, ...others].map((w, n) => ({
    id: w.id,
    right: n === 0,
    ...w.answers[intent],
  }));
  const turn = (at + q) % 3;
  return [...lines.slice(turn), ...lines.slice(0, turn)];
}

// ── 2 Wake the art and 5 Studio card ───────────────────────────────────────────────────────────────────────────────
export const replyMin = (band) =>
  band === "K" || band === "1"
    ? 2
    : Math.max(4, Math.round((BAND_DEMAND[band]?.minWords ?? 8) / 2));
export const checkReply = (band, text) => {
  const words = countWords(text);
  return { ok: words >= replyMin(band), words, need: replyMin(band) };
};

export const SPOTS = Object.freeze([
  { id: "room", en: "my bedroom", es: "mi cuarto" },
  { id: "school", en: "our school hallway", es: "el pasillo de la escuela" },
  { id: "museum", en: "a big city museum", es: "un gran museo de la ciudad" },
  { id: "hospital", en: "a hospital waiting room", es: "la sala de espera de un hospital" },
  { id: "space", en: "a spaceship", es: "una nave espacial" },
]);
const REASON = /\b(because|so|since|that's why|thats why|so that|then|porque)\b/;
export function checkCard(band, text) {
  const words = countWords(text);
  const reason = REASON.test(normalizeText(text));
  const need = BAND_DEMAND[band]?.minWords ?? 8;
  return { ok: words >= need && reason, words, need, reason };
}

// ── progress ────────────────────────────────────────────────────────────────────────────────────────────────────────
const emptyEntry = () => ({
  brush: [],
  wake: [],
  ask: [],
  become: [],
  spot: "",
  card: "",
  text: "",
});
const ints = (v, max) =>
  [
    ...new Set(
      (Array.isArray(v) ? v : [])
        .map(Number)
        .filter((n) => Number.isInteger(n) && n >= 0 && n < max),
    ),
  ].sort();

export function cleanMasters(raw) {
  const works = {};
  const src =
    raw && typeof raw === "object" && raw.works && typeof raw.works === "object" ? raw.works : {};
  for (const [id, e] of Object.entries(src)) {
    const w = workOf(id);
    if (!w || !e || typeof e !== "object") continue;
    works[id] = {
      brush: ints(e.brush, w.regions.length),
      wake: ints(e.wake, w.voices.length),
      ask: [...new Set((Array.isArray(e.ask) ? e.ask : []).filter((i) => INTENTS.includes(i)))],
      become: ints(e.become, VISITOR.length),
      spot: SPOTS.some((s) => s.id === e.spot) ? e.spot : "",
      card: typeof e.card === "string" ? e.card.slice(0, MAX_TEXT) : "",
      text: typeof e.text === "string" ? e.text.slice(0, MAX_TEXT) : "",
    };
  }
  return { works };
}
export const entryOf = (state, id) => state.works[id] || emptyEntry();
export const withEntry = (state, id, patch) => ({
  works: { ...state.works, [id]: { ...entryOf(state, id), ...patch } },
});

/** Which stations are finished for this artwork. */
export function stationsDone(work, entry) {
  return {
    brush: entry.brush.length >= Math.min(BRUSH_GOAL, work.regions.length),
    wake: entry.wake.length >= Math.min(2, work.voices.length),
    ask: entry.ask.length >= ASK_GOAL,
    become: entry.become.length >= VISITOR.length,
    card: Boolean(entry.card),
  };
}
export const doneCount = (work, entry) =>
  Object.values(stationsDone(work, entry)).filter(Boolean).length;
export const studioCards = (state) => WORKS.filter((w) => entryOf(state, w.id).card);

// ── Whose voice? (gallery game) ─────────────────────────────────────────────────────────────────────────────────────
const QUIZ_INTENTS = ["why", "how", "secret", "hard"];
/** Round n: one artist's line (with names hidden) and three artworks to choose from. Deterministic per seed. */
export function voiceRound(seed, n) {
  const at = (seed * 7 + n * 5) % WORKS.length;
  const work = WORKS[at];
  const intent = QUIZ_INTENTS[(seed + n) % QUIZ_INTENTS.length];
  const hide = (s) => {
    let out = s;
    for (const name of [work.artist, ...work.artist.split(" "), work.short])
      if (name.length > 3) out = out.replaceAll(name, "▢▢▢");
    return out;
  };
  const line = work.answers[intent];
  const picks = [work, WORKS[(at + 5 + n) % WORKS.length], WORKS[(at + 11 + n) % WORKS.length]];
  const turn = (seed + n) % 3;
  return {
    answer: work.id,
    line: { en: hide(line.en), es: hide(line.es) },
    choices: [...picks.slice(turn), ...picks.slice(0, turn)].map((w) => w.id),
  };
}
