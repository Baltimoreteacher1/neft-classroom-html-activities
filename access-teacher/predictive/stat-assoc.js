// Association tools for the Statistical lab: Pearson, Spearman and Kendall tau-b correlations and simple OLS
// regression with diagnostics. Pure and deterministic. Pearson and OLS assume interval data, so they run on SCALE
// scores only; Spearman and Kendall use ranks and are the ones to use for proficiency levels.
import { mean } from "../../access-practice-lab/src/predict/stats.js";
import { median, ranks } from "./lab-stats.js";
import { tQuantile } from "./stat-core.js";
import { normQuantile, normSf, tTwoSided } from "./stat-dist.js";
import { shapiroWilk } from "./stat-tests.js";
import { bootstrapCI } from "./stat-resample.js";

const fail = (reason) => ({ ok: false, reason });
const pairs = (x, y) => {
  const keep = x
    .map((v, i) => [v, y[i]])
    .filter(([a, b]) => Number.isFinite(a) && Number.isFinite(b));
  return [keep.map((k) => k[0]), keep.map((k) => k[1])];
};
const corr = (x, y) => {
  const [mx, my] = [mean(x), mean(y)];
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (let i = 0; i < x.length; i++) {
    sxy += (x[i] - mx) * (y[i] - my);
    sxx += (x[i] - mx) ** 2;
    syy += (y[i] - my) ** 2;
  }
  return sxx > 0 && syy > 0 ? Math.max(-1, Math.min(1, sxy / Math.sqrt(sxx * syy))) : NaN;
};
const fisherCI = (r, n, alpha, seFactor = 1) => {
  const z = Math.atanh(r);
  const se = Math.sqrt(seFactor / (n - 3));
  const c = normQuantile(1 - alpha / 2);
  return [Math.tanh(z - c * se), Math.tanh(z + c * se)];
};

/** Pearson r (scale scores): t-test p with n - 2 df and a Fisher-z 95% CI. */
export function pearson(x, y, { alpha = 0.05 } = {}) {
  const [a, b] = pairs(x, y);
  const n = a.length;
  if (n < 3) return fail("At least 3 complete pairs are needed.");
  const r = corr(a, b);
  if (!Number.isFinite(r)) return fail("One of the two scores has no spread.");
  const p = Math.abs(r) === 1 ? 0 : tTwoSided((r * Math.sqrt(n - 2)) / Math.sqrt(1 - r * r), n - 2);
  return { ok: true, n, r, p, ci: n > 3 ? fisherCI(r, n, alpha) : null };
}

/** Spearman rho (ranks, ties averaged): t-approximation p and a Bonett-Wright Fisher-z CI, SE factor (1 + rho^2/2). */
export function spearman(x, y, { alpha = 0.05 } = {}) {
  const [a, b] = pairs(x, y);
  const n = a.length;
  if (n < 3) return fail("At least 3 complete pairs are needed.");
  const r = corr(ranks(a), ranks(b));
  if (!Number.isFinite(r)) return fail("One of the two scores has no spread.");
  const p = Math.abs(r) === 1 ? 0 : tTwoSided((r * Math.sqrt(n - 2)) / Math.sqrt(1 - r * r), n - 2);
  return { ok: true, n, rho: r, p, ci: n > 3 ? fisherCI(r, n, alpha, 1 + (r * r) / 2) : null };
}

const mahonian = (n) => {
  // P(D = d) for the number of inversions of a random permutation of n items.
  let p = [1];
  for (let m = 2; m <= n; m++) {
    const q = new Array(p.length + m - 1).fill(0);
    p.forEach((v, d) => {
      for (let k = 0; k < m; k++) q[d + k] += v / m;
    });
    p = q;
  }
  return p;
};
const tieGroups = (v) => {
  const c = new Map();
  for (const t of v) c.set(t, (c.get(t) || 0) + 1);
  return [...c.values()].filter((t) => t > 1);
};

/**
 * Kendall tau-b. p: exact (inversion distribution) when n <= 33 with no ties, otherwise the tie-corrected normal
 * approximation. CI: seeded percentile bootstrap over students (tau-b has no closed-form interval).
 */
export function kendallTau(x, y, { alpha = 0.05, B = 2000, seed = 11 } = {}) {
  const [a, b] = pairs(x, y);
  const n = a.length;
  if (n < 3) return fail("At least 3 complete pairs are needed.");
  const tau = (xs, ys) => {
    let c = 0;
    let d = 0;
    for (let i = 0; i < xs.length; i++)
      for (let j = i + 1; j < xs.length; j++) {
        const s = Math.sign(xs[i] - xs[j]) * Math.sign(ys[i] - ys[j]);
        if (s > 0) c++;
        else if (s < 0) d++;
      }
    const n0 = (xs.length * (xs.length - 1)) / 2;
    const tx = tieGroups(xs).reduce((s, t) => s + (t * (t - 1)) / 2, 0);
    const ty = tieGroups(ys).reduce((s, t) => s + (t * (t - 1)) / 2, 0);
    return {
      c,
      d,
      t: Math.sqrt((n0 - tx) * (n0 - ty)) > 0 ? (c - d) / Math.sqrt((n0 - tx) * (n0 - ty)) : NaN,
    };
  };
  const obs = tau(a, b);
  if (!Number.isFinite(obs.t)) return fail("One of the two scores has no spread.");
  const tx = tieGroups(a);
  const ty = tieGroups(b);
  let p;
  let method;
  if (!tx.length && !ty.length && n <= 33) {
    const dist = mahonian(n);
    const lower = dist.slice(0, Math.min(obs.d, obs.c) + 1).reduce((s, v) => s + v, 0);
    p = Math.min(1, 2 * lower);
    method = "exact";
  } else {
    const t = (f, g) => g.reduce((s, v) => s + f(v), 0);
    const v0 = n * (n - 1) * (2 * n + 5);
    const vt = t((k) => k * (k - 1) * (2 * k + 5), tx);
    const vu = t((k) => k * (k - 1) * (2 * k + 5), ty);
    const v1 = (t((k) => k * (k - 1), tx) * t((k) => k * (k - 1), ty)) / (2 * n * (n - 1));
    const v2 =
      (t((k) => k * (k - 1) * (k - 2), tx) * t((k) => k * (k - 1) * (k - 2), ty)) /
      (9 * n * (n - 1) * (n - 2));
    const variance = (v0 - vt - vu) / 18 + v1 + v2;
    p = Math.min(1, 2 * normSf(Math.abs(obs.c - obs.d) / Math.sqrt(variance)));
    method = "normal approximation (tie-corrected)";
  }
  const boot = bootstrapCI(
    a.map((v, i) => [v, b[i]]),
    (rows) =>
      tau(
        rows.map((r) => r[0]),
        rows.map((r) => r[1]),
      ).t,
    { B, seed, alpha, method: "percentile" },
  );
  return {
    ok: true,
    n,
    tau: obs.t,
    p,
    method,
    ci: boot.ok ? boot.ci : null,
    ciMethod: "seeded percentile bootstrap",
  };
}

/**
 * Simple least-squares line y = a + b*x with exact t-based inference (scale scores only). Returns coefficients with
 * SE, t, p and CI; R^2 and adjusted R^2; residual SE; per-student residual diagnostics (leverage, internally
 * studentised residual, Cook's distance); Shapiro-Wilk of the residuals; plain flags; and `at(x0)` giving the fitted
 * value, a CI for the MEAN at x0, and a PREDICTION interval for one new student at x0 (wider, and not a forecast).
 */
export function simpleOLS(x, y, { alpha = 0.05 } = {}) {
  const [xs, ys] = pairs(x, y);
  const n = xs.length;
  if (n < 3) return fail("At least 3 complete pairs are needed.");
  const [mx, my] = [mean(xs), mean(ys)];
  const sxx = xs.reduce((s, v) => s + (v - mx) ** 2, 0);
  if (!(sxx > 0)) return fail("The predictor has no spread, so no line can be fitted.");
  const sxy = xs.reduce((s, v, i) => s + (v - mx) * (ys[i] - my), 0);
  const slope = sxy / sxx;
  const intercept = my - slope * mx;
  const fitted = xs.map((v) => intercept + slope * v);
  const resid = ys.map((v, i) => v - fitted[i]);
  const rss = resid.reduce((s, e) => s + e * e, 0);
  const tss = ys.reduce((s, v) => s + (v - my) ** 2, 0);
  const df = n - 2;
  const s2 = rss / df;
  const sigma = Math.sqrt(s2);
  const seSlope = Math.sqrt(s2 / sxx);
  const seInt = Math.sqrt(s2 * (1 / n + (mx * mx) / sxx));
  const crit = tQuantile(1 - alpha / 2, df);
  const coef = (est, se) => ({
    est,
    se,
    t: se > 0 ? est / se : NaN,
    p: se > 0 ? tTwoSided(est / se, df) : est === 0 ? 1 : 0,
    ci: [est - crit * se, est + crit * se],
  });
  const lev = xs.map((v) => 1 / n + (v - mx) ** 2 / sxx);
  const stud = resid.map((e, i) => (sigma > 0 ? e / (sigma * Math.sqrt(1 - lev[i])) : 0));
  const cook = resid.map((e, i) =>
    sigma > 0 ? (e * e * lev[i]) / (2 * s2 * (1 - lev[i]) ** 2) : 0,
  );
  const r2 = tss > 0 ? 1 - rss / tss : NaN;
  const sw = shapiroWilk(resid);
  const absRho = spearman(xs, resid.map(Math.abs));
  const flags = [];
  if (sw.ok && sw.p < 0.05)
    flags.push("Residuals look non-normal (Shapiro-Wilk p < 0.05): intervals may be unreliable.");
  if (absRho.ok && absRho.p < 0.1)
    flags.push("Residual size changes with the predictor: the spread may not be even.");
  const influential = cook
    .map((c, i) => [c, i])
    .filter(([c]) => c > 4 / n)
    .map(([, i]) => i);
  if (influential.length)
    flags.push(
      `${influential.length} student(s) have a large influence on the line (Cook's distance > 4/n).`,
    );
  return {
    ok: true,
    n,
    df,
    intercept: coef(intercept, seInt),
    slope: coef(slope, seSlope),
    r2,
    adjR2: tss > 0 ? 1 - (1 - r2) * ((n - 1) / df) : NaN,
    sigma,
    residuals: resid,
    fitted,
    leverage: lev,
    studentized: stud,
    cook,
    influential,
    shapiro: sw,
    flags,
    xMean: mx,
    sxx,
    at(x0) {
      const fit = intercept + slope * x0;
      const hx = 1 / n + (x0 - mx) ** 2 / sxx;
      const m = crit * sigma * Math.sqrt(hx);
      const q = crit * sigma * Math.sqrt(1 + hx);
      return { fit, mean: [fit - m, fit + m], prediction: [fit - q, fit + q] };
    },
    medianAbsResidual: median(resid.map(Math.abs)),
  };
}
