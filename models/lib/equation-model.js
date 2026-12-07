// Equation model for the Visual Model Builder (models/lib/equation-model.js).
// The teacher's typed equation is read by the site's exact-math engine (engine/core/algebra), then turned into
// the Balance Builder's two sides a·x + b so the student solves it on the real balance model
// (algebra-balance-scale/balance-model.js). Only one- and two-step linear equations in one variable pass.
import { ParseError, parse, toPoly, unreadableMessage } from "../../engine/core/algebra/index.js";
import { equation, side } from "../../algebra-balance-scale/balance-model.js";
import * as R from "../../algebra-balance-scale/rational.js";
import { checkEquation, fail } from "./equation-check.js";

export { checkEquation };

/** Engine rational {n, d} (BigInt) -> Balance Builder rational, or null when it is out of range. */
function toBalance(r) {
  if (!r) return R.ZERO;
  const n = Number(r.n);
  const d = Number(r.d);
  if (!Number.isSafeInteger(n) || !Number.isSafeInteger(d)) return null;
  const out = R.rat(n, d);
  return R.withinLimit(out) ? out : null;
}

/** Splits an engine polynomial into { v, a, b } for a linear side, or a failure code. */
function linearParts(poly, vars) {
  let a = null;
  let b = null;
  for (const [key, coef] of poly) {
    if (key === "") {
      b = coef;
      continue;
    }
    const factors = key.split("|");
    if (factors.length > 1) return { error: "linear" };
    const [name, exp] = factors[0].split(":");
    if (exp !== "1") return { error: "linear" };
    vars.add(name);
    a = coef;
  }
  return { a, b };
}

/**
 * Reads an equation such as "3x + 4 = 19", "x/2 - 3 = 5" or "2(x + 1) = 14".
 * Returns { ok: true, eq, v, steps, solution, text } or { ok: false, code, message: {en, es} }.
 */
export function parseEquation(text) {
  let parsed;
  try {
    parsed = parse(String(text ?? "").slice(0, 80));
  } catch (e) {
    if (e instanceof ParseError)
      return {
        ok: false,
        code: e.code,
        message: { en: unreadableMessage(e.code, "en"), es: unreadableMessage(e.code, "es") },
      };
    throw e;
  }
  if (parsed.kind !== "relation") return fail("noEquals");
  if (parsed.op !== "=") return fail("inequality");
  const vars = new Set();
  const left = linearParts(toPoly(parsed.left), vars);
  const right = linearParts(toPoly(parsed.right), vars);
  if (left.error || right.error) return fail("linear");
  if (vars.size === 0) return fail("noVariable");
  if (vars.size > 1) return fail("oneVariable");
  const v = [...vars][0];
  const parts = [left.a, left.b, right.a, right.b].map(toBalance);
  if (parts.some((p) => p === null)) return fail("tooBig");
  const eq = equation(side(parts[0], parts[1]), side(parts[2], parts[3]), "=");
  return checkEquation(eq, v);
}
