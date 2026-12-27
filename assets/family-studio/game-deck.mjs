/**
 * Tonight's Game, the deal: which rounds a lesson plays and which of its authored items go in each.
 *
 * Pure functions, no DOM, so tools/family-game.test.mjs can deal every lesson. Nothing here writes
 * mathematics: every question, answer, wrong answer and explanation is the lesson's own, already
 * checked content (data/family-homework-notes/<id>.json).
 *
 *   dealGame(notes, words, id, plays, pageItems)  ->  { rounds: [{ kind, ... }, { kind, ... }], final, hook }
 *
 * `pageItems` are the page's own problems (game-page.mjs), for a lesson whose notes file has no questions.
 *
 * Five rounds rotate in pairs. Each pair shares nothing with the one before or after it, so two
 * lessons in a row never play the same rounds. A second session plays the one round neither
 * neighbour has, plus Broken Step; a third session or an extra practice page plays another pair.
 */
import { has } from "./kit.mjs";
import { faceOffPool } from "./play.mjs";

export const KINDS = ["truth", "face", "pop", "mind", "word", "step"];
const PAIRS = [
  ["face", "pop"],
  ["mind", "truth"],
  ["word", "pop"],
  ["face", "mind"],
  ["truth", "word"],
];
const REVIEW_AT = 13;
/* The fewest questions each round can run on. */
const NEEDS = { truth: 3, face: 2, pop: 2, mind: 2, word: 0, step: 0 };

/** The two rounds for a page. `plays` counts finished games on this lesson, so a replay is a new game. */
export function roundKinds(id, { plays = 0, hasStep = false, questions = Infinity } = {}) {
  // A lesson short on questions swaps a pair it cannot fill for one that its neighbours are not playing.
  const pairs = PAIRS.filter(([a, b]) => NEEDS[a] + NEEDS[b] <= questions);
  const at = (k) => {
    const turn = (i) => PAIRS[i % PAIRS.length];
    if (pairs.length < 3) return pairs[k % pairs.length];
    return pairs.includes(turn(k)) ? turn(k) : pairs.find((p) => p !== turn(k + 1) && p !== turn(k + PAIRS.length - 1));
  };
  const [, lesson, rest = ""] = String(id).match(/^\d+-(\d+|review)(.*)$/) || [];
  const n = (lesson === "review" ? REVIEW_AT : Number(lesson || 0)) + plays;
  if (!rest) return at(n);
  const near = new Set([...at(n), ...at(n + 1)]);
  const free = KINDS.find((k) => k !== "step" && !near.has(k));
  return hasStep && plays % 2 === 0 && /part[24]$/.test(rest) ? [free, "step"] : at(n + 3);
}

/** A small repeatable random source, so a reload deals the same game. */
export function dice(seed) {
  let h = 2166136261;
  for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}
export function shuffle(list, roll) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(roll() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export const wordKey = (term) => String(term || "").toLowerCase().trim().replace(/s$/, "");

/* A word as it may appear in a clue: with or without its accent, one or many (razón, razones; quantity, quantities). */
const VOWELS = { a: "[aá]", e: "[eé]", i: "[ií]", o: "[oó]", u: "[uúü]" };
const ENDINGS = [
  [/(?:y|ies)$/, "(?:y|ies)"],
  [/(?:z|ces)$/, "(?:z|ces)"],
  [/nes$/, "n(?:es)?"],
  [/s$/, "s?"],
  [/$/, "(?:s|es)?"],
];
function forms(word) {
  const base = word.toLowerCase().normalize("NFD").replace(/([aeiou])[\u0300-\u036f]+/g, "$1").normalize("NFC");
  const [end, ending] = ENDINGS.find(([e]) => e.test(base));
  const stem = base.replace(end, "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return stem.replace(/[aeiou]/g, (v) => VOWELS[v]) + ending;
}
const hideOne = (text, word) => text.replace(new RegExp(`(?<![\\p{L}])${forms(word)}(?![\\p{L}])`, "giu"), "_____");
/** Hide a word inside its own clue, whole or in pieces, so a clue never gives the word away. */
export function hideWord(text, term) {
  const whole = String(term || "").trim();
  const pieces = whole.split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 3);
  return [whole, ...pieces].filter(Boolean).reduce(hideOne, String(text || ""));
}

/** Lesson words with both languages and a clue. `words` is the page's own vocabulary list. */
function wordCards(notes, words) {
  const known = new Map((words || []).map((w) => [wordKey(w.term), w]));
  const cards = [];
  for (const v of notes.v3?.vocab || []) {
    const w = known.get(wordKey(v.term));
    if (!w?.termEs || !v.example?.en || !v.example?.es) continue;
    const clue = w.def && w.defEs ? { en: w.def, es: w.defEs } : v.example;
    cards.push({
      term: { en: v.term, es: w.termEs },
      clue: { en: hideWord(clue.en, v.term), es: hideWord(clue.es, w.termEs) },
      example: v.example,
      frame: v.frame,
      img: w.img || "",
    });
  }
  return cards;
}

/** One question with somebody's answer on it. `pick` is the answer shown. */
const claimFrom = (item, pick) => ({ ...item, pick, isTrue: pick === item.correct });

function trickOf(item, roll) {
  const wrong = item.choices.map((_, i) => i).filter((i) => i !== item.correct);
  return wrong[Math.floor(roll() * wrong.length)];
}

const plainScene = (p, lead) => {
  const text = String(p || "").replace(lead, "");
  return text.charAt(0).toUpperCase() + text.slice(1);
};

export function dealGame(notes, words, id, plays = 0, pageItems = []) {
  const roll = dice(`${id}:${plays}`);
  const v3 = notes.v3 || {};
  const own = faceOffPool(notes).filter((x) => !x.review);
  const all = own.length ? own : pageItems;
  const last = v3.transfer ? all.at(-1) : all.find((x) => x.last) || null;
  const items = shuffle(all.filter((x) => x !== last), roll);
  const cards = shuffle(wordCards(notes, words), roll);
  // A round that answers each wrong pick needs the lesson's reason for every wrong choice.
  const explained = (x) => x.choices.every((_, i) => i === x.correct || has(x.feedback[i]));
  const take = (n, only = () => true) => {
    const picked = items.filter(only).slice(0, n);
    for (const x of picked) items.splice(items.indexOf(x), 1);
    return picked;
  };

  const hasStep = Boolean(v3.glitch?.steps?.some((s) => s.isGlitch) && v3.glitch.fix);
  const kinds = roundKinds(id, { plays, hasStep, questions: items.length - (last ? 0 : 1) });

  const make = {
    truth: () => {
      const four = take(last ? 4 : 3);
      const trues = Math.min(1 + Math.floor(roll() * 3), four.length - 1); // at least one card is a trick
      const claims = four.map((item, i) => claimFrom(item, i < trues ? item.correct : trickOf(item, roll)));
      return { claims: shuffle(claims, roll) };
    },
    face: () => ({ items: take(2, explained), bluffs: [roll() < 0.6, roll() < 0.6] }),
    pop: () => ({ items: take(2, explained) }),
    mind: () => ({ claims: take(2, explained).map((item) => claimFrom(item, trickOf(item, roll))) }),
    word: () => ({ cards, targets: cards.slice(0, 2) }),
    step: () => ({
      ...v3.glitch,
      scenario: {
        en: plainScene(v3.glitch.scenario.en, /^A different situation:\s*/i),
        es: plainScene(v3.glitch.scenario.es, /^Otra situación:\s*/i),
      },
    }),
  };
  const rounds = kinds.map((kind) => ({ kind, ...make[kind]() }));
  return { rounds, final: last || take(1)[0], hook: v3.hook, challenge: v3.kitchenTable || null };
}
