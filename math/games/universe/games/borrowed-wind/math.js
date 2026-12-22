// Borrowed Wind — exact lengths and areas. No DOM, no world.
//
// A length is a whole number of tenths of a foot. An area is kept in 200ths of a square
// foot, so half of a product of tenths is still a whole number and nothing is rounded.
// The wheel sails of 5-9 lift by their printed height, so the numbers shown add up to exactly
// what is accepted. The cloth is drawn at its true size, less than one square foot away.

/** 200ths of a square foot in one square foot, and so in one link of chain. */
export const ONE = 200;
export const para = (b, h) => 2 * b * h;
export const tri = (b, h) => b * h;
export const trap = (p, q, h) => (p + q) * h;

/** Height of the triangles of a regular n-gon with sides s (any unit). */
export const apothem = (n, s) => s / (2 * Math.tan(Math.PI / n));
/** One triangle of that wheel, true area. */
export const panel = (n, s) => (s * apothem(n, s)) / 2;

/** The same triangle from its printed height, in 200ths: what it lifts. */
export const printed = (s, a) => tri(s * 10, Math.round(a * 10));

/** "4.8", "4,8", ".5", "9.0" -> tenths of a foot; anything finer or not a length -> null. */
export function parseFt(text) {
  const m = /^(\d{0,2})(?:[.,](\d?)0*)?$/.exec(String(text).trim());
  if (!m || (!m[1] && !m[2])) return null;
  return Number(m[1] || 0) * 10 + Number(m[2] || 0);
}
/** A whole number of links or triangles, or null. */
export function parseCount(text) {
  const m = /^(\d{1,3})(?:[.,]0*)?$/.exec(String(text).trim());
  return m ? Number(m[1]) : null;
}
/** Tenths -> "4.8": a decimal point in both languages, as in the lessons. */
export const ft = (t) => String(Math.round(t) / 10);
