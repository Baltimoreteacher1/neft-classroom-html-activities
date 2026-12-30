/**
 * Clearer wording for the Practice Studios.
 *
 * Studio questions come from the lesson configs (shared with the core lessons, so never edited for a studio) and from
 * data/practice-studio/<lesson>.json. An override file replaces what the student READS and nothing else:
 *
 *   data/practice-studio/clear/<lesson>.json
 *   { "lesson": "7-4", "text": { "<exact original English>": { "en": "clearer English", "es": "matching Spanish" } } }
 *
 * The generator applies it as the last step before typography, after item ids, trap tags, figures, the word bank and the
 * pedagogy layer have all been matched on the original wording. Answers, answer choices, table cells, cards, error steps,
 * tags, keywords and ids are never touched, and `applyClear` proves it by comparing everything outside the text fields.
 *
 *   clearFile(id)                    the lesson's override file, or null
 *   studioStrings(lesson)            every student-facing string an override may replace, with its Spanish and where it shows
 *   clearProblems(id, file, strings, terms)   why a file is refused (empty when it is fine)
 *   applyClear(lesson, file)         a copy of the lesson with the clearer wording
 *
 * `lesson` is { practice, challenge, part2?, story, storyEs, challengeStory, challengeStoryEs }.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { REPO_ROOT } from "../../tools/lib/curriculum-source.mjs";

export const CLEAR_DIR = "data/practice-studio/clear";

/** Item fields a student reads, with what each one is. The Spanish sits beside it under the same name + "Es". */
const ITEM_TEXT = {
  q: "question",
  p: "writing prompt",
  t: "task title",
  ctx: "situation",
  h: "hint",
  x: "explanation",
  f: "feedback",
  fix: "corrected step",
  miss: "feedback",
  work: "worked example",
  rubric: "self-check",
};
const SECTION_TEXT = { desc: "section line", p: "section introduction" };
const VERSIONS = /** @type {const} */ (["practice", "challenge", "part2"]);

export function clearFile(/** @type {string} */ id) {
  const path = join(REPO_ROOT, CLEAR_DIR, `${id}.json`);
  return existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : null;
}

/**
 * Visit each replaceable string as (english, spanish, where, write). `write(en, es)` changes it in place.
 * @param {any} lesson
 * @param {(en: string, es: string, where: string, write: (en: string, es: string) => void) => void} visit
 */
function eachText(lesson, visit) {
  const field = (/** @type {any} */ o, /** @type {string} */ key, /** @type {string} */ where) => {
    const v = o?.[key];
    const keyEs = `${key}Es`;
    if (typeof v === "string" && v.trim())
      visit(v, typeof o[keyEs] === "string" ? o[keyEs] : "", where, (en, es) => {
        o[key] = en;
        o[keyEs] = es;
      });
    else if (Array.isArray(v))
      v.forEach((line, i) => {
        if (typeof line !== "string" || !line.trim()) return;
        visit(line, o[keyEs]?.[i] || "", `${where} ${i + 1}`, (en, es) => {
          v[i] = en;
          if (!Array.isArray(o[keyEs])) o[keyEs] = v.map(() => "");
          o[keyEs][i] = es;
        });
      });
  };
  field(lesson, "story", "practice: story");
  field(lesson, "challengeStory", "challenge: story");
  for (const mode of VERSIONS)
    for (const s of lesson[mode] || []) {
      const at = `${mode}: ${s.name}`;
      for (const [k, what] of Object.entries(SECTION_TEXT)) field(s, k, `${at}, ${what}`);
      for (const it of [...s.items, ...(s.pool || [])]) {
        const here = `${at}, ${it.id || it.k} (${it.k})`;
        for (const [k, what] of Object.entries(ITEM_TEXT)) field(it, k, `${here}, ${what}`);
        for (const w of Array.isArray(it.fw) ? it.fw : []) field(w, "f", `${here}, feedback`);
      }
    }
}

/** @returns {{en: string, es: string, where: string[]}[]} one entry per distinct English string */
export function studioStrings(/** @type {any} */ lesson) {
  /** @type {Map<string, {en: string, es: string, where: string[]}>} */
  const all = new Map();
  eachText(lesson, (en, es, where) => {
    const row = all.get(en) || { en, es, where: [] };
    row.es ||= es;
    row.where.push(where);
    all.set(en, row);
  });
  return [...all.values()];
}

/* ---- what may not change ------------------------------------------------------------------------------------------ */
const WORDS_EN = "zero one two three four five six seven eight nine ten eleven twelve".split(" ");
const WORDS_ES = "cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce".split(" ");
/** A real HTML tag. "-4 < 2 and 0 > -5" is math, not a tag. */
const TAG = /<\/?[a-z][^<>]*>/gi;
const FRACTIONS = "½¼¾⅓⅔⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞";
const plain = (/** @type {string} */ s) => s.replace(TAG, " ").replace(/[−–]/g, "-");
const wordsOf = (/** @type {string} */ s) =>
  plain(s)
    .toLowerCase()
    .match(/\p{L}+/gu) || [];

/** Numbers with their signs, fractions and decimals, percents and dollars: "-5", "1/4", "$3.50", "25%". */
export function numbersIn(/** @type {string} */ s) {
  const re = new RegExp(
    `(?<![\\p{L}\\d.])-?\\$?-?\\d[\\d,]*(?:\\.\\d+)?(?:\\s?/\\s?\\d+)?\\s?%?|(?<=[\\p{L}(+*×·÷/=])\\d+(?:\\.\\d+)?|[${FRACTIONS}]`,
    "gu",
  );
  return new Set(
    (plain(s).match(re) || []).map((x) => x.replace(/\s|,(?!\d{3})/g, "").replace(/,/g, "")),
  );
}
/** Letters that stand for a quantity: "x", "3n", "|a|". The words "a", "A" and "I" are not variables. */
const variablesIn = (/** @type {string} */ s, /** @type {RegExp} */ skip) =>
  new Set(
    (
      plain(s)
        .replace(/['’]s\b/gu, "")
        .match(/(?<![\p{L}'’])\p{L}(?![\p{L}'’])/gu) || []
    ).filter((v) => !skip.test(v)),
  );
const signsIn = (/** @type {string} */ s) => new Set(plain(s).match(/[<>≤≥=≠|×÷+]/g) || []);
const UNITS = [
  ["foot", "feet", "ft"],
  ["inch", "inches", "in\\."],
  ["yard", "yards", "yd"],
  ["mile", "miles", "mi"],
  ["meter", "meters", "m"],
  ["centimeter", "centimeters", "cm"],
  ["kilometer", "kilometers", "km"],
  ["ounce", "ounces", "oz"],
  ["pound", "pounds", "lb"],
  ["gram", "grams", "g"],
  ["kilogram", "kilograms", "kg"],
  ["cup", "cups"],
  ["gallon", "gallons", "gal"],
  ["liter", "liters", "L"],
  ["second", "seconds", "s"],
  ["minute", "minutes", "min"],
  ["hour", "hours", "hr"],
  ["dollar", "dollars"],
  ["cent", "cents"],
  ["percent"],
  ["degree", "degrees", "°F", "°C", "°"],
  ["square"],
  ["cubic"],
];
/** Units count when they follow a number ("6 feet"); "second" is also a place in a line, so the number matters. */
const unitsIn = (/** @type {string} */ s) =>
  new Set(
    UNITS.filter((u) =>
      new RegExp(`\\d[\\d,./]*[\\s-]?(?:square |cubic )?(?:${u.join("|")})(?![\\p{L}])`, "u").test(
        plain(s),
      ),
    ).map((u) => u[0]),
  );
const blanksIn = (/** @type {string} */ s) => (s.match(/_{2,}/g) || []).length;
const diff = (/** @type {Set<string>} */ a, /** @type {Set<string>} */ b) =>
  [...a].filter((x) => !b.has(x)).concat([...b].filter((x) => !a.has(x)).map((x) => `${x} (new)`));
const escaped = (/** @type {string} */ s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const uses = (/** @type {string} */ s, /** @type {string} */ term, /** @type {string} */ end) =>
  new RegExp(`(?<![\\p{L}\\p{N}])${escaped(term)}${end}(?![\\p{L}\\p{N}])`, "iu").test(plain(s));
/** The word itself or its plural. "Mean" is the average only after "the", "a" or a number word, never in "5 ÷ 1/4 means". */
const hasTerm = (/** @type {string} */ s, /** @type {string} */ term) =>
  term.toLowerCase() === "mean"
    ? /\b(?:the|a|their|its|same|find|sample) mean\b/i.test(plain(s))
    : uses(s, term, "(?:es|s)?");
/** The same math idea in another form also counts: comparison/compare, equality/equal, difference/different. */
const keepsTerm = (/** @type {string} */ s, /** @type {string} */ term) =>
  hasTerm(s, term) ||
  (term.length > 6 &&
    !term.includes(" ") &&
    uses(s, term.slice(0, Math.max(5, term.length - 4)), "\\p{L}*"));

/** Number changes between two versions of a line; a number word ("three") and its digit count as the same number. */
function numberDrift(
  /** @type {string} */ from,
  /** @type {string} */ to,
  /** @type {string[]} */ names,
) {
  const a = numbersIn(from);
  const b = numbersIn(to);
  const said = (/** @type {string} */ s, /** @type {string[]} */ list) =>
    new Set(wordsOf(s).flatMap((w) => (list.indexOf(w) > 0 ? [String(list.indexOf(w))] : [])));
  const saidFrom = said(from, WORDS_EN);
  const saidTo = said(to, names);
  const gone = [...a].filter((x) => !b.has(x) && !saidTo.has(x));
  const added = [...b].filter((x) => !a.has(x) && !saidFrom.has(x)).map((x) => `${x} (new)`);
  // "one" and "two" are ordinary words ("the two numbers"); from three up a dropped number word is a dropped number
  const lost = [...saidFrom].filter((x) => Number(x) > 2 && !saidTo.has(x) && !b.has(x));
  return [...gone, ...added, ...lost];
}

/**
 * @param {string} id
 * @param {any} file
 * @param {{en: string}[]} strings from studioStrings()
 * @param {string[]} terms the lesson's math vocabulary
 */
export function clearProblems(id, file, strings, terms) {
  /** @type {string[]} */
  const out = [];
  if (file?.lesson !== id) out.push(`"lesson" must be "${id}"`);
  if (!file?.text || typeof file.text !== "object") return [...out, `"text" must be an object`];
  const known = new Set(strings.map((s) => s.en));
  for (const [from, to] of Object.entries(file.text)) {
    const say = (/** @type {string} */ why) => out.push(`"${from.slice(0, 70)}": ${why}`);
    if (!known.has(from)) {
      say("this lesson has no student text with exactly these words");
      continue;
    }
    const { en, es } = /** @type {any} */ (to) || {};
    if (typeof en !== "string" || !en.trim()) say("en is missing");
    if (typeof es !== "string" || !es.trim()) say("es is missing");
    if (!en?.trim() || !es?.trim()) continue;
    const num = numberDrift(from, en, WORDS_EN);
    if (num.length) say(`numbers differ in en: ${num.join(", ")}`);
    const numEs = numberDrift(en, es, WORDS_ES);
    if (numEs.length) say(`numbers differ in es: ${numEs.join(", ")}`);
    const vars = diff(variablesIn(from, /[aAI]/), variablesIn(en, /[aAI]/));
    if (vars.length) say(`variables differ in en: ${vars.join(", ")}`);
    const varsEs = diff(variablesIn(en, /[aAIyoeu]/i), variablesIn(es, /[aAIyoeu]/i));
    if (varsEs.length) say(`variables differ in es: ${varsEs.join(", ")}`);
    const signs = diff(signsIn(from), signsIn(en)).concat(diff(signsIn(en), signsIn(es)));
    if (signs.length) say(`math signs differ: ${[...new Set(signs)].join(" ")}`);
    const units = diff(unitsIn(from), unitsIn(en));
    if (units.length) say(`units differ: ${units.join(", ")}`);
    if (blanksIn(from) !== blanksIn(en) || blanksIn(en) !== blanksIn(es))
      say("blanks (___) differ");
    const lost = terms.filter((t) => hasTerm(from, t) && !keepsTerm(en, t));
    if (lost.length) say(`math vocabulary dropped: ${lost.join(", ")}`);
    if (/[—–]/.test(`${en}${es}`.replace(/\d\s?–\s?\d/g, "")))
      say("use a period or comma, not a dash");
    if (diff(tagsIn(from), tagsIn(en)).length) say("HTML tags differ");
  }
  return out;
}
const tagsIn = (/** @type {string} */ s) => new Set(s.match(TAG) || []);

/** A copy of the lesson with every override applied, checked to differ in replaceable text only. */
export function applyClear(/** @type {any} */ lesson, /** @type {any} */ file) {
  if (!file) return lesson;
  const next = structuredClone(lesson);
  eachText(next, (en, _es, _where, write) => {
    const to = Object.hasOwn(file.text, en) ? file.text[en] : null;
    if (to) write(to.en, to.es);
  });
  if (skeleton(next) !== skeleton(lesson))
    throw new Error(`${CLEAR_DIR}/${file.lesson}.json changed more than wording`);
  return next;
}
/** Everything but the replaceable text (and its Spanish), as a string to compare. */
function skeleton(/** @type {any} */ lesson) {
  const bare = structuredClone(lesson);
  eachText(bare, (_en, _es, _where, write) => write("", ""));
  const text = new Set(
    [...Object.keys(ITEM_TEXT), ...Object.keys(SECTION_TEXT)].map((k) => `${k}Es`),
  );
  return JSON.stringify(bare, (k, v) => (text.has(k) || /tory(Es)?$/.test(k) ? undefined : v));
}
