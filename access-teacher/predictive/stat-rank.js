// Rank-based tests for the Statistical lab: Mann-Whitney U, Wilcoxon signed-rank, Kruskal-Wallis and Dunn.
// These are the only comparisons appropriate for ordinal proficiency LEVELS, and they are robust choices for scale
// scores in small classes. Pure and deterministic. Exact p-values are used for small samples without ties; otherwise
// the tie-corrected normal approximation (with continuity correction for the two-sample and signed-rank tests).
import { median, ranks } from "./lab-stats.js";
import { chi2Sf, normQuantile, normSf } from "./stat-dist.js";
import { adjustFamily, clean } from "./stat-tests.js";

const fail = (reason) => ({ ok: false, reason });
const tieTerms = (values) => {
  const counts = new Map();
  for (const v of values) counts.set(v, (counts.get(v) || 0) + 1);
  return [...counts.values()].filter((t) => t > 1);
};
const EXACT_MW_MAX = 40; // n1 + n2 limit for the exact U distribution (counts stay exact below 2^53)
const EXACT_SR_MAX = 50; // n limit for the exact signed-rank distribution

/** Exact null distribution of the Mann-Whitney U: counts[u] over all C(m+n, m) arrangements (Gaussian binomial). */
export function mwCounts(m, n) {
  let p = [1];
  for (let i = 1; i <= m; i++) {
    const q = new Array(p.length + n + i).fill(0);
    p.forEach((v, k) => {
      q[k] += v;
      q[k + n + i] -= v;
    });
    for (let k = i; k < q.length; k++) q[k] += q[k - i];
    p = q.slice(0, i * n + 1);
  }
  return p;
}

/** Exact null distribution of the signed-rank sum W+ for n untied nonzero differences: counts[w], 2^n in total. */
export function signedRankCounts(n) {
  const top = (n * (n + 1)) / 2;
  const c = new Array(top + 1).fill(0);
  c[0] = 1;
  for (let r = 1; r <= n; r++) for (let w = top; w >= r; w--) c[w] += c[w - r];
  return c;
}

const cumulative = (counts) => {
  const total = counts.reduce((s, v) => s + v, 0);
  let run = 0;
  return counts.map((v) => (run += v) / total);
};
/** Smallest x with P(X <= x) >= prob, as R's quantile functions return it. */
const qDiscrete = (cdf, prob) => {
  const i = cdf.findIndex((v) => v >= prob - 1e-12);
  return i < 0 ? cdf.length - 1 : i;
};

/**
 * Mann-Whitney U for two independent groups, comparing group x with group y.
 * p: exact when n1 + n2 <= 40 and no ties, otherwise normal with tie and continuity correction (as scipy).
 * Effect: rank-biserial r = 2*U1/(n1*n2) - 1 (positive when x tends higher) and probability of superiority.
 * Shift: Hodges-Lehmann median of all x - y differences with a distribution-free CI (R's wilcox.test construction;
 * exact when untied, normal-approximation order statistics otherwise); `confidence` is the achieved coverage.
 */
export function mannWhitney(x, y, { alpha = 0.05 } = {}) {
  const a = clean(x);
  const b = clean(y);
  const [n1, n2] = [a.length, b.length];
  if (!n1 || !n2) return fail("Each group needs at least 1 value.");
  const all = [...a, ...b];
  const r = ranks(all);
  const u1 = r.slice(0, n1).reduce((s, v) => s + v, 0) - (n1 * (n1 + 1)) / 2;
  const u2 = n1 * n2 - u1;
  const ties = tieTerms(all);
  const exact = !ties.length && n1 + n2 <= EXACT_MW_MAX;
  const mn = n1 * n2;
  const cdf = exact ? cumulative(mwCounts(n1, n2)) : null;
  let p;
  let sigma;
  if (exact) p = Math.min(1, 2 * cdf[Math.min(u1, u2)]);
  else {
    const N = n1 + n2;
    const tieAdj = ties.reduce((s, t) => s + (t ** 3 - t), 0) / (N * (N - 1));
    sigma = Math.sqrt((mn / 12) * (N + 1 - tieAdj));
    p = sigma > 0 ? Math.min(1, 2 * normSf((Math.max(u1, u2) - mn / 2 - 0.5) / sigma)) : 1;
  }
  const diffs = [];
  for (const u of a) for (const v of b) diffs.push(u - v);
  diffs.sort((p1, q1) => p1 - q1);
  let qu;
  if (exact) qu = qDiscrete(cdf, alpha / 2);
  else qu = Math.round(mn / 2 - normQuantile(1 - alpha / 2) * (sigma ?? 0));
  qu = Math.max(1, qu);
  const lo = diffs[Math.min(qu, mn) - 1];
  const hi = diffs[Math.max(mn - qu, 0)];
  const confidence = exact ? 1 - 2 * cdf[qu - 1] : 1 - alpha;
  return {
    ok: true,
    n1,
    n2,
    u1,
    u2,
    p,
    method: exact ? "exact" : "normal approximation (tie-corrected)",
    ties: ties.length > 0,
    rankBiserial: (2 * u1) / mn - 1,
    probSuperiority: u1 / mn,
    shift: median(diffs),
    shiftCI: [lo, hi],
    confidence,
  };
}

const walsh = (d) => {
  const w = [];
  for (let i = 0; i < d.length; i++) for (let j = i; j < d.length; j++) w.push((d[i] + d[j]) / 2);
  return w.sort((p, q) => p - q);
};

/**
 * Wilcoxon signed-rank test on within-student differences. Zero differences are dropped (reported in `zeros`).
 * p: exact when n <= 50 nonzero and no tied |d|; otherwise normal with tie and continuity correction.
 * Effect: matched-pairs rank-biserial r = (W+ - W-)/(W+ + W-). Location: Hodges-Lehmann pseudomedian (median of
 * Walsh averages of the nonzero differences) with a distribution-free CI.
 */
export function wilcoxonSignedRank(diffs, { alpha = 0.05 } = {}) {
  const all = clean(diffs);
  const d = all.filter((v) => v !== 0);
  const n = d.length;
  if (!n) return fail("Every difference is zero (or there are none), so there is nothing to rank.");
  const abs = d.map(Math.abs);
  const r = ranks(abs);
  const wPlus = d.reduce((s, v, i) => s + (v > 0 ? r[i] : 0), 0);
  const total = (n * (n + 1)) / 2;
  const wMinus = total - wPlus;
  const ties = tieTerms(abs);
  const exact = !ties.length && n <= EXACT_SR_MAX;
  const cdf = exact ? cumulative(signedRankCounts(n)) : null;
  const mu = total / 2;
  const sigma = Math.sqrt(
    (n * (n + 1) * (2 * n + 1) - 0.5 * ties.reduce((s, t) => s + t * (t * t - 1), 0)) / 24,
  );
  const p = exact
    ? Math.min(1, 2 * cdf[Math.min(wPlus, wMinus)])
    : Math.min(1, 2 * normSf((Math.max(wPlus, wMinus) - mu - 0.5) / sigma));
  const w = walsh(d);
  const qu = Math.max(
    1,
    exact ? qDiscrete(cdf, alpha / 2) : Math.round(mu - normQuantile(1 - alpha / 2) * sigma),
  );
  return {
    ok: true,
    n,
    zeros: all.length - n,
    wPlus,
    wMinus,
    p,
    method: exact ? "exact" : "normal approximation (tie-corrected)",
    ties: ties.length > 0,
    rankBiserial: (wPlus - wMinus) / total,
    pseudomedian: median(w),
    pseudomedianCI: [w[Math.min(qu, w.length) - 1], w[Math.max(total - qu, 0)]],
    confidence: exact ? 1 - 2 * cdf[qu - 1] : 1 - alpha,
  };
}

/**
 * Kruskal-Wallis H (tie-corrected), chi-square p with k - 1 df. Effect sizes: epsilon^2 = H / (n - 1) and
 * eta^2_H = (H - k + 1)/(n - k). Groups with no values are ignored; needs 2+ groups.
 */
export function kruskalWallis(groups) {
  const gs = groups.map(clean).filter((g) => g.length);
  const k = gs.length;
  if (k < 2) return fail("At least 2 groups are needed.");
  const all = gs.flat();
  const n = all.length;
  const r = ranks(all);
  const tieAdj = tieTerms(all).reduce((s, t) => s + (t ** 3 - t), 0);
  if (tieAdj === n ** 3 - n) return fail("Every value is identical.");
  let pos = 0;
  const sums = gs.map((g) => {
    const s = r.slice(pos, pos + g.length).reduce((a, v) => a + v, 0);
    pos += g.length;
    return s;
  });
  const hRaw =
    (12 / (n * (n + 1))) * sums.reduce((s, v, i) => s + (v * v) / gs[i].length, 0) - 3 * (n + 1);
  const H = hRaw / (1 - tieAdj / (n ** 3 - n));
  return {
    ok: true,
    k,
    N: n,
    H,
    df: k - 1,
    p: chi2Sf(H, k - 1),
    epsilon2: H / (n - 1),
    eta2H: Math.max(0, (H - k + 1) / (n - k)),
    meanRanks: sums.map((s, i) => s / gs[i].length),
    ns: gs.map((g) => g.length),
  };
}

/** Dunn pairwise comparisons after Kruskal-Wallis: z from mean-rank differences with tie correction; Holm and BH adjusted. */
export function dunn(groups, labels = groups.map((_, i) => String(i + 1))) {
  const keep = groups.map((g, i) => [clean(g), labels[i]]).filter(([g]) => g.length);
  const all = keep.flatMap(([g]) => g);
  const n = all.length;
  const r = ranks(all);
  const tieAdj = tieTerms(all).reduce((s, t) => s + (t ** 3 - t), 0);
  const varBase = (n * (n + 1)) / 12 - tieAdj / (12 * (n - 1));
  let pos = 0;
  const mr = keep.map(([g]) => {
    const m = r.slice(pos, pos + g.length).reduce((a, v) => a + v, 0) / g.length;
    pos += g.length;
    return m;
  });
  const rows = [];
  for (let i = 0; i < keep.length; i++)
    for (let j = i + 1; j < keep.length; j++) {
      const z =
        (mr[i] - mr[j]) / Math.sqrt(varBase * (1 / keep[i][0].length + 1 / keep[j][0].length));
      rows.push({
        label: `${keep[i][1]} vs ${keep[j][1]}`,
        z,
        p: Math.min(1, 2 * normSf(Math.abs(z))),
      });
    }
  return adjustFamily(rows);
}

/**
 * Friedman test for the SAME students measured under k conditions (e.g. growth in k different year pairs): `rows` is
 * one array of k values per student (complete cases). Tie-corrected chi-square with k - 1 df; Kendall's W = Q/(n(k-1))
 * is the effect size (0 = no consistent ordering, 1 = every student orders the conditions identically).
 */
export function friedman(rows) {
  const data = rows.filter((r) => r.length >= 2 && r.every(Number.isFinite));
  const n = data.length;
  const k = data[0]?.length;
  if (n < 2 || !k || k < 3) return fail("Friedman needs at least 2 students measured on 3 or more conditions.");
  const rankRows = data.map((r) => ranks(r));
  const sums = Array.from({ length: k }, (_, j) => rankRows.reduce((s, r) => s + r[j], 0));
  const tieSum = data.reduce((s, r) => s + tieTerms(r).reduce((a, t) => a + (t ** 3 - t), 0), 0);
  const denom = 1 - tieSum / (n * k * (k * k - 1));
  if (!(denom > 0)) return fail("Every student has identical values across conditions.");
  const Q = ((12 / (n * k * (k + 1))) * sums.reduce((s, v) => s + v * v, 0) - 3 * n * (k + 1)) / denom;
  return { ok: true, n, k, Q, df: k - 1, p: chi2Sf(Q, k - 1), kendallW: Q / (n * (k - 1)), meanRanks: sums.map((s) => s / n) };
}
