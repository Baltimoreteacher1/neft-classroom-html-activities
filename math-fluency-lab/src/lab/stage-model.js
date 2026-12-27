/**
 * What a student can do to the picture of a fraction problem, with no DOM.
 * Bars (+ − ÷): cut every piece into k smaller ones, move amounts into the answer bar, or mark off groups.
 * Area (×): shade columns and rows of a cut-up whole.
 * The picture never does the counting for the student: it says what is on the screen, not the answer.
 */
import { lcm } from "./lab-math.js";

export const MAX_CUT = 12;
const val = (x) => x.n / x.d;
const isInt = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi;

export const isArea = (p) => p.op === "×";
/** An amount of zero has nothing to pick up, so it counts as already moved. */
function settle(p, s) {
  if (isArea(p) || p.op === "÷") return s;
  const inA = s.inA || !p.a.n;
  return { ...s, inA, inB: s.inB || (!p.b.n && (p.op === "+" || inA)) };
}
export const fresh = (p) => (isArea(p) ? { cols: 0, rows: 0 } : settle(p, { ka: 1, kb: 1, inA: false, inB: false, groups: 0, over: false }));

/** How many wholes each track shows. It never changes while the student works, so nothing jumps. */
export function wholesOf({ a, op, b }) {
  let most = op === "+" ? val(a) + val(b) : Math.max(val(a), val(b));
  // Dividing with some left over needs room to compare it with one more full group.
  if (op === "÷" && hasLeft({ a, b })) most = Math.max(most, (fullGroups({ a, b }) + 1) * val(b));
  return Math.max(1, Math.ceil(most - 1e-9));
}
/** Columns and rows on the area picture, across all its wholes. */
export const gridOf = ({ a, b }) => {
  const [w, h] = [a, b].map((x) => Math.max(1, Math.ceil(val(x))));
  return { w, h, cols: w * a.d, rows: h * b.d };
};
export const fullGroups = ({ a, b }) => (b.n ? Math.floor((a.n * b.d) / (a.d * b.n)) : 0);
/** Is there part of a group left after every full group is out? */
export const hasLeft = ({ a, b }) => b.n > 0 && (a.n * b.d) % (a.d * b.n) !== 0;
export const cutsMatch = ({ a, b }, s) => a.d * s.ka === b.d * s.kb;

/** A saved picture, checked before it is used. */
export function clean(p, s) {
  const f = fresh(p);
  if (!s || typeof s !== "object") return f;
  if (isArea(p)) {
    const g = gridOf(p);
    return isInt(s.cols, 0, g.cols) && isInt(s.rows, 0, g.rows) ? { cols: s.cols, rows: s.rows } : f;
  }
  if (!isInt(s.ka, 1, MAX_CUT) || !isInt(s.kb, 1, MAX_CUT)) return f;
  if (p.op === "÷") {
    const groups = isInt(s.groups, 0, fullGroups(p)) ? s.groups : 0;
    return { ...f, ka: s.ka, kb: s.kb, groups, over: s.over === true && groups === fullGroups(p) && hasLeft(p) };
  }
  const inA = s.inA === true;
  return settle(p, { ...f, ka: s.ka, kb: s.kb, inA, inB: s.inB === true && (p.op === "+" || inA) });
}

/** Do one thing. Returns the new state and, when it was not possible, which message says why. */
export function act(p, s, what, value) {
  const next = (more) => ({ s: settle(p, { ...s, ...more }), no: "" });
  if (what === "reset") return { s: fresh(p), no: "" };
  if (what === "ka" || what === "kb") {
    if (!isInt(value, 1, MAX_CUT)) return { s, no: value < 1 ? "cutLow" : "cutHigh" };
    return next({ [what]: value });
  }
  if (what === "cols" || what === "rows") return next({ [what]: Math.min(gridOf(p)[what], Math.max(0, Math.round(value))) });
  if (what === "a") return next(s.inA && p.op === "−" ? { inA: false, inB: false } : { inA: !s.inA });
  if (what === "b") return p.op === "−" && !s.inA ? { s, no: "firstA" } : next({ inB: !s.inB });
  if (what === "group") {
    if (!p.b.n) return { s, no: "divZero" };
    if (s.groups < fullGroups(p)) return next({ groups: s.groups + 1 });
    return hasLeft(p) ? { s: { ...s, over: true }, no: "" } : { s, no: "allOut" };
  }
  if (what === "ungroup") return next(s.over ? { over: false } : { groups: Math.max(0, s.groups - 1) });
  return { s, no: "" };
}

/** The message that fits the picture right now, as a key of text.js with what it needs. */
export function status(p, s) {
  const { a, op, b } = p;
  if (isArea(p)) {
    if (!s.cols && !s.rows) return ["stArea"];
    if (s.cols === a.n && s.rows === b.n) return ["stAreaDone"];
    return ["stAreaNow", s.cols, a.d, s.rows, b.d];
  }
  if (op === "÷") {
    if (!b.n) return ["divZero"];
    if (s.over) return [cutsMatch(p, s) ? "stPart" : "stPartCut"];
    if (!s.groups) return ["stGroup", b, a];
    if (s.groups < fullGroups(p)) return ["stGroups", s.groups];
    return [hasLeft(p) ? "stShort" : "stAllOut", s.groups];
  }
  const match = cutsMatch(p, s);
  const both = s.inA && s.inB;
  if (both && op === "−" && val(a) < val(b)) return ["stNotEnough"];
  if (both) return [match ? (op === "+" ? "stCount" : "stCountLeft") : "stUneven"];
  if (!match) return ["stCut"];
  if (op === "−") return [s.inA ? "stTake" : "stMoveA", s.inA ? b : a];
  return [s.inA || s.inB ? "stMoveOther" : "stMove"];
}

/** Smallest cuts that make the pieces match: what the explanation shows. */
export function matched({ a, b }) {
  const d = lcm(a.d, b.d);
  return { ka: d / a.d, kb: d / b.d };
}

/** The picture of the finished problem. */
export function solved(p) {
  if (isArea(p)) return { cols: p.a.n, rows: p.b.n };
  return p.op === "÷" ? { ...fresh(p), ...matched(p), groups: fullGroups(p), over: hasLeft(p) } : { ...fresh(p), ...matched(p), inA: true, inB: true };
}

/** Could this answer be right at all? Compares its size, as a key of text.js, or null when the size gives nothing away. */
export function sense({ a, op, b }, given) {
  if (!given.d || !a.n || !b.n) return null;
  const more = (x, y) => x.n * y.d > y.n * x.d;
  const big = more(b, a) ? b : a;
  if (op === "+" && !more(given, big)) return ["senseAdd", given, big];
  if (op === "−" && !more(a, given)) return ["senseSub", given, a];
  if (op === "×" && a.n < a.d && !more(b, given)) return ["senseMul", given, b, a];
  if (op === "÷" && b.n < b.d && !more(given, a)) return ["senseDiv", given, a, b];
  return null;
}
