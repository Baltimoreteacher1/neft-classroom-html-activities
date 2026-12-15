// Ratio arithmetic for the living lesson. Pure: the player, the editor, the sample learners and the tests share it.
// Nothing here knows an "answer". It works out what a pair or an action does to a ratio, so a lesson can show the
// consequence of what a student said instead of looking up whether it was right.

const EPS = 1e-9;
export const round = (n) => Math.round(n * 1000) / 1000;
/** Two pairs are the same ratio when their cross products match. A pair with a zero or negative part is not a recipe. */
export const same = ([a, b], [p, q]) =>
  a > 0 && b > 0 && p > 0 && q > 0 && Math.abs(a * q - b * p) < EPS * Math.max(1, a * q);
export const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
export function simplest([a, b]) {
  if (!Number.isInteger(a) || !Number.isInteger(b) || a <= 0 || b <= 0) return [a, b];
  const g = gcd(a, b);
  return [a / g, b / g];
}

/** "3", "2.5", "1/2", "1 1/2" as a number; null when it is not one. */
export function parseNumber(text) {
  const s = String(text ?? "")
    .trim()
    .replace(",", ".");
  let m = /^(\d+)\s+(\d+)\s*\/\s*(\d+)$/.exec(s);
  if (m) return Number(m[3]) ? Number(m[1]) + Number(m[2]) / Number(m[3]) : null;
  m = /^(\d+)\s*\/\s*(\d+)$/.exec(s);
  if (m) return Number(m[2]) ? Number(m[1]) / Number(m[2]) : null;
  return /^\d{1,6}(\.\d{1,4})?$/.test(s) ? Number(s) : null;
}

/** How a pair was reached from the base: same ratio, the same amount added to both, or something else. */
export function reasoning(pair, base) {
  if (pair[0] === base[0] && pair[1] === base[1]) return "start";
  if (same(pair, base)) return "multiply";
  if (Math.abs(pair[0] - base[0] - (pair[1] - base[1])) < EPS) return "add";
  return "other";
}
/** Is the mix stronger, weaker or the same in its first part, compared with the base? */
export function compare(pair, base) {
  if (same(pair, base)) return "same";
  if (pair[0] <= 0 && pair[1] <= 0) return "empty";
  return pair[0] * base[1] > pair[1] * base[0] ? "stronger" : "weaker";
}
/** The first part as a share of the whole (0–1): what the mix looks like. */
export const share = ([a, b]) => (a + b > 0 ? a / (a + b) : 0);

const LIMIT = 400;
/**
 * Do exactly what a claim says. claim: {op:"add"|"subtract"|"multiply"|"divide", n:[x,y]} or {op:"pair", n:[a,b]}.
 * Returns {pair, same, how, frames}: `frames` are the pairs to pass through, so the model moves the way the words do
 * (adding pours once; multiplying pours one whole batch at a time).
 */
export function act(claim, base) {
  const [x, y] = claim.n;
  const go = {
    add: () => [base[0] + x, base[1] + y],
    subtract: () => [base[0] - x, base[1] - y],
    multiply: () => [base[0] * x, base[1] * y],
    divide: () => (x && y ? [base[0] / x, base[1] / y] : null),
    pair: () => [x, y],
  }[claim.op];
  const exact = go?.();
  const pair = exact?.map(round);
  if (!pair || pair.some((v) => !Number.isFinite(v) || v < 0 || v > LIMIT)) return null;
  const frames = [base];
  if (claim.op === "multiply" && x === y && Number.isInteger(x) && x <= 8)
    for (let k = 2; k < x; k++) frames.push([base[0] * k, base[1] * k]);
  frames.push(pair);
  return { pair, same: same(exact, base), how: compare(exact, base), frames };
}

/** Evenly spaced tick pairs for a double number line that reaches at least `max` on the first part. */
export function ticks(base, max, least = 4) {
  const unit = simplest(base);
  const step = Number.isInteger(base[0]) && Number.isInteger(base[1]) ? unit : base;
  let n = Math.max(least, Math.ceil(max / step[0]));
  let stride = 1;
  while (n / stride > 10) stride++;
  n = Math.ceil(n / stride) * stride;
  return Array.from({ length: n / stride + 1 }, (_, i) => [
    round(step[0] * stride * i),
    round(step[1] * stride * i),
  ]);
}
