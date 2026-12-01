// Split-conformal prediction intervals. Pure and additive: nothing in validate.js or models.js calls this
// module, so production forecast behavior is unchanged. It exists so the validation lab can ask a distribution-
// free question the normal-interval gate cannot: "do intervals built from calibration residuals cover the
// held-out outcomes at the stated rate?" The guarantee needs calibration and test rows to be exchangeable;
// a school year that differs from the calibration years can break it, which is why coverage is always measured.

const EPS = 1e-9; // guards ceil((n + 1)(1 - alpha)) against floating-point noise such as 80.00000000000001

/**
 * Finite-sample conformal quantile of absolute residuals: the k-th smallest score with
 * k = ceil((n + 1)(1 - alpha)). When k > n there are too few calibration rows for this alpha, and the only
 * valid interval is unbounded, so Infinity is returned (never a smaller, falsely confident number).
 */
export function conformalQuantile(scores, alpha) {
  if (!(alpha > 0 && alpha < 1)) throw new RangeError("alpha must be between 0 and 1");
  const clean = scores.filter(Number.isFinite);
  const n = clean.length;
  if (!n) return Number.POSITIVE_INFINITY;
  const k = Math.ceil((n + 1) * (1 - alpha) - EPS);
  if (k > n) return Number.POSITIVE_INFINITY;
  return clean.sort((a, b) => a - b)[Math.max(1, k) - 1];
}

/** |actual - predicted| for each calibration pair. */
export const absoluteResiduals = (actual, predicted) =>
  actual.map((y, i) => Math.abs(y - predicted[i]));

/** Clamp an interval to the reporting range when one is given (levels are reported on 1.0 to 6.0). */
export function conformalInterval(prediction, q, bounds = null) {
  const lo = prediction - q;
  const hi = prediction + q;
  return bounds ? [Math.max(bounds[0], lo), Math.min(bounds[1], hi)] : [lo, hi];
}

/**
 * Calibrate on held-out calibration rows (never rows used to fit the point model).
 * Returns `{ alpha, level, n, q, finiteSample, interval(prediction) }`; `finiteSample` is false when the
 * calibration set was too small for the requested level and the interval is therefore unbounded.
 */
export function fitSplitConformal(actual, predicted, { alpha = 0.2, bounds = null } = {}) {
  if (actual.length !== predicted.length)
    throw new RangeError("actual and predicted must be the same length");
  const scores = absoluteResiduals(actual, predicted);
  const q = conformalQuantile(scores, alpha);
  return {
    alpha,
    level: 1 - alpha,
    n: scores.filter(Number.isFinite).length,
    q,
    finiteSample: Number.isFinite(q),
    interval: (prediction) => conformalInterval(prediction, q, bounds),
  };
}

const TOL = 1e-9;

/** Coverage and width of `[lo, hi]` intervals against outcomes. Endpoints count as covered (as validate.js does). */
export function evaluateCoverage(actual, intervals) {
  if (actual.length !== intervals.length)
    throw new RangeError("actual and intervals must be the same length");
  let covered = 0;
  let below = 0;
  let above = 0;
  const widths = [];
  actual.forEach((y, i) => {
    const [lo, hi] = intervals[i];
    if (y < lo - TOL) below++;
    else if (y > hi + TOL) above++;
    else covered++;
    if (Number.isFinite(hi - lo)) widths.push(hi - lo);
  });
  const n = actual.length;
  const sorted = [...widths].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  const coverage = n ? covered / n : null;
  return {
    n,
    covered,
    coverage,
    standardError: n ? Math.sqrt((coverage * (1 - coverage)) / n) : null,
    below,
    above,
    meanWidth: widths.length ? widths.reduce((s, w) => s + w, 0) / widths.length : null,
    medianWidth: sorted.length
      ? sorted.length % 2
        ? sorted[mid]
        : (sorted[mid - 1] + sorted[mid]) / 2
      : null,
    unbounded: n - widths.length,
  };
}

/** True when measured coverage sits inside an acceptance band such as VALIDATION_CONFIG.coverageBand. */
export const coverageWithinBand = (coverage, band) =>
  coverage != null && coverage >= band[0] && coverage <= band[1];
