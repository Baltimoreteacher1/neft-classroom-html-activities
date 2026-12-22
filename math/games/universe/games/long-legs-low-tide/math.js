// Long Legs, Low Tide — exact numbers. No DOM.
//
// Every value is a whole number of millionths, so 0.024 is 24000 and nothing is ever
// compared as a float. Lengths in the acts are whole millimetres (legs: centimetres),
// areas are whole square millimetres: a million of them is one square metre.

export const MICRO = 1e6;

/** 24000 -> "0.024". Spanish writes the point too. */
export function show(v) {
  const s = String(Math.abs(Math.round(v))).padStart(7, "0");
  const tail = s.slice(-6).replace(/0+$/, "");
  return `${v < 0 ? "-" : ""}${s.slice(0, -6)}${tail ? `.${tail}` : ""}`;
}
export const metres = (mm) => show(mm * 1000);
export const squares = (mm2) => show(mm2);

/**
 * What the student typed, in millionths.
 * A comma is a decimal point unless three digits follow it: "1,072" is a whole number in a
 * whole-number field, and in a decimal field it is asked again.
 * @returns {{ v?: number, error?: "empty" | "read" | "whole" | "group" | "fine" | "big" }}
 */
export function parse(text, whole = false) {
  let s = String(text ?? "").replace(/\s+/g, "");
  if (!s) return { error: "empty" };
  if (/^\d{1,3}(,\d{3})+$/.test(s)) {
    if (!whole) return { error: "group" };
    s = s.replaceAll(",", "");
  }
  s = s.replace(",", ".");
  if (!/^(\d+\.?\d*|\.\d+)$/.test(s)) return { error: "read" };
  const [a, b = ""] = s.split(".");
  const tail = b.replace(/0+$/, "");
  if (tail.length > 6) return { error: "fine" };
  if (whole && tail) return { error: "whole" };
  if (a.replace(/^0+/, "").length > 6) return { error: "big" };
  return { v: Number(a || 0) * MICRO + Number(tail.padEnd(6, "0")) };
}

/** Decimal places a length in millimetres is printed with (0 for whole metres). */
export const places = (mm) => (mm % 1000 === 0 ? 0 : mm % 100 === 0 ? 1 : mm % 10 === 0 ? 2 : 3);
/** The digits of a length with its point left out: 8.4 m -> 84, 0.45 m -> 45. */
export const digits = (mm) => mm / 10 ** (3 - places(mm));

/** Is a/b exactly ten times something, k times over? The power of ten between two values, or null. */
export function tens(a, b) {
  if (!(a > 0) || !(b > 0) || a === b) return null;
  for (let k = 1; k <= 5; k++) {
    if (Math.abs(a - b * 10 ** k) < 1e-6 * a) return k;
    if (Math.abs(b - a * 10 ** k) < 1e-6 * b) return -k;
  }
  return null;
}
