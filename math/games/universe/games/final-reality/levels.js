// The Final Reality — the six levels, their numbers, and where new numbers come from.
//
// Each level wakes four wheels, one for each unit: 2 to 5, or 6 to 9. `first` holds the
// authored numbers; DRAW makes fresh ones from the world's own seeded PRNG only.

import { rand } from "../../runtime/sim.js";
import { answer, dials, sum } from "./math.js";

const pick = (list, r) => list[Math.floor(r() * list.length)];
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

export const MAKE = {
  mean: (h) => ({ kind: "mean", h }),
  tower: (h, m) => ({ kind: "tower", h, m }),
  /** Gold to teal is p[0] : p[1]; the gear that is there (know: 0 gold, 1 teal) has n teeth. */
  gear: (p, know, n) => ({ kind: "gear", p, know, n }),
  fill: (W, p, empty = 0) => ({ kind: "fill", W, p, empty }),
  mark: (W, g) => ({ kind: "mark", W, g }),
  /** w2 is twice the width, so a half cube stays a whole number. */
  box: (l, w2, h) => ({ kind: "box", l, w2, V: (l * w2 * h) / 2 }),
  sail: (b, h) => ({ kind: "sail", b, A: (b * h) / 2 }),
  packs: (k, c) => ({ kind: "packs", k, c }),
  split: (k, a, b) => ({ kind: "split", k, A: k * a, B: k * b }),
  mixed: (parts) => ({ kind: "mixed", parts }),
  fold: (x, y, axis) => ({ kind: "fold", x, y, axis }),
  chain: (x1, x2, y) => ({ kind: "chain", x1, x2, y }),
  weigh: (a, b, c) => ({ kind: "weigh", a, b, c }),
  rule: (m, b, xs, two) => ({ kind: "rule", m, b, xs, two }),
};

/** Towers with this total, none like another next to it, and not already level. */
function towers(r, n, total, hi) {
  for (let g = 0; g < 400; g++) {
    const h = Array.from({ length: n - 1 }, () => 1 + Math.floor(r() * hi));
    const last = total - sum(h);
    if (last >= 1 && last <= hi && new Set([...h, last]).size >= n - 1) return [...h, last];
  }
  return null;
}
const side = (r) => (r() < 0.5 ? -1 : 1);
const plane = (r) => {
  const a = 1 + Math.floor(r() * 6);
  let b = 1 + Math.floor(r() * 5);
  if (b >= a) b++;
  return [a * side(r), b * side(r)];
};
/** Pairs in lowest terms whose gears fit between the posts. */
const PAIRS = [[2, 3], [3, 2], [3, 4], [4, 3], [3, 5], [5, 3], [2, 5], [1, 2], [2, 1]];
const gears = (whole) => {
  const out = [];
  for (const p of PAIRS)
    for (const know of [0, 1])
      for (let n = 5; n <= 18; n++) {
        // The plaque shows small gears, so a pair is written with at least 4 teeth on each.
        const s = Math.ceil(4 / Math.min(...p));
        const q = [p[0] * s, p[1] * s];
        const need = (n * q[1 - know]) / q[know];
        const times = n / q[know];
        if (n === q[know] || !Number.isInteger(need) || need < 5 || need > 18 || n + need > 34) continue;
        if (Number.isInteger(times) === whole && times > 1) out.push([q, know, n]);
      }
  return out;
};
const GEARS = gears(true);
const GEARS_PART = gears(false);
const FILLS = [];
for (const W of [20, 30, 40, 50, 60, 80]) for (let p = 10; p <= 90; p += 5) if ((p * W) % 100 === 0 && p !== 50 && (p * W) / 100 !== p) FILLS.push([W, p]);
/** Rules whose first row fits both "times" and "plus". */
const BOTH = [[2, 6], [3, 6], [2, 8], [3, 9], [4, 8], [3, 12], [2, 4], [4, 12]];

export const DRAW = {
  mean(r) {
    for (;;) {
      const n = pick([3, 4, 4, 5], r);
      const h = towers(r, n, n * pick(range(3, 7), r), 10);
      if (h) return MAKE.mean(h);
    }
  },
  tower(r) {
    for (;;) {
      const n = pick([3, 4, 4], r);
      const m = pick(range(4, 7), r);
      const h = Array.from({ length: n - 1 }, () => 1 + Math.floor(r() * 9));
      const need = m * n - sum(h);
      if (need >= 1 && need <= 11 && need !== m && new Set(h).size === h.length) return MAKE.tower(h, m);
    }
  },
  /** One pier is empty, and leaving it out gives a whole number too. */
  meanEmpty(r) {
    for (;;) {
      const [n, total] = pick([[4, 12], [4, 24], [5, 20], [3, 6], [3, 12], [3, 18]], r);
      const h = towers(r, n - 1, total, 11);
      if (!h) continue;
      h.splice(1 + Math.floor(r() * (n - 1)), 0, 0);
      return MAKE.mean(h);
    }
  },
  gear: (r) => MAKE.gear(...pick(GEARS, r)),
  gearPart: (r) => MAKE.gear(...pick(GEARS_PART, r)),
  fill: (r) => MAKE.fill(...pick(FILLS, r)),
  mark(r) {
    const [W, p] = pick(FILLS, r);
    return MAKE.mark(W, (p * W) / 100);
  },
  fillEmpty: (r) => MAKE.fill(...pick(FILLS.filter(([, p]) => p < 50), r), 1),
  box: (r) => MAKE.box(pick(range(2, 6), r), 2 * pick([2, 3, 4], r), pick(range(2, 8), r)),
  boxHalf(r) {
    const w2 = pick([3, 5, 7], r);
    return MAKE.box(pick([2, 4, 6], r), w2, pick(range(2, 8), r));
  },
  sail: (r) => MAKE.sail(pick(range(3, 8), r), 2 * pick(range(2, 6), r)),
  packs: (r) => MAKE.packs(pick([2, 3, 4], r), pick(range(2, 6), r)),
  split: (r) => MAKE.split(pick([2, 3], r), pick([1, 2, 3], r), pick(range(2, 6), r)),
  mixed: (r) => MAKE.mixed([[pick([1, 2, 3], r), 0], [0, pick(range(2, 6), r)], [pick([1, 2, 3], r), 0], [0, pick(range(1, 5), r)]]),
  fold(r) {
    return MAKE.fold(...plane(r), pick(["y", "x"], r));
  },
  foldTwice: (r) => MAKE.fold(...plane(r), "both"),
  chain(r) {
    // On opposite sides of zero, and never as far from it as each other.
    const [a, b] = plane(r).map(Math.abs);
    const s = side(r);
    return MAKE.chain(a * s, -b * s, pick([-4, -3, -2, 2, 3, 4], r));
  },
  weigh(r) {
    const a = pick([2, 3, 4], r);
    return MAKE.weigh(a, 0, a * pick(range(3, 9), r));
  },
  weighPlus(r) {
    const a = pick([2, 3, 4], r);
    const b = pick(range(2, 8), r);
    return MAKE.weigh(a, b, a * pick(range(3, 7), r) + b);
  },
  /** Taking the balloon's lift away instead of giving it back lands on a whole number too. */
  weighLift(r) {
    for (;;) {
      const a = pick([2, 3], r);
      const b = a * pick([1, 2, 3], r);
      const c = a * pick(range(5, 9), r) - b;
      if (c > b) return MAKE.weigh(a, -b, c);
    }
  },
  rule: (r) => MAKE.rule(pick([2, 3, 4, 5], r), 0, pick([[2, 3, 5], [2, 4, 6], [3, 4, 6]], r), 0),
  ruleTwo: (r) => MAKE.rule(pick([2, 3, 4], r), pick(range(1, 5), r), pick([[1, 2, 4], [1, 3, 5], [2, 3, 5]], r), 1),
  ruleTrap(r) {
    const [x, y] = pick(BOTH, r);
    const xs = [x, x + 1, 6];
    return r() < 0.5 ? MAKE.rule(y / x, 0, xs, 1) : MAKE.rule(1, y - x, xs, 1);
  },
};

const EAST = [2, 3, 4, 5];
const WEST = [6, 7, 8, 9];
export const LEVELS = [
  { id: "the-unraveling", units: EAST, slots: ["mean", "gear", "fill", "box"], first: [MAKE.mean([3, 8, 5, 4]), MAKE.gear([4, 6], 0, 8), MAKE.fill(40, 30), MAKE.box(3, 8, 3)] },
  { id: "encore", units: WEST, slots: ["packs", "fold", "weigh", "rule"], first: [MAKE.packs(3, 4), MAKE.fold(-3, 4, "y"), MAKE.weigh(4, 0, 28), MAKE.rule(3, 0, [2, 3, 5], 0)] },
  { id: "high-sun", units: EAST, extra: true, slots: ["tower", "gearPart", "mark", "boxHalf"], first: [MAKE.tower([7, 3, 6], 6), MAKE.gear([4, 6], 0, 10), MAKE.mark(40, 18), MAKE.box(4, 5, 3)] },
  { id: "long-light", units: WEST, extra: true, slots: ["split", "foldTwice", "weighPlus", "ruleTwo"], first: [MAKE.split(3, 2, 4), MAKE.fold(5, -2, "both"), MAKE.weigh(4, 6, 30), MAKE.rule(2, 3, [1, 2, 4], 1)] },
  { id: "loose-teeth", units: EAST, extra: true, slots: ["meanEmpty", "gear", "fillEmpty", "sail"], first: [MAKE.mean([9, 0, 7, 8]), MAKE.gear([6, 4], 1, 12), MAKE.fill(60, 25, 1), MAKE.sail(6, 8)] },
  { id: "whole-year", units: WEST, extra: true, slots: ["mixed", "chain", "weighLift", "ruleTrap"], first: [MAKE.mixed([[2, 0], [0, 5], [3, 0], [0, 2]]), MAKE.chain(-3, 5, 2), MAKE.weigh(3, -6, 12), MAKE.rule(1, 4, [2, 3, 6], 1)] },
];

/** Fresh numbers for a level. The dials' first setting is never the right one. */
export function generate(index, r) {
  return LEVELS[index].slots.map((slot) => {
    for (;;) {
      const k = DRAW[slot](r);
      const a = answer(k);
      if (dials(k).some((d, i) => d.start !== a[i])) return k;
    }
  });
}

/** run 0: the authored numbers. Any other number is a seed for generate(). */
export function createWorld(index, seed = 1, run = 0) {
  const w = { level: index, run, rng: (seed * 7919 + run * 104729 + index * 31) >>> 0, tasks: [], done: [0, 0, 0, 0], misses: [0, 0, 0, 0], at: 0, phase: "set", t: 0, v: null, over: 0 };
  w.tasks = run ? generate(index, () => rand(w)) : JSON.parse(JSON.stringify(LEVELS[index].first));
  return w;
}
export const POOLS = { GEARS, GEARS_PART, FILLS, BOTH };
