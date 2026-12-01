// Core statistics for the Data Studio: Student t distribution, descriptive analytics and error metrics.
// Pure and deterministic; no DOM, storage or network. Quartiles and robust z come from lab-stats and mean/SD
// from predict/stats, so one definition of each statistic exists. Re-exported by stat-engine.js.
import { mean, sd } from "../../access-practice-lab/src/predict/stats.js";
import { median, quantile, robustZ } from "./lab-stats.js";

export const finite = (x) => typeof x === "number" && Number.isFinite(x);

/* ---------- special functions (t distribution) ---------- */

const LANCZOS = [
  0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
  -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6,
  1.5056327351493116e-7,
];
function lgamma(x) {
  if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - lgamma(1 - x);
  const z = x - 1;
  let a = LANCZOS[0];
  const t = z + 7.5;
  for (let i = 1; i < 9; i++) a += LANCZOS[i] / (z + i);
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(a);
}
function betacf(a, b, x) {
  const tiny = 1e-300;
  let c = 1;
  let d = 1 - ((a + b) * x) / (a + 1);
  d = 1 / (Math.abs(d) < tiny ? tiny : d);
  let h = d;
  for (let m = 1; m <= 500; m++) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((a + m2 - 1) * (a + m2));
    d = 1 + aa * d;
    d = 1 / (Math.abs(d) < tiny ? tiny : d);
    c = 1 + aa / c;
    if (Math.abs(c) < tiny) c = tiny;
    h *= d * c;
    aa = (-(a + m) * (a + b + m) * x) / ((a + m2) * (a + m2 + 1));
    d = 1 + aa * d;
    d = 1 / (Math.abs(d) < tiny ? tiny : d);
    c = 1 + aa / c;
    if (Math.abs(c) < tiny) c = tiny;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < 1e-15) break;
  }
  return h;
}
function betai(a, b, x) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const bt = Math.exp(
    lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x),
  );
  return x < (a + 1) / (a + b + 2)
    ? (bt * betacf(a, b, x)) / a
    : 1 - (bt * betacf(b, a, 1 - x)) / b;
}
/** Student t cumulative distribution function. */
export function tCdf(t, df) {
  const tail = 0.5 * betai(df / 2, 0.5, df / (df + t * t));
  return t > 0 ? 1 - tail : tail;
}
/** Student t quantile (inverse CDF) by bisection; accurate to about 1e-12. */
export function tQuantile(p, df) {
  if (!(p > 0 && p < 1)) return p <= 0 ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY;
  if (p === 0.5) return 0;
  if (p < 0.5) return -tQuantile(1 - p, df);
  let lo = 0;
  let hi = 1;
  while (tCdf(hi, df) < p && hi < 1e12) hi *= 2;
  for (let i = 0; i < 200 && hi - lo > 1e-14 * hi; i++) {
    const mid = (lo + hi) / 2;
    if (tCdf(mid, df) < p) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/* ---------- descriptive analytics ---------- */

/** Why an entry is not a usable number. A zero is a value, never missing. */
function missingReason(v) {
  if (v === null || v === undefined) return "blank";
  if (typeof v === "string")
    return v.trim() === "" ? "blank" : v === "not-assessed" ? "not-assessed" : "invalid";
  if (v && typeof v === "object" && v.status === "not-assessed") return "not-assessed";
  return finite(v) ? null : "invalid";
}

function histogram(values, lo, hi, bins, edges) {
  let e = edges;
  if (!e) {
    let a = lo;
    let b = hi;
    if (a === b) {
      a -= 0.5;
      b += 0.5;
    }
    e = Array.from({ length: bins + 1 }, (_, i) => (i === bins ? b : a + (i * (b - a)) / bins));
  }
  const counts = new Array(e.length - 1).fill(0);
  let outside = 0;
  for (const v of values) {
    if (v < e[0] || v > e.at(-1)) {
      outside++;
      continue;
    }
    let i = counts.length - 1;
    while (i > 0 && v < e[i]) i--;
    counts[i]++;
  }
  return {
    bins: counts.map((count, i) => ({ lo: e[i], hi: e[i + 1], count })),
    outsideRange: outside,
  };
}

/**
 * Describe one group of scores. Missing entries are counted by reason and removed from n, never turned into
 * zeros. `denominator` is every entry supplied. Outliers are flagged for a person to look at, not removed.
 * Ceiling and floor shares need the scale bounds; without them they are null rather than guessed.
 */
export function descriptive(
  values,
  {
    small = 10,
    scaleMin = null,
    scaleMax = null,
    bins = 5,
    edges = null,
    fenceK = 1.5,
    robustCut = 3.5,
  } = {},
) {
  const missing = { blank: 0, invalid: 0, notAssessed: 0 };
  const xs = [];
  const at = [];
  values.forEach((v, i) => {
    const why = missingReason(v);
    if (!why) {
      xs.push(v);
      at.push(i);
    } else if (why === "not-assessed") missing.notAssessed++;
    else missing[why]++;
  });
  missing.total = missing.blank + missing.invalid + missing.notAssessed;
  const n = xs.length;
  const base = {
    n,
    denominator: values.length,
    missing,
    zeroIsAValue: xs.filter((x) => x === 0).length,
    small: n < small,
    smallNote:
      n < small
        ? `Fewer than ${small} values: describe this group as it is and do not read a pattern into it.`
        : null,
  };
  if (!n)
    return {
      ...base,
      mean: null,
      median: null,
      sd: null,
      mad: null,
      madScaled: null,
      q1: null,
      q3: null,
      iqr: null,
      min: null,
      max: null,
      fences: null,
      tukeyOutliers: [],
      robustOutliers: [],
      ceilingShare: null,
      floorShare: null,
      histogram: null,
    };
  const med = median(xs);
  const mad = median(xs.map((x) => Math.abs(x - med)));
  const q1 = quantile(xs, 0.25);
  const q3 = quantile(xs, 0.75);
  const iqr = q3 - q1;
  const fences = { lower: q1 - fenceK * iqr, upper: q3 + fenceK * iqr, k: fenceK };
  const rz = robustZ(xs);
  const lo = scaleMin ?? Math.min(...xs);
  const hi = scaleMax ?? Math.max(...xs);
  return {
    ...base,
    mean: mean(xs),
    median: med,
    sd: n > 1 ? sd(xs) : null,
    mad,
    madScaled: 1.4826 * mad,
    q1,
    q3,
    iqr,
    min: Math.min(...xs),
    max: Math.max(...xs),
    fences,
    tukeyOutliers: xs.flatMap((value, j) =>
      value < fences.lower || value > fences.upper ? [{ index: at[j], value }] : [],
    ),
    robustOutliers: xs.flatMap((value, j) =>
      Math.abs(rz.z[j]) > robustCut ? [{ index: at[j], value, z: rz.z[j] }] : [],
    ),
    robustCut,
    ceilingShare: scaleMax == null ? null : xs.filter((x) => x >= scaleMax).length / n,
    floorShare: scaleMin == null ? null : xs.filter((x) => x <= scaleMin).length / n,
    histogram: histogram(xs, lo, hi, bins, edges),
  };
}

/** Mean absolute, root-mean-square, median absolute error and bias (actual minus predicted), as validate.js defines them. */
export function errorMetrics(actual, predicted) {
  const e = actual.map((y, i) => y - predicted[i]);
  return {
    n: e.length,
    mae: mean(e.map(Math.abs)),
    rmse: Math.sqrt(mean(e.map((x) => x * x))),
    medianAE: median(e.map(Math.abs)),
    bias: mean(e),
  };
}

