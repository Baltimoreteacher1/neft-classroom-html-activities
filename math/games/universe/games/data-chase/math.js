// The Data Chase — the mathematics. No DOM.
// Center and spread come from the site's own statistics module, so the game
// and the lessons compute quartiles the same way (median left out of both
// halves when n is odd).

import {
  iqr,
  mad,
  mean,
  median,
  quartiles,
  range,
} from "../../../../../assets/class-investigation/stats.js";

export { iqr, mad, mean, median, quartiles, range };

export function fiveNumbers(values) {
  const q = quartiles(values);
  return {
    min: Math.min(...values),
    q1: q.q1,
    median: q.median,
    q3: q.q3,
    max: Math.max(...values),
  };
}

/** Bins [start + i·width, start + (i+1)·width) that cover the data. */
export function binsOf(values, width) {
  const start = Math.floor(Math.min(...values) / width) * width;
  const out = [];
  for (let a = start; a <= Math.max(...values); a += width) out.push({ from: a, to: a + width });
  return out;
}

export const sum = (values) => values.reduce((s, v) => s + v, 0);
export const near = (a, b) => typeof a === "number" && Math.abs(a - b) < 1e-9;
export const num = (x) => String(Math.round(x * 100) / 100);

/** A typed pause this long starts a new number. */
export const TYPE_PAUSE = 2000;

/**
 * The number being typed after one more key. A digit that would make
 * the number too big starts a new one, so typing 12 then 7 reads 7.
 * `buffer` is "" for a fresh entry; `value` is what the dial shows now.
 */
export function typeKey(buffer, key, { max, value = null, idle = false }) {
  const stale = idle || (buffer !== "" && Number.parseFloat(buffer) !== value);
  const now = stale ? "" : buffer;
  if (key === "Backspace") return (stale ? String(value ?? "") : now).slice(0, -1);
  if (key === "." || key === ",") return (now || String(value ?? "0")).split(".")[0] + ".";
  // Too big to be one number with what came before: it is a new number. Never a mix.
  const fits = (t) => Number(t) <= max && !/\.\d\d/.test(t);
  if (fits(now + key)) return now + key;
  return fits(key) ? key : "";
}
