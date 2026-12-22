// The Data Chase — the numbers. Pure and deterministic: (seed, level, set, deal) always
// gives the same values, and a new deal gives new ones. Every constraint that makes the
// mathematics matter is checked here, never hoped for.

import { iqr, mean, median, range, sum } from "./math.js";

export function rng(seed, level, set, deal) {
  let s = (seed >>> 0) ^ Math.imul(level + 1, 0x9e3779b1) ^ Math.imul(deal + 1, 0x85ebca6b);
  for (const c of set) s = Math.imul(s ^ c.charCodeAt(0), 0x01000193);
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
function shuffle(r, a) {
  const out = a.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
const many = (r, n, lo, hi) => Array.from({ length: n }, () => int(r, lo, hi));
function until(make, ok) {
  for (let i = 0; i < 4000; i++) {
    const v = make();
    if (ok(v)) return v;
  }
  throw new Error("data-chase: no deal satisfies its own rules");
}
const unsorted = (a) => a.some((v, i) => i && a[i - 1] > v);

/** Question cards: [id, many answers?]. Ids name strings `q_<id>`. */
export const QUESTIONS = [
  ["okafor", 0], ["bus", 0], ["floors", 0], ["principal", 0], ["bell", 0], ["ticket", 0], ["bridge", 0],
  ["class", 1], ["sleep", 1], ["pets", 1], ["shoes", 1], ["reading", 1], ["heights", 1], ["waits", 1],
];

/** Four cards with one, two or three statistical questions, every pattern equally likely. */
function cards(r) {
  const pattern = int(r, 1, 14);
  const yes = shuffle(r, QUESTIONS.filter((x) => x[1]));
  const no = shuffle(r, QUESTIONS.filter((x) => !x[1]));
  return [0, 1, 2, 3].map((i) => ((pattern >> i) & 1 ? yes : no)[i][0]);
}

/** Ten commutes for bins of 5 or 10: some sit exactly on an edge. */
const classTimes = (r) =>
  until(
    () => many(r, 10, 10, 34),
    (v) => unsorted(v) && v.filter((x) => x % 5 === 0).length >= 2 && new Set(v).size >= 8 && range(v) >= 14,
  );

/** Eight short commutes and one very long one, mean well above the median. */
const workTimes = (r) =>
  until(
    () => [...many(r, 8, 10, 32), int(r, 84, 99)],
    (v) => unsorted(v.slice(0, 8)) && mean(v) - median(v) > 6 && v[4] !== median(v),
  );

/** Six tips with a whole-number mean that is not the median. */
const tips = (r) =>
  until(
    () => many(r, 6, 1, 20),
    (v) => Number.isInteger(mean(v)) && Math.abs(mean(v) - median(v)) >= 1 && unsorted(v) && mean(v) >= 4,
  );

/** One district's nine commutes, unsorted, with a middle half worth measuring. */
const district = (r) =>
  until(
    () => many(r, 9, 6, 36),
    (v) => unsorted(v) && iqr(v) >= 3 && range(v) > iqr(v) + 3 && new Set(v).size >= 7,
  );

/**
 * The front page's two districts. The smaller IQR has the larger range in half of the deals
 * and the smaller range in the other half, so whisker length never decides it.
 */
function front(r) {
  const longTail = int(r, 0, 1);
  return until(
    () => {
      const tight = longTail ? [...many(r, 7, 14, 22), int(r, 2, 8), int(r, 31, 39)] : many(r, 9, 13, 25);
      const wide = longTail ? many(r, 9, 8, 30) : many(r, 9, 4, 38);
      const pair = int(r, 0, 1) ? { north: tight, south: wide } : { north: wide, south: tight };
      return { north: shuffle(r, pair.north), south: shuffle(r, pair.south) };
    },
    ({ north, south }) => {
      const [t, w] = iqr(north) < iqr(south) ? [north, south] : [south, north];
      const gap = longTail ? range(t) - range(w) : range(w) - range(t);
      return iqr(w) - iqr(t) >= 3 && gap >= 4 && iqr(t) >= 1 && unsorted(north) && unsorted(south);
    },
  );
}

/** Five game scores with a whole mean that is not the median. */
const games = (r) =>
  until(
    () => many(r, 5, 8, 30),
    (v) => Number.isInteger(mean(v)) && mean(v) !== median(v) && unsorted(v) && new Set(v).size >= 4 && range(v) >= 8,
  );

/** A mean and a MAD to build. Five whole or half scores can always make these. */
function target(r) {
  return { mean: int(r, 12, 24), mad: [1.2, 1.6, 2, 2.4, 2.8, 3.2][int(r, 0, 5)] };
}

const MAKE = { cards, class: classTimes, work: workTimes, tips, north: district, south: district, front, games, rival: games, target };

export function deal(seed, level, set, n) {
  return MAKE[set](rng(seed, level, set, n));
}
export { sum };
