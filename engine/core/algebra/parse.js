// Math-keypad parser for grade 6-8 expressions, equations and inequalities.
// Accepts 3x, 3*x, x*3, 3·x, 3×x, 2(x+1), (x+1)(x+2), x^2, x², 1/2, 0,5 (decimalComma), ÷, − (U+2212).
// Every letter is its own variable, so "xy" reads as x·y. "x3" is rejected (write 3x).
// AST nodes: num{v}, var{name}, add{args}, mul{args}, neg{a}, pow{base,exp:int}, div{a,b}.
import { parseNumber } from "./rational.js";

export class ParseError extends Error {
  constructor(code, message, pos = 0) {
    super(message);
    this.code = code;
    this.pos = pos;
  }
}

const SUPERS = { "²": "2", "³": "3", "⁴": "4", "⁵": "5" };
const REL = ["<=", ">=", "≤", "≥", "=", "<", ">"];
const REL_NORM = { "≤": "<=", "≥": ">=" };

function tokenize(src, { decimalComma }) {
  const s = src
    .replace(/−|–|—/g, "-")
    .replace(/[×·⋅]/g, "*")
    .replace(/[÷∕⁄]/g, "/")
    .replace(/\*\*/g, "^")
    .replace(/[²³⁴⁵]/g, (c) => `^${SUPERS[c]}`);
  const numRe = decimalComma ? /^\d+(?:[.,]\d+)?/ : /^\d+(?:\.\d+)?/;
  const out = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    const m = numRe.exec(s.slice(i));
    if (m) {
      if (s[i + m[0].length] === "%") {
        // A percent is a number over 100: "50%" reads as (50/100), so 50%x is half of x.
        const v = parseNumber(m[0], { decimalComma });
        out.push({ k: "(", pos: i }, { k: "num", v, pos: i }, { k: "/", pos: i });
        out.push({ k: "num", v: parseNumber("100"), pos: i }, { k: ")", pos: i });
        i += m[0].length + 1;
        continue;
      }
      out.push({ k: "num", v: parseNumber(m[0], { decimalComma }), pos: i });
      i += m[0].length;
      continue;
    }
    if (/[a-zA-Z]/.test(c)) {
      out.push({ k: "var", v: c.toLowerCase(), pos: i++ });
      continue;
    }
    const rel = REL.find((r) => s.startsWith(r, i));
    if (rel) {
      out.push({ k: "rel", v: REL_NORM[rel] ?? rel, pos: i });
      i += rel.length;
      continue;
    }
    if ("+-*/^()".includes(c)) {
      out.push({ k: c, pos: i++ });
      continue;
    }
    throw new ParseError("char", `Unexpected "${c}"`, i);
  }
  return out;
}

const startsAtom = (t) => t && (t.k === "num" || t.k === "var" || t.k === "(");

function parseSide(tokens, start, end) {
  let p = start;
  const peek = () => (p < end ? tokens[p] : undefined);
  const take = (k) => {
    const t = peek();
    if (!t || t.k !== k) throw new ParseError("syntax", `Expected ${k}`, t?.pos ?? 0);
    p++;
    return t;
  };

  function atom() {
    const t = peek();
    if (!t) throw new ParseError("end", "Expression ends too soon", tokens[end - 1]?.pos ?? 0);
    if (t.k === "num") return p++, { t: "num", v: t.v };
    if (t.k === "var") return p++, { t: "var", name: t.v };
    if (t.k === "(") {
      p++;
      const e = expr();
      take(")");
      return e;
    }
    throw new ParseError("syntax", "Unexpected symbol", t.pos);
  }

  function power() {
    const base = atom();
    if (peek()?.k !== "^") return base;
    p++;
    const negExp = peek()?.k === "-" ? (p++, true) : false;
    return { t: "pow", base, exp: atom(), negExp };
  }

  function unary() {
    const t = peek();
    if (t?.k === "-") return p++, { t: "neg", a: unary() };
    if (t?.k === "+") return p++, unary();
    return power();
  }

  function term() {
    let left = unary();
    for (;;) {
      const t = peek();
      if (t?.k === "*") {
        p++;
        left = { t: "mul", args: [left, unary()] };
      } else if (t?.k === "/") {
        p++;
        left = { t: "div", a: left, b: unary() };
      } else if (startsAtom(t)) {
        if (t.k === "num")
          throw new ParseError(
            left.t === "num" ? "implicit" : "numberAfter",
            "Put the number before the letter (3x, not x3) or add × between them",
            t.pos,
          );
        left = { t: "mul", args: [left, power()], implicit: true };
      } else return left;
    }
  }

  function expr() {
    let left = term();
    for (;;) {
      const t = peek();
      if (t?.k === "+") {
        p++;
        left = { t: "add", args: [left, term()] };
      } else if (t?.k === "-") {
        p++;
        left = { t: "add", args: [left, { t: "neg", a: term() }] };
      } else return left;
    }
  }

  if (start >= end) throw new ParseError("empty", "Nothing to read", 0);
  const e = expr();
  if (p < end) throw new ParseError("syntax", "Could not read the rest", tokens[p].pos);
  return e;
}

/** Exponents must be whole numbers 0..12. */
function fixPowers(n) {
  if (!n || typeof n !== "object") return n;
  if (n.t === "pow") {
    const e = n.exp;
    if (e.t !== "num" || e.v.d !== 1n || e.v.n > 12n || n.negExp)
      throw new ParseError("exponent", "Exponents must be whole numbers from 0 to 12");
    n.exp = Number(e.v.n);
    n.base = fixPowers(n.base);
    delete n.negExp;
    return n;
  }
  for (const k of ["a", "b"]) if (n[k]) n[k] = fixPowers(n[k]);
  if (n.args) n.args = n.args.map(fixPowers);
  return n;
}

/**
 * parse("3x + 2")     -> { kind: "expr", ast }
 * parse("3x + 2 = 8") -> { kind: "relation", op: "=", left, right }
 * Throws ParseError (with a machine `code`) for unreadable input.
 */
export function parse(src, { decimalComma = false } = {}) {
  const text = String(src ?? "");
  if (!text.trim()) throw new ParseError("empty", "Nothing to read");
  const tokens = tokenize(text, { decimalComma });
  const relAt = tokens.flatMap((t, i) => (t.k === "rel" ? [i] : []));
  if (relAt.length > 1) throw new ParseError("relation", "Only one =, <, or > per line");
  if (relAt.length === 1) {
    const i = relAt[0];
    return {
      kind: "relation",
      op: tokens[i].v,
      left: fixPowers(parseSide(tokens, 0, i)),
      right: fixPowers(parseSide(tokens, i + 1, tokens.length)),
    };
  }
  return { kind: "expr", ast: fixPowers(parseSide(tokens, 0, tokens.length)) };
}
