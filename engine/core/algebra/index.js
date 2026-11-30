// Public API of the exact-math engine used by the Step Checker, Misconception Radar,
// Dynamic Practice Generator, Worked Example Player and the build-time CAS gate.
import { compareExpr, compareRelation, evalRel } from "./equiv.js";
import { describe, unreadableMessage } from "./messages.js";
import { ParseError, parse } from "./parse.js";
import { astVars, evalAst, renderAst, renderPoly, toPoly } from "./poly.js";
import { q } from "./rational.js";

export {
  compareExpr,
  compareRelation,
  describe,
  evalAst,
  evalRel,
  ParseError,
  parse,
  renderAst,
  renderPoly,
  toPoly,
  unreadableMessage,
};

function safeParse(text, opts) {
  try {
    return { ok: true, parsed: parse(text, opts) };
  } catch (e) {
    if (e instanceof ParseError) return { ok: false, code: e.code, pos: e.pos };
    throw e;
  }
}

const echo = (p, mark) =>
  p.kind === "expr"
    ? renderAst(p.ast, { decimalMark: mark })
    : `${renderAst(p.left, { decimalMark: mark })} ${p.op === "<=" ? "≤" : p.op === ">=" ? "≥" : p.op} ${renderAst(p.right, { decimalMark: mark })}`;

/**
 * Compare two typed answers.
 * status: "equivalent" | "different" | "unknown" | "unreadable"
 * Never returns "different" without a concrete witness `point` (or an exact proof for polynomials).
 */
export function check(
  a,
  b,
  {
    lang = "en",
    role = "check",
    decimalComma = false,
    decimalMark = decimalComma ? "," : ".",
  } = {},
) {
  const pa = safeParse(a, { decimalComma });
  const pb = safeParse(b, { decimalComma });
  for (const [side, p] of [
    ["a", pa],
    ["b", pb],
  ]) {
    if (!p.ok)
      return { status: "unreadable", side, code: p.code, message: unreadableMessage(p.code, lang) };
  }
  const A = pa.parsed;
  const B = pb.parsed;
  const readA = echo(A, decimalMark);
  const readB = echo(B, decimalMark);
  if (A.kind !== B.kind)
    return {
      status: "unreadable",
      side: "b",
      code: "mixed",
      message: unreadableMessage("mixed", lang),
      readA,
      readB,
    };
  const raw =
    A.kind === "expr"
      ? { kind: "expr", ...compareExpr(A.ast, B.ast) }
      : { kind: "relation", ...compareRelation(A, B), opA: A.op, opB: B.op };
  const status = raw.equal === true ? "equivalent" : raw.equal === false ? "different" : "unknown";
  return { status, ...raw, readA, readB, message: describe(raw, { lang, role, decimalMark }) };
}

/**
 * Check work line by line. Each line is compared with the last readable line before it.
 * Unreadable and undecidable lines are reported but never called broken.
 * Returns { steps:[{index,text,status,...}], firstBroken: index|null }.
 */
export function checkSteps(lines, opts = {}) {
  const steps = [];
  let prev = null;
  let firstBroken = null;
  lines.forEach((text, index) => {
    if (!String(text ?? "").trim()) return;
    const step = { index, text };
    if (!prev) {
      const p = safeParse(text, opts);
      step.status = p.ok ? "start" : "unreadable";
      if (!p.ok) step.message = unreadableMessage(p.code, opts.lang ?? "en");
      else prev = text;
    } else {
      const r = check(prev, text, { ...opts, role: "step" });
      Object.assign(step, r);
      step.status =
        r.status === "equivalent" ? "ok" : r.status === "different" ? "broken" : r.status;
      if (r.status !== "unreadable") prev = text;
      if (step.status === "broken" && firstBroken === null) firstBroken = index;
    }
    steps.push(step);
  });
  return { steps, firstBroken };
}

/** Exact value of an expression typed in the keypad at env {x: "2"}; null if unreadable/undefined. */
export function evaluate(text, env = {}, opts = {}) {
  const p = safeParse(text, opts);
  if (!p.ok || p.parsed.kind !== "expr") return null;
  const exact = Object.fromEntries(
    Object.entries(env).map(([k, v]) => [
      k,
      typeof v === "object" ? v : q(BigInt(Math.trunc(Number(v)))),
    ]),
  );
  return evalAst(p.parsed.ast, exact);
}

export { astVars };
