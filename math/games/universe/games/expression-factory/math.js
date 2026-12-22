// Expression Factory — the mathematics. Pure functions, whole numbers, no DOM.
//
// x is a sealed box, 1 is a loose chocolate. Every expression here is a·x + b, written
// the way a student writes it, with parentheses meaning equal trays: 3(x + 2).

/** a·x + b for a value of x. */
export const at = (p, x) => p.a * x + p.b;
export const same = (p, q) => p.a === q.a && p.b === q.b;

export function gcd(a, b) {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}

/**
 * Read an expression in ordinary student notation: 2x + 5, 5+2X, 2·x, x*2, 3(x + 2), (x+2)3, x + x + 1.
 * Returns null when it cannot be read, else { a, b, terms }: the value a·x + b, and each
 * term as it was written: { a, b, br, plain } where `br` is { k, a, b } for k(ax + b) and
 * `plain` is how many bare numbers were multiplied together.
 */
export function parse(text) {
  const s = String(text)
    .toLowerCase()
    .replace(/[−–—]/g, "-")
    .replace(/[×·*•]/g, "*")
    .replace(/\s+/g, " ")
    .trim();
  // "2 3" is not a number: refuse it rather than read 23.
  if (!s || s.length > 40 || /\d \d/.test(s) || !/^[\dx+\-*() ]+$/.test(s)) return null;
  const t = s.replaceAll(" ", "").match(/\d+|./g);
  let i = 0;
  let bad = false;
  const atom = () => {
    const c = t[i++];
    if (c === "x") return { a: 1, b: 0, what: "x" };
    if (c === "(") {
      const v = sum();
      if (t[i++] !== ")") bad = true;
      return { a: v.a, b: v.b, what: "(" };
    }
    if (c === undefined || !/^\d{1,4}$/.test(c)) {
      bad = true;
      return { a: 0, b: 0, what: "" };
    }
    return { a: 0, b: Number(c), what: "1" };
  };
  const product = () => {
    let sign = 1;
    if (t[i] === "-") {
      sign = -1;
      i++;
    }
    let v = atom();
    let k = v.what === "1" ? v.b : 1;
    let inner = v.what === "(" ? v : null;
    let plain = v.what === "1" ? 1 : 0;
    while (!bad && i < t.length && /^(\*|x|\(|\d+)$/.test(t[i])) {
      const beside = t[i] !== "*";
      if (!beside) i++;
      // x3 is not how anyone writes a product, but (x + 2)3 and x * 3 are.
      else if (/\d/.test(t[i]) && t[i - 1] !== ")") bad = true;
      const f = atom();
      if (v.a && f.a) bad = true; // x times x never happens in this factory
      if (f.what === "1") {
        k *= f.b;
        plain++;
      }
      if (f.what === "(") {
        if (inner) bad = true;
        inner = f;
      }
      v = { a: v.a * f.b + v.b * f.a, b: v.b * f.b, what: "" };
    }
    return {
      a: sign * v.a + 0,
      b: sign * v.b + 0,
      br: inner ? { k: sign * k, a: inner.a, b: inner.b } : null,
      plain,
    };
  };
  const sum = () => {
    const terms = [product()];
    while (!bad && (t[i] === "+" || t[i] === "-")) {
      const k = t[i++] === "+" ? 1 : -1;
      const p = product();
      terms.push({ a: k * p.a + 0, b: k * p.b + 0, br: p.br && { k: k * p.br.k, a: p.br.a, b: p.br.b }, plain: p.plain });
    }
    let a = 0;
    let b = 0;
    for (const p of terms) {
      a += p.a;
      b += p.b;
    }
    return { a, b, terms };
  };
  const v = sum();
  return bad || i !== t.length ? null : v;
}

const flat = (e) => e.terms.every((p) => !p.br && p.plain < 2);
/** No parentheses, and no product of bare numbers left to do. */
export const isFlat = flat;
/** At most one x term and one number: nothing left to put together. */
export const isShortest = (e) =>
  flat(e) &&
  e.terms.filter((p) => p.a).length <= 1 &&
  e.terms.filter((p) => !p.a).length <= 1 &&
  (e.terms.length === 1 || e.terms.every((p) => p.a || p.b));
/** Written as one group of equal trays: k(ax + b). Returns { k, a, b } or null. */
export const asTrays = (e) => (e.terms.length === 1 && e.terms[0].br && e.terms[0].br.k > 1 ? e.terms[0].br : null);
/** Written with x in exactly one place, no parentheses. */
export const oneX = (e) => flat(e) && e.terms.filter((p) => p.a).length === 1;

/** 3x + 6, x, 4x − 3, 6. */
export function write(a, b) {
  const ax = a === 0 ? "" : a === 1 ? "x" : a === -1 ? "−x" : `${a < 0 ? "−" : ""}${Math.abs(a)}x`;
  if (!ax) return String(b).replace("-", "−");
  return b ? `${ax} ${b < 0 ? "−" : "+"} ${Math.abs(b)}` : ax;
}
export const writeTrays = (k, a, b) => (k === 1 ? write(a, b) : `${k}(${write(a, b)})`);

// ---------- chains of machines, still used by The Final Reality ----------
const reduce = (n, d) => {
  const g = (gcd(n, d) || 1) * (d < 0 ? -1 : 1);
  return { n: n / g, d: d / g };
};
function machine(m, v, x) {
  switch (m.op) {
    case "+":
      return reduce(v.n + m.k * v.d, v.d);
    case "-":
      return reduce(v.n - m.k * v.d, v.d);
    case "*":
      return reduce(v.n * m.k, v.d);
    case "/":
      return reduce(v.n, v.d * m.k);
    case "+x":
      return reduce(v.n + x * v.d, v.d);
    case "-x":
      return reduce(v.n - x * v.d, v.d);
    case "*x":
      return reduce(v.n * x, v.d);
    default:
      return v;
  }
}
const run = (line, x) => line.reduce((v, m) => machine(m, v, x), reduce(x, 1));
/** Two chains of machines ({ op, k }) agree for every x. Five values settle any chain of that game. */
export function equivalent(a, b) {
  return [0, 1, 2, 3, 4].every((x) => {
    const p = run(a, x);
    const q = run(b, x);
    return p.n === q.n && p.d === q.d;
  });
}
