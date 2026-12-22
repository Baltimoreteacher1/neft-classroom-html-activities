// Borrowed Wind — exact lengths and areas. No DOM, no world.
//
// A length is a whole number of tenths of a foot. An area is kept in 200ths of a square
// foot, so half of a product of tenths is still a whole number and nothing is rounded.
// Only the wheel sails of 5-9 use their true (irrational) area, with a tolerance.

/** 200ths of a square foot in one square foot, and so in one link of chain. */
export const ONE = 200;
export const para = (b, h) => 2 * b * h;
export const tri = (b, h) => b * h;
export const trap = (p, q, h) => (p + q) * h;

/** Height of the triangles of a regular n-gon with sides s (any unit). */
export const apothem = (n, s) => s / (2 * Math.tan(Math.PI / n));
/** One triangle of that wheel, true area. */
export const panel = (n, s) => (s * apothem(n, s)) / 2;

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
