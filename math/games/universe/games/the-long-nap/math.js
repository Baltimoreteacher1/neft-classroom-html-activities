// The Long Nap — whole-number arithmetic. No DOM, no state.
//
// One law runs the game: a sleeper of s years is awake in year Y when s divides Y.

export const gcd = (a, b) => {
  while (b) [a, b] = [b, a % b];
  return a;
};
export const lcm = (a, b) => (a / gcd(a, b)) * b;
export const divides = (s, y) => y % s === 0;
export const product = (list) => list.reduce((a, b) => a * b, 1);
export const sum = (list) => list.reduce((a, b) => a + b, 0);
export const isPrime = (n) => {
  if (n < 2) return false;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
  return true;
};

/** 72 -> [2, 2, 2, 3, 3] */
export function primes(n) {
  const out = [];
  for (let d = 2; n > 1; d++)
    while (n % d === 0) {
      out.push(d);
      n /= d;
    }
  return out;
}
export const factors = (n) => {
  const out = [];
  for (let d = 1; d <= n; d++) if (n % d === 0) out.push(d);
  return out;
};
/** [2, 2, 2, 3, 3] -> [[2, 3], [3, 2]] */
export function powers(list) {
  const out = [];
  for (const p of [...list].sort((a, b) => a - b)) {
    const last = out.at(-1);
    if (last && last[0] === p) last[1]++;
    else out.push([p, 1]);
  }
  return out;
}

/** What a student typed, as a whole number from lo to hi, or null. */
export function parseWhole(text, lo = 1, hi = 999) {
  const s = String(text).trim();
  if (!/^\d{1,4}$/.test(s)) return null;
  const n = Number(s);
  return n >= lo && n <= hi ? n : null;
}

/** Common factors of two years, longest first. */
export const commonFactors = (a, b) => factors(gcd(a, b)).reverse();

/** Every way to share a list of primes between two nests that both sleep at most `limit`. */
export function shares(n, limit) {
  const out = [];
  for (const a of factors(n)) if (a > 1 && a <= n / a && n / a <= limit) out.push([a, n / a]);
  return out;
}

/** Sleeps from lo to hi whose first meeting with a visitor every `owl` years comes after year `through`. */
export function hidden(owl, lo, hi, through) {
  const out = [];
  for (let s = lo; s <= hi; s++) if (lcm(s, owl) > through) out.push(s);
  return out;
}
/** Second sleeps from 1 to hi whose first duet with `a` is in year `duet`. */
export function partners(a, duet, hi) {
  const out = [];
  for (let t = 1; t <= hi; t++) if (lcm(a, t) === duet) out.push(t);
  return out;
}
