// The Opposite of Falling — exact signed numbers. No DOM, no world.
//
// A place on the line is an exact fraction {n, d}, d > 0, in lowest terms. Nothing
// here is ever compared as a decimal. A number a performer calls also carries the
// form it is written in: { n, d, as: "i" | "d" | "m" | "p" } for a whole number, a
// decimal, a mixed number or a plain (maybe top-heavy) fraction.

function gcd(a, b) {
  a = Math.abs(a);
  while (b) [a, b] = [b, a % b];
  return a || 1;
}
export function fr(n, d = 1) {
  const g = gcd(n, d);
  const s = d < 0 ? -1 : 1;
  return { n: (s * n) / g || 0, d: (s * d) / g };
}
export const num = (f) => f.n / f.d;
export const neg = (f) => fr(-f.n, f.d);
export const abs = (f) => fr(Math.abs(f.n), f.d);
/** -1, 0 or 1, by cross-multiplying. */
export const cmp = (a, b) => Math.sign(a.n * b.d - b.n * a.d);
export const eq = (a, b) => cmp(a, b) === 0;
export const lcm = (a, b) => (a * b) / gcd(a, b);
/** Does a whole cut into `parts` equal parts have a mark at f? */
export const onMark = (f, parts) => parts % f.d === 0;
/** The mark nearest to x (a drawing number) when wholes are cut into `parts`. */
export const nearest = (x, parts) => fr(Math.round(x * parts), parts);

/** A called number: value plus the way it is written. */
export const say = (n, d = 1, as = "") => ({ ...fr(n, d), as: as || (fr(n, d).d === 1 ? "i" : "m") });

/**
 * What a student typed -> an exact fraction, or null. -2.5, -2,5, −2 1/2, -5/2 and
 * -10/4 are one value. Every kind of dash is a minus sign.
 */
export function parse(text) {
  const s = String(text)
    .trim()
    .replace(/[\u2010-\u2015\u2212]/g, "-")
    .replace(/^-\s+/, "-")
    .replace(/\s*\/\s*/g, "/")
    .replace(/\s+/g, " ");
  let m = /^([-+]?)(\d{1,3})(?:[.,](\d{0,3}))?$/.exec(s) || /^([-+]?)()[.,](\d{1,3})$/.exec(s);
  if (m) {
    const dec = m[3] || "";
    const d = 10 ** dec.length;
    return fr((m[1] === "-" ? -1 : 1) * (Number(m[2] || 0) * d + Number(dec || 0)), d);
  }
  m = /^([-+]?)(?:(\d{1,3}) )?(\d{1,3})\/(\d{1,3})$/.exec(s);
  if (!m || !+m[4]) return null;
  return fr((m[1] === "-" ? -1 : 1) * (Number(m[2] || 0) * +m[4] + +m[3]), +m[4]);
}

/** The parts of a written number (a decimal point in both languages, as in the lessons): { sign, whole, top, bottom } for drawing or for words. */
export function written(f) {
  const a = Math.abs(f.n);
  const o = { sign: f.n < 0 ? "−" : "", whole: "", top: "", bottom: "" };
  const as = f.as || (f.d === 1 ? "i" : "m");
  if (as === "d" && f.d !== 1) {
    o.whole = String(Math.round((a / f.d) * 1000) / 1000);
  } else if (as === "p" && f.d !== 1) {
    o.top = String(a);
    o.bottom = String(f.d);
  } else {
    const w = Math.floor(a / f.d);
    if (w || f.d === 1) o.whole = String(w);
    if (f.d !== 1) {
      o.top = String(a - w * f.d);
      o.bottom = String(f.d);
    }
  }
  return o;
}
export function show(f) {
  const o = written(f);
  return `${o.sign}${o.whole}${o.whole && o.top ? " " : ""}${o.top ? `${o.top}/${o.bottom}` : ""}`;
}
/** A number under k minus signs: −(−(5)). */
export const showTurns = (f, k) => "−(".repeat(k) + show(f) + ")".repeat(k);
