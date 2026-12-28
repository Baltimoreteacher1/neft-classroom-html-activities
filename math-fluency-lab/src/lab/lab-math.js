/**
 * Pure math for the Math Fluency Lab page: no DOM, no storage, and randomness can be passed in.
 * Words come from text.js; {n/d} in them is drawn as a stacked fraction.
 * Fractions here are plain {n, d} pairs kept exactly as the student set them. Only answers are simplified.
 */
export const OPS = ["+", "−", "×", "÷"];
export const LIMITS = { minDen: 2, maxDen: 12, maxValue: 2 };

export const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
export const lcm = (a, b) => (a / gcd(a, b)) * b;
export const same = (a, b) => a.n * b.d === b.n * a.d;

export function simplify({ n, d }) {
  const g = gcd(n, d) * (d < 0 ? -1 : 1);
  return { n: n / g || 0, d: d / g };
}

/** The answer before simplifying, in the units the picture shows. Null when dividing by zero. */
export function rawResult(a, op, b) {
  const d = lcm(a.d, b.d);
  const an = (a.n * d) / a.d;
  const bn = (b.n * d) / b.d;
  if (op === "+") return { n: an + bn, d };
  if (op === "−") return { n: an - bn, d };
  if (op === "×") return { n: a.n * b.n, d: a.d * b.d };
  return bn === 0 ? null : { n: an, d: bn };
}

export function solve(a, op, b) {
  const raw = rawResult(a, op, b);
  return raw && simplify(raw);
}

/** "4 1/2" for 9/2, "3" for 3/1, "1/2" for 1/2, with a minus sign in front when needed. */
export function mixed(value) {
  const { n, d } = simplify(value);
  const sign = n < 0 ? "−" : "";
  const whole = Math.floor(Math.abs(n) / d);
  const rest = Math.abs(n) % d;
  if (!rest) return `${sign}${whole}`;
  return `${sign}${whole ? `${whole} ` : ""}{${rest}/${d}}`;
}

/** How a counted answer can also be written: divided down, then as a whole or mixed number. */
function rewrite(raw, t) {
  const s = simplify(raw);
  const same = s.n > s.d || s.d === 1 || !s.n ? t.sameAs(mixed(raw)) : "";
  return (s.d > 1 && s.d !== raw.d ? t.simplest(raw.d / s.d, raw, s) : "") + same;
}

/** The whole method for one problem, one sentence for each step. `t` is one language from text.js. */
export function explain(a, op, b, t) {
  const c = t.coach;
  const raw = rawResult(a, op, b);
  if (op === "×") return [c.eOf(a, b), c.eTop(a, b, raw), c.eBottom(a, b, raw) + rewrite(raw, t)];
  if (op === "÷" && !raw) return [t.divZero];
  const d = lcm(a.d, b.d);
  const [an, bn] = [(a.n * d) / a.d, (b.n * d) / b.d];
  const size = a.d === d && b.d === d ? c.eSame(d) : c.eRename(a, an, b, bn, d);
  if (op === "÷") return [size, c.eFit(an, bn, d, mixed(raw)), c.eMeans(a, b, mixed(raw))];
  if (raw.n < 0) return [size, c.eBelow(a, b, -raw.n, mixed(raw))];
  return [size, (op === "+" ? c.eAdd : c.eSub)(an, bn, raw.n), c.ePiece(raw) + rewrite(raw, t)];
}

/** The last step of an explanation, as [title, words]. */
export function conclude(a, op, b, t) {
  const title = op === "÷" && !rawResult(a, op, b) ? t.divTitle : t.nameTitle;
  return [title, explain(a, op, b, t).join(" ")];
}

/** Why this fraction cannot be drawn, as a key of text.js, or "". */
export function limitReason({ n, d }) {
  if (d < LIMITS.minDen) return "limDenLow";
  if (d > LIMITS.maxDen) return "limDenHigh";
  if (n < 0) return "limNum";
  if (n > d * LIMITS.maxValue) return "limBig";
  return "";
}

/** Rows of the fraction wall, and the equal fraction in each row that lines up with n/d. */
export const WALL = [1, 2, 3, 4, 5, 6, 8, 10, 12];
export const wallMatches = ({ n, d }) =>
  WALL.filter((r) => (n * r) % d === 0).map((r) => ({ n: (n * r) / d, d: r }));

/** Things to discover in Explore. Each id has its words in text.js. */
const val = (x) => x.n / x.d;
export const GOALS = [
  { id: "one", met: (a, op, b) => op === "+" && a.d !== b.d && a.n > 0 && b.n > 0 && same(solve(a, op, b), { n: 1, d: 1 }) },
  { id: "smaller", met: (a, op, b) => op === "×" && a.n > 0 && b.n > 0 && val(a) < 1 && val(b) < 1 },
  { id: "zero", met: (a, op, b) => op === "−" && a.d !== b.d && a.n > 0 && same(a, b) },
  { id: "three", met: (a, op, b) => op === "÷" && a.d !== b.d && b.n > 0 && a.n > 0 && same(solve(a, op, b), { n: 3, d: 1 }) },
  { id: "bigger", met: (a, op, b) => op === "÷" && a.n > 0 && b.n > 0 && b.n < b.d },
  { id: "half", met: (a, op, b) => op === "×" && !same(a, { n: 1, d: 2 }) && !same(b, { n: 1, d: 2 }) && same(solve(a, op, b), { n: 1, d: 2 }) },
];

/**
 * Practice problem. Level 1: one denominator is a multiple of the other. Level 2: neither is.
 * Level 3: at least one fraction is more than 1. Answers are always above zero.
 */
export function makeProblem(op, level = 1, rand = Math.random) {
  const dens = [2, 3, 4, 5, 6, 8, 10, 12];
  const pick = (list) => list[Math.floor(rand() * list.length)];
  const make = (d, top) => {
    let n = 1 + Math.floor(rand() * top);
    while (gcd(n, d) > 1) n -= 1;
    return { n, d };
  };
  for (;;) {
    const [x, y] = [pick(dens), pick(dens)];
    const related = x % y === 0 || y % x === 0;
    if (x === y || lcm(x, y) > 30 || (level < 3 && (level === 1) !== related)) continue;
    const [a, b] = [x, y].map((d) => make(d, level === 3 ? 2 * d - 1 : d - 1));
    if (level === 3 && a.n < a.d && b.n < b.d) continue;
    if (op === "−" && solve(a, op, b).n <= 0) continue;
    return { a, op, b };
  }
}

export function makeSet(kind, level, size = 8, rand = Math.random) {
  const set = [];
  const seen = new Set();
  while (set.length < size) {
    const p = makeProblem(kind === "mix" ? OPS[set.length % 4] : kind, level, rand);
    const key = [p.op, p.a.n, p.a.d, p.b.n, p.b.d].join();
    if (seen.has(key)) continue;
    seen.add(key);
    set.push(p);
  }
  return set;
}

/** Check an answer. Names the likely mix-up when the wrong answer matches a known one. */
export function checkAnswer({ a, op, b }, given, t) {
  const answer = solve(a, op, b);
  if (!given.d) return { ok: false, tip: t.tipZero };
  if (same(given, answer))
    return { ok: true, tip: simplify(given).d === given.d ? "" : t.tipSimplest(given, mixed(given)) };
  const is = (n, d) => d !== 0 && same(given, { n, d });
  const s = op === "−" ? -1 : 1;
  const d = lcm(a.d, b.d);
  let tip;
  if (op === "+" || op === "−") {
    if (given.n === a.n + s * b.n && given.d === a.d + s * b.d) tip = t.tipAcross(op, d);
    else if (is(a.n + s * b.n, d)) tip = t.tipRename(a, d);
    else if (op === "−" && is(-answer.n, answer.d)) tip = t.tipSubOrder(a, b);
    else if (given.d === d) tip = t.tipCount(`${(a.n * d) / a.d} ${op} ${(b.n * d) / b.d}`, d);
    else tip = t.tipAdd(d);
  } else if (op === "×") {
    if (is(a.n * b.d + b.n * a.d, a.d * b.d)) tip = t.tipMulOther(a, "+", b);
    else if (is(a.n * b.d, a.d * b.n)) tip = t.tipMulOther(a, "÷", b);
    else if (given.d === a.d * b.d) tip = t.tipMulTop(a, b);
    else if (given.n === a.n * b.n) tip = t.tipMulBottom(a, b);
    else tip = t.tipMul(a, b);
  } else if (is(a.n * b.n, a.d * b.d)) tip = t.tipDivMul(a, b);
  else if (is(answer.d, answer.n)) tip = t.tipDivOrder(a, b);
  else tip = t.tipDiv(b, d);
  return { ok: false, tip };
}

/** Ratio of each story in text.js, in the same order. */
export const RATIOS = [[2, 3], [1, 4], [5, 2], [3, 4], [4, 3], [2, 1], [2, 5], [3, 5]];

/** A table: column 0 is the ratio; each other column hides one row (blank[c] is that row). */
export function makeTable(story, rand = Math.random) {
  const pool = [2, 3, 4, 5, 6, 7, 8, 9, 10];
  while (pool.length > 3) pool.splice(Math.floor(rand() * pool.length), 1);
  const first = rand() < 0.5 ? 0 : 1;
  return { story, times: [1, ...pool], blank: [null, first, 1 - first, rand() < 0.5 ? 0 : 1] };
}
export function validTable(x) {
  const k = x?.times;
  return (
    Number.isInteger(x?.story) && Boolean(RATIOS[x.story]) && Array.isArray(k) && k.length === 4 && k[0] === 1 &&
    k.every((v, i) => Number.isInteger(v) && v <= 10 && (!i || v > k[i - 1])) &&
    Array.isArray(x.blank) && x.blank.length === 4 && x.blank.every((r, i) => (i ? r === 0 || r === 1 : true))
  );
}

export function checkRatioCell({ story, times }, row, col, given, t) {
  const base = RATIOS[story];
  const k = times[col];
  const other = base[1 - row];
  if (given === base[row] * k) return { ok: true, tip: "" };
  const grew = other * (k - 1);
  if (given === base[row] + grew) return { ok: false, additive: true, tip: t.ratioAdded(grew, other, k, base[row]) };
  return { ok: false, tip: t.ratioTip(other, other * k, base[row]) };
}
