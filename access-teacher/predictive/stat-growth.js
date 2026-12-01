// Growth with honest uncertainty. Pure and deterministic. Works on reported SCALE scores only: proficiency
// levels are ordered, grade-specific bands rather than equal-interval scores, so every function here refuses
// level inputs and says why. Names keep two ideas apart:
//   measurement-error band  about an OBSERVED score or change, from the reported SEM.
//   prediction interval     about a FUTURE outcome (a validated forecast model; see validate.js).
// Re-exported by stat-engine.js.
import { mean, normalInv, sd } from "../../access-practice-lab/src/predict/stats.js";
import { descriptive, finite, tQuantile } from "./stat-core.js";
import { median } from "./lab-stats.js";
import { familyOf, whyNotComparable } from "./rules.js";

const MONTH_DAYS = 365.25 / 12;
const DAY_MS = 86400000;

export const LEVEL_REFUSAL =
  "Proficiency levels are ordered bands, and each band is a different width and tied to a grade. They are not equal steps, so no growth rate, slope or measurement-error test is computed from them. Use reported scale scores.";

/* ---------- growth with uncertainty ---------- */

const parseDate = (d) => {
  if (typeof d !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return null;
  const t = Date.parse(`${d}T00:00:00Z`);
  return Number.isNaN(t) ? null : t;
};
/** Calendar months between two ISO dates (days / 30.4375), or null when either date is missing or invalid. */
export function monthsBetween(a, b) {
  const x = parseDate(a);
  const y = parseDate(b);
  return x == null || y == null ? null : Math.round((y - x) / DAY_MS) / MONTH_DAYS;
}
const timeKey = (p) => p.administrationDate || p.academicYear || "";
const byTime = (a, b) => timeKey(a).localeCompare(timeKey(b));
const usable = (p) => finite(p?.scale);

/** Growth point from a ScoreRecord (records.js) for one domain or composite. Reported values only: a calculated composite is never used. */
export function growthPoint(record, key) {
  const s = record.domains?.[key] ?? record.composites?.[key] ?? {};
  return {
    assessmentType: record.assessmentType,
    scaleVersion: record.scaleVersion,
    levelVersion: record.levelVersion,
    grade: record.grade,
    administrationDate: record.administrationDate,
    academicYear: record.academicYear,
    scale: s.scale ?? null,
    sem: s.sem ?? null,
    level: s.level ?? null,
  };
}

/** Measurement-error band about ONE observed score: scale +/- z x SEM. Null unless the SEM was reported. Not a prediction interval. */
export function scoreBand(point, z = 1.96) {
  return usable(point) && finite(point.sem) && point.sem > 0
    ? [point.scale - z * point.sem, point.scale + z * point.sem]
    : null;
}

const refuse = (reason) => ({ ok: false, comparable: false, reason });

/**
 * Change between two scale scores, only when they sit on the same scale version and assessment family.
 * SE_diff = sqrt(sem_a^2 + sem_b^2) is used ONLY when both SEMs were reported (errors assumed independent
 * between occasions); otherwise there is no interval and no test. The verdict is about measurement error, not
 * about whether the change matters for instruction.
 */
export function comparableChange(a, b, { measure = "scale", z = 1.96 } = {}) {
  if (measure !== "scale") return refuse(LEVEL_REFUSAL);
  if (!usable(a) || !usable(b))
    return refuse(
      a?.level != null || b?.level != null
        ? `A reported scale score is missing. ${LEVEL_REFUSAL}`
        : "A reported scale score is missing from one or both results.",
    );
  const [from, to] = byTime(a, b) > 0 ? [b, a] : [a, b];
  const why = whyNotComparable(from, to, "scale");
  if (why) return refuse(why);
  if (from.scaleVersion !== to.scaleVersion)
    return refuse("The two results are on different scales and are not compared.");
  const change = to.scale - from.scale;
  const both = [from, to].every((p) => finite(p.sem) && p.sem > 0);
  const seDiff = both ? Math.hypot(from.sem, to.sem) : null;
  const rci = seDiff ? change / seDiff : null;
  const beyond = rci != null && Math.abs(rci) > z;
  return {
    ok: true,
    comparable: true,
    reordered: from !== a,
    from: {
      scale: from.scale,
      sem: both ? from.sem : finite(from.sem) ? from.sem : null,
      date: timeKey(from),
    },
    to: { scale: to.scale, sem: finite(to.sem) ? to.sem : null, date: timeKey(to) },
    change,
    months: monthsBetween(from.administrationDate, to.administrationDate),
    seDiff,
    measurementErrorBand95: seDiff ? [change - z * seDiff, change + z * seDiff] : null,
    rci,
    verdictCode:
      rci == null
        ? "sem-not-reported"
        : beyond
          ? "beyond-measurement-error"
          : "within-measurement-error",
    verdict:
      rci == null
        ? "cannot be tested: SEM not reported"
        : beyond
          ? "change is larger than measurement error"
          : "cannot be distinguished from score variation",
  };
}

const spread = (xs) => ({
  n: xs.length,
  mean: xs.length ? mean(xs) : null,
  median: xs.length ? median(xs) : null,
  sd: xs.length > 1 ? sd(xs) : null,
});

/**
 * Growth per 12 months between consecutive comparable scale scores. A pair counts only when it is comparable
 * AND the gap in months is known and positive; gaps under `minMonths` or over `maxMonths` are flagged because
 * scaling a short or long gap to a year magnifies noise or hides the shape of change. `summaryInRange` leaves
 * the flagged pairs out.
 */
export function annualizedGrowth(
  points,
  { minMonths = 6, maxMonths = 24, measure = "scale" } = {},
) {
  if (measure !== "scale") return { ok: false, reason: LEVEL_REFUSAL, pairs: [], refused: [] };
  const sorted = [...points].sort(byTime);
  const pairs = [];
  const refused = [];
  for (let i = 1; i < sorted.length; i++) {
    const c = comparableChange(sorted[i - 1], sorted[i]);
    const label = { from: timeKey(sorted[i - 1]), to: timeKey(sorted[i]) };
    if (!c.ok) refused.push({ ...label, why: c.reason });
    else if (c.months == null)
      refused.push({
        ...label,
        why: "The gap in months is unknown (a test date is missing), so growth per year is not computed.",
      });
    else if (c.months <= 0)
      refused.push({ ...label, why: "The two dates are the same day or out of order." });
    else {
      const annualized = (c.change * 12) / c.months;
      const flag = c.months < minMonths ? "short-gap" : c.months > maxMonths ? "long-gap" : null;
      pairs.push({
        ...label,
        change: c.change,
        months: c.months,
        annualized,
        flag,
        verdictCode: c.verdictCode,
      });
    }
  }
  const ok = pairs.filter((p) => !p.flag).map((p) => p.annualized);
  return {
    ok: pairs.length > 0,
    pairs,
    refused,
    minMonths,
    maxMonths,
    summary: spread(pairs.map((p) => p.annualized)),
    summaryInRange: spread(ok),
    flagged: pairs.filter((p) => p.flag).length,
  };
}

const roundHalfEven = (x) => {
  const f = Math.floor(x);
  const d = x - f;
  return d < 0.5 ? f : d > 0.5 ? f + 1 : f % 2 === 0 ? f : f + 1;
};

/** Sen (1968) confidence limits for the Theil-Sen slope, written to match scipy.stats.theilslopes. */
function senInterval(xs, ys, slopes, alpha) {
  const reps = (v) => {
    const m = new Map();
    for (const x of v) m.set(x, (m.get(x) || 0) + 1);
    return [...m.values()];
  };
  const term = (k) => k * (k - 1) * (2 * k + 5);
  const n = ys.length;
  const sigsq =
    (n * (n - 1) * (2 * n + 5) -
      reps(xs).reduce((s, k) => s + term(k), 0) -
      reps(ys).reduce((s, k) => s + term(k), 0)) /
    18;
  const z = Math.abs(normalInv(alpha / 2));
  const sigma = Math.sqrt(sigsq);
  const nt = slopes.length;
  const ru = Math.min(roundHalfEven((nt + z * sigma) / 2), nt - 1);
  const rl = Math.max(roundHalfEven((nt - z * sigma) / 2) - 1, 0);
  return Number.isFinite(sigma) ? [slopes[rl], slopes[ru]] : [null, null];
}

/**
 * One student's trend in scale score per year: OLS with a t-based interval, or Theil-Sen (median of pairwise
 * slopes) with Sen's interval. Needs at least `minPoints` (3) comparable points with known dates; otherwise it
 * refuses and says why. With three or four points the interval is very wide, and that is the honest answer.
 */
export function trajectory(
  points,
  { method = "ols", alpha = 0.05, minPoints = 3, measure = "scale" } = {},
) {
  if (measure !== "scale") return refuse(LEVEL_REFUSAL);
  const withScale = points.filter(usable);
  if (!withScale.length && points.some((p) => p?.level != null)) return refuse(LEVEL_REFUSAL);
  const dated = withScale.filter((p) => parseDate(p.administrationDate) != null);
  const groups = new Map();
  for (const p of dated) {
    const key = `${familyOf(p.assessmentType)}|${p.scaleVersion}`;
    groups.set(key, [...(groups.get(key) || []), p]);
  }
  const best =
    [...groups.values()].sort(
      (g, h) => h.length - g.length || timeKey(h.at(-1)).localeCompare(timeKey(g.at(-1))),
    )[0] || [];
  if (best.length < minPoints) {
    const why = [
      `${best.length} comparable scale scores with dates; at least ${minPoints} are needed for a trend.`,
    ];
    if (withScale.length > dated.length)
      why.push("Some results have no test date, so they cannot be placed in time.");
    const other = dated.find((p) => !best.includes(p));
    if (other && best.length)
      why.push(
        whyNotComparable(best[0], other, "scale") || "Some results are on a different scale.",
      );
    return { ok: false, comparable: false, reason: why.join(" ") };
  }
  const sorted = [...best].sort(byTime);
  const t0 = parseDate(sorted[0].administrationDate);
  const xs = sorted.map((p) => (parseDate(p.administrationDate) - t0) / DAY_MS / 365.25);
  const ys = sorted.map((p) => p.scale);
  const n = xs.length;
  if (new Set(xs).size < 2)
    return refuse("All results share one test date, so there is no time span to fit a trend.");
  if (method === "theil-sen") {
    const slopes = [];
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++)
        if (xs[i] - xs[j] > 0) slopes.push((ys[i] - ys[j]) / (xs[i] - xs[j]));
    slopes.sort((a, b) => a - b);
    const slope = median(slopes);
    const [lo, hi] = senInterval(xs, ys, slopes, alpha);
    return {
      ok: true,
      method,
      n,
      slopePerYear: slope,
      interceptAtFirst: median(ys) - slope * median(xs),
      slopeInterval95: lo == null ? null : [lo, hi],
      intervalMethod: "Sen (1968)",
      scaleVersion: sorted[0].scaleVersion,
      note: INTERVAL_NOTE,
    };
  }
  const mx = mean(xs);
  const my = mean(ys);
  const sxx = xs.reduce((s, x) => s + (x - mx) ** 2, 0);
  const slope = xs.reduce((s, x, i) => s + (x - mx) * (ys[i] - my), 0) / sxx;
  const intercept = my - slope * mx;
  const rss = ys.reduce((s, y, i) => s + (y - intercept - slope * xs[i]) ** 2, 0);
  const se = Math.sqrt(rss / (n - 2) / sxx);
  const tq = tQuantile(1 - alpha / 2, n - 2);
  const sst = ys.reduce((s, y) => s + (y - my) ** 2, 0);
  return {
    ok: true,
    method: "ols",
    n,
    slopePerYear: slope,
    interceptAtFirst: intercept,
    seSlope: se,
    slopeInterval95: [slope - tq * se, slope + tq * se],
    intervalMethod: `t with ${n - 2} df`,
    r2: sst ? 1 - rss / sst : null,
    scaleVersion: sorted[0].scaleVersion,
    note: INTERVAL_NOTE,
  };
}
const INTERVAL_NOTE =
  "This interval describes scatter of the scores around one student's line. It is not built from the reported SEM and is not a prediction interval for a future score.";

/** Spread of growth rates already computed per student (SD, MAD, IQR). Consistency of growth, not its size. */
export function growthConsistency(growthValues) {
  const d = descriptive(growthValues);
  return { n: d.n, sd: d.sd, mad: d.mad, iqr: d.iqr };
}

/**
 * Each student's annualized growth (mean of in-range pair rates) set against this cohort's own distribution.
 * `students` is `[{ id, points }]`. Percentiles are mid-ranks within THIS group only; there are no external norms.
 */
export function growthDistribution(students, options = {}) {
  const rows = students.map(({ id, points }) => {
    const g = annualizedGrowth(points, options);
    const rate = g.summaryInRange.n ? g.summaryInRange.mean : null;
    return {
      id,
      growth: rate,
      pairs: g.summaryInRange.n,
      reason: rate == null ? "No comparable pair with a known gap of 6 to 24 months." : null,
    };
  });
  const have = rows.filter((r) => r.growth != null);
  const values = have.map((r) => r.growth);
  const cohort = descriptive(values, { small: options.small ?? 10 });
  const med = cohort.median;
  const pct = (v) =>
    (values.filter((x) => x < v).length + 0.5 * values.filter((x) => x === v).length) /
    values.length;
  return {
    cohort,
    consistency: growthConsistency(values),
    perStudent: rows.map((r) =>
      r.growth == null
        ? r
        : { ...r, percentile: pct(r.growth), differenceFromMedian: r.growth - med },
    ),
    note: "Percentile and difference are relative to this group's own growth rates, not to any outside norm.",
  };
}

/**
 * Does dropping students with a missing score change the story? `rows` is `[{ id, values: [per period, null when missing] }]`.
 * Complete-case uses only students scored every period; available-case uses everyone scored in each period
 * (so its mean change also moves with who is scored). The difference is reported, never hidden.
 */
export function missingSensitivity(periods, rows) {
  const last = periods.length - 1;
  const col = (r, j) => (finite(r.values[j]) ? r.values[j] : null);
  const complete = rows.filter((r) => periods.every((_, j) => col(r, j) != null));
  const avail = (j) => rows.map((r) => col(r, j)).filter((v) => v != null);
  const ccFirst = complete.length ? mean(complete.map((r) => r.values[0])) : null;
  const ccLast = complete.length ? mean(complete.map((r) => r.values[last])) : null;
  const acFirst = avail(0);
  const acLast = avail(last);
  const available = acFirst.length && acLast.length ? mean(acLast) - mean(acFirst) : null;
  const completeChange = complete.length ? ccLast - ccFirst : null;
  return {
    periods,
    students: rows.length,
    completeCase: {
      n: complete.length,
      firstMean: ccFirst,
      lastMean: ccLast,
      change: completeChange,
    },
    availableCase: {
      nFirst: acFirst.length,
      nLast: acLast.length,
      firstMean: acFirst.length ? mean(acFirst) : null,
      lastMean: acLast.length ? mean(acLast) : null,
      change: available,
    },
    droppedForCompleteCase: rows.length - complete.length,
    difference: available != null && completeChange != null ? available - completeChange : null,
    plain:
      available == null || completeChange == null
        ? "There are not enough scored students to compare the two ways of handling missing scores."
        : `Using only students scored every time, the mean change is ${completeChange.toFixed(2)} (n = ${complete.length}); using everyone scored at each time it is ${available.toFixed(2)}. The two differ by ${(available - completeChange).toFixed(2)}, which is how much the missing scores could matter here.`,
  };
}

/**
 * Regression to the mean for a group picked because its observed mean is unusual. Quantified only when group-level
 * reliability (0 to 1) and the population mean are supplied: expected movement toward the mean = (1 - reliability) x
 * (population mean - observed mean). Assumes equal reliability at both times and no real change. Otherwise a
 * qualitative caveat flagged "not quantified".
 */
export function regressionToMean({ observedMean, populationMean, reliability } = {}) {
  if (
    ![observedMean, populationMean, reliability].every(finite) ||
    reliability < 0 ||
    reliability > 1
  )
    return {
      quantified: false,
      flag: "not quantified",
      text: "Groups chosen for very low or very high scores tend to score closer to the middle next time even if nothing changes, because part of any score is measurement noise. How much cannot be estimated without a reliability figure and a population mean.",
    };
  const expectedShift = (1 - reliability) * (populationMean - observedMean);
  return {
    quantified: true,
    expectedShift,
    expectedNextMean: observedMean + expectedShift,
    assumptions: "equal reliability at both times; no true change; selection on the first score",
    text: `With reliability ${reliability}, a group selected at ${observedMean} would be expected to move about ${expectedShift.toFixed(2)} toward ${populationMean} with no real change. Subtract this before calling a gain growth.`,
  };
}

