// Family explainers: the mathematics behind every "tap to try" (pure, browser + Node, no DOM).
// Every quantity here is a whole number, so equality of ratios and fractions is exact by cross-multiplying
// (BigInt, no rounding). Self-contained on purpose: engine/ is not copied into dist/, so a browser import from it
// would 404 in production. The player (./player.js) only draws what these functions return.
// Tests: tools/family-explainers.test.mjs.
const crossEqual = (a, b, c, d) => BigInt(a) * BigInt(d) === BigInt(b) * BigInt(c);

/** A small seeded generator, so "New problem" is reproducible in tests. */
export function rng(seed = 1) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}
const pick = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));

// ── Ratio tables ─────────────────────────────────────────────────────
/** One row of a ratio table: both quantities times the same number. */
export const scaleRow = (a, b, k) => ({ a: a * k, b: b * k, k });
/** Two pairs name the same ratio when a·d = b·c (exact, integers or rationals). */
export const sameRatio = (a, b, c, d) => crossEqual(a, b, c, d);
/** Adding the same number to both parts versus multiplying both parts. */
export function addVersusMultiply(a, b, n) {
  const added = { a: a + n, b: b + n };
  const times = { a: a * n, b: b * n };
  return { added, addedSame: sameRatio(a, b, added.a, added.b), times, timesSame: sameRatio(a, b, times.a, times.b) };
}
/** A missing-value problem: base a:b, a new row with a·k given and b·k missing. */
export function ratioProblem(seed) {
  const r = rng(seed);
  let a = pick(r, 1, 5);
  let b = pick(r, 2, 7);
  if (a === b) b += 1;
  const k = pick(r, 2, 6);
  return { a, b, k, given: a * k, answer: b * k };
}
/** Compare a typed value with the answer: "right", "low" or "high" (never the answer itself). */
export function compare(value, answer) {
  const v = Number(String(value).trim().replace(",", "."));
  if (!Number.isFinite(v) || String(value).trim() === "") return "empty";
  return v === answer ? "right" : v < answer ? "low" : "high";
}

// ── Equivalent fractions ─────────────────────────────────────────────
/** Split every piece of n/d into k equal pieces: (n·k)/(d·k). */
export const splitPieces = (n, d, k) => ({ n: n * k, d: d * k, k });
/** Exact: do two fractions name the same amount? */
export const sameAmount = (n1, d1, n2, d2) => crossEqual(n1, d1, n2, d2);
/** Yes/no problem: about half name the same amount; the "no" ones are a common near miss (+1 on top or bottom). */
export function fractionProblem(seed) {
  const r = rng(seed);
  const d = pick(r, 2, 6);
  const n = pick(r, 1, d - 1);
  const k = pick(r, 2, 4);
  const same = r() < 0.5;
  const other = same ? { n: n * k, d: d * k } : r() < 0.5 ? { n: n * k + 1, d: d * k } : { n: n + k, d: d + k };
  return { n, d, n2: other.n, d2: other.d, same: sameAmount(n, d, other.n, other.d) };
}

// ── Variables ────────────────────────────────────────────────────────
/** The rule "m times n, plus b" evaluated for a value of n. */
export const evaluateRule = ({ m, b }, n) => m * n + b;
export function variableProblem(seed) {
  const r = rng(seed);
  const m = pick(r, 2, 6);
  const b = pick(r, 1, 9);
  const n = pick(r, 2, 9);
  return { m, b, n, answer: evaluateRule({ m, b }, n) };
}

// ── Balanced equations: x + left = right ────────────────────────────
/** The value of x that balances x + left = right. */
export const solveBalance = ({ left, right }) => right - left;
/**
 * Apply a move to the scale. The scale stays level only when the same thing happens to both sides.
 * Moves: { op: "sub" | "add", amount, side: "both" | "left" | "right" }. `x` is the hidden value that balanced it.
 */
export function applyMove(eqn, move) {
  const x = solveBalance(eqn);
  const sign = move.op === "add" ? 1 : -1;
  const left = eqn.left + (move.side === "right" ? 0 : sign * move.amount);
  const right = eqn.right + (move.side === "left" ? 0 : sign * move.amount);
  const leftWeight = x + left;
  return { left, right, balanced: leftWeight === right, tilt: leftWeight === right ? "level" : leftWeight > right ? "left" : "right", solved: left === 0 && leftWeight === right };
}
export function balanceProblem(seed) {
  const r = rng(seed);
  const x = pick(r, 2, 12);
  const left = pick(r, 1, 9);
  return { left, right: x + left, answer: x };
}

// ── Place value: adding with regrouping ─────────────────────────────
/** Column-by-column addition. Each step: place, the digits, the column sum (with carry in), what is written, carry out. */
export function addColumns(a, b) {
  const da = String(a).split("").reverse().map(Number);
  const db = String(b).split("").reverse().map(Number);
  const places = ["ones", "tens", "hundreds", "thousands"];
  const steps = [];
  let carry = 0;
  for (let i = 0; i < Math.max(da.length, db.length); i++) {
    const x = da[i] || 0;
    const y = db[i] || 0;
    const sum = x + y + carry;
    steps.push({ place: places[i], x, y, carryIn: carry, sum, write: sum % 10, carryOut: Math.floor(sum / 10) });
    carry = Math.floor(sum / 10);
  }
  if (carry) steps.push({ place: places[steps.length], x: 0, y: 0, carryIn: carry, sum: carry, write: carry, carryOut: 0 });
  const total = Number(steps.map((s) => s.write).reverse().join(""));
  return { a, b, steps, total, regroups: steps.filter((s) => s.carryOut > 0).length };
}
/** Two two-digit numbers whose ones need regrouping (ones sum 10 or more). */
export function regroupProblem(seed) {
  const r = rng(seed);
  const o1 = pick(r, 3, 9);
  const o2 = pick(r, Math.max(1, 10 - o1), 9);
  const a = pick(r, 1, 6) * 10 + o1;
  const b = pick(r, 1, 3) * 10 + o2;
  return { a, b, answer: a + b };
}
