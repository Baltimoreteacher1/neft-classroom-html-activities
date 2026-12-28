// Ratio Rush — the mathematics. Pure functions, no DOM, no game state.
// Lessons 3-1/3-2 (ratios, rates, unit rates), 3-3/3-4 (equivalent ratios in
// tables and graphs), 3-5 (compare ratio relationships), 3-8 (unit-rate
// problems). A rate is always a pair { d, t }: d miles in t minutes. Nothing is
// ever stored as a rounded decimal; comparisons use cross-products.

export function gcd(a, b) {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a || 1;
}

/** Simplest form of d : t. */
export function simplest(r) {
  const g = gcd(r.d, r.t);
  return { d: r.d / g, t: r.t / g };
}

/** True when a : b and c : d name the same rate (a·d = b·c). */
export function equivalent(r1, r2) {
  return r1.d * r2.t === r2.d * r1.t;
}

/** -1, 0, 1: is r1 slower, equal, faster than r2. */
export function compare(r1, r2) {
  const x = r1.d * r2.t - r2.d * r1.t;
  return x < 0 ? -1 : x > 0 ? 1 : 0;
}

/** Unit rate (miles per minute) as an exact fraction { n, d }. */
export function unitRate(r) {
  const s = simplest(r);
  return { n: s.d, d: s.t };
}

/** Distance covered after `minutes` at rate r, as an exact fraction { n, d }. */
export function distanceAt(r, minutes) {
  const g = gcd(r.d * minutes, r.t);
  return { n: (r.d * minutes) / g, d: r.t / g };
}

/** Minutes to cover `miles` at rate r, as an exact fraction { n, d }. */
export function timeFor(r, miles) {
  const g = gcd(miles * r.t, r.d);
  return { n: (miles * r.t) / g, d: r.d / g };
}

/** The ratio table a rate generates: k = 1..n rows of (k·d, k·t). */
export function table(r, n) {
  return Array.from({ length: n }, (_, i) => ({
    d: r.d * (i + 1),
    t: r.t * (i + 1),
  }));
}

/** "Add the same amount" — the additive misconception: from d:t to (d+k):(t+k). */
export function additive(r, k) {
  return { d: r.d + k, t: r.t + k };
}

/** A fraction as text: "3", "3/2", "1 1/2" when mixed. */
export function fracText(f, mixed = false) {
  const g = gcd(f.n, f.d);
  const n = f.n / g;
  const d = f.d / g;
  if (d === 1) return String(n);
  if (mixed && n > d) return `${Math.floor(n / d)} ${n % d}/${d}`;
  return `${n}/${d}`;
}

/** Value of an exact fraction. */
export const val = (f) => f.n / f.d;

/**
 * What a student typed, as an exact fraction { n, d } in lowest terms: "4.5",
 * "4,5", "9/2" and "4 1/2" are all 9/2. Null when it is not a number.
 */
export function parseAmount(raw) {
  const s = String(raw).trim().replace(",", ".");
  let n;
  let d = 1;
  if (/^(\d+\.?\d*|\.\d+)$/.test(s)) {
    d = 10 ** (s.split(".")[1] || "").length;
    n = Math.round(Number(s) * d);
  } else {
    const m = /^(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)$/.exec(s);
    if (!m || Number(m[3]) === 0) return null;
    d = Number(m[3]);
    n = Number(m[1] || 0) * d + Number(m[2]);
  }
  const g = gcd(n, d);
  return { n: n / g, d: d / g };
}

/** -1, 0, 1: is fraction a less than, equal to, more than b. */
export function compareAmounts(a, b) {
  return Math.sign(a.n * b.d - b.n * a.d);
}

/** A fraction as a student would write it: "4.5" when that is exact, else "5 1/7". */
export function amountText(f) {
  const hundredths = (f.n * 100) / f.d;
  return Number.isInteger(hundredths) ? String(hundredths / 100) : fracText(f, true);
}

/**
 * Typed words that would leave the arithmetic to the game: money written as a
 * division or finer than a cent, or a fraction that still has dividing to do.
 * @returns the message key, or null
 */
export function typedProblem(money, raw) {
  const value = parseAmount(raw);
  if (!value) return null;
  if (money) return String(raw).includes("/") || (value.n * 100) % value.d ? "rMoney" : null;
  const m = /(\d+)\s*\/\s*(\d+)\s*$/.exec(String(raw));
  return m && (Number(m[2]) === 1 || gcd(Number(m[1]), Number(m[2])) > 1) ? "rSimplest" : null;
}
