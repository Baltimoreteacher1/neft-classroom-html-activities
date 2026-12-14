// Distribution functions for the Statistical lab (pure, deterministic). stat-core.js keeps its incomplete-beta
// helpers private and supplies only the Student t; the F, chi-square, normal and noncentral t laws needed by the
// lab's tests are built here from the same Lanczos log-gamma and Lentz continued fraction, accurate to about 1e-13.
import { normalInv } from "../../access-practice-lab/src/predict/stats.js";
import { tCdf } from "./stat-core.js";

const LANCZOS = [
  0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
  -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6,
  1.5056327351493116e-7,
];
/** Natural log of the gamma function. */
export function lgamma(x) {
  if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - lgamma(1 - x);
  const z = x - 1;
  let a = LANCZOS[0];
  const t = z + 7.5;
  for (let i = 1; i < 9; i++) a += LANCZOS[i] / (z + i);
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(a);
}

function betaCf(a, b, x) {
  const tiny = 1e-300;
  const guard = (v) => (Math.abs(v) < tiny ? tiny : v);
  let c = 1;
  let d = 1 / guard(1 - ((a + b) * x) / (a + 1));
  let f = d;
  for (let m = 1; m <= 1000; m++) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((a + m2 - 1) * (a + m2));
    d = 1 / guard(1 + aa * d);
    c = guard(1 + aa / c);
    f *= d * c;
    aa = (-(a + m) * (a + b + m) * x) / ((a + m2) * (a + m2 + 1));
    d = 1 / guard(1 + aa * d);
    c = guard(1 + aa / c);
    const del = d * c;
    f *= del;
    if (Math.abs(del - 1) < 1e-15) break;
  }
  return f;
}
/** Regularised incomplete beta I_x(a, b). */
export function betai(a, b, x) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const bt = Math.exp(
    lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x),
  );
  return x < (a + 1) / (a + b + 2)
    ? (bt * betaCf(a, b, x)) / a
    : 1 - (bt * betaCf(b, a, 1 - x)) / b;
}

/** Regularised upper incomplete gamma Q(a, x). */
function gammaQ(a, x) {
  if (x <= 0) return 1;
  if (x < a + 1) {
    let ap = a;
    let sum = 1 / a;
    let del = sum;
    for (let n = 0; n < 1000; n++) {
      ap += 1;
      del *= x / ap;
      sum += del;
      if (Math.abs(del) < Math.abs(sum) * 1e-16) break;
    }
    return 1 - sum * Math.exp(-x + a * Math.log(x) - lgamma(a));
  }
  const tiny = 1e-300;
  let b = x + 1 - a;
  let c = 1 / tiny;
  let d = 1 / b;
  let hh = d;
  for (let i = 1; i < 1000; i++) {
    const an = -i * (i - a);
    b += 2;
    d = an * d + b;
    if (Math.abs(d) < tiny) d = tiny;
    c = b + an / c;
    if (Math.abs(c) < tiny) c = tiny;
    d = 1 / d;
    const del = d * c;
    hh *= del;
    if (Math.abs(del - 1) < 1e-16) break;
  }
  return Math.exp(-x + a * Math.log(x) - lgamma(a)) * hh;
}

/** Standard normal upper tail, accurate in the far tail (stat helpers elsewhere use a 1.5e-7 approximation). */
export function normSf(z) {
  const q = 0.5 * gammaQ(0.5, (z * z) / 2);
  return z >= 0 ? q : 1 - q;
}
/** Standard normal CDF. */
export const normCdf = (z) => normSf(-z);
/** Standard normal quantile (Acklam, relative error about 1e-9). */
export const normQuantile = normalInv;
/** Chi-square upper tail P(X >= x) with k degrees of freedom. */
export const chi2Sf = (x, k) => (x <= 0 ? 1 : gammaQ(k / 2, x / 2));
/** F upper tail P(F >= f) with (d1, d2) degrees of freedom. */
export const fSf = (f, d1, d2) => (f <= 0 ? 1 : betai(d2 / 2, d1 / 2, d2 / (d2 + d1 * f)));
/** Two-sided Student t p-value. */
export const tTwoSided = (t, df) => Math.min(1, 2 * (1 - tCdf(Math.abs(t), df)));

/**
 * Noncentral t CDF P(T <= t) with `df` degrees of freedom and noncentrality `ncp`: Lenth's AS 243 series.
 * Used for exact confidence limits on standardised effects and for power. Reliable for |ncp| <= 37.
 */
export function nctCdf(t, df, ncp) {
  if (ncp === 0) return tCdf(t, df);
  const neg = t < 0;
  const tt = neg ? -t : t;
  const del = neg ? -ncp : ncp;
  const x = (tt * tt) / (tt * tt + df);
  let tnc = 0;
  if (x > 0) {
    const lambda = del * del;
    let p = 0.5 * Math.exp(-0.5 * lambda);
    let q = Math.sqrt(2 / Math.PI) * p * del;
    let s = 0.5 - p;
    let a = 0.5;
    const b = 0.5 * df;
    const rxb = (1 - x) ** b;
    const albeta = 0.5 * Math.log(Math.PI) + lgamma(b) - lgamma(0.5 + b);
    let xodd = betai(a, b, x);
    let godd = 2 * rxb * Math.exp(a * Math.log(x) - albeta);
    tnc = b * x;
    let xeven = tnc < 2.2e-16 ? tnc : 1 - rxb;
    let geven = tnc * rxb;
    tnc = p * xodd + q * xeven;
    for (let it = 1; it <= 1000; it++) {
      a += 1;
      xodd -= godd;
      xeven -= geven;
      godd *= (x * (a + b - 1)) / a;
      geven *= (x * (a + b - 0.5)) / (a + 0.5);
      p *= lambda / (2 * it);
      q *= lambda / (2 * it + 1);
      tnc += p * xodd + q * xeven;
      s -= p;
      if (s < -1e-10) break;
      if (s <= 0 && it > 1) break;
      if (Math.abs(2 * s * (xodd - godd)) < 1e-13) break;
    }
  }
  tnc += normCdf(-del);
  return neg ? Math.max(0, 1 - Math.min(tnc, 1)) : Math.min(tnc, 1);
}

/** Smallest-error bisection for a monotone function; returns the x where f(x) crosses `target`. */
export function bisect(f, lo, hi, target, increasing = true) {
  let a = lo;
  let b = hi;
  for (let i = 0; i < 200 && b - a > 1e-12 * Math.max(1, Math.abs(a)); i++) {
    const m = (a + b) / 2;
    const below = f(m) < target;
    if (below === increasing) a = m;
    else b = m;
  }
  return (a + b) / 2;
}
