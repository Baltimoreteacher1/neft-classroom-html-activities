// Text analysis for the level engine. Pure, deterministic, no DOM, no network.
//
// It measures the LANGUAGE DEMAND of a text (sentence length, clause structure, word tiers, discourse markers,
// passives, idioms, layered negation). It reuses the lab's existing primitives instead of adding another
// readability implementation: tokenize/sentences/syllables/fleschKincaid from lang/text.js, word lists from
// lang/lexicon.js and Word Lab, and the idiom/passive/negation detectors in demand/analyze.js.
// Every threshold lives in content/level-rules.json (inspectable, versioned), never in this file.
import { WORDS } from "../content/wordlab-words.js";
import { analyzeDemand } from "../demand/analyze.js";
import { fleschKincaid, sentences, stem, syllables, tokenize } from "../lang/text.js";
import { ACADEMIC, DOMAIN_HINTS } from "../lang/lexicon.js";
import { RULES } from "./rules.generated.js";

export const MAX_TEXT_CHARS = 6000;
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const wordSet = (filter) => {
  const out = new Set();
  for (const w of WORDS) if (filter(w)) out.add(stem(w.w.toLowerCase()));
  return out;
};
const MATH_TERM_LIST = [
  ...new Set([
    ...RULES.math.terms,
    ...WORDS.filter((w) => w.s === "math" && !w.w.includes(" ")).map((w) =>
      w.w.toLowerCase(),
    ),
  ]),
].sort((a, b) => b.length - a.length || a.localeCompare(b));
const TIER3 = wordSet((w) => w.t === 3);
for (const h of DOMAIN_HINTS) TIER3.add(stem(h));
const TIER2 = wordSet((w) => w.t === 2);
for (const a of ACADEMIC) TIER2.add(stem(a));
for (const s of TIER3) TIER2.delete(s); // a word is in one tier

// "means" is the everyday verb far more often than the plural noun, so "mean" takes no plural ending.
const NO_PLURAL = new Set(["mean", "data", "range"]);
const termAlt = (list) => list.map(esc).join("|");
const MATH_RE = new RegExp(
  `(?<![\\p{L}\\p{N}])(?:(?:${termAlt(MATH_TERM_LIST.filter((t) => !NO_PLURAL.has(t)))})(?:s|es)?|${termAlt([...NO_PLURAL])})(?![\\p{L}\\p{N}])`,
  "giu",
);
const NUM = String.raw`\$?\d(?:[\d,]*\d)?(?:\.\d+)?(?:\/\d+)?%?`;
const ATOM = String.raw`(?:${NUM}[a-z]?|\b[a-z]\b|\([^()\n]*\))`;
const OP = String.raw`[+\-−–×÷*\/=<>≤≥^]`;
const EXPR_RE = new RegExp(`${ATOM}(?:\\s*${OP}\\s*${ATOM})+`, "gi");
const UNIT_RE = new RegExp(
  `(?<=\\d\\s?)(?:${RULES.math.units.map(esc).join("|")})(?![\\p{L}\\p{N}])`,
  "giu",
);
const NUM_RE = new RegExp(`(?<![\\p{L}\\p{N}])${NUM}`, "gu");
const OP_RE = /[+−×÷=<>≤≥^]/g;

/**
 * Spans a rewrite must never touch and an analysis counts apart: numerals, expressions, operators, units and
 * (when `terms`) Grade 6 math terms. Returns merged, sorted [{start,end,kind,text}].
 */
export function protectedSpans(text, { terms = true } = {}) {
  const s = String(text ?? "");
  const found = [];
  const add = (re, kind) => {
    for (const m of s.matchAll(re)) found.push({ start: m.index, end: m.index + m[0].length, kind });
  };
  add(EXPR_RE, "expression");
  add(NUM_RE, "number");
  add(UNIT_RE, "unit");
  add(OP_RE, "operator");
  if (terms) add(MATH_RE, "term");
  found.sort((a, b) => a.start - b.start || b.end - a.end);
  const out = [];
  for (const f of found) {
    const last = out[out.length - 1];
    if (last && f.start < last.end) {
      if (f.end > last.end) last.end = f.end;
    } else out.push({ ...f });
  }
  return out.map((p) => ({ ...p, text: s.slice(p.start, p.end) }));
}

/** The text with each protected span replaced by a neutral one-syllable word, so vocabulary rates ignore it. */
function maskProtected(text, spans) {
  let out = "";
  let at = 0;
  for (const p of spans) {
    out += text.slice(at, p.start) + " x ";
    at = p.end;
  }
  return out + text.slice(at);
}

const CLAUSE = RULES.clauseWords.map((w) => w.toLowerCase());
const QUESTION_START = new Set(RULES.questionWords);
const markerRe = (w) => new RegExp(`(?<![\\p{L}\\p{N}'’])${esc(w).replace(/ /g, "\\s+")}(?![\\p{L}\\p{N}'’])`, "giu");
const MARKERS = RULES.markers.flatMap((m) =>
  m.words.map((w) => ({ id: m.id, level: m.level, word: w, re: markerRe(w) })),
);
const CLAUSE_RES = CLAUSE.map((w) => ({ word: w, re: markerRe(w) }));

function clauseWordsIn(sentence) {
  const isQuestion = /\?\s*$/.test(sentence);
  const first = tokenize(sentence)[0]?.lower;
  let n = 0;
  for (const { word, re } of CLAUSE_RES) {
    const hits = [...sentence.matchAll(re)].length;
    if (!hits) continue;
    // A question opener ("When is it?") is not a clause.
    n += isQuestion && QUESTION_START.has(word) && first === word.split(" ")[0] ? Math.max(0, hits - 1) : hits;
  }
  return n;
}

/**
 * analyzeText(text, { lang: 'en', math: false }) -> metrics. English only today (`lang` is accepted so callers
 * do not change when another language is added). With `math: true`, numerals, operators, units and Grade 6
 * math terms are counted in `mathTerms` and left out of the word-tier and long-word counts.
 */
export function analyzeText(text, { lang = "en", math = false } = {}) {
  if (lang !== "en") throw new RangeError(`analyzeText supports lang "en" only, got "${lang}"`);
  const full = String(text ?? "");
  const clean = full.slice(0, MAX_TEXT_CHARS);
  const sents = sentences(clean);
  const toks = tokenize(clean);
  const spans = protectedSpans(clean, { terms: math });
  const masked = maskProtected(clean, spans);
  const inSpan = (t) => spans.some((p) => t.start >= p.start && t.end <= p.end);
  const counted = toks.filter((t) => !(/^\d/.test(t.text) || inSpan(t)));
  const protectedTokenCount = toks.length - counted.length;

  const hard = { tier2: [], tier3: [] };
  for (const t of counted) {
    const st = stem(t.lower);
    if (TIER3.has(st) || TIER3.has(t.lower)) hard.tier3.push(t.lower);
    else if (TIER2.has(st) || TIER2.has(t.lower)) hard.tier2.push(t.lower);
  }
  const longTokens = counted.filter((t) => syllables(t.text) >= 3).map((t) => t.lower);
  const mathTerms = math ? spans.filter((p) => p.kind === "term").map((p) => p.text.toLowerCase()) : [];

  const sentenceStats = sents.map((s) => {
    const words = tokenize(s.text).length;
    return { text: s.text, words, clauses: clauseWordsIn(s.text) };
  });
  const words = toks.length;
  const rate = (n) => (words ? n / words : 0);
  const demand = clean.trim() ? analyzeDemand(clean, { band: "6-8" }) : { findings: [] };
  const findings = (kind) => (demand.findings || []).filter((f) => f.kind === kind);
  const markers = [];
  for (const m of MARKERS)
    for (const hit of clean.matchAll(m.re))
      markers.push({ id: m.id, level: m.level, word: hit[0].toLowerCase(), start: hit.index });
  markers.sort((a, b) => a.start - b.start);
  // "so" and "or" are common function words; keep one record per (word,start) only.
  const uniqueMarkers = markers.filter((m, i) => !i || m.start !== markers[i - 1].start || m.word !== markers[i - 1].word);

  const totalClauses = sentenceStats.reduce((n, s) => n + s.clauses, 0);
  return {
    lang,
    math,
    truncated: full.length > MAX_TEXT_CHARS,
    sentences: sentenceStats.length,
    words,
    avgSentenceWords: sentenceStats.length ? Math.round((words / sentenceStats.length) * 10) / 10 : 0,
    maxSentenceWords: sentenceStats.reduce((m, s) => Math.max(m, s.words), 0),
    longestSentence: sentenceStats.reduce((a, s) => (s.words > (a?.words ?? -1) ? s : a), null)?.text ?? "",
    maxClausesPerSentence: sentenceStats.reduce((m, s) => Math.max(m, s.clauses), 0),
    clauseRate: sentenceStats.length ? Math.round((totalClauses / sentenceStats.length) * 100) / 100 : 0,
    tier2Count: hard.tier2.length,
    tier3Count: hard.tier3.length,
    longWordCount: longTokens.length,
    tier2Rate: rate(hard.tier2.length),
    tier3Rate: rate(hard.tier3.length),
    longWordRate: rate(longTokens.length),
    tier2Words: [...new Set(hard.tier2)],
    tier3Words: [...new Set(hard.tier3)],
    longWords: [...new Set(longTokens)],
    mathTermCount: mathTerms.length,
    mathTermRate: rate(mathTerms.length),
    mathTerms: [...new Set(mathTerms)],
    protectedCount: protectedTokenCount,
    numerals: [...clean.matchAll(NUM_RE)].map((m) => m[0]),
    markers: uniqueMarkers,
    passives: findings("passive").map((f) => f.quote),
    idioms: findings("idiom").map((f) => f.quote),
    negations: findings("negation").map((f) => f.quote),
    flesch: words ? Math.max(0, Math.round(fleschKincaid(masked) * 10) / 10) : 0,
    sentenceDetail: sentenceStats,
  };
}
