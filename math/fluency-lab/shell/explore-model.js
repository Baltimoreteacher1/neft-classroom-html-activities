// The picture, question and solution all use the same bounded quantities.
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, Math.round(Number(n) || 0)));
export const defaults = {
  array: { rows: 3, cols: 4, split: 2 },
  frame: { count: 7 },
  ratio: { scale: 2 },
  fraction: { a: 2, b: 3, c: 3, d: 4 },
  line: { start: -2, move: 3 },
};
export function normalize(mode, values = {}) {
  const v = { ...defaults[mode], ...values };
  if (mode === "array") {
    const cols = clamp(v.cols, 2, 8);
    return { rows: clamp(v.rows, 2, 5), cols, split: clamp(v.split, 1, cols - 1) };
  }
  if (mode === "frame") return { count: clamp(v.count, 5, 10) };
  if (mode === "ratio") return { scale: clamp(v.scale, 1, 4) };
  if (mode === "fraction") {
    const b = clamp(v.b, 2, 8), d = clamp(v.d, 2, 8);
    return { a: clamp(v.a, 0, b), b, c: clamp(v.c, 0, d), d };
  }
  if (mode === "line") return { start: clamp(v.start, -4, 4), move: clamp(v.move, -4, 4) };
  throw new RangeError("Unknown model");
}
export function solve(mode, values) {
  const v = normalize(mode, values);
  if (mode === "array") return { answer: v.rows * v.cols, parts: [v.rows * v.split, v.rows * (v.cols - v.split)] };
  if (mode === "frame") return { answer: v.count, parts: [5, v.count - 5] };
  if (mode === "ratio") return { answer: 3 * v.scale, parts: [2 * v.scale, 3 * v.scale] };
  if (mode === "fraction") {
    const left = v.a * v.d, right = v.c * v.b;
    return { answer: left < right ? "<" : left > right ? ">" : "=", parts: [left, right] };
  }
  return { answer: v.start + v.move, parts: [v.start, v.move] };
}
export function matchesAnswer(raw, answer) {
  if (typeof answer === "string") return String(raw).trim() === answer;
  return /^[-+]?\d+$/.test(String(raw).trim()) && Number(raw) === answer;
}

// Challenges accept more than one construction where the mathematics allows it.
export function challengeGoal(mode, round = 0) {
  const goals = { array: [12, 16, 24], frame: [9, 6, 8, 10], ratio: [6, 9, 12],
    fraction: ["<", "=", ">"], line: [0, 3, -3] };
  const values = goals[mode];
  if (!values) throw new RangeError("Unknown model");
  return values[((round % values.length) + values.length) % values.length];
}
export function checkBuild(mode, values, goal, previous = null) {
  const v = normalize(mode, values);
  const { answer } = solve(mode, v);
  if (mode === "array") {
    if (answer !== goal) return { ok: false };
    const shape = [v.rows, v.cols].sort((a, b) => a - b).join("×");
    if (!previous) return { ok: true, partial: true, shape };
    return { ok: shape !== previous, same: shape === previous, shape };
  }
  if (mode === "fraction")
    return { ok: answer === goal && v.b !== v.d && v.a > 0 && v.a < v.b && v.c > 0 && v.c < v.d };
  if (mode === "line") return { ok: answer === goal && v.move !== 0 };
  return { ok: answer === goal };
}
