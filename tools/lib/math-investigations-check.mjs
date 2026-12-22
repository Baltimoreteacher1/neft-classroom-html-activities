// Independent checker for the misconception investigations (data/math-investigations/unit-<n>.json).
// The authored answers are never trusted: every answer is recomputed here with exact rational arithmetic from the
// author's separate `verify` expression, and every "a = b" chain a student actually reads in correct text is evaluated.

// ---- Exact rationals -------------------------------------------------------------------------------------------------
const gcdBig = (a, b) => (b ? gcdBig(b, a % b) : a < 0n ? -a : a);
export function rat(n, d = 1n) {
  if (d === 0n) throw new Error("division by zero");
  const sign = d < 0n ? -1n : 1n;
  const g = gcdBig(n, d) || 1n;
  return { n: (sign * n) / g, d: (sign * d) / g };
}
const add = (a, b) => rat(a.n * b.d + b.n * a.d, a.d * b.d);
const neg = (a) => rat(-a.n, a.d);
const sub = (a, b) => add(a, neg(b));
const mul = (a, b) => rat(a.n * b.n, a.d * b.d);
const div = (a, b) => rat(a.n * b.d, a.d * b.n);
const cmp = (a, b) => {
  const x = a.n * b.d - b.n * a.d;
  return x < 0n ? -1 : x > 0n ? 1 : 0;
};
const abs = (a) => rat(a.n < 0n ? -a.n : a.n, a.d);
export const toNumber = (a) => Number(a.n) / Number(a.d);
export const same = (a, b) => cmp(a, b) === 0;

function decimal(text) {
  const [whole, frac = ""] = text.split(".");
  return rat(BigInt((whole || "0") + frac), 10n ** BigInt(frac.length));
}
function pow(base, exp) {
  if (exp.d !== 1n || exp.n < 0n || exp.n > 20n)
    throw new Error("exponent must be a small whole number");
  let out = rat(1n);
  for (let i = 0n; i < exp.n; i++) out = mul(out, base);
  return out;
}
const sorted = (xs) => [...xs].sort(cmp);
const total = (xs) => xs.reduce(add, rat(0n));
const mean = (xs) => div(total(xs), rat(BigInt(xs.length)));
const median = (xs) => {
  const s = sorted(xs);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : div(add(s[mid - 1], s[mid]), rat(2n));
};
const intGcd = (xs) => rat(xs.reduce((g, x) => gcdBig(g, x.n), 0n));
const FUNCTIONS = {
  abs: (a) => abs(a[0]),
  min: (a) => sorted(a)[0],
  max: (a) => sorted(a).at(-1),
  sum: total,
  mean,
  median,
  range: (a) => sub(sorted(a).at(-1), sorted(a)[0]),
  mad: (a) => {
    const m = mean(a);
    return mean(a.map((x) => abs(sub(x, m))));
  },
  // Quartiles by the Grade 6 method: median of each half, leaving the middle value out when the count is odd.
  q1: (a) => median(sorted(a).slice(0, a.length >> 1)),
  q3: (a) => median(sorted(a).slice((a.length + 1) >> 1)),
  iqr: (a) => sub(FUNCTIONS.q3(a), FUNCTIONS.q1(a)),
  gcd: intGcd,
  lcm: (a) => a.reduce((m, x) => rat((m.n * x.n) / gcdBig(m.n, x.n)), rat(1n)),
};

// ---- Expression parser ------------------------------------------------------------------------------------------------
const SUPERSCRIPTS = "⁰¹²³⁴⁵⁶⁷⁸⁹";
function tokenize(src) {
  const text = String(src)
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (s) => `^${[...s].map((c) => SUPERSCRIPTS.indexOf(c)).join("")}`)
    .replace(/(\d+)\s+(\d+)\/(\d+)/g, "($1+$2/$3)")
    // A written fraction is one number: 6 ÷ 2/3 divides by two thirds, not by 2 and then by 3.
    .replace(/(?<![\d.])(\d+)\/(\d+)(?![\d.])/g, "($1/$2)")
    .replace(/\$/g, "")
    .replace(/−/g, "-")
    .replace(/[×·]/g, "*")
    .replace(/÷/g, "/")
    .replace(/≤/g, "<=")
    .replace(/≥/g, ">=")
    .replace(/≠/g, "!=");
  const tokens =
    text.match(/\d+(?:\.\d+)?|\.\d+|[a-z][a-z0-9]*|<=|>=|==|!=|[-+*/^()|,%=<>]|\S/g) || [];
  return tokens;
}

/** Value of one arithmetic expression (no relation signs). Throws on anything it does not understand. */
export function evaluate(src) {
  const t = tokenize(src);
  let i = 0;
  const peek = () => t[i];
  const eat = (x) => {
    if (t[i] !== x) throw new Error(`expected "${x}" in "${src}"`);
    i++;
  };
  const sum = () => {
    let v = product();
    while (peek() === "+" || peek() === "-")
      v = t[i++] === "+" ? add(v, product()) : sub(v, product());
    return v;
  };
  const product = () => {
    let v = unary();
    for (;;) {
      if (peek() === "*" || peek() === "/") v = t[i++] === "*" ? mul(v, unary()) : div(v, unary());
      else if (peek() === "(")
        v = mul(v, unary()); // 2(3 + 4)
      else return v;
    }
  };
  const unary = () => {
    if (peek() === "-") {
      i++;
      return neg(unary());
    }
    if (peek() === "+") {
      i++;
      return unary();
    }
    return power();
  };
  const power = () => {
    let v = primary();
    while (peek() === "%") {
      i++;
      v = div(v, rat(100n));
    }
    if (peek() === "^") {
      i++;
      v = pow(v, unary());
    }
    return v;
  };
  const primary = () => {
    const x = t[i++];
    if (x === undefined) throw new Error(`unexpected end of "${src}"`);
    if (/^[\d.]/.test(x)) return decimal(x);
    if (x === "(") {
      const v = sum();
      eat(")");
      return v;
    }
    if (x === "|") {
      const v = abs(sum());
      eat("|");
      return v;
    }
    if (FUNCTIONS[x]) {
      eat("(");
      const args = [sum()];
      while (peek() === ",") {
        i++;
        args.push(sum());
      }
      eat(")");
      return FUNCTIONS[x](args);
    }
    throw new Error(`unknown "${x}" in "${src}"`);
  };
  const v = sum();
  if (i !== t.length) throw new Error(`could not read all of "${src}"`);
  return v;
}

const RELATIONS = /(<=|>=|==|!=|≤|≥|≠|=|<|>)/;
const holds = {
  "=": (c) => c === 0,
  "==": (c) => c === 0,
  "!=": (c) => c !== 0,
  "≠": (c) => c !== 0,
  "<": (c) => c < 0,
  ">": (c) => c > 0,
  "<=": (c) => c <= 0,
  "≤": (c) => c <= 0,
  ">=": (c) => c >= 0,
  "≥": (c) => c >= 0,
};

/** True or false for a chain such as "3*14/2 == 21" or "-3 < -1 < 0". */
export function isTrue(src) {
  const parts = String(src).split(RELATIONS);
  if (parts.length < 3) throw new Error(`"${src}" has no relation to check`);
  for (let i = 1; i < parts.length; i += 2) {
    const [a, op, b] = [parts[i - 1], parts[i], parts[i + 1]];
    if (!holds[op](cmp(evaluate(a), evaluate(b)))) return false;
  }
  return true;
}

// ---- Arithmetic inside prose ------------------------------------------------------------------------------------------
// Pulls the runs of pure arithmetic out of a sentence and returns the ones that are false. A run that touches a
// variable, a unit word or a dangling operator is skipped on that side, so the scan can miss a claim but does not
// invent one.
const WORD_OPS = [
  [/(%|\d\/\d+)\s+(?:of|de)\s+(?=[$\d(])/g, "$1 × "],
  [/(\d)\s+(?:times|por|veces)\s+(?=\d)/g, "$1 × "],
  [/(\d)\s+(?:plus|más)\s+(?=\d)/g, "$1 + "],
  [/(\d)\s+(?:minus|menos)\s+(?=\d)/g, "$1 − "],
  [/(\d)\s+(?:divided by|dividido entre|dividido por)\s+(?=\d)/g, "$1 ÷ "],
];
const RUN =
  /(?:\d{1,3}(?:,\d{3})+|\d|\.\d|[$%+\-−×·÷*/^()|=<>≤≥≠:⁰¹²³⁴⁵⁶⁷⁸⁹]|(?<![\p{L}])[b-df-hj-np-tvwxz](?![\p{L}])|[ \t]|\.(?=\d))+/gu;

export function falseClaims(prose) {
  let text = String(prose ?? "");
  for (const [from, to] of WORD_OPS) text = text.replace(from, to);
  text = text.replace(/(\d{1,3}(?:,\d{3})+)/g, (m) => m.replace(/,/g, ""));
  const bad = [];
  for (const [raw] of text.matchAll(RUN)) {
    const run = raw.trim().replace(/[.:\s]+$/, "");
    if (!RELATIONS.test(run)) continue;
    const parts = run.split(RELATIONS);
    for (let i = 1; i < parts.length; i += 2) {
      const left = side(parts[i - 1]);
      const right = side(parts[i + 1]);
      if (!left || !right) continue;
      const ratio = left.ratio || right.ratio;
      if (ratio && !(left.ratio && right.ratio)) continue;
      const ok = holds[parts[i]](cmp(left.value, right.value));
      if (!ok) bad.push(`${parts[i - 1].trim()} ${parts[i]} ${parts[i + 1].trim()}`);
    }
  }
  return bad;
}
function side(raw) {
  const s = raw
    .trim()
    .replace(/[:\s]+$/, "")
    .replace(/^[:\s]+/, "");
  if (!s || /^[×·÷*/^+%]|[×·÷*/^+\-−(]$/.test(s)) return null;
  try {
    if (s.includes(":")) {
      const [a, b, extra] = s.split(":");
      return extra === undefined ? { ratio: true, value: div(evaluate(a), evaluate(b)) } : null;
    }
    return { value: evaluate(s) };
  } catch {
    return null;
  }
}

/** The number tokens in a string, sorted, so an English field and its Spanish twin can be compared. */
export const numbersIn = (s) =>
  (
    String(s ?? "")
      .replace(/(\d),(?=\d{3}\b)/g, "$1")
      .match(/\d+(?:\.\d+)?|[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g) || []
  )
    .sort()
    .join(" ");
