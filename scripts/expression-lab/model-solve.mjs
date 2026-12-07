// One-step equations on a balance (8-1, 8-2, 8-3) and inequalities on a number line (8-4, 8-5, 8-6).
// The balance algebra is the Balance Builder's own model: every move is applied to BOTH sides.
import * as B from "../../algebra-balance-scale/balance-model.js";
import * as BR from "../../algebra-balance-scale/rational.js";
import { check, int, pick, rng, VARS } from "./common.mjs";

const rat = (s) => BR.parseUnsigned(String(s)) ?? BR.rat(Number(s));

// ── equations ───────────────────────────────────────────────────────────────
/**
 * kind: test (is this value a solution? 8-1) | addsub (8-2) | muldiv (8-3).
 * Equation forms: x + a = b, x − a = b, a·x = b, x ÷ a = b. params may give a lesson example.
 */
export function makeEquation(seed, params = {}) {
  const r = rng(seed);
  const kind = params.kind ?? pick(r, ["addsub", "muldiv"]);
  const v = params.v ?? pick(r, VARS);
  const form =
    params.form ??
    (kind === "muldiv"
      ? pick(r, ["ax=b", "x/a=b"])
      : kind === "addsub"
        ? pick(r, ["x+a=b", "x-a=b"])
        : pick(r, ["x+a=b", "ax=b"]));
  const a = params.a ?? String(int(r, 2, form.startsWith("x+") || form.startsWith("x-") ? 30 : 9));
  const x = params.x ?? String(form === "x-a=b" ? Number(a) + int(r, 2, 15) : int(r, 2, 15));
  const p = { mode: "balance", seed, kind, v, form, a, x };
  if (kind === "test")
    p.guess = params.guess ?? String(Math.max(0, Number(x) + pick(r, [-2, -1, 1, 2])));
  return p;
}

/** The balance-model equation for a problem. */
export function toEquation(p) {
  const A = rat(p.a);
  const X = rat(p.x);
  switch (p.form) {
    case "x+a=b":
      return B.equation(B.side(1, A), B.side(0, BR.add(X, A)));
    case "x-a=b":
      return B.equation(B.side(1, BR.neg(A)), B.side(0, BR.sub(X, A)));
    case "ax=b":
      return B.equation(B.side(A, 0), B.side(0, BR.mul(A, X)));
    default:
      return B.equation(B.side(BR.div(BR.ONE, A), 0), B.side(0, BR.div(X, A)));
  }
}

export const eqText = (e, v) => B.eqText(e, v);
export const solution = (p) => rat(p.x);

/** 8-1: is the value a solution? Exact substitution through the balance model. */
export function isSolution(p, value) {
  const e = toEquation(p);
  const val = rat(value);
  if (!val) return null;
  return B.holds(B.evalSide(e.l, val), "=", B.evalSide(e.r, val));
}

/** Read a move ("−", "23"). Returns { ok, move, warn } — warn names a legal but unhelpful move. */
export function readMove(e, op, amount, v) {
  const parsed = B.parseMove(op, amount, v);
  if (!parsed.ok) return parsed;
  const kind = B.classifyMove(e, parsed.move);
  const done = B.applyMove(e, parsed.move);
  if (!done.ok) return { ok: false, reason: done.reason };
  const warn =
    kind === "sameOp" || kind === "wrongFamily" ? "equation-not-inverse-operation" : null;
  return { ok: true, move: parsed.move, warn };
}

/** Check the sides the student wrote after a move; tags come from the Balance Builder's checker. */
export function checkSides(e, move, left, right, v, hiddenX) {
  const res = B.checkEntry(e, move, { left, right, rel: e.rel }, v, hiddenX);
  if (res.ok) return { ok: true, eq: res.eq, solved: !!B.isolated(res.eq) };
  return {
    ok: false,
    tag: res.tag ?? (res.coach === "bothSides" ? "eq-one-side-only" : null),
    sides: res.sides,
    tilt: res.tilt,
    reason: res.reason,
  };
}

export const nextStep = (e) => B.nextStep(e);
export const tilt = (e, x) => B.tilt(e, x);
export const spoken = (t) => B.spoken(t);

// ── inequalities ────────────────────────────────────────────────────────────
export const PHRASES = {
  ">=": [
    { en: "at least", es: "al menos" },
    { en: "no less than", es: "no menos de" },
  ],
  "<=": [
    { en: "at most", es: "a lo más" },
    { en: "no more than", es: "no más de" },
  ],
  ">": [
    { en: "more than", es: "más de" },
    { en: "greater than", es: "mayor que" },
  ],
  "<": [
    { en: "fewer than", es: "menos de" },
    { en: "less than", es: "menor que" },
  ],
};
export const SYMBOL = { ">=": "≥", "<=": "≤", ">": ">", "<": "<" };
const OPS = Object.keys(SYMBOL);

/** kind: write (8-4) | graph (8-5) | solve (8-6). */
export function makeInequality(seed, params = {}) {
  const r = rng(seed);
  const kind = params.kind ?? pick(r, ["write", "graph", "solve"]);
  const v = params.v ?? pick(r, VARS);
  const op = params.op ?? pick(r, OPS);
  const k = params.k ?? int(r, 1, 18);
  const p = { mode: "inequality", seed, kind, v, op, k };
  if (kind === "write") p.phrase = params.phrase ?? int(r, 0, 1);
  if (kind === "solve") {
    p.form = params.form ?? pick(r, ["x+a", "x-a"]);
    p.a = params.a ?? int(r, 2, 20);
    if (p.form === "x-a" && params.k === undefined && p.k <= p.a) p.k = p.a + int(r, 1, 15);
  }
  return p;
}

/** The inequality the student solves, e.g. "x + 3 > 53". */
export function solveText(p) {
  const rhs = p.form === "x+a" ? p.k + p.a : p.k - p.a;
  return `${p.v} ${p.form === "x+a" ? "+" : "−"} ${p.a} ${SYMBOL[p.op]} ${rhs}`;
}
export const answerText = (p) => `${p.v} ${SYMBOL[p.op]} ${p.k}`;

const holdsAt = (op, x, k) =>
  op === ">=" ? x >= k : op === "<=" ? x <= k : op === ">" ? x > k : x < k;

export function checkSymbol(p, op) {
  if (op === p.op) return { ok: true };
  const flip = { ">": "<", "<": ">", ">=": "<=", "<=": ">=" };
  const strict = { ">": ">=", ">=": ">", "<": "<=", "<=": "<" };
  if (flip[p.op] === op) return { ok: false, tag: "inequality-direction-flipped" };
  if (strict[p.op] === op) return { ok: false, tag: "inequality-boundary-inclusion" };
  return { ok: false, tag: "inequality-direction-flipped" };
}

/**
 * graph = { at, closed, dir: "left"|"right" }. Correct when every test point (each half step
 * from k − 6 to k + 6, and k itself) is shaded exactly when it makes the inequality true.
 */
export function checkGraph(p, graph) {
  const shaded = (x) =>
    x === graph.at ? !!graph.closed : graph.dir === "right" ? x > graph.at : x < graph.at;
  const points = [];
  for (let x = p.k - 6; x <= p.k + 6; x += 0.5) points.push(x);
  if (points.every((x) => shaded(x) === holdsAt(p.op, x, p.k))) return { ok: true };
  if (graph.at !== p.k) return { ok: false, tag: "inequality-boundary-misplaced" };
  const wantClosed = p.op === ">=" || p.op === "<=";
  const wantDir = p.op === ">" || p.op === ">=" ? "right" : "left";
  if (graph.dir !== wantDir) return { ok: false, tag: "inequality-graph-direction" };
  if (!!graph.closed !== wantClosed) return { ok: false, tag: "inequality-boundary-inclusion" };
  return { ok: false, tag: null };
}

/** 8-6: the student's solved inequality, checked for equivalence by the algebra engine. */
export function checkSolved(p, typed) {
  const t = String(typed).replace(/≥/g, ">=").replace(/≤/g, "<=").trim();
  if (!t) return { ok: false, reason: "unreadable" };
  const want = `${p.v} ${p.op} ${p.k}`;
  const res = check(t, want);
  if (res.status === "unreadable") return { ok: false, reason: "unreadable" };
  if (
    res.status === "equivalent" &&
    new RegExp(`^${p.v}\\s*[<>]=?\\s*-?\\d+(\\.\\d+)?$`).test(t.replace(/\s+/g, " "))
  )
    return { ok: true };
  if (res.status === "equivalent") return { ok: false, tag: "solve-not-isolated" };
  const wrongRhs = p.form === "x+a" ? p.k + 2 * p.a : p.k - 2 * p.a;
  const m = /([<>]=?)\s*(-?\d+(?:\.\d+)?)\s*$/.exec(t);
  if (m && Number(m[2]) === wrongRhs && m[1] === p.op)
    return { ok: false, tag: "equation-not-inverse-operation" };
  if (m && Number(m[2]) === p.k) return checkSymbol(p, m[1]);
  return { ok: false, tag: null };
}
