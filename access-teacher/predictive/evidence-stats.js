// Change detection for CLASSROOM evidence only (pure, no DOM). It never accepts ACCESS or other official
// scores, never mixes rubrics, and refuses to describe a trend from a handful of observations. Every result
// carries a plain-language `reason` a teacher can read aloud.
import { rubricById } from "./evidence-rubrics.js";

export const MIN_OBSERVATIONS = 4;
export const MIN_SPAN_DAYS = 14;
export const BOOTSTRAP_RESAMPLES = 1000;
export const BOOTSTRAP_SEED = 20261201;
const DAY_MS = 864e5;

/** Small deterministic PRNG (mulberry32): same seed, same sequence, in every browser and in Node. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);

export function median(values) {
  if (!values.length) return null;
  const v = [...values].sort((a, b) => a - b);
  const m = v.length >> 1;
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
}

const quantile = (sorted, q) => {
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
};

/** Median of all pairwise slopes between points with different x. Returns null with fewer than two x values. */
export function theilSenSlope(points) {
  const slopes = [];
  for (let i = 0; i < points.length; i++)
    for (let j = i + 1; j < points.length; j++)
      if (points[j].x !== points[i].x)
        slopes.push((points[j].y - points[i].y) / (points[j].x - points[i].x));
  return slopes.length ? median(slopes) : null;
}

/** Theil-Sen slope, intercept (median of y - slope*x) and a seeded percentile-bootstrap 95% interval. */
export function theilSen(
  points,
  { resamples = BOOTSTRAP_RESAMPLES, seed = BOOTSTRAP_SEED, level = 0.95 } = {},
) {
  const slope = theilSenSlope(points);
  if (slope == null) return null;
  const intercept = median(points.map((p) => p.y - slope * p.x));
  const rand = mulberry32(seed);
  const n = points.length;
  const boots = [];
  for (let b = 0; b < resamples; b++) {
    const sample = Array.from({ length: n }, () => points[Math.floor(rand() * n)]);
    const sl = theilSenSlope(sample);
    if (sl != null) boots.push(sl);
  }
  boots.sort((a, b) => a - b);
  const tail = (1 - level) / 2;
  const interval = boots.length >= 20 ? [quantile(boots, tail), quantile(boots, 1 - tail)] : null;
  return { slope, intercept, interval, resamplesUsed: boots.length };
}

const dayNumber = (iso) => Date.parse(`${iso}T00:00:00Z`) / DAY_MS;

/** A rubric's per-date series: entries that scored EVERY criterion, one point per date (same-day entries averaged). */
export function rubricSeries(entries, rubricId) {
  const rubric = rubricById(rubricId);
  if (!rubric) return { points: [], used: 0, excluded: 0 };
  const own = entries.filter((e) => e.rubric?.id === rubricId);
  const full = own.filter((e) =>
    rubric.criteria.every((c) => Number.isInteger(e.rubric.scores?.[c.id])),
  );
  const byDate = new Map();
  for (const e of full) {
    const vals = rubric.criteria.map((c) => e.rubric.scores[c.id]);
    byDate.set(e.date, [...(byDate.get(e.date) || []), mean(vals)]);
  }
  const points = [...byDate.entries()]
    .map(([date, vals]) => ({ date, x: dayNumber(date), y: mean(vals) }))
    .sort((a, b) => a.x - b.x);
  return { points, used: full.length, excluded: own.length - full.length };
}

const r2 = (n) => (Math.round(n * 100) / 100).toFixed(2);
const weeksOf = (days) => Math.max(1, Math.round(days / 7));

function tooFew(code, reason, extra = {}) {
  return {
    type: "too-few-observations",
    code,
    reason,
    n: 0,
    spanDays: 0,
    slopePerWeek: null,
    interval: null,
    ...extra,
  };
}

/**
 * Is there a likely change across repeated measures of ONE rubric? Entries scored on different rubrics are
 * refused, never merged. Needs at least 4 dates over at least 14 days. Result `type`:
 * 'too-few-observations' | 'no-clear-change' | 'likely-increase' | 'likely-decrease'.
 * Scores are classroom indicators; the result is never an ACCESS level and never uses an official score.
 */
export function analyzeChange(entries, { rubricId = null } = {}) {
  const scored = (entries || []).filter((e) => e?.rubric?.id);
  const ids = [...new Set(scored.map((e) => e.rubric.id))];
  const id = rubricId || ids[0] || null;
  if (rubricId == null && ids.length > 1)
    return tooFew(
      "mixed-rubrics",
      "These entries use different rubrics. Different rubrics are never compared, so choose one rubric to check for change.",
    );
  if (!id)
    return tooFew("no-rubric", "No rubric scores yet, so there is nothing to compare over time.");
  const { points, used, excluded } = rubricSeries(scored, id);
  const title = rubricById(id)?.title || id;
  const note = excluded
    ? ` ${excluded} entr${excluded === 1 ? "y was" : "ies were"} left out because not every criterion was scored.`
    : "";
  if (points.length < MIN_OBSERVATIONS)
    return tooFew(
      "few",
      `Not enough observations to describe a trend. "${title}" has ${points.length} scored date${points.length === 1 ? "" : "s"}; at least ${MIN_OBSERVATIONS} on different days are needed.${note}`,
      { rubricId: id, n: points.length },
    );
  const spanDays = points.at(-1).x - points[0].x;
  if (spanDays < MIN_SPAN_DAYS)
    return tooFew(
      "short-span",
      `Not enough observations to describe a trend. The ${points.length} scores on "${title}" fall within ${Math.round(spanDays)} days; they need to be spread over at least ${MIN_SPAN_DAYS} days.${note}`,
      { rubricId: id, n: points.length, spanDays },
    );
  const fit = theilSen(points);
  const perWeek = fit.slope * 7;
  const interval = fit.interval ? fit.interval.map((v) => v * 7) : null;
  const base = {
    rubricId: id,
    n: points.length,
    spanDays,
    slopePerWeek: perWeek,
    interval,
    first: points[0].y,
    last: points.at(-1).y,
  };
  const span = `${points.length} scored dates over about ${weeksOf(spanDays)} weeks on "${title}"`;
  if (!interval)
    return {
      ...base,
      type: "no-clear-change",
      code: "flat",
      reason: `Across ${span}, the scores did not vary enough to estimate a change.${note}`,
    };
  const [lo, hi] = interval;
  const range = `95% bootstrap interval ${r2(lo)} to ${r2(hi)} points per week on a 1 to 4 scale`;
  const caution =
    "This is one classroom measure with a small sample, so use it as a prompt for conversation, not as a conclusion.";
  if (lo > 0)
    return {
      ...base,
      type: "likely-increase",
      code: "clear",
      reason: `Across ${span}, scores rose about ${r2(perWeek)} points per week (${range}). The interval stays above zero. ${caution}${note}`,
    };
  if (hi < 0)
    return {
      ...base,
      type: "likely-decrease",
      code: "clear",
      reason: `Across ${span}, scores fell about ${r2(Math.abs(perWeek))} points per week (${range}). The interval stays below zero. ${caution}${note}`,
    };
  return {
    ...base,
    type: "no-clear-change",
    code: "flat",
    reason: `Across ${span}, the estimated change is ${r2(perWeek)} points per week (${range}). The interval includes zero, so these scores do not show a clear change. ${caution}${note}`,
  };
}

/**
 * Share of recorded attempts that were independent. Only entries with an `attempt` count; notes and unlabeled
 * entries are not attempts. `share` is null (not zero) when there are no attempts.
 */
export function independentShare(entries) {
  const attempts = (entries || []).filter((e) => e?.attempt);
  const independent = attempts.filter((e) => e.attempt === "independent").length;
  const share = attempts.length ? independent / attempts.length : null;
  return {
    attempts: attempts.length,
    independent,
    share,
    reason: attempts.length
      ? `${independent} of ${attempts.length} recorded attempt${attempts.length === 1 ? " was" : "s were"} independent.`
      : "No attempts recorded yet, so there is no share to show.",
  };
}
