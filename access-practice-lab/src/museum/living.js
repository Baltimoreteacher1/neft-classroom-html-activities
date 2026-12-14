// Pure rules for the living Language Museum exhibits (Phase II). No DOM, no storage: the view stores what these
// return. Tested in tools/museum-living.test.mjs.
//
//   Harbor radio relay  : the student radios directions; the boat moves only as far as the message says (Inform).
//   Sentence workshop   : a draft "reads" as clear as its pieces are in place; each revision shows the change (Revise).
//   Clue gallery        : the student pins the sentence that is their evidence before the next clue opens (Explain).
//   Word machine        : parts fed in the wrong order make a word the machine does not know (word formation).

export const tierOf = (band) =>
  ["K", "k", "K-1", "k-1", "1"].includes(String(band))
    ? "early"
    : ["2-3", "3-5", "4-5"].includes(String(band))
      ? "middle"
      : "upper";

// ---- Harbor radio relay -------------------------------------------------------------------------------------------
export const RELAY_GRID = Object.freeze({ cols: 5, rows: 4 });
export const RELAY_START = Object.freeze([0, 3]);
const STEP = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] };
export const RELAY_DIRECTIONS = Object.freeze(Object.keys(STEP));

/** Buoy for each discovery: early buoys are close to the dock, later ones need longer messages. */
const TARGETS = {
  early: [
    [2, 3],
    [0, 1],
    [2, 2],
    [3, 1],
  ],
  middle: [
    [3, 2],
    [1, 0],
    [4, 1],
    [2, 0],
  ],
  upper: [
    [4, 0],
    [2, 0],
    [4, 2],
    [3, 0],
  ],
};
/** Rocks the boat cannot sail through, so upper-band messages need a turn, not one straight line. */
const ROCKS = {
  early: [],
  middle: [[1, 2]],
  upper: [
    [1, 2],
    [3, 1],
  ],
};

export const relayTarget = (tier, index) => (TARGETS[tier] || TARGETS.upper)[Math.abs(index) % 4];
export const relayRocks = (tier) => ROCKS[tier] || [];

/** The words a student can radio, by tier. Spoken English is the interface; the arrow is only a picture. */
export const RELAY_PHRASES = Object.freeze({
  early: {
    north: ["Go up.", "Sube."],
    south: ["Go down.", "Baja."],
    east: ["Go right.", "Ve a la derecha."],
    west: ["Go left.", "Ve a la izquierda."],
  },
  middle: {
    north: ["Sail north.", "Navega al norte."],
    south: ["Sail south.", "Navega al sur."],
    east: ["Sail east.", "Navega al este."],
    west: ["Sail west.", "Navega al oeste."],
  },
  upper: {
    north: ["Head one square north.", "Avanza una casilla al norte."],
    south: ["Head one square south.", "Avanza una casilla al sur."],
    east: ["Head one square east.", "Avanza una casilla al este."],
    west: ["Head one square west.", "Avanza una casilla al oeste."],
  },
});
export const MAX_RELAY = 10;

const same = (a, b) => a[0] === b[0] && a[1] === b[1];

/**
 * Follow a radio message. The boat stops at the edge of the harbor or before a rock and waits for a new message,
 * the way a pilot would. Returns every position visited, where it ended and whether it was blocked.
 */
export function runRoute(commands, { start = RELAY_START, grid = RELAY_GRID, rocks = [] } = {}) {
  const path = [[...start]];
  let at = [...start];
  let blocked = null;
  for (const cmd of commands.slice(0, MAX_RELAY)) {
    const d = STEP[cmd];
    if (!d) continue;
    const next = [at[0] + d[0], at[1] + d[1]];
    const off = next[0] < 0 || next[1] < 0 || next[0] >= grid.cols || next[1] >= grid.rows;
    if (off || rocks.some((r) => same(r, next))) {
      blocked = off ? "edge" : "rock";
      break;
    }
    at = next;
    path.push([...at]);
  }
  return { path, end: at, blocked };
}

/** What the radio operator still needs to hear: the directions from where the boat stopped to the buoy. */
export function relayGap(end, target) {
  const need = [];
  if (target[1] < end[1]) need.push(["north", end[1] - target[1]]);
  if (target[1] > end[1]) need.push(["south", target[1] - end[1]]);
  if (target[0] > end[0]) need.push(["east", target[0] - end[0]]);
  if (target[0] < end[0]) need.push(["west", end[0] - target[0]]);
  return need;
}

export const relayArrived = (end, target) => same(end, target);

// ---- Sentence workshop ------------------------------------------------------------------------------------------
/** How many pieces sit where a reader expects them. order and expected are arrays of chunk indexes. */
export function clarity(order, expected) {
  let inPlace = 0;
  expected.forEach((n, i) => {
    if (order[i] === n) inPlace += 1;
  });
  return { inPlace, total: expected.length, complete: order.length === expected.length };
}

// ---- Clue gallery -------------------------------------------------------------------------------------------------
/** The field-notes sentences a student can pin as evidence. Every sentence of a clue text is a real detail. */
/** Whether pinning sentence n is evidence for the clue's answer (content tags in CLUE_EVIDENCE). */
export const supportsAnswer = (evidence, n) => Array.isArray(evidence) && evidence.includes(n);

export const evidenceSentences = (text) =>
  String(text || "")
    .match(/[^.!?]+[.!?]+['"’”]*/g)
    ?.map((s) => s.trim())
    .filter(Boolean) || [];

// ---- Word machine ---------------------------------------------------------------------------------------------------
/** The parts in their correct order, without empty slots. */
export const wordParts = (task) => [task.prefix, task.root, task.suffix].filter(Boolean);

/** Parts in a fixed shuffled order (no randomness, so a reload shows the same machine). */
export function hopperOrder(task) {
  const parts = wordParts(task);
  if (parts.length < 2) return parts.map((_, i) => i);
  const order = parts.map((_, i) => i).reverse();
  return parts.length > 2 ? [order[1], order[0], ...order.slice(2)] : order;
}

/** What comes out of the machine for the parts fed in. A wrong order makes a string the machine does not know. */
export function machineOutput(task, fed) {
  const parts = wordParts(task);
  const ok = fed.length === parts.length && fed.every((n, i) => n === i);
  return { ok, word: ok ? task.word : fed.map((n) => parts[n]).join("") };
}

/**
 * Values for rive/word-parts (the machine's slots). The machine decides: a slot is filled because a part was fed, and
 * `wordReal` is true only when the machine itself built the word, so the picture can never give the answer away.
 */
export function machineValues(task, fed) {
  const parts = wordParts(task);
  const out = fed.length === parts.length ? machineOutput(task, fed) : null;
  return {
    slotsTotal: parts.length,
    slot1Filled: fed.length > 0 ? 1 : 0,
    slot2Filled: fed.length > 1 ? 1 : 0,
    slot3Filled: fed.length > 2 ? 1 : 0,
    wordReal: Boolean(out?.ok),
  };
}

// ---- Using the word -------------------------------------------------------------------------------------------------
/** A sentence in the word workshop needs this many words to carry an idea, not just a label. */
export const SENTENCE_MIN_WORDS = 5;

/** Whether `word` appears as a whole word (redo is not found inside redoable). Case does not matter. */
function wholeWord(text, word) {
  const w = String(word || "").trim();
  if (!w) return false;
  const escaped = w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^\\p{L}\\p{N}-])${escaped}([^\\p{L}\\p{N}-]|$)`, "iu").test(String(text || ""));
}

/**
 * The word workshop's language step: a draft must use the word the machine built and say an idea (five words).
 * The check is on the language, not on grammar or spelling. Feedback names what is missing; it never grades.
 */
export function usesWord(sentence, word) {
  const text = String(sentence || "").trim();
  const words = text ? text.split(/\s+/).filter(Boolean).length : 0;
  const has = wholeWord(text, word);
  return { ok: has && words >= SENTENCE_MIN_WORDS, has, words, needed: SENTENCE_MIN_WORDS };
}

/** The bilingual sentence frame for a word, built from the meaning the task already states. */
export const useFrame = (task) => [
  `The word ${task.word} means ${task.meaning}. For example, …`,
  `La palabra ${task.word} significa ${task.esMeaning}. Por ejemplo, …`,
];

// ---- Written production (clue gallery, sentence workshop, harbor radio) -----------------------------------------------------------
/** Words in a written step for the three reading and listening rooms. */
export const WRITE_MIN_WORDS = 5;
export const ORDER_MIN_WORDS = 6;

/** Content words that carry no evidence on their own, so citing one does not count as citing the answer. */
const LIGHT = new Set([
  "the",
  "that",
  "this",
  "with",
  "from",
  "because",
  "there",
  "what",
  "when",
  "were",
  "will",
  "they",
  "them",
  "then",
  "than",
  "have",
  "does",
  "your",
  "into",
  "over",
  "some",
  "just",
  "very",
  "most",
  "likely",
  "probably",
]);
const DIRECTION_WORDS = new Set([
  "north",
  "south",
  "east",
  "west",
  "up",
  "down",
  "left",
  "right",
  "norte",
  "sur",
  "este",
  "oeste",
  "arriba",
  "abajo",
  "derecha",
  "izquierda",
]);

const wordsOf = (text) => String(text || "").toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];

/**
 * Clue gallery: an explanation counts when it has an idea and cites a content word from the answer the student chose.
 * It judges the link to the evidence, not grammar or spelling. Feedback names what is missing.
 */
export function explainsChoice(text, answer) {
  const said = wordsOf(text);
  const cite = wordsOf(answer).filter((w) => w.length >= 4 && !LIGHT.has(w));
  const cited = cite.some((w) => said.includes(w));
  return { ok: said.length >= WRITE_MIN_WORDS && cited, cited, words: said.length, needed: WRITE_MIN_WORDS };
}

/** Sentence workshop: a short reason for the order the student built. The frame carries the expectation. */
export function explainsOrder(text) {
  const said = wordsOf(text);
  return { ok: said.length >= ORDER_MIN_WORDS, words: said.length, needed: ORDER_MIN_WORDS };
}

/** Harbor radio: the message the student sent, written out, naming at least one direction. */
export function radioSentence(text) {
  const said = wordsOf(text);
  const named = said.filter((w) => DIRECTION_WORDS.has(w)).length;
  return { ok: said.length >= WRITE_MIN_WORDS && named >= 1, named, words: said.length, needed: WRITE_MIN_WORDS };
}

// ---- Clue hunt (word-level close reading) ---------------------------------------------------------------------------
/**
 * The field notes split into words and punctuation, each with its index. The view draws a button per word, so a
 * student taps words (or reaches them with Tab) instead of selecting text. Punctuation stays plain text.
 */
export function textTokens(text) {
  const parts = String(text || "").match(/[\p{L}\p{N}'’-]+|[^\p{L}\p{N}]+/gu) || [];
  return parts.map((text, i) => ({ i, text, word: /\p{L}/u.test(text) }));
}

/**
 * The words that actually point to the answer: content words of the tagged evidence sentence(s). Tapping one of these
 * is a real clue; every other word is a detail. Derived from the text and the task's own tags, so it cannot drift.
 */
export function strongClues(text, evidence = []) {
  const sentences = evidenceSentences(text);
  const set = new Set();
  for (const n of evidence)
    for (const w of wordsOf(sentences[n] || "")) if (w.length >= 4 && !LIGHT.has(w)) set.add(w);
  return set;
}

/** Whether one tapped token is a clue: any word inside it is in the strong set (child's finds child). */
export function isClueWord(token, strong) {
  if (!token?.word || !strong) return false;
  return (String(token.text).toLowerCase().match(/[\p{L}\p{N}]+/gu) || []).some((w) => strong.has(w));
}
