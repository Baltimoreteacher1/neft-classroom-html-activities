// Expression Factory — the mathematics. Pure functions, no DOM.
// Lessons 6-5 (write and evaluate algebraic expressions), 6-6 / 6-8
// (equivalent expressions), 6-14 (the distributive property), 6-15
// (simplify). A production line is a chain of machines, each one operation:
//   { op: "+", k }  { op: "-", k }  { op: "*", k }  { op: "/", k }  { op: "+x" }  { op: "-x" }  { op: "*x" }
// A crate enters carrying a value of x and leaves carrying the expression's
// value. Values are exact fractions { n, d } so ÷ never rounds.

const gcd = (a, b) => {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a || 1;
};
export const frac = (n, d = 1) => {
  const g = gcd(n, d) * (d < 0 ? -1 : 1);
  return { n: n / g, d: d / g };
};
export const eqFrac = (a, b) => a.n === b.n && a.d === b.d;
export const fracText = (f) => `${f.n < 0 ? "−" : ""}${Math.abs(f.n)}${f.d === 1 ? "" : `/${f.d}`}`;

/** Run one machine on a crate value; `x` is the crate's original input. */
export function runMachine(m, v, x) {
  switch (m.op) {
    case "+":
      return frac(v.n + m.k * v.d, v.d);
    case "-":
      return frac(v.n - m.k * v.d, v.d);
    case "*":
      return frac(v.n * m.k, v.d);
    case "/":
      return frac(v.n, v.d * m.k);
    case "+x":
      return frac(v.n + x * v.d, v.d);
    case "-x":
      return frac(v.n - x * v.d, v.d);
    case "*x":
      return frac(v.n * x, v.d);
    default:
      return v;
  }
}

/** Every intermediate value of a crate through a line, input first. */
export function trace(line, x) {
  const out = [frac(x)];
  for (const m of line) out.push(runMachine(m, out.at(-1), x));
  return out;
}

export const evaluate = (line, x) => trace(line, x).at(-1);

/**
 * Two lines are equivalent when they agree for every value of x. A line has
 * at most one × x per machine, so five values settle any line the factory builds.
 */
export const equivalent = (a, b) => [0, 1, 2, 3, 4].every((x) => eqFrac(evaluate(a, x), evaluate(b, x)));

export const sameChain = (a, b) =>
  a.length === b.length && a.every((m, i) => m.op === b[i].op && (m.k ?? 0) === (b[i].k ?? 0));

/** Written form of a line, the way a person writes it: 3(x + 2), 2x + 6, (x + 4) ÷ 2. */
export function write(line, letter = "x") {
  let s = letter;
  let kind = "mono"; // mono | prod | sum
  let coef = 1; // while the expression is still one term
  for (const m of line) {
    if (m.op === "*") {
      if (kind === "mono") s = `${(coef *= m.k)}${letter}`;
      else {
        s = `${m.k}(${s})`;
        kind = "prod";
      }
    } else if (m.op === "/") {
      s = kind === "sum" ? `(${s}) ÷ ${m.k}` : `${s} ÷ ${m.k}`;
      kind = "prod";
    } else {
      const sign = m.op[0] === "+" ? "+" : "−";
      s = `${s} ${sign} ${m.op.length > 1 ? letter : m.k}`;
      kind = "sum";
    }
  }
  return s;
}

export const machineText = (m, letter = "x") =>
  `${{ "+": "+", "-": "−", "*": "×", "/": "÷" }[m.op[0]]} ${m.op.length > 1 ? letter : m.k}`;

/** Typed signs to one spelling: − × ÷ become - * /. */
const plain = (text) =>
  String(text).toLowerCase().replace(/[−–—]/g, "-").replace(/[×·]/g, "*").replace(/÷/g, "/").replace(/\s+/g, " ").trim();

/** A machine plate: a sign, then a whole number or the letter. "×3", "+ x". */
export function readMachine(text, letter = "x") {
  const s = plain(text).replaceAll(" ", "");
  const m = /^([+\-*/])(\d{1,3}|[a-z])$/.exec(s);
  if (!m) return null;
  const [, op, k] = m;
  if (k === letter) return op === "/" ? null : { op: `${op}x` };
  if (!/^\d+$/.test(k) || (op === "/" && +k === 0)) return null;
  return { op, k: Number(k) };
}

/**
 * Read a written expression in one letter: whole numbers, the letter, + − × ÷ and
 * parentheses; a number beside the letter or a parenthesis multiplies.
 * Returns { at(x) -> fraction or null, numbers, usesLetter, ops }, or null when unreadable.
 */
export function parseExpr(text, letter = "x") {
  const s = plain(text);
  // "2 3" is not a number: refuse it rather than read 23.
  if (!s || s.length > 40 || /\d \d/.test(s)) return null;
  const t = s.replaceAll(" ", "").match(/\d+|./g);
  let i = 0;
  let bad = false;
  const numbers = [];
  let ops = 0;
  let usesLetter = false;
  const node = (op, a, b) => {
    ops++;
    return (x) => {
      const p = a(x);
      const q = b(x);
      if (!p || !q) return null;
      if (op === "+") return frac(p.n * q.d + q.n * p.d, p.d * q.d);
      if (op === "-") return frac(p.n * q.d - q.n * p.d, p.d * q.d);
      if (op === "*") return frac(p.n * q.n, p.d * q.d);
      return q.n ? frac(p.n * q.d, p.d * q.n) : null;
    };
  };
  const atom = () => {
    const c = t[i++];
    if (c === letter) {
      usesLetter = true;
      return (x) => frac(x);
    }
    if (c === "(") {
      const v = sum();
      if (t[i++] !== ")") bad = true;
      return v;
    }
    if (c === undefined || !/^\d{1,4}$/.test(c)) {
      bad = true;
      return () => null;
    }
    numbers.push(Number(c));
    return () => frac(Number(c));
  };
  const product = () => {
    let v = atom();
    while (!bad && i < t.length) {
      const c = t[i];
      if (c === "*" || c === "/") {
        i++;
        v = node(c, v, atom());
      } else if (c === letter || c === "(") v = node("*", v, atom());
      else {
        // A number written after the letter or a parenthesis (x3) is not how anyone writes a product.
        if (/\d/.test(c)) bad = true;
        break;
      }
    }
    return v;
  };
  const sum = () => {
    let v = product();
    while (!bad && (t[i] === "+" || t[i] === "-")) {
      const op = t[i++];
      v = node(op, v, product());
    }
    return v;
  };
  const at = sum();
  return bad || i !== t.length ? null : { at, numbers, usesLetter, ops };
}

/** Do two readings agree for every value of the letter? Seven values settle anything typed here. */
export const agree = (f, g) =>
  [2, 3, 5, 7, 11, 13, 17].every((x) => {
    const a = f(x);
    const b = g(x);
    return !!a && !!b && eqFrac(a, b);
  });
