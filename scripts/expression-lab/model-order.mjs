// Order of operations (6-3, 6-4): a numerical expression as a tree. A step evaluates one
// operation whose two inputs are already numbers; any such step keeps the value, any other
// changes it. The student picks the step, names why, and computes it.
import { add, div, eq, mul, pow, sub } from "@eduwonderlab/engine/core/algebra/rational.js";
import { evaluate, fmt, int, pick, R, readNumber, rng, same } from "./common.mjs";

const N = (v) => ({ n: String(v) });
const O = (op, l, r, paren = false) => ({ op, l, r, paren });
const isLeaf = (t) => "n" in t;
const PREC = { "+": 1, "−": 1, "×": 2, "÷": 2, "^": 3 };

// Templates: each returns a tree from small integers. Divisions are built to be exact.
const TEMPLATES = {
  powerTimes: (r) => O("×", O("^", N(int(r, 2, 5)), N(int(r, 2, 3))), N(int(r, 2, 6))),
  powerPlus: (r) => O("+", O("^", N(int(r, 2, 6)), N(2)), O("×", N(int(r, 2, 9)), N(int(r, 2, 9)))),
  ticket: (r) =>
    O(
      "+",
      O("×", N(int(r, 2, 4)), N(int(r, 10, 20))),
      O("×", N(int(r, 3, 9)), O("^", N(2), N(int(r, 2, 3)))),
    ),
  addTimes: (r) => O("+", N(int(r, 2, 20)), O("×", N(int(r, 2, 9)), N(int(r, 2, 9)))),
  groupSquare: (r) => {
    const a = int(r, 1, 6);
    const b = int(r, 1, 6);
    const s = (a + b) ** 2;
    const divs = [2, 3, 4, 5, 6, 7, 9].filter((d) => s % d === 0);
    return O("÷", O("^", O("+", N(a), N(b), true), N(2)), N(divs.length ? pick(r, divs) : 1));
  },
  timesGroup: (r) => {
    const a = int(r, 2, 6);
    const b = int(r, 2, 9);
    const c = int(r, 1, 9);
    return O("−", O("×", N(a), O("+", N(b), N(c), true)), N(int(r, 1, a * (b + c) - 1)));
  },
  leftRightSub: (r) => {
    const a = int(r, 12, 40);
    return O("+", O("−", N(a), N(int(r, 2, a - 2))), N(int(r, 2, 15)));
  },
  leftRightDiv: (r) => {
    const b = int(r, 2, 6);
    const q = int(r, 2, 9);
    return O("×", O("÷", N(b * q), N(b)), N(int(r, 2, 5)));
  },
};
export const ORDER_TEMPLATES = Object.keys(TEMPLATES);

/** params.template, or params.tree (a lesson example as a tree). */
export function makeOrder(seed, params = {}) {
  const r = rng(seed);
  const name =
    params.template && TEMPLATES[params.template]
      ? params.template
      : pick(r, params.templates || ORDER_TEMPLATES);
  return { mode: "order", seed, template: name, tree: params.tree ?? TEMPLATES[name](r) };
}

export function value(t) {
  if (isLeaf(t)) return R(t.n);
  const a = value(t.l);
  const b = value(t.r);
  if (t.op === "+") return add(a, b);
  if (t.op === "−") return sub(a, b);
  if (t.op === "×") return mul(a, b);
  if (t.op === "÷") return div(a, b);
  return pow(a, Number(b.n));
}

/** Display tokens in reading order; each operator token carries its tree path. */
export function tokens(t, path = "", out = []) {
  if (isLeaf(t)) {
    out.push({ kind: "num", text: t.n, path });
    return out;
  }
  if (t.paren) out.push({ kind: "paren", text: "(" });
  tokens(t.l, `${path}l`, out);
  out.push({ kind: "op", text: t.op, path, sup: t.op === "^" });
  tokens(t.r, `${path}r`, out);
  if (t.paren) out.push({ kind: "paren", text: ")" });
  return out;
}

/** Plain text such as "2 × 15 + 8 × 2³" (superscript exponents). */
const SUP = { 2: "²", 3: "³", 4: "⁴", 5: "⁵" };
export function text(t) {
  if (isLeaf(t)) return t.n;
  const body =
    t.op === "^" ? `${text(t.l)}${SUP[t.r.n] ?? `^${t.r.n}`}` : `${text(t.l)} ${t.op} ${text(t.r)}`;
  return t.paren ? `(${body})` : body;
}
/** ASCII for the algebra engine: "2*15+8*2^3". */
export function ascii(t) {
  if (isLeaf(t)) return t.n;
  const op = { "×": "*", "÷": "/", "−": "-" }[t.op] ?? t.op;
  return `(${ascii(t.l)}${op}${ascii(t.r)})`;
}

export function at(t, path) {
  let node = t;
  for (const c of path) node = node?.[c];
  return node;
}

function replace(t, path, node) {
  if (!path) return node;
  const copy = { ...t };
  copy[path[0]] = replace(t[path[0]], path.slice(1), node);
  return copy;
}

/** Every operator path that can be evaluated now without changing the value. */
export function readyOps(t, path = "", out = []) {
  if (isLeaf(t)) return out;
  if (isLeaf(t.l) && isLeaf(t.r)) out.push(path);
  readyOps(t.l, `${path}l`, out);
  readyOps(t.r, `${path}r`, out);
  return out;
}

/** The reason a ready step is allowed: grouping | exponent | multdiv | addsub. */
export function reasonFor(t, path) {
  for (let i = 0; i <= path.length; i++) if (at(t, path.slice(0, i))?.paren) return "grouping";
  const op = at(t, path).op;
  return op === "^" ? "exponent" : PREC[op] === 2 ? "multdiv" : "addsub";
}

/** Why a chosen operator cannot go yet, as a misconception tag. */
export function blockedTag(t, path) {
  const node = at(t, path);
  const child = !isLeaf(node.l) ? node.l : node.r;
  if (child.paren) return "order-ignored-grouping";
  if (child.op === "^") return "order-skipped-exponent";
  if (PREC[child.op] > PREC[node.op]) return "expr-add-before-multiply";
  return "order-not-left-to-right";
}

/** Choose an operator: { ok, reason } or { ok:false, tag }. */
export function chooseOp(t, path) {
  if (readyOps(t).includes(path)) return { ok: true, reason: reasonFor(t, path) };
  return { ok: false, tag: blockedTag(t, path) };
}

export const stepValue = (t, path) => value(at(t, path));

/** Check the value typed for one step; returns the next tree on success. */
export function checkStep(t, path, typed, lang = "en") {
  const got = readNumber(typed, lang);
  if (!got) return { ok: false, reason: "unreadable" };
  const node = at(t, path);
  const want = value(node);
  if (same(got, want)) return { ok: true, tree: replace(t, path, N(fmt(want))) };
  if (node.op === "^" && eq(got, mul(R(node.l.n), R(node.r.n))))
    return { ok: false, tag: "exponent-as-multiplication" };
  return { ok: false, tag: null };
}

/** Repeated-multiplication form of a power step, e.g. "2 × 2 × 2". */
export function expanded(t, path) {
  const node = at(t, path);
  if (node?.op !== "^") return null;
  return Array.from({ length: Number(node.r.n) }, () => node.l.n).join(" × ");
}

export const done = (t) => isLeaf(t);
/** Exact value, independently checked by the algebra engine in tests. */
export const engineValue = (t) => evaluate(ascii(t));
