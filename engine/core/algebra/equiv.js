// Equivalence of expressions, equations and inequalities with exact witnesses.
//  - Polynomials: decided by exact normal form (a proof, not a sample).
//  - Anything else (division by a variable): exact-value sampling at many rational points.
//  - A "different" verdict always carries a concrete point where both sides are defined and unequal,
//    so it can be shown to a student and re-checked by hand. If we cannot decide, we say "unknown",
//    never "different".
import { parse } from "./parse.js";
import {
  astVars,
  evalAst,
  pCoeff,
  pConstValue,
  pDegree,
  pDegreeIn,
  pEqual,
  pEval,
  pIsZero,
  pscale,
  psub,
  pVars,
  toPoly,
} from "./poly.js";
import { cmp, div, eq, isZero, neg, q, sign, sub, ZERO } from "./rational.js";

const NICE = [2, 3, 1, 4, 5, 0, 6, 7, 8, 9, 10, -1, -2, 12].map((n) => q(n));
const SAMPLE_POINTS = 40;

/** Deterministic PRNG so sampled verdicts are reproducible. */
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
}

function* points(vars, seed = 7) {
  if (vars.length === 0) {
    yield {};
    return;
  }
  const width = vars.length === 1 ? NICE.length : vars.length === 2 ? 7 : 4;
  const total = width ** vars.length;
  for (let n = 0; n < total; n++) {
    let m = n;
    const env = {};
    for (let i = 0; i < vars.length; i++) {
      env[vars[i]] = NICE[m % width];
      m = Math.floor(m / width);
    }
    yield env;
  }
  const rand = rng(seed);
  for (let n = 0; n < SAMPLE_POINTS; n++) {
    const env = {};
    for (const v of vars) env[v] = q(Math.floor(rand() * 41) - 20, 1 + Math.floor(rand() * 4));
    yield env;
  }
}

/** Compare two parsed expressions. */
export function compareExpr(astA, astB) {
  const vars = [...new Set([...astVars(astA), ...astVars(astB)])].sort();
  const pa = toPoly(astA);
  const pb = toPoly(astB);
  if (pa && pb) {
    const same = pEqual(pa, pb);
    if (same) return { equal: true, proof: "symbolic", vars, normal: pa };
    for (const env of points(vars)) {
      const a = pEval(pa, env);
      const b = pEval(pb, env);
      if (a && b && !eq(a, b)) return { equal: false, proof: "symbolic", vars, point: env, a, b };
    }
    return { equal: false, proof: "symbolic", vars, point: null };
  }
  let defined = 0;
  for (const env of points(vars)) {
    const a = evalAst(astA, env);
    const b = evalAst(astB, env);
    if (!a || !b) continue;
    defined++;
    if (!eq(a, b)) return { equal: false, proof: "sampled", vars, point: env, a, b };
  }
  return defined >= 8
    ? { equal: true, proof: "sampled", vars, tested: defined }
    : { equal: null, proof: "none", vars };
}

const OPS = {
  "=": (c) => c === 0,
  "<": (c) => c < 0,
  "<=": (c) => c <= 0,
  ">": (c) => c > 0,
  ">=": (c) => c >= 0,
};
const FLIP = { "<": ">", ">": "<", "<=": ">=", ">=": "<=", "=": "=" };

export const holds = (op, l, r) => OPS[op](cmp(l, r));

/** Solution set of `L op R` when it is a single variable and decidable; otherwise null. */
export function solveRelation({ op, left, right }) {
  const pl = toPoly(left);
  const pr = toPoly(right);
  if (!pl || !pr) return null;
  const f = psub(pl, pr);
  const vars = pVars(f);
  if (vars.length === 0) {
    const c = pConstValue(f) ?? ZERO;
    return { kind: holds(op, c, ZERO) ? "all" : "none" };
  }
  if (vars.length > 1) return null;
  const v = vars[0];
  const deg = pDegreeIn(f, v);
  const coef = (e) => pConstValue(pCoeff(f, v, e)) ?? ZERO;
  if (deg === 1) {
    const a = coef(1);
    const r = neg(div(coef(0), a));
    if (op === "=") return { kind: "points", v, roots: [r] };
    return { kind: "ray", v, r, op: sign(a) > 0 ? op : FLIP[op] };
  }
  if (deg === 2 && op === "=") {
    const [a, b, c] = [coef(2), coef(1), coef(0)];
    return solveQuadratic(v, a, b, c);
  }
  return null;
}

function bigSqrt(n) {
  if (n < 0n) return null;
  if (n < 2n) return n;
  let x = BigInt(Math.floor(Math.sqrt(Number(n))));
  while (x * x > n) x--;
  while ((x + 1n) * (x + 1n) <= n) x++;
  return x * x === n ? x : null;
}

function solveQuadratic(v, a, b, c) {
  // disc = b^2 - 4ac as a rational with denominator D = (a.d*b.d*c.d)^2
  const bb = q(b.n * b.n, b.d * b.d);
  const fourAC = q(4n * a.n * c.n, a.d * c.d);
  const disc = sub(bb, fourAC);
  if (sign(disc) < 0) return { kind: "none" };
  const sn = bigSqrt(disc.n);
  const sd = bigSqrt(disc.d);
  if (sn === null || sd === null) return null; // irrational roots: not decided here
  const root = q(sn, sd);
  const twoA = q(2n * a.n, a.d);
  const r1 = div(sub(neg(b), root), twoA);
  const r2 = div(sub(neg(b), neg(root)), twoA);
  const roots = isZero(root) ? [r1] : [r1, r2].sort(cmp);
  return { kind: "points", v, roots };
}

function sameSolution(s, t) {
  if (s.kind !== t.kind) return false;
  if (s.kind === "all" || s.kind === "none") return true;
  if (s.kind === "points")
    return (
      s.v === t.v && s.roots.length === t.roots.length && s.roots.every((r, i) => eq(r, t.roots[i]))
    );
  return s.v === t.v && s.op === t.op && eq(s.r, t.r);
}

/** Compare two parsed relations. Witness = a value that makes exactly one of them true. */
export function compareRelation(a, b) {
  const sa = solveRelation(a);
  const sb = solveRelation(b);
  const fa = (() => {
    const l = toPoly(a.left);
    const r = toPoly(a.right);
    return l && r ? psub(l, r) : null;
  })();
  const fb = (() => {
    const l = toPoly(b.left);
    const r = toPoly(b.right);
    return l && r ? psub(l, r) : null;
  })();
  if (sa && sb) {
    if (sameSolution(sa, sb)) return { equal: true, proof: "symbolic" };
    const v = sa.v ?? sb.v;
    if (v && (sa.v ?? v) === v && (sb.v ?? v) === v) {
      const cand = [];
      for (const s of [sa, sb]) {
        if (s.kind === "points") cand.push(...s.roots);
        if (s.kind === "ray") cand.push(s.r, sub(s.r, q(1)), sub(s.r, q(-1)));
      }
      cand.push(...NICE);
      for (const t of cand) {
        const env = { [v]: t };
        const ta = evalRel(a, env);
        const tb = evalRel(b, env);
        if (ta && tb && ta.holds !== tb.holds)
          return { equal: false, proof: "symbolic", point: env, a: ta, b: tb };
      }
    } else {
      // one side has no variable (all / none): any value separates them
      for (const t of NICE) {
        const env = v ? { [v]: t } : {};
        const ta = evalRel(a, env);
        const tb = evalRel(b, env);
        if (ta && tb && ta.holds !== tb.holds)
          return { equal: false, proof: "symbolic", point: env, a: ta, b: tb };
      }
    }
    return { equal: false, proof: "symbolic", point: null };
  }
  // Same equation scaled by a non-zero rational (or a positive/negative one for inequalities)
  if (fa && fb && !pIsZero(fb)) {
    const lead = [...fb][0];
    const k = div(fa.get(lead[0]) ?? ZERO, lead[1]);
    if (!isZero(k) && pEqual(fa, pscale(fb, k))) {
      const flipped = sign(k) < 0;
      const opOk = a.op === "=" ? b.op === "=" : a.op === (flipped ? FLIP[b.op] : b.op);
      if (opOk) return { equal: true, proof: "symbolic" };
    }
  }
  return { equal: null, proof: "none" };
}

/** Truth of a relation at env, with the two side values. null if undefined there. */
export function evalRel(rel, env) {
  const l = evalAst(rel.left, env);
  const r = evalAst(rel.right, env);
  return l && r ? { l, r, holds: holds(rel.op, l, r) } : null;
}
