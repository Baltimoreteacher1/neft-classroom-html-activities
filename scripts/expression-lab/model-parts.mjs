// Parts of an expression (6-5, 6-6) and evaluating by substitution (6-4, 6-5).
// Pure functions; every value is exact and cross-checked against the algebra engine in tests.

import { add, mul, neg } from "@eduwonderlab/engine/core/algebra/rational.js";
import { evaluate, fmt, int, pick, R, readNumber, rng, same, VARS } from "./common.mjs";

// ── terms ───────────────────────────────────────────────────────────────────
/** "4.25s + 23.50" -> [{ sign: 1, coef: "4.25", v: "s" }, { sign: 1, coef: "23.50", v: null }] */
export function parseTerms(text) {
  const src = String(text).replace(/−/g, "-").replace(/\s+/g, "");
  const pieces = src.match(/[+-]?[^+-]+/g) || [];
  return pieces.map((p) => {
    const m = /^([+-]?)(\d+(?:\.\d+)?)?([a-z])?$/.exec(p);
    if (!m || (!m[2] && !m[3])) throw new Error(`term not readable: ${p}`);
    return { sign: m[1] === "-" ? -1 : 1, coef: m[2] ?? "1", implicit: !m[2], v: m[3] ?? null };
  });
}

export function termsText(terms) {
  return terms
    .map((t, i) => {
      const body = `${t.implicit ? "" : t.coef}${t.v ?? ""}`;
      if (i === 0) return t.sign < 0 ? `−${body}` : body;
      return `${t.sign < 0 ? "−" : "+"} ${body}`;
    })
    .join(" ");
}

/** Pieces a student can select. role: coefficient | variable | constant | operator. */
export function pieces(terms) {
  const out = [];
  terms.forEach((t, i) => {
    if (i > 0) out.push({ text: t.sign < 0 ? "−" : "+", role: "operator", term: i });
    else if (t.sign < 0) out.push({ text: "−", role: "operator", term: i });
    if (!t.implicit) out.push({ text: t.coef, role: t.v ? "coefficient" : "constant", term: i });
    if (t.v) out.push({ text: t.v, role: "variable", term: i });
  });
  return out.map((p, id) => ({ ...p, id }));
}

const ASKS = ["coefficient", "variable", "constant", "term", "operator"];

/** A parts problem. params.expr (a lesson example) or generated from the seed. */
export function makeParts(seed, params = {}) {
  const r = rng(seed);
  let expr = params.expr;
  if (!expr) {
    const v = pick(r, VARS);
    const n = int(r, 2, 3);
    const terms = [];
    for (let i = 0; i < n; i++) {
      const isVar = i === 0 || r() < 0.5;
      const sign = i === 0 ? 1 : r() < 0.3 ? -1 : 1;
      terms.push({ sign, coef: String(int(r, 2, 12)), implicit: false, v: isVar ? v : null });
    }
    if (!terms.some((t) => !t.v))
      terms.push({ sign: 1, coef: String(int(r, 2, 30)), implicit: false, v: null });
    if (r() < 0.4) terms.reverse().forEach((t, i) => i === 0 && (t.sign = 1));
    expr = termsText(terms);
  }
  const terms = parseTerms(expr);
  const ps = pieces(terms);
  const asks = ASKS.filter((a) => a === "term" || ps.some((p) => p.role === a));
  const ask =
    params.ask && asks.includes(params.ask) ? params.ask : asks[int(r, 0, asks.length - 1)];
  return { mode: "parts", seed, expr: termsText(terms), ask };
}

/** Ids a correct selection contains. For "term" the ids are term indexes. */
export function partsTarget(problem) {
  const terms = parseTerms(problem.expr);
  if (problem.ask === "term") return terms.map((_, i) => i);
  return pieces(terms)
    .filter((p) => p.role === problem.ask)
    .map((p) => p.id);
}

/** Checks a selection; names the confusion when the evidence is one-sided. */
export function checkParts(problem, selected) {
  const want = new Set(partsTarget(problem));
  const got = new Set(selected);
  if (want.size === got.size && [...want].every((id) => got.has(id))) return { ok: true };
  if (problem.ask === "term") {
    return { ok: false, tag: got.size < want.size ? "parts-missed-one" : null };
  }
  const ps = pieces(parseTerms(problem.expr));
  const roles = [...got].map((id) => ps[id]?.role);
  const extra = roles.filter((role) => role !== problem.ask);
  const missing = [...want].filter((id) => !got.has(id));
  let tag = null;
  if (extra.length && extra.every((role) => role === "variable") && problem.ask === "coefficient")
    tag = "parts-coefficient-vs-variable";
  else if (
    extra.length &&
    extra.every((role) => role === "coefficient") &&
    problem.ask === "constant"
  )
    tag = "parts-coefficient-vs-constant";
  else if (
    extra.length &&
    extra.every((role) => role === "constant") &&
    problem.ask === "coefficient"
  )
    tag = "parts-coefficient-vs-constant";
  else if (!extra.length && missing.length) tag = "parts-missed-one";
  return { ok: false, tag };
}

// ── evaluate by substitution ───────────────────────────────────────────────
const FORMS = ["ax+b", "b+ax", "ax-b"];

/** a·v + b at v = value. params: { a, b, v, value, form } (lesson example) or generated. */
export function makeEvaluate(seed, params = {}) {
  const r = rng(seed);
  const decimals = params.decimals ?? r() < 0.3;
  const a =
    params.a ??
    (decimals ? pick(r, ["1.50", "2.25", "4.25", "0.75", "3.50"]) : String(int(r, 2, 12)));
  const form = params.form ?? pick(r, FORMS);
  let b = params.b ?? String(int(r, 3, 60));
  const v = params.v ?? pick(r, VARS);
  const value = params.value ?? String(int(r, 2, 12));
  if (form === "ax-b" && !params.b) {
    const ax = mul(R(a), R(value));
    if (Number(ax.n) / Number(ax.d) <= Number(b))
      b = String(int(r, 1, Math.max(1, Math.floor(Number(ax.n) / Number(ax.d)) - 1)));
  }
  return { mode: "evaluate", seed, a, b, v, value, form };
}

export function evaluateExpr(p) {
  if (p.form === "b+ax") return `${p.b} + ${p.a}${p.v}`;
  if (p.form === "ax-b") return `${p.a}${p.v} − ${p.b}`;
  return `${p.a}${p.v} + ${p.b}`;
}

/** The written line after substitution, e.g. "4.25 × 30 + 23.50". */
export function substituted(p) {
  return evaluateExpr(p).replace(`${p.a}${p.v}`, `${p.a} × ${p.value}`);
}

export function evaluateAnswer(p) {
  return evaluate(evaluateExpr(p).replace(/−/g, "-"), { [p.v]: Number(p.value) });
}

/** Wrong values with a named cause, computed exactly. */
export function evaluateTraps(p) {
  const A = R(p.a);
  const B = R(p.b);
  const X = R(p.value);
  const sgn = p.form === "ax-b" ? neg(B) : B;
  const traps = [
    ["expr-add-before-multiply", p.form === "ax-b" ? mul(add(A, neg(B)), X) : mul(add(A, B), X)],
    ["op-added-instead-of-multiplied", add(add(A, X), sgn)],
  ];
  if (/^\d+$/.test(p.a) && /^\d+$/.test(p.value))
    traps.push(["expr-substitute-concatenate", add(R(`${p.a}${p.value}`), sgn)]);
  return traps;
}

export function checkEvaluate(p, typed, lang = "en") {
  const got = readNumber(typed, lang);
  if (!got) return { ok: false, reason: "unreadable" };
  const want = evaluateAnswer(p);
  if (same(got, want)) return { ok: true };
  const hit = evaluateTraps(p).filter(([, v]) => same(v, got) && !same(v, want));
  return { ok: false, tag: hit.length === 1 ? hit[0][0] : null };
}

export const evaluateValueText = (p) => fmt(evaluateAnswer(p));
