// Seeded resampling for the Statistical lab: percentile and BCa bootstrap intervals and permutation tests.
// Pure and deterministic: every draw comes from the shared mulberry32 generator, so the same data and seed always
// give the same answer (a teacher can reprint a result and get identical numbers).
import { rng } from "../../access-practice-lab/src/predict/stats.js";
import { quantile } from "./lab-stats.js";
import { normCdf, normQuantile } from "./stat-dist.js";

const fail = (reason) => ({ ok: false, reason });

/** Fraction of `boots` below `theta`, counting exact ties as half (the mid-rank convention scipy uses). */
const below = (boots, theta) =>
  (boots.filter((b) => b < theta).length + 0.5 * boots.filter((b) => b === theta).length) /
  boots.length;

/**
 * BCa adjusted percentile levels from the bootstrap statistics and the leave-one-out (jackknife) statistics.
 * Returns { lo, hi, z0, a } or null when the bias constant is infinite (all bootstrap values on one side).
 */
export function bcaLevels(theta, boots, jack, alpha = 0.05) {
  const frac = below(boots, theta);
  if (frac <= 0 || frac >= 1) return null;
  const z0 = normQuantile(frac);
  const jm = jack.reduce((s, v) => s + v, 0) / jack.length;
  const num = jack.reduce((s, v) => s + (jm - v) ** 3, 0);
  const den = 6 * jack.reduce((s, v) => s + (jm - v) ** 2, 0) ** 1.5;
  const a = den > 0 ? num / den : 0;
  const adj = (zq) => normCdf(z0 + (z0 + zq) / (1 - a * (z0 + zq)));
  return { lo: adj(normQuantile(alpha / 2)), hi: adj(normQuantile(1 - alpha / 2)), z0, a };
}

/**
 * Bootstrap CI for any statistic. `data` is an array of items (students or pairs); `stat(items)` returns a number.
 * Items are resampled with replacement (within `strata` labels when given, so two groups keep their sizes).
 * method "percentile" or "bca" (BCa falls back to percentile and says so when its constants are undefined).
 */
export function bootstrapCI(
  data,
  stat,
  { B = 4000, seed = 1, alpha = 0.05, method = "bca", strata = null } = {},
) {
  const n = data.length;
  if (n < 2) return fail("At least 2 items are needed to resample.");
  const theta = stat(data);
  if (!Number.isFinite(theta)) return fail("The statistic is undefined on these data.");
  const groups = strata
    ? [...new Set(strata)].map((s) => data.map((_, i) => i).filter((i) => strata[i] === s))
    : [data.map((_, i) => i)];
  const { uniform } = rng(seed);
  const boots = [];
  for (let b = 0; b < B; b++) {
    const idx = groups.flatMap((g) => g.map(() => g[Math.floor(uniform() * g.length)]));
    const v = stat(idx.map((i) => data[i]));
    if (Number.isFinite(v)) boots.push(v);
  }
  if (boots.length < B * 0.9) return fail("Too many resamples had an undefined statistic.");
  let lo = alpha / 2;
  let hi = 1 - alpha / 2;
  let used = "percentile";
  let note = null;
  if (method === "bca") {
    const jack = data.map((_, i) => stat(data.filter((__, j) => j !== i))).filter(Number.isFinite);
    const lv = jack.length === n ? bcaLevels(theta, boots, jack, alpha) : null;
    if (lv) {
      [lo, hi, used] = [lv.lo, lv.hi, "bca"];
    } else note = "BCa constants were undefined, so the percentile interval is shown.";
  }
  return {
    ok: true,
    theta,
    ci: [quantile(boots, lo), quantile(boots, hi)],
    method: used,
    B: boots.length,
    seed,
    note,
  };
}

const meanOf = (v) => v.reduce((s, x) => s + x, 0) / v.length;
const EXACT_LIMIT = 200000;
const choose = (n, k) => {
  let c = 1;
  for (let i = 1; i <= k; i++) c = (c * (n - k + i)) / i;
  return Math.round(c);
};

/**
 * p-value from a null sample. Two-sided is twice the smaller one-sided tail (capped at 1), as scipy defines it, which
 * stays valid when the null distribution is not symmetric (unequal group sizes). Relative tolerance 1e-9 on ties;
 * Monte Carlo adds 1 to both counts so a p-value is never 0.
 */
const pFrom = (nulls, obs, alternative, exact) => {
  const tol = 1e-9 * Math.max(1, Math.abs(obs));
  const tail = (hits) => (exact ? hits / nulls.length : (hits + 1) / (nulls.length + 1));
  const greater = tail(nulls.filter((t) => t >= obs - tol).length);
  const less = tail(nulls.filter((t) => t <= obs + tol).length);
  return alternative === "greater" ? greater : alternative === "less" ? less : Math.min(1, 2 * Math.min(greater, less));
};

/**
 * Permutation test. `paired: true` flips the sign of each difference (a = differences); otherwise group labels
 * are shuffled between a and b. Default statistic is the mean difference. Exact enumeration when there are at most
 * 200,000 arrangements, else B seeded random permutations (p = (hits + 1)/(B + 1)). Two-sided unless `alternative`
 * is "greater" or "less".
 */
export function permutationTest({
  a,
  b = [],
  paired = false,
  statistic = null,
  B = 10000,
  seed = 1,
  alternative = "two-sided",
}) {
  const x = a.filter(Number.isFinite);
  const y = b.filter(Number.isFinite);
  if (paired ? x.length < 2 : x.length < 1 || y.length < 1 || x.length + y.length < 3)
    return fail("Too few values to permute.");
  const stat = statistic || (paired ? (d) => meanOf(d) : (u, v) => meanOf(u) - meanOf(v));
  const obs = paired ? stat(x) : stat(x, y);
  const nulls = [];
  let exact = false;
  if (paired) {
    const n = x.length;
    exact = 2 ** n <= EXACT_LIMIT;
    if (exact)
      for (let m = 0; m < 2 ** n; m++) nulls.push(stat(x.map((v, i) => (m & (1 << i) ? -v : v))));
    else {
      const { uniform } = rng(seed);
      for (let k = 0; k < B; k++) nulls.push(stat(x.map((v) => (uniform() < 0.5 ? -v : v))));
    }
  } else {
    const all = [...x, ...y];
    const n1 = x.length;
    exact = choose(all.length, n1) <= EXACT_LIMIT;
    if (exact) {
      const pick = [];
      const walk = (start) => {
        if (pick.length === n1) {
          const inA = new Set(pick);
          nulls.push(
            stat(
              pick.map((i) => all[i]),
              all.filter((_, i) => !inA.has(i)),
            ),
          );
          return;
        }
        for (let i = start; i < all.length; i++) {
          pick.push(i);
          walk(i + 1);
          pick.pop();
        }
      };
      walk(0);
    } else {
      const { uniform } = rng(seed);
      for (let k = 0; k < B; k++) {
        const s = all.slice();
        for (let i = s.length - 1; i > 0; i--) {
          const j = Math.floor(uniform() * (i + 1));
          [s[i], s[j]] = [s[j], s[i]];
        }
        nulls.push(stat(s.slice(0, n1), s.slice(n1)));
      }
    }
  }
  return {
    ok: true,
    observed: obs,
    p: pFrom(nulls, obs, alternative, exact),
    permutations: nulls.length,
    exact,
    seed: exact ? null : seed,
  };
}
