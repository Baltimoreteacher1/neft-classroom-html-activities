// Class mode: a projector view that walks a class through generated problems one at a time.
// Pure logic only (no DOM). The deck comes from the same generators and answer checker as student practice,
// and every displayed answer is accepted by validateAnswer, so the board can never show a key the checker rejects.
import { choicesEs, isWordy, questionEs } from "../../../math/fluency-lab/question-es.js";
import { framesFor, promptFor } from "../../../math/fluency-lab/language-frames.js";
import { languageProfile } from "../../../math/fluency-lab/language-terms.js";
import { FLUENCY_ROOT, fluencyHref, fluencyLaunch, fluencyReturn } from "./fluency-launch.js";
import { practiceProblem, sourceSkill, validateAnswer } from "./fluency-problems.js";

export const PRESENT_ROOT = `${FLUENCY_ROOT}/present`;
export const PRESENT_COUNT = { min: 4, max: 12, fallback: 6 };

const FRAME_LEVEL = { more: 1, standard: 2, extension: 4 };
// A different base seed must give a different deck, so neighbouring seeds ("New numbers" adds 1) never share problems.
const SEED_STRIDE = 7919;
const ITEM_STRIDE = 104729;
// Candidates tried per slot, so a skill with a small problem space can still fill the set with distinct questions.
const SCAN_PER_SLOT = 10;

const countOf = (input) => {
  if (!/^\d{1,2}$/.test(String(input))) return PRESENT_COUNT.fallback;
  const value = Number(input);
  return value >= PRESENT_COUNT.min && value <= PRESENT_COUNT.max ? value : PRESENT_COUNT.fallback;
};

/** Allowlisted class-mode settings, validated through the student launch sanitizer. Unknown grade or skill returns null. */
export function presentLaunch(grade, sourceId, opts = {}) {
  const launch = fluencyLaunch(grade, sourceId, {
    studio: opts.studio,
    level: opts.level,
    lang: opts.lang,
    seed: opts.seed,
    support: opts.support,
  });
  if (!launch) return null;
  const { studio, support, level, lang, seed, title } = launch;
  return {
    grade: launch.grade,
    sourceId: launch.sourceId,
    studio,
    support,
    level,
    lang,
    seed,
    n: countOf(opts.n),
    title,
  };
}

export function presentHref(grade, sourceId, opts = {}) {
  const config = presentLaunch(grade, sourceId, opts);
  if (!config) return "";
  const query = new URLSearchParams({
    n: config.n,
    level: config.level,
    lang: config.lang,
    seed: config.seed,
    support: config.support,
  });
  if (config.studio) query.set("studio", config.studio);
  return `${PRESENT_ROOT}/${config.grade}/${config.sourceId}?${query}`;
}

/** The skill page the teacher came from (same destination pattern as the student activity's return link). */
export const presentReturn = (config) => fluencyReturn({ ...config, from: "" });

/** The same seed gives students the board's numbers, so students get a different but equally valid set. */
export const itemSeed = (seed, slot) =>
  (Math.imul(seed, SEED_STRIDE) + Math.imul(slot, ITEM_STRIDE)) >>> 0 || 1;
export const studentSeed = (seed) => (itemSeed(seed, 0) + Math.floor(ITEM_STRIDE / 2)) >>> 0 || 1;

export function studentHref(config) {
  const { grade, sourceId, studio, level, lang, support, seed } = config;
  return fluencyHref(grade, sourceId, {
    studio,
    level,
    lang,
    support,
    seed: studentSeed(seed),
    stage: "practice",
  });
}

const plain = (text) =>
  String(text ?? "")
    .replace(/<[^>]+>/g, "")
    .trim();

// The first answer the checker accepts, so the board's key and the student checker can never disagree.
function acceptedAnswer(item) {
  if (item.kind === "choice" && Array.isArray(item.choices)) {
    const index = item.choices.findIndex((choice) => validateAnswer(choice, item));
    return index < 0 ? null : { text: String(item.choices[index]), index };
  }
  const candidates = [item.displayAnswer, ...(item.answers || [])].filter(
    (value) => value != null && value !== "",
  );
  const text = candidates.find((candidate) => validateAnswer(candidate, item));
  return text == null ? null : { text: String(text), index: -1 };
}

// One partner-talk move per problem: notice first, compare for comparison items, then alternate explain and check.
function frameFor(item, slot, support, count) {
  const fn =
    slot === 0
      ? "notice"
      : item.kind === "choice"
        ? "compare"
        : slot === count - 1 || slot % 2 === 0
          ? "check"
          : "explain";
  const frame = framesFor(FRAME_LEVEL[support] || 2, fn)[0] || framesFor(2, "explain")[0];
  return { fn, prompt: promptFor(fn), en: frame.en, es: frame.es };
}

const wordsFor = (skill) =>
  languageProfile(skill)
    .terms.filter(Boolean)
    .map(({ en, es, defEn, defEs }) => ({ en, es, defEn, defEs }));

/**
 * The set of problems for one class session: deterministic for a config, no repeated question, and every answer
 * accepted by validateAnswer. May be shorter than `n` only when the skill has too few distinct questions.
 */
export function buildDeck(config) {
  const launch = config && presentLaunch(config.grade, config.sourceId, config);
  const skill = launch && sourceSkill(launch.grade, launch.sourceId);
  if (!skill) return [];
  const words = wordsFor(skill);
  const seen = new Set();
  const deck = [];
  for (let slot = 0; deck.length < launch.n && slot < launch.n * SCAN_PER_SLOT; slot += 1) {
    const item = practiceProblem(skill, itemSeed(launch.seed, slot), launch.level);
    const question = plain(item.question);
    const answer = acceptedAnswer(item);
    if (!question || !answer || seen.has(question)) continue;
    seen.add(question);
    const spanish = plain(questionEs(item));
    const spanishChoices = item.kind === "choice" && choicesEs(item);
    const unit = plain(item.unit);
    deck.push({
      question,
      questionEs: spanish,
      spanishMissing: !spanish && isWordy(question),
      kind: item.kind,
      choices: answer.index >= 0 ? item.choices.map(String) : null,
      choicesEs:
        answer.index >= 0 && Array.isArray(spanishChoices) ? spanishChoices.map(String) : null,
      answer: answer.text,
      answerIndex: answer.index,
      unit,
      explanation: plain(item.explanation),
      steps: (item.steps || []).map(plain).filter(Boolean),
      model: item.model || null,
      words,
      frame: frameFor(item, deck.length, launch.support, launch.n),
    });
  }
  return deck;
}
