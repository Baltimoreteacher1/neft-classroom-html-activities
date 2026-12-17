// Exact rational arithmetic for the museum. Every answer, grid position and check uses these values,
// so no decision ever rests on floating point. A rational is a reduced [numerator, denominator] pair
// with a positive denominator, which also makes every problem item plain JSON.

const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));

export function q(n, d = 1) {
  if (!Number.isSafeInteger(n) || !Number.isSafeInteger(d) || d === 0) throw new RangeError(`bad rational ${n}/${d}`);
  const g = gcd(n, d) || 1;
  const s = d < 0 ? -1 : 1;
  return [(s * n) / g || 0, (s * d) / g];
}
export const ZERO = q(0);
export const neg = ([n, d]) => q(-n, d);
export const abs = ([n, d]) => q(Math.abs(n), d);
export const add = (a, b) => q(a[0] * b[1] + b[0] * a[1], a[1] * b[1]);
export const sub = (a, b) => add(a, neg(b));
export const mul = (a, b) => q(a[0] * b[0], a[1] * b[1]);
export const cmp = (a, b) => Math.sign(a[0] * b[1] - b[0] * a[1]);
export const eq = (a, b) => cmp(a, b) === 0;
export const sign = (a) => Math.sign(a[0]);
export const toNum = ([n, d]) => n / d;
export const isInt = ([, d]) => d === 1;
export const eqPt = (a, b) => eq(a[0], b[0]) && eq(a[1], b[1]);

/** The multiple of `step` nearest to a float position, as an exact rational. */
export const snap = (x, step) => mul(q(Math.round(x / toNum(step))), step);

const VULGAR = { "½": "1/2", "¼": "1/4", "¾": "3/4", "⅓": "1/3", "⅔": "2/3", "⅕": "1/5", "⅖": "2/5", "⅗": "3/5", "⅘": "4/5" };

/**
 * Read what a student typed. Accepts integers, decimals, fractions, mixed numbers, unicode fractions,
 * a leading plus, a unicode minus, and a dollar, degree or percent-free unit symbol. Returns null when
 * the text is not one number.
 */
export function parseRational(input) {
  let s = String(input ?? "")
    .trim()
    .replace(/[−‒–—]/g, "-")
    .replace(/⁄/g, "/")
    .replace(/[½¼¾⅓⅔⅕⅖⅗⅘]/g, (c) => ` ${VULGAR[c]}`)
    .replace(/[$°]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  const m = /^([+-]?) ?(.*)$/.exec(s);
  const sgn = m[1] === "-" ? -1 : 1;
  s = m[2];
  let r;
  if ((r = /^(\d{1,6})$/.exec(s))) return q(sgn * Number(r[1]));
  if ((r = /^(\d{0,6})[.,](\d{1,4})$/.exec(s))) {
    const scale = 10 ** r[2].length;
    return q(sgn * (Number(r[1] || 0) * scale + Number(r[2])), scale);
  }
  if ((r = /^(\d{1,5}) ?\/ ?(\d{1,4})$/.exec(s))) return Number(r[2]) ? q(sgn * Number(r[1]), Number(r[2])) : null;
  if ((r = /^(\d{1,4})(?: | and | y )(\d{1,4}) ?\/ ?(\d{1,4})$/.exec(s)))
    return Number(r[3]) ? q(sgn * (Number(r[1]) * Number(r[3]) + Number(r[2])), Number(r[3])) : null;
  return null;
}

/** Read an ordered pair with or without parentheses, with a comma, a semicolon or one space between. */
export function parsePair(input) {
  const s = String(input ?? "").trim().replace(/^\(\s*|\s*\)$/g, "");
  const parts = /[,;]/.test(s) ? s.split(/\s*[,;]\s*/) : s.split(/\s+/);
  if (parts.length !== 2) return null;
  const x = parseRational(parts[0]);
  const y = parseRational(parts[1]);
  return x && y ? [x, y] : null;
}

const terminates = (d) => [1, 2, 4, 5, 10, 20, 25, 50, 100].includes(d);

/** How a value is written: "dec", "frac" (improper) or "mix". Thirds never become rounded decimals. */
export function formatQ(a, as) {
  const [n, d] = a;
  const s = n < 0 ? "−" : "";
  const m = Math.abs(n);
  if (d === 1) return s + m;
  const style = as ?? (terminates(d) ? "dec" : "mix");
  if (style === "dec" && terminates(d)) return s + String(Math.round((m / d) * 100) / 100);
  if (style === "mix" && m > d) return `${s}${Math.floor(m / d)} ${m % d}/${d}`;
  return `${s}${m}/${d}`;
}
export const formatPt = ([x, y], as) => `(${formatQ(x, as)}, ${formatQ(y, as)})`;

/** Plain ASCII for the SymPy and expression checks. */
export const ascii = ([n, d]) => (d === 1 ? `(${n})` : `((${n})/${d})`);
