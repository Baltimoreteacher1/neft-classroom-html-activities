// Skywritten — exact arithmetic. No DOM.
//
// A rule is follower = a x leader + b with a and b as reduced fractions [n, d].
// A bell rings by an exact test, never by pixels: posts and heights are whole or
// half numbers, so every product below is exact.

const gcd = (a, b) => {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a || 1;
};
/** A reduced fraction [n, d] with d > 0. */
export function frac(n, d = 1) {
  if (d < 0) {
    n = -n;
    d = -d;
  }
  const g = gcd(n, d);
  return [n / g || 0, d / g];
}
/** A decimal number with up to six places, exactly. */
export function of(x) {
  let d = 1;
  while (d < 1e6 && Math.abs(x * d - Math.round(x * d)) > 1e-9) d *= 10;
  return frac(Math.round(x * d), d);
}
export const val = (f) => f[0] / f[1];
export const add = (p, q) => frac(p[0] * q[1] + q[0] * p[1], p[1] * q[1]);
export const mul = (p, q) => frac(p[0] * q[0], p[1] * q[1]);
export const div = (p, q) => frac(p[0] * q[1], p[1] * q[0]);
export const neg = (p) => [-p[0] || 0, p[1]];
export const same = (p, q) => p[0] === q[0] && p[1] === q[1];

/** The follower's height for a leader at x, as a plain number for drawing. */
export const at = (r, x) => (r.a[0] / r.a[1]) * x + r.b[0] / r.b[1];
/** The same, exactly, for a whole or half x. */
export const exact = (r, x) => add(mul(r.a, of(x)), r.b);
/** Does the line go exactly through (w, h)? */
export const hits = (r, w, h) => same(exact(r, w), of(h));
/** outer(inner(x)): a kite flown from a kite. */
export const chain = (outer, inner) => ({ a: mul(outer.a, inner.a), b: add(mul(outer.a, inner.b), outer.b) });

/** 2.5 in both languages, as the lessons write it; thirds and the like stay fractions. */
export function show(x, _lang) {
  const f = Array.isArray(x) ? x : of(x);
  const v = f[0] / f[1];
  if (Math.abs(v * 100 - Math.round(v * 100)) > 1e-9) return `${f[0]}/${f[1]}`;
  const s = String(Math.round(v * 100) / 100).replace("-", "−");
  return s;
}

/** "h = 2.5w + 10", as it is written on a ribbon. */
export function ruleText(r, follower, leader, lang) {
  const a = same(r.a, [1, 1]) ? "" : r.a[1] === 1 || show(r.a).indexOf("/") < 0 ? show(r.a, lang) : `${show(r.a)} `;
  const b = val(r.b);
  const main = r.a[0] === 0 ? show(r.b, lang) : `${a}${leader}${b ? ` ${b < 0 ? "−" : "+"} ${show(Math.abs(b), lang)}` : ""}`;
  return `${follower} = ${main}`;
}

// ---------- reading an equation ----------
// Linear forms: { c: constant, k: { letter: coefficient } }, every number a fraction.
const LIMIT = 1e6;
const con = (f) => ({ c: f, k: {} });
const scale = (e, f) => {
  const k = {};
  for (const x in e.k) k[x] = mul(e.k[x], f);
  return { c: mul(e.c, f), k };
};
const plus = (p, q) => {
  const k = { ...p.k };
  for (const x in q.k) k[x] = k[x] ? add(k[x], q.k[x]) : q.k[x];
  return { c: add(p.c, q.c), k };
};
const flat = (e) => Object.values(e.k).every((f) => f[0] === 0);

/**
 * Read a typed equation as a linear rule for `me` (the follower's letter).
 * @param {string} text @param {string} me @param {string[]} letters what this ribbon knows
 * @returns {{ rule?: {a: number[], b: number[]}, lead?: string, error?: string }}
 *   error: "empty" | "equals" | "letter" | "read" | "two" | "self" | "const"
 */
export function parseRule(text, me, letters) {
  const s = String(text).toLowerCase().replace(/[½¼¾]/g, (c) => ` ${{ "½": "1/2", "¼": "1/4", "¾": "3/4" }[c]}`).replace(/\s+/g, " ").trim();
  if (!s) return { error: "empty" };
  const toks = [];
  const re = /\s*(?:(\d+) (\d+)\/(\d+)(?![\d.,])|(\d+(?:[.,]\d+)?|[.,]\d+)|([a-z])|([=+\-−*×·/÷()]))/y;
  let at = 0;
  while (at < s.length) {
    re.lastIndex = at;
    const m = re.exec(s);
    if (!m) return { error: "read" };
    at = re.lastIndex;
    // "2 1/2" is one number, as a mixed number is written.
    if (m[1]) {
      if (!Number(m[3])) return { error: "read" };
      if (Number(m[2]) >= Number(m[3])) return { error: "mixed" };
      toks.push({ n: frac(Number(m[1]) * Number(m[3]) + Number(m[2]), Number(m[3])) });
    } else if (m[4]) {
      // 2,500 could be a thousand or a decimal: ask again.
      if (/,\d{3}$/.test(m[4])) return { error: "comma" };
      toks.push({ n: of(Number(m[4].replace(",", "."))) });
    } else if (m[5]) toks.push(m[5] === "x" ? { o: "*" } : { l: m[5] });
    else toks.push({ o: { "−": "-", "×": "*", "·": "*", "÷": "/" }[m[6]] || m[6] });
  }
  if (toks.some((t) => t.l && t.l !== me && !letters.includes(t.l))) return { error: "letter" };
  if (toks.filter((t) => t.o === "=").length !== 1) return { error: "equals" };
  let i = 0;
  const bad = () => {
    throw new Error("read");
  };
  const atom = () => {
    const t = toks[i++];
    if (!t) return bad();
    if (t.n) return con(t.n);
    if (t.l) return { c: [0, 1], k: { [t.l]: [1, 1] } };
    if (t.o === "(") {
      const e = sum();
      if (toks[i++]?.o !== ")") bad();
      return e;
    }
    if (t.o === "-") return scale(atom(), [-1, 1]);
    return bad();
  };
  // "h/w = 2.5" says the same as h = 2.5w wherever there is a w to divide by.
  let under = null;
  const times = (p, q) => (flat(p) ? scale(q, p.c) : flat(q) ? scale(p, q.c) : bad());
  const product = () => {
    let e = atom();
    for (;;) {
      const t = toks[i];
      if (!t || t.o === ")" || t.o === "=" || t.o === "+" || t.o === "-") return e;
      if (t.o === "*") {
        i++;
        e = times(e, atom());
      } else if (t.o === "/") {
        i++;
        const q = atom();
        if (!flat(q)) {
          if (under || q.c[0]) bad();
          under = { q, side: i };
          return e;
        }
        if (q.c[0] === 0) bad();
        e = scale(e, div([1, 1], q.c));
      } else {
        // "2 5" is not twenty-five and not ten: a number never sits right after a number.
        if (t.n && toks[i - 1]?.n) bad();
        e = times(e, atom());
      }
    }
  };
  const sum = () => {
    let e = product();
    while (toks[i]?.o === "+" || toks[i]?.o === "-") {
      const minus = toks[i++].o === "-";
      const q = product();
      e = plus(e, minus ? scale(q, [-1, 1]) : q);
    }
    return e;
  };
  try {
    // A letter under the bar has to be the end of its side, with only a number across from it.
    const side = () => {
      const from = i;
      const e = sum();
      const mine = under && under.side > from;
      if (mine && (under.side !== i || e.c[0] || toks.slice(from, i).some((t) => t.o === "+" || t.o === "-"))) bad();
      return mine ? { e, q: under.q } : { e };
    };
    const p = side();
    if (toks[i++]?.o !== "=") bad();
    const o = side();
    if (i !== toks.length) bad();
    if ((p.q && !flat(o.e)) || (o.q && !flat(p.e))) bad();
    const left = o.q ? scale(o.q, p.e.c) : p.e;
    const right = p.q ? scale(p.q, o.e.c) : o.e;
    const all = plus(left, scale(right, [-1, 1]));
    const mine = all.k[me];
    if (!mine || mine[0] === 0) return { error: "self" };
    const others = Object.keys(all.k).filter((l) => l !== me && all.k[l][0] !== 0);
    if (others.length > 1) return { error: "two" };
    const f = div([-1, 1], mine);
    const lead = others[0] || "";
    // "h = 20" answers nobody: a kite needs a leader's letter.
    if (!lead) return { error: "const" };
    const rule = { a: mul(all.k[lead], f), b: mul(all.c, f) };
    for (const v of [...rule.a, ...rule.b]) if (!Number.isSafeInteger(v) || Math.abs(v) > LIMIT) return { error: "read" };
    return { rule, lead };
  } catch {
    return { error: "read" };
  }
}
