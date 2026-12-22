// The Long Nap — the nine levels, their numbers, and where new numbers come from.
//
// A level is a list of tasks. `first` holds the authored numbers; `slot` names the
// generator in DRAW that makes fresh ones, from the world's own seeded PRNG only.

import { rand } from "../../runtime/sim.js";
import { commonFactors, factors, gcd, hidden, isPrime, lcm, partners, powers, primes, product, shares, sum } from "./math.js";

const pick = (list, r) => list[Math.floor(r() * list.length)];
const pairs = (lo, hi, ok) => {
  const out = [];
  for (let a = lo; a < hi; a++) for (let b = a + 1; b <= hi; b++) if (b % a && ok(a, b)) out.push([a, b]);
  return out;
};

/** Pots so that only the longest shared sleep reaches the second flower. */
export function potsFor(a, b, r = () => 0) {
  const [g, next] = commonFactors(a, b);
  const need = b / g;
  const spoil = next ? b / next : need + 3;
  return Math.min(spoil - 1, need + (r() < 0.6 ? 1 : 0));
}

// ---------- the pools ----------
const inner = (y) => factors(y).filter((f) => f > 1 && f < y);
const TRIO = [12, 15, 16, 18, 20, 21, 24, 27, 28, 30, 32, 35, 36, 40, 45];
const FUSSY = TRIO.concat(42, 44, 48, 50).filter((y) => inner(y).length >= 3);
const TWO_FLOWERS = pairs(8, 48, (a, b) => {
  const g = gcd(a, b);
  return g >= 4 && b / g <= 8 && b - a !== g;
});
const SAME_PAIR = pairs(6, 15, (a, b) => gcd(a, b) > 1 && lcm(a, b) <= 60 && b / gcd(a, b) <= 6 && b < 15);
const DUET = pairs(4, 15, (a, b) => gcd(a, b) > 1 && lcm(a, b) <= 60);
const NOTHING_SHARED = pairs(3, 12, (a, b) => gcd(a, b) === 1 && lcm(a, b) <= 72);
const PARTNER = [];
for (let a = 4; a <= 15; a++)
  for (let d = 2 * a; d <= 48; d += a) if (partners(a, d, d - 1).length >= 2) PARTNER.push([a, d]);
const OWLS = [];
for (let o = 4; o <= 12; o++)
  for (let lo = 3; lo <= 9; lo++) {
    const hi = lo + 4;
    const safe = [];
    for (let s = lo; s <= hi; s++) if (gcd(s, o) === 1) safe.push(s * o);
    const through = Math.min(...safe) - 1;
    const ok = hidden(o, lo, hi, through);
    // Two sleeps work, the longest does not: a longer nap is no safer.
    if (through <= 80 && ok.length === 2 && !ok.includes(hi) && ok.every((s) => gcd(s, o) === 1)) OWLS.push([o, lo, hi, through]);
  }
const NESTS = [[2, 5], [3, 5], [2, 7], [3, 7], [5, 3], [5, 2], [7, 2], [3, 2], [7, 3], [5, 7]];
const TREES = [12, 18, 20, 27, 28, 30, 42, 44, 45, 50, 52, 63, 66, 70, 75];
const BIG = [];
for (const n of [24, 36, 40, 48, 54, 60, 72, 80, 84, 90, 96, 100])
  for (let limit = 6; limit <= 15; limit++) {
    const s = shares(n, limit);
    // Some way of sharing works, and some way does not.
    if (s.length && limit < n / 2 && powers(primes(n)).some((p) => p[1] > 1)) BIG.push([n, limit]);
  }
const STACKS = [[2, 3], [3, 3], [2, 4], [5, 2], [3, 2], [2, 5], [7, 2]].filter(([b, e]) => b * e !== b ** e);
const TWO_TREES = pairs(12, 60, (a, b) => primes(a).length >= 3 && primes(b).length >= 3 && gcd(a, b) >= 4 && lcm(a, b) <= 180 && primes(a).length + primes(b).length <= 8);

/** One leaf to start, hanging from the bough. */
export const seedTree = (v) => [{ v, kids: null, up: -1, nest: -1, crack: 0 }];
const forest = (...roots) => roots.map(seedTree);

const MAKE = {
  trio: (y) => ({ kind: "sleeps", broods: 3, years: [y], pots: 0, fussy: 0 }),
  fussy: (y) => ({ kind: "sleeps", broods: 3, years: [y], pots: 0, fussy: 1 }),
  flowers: ([a, b], pots) => ({ kind: "sleeps", broods: 1, years: [a, b], pots, fussy: 0 }),
  feast: ([a, b]) => ({ kind: "feast", a, b }),
  partner: ([a, duet]) => ({ kind: "partner", a, duet, hi: duet - 1 }),
  owl: ([owl, lo, hi, through]) => ({ kind: "hide", owl, lo, hi, through }),
  free: (shells) => ({ kind: "free", shells }),
  open: (shells) => ({ kind: "open", shells, power: 0 }),
  stack: ([b, e]) => ({ kind: "open", shells: Array(e).fill(b), power: 1 }),
  tree: (n) => ({ kind: "tree", n, roots: [n] }),
  share: ([n, limit]) => ({ kind: "share", n, limit, roots: [n] }),
  short: (n) => ({ kind: "short", n, want: powers(primes(n)) }),
  queen: ([a, b]) => ({ kind: "queen", a, b, roots: [a, b] }),
};

/** Fresh numbers for one slot. `prev` is the task before it, for the slots that share its numbers. */
export const DRAW = {
  trio: (r) => MAKE.trio(pick(TRIO, r)),
  fussy: (r) => MAKE.fussy(pick(FUSSY, r)),
  flowers: (r) => {
    const p = pick(TWO_FLOWERS, r);
    return MAKE.flowers(p, potsFor(...p, r));
  },
  sameFeast: (r) => MAKE.feast(pick(SAME_PAIR, r)),
  sameFlowers: (r, prev) => {
    const p = prev?.kind === "feast" ? [prev.a, prev.b] : pick(SAME_PAIR, r);
    return MAKE.flowers(p, potsFor(...p, r));
  },
  duet: (r) => MAKE.feast(pick(DUET, r)),
  apart: (r) => MAKE.feast(pick(NOTHING_SHARED, r)),
  overlap: (r) => MAKE.feast(pick(DUET, r)),
  partner: (r) => MAKE.partner(pick(PARTNER, r)),
  owl: (r) => MAKE.owl(pick(OWLS, r)),
  free: () => MAKE.free([2, 3]),
  nest: (r) => MAKE.open(pick(NESTS, r)),
  tree: (r) => MAKE.tree(pick(TREES, r)),
  share: (r) => MAKE.share(pick(BIG, r)),
  short: (r, prev) => MAKE.short(prev?.kind === "share" ? prev.n : pick(BIG, r)[0]),
  stack: (r) => MAKE.stack(pick(STACKS, r)),
  queen: (r) => MAKE.queen(pick(TWO_TREES, r)),
};
/** Slots that take their numbers from the task before them. */
const FOLLOWS = { sameFlowers: 1, short: 1 };

export const LEVELS = [
  { id: "moonflower", lesson: "6-7", slots: ["trio", "fussy"], first: [MAKE.trio(12), MAKE.fussy(20)] },
  { id: "two-flowers", lesson: "6-7", slots: ["flowers", "flowers"], first: [MAKE.flowers([18, 24], 5), MAKE.flowers([20, 32], 9)] },
  { id: "two-jobs", lesson: "6-7", slots: ["sameFeast", "sameFlowers"], first: [MAKE.feast([6, 8]), MAKE.flowers([6, 8], 5)] },
  { id: "first-duet", lesson: "6-12", slots: ["duet", "duet"], first: [MAKE.feast([4, 6]), MAKE.feast([6, 10])] },
  { id: "the-owl", lesson: "6-12", slots: ["partner", "owl", "owl"], first: [MAKE.partner([8, 24]), MAKE.owl([6, 4, 8, 29]), MAKE.owl([10, 6, 10, 69])] },
  { id: "too-late", lesson: "6-12", slots: ["apart", "overlap"], first: [MAKE.feast([4, 9]), MAKE.feast([8, 12])] },
  { id: "queens-nest", lesson: "6-13", slots: ["free", "nest", "tree"], first: [MAKE.free([2, 3]), MAKE.open([2, 5]), MAKE.tree(12)] },
  { id: "two-nests", lesson: "6-13", slots: ["share", "short", "stack"], first: [MAKE.share([72, 12]), MAKE.short(72), MAKE.stack([2, 3])] },
  { id: "missed-seam", lesson: "6-13", slots: ["queen"], first: [MAKE.queen([24, 36])] },
];

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const copy = (x) => JSON.parse(JSON.stringify(x));

/** All tasks of a level with new numbers; no two tasks of one kind repeat. */
export function generate(index, r) {
  const out = [];
  for (const slot of LEVELS[index].slots) {
    let t = DRAW[slot](r, out.at(-1));
    for (let i = 0; i < 40 && out.some((x) => same(x, t)); i++) t = DRAW[slot](r, out.at(-1));
    out.push(t);
  }
  return out;
}

/** The one shape of a task being worked on. */
export function setUp(w) {
  const task = w.tasks[w.at];
  w.phase = task.kind === "free" ? "wheel" : "set";
  w.year = 0;
  w.far = 0;
  w.turn = 0;
  w.hold = 0;
  w.t = 0;
  w.ok = 0;
  w.v = task.kind === "sleeps" ? Array(task.broods).fill(0) : [];
  w.trees = task.roots ? forest(...task.roots) : [];
  w.nests = task.kind === "share" ? [[], []] : task.shells ? [task.shells.map((v) => ({ v }))] : task.roots ? [[]] : [];
  w.end = task.kind === "free" ? product(task.shells) : 0;
  w.sel = 0;
}

/** New numbers for the task in hand, and for the one after it when that one shares them. */
export function renumber(w, salt = 0) {
  const r = () => rand(w);
  for (let i = 0; i < salt; i++) r();
  const { slots } = LEVELS[w.level];
  const was = copy(w.tasks[w.at]);
  for (let i = 0; i < 60; i++) {
    w.tasks[w.at] = DRAW[slots[w.at]](r, null);
    if (!same(w.tasks[w.at], was) && !w.tasks.some((t, k) => k < w.at && same(t, w.tasks[w.at]))) break;
  }
  if (FOLLOWS[slots[w.at + 1]]) w.tasks[w.at + 1] = DRAW[slots[w.at + 1]](r, w.tasks[w.at]);
  w.misses = 0;
  w.shown = 0;
  setUp(w);
}

/** run 0: the authored numbers. Any other number is a seed for generate(). */
export function createWorld(index, seed = 1, run = 0) {
  const w = { level: index, run, rng: (seed * 7919 + run * 104729 + index * 31) >>> 0, at: 0, tasks: [], misses: 0, shown: 0, solved: 0, over: 0 };
  w.tasks = run ? generate(index, () => rand(w)) : copy(LEVELS[index].first);
  setUp(w);
  return w;
}

export const POOLS = { TRIO, FUSSY, TWO_FLOWERS, SAME_PAIR, DUET, NOTHING_SHARED, PARTNER, OWLS, NESTS, TREES, BIG, STACKS, TWO_TREES };
export { inner, isPrime, MAKE, sum };
