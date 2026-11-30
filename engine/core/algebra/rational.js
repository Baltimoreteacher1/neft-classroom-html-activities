// Exact rational arithmetic on BigInt. Browser + Node, no dependencies.
// A Rational is the frozen object { n: bigint, d: bigint } with d > 0 and gcd(n, d) = 1.

const gcd = (a, b) => {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b) [a, b] = [b, a % b];
  return a;
};

export function q(n, d = 1n) {
  n = BigInt(n);
  d = BigInt(d);
  if (d === 0n) throw new RangeError("division by zero");
  if (d < 0n) {
    n = -n;
    d = -d;
  }
  const g = gcd(n, d) || 1n;
  return Object.freeze({ n: n / g, d: d / g });
}

export const ZERO = q(0);
export const ONE = q(1);

export const add = (a, b) => q(a.n * b.d + b.n * a.d, a.d * b.d);
export const sub = (a, b) => q(a.n * b.d - b.n * a.d, a.d * b.d);
export const mul = (a, b) => q(a.n * b.n, a.d * b.d);
export const div = (a, b) => {
  if (b.n === 0n) throw new RangeError("division by zero");
  return q(a.n * b.d, a.d * b.n);
};
export const neg = (a) => q(-a.n, a.d);
export const isZero = (a) => a.n === 0n;
export const isInt = (a) => a.d === 1n;
export const eq = (a, b) => a.n === b.n && a.d === b.d;
export const cmp = (a, b) => {
  const l = a.n * b.d;
  const r = b.n * a.d;
  return l < r ? -1 : l > r ? 1 : 0;
};
export const sign = (a) => (a.n < 0n ? -1 : a.n > 0n ? 1 : 0);

export function pow(a, k) {
  if (!Number.isInteger(k)) throw new RangeError("integer exponent required");
  if (k < 0) return pow(div(ONE, a), -k);
  let out = ONE;
  for (let i = 0; i < k; i++) out = mul(out, a);
  return out;
}

/** "12", "-3.5", "0,25" (comma only when allowed), "7/2" -> Rational, or null. */
export function parseNumber(text, { decimalComma = false } = {}) {
  let s = String(text).trim().replace(/−/g, "-");
  if (decimalComma) s = s.replace(",", ".");
  let m = /^(-?)(\d+)(?:\.(\d+))?$/.exec(s);
  if (m) {
    const frac = m[3] ?? "";
    const n = BigInt(m[2] + frac) * (m[1] ? -1n : 1n);
    return q(n, 10n ** BigInt(frac.length));
  }
  m = /^(-?\d+)\s*\/\s*(\d+)$/.exec(s);
  if (m && BigInt(m[2]) !== 0n) return q(BigInt(m[1]), BigInt(m[2]));
  return null;
}

/** Terminating decimal digits needed for d, or -1 if d has a prime factor other than 2 or 5. */
function decimalPlaces(d) {
  let twos = 0;
  let fives = 0;
  while (d % 2n === 0n) {
    d /= 2n;
    twos++;
  }
  while (d % 5n === 0n) {
    d /= 5n;
    fives++;
  }
  return d === 1n ? Math.max(twos, fives) : -1;
}

/**
 * Student-facing text: integers, short terminating decimals, otherwise a fraction.
 * `decimalMark` is "." (English) or "," (Spanish decimal-comma view).
 */
export function format(a, { decimalMark = ".", maxPlaces = 4 } = {}) {
  if (isInt(a)) return a.n.toString();
  const places = decimalPlaces(a.d);
  if (places > 0 && places <= maxPlaces) {
    const scaled = ((a.n < 0n ? -a.n : a.n) * 10n ** BigInt(places)) / a.d;
    let digits = scaled.toString().padStart(places + 1, "0");
    digits = `${digits.slice(0, -places)}${decimalMark}${digits.slice(-places)}`;
    return (a.n < 0n ? "-" : "") + digits;
  }
  return `${a.n}/${a.d}`;
}

export const toNumber = (a) => Number(a.n) / Number(a.d);
