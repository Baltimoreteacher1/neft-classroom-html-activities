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
 * The number being typed after one more key. When the digits are too big
 * to be one number, the latest ones that fit are kept, so typing 11 then 12 reads 12.
 * `buffer` is "" for a fresh entry; `value` is what the dial shows now.
 */
export function typeKey(buffer, key, { max, value = null, idle = false }) {
  const stale = idle || (buffer !== "" && Number.parseFloat(buffer) !== value);
  const now = stale ? "" : buffer;
  if (key === "Backspace") return (stale ? String(value ?? "") : now).slice(0, -1);
  if (key === "." || key === ",") return (now || String(value ?? "0")).split(".")[0] + ".";
  // Too big to be one number: keep the latest digits that fit, never reaching back over a point.
  let next = now + key;
  const fits = (t) => Number(t) <= max && !/\.\d\d/.test(t);
  if (!fits(next) && now.includes(".")) next = key;
  while (next && !fits(next)) next = next.slice(1);
  return next;
}
