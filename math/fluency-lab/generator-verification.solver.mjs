// Independent answer solver for generator-verification.test.mjs. It reads only the question text (never item.meta,
// item.expr or the app's own math helpers) and works in exact BigInt fractions.

const gcd = (a, b) => {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y) [x, y] = [y, x % y];
  return x || 1n;
};
export function R(n, d = 1n) {
  let [a, b] = [BigInt(n), BigInt(d)];
  if (b === 0n) throw new Error("divide by zero");
  if (b < 0n) [a, b] = [-a, -b];
  const g = gcd(a, b);
  return { n: a / g, d: b / g };
}
const add = (a, b) => R(a.n * b.d + b.n * a.d, a.d * b.d);
const sub = (a, b) => R(a.n * b.d - b.n * a.d, a.d * b.d);
const mul = (a, b) => R(a.n * b.n, a.d * b.d);
const div = (a, b) => R(a.n * b.d, a.d * b.n);
const eq = (a, b) => a.n === b.n && a.d === b.d;
const lt = (a, b) => a.n * b.d < b.n * a.d;
const abs = (a) => R(a.n < 0n ? -a.n : a.n, a.d);
const ZERO = R(0);
export const text = (a) => (a.d === 1n ? `${a.n}` : `${a.n}/${a.d}`);
const sumOf = (list) => list.reduce(add, ZERO);
const isqrt = (n) => {
  if (n < 0n) throw new Error("negative root");
  let x = BigInt(Math.floor(Math.sqrt(Number(n))));
  if (x * x !== n) throw new Error("not a perfect square");
  return x;
};
const root = (a) => R(isqrt(a.n), isqrt(a.d));
const power = (a, e) => {
  if (e.d !== 1n || e.n > 400n || e.n < -400n) throw new Error("exponent");
  let out = R(1);
  for (let i = 0n; i < (e.n < 0n ? -e.n : e.n); i += 1n) out = mul(out, a);
  return e.n < 0n ? div(R(1), out) : out;
};

const SUPER = "⁰¹²³⁴⁵⁶⁷⁸⁹";
export const normalize = (s) =>
  String(s ?? "")
    .replace(/[⁻⁰¹²³⁴-⁹]+/g, (m) => `^(${[...m].map((c) => (c === "⁻" ? "-" : SUPER.indexOf(c))).join("")})`)
    .replaceAll("−", "-")
    .replaceAll("–", "-")
    .replace(/(?<=\d),(?=\d{3}(?!\d))/g, "")
    .replace(/\s+/g, " ")
    .trim();

// "3", "-2.5", "3/4", "-1 1/2" -> exact value, or null.
export function number(s) {
  const t = normalize(s).replace(/^\+/, "");
  let m = /^(-?)(\d+) (\d+)\/(\d+)$/.exec(t);
  if (m && m[4] !== "0") {
    const v = add(R(m[2]), R(m[3], m[4]));
    return m[1] ? sub(ZERO, v) : v;
  }
  m = /^(-?\d+)\/(\d+)$/.exec(t);
  if (m) return m[2] === "0" ? null : R(m[1], m[2]);
  m = /^(-?)(\d*)(?:\.(\d*))?$/.exec(t);
  if (!m || !(m[2] || m[3])) return null;
  const frac = m[3] || "";
  return R(BigInt(`${m[1]}${m[2] || 0}${frac}`), 10n ** BigInt(frac.length));
}

// Linear expressions in one unknown: {c0, c1, v}. Throws on anything it cannot read.
export function linear(source) {
  const s = normalize(source).replace(/___|□|\?/g, "x");
  const tokens = [];
  const re = /\s*(?:(\d+ \d+\/\d+|\d+\/\d+|\d*\.\d+|\d+)|([A-Za-z]+)|([-+*×÷/^()|√=]))/y;
  let at = 0;
  while (at < s.length) {
    re.lastIndex = at;
    const m = re.exec(s);
    if (!m) throw new Error(`cannot read ${s}`);
    at = re.lastIndex;
    if (m[1]) tokens.push({ num: number(m[1]) });
    else if (m[2]) {
      if (m[2].length > 1) throw new Error("word in expression");
      tokens.push({ v: m[2] });
    } else tokens.push({ op: m[3] });
  }
  let i = 0;
  const C = (c0, c1 = ZERO, v = null) => ({ c0, c1, v });
  const flat = (p) => {
    if (p.c1.n !== 0n) throw new Error("not a constant");
    return p.c0;
  };
  const merge = (a, b) => {
    if (a.v && b.v && a.v !== b.v) throw new Error("two unknowns");
    return a.v || b.v;
  };
  const primary = () => {
    const t = tokens[i++];
    if (!t) throw new Error("unexpected end");
    if (t.num) return C(t.num);
    if (t.v) return C(ZERO, R(1), t.v);
    if (t.op === "(" || t.op === "|") {
      const inner = sum();
      if (tokens[i++]?.op !== (t.op === "(" ? ")" : "|")) throw new Error("unbalanced");
      return t.op === "(" ? inner : C(abs(flat(inner)));
    }
    if (t.op === "-") {
      const p = factor();
      return C(sub(ZERO, p.c0), sub(ZERO, p.c1), p.v);
    }
    if (t.op === "√") return C(root(flat(factor())));
    throw new Error(`unexpected ${t.op}`);
  };
  const factor = () => {
    const base = primary();
    if (tokens[i]?.op !== "^") return base;
    i += 1;
    return C(power(flat(base), flat(factor())));
  };
  const times = (a, b) => {
    if (a.c1.n !== 0n && b.c1.n !== 0n) throw new Error("not linear");
    return C(mul(a.c0, b.c0), add(mul(a.c1, b.c0), mul(b.c1, a.c0)), merge(a, b));
  };
  const product = () => {
    let left = factor();
    for (;;) {
      const t = tokens[i];
      if (t?.op === "×" || t?.op === "*") {
        i += 1;
        left = times(left, factor());
      } else if (t?.op === "÷" || t?.op === "/") {
        i += 1;
        const d = flat(factor());
        left = C(div(left.c0, d), div(left.c1, d), left.v);
      } else if (t && (t.v || t.op === "(" )) left = times(left, factor());
      else return left;
    }
  };
  const sum = () => {
    let left = product();
    while (tokens[i]?.op === "+" || tokens[i]?.op === "-") {
      const sign = tokens[i++].op;
      const right = product();
      const f = sign === "+" ? add : sub;
      left = C(f(left.c0, right.c0), f(left.c1, right.c1), merge(left, right));
    }
    return left;
  };
  const out = sum();
  if (i !== tokens.length) throw new Error(`leftover in ${s}`);
  return out;
}
const value = (s) => {
  const p = linear(s);
  if (p.v) throw new Error("has an unknown");
  return p.c0;
};
const solveEquation = (source) => {
  const sides = source.split("=");
  if (sides.length !== 2) throw new Error("not one equation");
  const [l, r] = sides.map(linear);
  return div(sub(r.c0, l.c0), sub(l.c1, r.c1));
};
export const attempt = (f) => {
  try {
    return f();
  } catch {
    return null;
  }
};

// A line of work as a comparable key: an equation's solution, an inequality's solution set, or the expression itself.
export const reduce = (source) => {
  const s = normalize(source).replaceAll("π", "p");
  const m = /^([^<>≤≥=]+)(<=|>=|<|>|≤|≥)([^<>≤≥=]+)$/.exec(s);
  if (m) {
    const [l, r] = [linear(m[1]), linear(m[3])];
    const c = sub(l.c1, r.c1);
    const op = m[2].replace("<=", "≤").replace(">=", "≥");
    const flipped = { "<": ">", ">": "<", "≤": "≥", "≥": "≤" }[op];
    return `x${c.n < 0n ? flipped : op}${text(div(sub(r.c0, l.c0), c))}`;
  }
  if (s.includes("=")) return `x=${text(solveEquation(s))}`;
  const p = linear(s);
  return p.v ? `${text(p.c1)}${p.v}+${text(p.c0)}` : text(p.c0);
};

// ---------- canonical value of an answer or choice string (used for "equal distractor") ----------
export function canon(raw) {
  const t = normalize(raw).replace(/^x ?= ?(?=[-\d])/, "");
  const n = number(t);
  if (n) return `n:${text(n)}`;
  let m = /^\(([^,]+),([^,]+)\)$/.exec(t);
  if (m && number(m[1].trim()) && number(m[2].trim())) return `p:${text(number(m[1].trim()))},${text(number(m[2].trim()))}`;
  m = /^(\d+):(\d+)$/.exec(t);
  if (m) return m[2].length === 2 && m[2].startsWith("0") ? `t:${t}` : `r:${attempt(() => text(R(m[1], m[2])))}`;
  m = /^([a-z]) ?(<=|>=|<|>|≤|≥) ?(.+)$/.exec(t);
  if (m && number(m[3])) return `i:${m[1]}${m[2].replace("<=", "≤").replace(">=", "≥")}${text(number(m[3]))}`;
  if (!t.includes("=")) {
    const p = attempt(() => linear(t));
    if (p) return p.v ? `e:${p.v}:${text(p.c1)}:${text(p.c0)}` : `n:${text(p.c0)}`;
  }
  return `s:${t.toLowerCase()}`;
}

// ---------- expected answers ----------
export const expectation = (show, ok, extra) => ({ show, ok, ...extra });
const V = (v) => expectation(text(v), (a) => canon(a) === `n:${text(v)}`, { value: v });
const W = (word) => expectation(word, (a) => normalize(a).toLowerCase() === String(word).toLowerCase());
const Pt = (x, y) => expectation(`(${text(x)},${text(y)})`, (a) => canon(a) === `p:${text(x)},${text(y)}`);
const yesNo = (flag) => W(flag ? "yes" : "no");
const symbol = (a, b) => W(lt(a, b) ? "<" : eq(a, b) ? "=" : ">");
const clockText = (total) => {
  const m = ((total % 720) + 720) % 720;
  return `${Math.floor(m / 60) || 12}:${String(m % 60).padStart(2, "0")}`;
};
const minutesOf = (h, m) => Number(h) * 60 + Number(m);
const ineq = (v, op, bound) =>
  expectation(`${v} ${op} ${text(bound)}`, (a) => canon(a) === `i:${v}${op}${text(bound)}`);
const poly = (p, extra = () => true) =>
  expectation(`${text(p.c1)}x + ${text(p.c0)}`, (a) => canon(a) === `e:${p.v}:${text(p.c1)}:${text(p.c0)}` && extra(normalize(a)));
const sci = (v) =>
  expectation(
    `${text(v)} in scientific notation`,
    (a) => {
      const m = /^(\d+(?:\.\d+)?) × 10\^\((-?\d+)\)$/.exec(normalize(a));
      if (!m) return false;
      const c = number(m[1]);
      return !lt(c, R(1)) && lt(c, R(10)) && eq(mul(c, power(R(10), R(m[2]))), v);
    },
    { formOnly: true },
  );

// ---------- helpers for the rules ----------
const N = "-?\\d+(?:\\.\\d+)?";
const F = `(?:-?\\d+ \\d+/\\d+|-?\\d+/\\d+|${N})`;
const PT = `\\((-?\\d+), (-?\\d+)\\)`;
const re = (s, flags) => new RegExp(s.replaceAll("{N}", N).replaceAll("{F}", F).replaceAll("{P}", PT), flags);
const n = (s) => number(s);
const list = (s) => s.match(re("{F}", "g")).map(n);
const sorted = (l) => [...l].sort((a, b) => (lt(a, b) ? -1 : eq(a, b) ? 0 : 1));
const mean = (l) => div(sumOf(l), R(l.length));
const median = (l) => {
  const s = sorted(l);
  const h = s.length >> 1;
  return s.length % 2 ? s[h] : div(add(s[h - 1], s[h]), R(2));
};
const iqr = (l) => {
  const s = sorted(l);
  const h = s.length >> 1;
  return sub(median(s.slice(-h)), median(s.slice(0, h)));
};
const mad = (l) => mean(l.map((x) => abs(sub(x, mean(l)))));
const PI = R(314, 100);
const slope = (x1, y1, x2, y2) => div(sub(n(y2), n(y1)), sub(n(x2), n(x1)));
const hyp = (a, b) => root(add(mul(n(a), n(a)), mul(n(b), n(b))));
const cramer = (a, b, c, d, e, f) => div(sub(mul(c, e), mul(b, f)), sub(mul(a, e), mul(b, d)));
const factorsOf = (k) => Array.from({ length: k }, (_, i) => i + 1).filter((f) => k % f === 0);
const lcmN = (a, b) => (a / Number(gcd(BigInt(a), BigInt(b)))) * b;
const placePower = { ones: 0, tens: 1, hundreds: 2, thousands: 3, "ten-thousands": 4, "hundred-thousands": 5, tenths: -1, hundredths: -2, thousandths: -3 };
const digitAt = (numberText, place) => {
  const [whole, frac = ""] = numberText.split(".");
  const p = placePower[place];
  if (p === undefined) return null;
  const d = p >= 0 ? whole[whole.length - 1 - p] || "0" : frac[-p - 1] || "0";
  return R(d);
};
const roundTo = (x, place) => {
  const step = 10n ** BigInt({ ten: 1, hundred: 2, thousand: 3, "ten-thousand": 4 }[place.replace(/s$/, "")]);
  return R(((x.n + step / 2n) / step) * step);
};
const UNIT = { "ft>in": 12, "yd>ft": 3, "h>min": 60, "m>cm": 100, "lb>oz": 16, "gal>qt": 4, "cm>mm": 10, "foot>inch": 12, "yard>foot": 3, "hour>minute": 60, "kilogram>gram": 1000, "meter>centimeter": 100, "liter>milliliter": 1000 };
const singular = (u) => ({ feet: "foot", inches: "inch" })[u] || u.replace(/s$/, "");
const convert = (amount, from, to) => {
  const factor = UNIT[`${singular(from)}>${singular(to)}`];
  return factor ? V(mul(n(amount), R(factor))) : null;
};
const SHAPES = { triangle: 3, square: 4, rectangle: 4, trapezoid: 4, pentagon: 5, hexagon: 6, octagon: 8 };
const BOX = { corners: 8, edges: 12, "flat faces": 6 };
const reflect = (x, y, over) => {
  const neg = (s) => sub(ZERO, n(s));
  if (over === "x-axis") return Pt(n(x), neg(y));
  if (over === "y-axis") return Pt(neg(x), n(y));
  if (over === "origin") return Pt(neg(x), neg(y));
  if (over === "line y = x") return Pt(n(y), n(x));
  return Pt(neg(y), neg(x));
};
const association = (xs, ys) => {
  const [mx, my] = [mean(xs), mean(ys)];
  const cov = sumOf(xs.map((x, i) => mul(sub(x, mx), sub(ys[i], my))));
  const vx = sumOf(xs.map((x) => mul(sub(x, mx), sub(x, mx))));
  const vy = sumOf(ys.map((y) => mul(sub(y, my), sub(y, my))));
  if (vy.n === 0n) return W("none");
  const r2 = Number(div(mul(cov, cov), mul(vx, vy)).n) / Number(div(mul(cov, cov), mul(vx, vy)).d);
  if (r2 >= 0.64) return W(cov.n > 0n ? "positive" : "negative");
  return r2 <= 0.09 ? W("none") : null;
};

const RULES = [];
const rule = (pattern, build) => RULES.push([re(pattern), build]);

// sequences, patterns, comparisons
rule("^([●■▲ ]+) ___$", (m) => {
  const s = m[1].split(" ");
  const p = s.findIndex((_, i) => s.every((x, j) => x === s[j % (i + 1)])) + 1;
  return W({ "●": "circle", "■": "square", "▲": "triangle" }[s[s.length % p]]);
});
rule("^(?:What number comes next: )?((?:{N},? )+{N}),? ___\\??$", (m) => {
  const l = list(m[1]);
  const d = sub(l[1], l[0]);
  return l.every((x, i) => !i || eq(sub(x, l[i - 1]), d)) ? V(add(l.at(-1), d)) : null;
});
rule("^({F}) ___ ({F})$", (m) => symbol(n(m[1]), n(m[2])));
rule("(?:Compare the fractions:|Compare|number line to compare|A number line shows|One group has) ({F})(?: \\w+)?(?: ___| and|; another has) ({F})(?: \\w+)?\\.", (m) => symbol(n(m[1]), n(m[2])));

// missing numbers and equations
rule("^(.*=.*)\\. What belongs in the box\\?$", (m) => V(solveEquation(m[1])));
rule("^(.*=.*)\\. What number is missing\\?$", (m) => V(solveEquation(m[1])));
rule("^({N}) \\+ \\? = ({N})$", (m) => V(sub(n(m[2]), n(m[1]))));
rule("^(?:Find the missing number: |Solve the proportion: )(.*)\\.$", (m) => {
  const p = /^(\d+)\/(\d+) = (\d+)\/x$/.exec(m[1]);
  return p ? V(div(mul(n(p[3]), n(p[2])), n(p[1]))) : V(solveEquation(m[1]));
});
rule("(\\d+)/(\\d+) = (□|x|\\d+)/(□|x|\\d+?)(?:\\. Find x\\.|\\.|$)", (m) => {
  const [a, b] = [n(m[1]), n(m[2])];
  return /\d/.test(m[3]) ? V(div(mul(n(m[3]), b), a)) : V(div(mul(a, n(m[4])), b));
});
rule("^({N}):({N}) = (□|{N}):(□|{N})$", (m) => {
  const [a, b] = [n(m[1]), n(m[2])];
  return m[3] === "□" ? V(div(mul(a, n(m[4])), b)) : V(div(mul(b, n(m[3])), a));
});
rule("^(?:Solve )?(.*x.*=.*?)(?:\\. Find x)?\\.$", (m) => V(solveEquation(m[1])));
rule("Complete the expanded form: (.*)\\.$", (m) => V(solveEquation(m[1])));
rule("Write ({N}) as ({N}) × ___ \\+ ({N})\\.", (m) => V(div(sub(n(m[1]), n(m[3])), n(m[2]))));
rule("least whole number greater than ({N})\\?", (m) => V(add(n(m[1]), R(1))));
rule("Which number makes (.*) true\\?$", (m) => V(value(m[1])));
rule("Which value completes (?:the greatest common factor of) ({N}) and ({N})\\?", (m) => V(R(gcd(n(m[1]).n, n(m[2]).n))));
rule("Which value completes the least common multiple of ({N}) and ({N})\\?", (m) => V(R(lcmN(+m[1], +m[2]))));
rule("Which value completes (.*)\\?$", (m) => V(value(m[1])));
rule("Which value is the absolute value of \\|({N})\\|\\?", (m) => V(abs(n(m[1]))));
rule("Which value is the (?:product|sum) of (.*)\\?$", (m) => V(value(m[1])));
rule("Which value matches (√{N}|{N}\\^\\(?{N}\\)?)\\?$", (m) => V(value(m[1])));
rule("Which value solves this problem\\? (.*)$", (m) => solve(m[1]));
rule("Which image point is correct\\?$", (_, q) => {
  const m = /Reflect \((-?\d+), (-?\d+)\) across the (x-axis|y-axis|origin|line y = x|line y = -x)\./.exec(q);
  return m && reflect(m[1], m[2], m[3]);
});

// place value and rounding
rule("value of the digit in the (\\S+) place of ({N})\\?", (m) => V(mul(digitAt(m[2], m[1]), power(R(10), R(placePower[m[1]])))));
rule("What digit is in the (\\S+) place (?:of|in) ({N})\\?", (m) => V(digitAt(m[2], m[1])));
rule("({N})\\D*?[Ww]hat digit is in the (\\S+) place(?: in ({N}))?\\?", (m) => V(digitAt(m[3] || m[1], m[2])));
rule("after ({N}) is rounded|After ({N}) is rounded to the nearest (\\S+?), how far", (m) => m[2] && V(abs(sub(roundTo(n(m[2]), m[3]), n(m[2])))));
rule("[Rr]ound ({N}) to the nearest (\\S+?)\\.", (m) => V(roundTo(n(m[1]), m[2])));
rule("A trail is ({N}) meters long\\. Estimate its length to the nearest (\\S+?)\\.", (m) => V(roundTo(n(m[1]), m[2])));

// parity, factors, multiples
rule("^Is ({N}) even or odd\\?", (m) => W(Number(m[1]) % 2 ? "odd" : "even"));
rule("({N})\\D*Can every \\w+ be matched into a pair\\?", (m) => yesNo(Number(m[1]) % 2 === 0));
rule("Can the ({N}) dots be paired", (m) => yesNo(Number(m[1]) % 2 === 0));
rule("^Is ({N}) a factor of ({N})\\?", (m) => yesNo(+m[2] % +m[1] === 0));
rule("^Is ({N}) a multiple of ({N})\\?", (m) => yesNo(+m[1] % +m[2] === 0));
rule("What is the (\\d+)(?:st|nd|rd|th) multiple of ({N})\\?", (m) => V(mul(n(m[1]), n(m[2]))));
rule("How many factors does ({N}) have\\?", (m) => V(R(factorsOf(+m[1]).length)));
rule("^Is ({N}) prime or composite\\?", (m) => W(factorsOf(+m[1]).length === 2 ? "prime" : "composite"));
rule("(?:GCF|greatest common factor) of ({N}) and ({N})", (m) => V(R(gcd(n(m[1]).n, n(m[2]).n))));
rule("(?:LCM|least common multiple) of ({N}) and ({N})", (m) => V(R(lcmN(+m[1], +m[2]))));
rule("repeats every ({N}) minutes and another every ({N}) minutes", (m) => V(R(lcmN(+m[1], +m[2]))));
rule("greatest number of identical sets", (_, q) => {
  const l = list(q);
  return l.length === 2 ? V(R(gcd(l[0].n, l[1].n))) : null;
});

// time, measurement, money, data
rule("What time is (\\d+) minutes after (\\d+):(\\d+)\\?", (m) => W(clockText(minutesOf(m[2], m[3]) + +m[1])));
rule("The time is (\\d+):(\\d+)\\. What time is (\\d+) minutes later\\?", (m) => W(clockText(minutesOf(m[1], m[2]) + +m[3])));
rule("(?:begins at|pass from) (\\d+):(\\d+) (?:and ends at|to) (\\d+):(\\d+)", (m) => V(R((minutesOf(m[3], m[4]) - minutesOf(m[1], m[2]) + 720) % 720)));
rule("minute hand points to the (\\d+)\\.", (m) => V(R((+m[1] * 5) % 60)));
rule("^({N}) (\\w+) = how many (\\w+)\\?", (m) => convert(m[1], m[2], m[3]));
rule("Convert ({N}) (\\w+) to (\\w+)\\.", (m) => convert(m[1], m[2], m[3]));
rule("starts at ({N}) cm and ends at ({N}) cm", (m) => V(sub(n(m[2]), n(m[1]))));
rule("A ({N}) cm strip is measured with equal units that are ({N}) cm long", (m) => V(div(n(m[1]), n(m[2]))));
rule("vote shows (.*)\\. Which fruit got the most votes\\?", (m) => {
  const pairs = [...m[1].matchAll(/(\w+): (\d+)/g)].sort((a, b) => b[2] - a[2]);
  return pairs[0][2] === pairs[1][2] ? expectation("a unique winner", () => false) : W(pairs[0][1]);
});
rule("display shows (Group .*)\\. Which group has the greatest value\\?", (m) => {
  const pairs = [...m[1].matchAll(/Group (\w+): (\d+)/g)].sort((a, b) => b[2] - a[2]);
  if (pairs[0][2] === pairs[1][2]) return expectation("a unique winner", () => false);
  return expectation(`Group ${pairs[0][1]}`, (a) => a.replace("Group ", "") === pairs[0][1]);
});
rule("({N}) cm to represent ({N}) m\\. A wall is ({N}) cm long", (m) => V(div(mul(n(m[3]), n(m[2])), n(m[1]))));
rule("scale of ({N}) cm to ({N}) m\\. A trail is ({N}) cm long", (m) => V(div(mul(n(m[3]), n(m[2])), n(m[1]))));
rule("trail is ({N}) cm on a map\\. The scale is ({N}) cm to ({N}) m", (m) => V(div(mul(n(m[1]), n(m[3])), n(m[2]))));
rule("wall is ({N}) m long\\. On a plan with a scale of ({N}) cm to ({N}) m", (m) => V(div(mul(n(m[1]), n(m[2])), n(m[3]))));
rule("({N}) cm to represent ({N}) m\\. A wall is ({N}) m long", (m) => V(div(mul(n(m[3]), n(m[1])), n(m[2]))));
rule("scale factor of ({N}) to the power of ({N})\\.", (m) => V(power(n(m[1]), n(m[2]))));
rule("^({N}) quarters \\+ ({N}) dimes \\+ ({N}) nickels \\+ ({N}) pennies", (m) => V(R(25 * +m[1] + 10 * +m[2] + 5 * +m[3] + +m[4])));
rule("(?:value in cents\\?|in cents\\?)$", (_, q) => {
  const coins = [...q.matchAll(/(\d+) (\d+)-cent coins/g)];
  return coins.length && !q.startsWith("Which method") ? V(R(coins.reduce((s, c) => s + c[1] * c[2], 0))) : null;
});

// fractions, ratios, rates, percents
rule("^What is (\\d+/\\d+) of ({N})\\?", (m) => V(mul(n(m[1]), n(m[2]))));
rule("ribbon that is (1/\\d+) meter long is shared equally by ({N}) students", (m) => V(div(n(m[1]), n(m[2]))));
rule("jug holds ({N}) liters\\. How many (1/\\d+)-liter servings", (m) => V(div(n(m[1]), n(m[2]))));
rule("Write ({N}):({N}) as a ratio in simplest form\\.", (m) => {
  const r = R(m[1], m[2]);
  return W(`${r.n}:${r.d}`);
});
rule("^({N}) for ({N}) items\\. How much for 1 item\\?", (m) => V(div(n(m[1]), n(m[2]))));
rule("({N}) dollars for ({N}) items: what is the unit rate\\?", (m) => V(div(n(m[1]), n(m[2]))));
rule("(?:What is|Find) ({N})% of ({N})[?.]$", (m) => V(div(mul(n(m[1]), n(m[2])), R(100))));
rule("({N})% of ({N}) is x\\. Find x\\.", (m) => V(div(mul(n(m[1]), n(m[2])), R(100))));
rule("({N}) is ({N})% of what number\\?", (m) => V(div(mul(n(m[1]), R(100)), n(m[2]))));
rule("^({N}) with a ({N})% (increase|decrease) equals what\\?", (m) =>
  V(mul(n(m[1]), div((m[3] === "increase" ? add : sub)(R(100), n(m[2])), R(100)))));
rule("changes from ({N}) to ({N})\\. What is the percent (?:increase|decrease)\\?", (m) =>
  V(mul(div(abs(sub(n(m[2]), n(m[1]))), n(m[1])), R(100))));
rule("sample of ({N}) \\w+ found that ({N}) .* About how many of ({N}) ", (m) => V(div(mul(n(m[2]), n(m[3])), n(m[1]))));
rule("({N}) of ({N}) equal sections are winning", (m) => V(div(n(m[1]), n(m[2]))));
rule("^A bag has ({N}) red tiles out of ({N}) tiles", (m) => V(div(n(m[1]), n(m[2]))));
rule("Write (-?\\d+)/(\\d+) as a mixed number\\.", (m) => {
  const v = R(m[1], m[2]);
  return expectation(`mixed number for ${text(v)}`, (a) => /^\d+ \d+\/\d+$/.test(a) && canon(a) === `n:${text(v)}`);
});
rule("Write (\\d+ \\d+/\\d+) as an improper fraction\\.", (m) =>
  expectation(`improper fraction for ${text(n(m[1]))}`, (a) => /^\d+\/\d+$/.test(a) && canon(a) === `n:${text(n(m[1]))}`));

// algebra
rule("^Evaluate (.*x.*) when x = ({N})\\.", (m) => {
  const p = linear(m[1]);
  return V(add(mul(p.c1, n(m[2])), p.c0));
});
rule("(?:For f\\(x\\) =|If y =) (.*?)(?: find f\\(|, find y when x = |,? find f\\()({N})\\)?\\.", (m) => {
  const p = linear(m[1].replace(/,$/, ""));
  return V(add(mul(p.c1, n(m[2])), p.c0));
});
rule("Evaluate ({N}) to the power of ({N})\\.", (m) => V(power(n(m[1]), n(m[2]))));
rule("^Is ({N}) a solution to x (>|<|≥|≤) ({N})\\?", (m) => {
  const [t, b] = [n(m[1]), n(m[3])];
  return yesNo({ ">": lt(b, t), "<": lt(t, b), "≥": !lt(t, b), "≤": !lt(b, t) }[m[2]]);
});
rule("Evaluate: (.*)\\.$", (m) => V(value(m[1])));
rule("(?:square root of|area of) ({N})(?: square units\\. What is its side length\\?|\\.$)", (m) => V(root(n(m[1]))));
rule("slope (?:through|between) (?:the points )?{P} and {P}", (m) => V(slope(m[1], m[2], m[3], m[4])));
rule("passes through {P} and {P}, where x is horizontal", (m) => V(slope(m[1], m[2], m[3], m[4])));
rule("^x \\+ y = ({N}) and x - y = ({N})\\. Find x\\.", (m) => V(div(add(n(m[1]), n(m[2])), R(2))));
rule("Solve the system: (\\d*)x \\+ (\\d*)y = ({N}) and (\\d*)x \\+ (\\d*)y = ({N})\\. What is x\\?", (m) => {
  const [a, b, c, d, e, f] = m.slice(1).map((s) => n(s || "1"));
  return V(cramer(a, b, c, d, e, f));
});
rule("family buys ({N}) adult and ({N}) child tickets for ({N}) dollars\\. Another buys ({N}) adult and ({N}) child tickets for ({N}) dollars\\. What is the adult", (m) => V(cramer(...m.slice(1).map(n))));
rule("x-values (?:are )?([\\d ,-]+?),? and (?:the matching )?y-values (?:are )?([\\d ,-]+?)\\. (?:Which association|What association)", (m) =>
  association(list(m[1]), list(m[2])));
rule("As x increases from (.+?),? y has values (.+?)\\. What does the pattern show\\?", () => null);

// coordinates
rule("How far is {P} from the ([xy])-axis\\?", (m) => V(abs(n(m[3] === "x" ? m[2] : m[1]))));
rule("distance between {P} and {P}", (m) => V(hyp(text(sub(n(m[3]), n(m[1]))), text(sub(n(m[4]), n(m[2]))))));
rule("^(?:.*\\. )?Reflect (?:the point )?{P} across the (x-axis|y-axis|origin|line y = x|line y = -x)\\.(?: What are the image coordinates\\?)?$", (m) => reflect(m[1], m[2], m[3]));
rule("Which quadrant contains {P}\\?", (m) => W(+m[1] > 0 ? (+m[2] > 0 ? "I" : "IV") : +m[2] > 0 ? "II" : "III"));
rule("Translate {P} (\\d+) (right|left) and (\\d+) (up|down)\\.", (m) =>
  Pt((m[4] === "right" ? add : sub)(n(m[1]), n(m[3])), (m[6] === "up" ? add : sub)(n(m[2]), n(m[5]))));
rule("Rotate {P} 90° counterclockwise about the origin", (m) => Pt(sub(ZERO, n(m[2])), n(m[1])));
rule("Rotate {P} 180° about the origin", (m) => Pt(sub(ZERO, n(m[1])), sub(ZERO, n(m[2]))));
rule("Dilate {P} by a scale factor of ({N}) from the origin", (m) => Pt(mul(n(m[1]), n(m[3])), mul(n(m[2]), n(m[3]))));
rule("Move (\\d+) units? right and (\\d+) units? up\\. What ordered pair", (m) => Pt(n(m[1]), n(m[2])));
rule("A point is at {P}\\. It moves (\\d+) units? right and (\\d+) units? up", (m) => Pt(add(n(m[1]), n(m[3])), add(n(m[2]), n(m[4]))));
rule("same horizontal line: {P} and {P}\\. How many units apart", (m) => V(abs(sub(n(m[3]), n(m[1])))));

// geometry
rule("(?:Area of a rectangle with length|^A rectangle is) ({N})(?: units long)? and (?:width )?({N})(?: units wide\\. What is its area in square units\\?|\\?)", (m) => V(mul(n(m[1]), n(m[2]))));
rule("Perimeter of a rectangle with length ({N}) and width ({N})\\?", (m) => V(mul(R(2), add(n(m[1]), n(m[2])))));
rule("^A rectangle is ({N}) units long and ({N}) units wide\\. What is its perimeter", (m) => V(mul(R(2), add(n(m[1]), n(m[2])))));
rule("garden is ({N}) units long and ({N}) units wide\\. How many square units", (m) => V(mul(n(m[1]), n(m[2]))));
rule("garden ({N}) units long and ({N}) units wide\\. How many units of fence", (m) => V(mul(R(2), add(n(m[1]), n(m[2])))));
rule("rectangle that is ({N}) long and ({N}) wide\\.?$", (m) => V(mul(R(2), add(n(m[1]), n(m[2])))));
rule("box that is ({N}) long, ({N}) wide and ({N}) tall\\.?$", (m) => V(mul(mul(n(m[1]), n(m[2])), n(m[3]))));
rule("(?:triangle with base|triangle has a base of|has a) ({N})(?: and height|(?: units)? and a height of|-unit base and) ({N})", (m) => V(div(mul(n(m[1]), n(m[2])), R(2))));
rule("(?:vertical angles measures|One is|angle that measures|angle measures) ({N})°\\.? .*(?:opposite angle|vertical|directly across)|vertical angles measures ({N})°", (m) => V(n(m[1] || m[2])));
rule("(?:complementary angles include one angle that measures|form a right angle\\. One angle is) ({N})°", (m) => V(sub(R(90), n(m[1]))));
rule("(?:supplementary angles include one angle that measures|form a straight line\\. One angle is|on a straight line\\. One measures) ({N})°", (m) => V(sub(R(180), n(m[1]))));
rule("angle next to it", (_, q) => V(sub(R(180), n(/One angle measures (\d+)°/.exec(q)[1]))));
rule("Two equal angles and a ({N})° angle lie on a straight line", (m) => V(div(sub(R(180), n(m[1])), R(2))));
rule("right angle \\(90°\\) is split .* One angle measures ({N})°", (m) => V(sub(R(90), n(m[1]))));
rule("straight angle \\(180°\\) is split .* One angle measures ({N})°", (m) => V(sub(R(180), n(m[1]))));
rule("Two angles total ({N})°\\. One angle is ({N})°", (m) => V(sub(n(m[1]), n(m[2]))));
rule("Two angles of a triangle measure ({N})° and ({N})°", (m) => V(sub(sub(R(180), n(m[1])), n(m[2]))));
rule("angles of a triangle measure x°, (\\d*)x° and (\\d*)x°", (m) => V(div(R(180), add(R(1), add(n(m[1] || "1"), n(m[2] || "1"))))));
rule("turns through (\\d+/\\d+) of a full circle", (m) => V(mul(n(m[1]), R(360))));
rule("side by side with no gap\\. They measure ({N})° and ({N})°", (m) => V(add(n(m[1]), n(m[2]))));
rule("(?:Volume of a rectangular prism:) ({N}) × ({N}) × ({N})\\?", (m) => V(mul(mul(n(m[1]), n(m[2])), n(m[3]))));
rule("rectangular prism is ({F}) (?:units|ft) long, ({F}) (?:units |ft )?wide,? (?:and )?({F}) (?:units high|ft tall)", (m) => V(mul(mul(n(m[1]), n(m[2])), n(m[3]))));
rule("storage box is ({N}) units (?:by|long,) ({N}) (?:units by|units wide, and) ({N}) units", (m) => V(mul(mul(n(m[1]), n(m[2])), n(m[3]))));
rule("(?:circle has (?:a )?radius|garden has a radius of) ({N})(?: units)?\\. (?:What number multiplies|What is the coefficient)", (m) => V(mul(n(m[1]), n(m[1]))));
rule("circle has a (radius|diameter) of ({N}) cm\\. Use 3\\.14 for π\\. What is its circumference", (m) => V(mul(mul(PI, n(m[2])), R(m[1] === "radius" ? 2 : 1))));
rule("circumference of a circle is ({N}) cm\\. Use 3\\.14 for π\\. What is its (radius|diameter)", (m) => V(div(n(m[1]), mul(PI, R(m[2] === "radius" ? 2 : 1)))));
rule("(cylinder|cone) has a radius of ({N}) cm and a height of ({N}) cm\\. Use 3\\.14", (m) => V(div(mul(mul(PI, mul(n(m[2]), n(m[2]))), n(m[3])), R(m[1] === "cone" ? 3 : 1))));
rule("sphere has a radius of ({N}) cm\\. Use 3\\.14", (m) => V(div(mul(mul(R(4), PI), power(n(m[1]), R(3))), R(3))));
rule("square pyramid has a square base with side ({N}) cm and four triangles, each with base ({N}) cm and height ({N}) cm", (m) =>
  V(add(mul(n(m[1]), n(m[1])), mul(mul(R(2), n(m[2])), n(m[3])))));
rule("net of a rectangular prism that is ({N}) in long, ({N}) in wide and ({N}) in tall", (m) => {
  const [l, w, h] = m.slice(1).map(n);
  return V(mul(R(2), sumOf([mul(l, w), mul(l, h), mul(w, h)])));
});
rule("legs (?:of )?({N})(?: units)? and ({N})(?: units)?\\. (?:Find the hypotenuse|How long is the)", (m) => V(hyp(m[1], m[2])));
rule("park is ({N}) meters wide and ({N}) meters long\\. A straight path", (m) => V(hyp(m[1], m[2])));
rule("(?:hypotenuse of ({N}) units and one leg of ({N}) units|({N})-unit hypotenuse and a ({N})-unit leg)", (m) => {
  const [c, a] = [n(m[1] || m[3]), n(m[2] || m[4])];
  return V(root(sub(mul(c, c), mul(a, a))));
});

// statistics
rule("Find the mean(?: of the data:| of|:) (.*)\\.$", (m) => V(mean(list(m[1]))));
rule("Find the median(?: of the data)?: (.*)\\.$", (m) => V(median(list(m[1]))));
rule("Find the range(?: of the data)?: (.*)\\.$", (m) => V(sub(sorted(list(m[1])).at(-1), sorted(list(m[1]))[0])));
rule("mean absolute deviation \\(MAD\\) of the data: (.*)\\.$", (m) => V(mad(list(m[1]))));
rule("interquartile range \\(IQR\\) of the data: (.*)\\.$", (m) => V(iqr(list(m[1]))));
rule("histogram groups the data (.*) in intervals of \\d+\\. How many values are in the interval (\\d+)-(\\d+)\\?", (m) =>
  V(R(m[1].split(", ").map(Number).filter((x) => x >= +m[2] && x <= +m[3]).length)));
rule("frequency table shows how many \\w+ students have\\. (.*)\\. How many students were asked\\?", (m) =>
  V(R([...m[1].matchAll(/: (\d+)/g)].reduce((s, x) => s + +x[1], 0))));
rule("line plot shows the lengths of leaves\\. (.*)\\. How (many leaves were measured|many leaves are longer than 1/4 inch|many inches longer)", (m) => {
  const rows = [...m[1].matchAll(/(\d+\/\d+) inch: (\d+)/g)].map((x) => [n(x[1]), Number(x[2])]);
  const total = (keep) => V(R(rows.filter(keep).reduce((s, x) => s + x[1], 0)));
  if (m[2].endsWith("measured")) return total(() => true);
  if (m[2].includes("longer than 1/4")) return total((x) => lt(R(1, 4), x[0]));
  const used = sorted(rows.filter((x) => x[1]).map((x) => x[0]));
  return V(sub(used.at(-1), used[0]));
});
rule("each square stands for (\\d+) \\w+\\. Class A's bar has (\\d+) squares and Class B's bar has (\\d+) squares", (m) => V(R(+m[1] * (+m[2] - +m[3]))));
rule("each square stands for (\\d+) \\w+\\. The bar for Class A has (\\d+) squares", (m) => V(R(+m[1] * +m[2])));
rule("cut into (\\d+) equal parts\\. At which mark is the point (\\d+/\\d+)\\?", (m) => V(mul(n(m[2]), n(m[1]))));
rule("cut into (\\d+) equal parts\\. Point P is at mark (\\d+)", (m) => V(R(m[2], m[1])));

// shapes, shares, groups, stories
rule("How many (?:corners|sides) does an? (triangle|square|rectangle|trapezoid|pentagon|hexagon|octagon) have\\?", (m) => V(R(SHAPES[m[1]])));
rule("How many (corners|edges|flat faces) does an? (?:cube|rectangular prism) have\\?", (m) => V(R(BOX[m[1]])));
rule("cut into (\\d+) equal shares\\. (\\d+) shares? (?:is|are) eaten", (m) => V(R(+m[1] - +m[2])));
rule("rope is cut into (\\d+) equal pieces\\. Each piece is (\\d+) inches", (m) => V(R(+m[1] * +m[2])));
rule("There are (\\d+) \\w+ in all\\. (\\d+) are (?:showing|easy to see)", (m) => V(R(+m[1] - +m[2])));
rule("How many more counters make (\\d+)\\? Start with (\\d+)\\.", (m) => V(R(+m[1] - +m[2])));
rule("ten-frame has (\\d+) filled spaces\\. How many spaces are empty", (m) => V(R(10 - +m[1])));
rule("puts (\\d+) \\w+ on a table\\. How many are ready\\?", (m) => V(R(+m[1])));
rule("How many equal groups of (\\d+) can be made from (\\d+)\\?", (m) => V(R(m[2], m[1])));
rule("^({N}) dots are in ({N}) equal rows", (m) => V(div(n(m[1]), n(m[2]))));
rule("({N}) \\w+ are in ({N}) equal rows\\. How many \\w+ are in each row", (m) => V(div(n(m[1]), n(m[2]))));
rule("(?:array|The array) has ({N}) rows with ({N}) \\w+ in each row", (m) => V(mul(n(m[1]), n(m[2]))));
rule("There are ({N}) boxes with ({N}) tiles in each box", (m) => V(mul(n(m[1]), n(m[2]))));
rule("({N}) tiles are arranged in rows of ({N})\\. How many rows", (m) => V(div(n(m[1]), n(m[2]))));
rule("array shows ({N}) tiles in rows of ({N})\\. How many rows", (m) => V(div(n(m[1]), n(m[2]))));
rule("({N}) tiles are shared equally among ({N}) boxes", (m) => V(div(n(m[1]), n(m[2]))));
rule("square game board has ({N}) rows and columns, and each row is copied ({N}) times", (m) => V(power(n(m[1]), n(m[2]))));
rule("frog jumped (\\d+) to the (left|right) and landed on (-?\\d+)", (m) => V((m[2] === "left" ? add : sub)(n(m[3]), n(m[1]))));
rule("(?:starts at|Start at) (-?\\d+)(?: on the number line\\.(?: It)?)? ?(?:and )?[Jj]umps? (\\d+) to the right, then (\\d+) to the left", (m) => V(sub(add(n(m[1]), n(m[2])), n(m[3]))));
rule("(?:starts at|Start at) (-?\\d+)(?: on the number line\\.)? (?:and )?[Jj]umps? (\\d+) to the (left|right)", (m) => V((m[3] === "left" ? sub : add)(n(m[1]), n(m[2]))));
rule("blocks show (\\d+)\\. Take away (\\d+)", (m) => V(sub(n(m[1]), n(m[2]))));
rule("picture shows (\\d+) blocks and (\\d+) more blocks", (m) => V(add(n(m[1]), n(m[2]))));
rule("What is (\\d+) (more|less) than (-?\\d+)\\?", (m) => V((m[2] === "more" ? add : sub)(n(m[3]), n(m[1]))));
rule("thermometer reads (-?\\d+) degrees\\. The temperature changes by (-?\\d+)", (m) => V(add(n(m[1]), n(m[2]))));
rule("score by (-?\\d+) points in each round\\. After (\\d+) rounds", (m) => V(mul(n(m[1]), n(m[2]))));
rule("gives (\\d+) points for each of (\\d+) rounds, then adds (\\d+) bonus", (m) => V(add(mul(n(m[1]), n(m[2])), n(m[3]))));
rule("uses ({F}) cup of flour for each batch\\. How much flour is needed for ({F}) batches", (m) => V(mul(n(m[1]), n(m[2]))));
rule("uses ({F}) cup of flour, then ({F}) more cup", (m) => V(add(n(m[1]), n(m[2]))));
rule("ribbon is ({F}) meter long and another is ({F}) meter long", (m) => V(add(n(m[1]), n(m[2]))));
rule("length of ({F}) meter is cut into pieces that are each ({F}) meter long", (m) => V(div(n(m[1]), n(m[2]))));
rule("uses ({F}) cup of one ingredient and ({F}) cup of another, then ({F}) cup is used", (m) => V(sub(add(n(m[1]), n(m[2])), n(m[3]))));
rule("notebook costs \\$({N})\\. What is the cost of ({N}) notebooks", (m) => V(mul(n(m[1]), n(m[2]))));
rule("tank contains ({N}) liters\\. ({N}) liters are added", (m) => V(add(n(m[1]), n(m[2]))));
rule("(?:ribbon|rope) is ({N}) c?m long\\. ({N}) c?m are cut off", (m) => V(sub(n(m[1]), n(m[2]))));
rule("tracker shows (\\d+) pages, then (\\d+) more pages", (m) => V(add(n(m[1]), n(m[2]))));
rule("packet has (\\d+) \\w+\\. A gardener plants (\\d+)", (m) => V(sub(n(m[1]), n(m[2]))));
rule("shelf holds (\\d+) \\w+\\. (\\d+) are taken off", (m) => V(sub(n(m[1]), n(m[2]))));
rule("toy costs (\\d+) cents\\. \\S+ has (\\d+) cents\\. .* gives \\S+ (\\d+) more cents", (m) => V(sub(sub(n(m[1]), n(m[2])), n(m[3]))));
rule("^A jar holds (.*) How many beads are left", (m) => {
  const [first, ...rest] = list(m[1]);
  return V(sub(first, sumOf(rest)));
});
rule("has (\\d+) marbles and wins (\\d+)\\. \\S+ loses (\\d+),? then (loses|wins) (\\d+) more", (m) =>
  V((m[4] === "wins" ? add : sub)(sub(add(n(m[1]), n(m[2])), n(m[3])), n(m[5]))));
rule("has (\\d+) stickers and gets (\\d+) more\\. Then \\S+ gives (\\d+) stickers", (m) => V(sub(add(n(m[1]), n(m[2])), n(m[3]))));
rule("had (\\d+) \\w+ and gave away (\\d+)\\.", (m) => V(sub(n(m[1]), n(m[2]))));
rule("had some \\w+, gave away (\\d+),? and has (\\d+) left", (m) => V(add(n(m[1]), n(m[2]))));
rule("had some \\w+\\. Then \\S+ got (\\d+) more and now has (\\d+)", (m) => V(sub(n(m[2]), n(m[1]))));
rule("has (\\d+) \\w+ and (?:gets|receives) (\\d+) more\\. How many", (m) => V(add(n(m[1]), n(m[2]))));
rule("has (\\d+) \\w+, then gets (\\d+) more, then gets (\\d+) more", (m) => V(sumOf([n(m[1]), n(m[2]), n(m[3])])));
rule("has (\\d+) \\w+\\. \\S+ gets some more and now has (\\d+)", (m) => V(sub(n(m[2]), n(m[1]))));
rule("has (\\d+) \\w+\\. \\S+ has (\\d+) more \\w+ than \\S+\\. How many \\w+ do they have in all", (m) => V(add(add(n(m[1]), n(m[1])), n(m[2]))));
rule("has (\\d+) \\w+\\. \\S+ has (\\d+) \\w+\\. How many more", (m) => V(sub(n(m[1]), n(m[2]))));
rule("box holds (\\d+) \\w+ and another box holds (\\d+)", (m) => V(add(n(m[1]), n(m[2]))));
rule("(\\d+) equal bags with x tiles in each\\. A helper (adds|removes) (\\d+) tiles, and there are (\\d+) tiles", (m) =>
  V(div((m[2] === "adds" ? sub : add)(n(m[4]), n(m[3])), n(m[1]))));
rule("amount (increases|is reduced) by (\\d+) and becomes (-?\\d+)", (m) => V((m[1] === "increases" ? sub : add)(n(m[3]), n(m[2]))));
rule("There are (\\d+) bags with (\\d+) \\w+ in each bag", (m) => V(mul(n(m[1]), n(m[2]))));
rule("buys (\\d+) packs of \\w+\\. Each pack has (\\d+)", (m) => V(mul(n(m[1]), n(m[2]))));
rule("^({N}) \\w+ are shared equally among (\\d+) friends", (m) => V(div(n(m[1]), n(m[2]))));
rule("^({N}) \\w+ are packed in groups of (\\d+)", (m) => V(div(n(m[1]), n(m[2]))));
rule("uses ({N}) scoops of powder for every ({N}) cups of water\\. If a batch uses ({N}) (cups of water|scoops of powder)", (m) =>
  V(m[4] === "cups of water" ? div(mul(n(m[3]), n(m[1])), n(m[2])) : div(mul(n(m[3]), n(m[2])), n(m[1]))));
rule("finishes ({N})% of a ({N})-page book", (m) => V(div(mul(n(m[1]), n(m[2])), R(100))));
rule("costs \\$({N})\\. Its price has a ({N})% (increase|discount)", (m) =>
  V(mul(n(m[1]), div((m[3] === "increase" ? add : sub)(R(100), n(m[2])), R(100)))));
rule("mural is (\\d+)/(\\d+) complete\\. .* mural has (\\d+) equal cells", (m) =>
  lt(R(m[2]), R(m[1])) ? expectation("a mural at most 100% complete", () => false) : V(R(BigInt(m[1]) * BigInt(m[3]), m[2])));
rule("mural is (\\d+)/(\\d+) complete\\. .* (\\d+) cells are colored", (m) =>
  lt(R(m[2]), R(m[1])) ? expectation("a mural at most 100% complete", () => false) : V(R(BigInt(m[2]) * BigInt(m[3]), m[1])));
rule("multiplies a player's points per round by (\\d+), then (adds|subtracts) (\\d+) points\\. The final score is (-?\\d+)", (m) =>
  V(div((m[2] === "adds" ? sub : add)(n(m[4]), n(m[3])), n(m[1]))));
rule("readings add to (-?\\d+)°C, and sensor x is (\\d+)°C (warmer|colder)", (m) =>
  V(div((m[3] === "warmer" ? add : sub)(n(m[1]), n(m[2])), R(2))));
rule("at hour (-?\\d+) as (-?\\d+) meters and at hour (-?\\d+) as (-?\\d+) meters", (m) => V(slope(m[1], m[2], m[3], m[4])));

// expressions, inequalities, ordering, scientific notation, functions
rule("Use the distributive property to write (.*) without parentheses\\.", (m) => poly(linear(m[1]), (a) => !a.includes("(")));
rule("(?:Combine like terms: |Simplify the expression: )(.*)\\.$", (m) => poly(linear(m[1]), (a) => !a.includes("(")));
rule("Write (.*) as an equivalent expression with like terms combined\\.", (m) => poly(linear(m[1]), (a) => !a.includes("(")));
rule("Factor (.*) using the greatest common factor\\.", (m) => {
  const p = linear(m[1]);
  const g = gcd(p.c0.n, p.c1.n);
  return poly(p, (a) => new RegExp(`^${g}\\(`).test(a));
});
rule("hold at most ({N}) pounds.* weight w ", (m) => ineq("w", "≤", n(m[1])));
rule("costs no more than ({N}) dollars.* price c", (m) => ineq("c", "≤", n(m[1])));
rule("fewer than ({N}) players.* players p", (m) => ineq("p", "<", n(m[1])));
rule("at least ({N}) inches tall.* height h", (m) => ineq("h", "≥", n(m[1])));
rule("stayed above ({N}) degrees.* temperature t", (m) => ineq("t", ">", n(m[1])));
rule("more than ({N}) points to win.* score s", (m) => ineq("s", ">", n(m[1])));
rule("Order from least to greatest: (.*)\\.$", (m) => {
  const items = m[1].split(", ").map(n);
  const want = sorted(items).map(text).join("|");
  return expectation(want.replaceAll("|", ", "), (a) => a.split(",").map((x) => text(n(x.trim()) || ZERO)).join("|") === want);
});
rule("Write the (product|quotient|sum) in scientific notation: \\((.*?)\\) ([×÷+]) \\((.*?)\\)$", (m) => sci(value(`(${m[2]}) ${m[3]} (${m[4]})`)));
rule("Function A is y = (.*?)\\. Function B (.*)\\. Which function has the greater rate of change\\?", (m) => {
  const a = linear(m[1]).c1;
  const through = /through \((-?\d+), (-?\d+)\) and \((-?\d+), (-?\d+)\)/.exec(m[2]);
  const rate = /rate of change of (-?\d+)/.exec(m[2]);
  const b = through ? slope(...through.slice(1)) : rate ? n(rate[1]) : linear(m[2].replace(/^is y = /, "")).c1;
  return eq(a, b) ? expectation("rates are equal", (x) => /equal/i.test(x)) : W(lt(b, a) ? "A" : "B");
});

// built answers (the stem plus, for plots, the widget's tick range)
rule("^Show (\\d+) on the ten-frame\\.$", (m) => W(m[1]));
rule("^Build (\\d+) with base-ten blocks\\.$", (m) => W([Math.floor(+m[1] / 100), Math.floor(+m[1] / 10) % 10, +m[1] % 10].join(",")));
rule("^The bar has (\\d+) equal parts\\. Shade (\\d+/\\d+) of the bar\\.$", (m) => {
  const shaded = mul(n(m[2]), n(m[1]));
  return shaded.d === 1n ? W(`${shaded.n}/${m[1]}`) : null;
});
rule("^Place ({F}) on the number line\\.$", (m) => V(n(m[1])));
rule("^Plot the point {P}\\.$", (m) => Pt(n(m[1]), n(m[2])));
rule("^Graph x (<|>|≤|≥) ({F}) on the number line\\.$", (m) => {
  const want = `${m[1]} ${text(n(m[2]))}`;
  return expectation(want, (a) => normalize(a).replace("<=", "≤").replace(">=", "≥") === want);
});
rule("^Make a dot plot of the data: (.*)\\.$", (m, _, config) => {
  const data = m[1].split(", ").map(Number);
  if (data.some((x) => x < config.min || x > config.max)) return expectation("data inside the tick range", () => false);
  return W(Array.from({ length: config.max - config.min + 1 }, (_, i) => data.filter((x) => x === config.min + i).length).join(","));
});
rule("^Make a box plot of the data: (.*)\\.$", (m) => {
  const s = sorted(list(m[1]));
  const h = s.length >> 1;
  const want = [s[0], median(s.slice(0, h)), median(s), median(s.slice(-h)), s.at(-1)].map((v) => `n:${text(v)}`);
  return expectation(want.join(" ").replaceAll("n:", ""), (a) => a.split(",").map(canon).join() === want.join());
});
rule("^(Solve|Simplify|Write|Combine like terms:) (.*?)(?: as an equivalent expression .*?)?\\. Write one step per line\\.$", (m) => {
  const read = (line) =>
    m[1] === "Solve" ? text(solveEquation(line)) : ((p) => `${text(p.c1)}x+${text(p.c0)}`)(linear(line));
  const truth = read(m[2]);
  return expectation(`work lines all equal to ${m[2]}`, (a) => {
    const lines = normalize(a).split(";").map((x) => x.trim());
    const last = lines.at(-1);
    const finished = m[1] === "Solve" ? /^x = -?[\d/. ]+$/.test(last) : !last.includes("(");
    return finished && lines.every((line) => attempt(() => read(line)) === truth);
  });
});

// task sentences (worked examples restate these)
rule("^Write (\\d+)/(\\d+) in lowest terms\\.?$", (m) => {
  const v = R(m[1], m[2]);
  return expectation(`${text(v)} in lowest terms`, (a) => a === text(v), { value: v });
});
rule("^Write a fraction equal to (\\d+)/(\\d+) whose bottom number is (\\d+)\\.?$", (m) => {
  const v = R(m[1], m[2]);
  return expectation(`${text(v)} over ${m[3]}`, (a) => a.endsWith(`/${m[3]}`) && canon(a) === `n:${text(v)}`, { value: v });
});
rule("^Write a ratio equal to (\\d+): ?(\\d+) whose second number is (\\d+)\\.?$", (m) => {
  const v = R(m[1], m[2]);
  return expectation(
    `a ratio worth ${text(v)} ending in ${m[3]}`,
    (a) => {
      const r = /^(\d+) ?: ?(\d+)$/.exec(a);
      return Boolean(r) && r[2] === m[3] && eq(R(r[1], r[2]), v);
    },
    { value: v },
  );
});
rule("^Find the area of a rectangle that is ({N}) by ({N})\\.?$", (m) => V(mul(n(m[1]), n(m[2]))));
rule("^Find the area of a circle with radius ({N})\\. Leave π in your answer", (m) => {
  const key = `${text(mul(n(m[1]), n(m[1])))}p+0`;
  return expectation(`${text(mul(n(m[1]), n(m[1])))}π`, (a) => attempt(() => reduce(a)) === key, { key });
});
rule("^Find (\\d+/\\d+) of ({N})\\.?$", (m) => V(mul(n(m[1]), n(m[2]))));
rule("^Change ({N}) (\\w+) to (\\w+)\\.?$", (m) => convert(m[1], m[2], m[3]));
rule("frequency table has these counts: (.*)\\. How many values are there in all\\?", (m) => V(sumOf(list(m[1]))));
rule("two middle values of an ordered list are ({N}) and ({N})\\. Find the median", (m) => V(div(add(n(m[1]), n(m[2])), R(2))));
rule("^({N}) items cost \\$({N})\\. Find the cost of 1 item", (m) => V(div(n(m[2]), n(m[1]))));
rule("^(Increase|Decrease) ({N}) by ({N})%", (m) => V(mul(n(m[2]), div((m[1] === "Increase" ? add : sub)(R(100), n(m[3])), R(100)))));
rule("^Chances are (\\d+/\\d+) and (\\d+/\\d+)\\. Find the chance of either one", (m) => V(add(n(m[1]), n(m[2]))));
rule("^f\\(x\\) = (.*?)\\. Find f\\(({N})\\)\\.?$", (m) => {
  const p = linear(m[1]);
  return V(add(mul(p.c1, n(m[2])), p.c0));
});
rule("right triangle has legs ({N}) and ({N})\\. Find the square of the longest side", (m) => V(add(mul(n(m[1]), n(m[1])), mul(n(m[2]), n(m[2])))));

// bare arithmetic, last
rule("What is (\\d+) \\+ (\\d+)\\? Use a double to help\\.", (m) => V(add(n(m[1]), n(m[2]))));
rule("^(.*) has a remainder\\. What is the (remainder|whole-number quotient)\\?", (m) => {
  const [a, b] = m[1].split(" ÷ ").map((s) => n(s).n);
  return V(R(m[2] === "remainder" ? a % b : a / b));
});
rule("What is (.*)\\?$", (m) => V(value(m[1])));
rule("Find the (?:sum|product) of (.*)\\.$", (m) => V(value(m[1])));
rule("Find the absolute value of \\|(-?\\d+)\\|\\.", (m) => V(abs(n(m[1]))));
rule("^(.*) = \\?$", (m) => V(value(m[1])));

/** Expected answer for a question's text, or null when the text alone does not determine it here. */
export function solve(question, config) {
  const q = normalize(question);
  const equationAsk = /^(.*) Which equation can you use to solve the problem\?$/.exec(q);
  if (equationAsk) {
    const story = solve(equationAsk[1])?.value;
    if (!story) return null;
    return expectation(`an equation with solution ${text(story)}`, (a) => {
      const x = attempt(() => solveEquation(normalize(a)));
      return Boolean(x) && eq(x, story);
    });
  }
  // Questions that ask about a method or reminder have no computed answer.
  if (/Which (reminder|statement|explanation|method|relationship)|Which explanation|Why /.test(q)) return null;
  for (const [pattern, build] of RULES) {
    const m = pattern.exec(q);
    if (!m) continue;
    const out = attempt(() => build(m, q, config));
    if (out) return out;
  }
  return null;
}
