// Parametric and count-based tests for the Statistical lab. Pure and deterministic: no DOM, storage or network.
// Interval-assuming methods (t, d, ANOVA) belong on reported SCALE scores only; proficiency levels get the
// rank-based tools in stat-rank.js (see LEVEL_REFUSAL in stat-growth.js). Every function that cannot be computed
// honestly returns { ok: false, reason } instead of a number. Reference values: scipy 1.18 (see the test file).
import { mean, sd } from "../../access-practice-lab/src/predict/stats.js";
import { finite, tQuantile } from "./stat-core.js";
import {
  bisect,
  chi2Sf,
  fSf,
  lgamma,
  nctCdf,
  normCdf,
  normQuantile,
  normSf,
  tTwoSided,
} from "./stat-dist.js";

export const SMALL_N = 10;
const fail = (reason) => ({ ok: false, reason });
/** Keep finite numbers only; a zero is a value. */
export const clean = (xs) => xs.filter(finite);
/** Plain-language small-sample warning, or null. */
export const smallNote = (n, small = SMALL_N) =>
  n < small
    ? `Only ${n} values: treat this as a description of these students, not a reliable pattern.`
    : null;

const varOf = (xs) => (xs.length > 1 ? sd(xs) ** 2 : NaN);

/** Welch two-sample t: unequal variances, Welch-Satterthwaite df, CI for mean(x) - mean(y). */
export function welchT(x, y, { alpha = 0.05 } = {}) {
  const a = clean(x);
  const b = clean(y);
  if (a.length < 2 || b.length < 2) return fail("Each group needs at least 2 values.");
  const [v1, v2] = [varOf(a) / a.length, varOf(b) / b.length];
  const se = Math.sqrt(v1 + v2);
  if (!(se > 0)) return fail("Neither group varies, so a t statistic is undefined.");
  const diff = mean(a) - mean(b);
  const df = (v1 + v2) ** 2 / ((v1 * v1) / (a.length - 1) + (v2 * v2) / (b.length - 1));
  const t = diff / se;
  const crit = tQuantile(1 - alpha / 2, df);
  return {
    ok: true,
    n1: a.length,
    n2: b.length,
    mean1: mean(a),
    mean2: mean(b),
    diff,
    se,
    t,
    df,
    p: tTwoSided(t, df),
    ci: [diff - crit * se, diff + crit * se],
  };
}

/** Paired t on within-student differences: mean, SE, t, p, CI. */
export function pairedT(diffs, { alpha = 0.05 } = {}) {
  const d = clean(diffs);
  if (d.length < 2) return fail("At least 2 complete pairs are needed.");
  const s = sd(d);
  if (!(s > 0)) return fail("Every difference is identical, so a t statistic is undefined.");
  const n = d.length;
  const se = s / Math.sqrt(n);
  const t = mean(d) / se;
  const crit = tQuantile(1 - alpha / 2, n - 1);
  return {
    ok: true,
    n,
    mean: mean(d),
    sd: s,
    se,
    t,
    df: n - 1,
    p: tTwoSided(t, n - 1),
    ci: [mean(d) - crit * se, mean(d) + crit * se],
  };
}

/**
 * Exact confidence limits for a noncentrality parameter: the lambdas where the noncentral t CDF at the observed t
 * equals 1 - alpha/2 and alpha/2. Search is limited to |lambda| <= 37 (the range where the series is reliable);
 * `capped` is true if a limit hit that bound.
 */
export function noncentralInterval(t, df, alpha = 0.05) {
  const f = (l) => nctCdf(t, df, l);
  const B = 37;
  const lo = f(-B) < 1 - alpha / 2 ? -B : bisect(f, -B, B, 1 - alpha / 2, false);
  const hi = f(B) > alpha / 2 ? B : bisect(f, -B, B, alpha / 2, false);
  return { lo, hi, capped: Math.abs(lo) >= B || Math.abs(hi) >= B };
}

/** Small-sample bias correction J(df) for Cohen d (exact gamma form). */
export const hedgesJ = (df) =>
  df > 1 ? Math.exp(lgamma(df / 2) - lgamma((df - 1) / 2)) / Math.sqrt(df / 2) : NaN;

/** Hedges-Olkin approximate SE of d: used only when the exact noncentral interval is out of range. */
const seD = (d, n1, n2) => Math.sqrt((n1 + n2) / (n1 * n2) + (d * d) / (2 * (n1 + n2)));

/**
 * Cohen d (pooled SD) and Hedges g for two independent groups, with a 95% CI from the noncentral t (exact for equal
 * variances; with unequal variances it is an approximation, which the result says). Falls back to Hedges-Olkin SE
 * when the effect is so large the noncentral search is capped.
 */
export function twoSampleEffect(x, y, { alpha = 0.05 } = {}) {
  const a = clean(x);
  const b = clean(y);
  const [n1, n2] = [a.length, b.length];
  if (n1 < 2 || n2 < 2) return fail("Each group needs at least 2 values.");
  const df = n1 + n2 - 2;
  const sp = Math.sqrt(((n1 - 1) * varOf(a) + (n2 - 1) * varOf(b)) / df);
  if (!(sp > 0))
    return fail("There is no spread within either group, so a standardised effect is undefined.");
  const d = (mean(a) - mean(b)) / sp;
  const J = hedgesJ(df);
  const k = Math.sqrt((n1 * n2) / (n1 + n2));
  const nc = noncentralInterval(d * k, df, alpha);
  const ci = nc.capped
    ? [d - 1.96 * seD(d, n1, n2), d + 1.96 * seD(d, n1, n2)]
    : [nc.lo / k, nc.hi / k];
  return {
    ok: true,
    d,
    g: d * J,
    J,
    df,
    ciD: ci,
    ciG: ci.map((v) => v * J),
    method: nc.capped ? "Hedges-Olkin normal approximation" : "noncentral t",
    sdRatio: Math.max(sd(a), sd(b)) / Math.min(sd(a), sd(b)),
  };
}

/** Paired standardised effect d_z = mean(diff)/SD(diff), its bias-corrected g_z, and a noncentral-t CI. */
export function pairedEffect(diffs, { alpha = 0.05 } = {}) {
  const d = clean(diffs);
  if (d.length < 2) return fail("At least 2 complete pairs are needed.");
  const s = sd(d);
  if (!(s > 0)) return fail("Every difference is identical, so d_z is undefined.");
  const n = d.length;
  const dz = mean(d) / s;
  const J = hedgesJ(n - 1);
  const nc = noncentralInterval(dz * Math.sqrt(n), n - 1, alpha);
  const ci = nc.capped
    ? [
        dz - 1.96 * Math.sqrt(1 / n + (dz * dz) / (2 * n)),
        dz + 1.96 * Math.sqrt(1 / n + (dz * dz) / (2 * n)),
      ]
    : [nc.lo / Math.sqrt(n), nc.hi / Math.sqrt(n)];
  return {
    ok: true,
    dz,
    gz: dz * J,
    J,
    df: n - 1,
    ciDz: ci,
    ciGz: ci.map((v) => v * J),
    method: nc.capped ? "normal approximation" : "noncentral t",
  };
}

/** Sample skewness G1 and excess kurtosis G2 (bias-adjusted, as scipy bias=False). Null when n is too small. */
export function skewKurtosis(xs) {
  const v = clean(xs);
  const n = v.length;
  if (n < 4) return { skew: null, kurt: null };
  const m = mean(v);
  const m2 = v.reduce((s, x) => s + (x - m) ** 2, 0) / n;
  if (!(m2 > 0)) return { skew: null, kurt: null };
  const m3 = v.reduce((s, x) => s + (x - m) ** 3, 0) / n;
  const m4 = v.reduce((s, x) => s + (x - m) ** 4, 0) / n;
  const g1 = m3 / m2 ** 1.5;
  const g2 = m4 / (m2 * m2) - 3;
  return {
    skew: (Math.sqrt(n * (n - 1)) / (n - 2)) * g1,
    kurt: ((n - 1) / ((n - 2) * (n - 3))) * ((n + 1) * g2 + 6),
  };
}

const poly = (c, x) => c.reduceRight((acc, k) => acc * x + k, 0);
const SW_C1 = [0, 0.221157, -0.147981, -2.07119, 4.434685, -2.706056];
const SW_C2 = [0, 0.042981, -0.293762, -1.752461, 5.682633, -3.582633];

/** Shapiro-Wilk W with Royston's (1995, AS R94) p-value, 3 <= n <= 5000. A small p says "unlikely to be bell-shaped". */
export function shapiroWilk(xs) {
  const x = clean(xs).sort((p, q) => p - q);
  const n = x.length;
  if (n < 3) return fail("Shapiro-Wilk needs at least 3 values.");
  if (x[n - 1] - x[0] === 0) return fail("All values are identical.");
  const half = n >> 1;
  const a = new Array(n).fill(0);
  if (n === 3) {
    a[0] = -Math.SQRT1_2;
    a[2] = Math.SQRT1_2;
  } else {
    const m = Array.from({ length: half }, (_, i) => normQuantile((i + 1 - 0.375) / (n + 0.25)));
    const sum2 = 2 * m.reduce((s, v) => s + v * v, 0);
    const root = Math.sqrt(sum2);
    const rsn = 1 / Math.sqrt(n);
    const a1 = poly(SW_C1, rsn) - m[0] / root;
    let fac;
    let from;
    if (n > 5) {
      const a2 = poly(SW_C2, rsn) - m[1] / root;
      fac = Math.sqrt((sum2 - 2 * m[0] ** 2 - 2 * m[1] ** 2) / (1 - 2 * a1 * a1 - 2 * a2 * a2));
      a[0] = -a1;
      a[1] = -a2;
      from = 2;
    } else {
      fac = Math.sqrt((sum2 - 2 * m[0] ** 2) / (1 - 2 * a1 * a1));
      a[0] = -a1;
      from = 1;
    }
    for (let i = from; i < half; i++) a[i] = m[i] / fac;
    for (let i = 0; i < half; i++) a[n - 1 - i] = -a[i];
  }
  const mu = mean(x);
  const ss = x.reduce((s, v) => s + (v - mu) ** 2, 0);
  const num = x.reduce((s, v, i) => s + a[i] * v, 0) ** 2;
  const W = Math.min(1, num / ss);
  let p;
  if (n === 3) p = Math.max(0, (6 / Math.PI) * (Math.asin(Math.sqrt(W)) - Math.PI / 3));
  else {
    const y = Math.log(1 - W);
    const ln = Math.log(n);
    let m;
    let s;
    if (n <= 11) {
      const gamma = -2.273 + 0.459 * n;
      if (y >= gamma) return { ok: true, n, W, p: 1e-99 };
      m = poly([0.544, -0.39978, 0.025054, -6.714e-4], n);
      s = Math.exp(poly([1.3822, -0.77857, 0.062767, -0.0020322], n));
      p = normSf((-Math.log(gamma - y) - m) / s);
    } else {
      m = poly([-1.5861, -0.31082, -0.083751, 0.0038915], ln);
      s = Math.exp(poly([-0.4803, -0.082676, 0.0030302], ln));
      p = normSf((y - m) / s);
    }
  }
  return { ok: true, n, W, p };
}

/**
 * One-way Welch ANOVA (unequal variances) with omega-squared-style eta^2 (SS between / SS total, from the raw
 * groups). Each group needs >= 2 values and some spread. Post hoc: pairwise Welch t with Holm adjustment
 * (`welchPairwise`); Games-Howell needs the studentised-range law, which is not implemented.
 */
export function welchAnova(groups) {
  const gs = groups.map(clean).filter((g) => g.length);
  if (gs.length < 2) return fail("At least 2 groups are needed.");
  if (gs.some((g) => g.length < 2)) return fail("Every group needs at least 2 values.");
  const vars = gs.map(varOf);
  if (vars.some((v) => !(v > 0)))
    return fail("A group has no spread, so Welch weights are undefined.");
  const k = gs.length;
  const w = gs.map((g, i) => g.length / vars[i]);
  const W = w.reduce((s, v) => s + v, 0);
  const mw = w.reduce((s, wi, i) => s + wi * mean(gs[i]), 0) / W;
  const num = w.reduce((s, wi, i) => s + wi * (mean(gs[i]) - mw) ** 2, 0) / (k - 1);
  const lam = w.reduce((s, wi, i) => s + (1 - wi / W) ** 2 / (gs[i].length - 1), 0);
  const F = num / (1 + (2 * (k - 2) * lam) / (k * k - 1));
  const df2 = (k * k - 1) / (3 * lam);
  const all = gs.flat();
  const gm = mean(all);
  const ssT = all.reduce((s, v) => s + (v - gm) ** 2, 0);
  const ssB = gs.reduce((s, g) => s + g.length * (mean(g) - gm) ** 2, 0);
  return {
    ok: true,
    k,
    N: all.length,
    F,
    df1: k - 1,
    df2,
    p: fSf(F, k - 1, df2),
    eta2: ssT > 0 ? ssB / ssT : 0,
    means: gs.map(mean),
    ns: gs.map((g) => g.length),
  };
}

/** All pairwise Welch t-tests between groups, with Holm-adjusted p (post hoc for Welch ANOVA). */
export function welchPairwise(groups, labels = groups.map((_, i) => String(i + 1))) {
  const rows = [];
  for (let i = 0; i < groups.length; i++)
    for (let j = i + 1; j < groups.length; j++) {
      const r = welchT(groups[i], groups[j]);
      rows.push({
        a: labels[i],
        b: labels[j],
        diff: r.ok ? r.diff : null,
        p: r.ok ? r.p : null,
        ci: r.ok ? r.ci : null,
      });
    }
  const adj = holm(rows.map((r) => r.p ?? NaN));
  return rows.map((r, i) => ({ ...r, pAdj: adj[i] }));
}

/* ---------- multiplicity ---------- */

/** Holm step-down adjusted p-values (controls familywise error). NaN entries stay NaN and do not count. */
export function holm(ps) {
  const idx = ps
    .map((p, i) => [p, i])
    .filter(([p]) => Number.isFinite(p))
    .sort((a, b) => a[0] - b[0]);
  const m = idx.length;
  const out = ps.map(() => NaN);
  let run = 0;
  idx.forEach(([p, i], r) => {
    run = Math.max(run, Math.min(1, (m - r) * p));
    out[i] = run;
  });
  return out;
}

/** Benjamini-Hochberg adjusted p-values (q-values; control false discovery rate under independence/PRDS). */
export function benjaminiHochberg(ps) {
  const idx = ps
    .map((p, i) => [p, i])
    .filter(([p]) => Number.isFinite(p))
    .sort((a, b) => a[0] - b[0]);
  const m = idx.length;
  const out = ps.map(() => NaN);
  let run = 1;
  for (let r = m - 1; r >= 0; r--) {
    run = Math.min(run, Math.min(1, (idx[r][0] * m) / (r + 1)));
    out[idx[r][1]] = run;
  }
  return out;
}

/** Attach Holm and BH adjusted p-values to a family of `{ label, p }` rows. */
export const adjustFamily = (rows) => {
  const ps = rows.map((r) => r.p ?? NaN);
  const [h, b] = [holm(ps), benjaminiHochberg(ps)];
  return rows.map((r, i) => ({ ...r, pHolm: h[i], pBH: b[i] }));
};

/* ---------- counts: 2x2 tables ---------- */

const lchoose = (n, k) => lgamma(n + 1) - lgamma(k + 1) - lgamma(n - k + 1);

/**
 * 2x2 table [[a, b], [c, d]] (rows = groups, columns = outcome yes/no): Pearson chi-square (with and without Yates),
 * Fisher exact two-sided p (sum of tables no more likely than the observed), sample odds ratio with a Woolf (log
 * scale) 95% CI. Zero cells add 0.5 to every cell for the odds ratio only and the result says so.
 */
export function twoByTwo(table, { alpha = 0.05 } = {}) {
  const [[a, b], [c, d]] = table;
  if ([a, b, c, d].some((v) => !Number.isInteger(v) || v < 0))
    return fail("Counts must be whole numbers, 0 or more.");
  const n = a + b + c + d;
  const [r1, r2, c1, c2] = [a + b, c + d, a + c, b + d];
  if (!n || [r1, r2, c1, c2].some((v) => v === 0))
    return fail("A row or column has no students, so no comparison is possible.");
  const exp = [
    [(r1 * c1) / n, (r1 * c2) / n],
    [(r2 * c1) / n, (r2 * c2) / n],
  ];
  const chi = (yates) =>
    [a, b, c, d].reduce(
      (s, o, i) =>
        s + Math.max(0, Math.abs(o - exp[i >> 1][i & 1]) - yates) ** 2 / exp[i >> 1][i & 1],
      0,
    );
  const logp = (x) => lchoose(r1, x) + lchoose(r2, c1 - x) - lchoose(n, c1);
  const lo = Math.max(0, c1 - r2);
  const hi = Math.min(r1, c1);
  const pObs = Math.exp(logp(a));
  let pF = 0;
  for (let x = lo; x <= hi; x++)
    if (Math.exp(logp(x)) <= pObs * (1 + 1e-7)) pF += Math.exp(logp(x));
  const zero = [a, b, c, d].includes(0);
  const [A, B, C, D] = zero ? [a + 0.5, b + 0.5, c + 0.5, d + 0.5] : [a, b, c, d];
  const lor = Math.log((A * D) / (B * C));
  const se = Math.sqrt(1 / A + 1 / B + 1 / C + 1 / D);
  const z = normQuantile(1 - alpha / 2);
  const chi2 = chi(0);
  return {
    ok: true,
    n,
    minExpected: Math.min(...exp.flat()),
    chi2,
    chi2P: chi2Sf(chi2, 1),
    chi2Yates: chi(0.5),
    chi2YatesP: chi2Sf(chi(0.5), 1),
    fisherP: Math.min(1, pF),
    oddsRatio: zero ? (A * D) / (B * C) : (a * d) / (b * c),
    orCI: [Math.exp(lor - z * se), Math.exp(lor + z * se)],
    orCorrected: zero,
    rate1: a / r1,
    rate2: c / r2,
    riskDiff: a / r1 - c / r2,
    phi: Math.sqrt(chi2 / n),
  };
}

/* ---------- power and minimum detectable effect ---------- */

/** Two-sided power of a t test at standardised effect d. design "paired": n pairs; "two": n1, n2 per group. */
export function tPower(d, { design, n, n1, n2, alpha = 0.05 }) {
  const paired = design === "paired";
  const df = paired ? n - 1 : n1 + n2 - 2;
  if (!(df >= 1)) return NaN;
  const ncp = Math.abs(d) * (paired ? Math.sqrt(n) : Math.sqrt((n1 * n2) / (n1 + n2)));
  const tc = tQuantile(1 - alpha / 2, df);
  return Math.min(1, Math.max(0, 1 - nctCdf(tc, df, ncp) + nctCdf(-tc, df, ncp)));
}

/** Smallest standardised effect detected with the given power (default 80%) for this design and sample size. */
export function minDetectableEffect({ design, n, n1, n2, alpha = 0.05, power = 0.8 }) {
  const df = design === "paired" ? n - 1 : n1 + n2 - 2;
  if (!(df >= 1)) return fail("Too few students for a power calculation.");
  const f = (d) => tPower(d, { design, n, n1, n2, alpha });
  return { ok: true, d: bisect(f, 0, 30, power, true), power, alpha };
}
