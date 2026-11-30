// Exact polynomial normal form (rational coefficients, any number of single-letter variables),
// exact evaluation, and readable rendering of an AST.
import { add, div, eq, format, isZero, mul, neg, ONE, pow, q, sub, ZERO } from "./rational.js";

// A Poly is a Map<monomialKey, Rational>. monomialKey = "" (constant) or "x:2|y:1" (vars sorted).
const key = (m) =>
  Object.keys(m)
    .sort()
    .filter((v) => m[v] > 0)
    .map((v) => `${v}:${m[v]}`)
    .join("|");
const unkey = (k) =>
  Object.fromEntries(k ? k.split("|").map((p) => [p.split(":")[0], Number(p.split(":")[1])]) : []);

const clean = (p) => {
  for (const [k, c] of p) if (isZero(c)) p.delete(k);
  return p;
};
export const constant = (r) => clean(new Map([["", r]]));
export const variable = (name) => new Map([[key({ [name]: 1 }), ONE]]);

export function padd(a, b) {
  const out = new Map(a);
  for (const [k, c] of b) out.set(k, out.has(k) ? add(out.get(k), c) : c);
  return clean(out);
}
export const pneg = (a) => new Map([...a].map(([k, c]) => [k, neg(c)]));
export const psub = (a, b) => padd(a, pneg(b));
export function pmul(a, b) {
  const out = new Map();
  for (const [ka, ca] of a)
    for (const [kb, cb] of b) {
      const m = unkey(ka);
      for (const [v, e] of Object.entries(unkey(kb))) m[v] = (m[v] ?? 0) + e;
      const k = key(m);
      const c = mul(ca, cb);
      out.set(k, out.has(k) ? add(out.get(k), c) : c);
    }
  return clean(out);
}
export function ppow(a, n) {
  let out = constant(ONE);
  for (let i = 0; i < n; i++) out = pmul(out, a);
  return out;
}
export const pscale = (a, r) => clean(new Map([...a].map(([k, c]) => [k, mul(c, r)])));
export const pIsZero = (a) => a.size === 0;
export function pEqual(a, b) {
  if (a.size !== b.size) return false;
  for (const [k, c] of a) if (!b.has(k) || !eq(b.get(k), c)) return false;
  return true;
}
export const pConstValue = (a) =>
  a.size === 0 ? ZERO : a.size === 1 && a.has("") ? a.get("") : null;
export const pVars = (a) =>
  [...new Set([...a.keys()].flatMap((k) => Object.keys(unkey(k))))].sort();
export const pDegree = (a) =>
  Math.max(0, ...[...a.keys()].map((k) => Object.values(unkey(k)).reduce((s, e) => s + e, 0)));
export const pDegreeIn = (a, v) => Math.max(0, ...[...a.keys()].map((k) => unkey(k)[v] ?? 0));
/** Coefficient of v^e (a Poly in the other variables). */
export function pCoeff(a, v, e) {
  const out = new Map();
  for (const [k, c] of a) {
    const m = unkey(k);
    if ((m[v] ?? 0) !== e) continue;
    delete m[v];
    out.set(key(m), c);
  }
  return out;
}

export function pEval(a, env) {
  let total = ZERO;
  for (const [k, c] of a) {
    let t = c;
    for (const [v, e] of Object.entries(unkey(k))) {
      if (!env[v]) return null;
      t = mul(t, pow(env[v], e));
    }
    total = add(total, t);
  }
  return total;
}

/** AST -> Poly, or null when the expression is not a polynomial (divides by a variable, or by zero). */
export function toPoly(ast) {
  switch (ast.t) {
    case "num":
      return constant(ast.v);
    case "var":
      return variable(ast.name);
    case "neg": {
      const a = toPoly(ast.a);
      return a && pneg(a);
    }
    case "add": {
      const parts = ast.args.map(toPoly);
      return parts.includes(null) ? null : parts.reduce(padd);
    }
    case "mul": {
      const parts = ast.args.map(toPoly);
      return parts.includes(null) ? null : parts.reduce(pmul);
    }
    case "pow": {
      const b = toPoly(ast.base);
      return b && ppow(b, ast.exp);
    }
    case "div": {
      const a = toPoly(ast.a);
      const b = toPoly(ast.b);
      const k = b && pConstValue(b);
      if (!a || !k || isZero(k)) return null;
      return pscale(a, div(ONE, k));
    }
    default:
      return null;
  }
}

/** Exact value of an AST at env (name -> Rational). null when undefined (division by zero). */
export function evalAst(ast, env) {
  switch (ast.t) {
    case "num":
      return ast.v;
    case "var":
      return env[ast.name] ?? null;
    case "neg": {
      const a = evalAst(ast.a, env);
      return a && neg(a);
    }
    case "add": {
      let s = ZERO;
      for (const x of ast.args) {
        const v = evalAst(x, env);
        if (!v) return null;
        s = add(s, v);
      }
      return s;
    }
    case "mul": {
      let s = ONE;
      for (const x of ast.args) {
        const v = evalAst(x, env);
        if (!v) return null;
        s = mul(s, v);
      }
      return s;
    }
    case "pow": {
      const b = evalAst(ast.base, env);
      return b && (isZero(b) && ast.exp === 0 ? null : pow(b, ast.exp));
    }
    case "div": {
      const a = evalAst(ast.a, env);
      const b = evalAst(ast.b, env);
      return a && b && !isZero(b) ? div(a, b) : null;
    }
    default:
      return null;
  }
}

export function astVars(ast, out = new Set()) {
  if (ast.t === "var") out.add(ast.name);
  for (const k of ["a", "b", "base"]) if (ast[k]) astVars(ast[k], out);
  if (ast.args) for (const x of ast.args) astVars(x, out);
  return out;
}

const PREC = { add: 1, mul: 2, div: 2, neg: 3, pow: 4, num: 5, var: 5 };

/** Readable echo of what the parser understood. Uses a real minus sign and · for explicit-looking products. */
export function renderAst(ast, opts = {}, parent = 0) {
  const mark = opts.decimalMark ?? ".";
  const wrap = (s, p) => (p < parent ? `(${s})` : s);
  switch (ast.t) {
    case "num":
      return format(ast.v, { decimalMark: mark });
    case "var":
      return ast.name;
    case "neg":
      return wrap(`−${renderAst(ast.a, opts, PREC.neg)}`, PREC.neg);
    case "pow":
      return `${renderAst(ast.base, opts, PREC.pow + 1)}^${ast.exp}`;
    case "div":
      return wrap(
        `${renderAst(ast.a, opts, PREC.div)}/${renderAst(ast.b, opts, PREC.div + 1)}`,
        PREC.div,
      );
    case "mul": {
      const [a, b] = ast.args;
      const joinTight = ast.implicit && (b.t === "var" || b.t === "pow") && a.t === "num";
      const sep = joinTight ? "" : "·";
      return wrap(
        `${renderAst(a, opts, PREC.mul)}${sep}${renderAst(b, opts, PREC.mul + 1)}`,
        PREC.mul,
      );
    }
    case "add": {
      const [a, b] = ast.args;
      const left = renderAst(a, opts, PREC.add);
      if (b.t === "neg") return wrap(`${left} − ${renderAst(b.a, opts, PREC.add + 1)}`, PREC.add);
      return wrap(`${left} + ${renderAst(b, opts, PREC.add + 1)}`, PREC.add);
    }
    default:
      return "?";
  }
}

/** Canonical rendering of a Poly: highest degree first, "5x + 10", "x^2 − 3x". */
export function renderPoly(p, opts = {}) {
  if (p.size === 0) return "0";
  const mark = opts.decimalMark ?? ".";
  const terms = [...p].map(([k, c]) => ({ m: unkey(k), c }));
  terms.sort((x, y) => {
    const dx = Object.values(x.m).reduce((s, e) => s + e, 0);
    const dy = Object.values(y.m).reduce((s, e) => s + e, 0);
    return dy - dx || key(x.m).localeCompare(key(y.m));
  });
  return terms
    .map(({ m, c }, i) => {
      const body = Object.keys(m)
        .sort()
        .map((v) => (m[v] === 1 ? v : `${v}^${m[v]}`))
        .join("");
      const abs = c.n < 0n ? neg(c) : c;
      const coef = body && eq(abs, ONE) ? "" : format(abs, { decimalMark: mark });
      const text = body ? coef + body : coef;
      if (i === 0) return (c.n < 0n ? "−" : "") + text;
      return `${c.n < 0n ? "−" : "+"} ${text}`;
    })
    .join(" ");
}

export { q, sub };
