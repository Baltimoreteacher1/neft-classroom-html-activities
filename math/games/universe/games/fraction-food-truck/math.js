// Fraction Food Truck — the mathematics. Pure functions, no DOM.
// Exact fractions { n, d } only; no decimals are ever compared.

export const gcd = (a, b) => {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a || 1;
};
export const lcm = (a, b) => (a / gcd(a, b)) * b;
export const F = (n, d = 1) => {
  const g = gcd(n, d) * (d < 0 ? -1 : 1);
  return { n: n / g, d: d / g };
};
export const add = (a, b) => F(a.n * b.d + b.n * a.d, a.d * b.d);
export const sub = (a, b) => F(a.n * b.d - b.n * a.d, a.d * b.d);
export const mul = (a, b) => F(a.n * b.n, a.d * b.d);
export const div = (a, b) => F(a.n * b.d, a.d * b.n);
export const cmp = (a, b) => Math.sign(a.n * b.d - b.n * a.d);
export const eq = (a, b) => cmp(a, b) === 0;
export const min = (a, b) => (cmp(a, b) <= 0 ? a : b);
export const isZero = (a) => a.n === 0;
export const floor = (a) => Math.floor(a.n / a.d);
export const ceil = (a) => Math.ceil(a.n / a.d);
export const val = (a) => a.n / a.d;

/** "3/4", "2", "2 1/4" (mixed when improper). */
export function text(f, mixed = true) {
  if (f.d === 1) return String(f.n);
  if (mixed && Math.abs(f.n) > f.d) {
    const w = Math.trunc(f.n / f.d);
    return `${w} ${Math.abs(f.n) % f.d}/${f.d}`;
  }
  return `${f.n}/${f.d}`;
}

/** What a student typed: 3, 3/4, 7/4, 1 3/4, 1.5 or 1,5. Null when it is not a number above zero. */
export function parse(s) {
  const t = String(s).trim().replace(/\s*\/\s*/, "/").replace(/\s+/g, " ");
  let m = /^(?:(\d{1,3}) )?(\d{1,3})\/(\d{1,3})$/.exec(t);
  let f = null;
  if (m) {
    if (!Number(m[3])) return null;
    f = F(Number(m[1] || 0) * Number(m[3]) + Number(m[2]), Number(m[3]));
  } else {
    m = /^(\d{0,3})(?:[.,](\d{1,3}))?$/.exec(t);
    if (!m || (!m[1] && !m[2])) return null;
    const k = 10 ** (m[2] || "").length;
    f = F(Number(m[1] || 0) * k + Number(m[2] || 0), k);
  }
  return f.n > 0 ? f : null;
}

/** Whole number of portions of size p in t, and what is left. */
export function portions(t, p) {
  const whole = floor(div(t, p));
  return { whole, left: sub(t, mul(F(whole), p)) };
}

/**
 * Serve `count` servings of size `p` from a batch `t`: what each serving gets,
 * in order (a serving the batch cannot fill gets what is left, maybe nothing),
 * and what stays behind.
 */
export function serveCount(t, p, count) {
  let rest = t;
  const got = [];
  for (let i = 0; i < count; i++) {
    const g = min(p, rest);
    got.push(g);
    rest = sub(rest, g);
  }
  return { got, rest };
}

/**
 * Portion a batch into `count` servings; `count` may be a fraction (2 1/4 bowls is two
 * full bowls and a quarter of one). A batch that cannot fill them all is split evenly,
 * so every serving gets the same and every one is under its line.
 */
export function portionOut(t, p, count) {
  const c = typeof count === "number" ? F(count) : count;
  const n = ceil(c);
  if (cmp(mul(p, c), t) > 0) return { got: Array.from({ length: n }, () => div(t, F(n))), rest: F(0) };
  const got = Array.from({ length: n }, (_, i) => (cmp(F(i + 1), c) <= 0 ? p : mul(p, sub(c, F(i)))));
  return { got, rest: sub(t, mul(p, c)) };
}

/** Which slip a wrong quotient is, in the site's misconception vocabulary. */
export function slip(dividend, divisor, answer) {
  if (eq(answer, div(dividend, divisor))) return undefined;
  if (eq(answer, mul(dividend, divisor))) return "fraction-no-reciprocal";
  if (eq(answer, div(divisor, dividend))) return "op-reversed-division";
  return undefined;
}
