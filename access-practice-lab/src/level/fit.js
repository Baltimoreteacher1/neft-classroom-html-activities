// levelFit: does a text's language demand fit a target support level (WIDA 1-6)? Returns reasons, never only pass/fail.
// A classroom aid for authoring checks and text adaptation. It is not an assessment: it never states or implies an
// official WIDA score or placement, and a UI must not show a student a level as a score.
import { analyzeText } from "./analyze.js";
import { RULES } from "./rules.generated.js";

export const LEVELS = Object.freeze([1, 2, 3, 4, 5, 6]);
const freeze = (o) => Object.freeze(o);
/** WIDA 1-6 bounds as authored in content/level-rules.json (frozen, keyed by level number). */
export const LEVEL_BOUNDS = freeze(
  Object.fromEntries(LEVELS.map((n) => [n, freeze({ level: n, ...RULES.levels[n] })])),
);
export const RULES_VERSION = RULES.version;
export const NOTICE = RULES.notice;

export function assertLevel(level) {
  if (!Number.isInteger(level) || level < 1 || level > 6)
    throw new RangeError(`level must be an integer from 1 to 6, got ${String(level)}`);
  return level;
}

const fmt = (n) => (typeof n === "number" ? String(Math.round(n * 100) / 100) : String(n));
const say = (code, lang, vars) => {
  const entry = RULES.reasons[code];
  const text = (lang === "es" ? entry.es : entry.en).replace(/\{(\w+)\}/g, (_, k) => fmt(vars[k] ?? ""));
  return text;
};
const reason = (code, level, evidence, limit, extra = {}) => ({
  code,
  evidence,
  level,
  message: say(code, "en", { evidence: Array.isArray(evidence) ? evidence.join(", ") : evidence, level, limit }),
  messageEs: say(code, "es", { evidence: Array.isArray(evidence) ? evidence.join(", ") : evidence, level, limit }),
  ...extra,
});
// An item count over a rate is a pattern only past `free` items: one hard word in a six-word line is not a trend.
const overRate = (count, words, rate, free) => count > Math.max(free, rate * words);

/** Reasons a metrics object does not fit one level. */
export function reasonsFor(m, level) {
  const b = LEVEL_BOUNDS[level];
  const out = [];
  if (m.maxSentenceWords > b.maxSentenceWords)
    out.push(reason("long-sentence", level, m.maxSentenceWords, b.maxSentenceWords, { quote: m.longestSentence }));
  // An average means something only across sentences; a single sentence is governed by the maximum.
  if (m.sentences >= 2 && m.avgSentenceWords > b.avgSentenceWords)
    out.push(reason("avg-sentence", level, m.avgSentenceWords, b.avgSentenceWords));
  if (m.maxClausesPerSentence > b.maxClausesPerSentence)
    out.push(reason("clauses-per-sentence", level, m.maxClausesPerSentence, b.maxClausesPerSentence));
  if (m.sentences >= 2 && m.clauseRate > b.clauseRate) out.push(reason("clause-rate", level, m.clauseRate, b.clauseRate));
  if (overRate(m.tier2Count, m.words, b.tier2Rate, b.tier2Free))
    out.push(reason("tier2-words", level, m.tier2Words, b.tier2Rate));
  if (overRate(m.tier3Count, m.words, b.tier3Rate, b.tier3Free))
    out.push(reason("tier3-words", level, m.tier3Words, b.tier3Rate));
  if (overRate(m.longWordCount, m.words, b.longWordRate, b.longWordFree))
    out.push(reason("long-words", level, m.longWords, b.longWordRate));
  if (m.math && m.mathTermRate > b.mathTermRate)
    out.push(reason("math-terms", level, m.mathTerms, b.mathTermRate));
  const late = m.markers.find((k) => k.level > b.maxMarkerLevel);
  if (late) out.push(reason("marker-too-advanced", level, late.word, b.maxMarkerLevel, { at: late.start }));
  if (m.passives.length > b.maxPassives)
    out.push(reason("passive-voice", level, m.passives[b.maxPassives], b.maxPassives));
  if (!b.allowIdioms && m.idioms.length) out.push(reason("idiom", level, m.idioms[0], 0));
  if (!b.allowComplexNegation && m.negations.length)
    out.push(reason("complex-negation", level, m.negations[0], 0));
  return out;
}

/** The lowest level whose bounds the text meets, or 6 with `aboveTop: true` when it meets none. */
export function estimateLevel(metrics) {
  for (const n of LEVELS) if (!reasonsFor(metrics, n).length) return { level: n, aboveTop: false };
  return { level: 6, aboveTop: true };
}

/**
 * levelFit(text, targetLevel, { lang: 'en'|'es', math: false }) ->
 *   { ok, targetLevel, estimatedLevel, aboveTop, reasons: [{ code, message, messageEs, evidence, level }], metrics }
 * `ok` means the text is no harder than the target. A text easier than the target is ok. `message` is in `lang`
 * (default English); `messageEs` is always the Spanish. `estimatedLevel` is the lowest level whose rules the text
 * meets: a planning estimate for a teacher, never a score.
 */
export function levelFit(text, targetLevel, { lang = "en", math = false } = {}) {
  assertLevel(targetLevel);
  const raw = String(text ?? "");
  if (!raw.trim()) {
    const r = reason("empty", targetLevel, "", 0);
    return { ok: false, targetLevel, estimatedLevel: 1, aboveTop: false, reasons: [lang === "es" ? { ...r, message: r.messageEs } : r], metrics: null };
  }
  const metrics = analyzeText(raw, { math });
  const reasons = reasonsFor(metrics, targetLevel).map((r) => (lang === "es" ? { ...r, message: r.messageEs } : r));
  const est = estimateLevel(metrics);
  return {
    ok: reasons.length === 0,
    targetLevel,
    estimatedLevel: est.level,
    aboveTop: est.aboveTop,
    reasons,
    metrics,
  };
}
