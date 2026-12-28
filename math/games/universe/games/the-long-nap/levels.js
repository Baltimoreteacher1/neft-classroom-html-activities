// The Long Nap — the nine levels, their numbers, and where new numbers come from.
//
// A level is a list of tasks. `first` holds the authored numbers; `slot` names the
// generator in DRAW that makes fresh ones, from the world's own seeded PRNG only.

import { rand } from "../../runtime/sim.js";
import { commonFactors, factors, gcd, hidden, isPrime, lcm, partners, powers, primes, product, sum } from "./math.js";

const pick = (list, r) => list[Math.floor(r() * list.length)];
const pairs = (lo, hi, ok) => {
  const out = [];
  for (let a = lo; a < hi; a++) for (let b = a + 1; b <= hi; b++) if (b % a && ok(a, b)) out.push([a, b]);
  return out;
};

/**
 * Pots of honey that make only the longest shared sleep last, and that give nothing away:
 * dividing the second year by them, rounded any way, never lands on the sleep.
 */
export function potChoices(a, b) {
  const [g, next] = commonFactors(a, b);
  const out = [];
  for (let p = b / g; p <= 12 && p * next < b; p++) {
    const near = [p - 1, p, p + 1].flatMap((n) => [Math.floor(b / n), Math.ceil(b / n)]);
    if (!near.includes(g)) out.push(p);
  }
  // Better still when the first divisor of b the honey allows is a trap that misses a.
  const trap = out.filter((p) => factors(b).find((f) => b / f <= p) !== g);
  return trap.length ? trap : out;
}
export const potsFor = (a, b, r = () => 0) => pick(potChoices(a, b), r);

// ---------- the pools ----------
const inner = (y) => factors(y).filter((f) => f > 1 && f < y);
const TRIO = [12, 15, 16, 20, 21, 27, 28, 32, 35, 40, 42, 45];
const FUSSY = [18, 20, 24, 28, 30, 32, 40, 42, 44, 45, 50, 63, 66, 70, 75].filter((y) => inner(y).length >= 3);
// In every pair the answer is not the difference, seldom half of the first year, and the
// honey rules out the shorter shared sleeps without giving the longest one away.
const TWO_FLOWERS = [[12, 30], [14, 35], [15, 40], [16, 56], [18, 30], [18, 45], [18, 48], [21, 35], [24, 56], [25, 40], [27, 45], [30, 48], [32, 56], [40, 56]];
const SAME_PAIR = [[12, 21], [12, 30], [14, 35], [15, 40], [16, 28], [16, 40], [18, 30], [18, 45], [21, 35], [24, 40]];
// Mixed on purpose: twice the longer sleep, or half the product, is right less than half of the time.
const DUET = [[4, 6], [4, 10], [6, 8], [6, 9], [6, 10], [6, 15], [8, 10], [8, 12], [9, 12], [9, 15], [9, 24], [10, 14], [10, 15], [12, 15], [12, 20]];
// Three groups at one table, sorted by the year they first meet: 30, 36, 42, 60, 70, 72, 84, 90.
// The year is drawn first and the trio after it, so no year is the answer more often than another.
const TABLES = [
  [[6, 10, 15]],
  [[4, 6, 9]],
  [[6, 14, 21]],
  [[4, 6, 10], [4, 6, 15], [4, 10, 15], [3, 4, 10]],
  [[10, 14, 35]],
  [[8, 12, 18]],
  [[4, 6, 14], [4, 6, 21], [4, 14, 21]],
  [[6, 9, 15], [9, 10, 15]],
];
const TRIOS = TABLES.flat();
const NOTHING_SHARED = pairs(3, 12, (a, b) => gcd(a, b) === 1 && lcm(a, b) <= 72);
// Dividing the duet year by the first sleep must not be enough: it lands on a shared factor.
const PARTNER = [];
for (let a = 6; a <= 20; a++)
  for (let d = 2 * a; d <= 60; d += a) {
    const all = partners(a, d, d - 1);
    if (all.length && !all.includes(d / a) && (!all.includes(d / 2) || all.length > 1)) PARTNER.push([a, d]);
  }
// [visitor, shortest, longest, through]: chosen together so that no place in the range (lowest,
// middle, highest, nor the same among the odd numbers) is right more than about a quarter of the time.
const OWLS = [[6, 13, 18, 77], [6, 21, 33, 137], [6, 9, 21, 65], [10, 14, 18, 169], [15, 3, 7, 59], [15, 3, 6, 59], [18, 8, 16, 197], [21, 6, 9, 167], [21, 6, 10, 167], [21, 5, 9, 104], [22, 9, 12, 197], [30, 2, 10, 209], [30, 2, 11, 209], [42, 4, 9, 209], [42, 2, 9, 209], [42, 5, 9, 209], [45, 3, 6, 179], [45, 3, 7, 179]];
const NESTS = [[2, 5], [3, 5], [2, 7], [3, 7], [5, 3], [5, 2], [7, 2], [3, 2], [7, 3], [5, 7]];
const TREES = [12, 18, 20, 27, 28, 30, 42, 44, 45, 50, 52, 63, 66, 70, 75];
// Dealing the primes out left, right, left, right never works for these; most need a trade.
const BIG = [[40, 8], [72, 9], ...[[48, 8, 11], [80, 10, 14], [84, 12, 13], [90, 10, 13], [108, 12, 15], [120, 12, 14]].flatMap(([n, lo, hi]) => Array.from({ length: hi - lo + 1 }, (_, i) => [n, lo + i]))];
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
  table3: ([a, b, c]) => ({ kind: "feast", a, b, c }),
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
  three: (r) => MAKE.table3(pick(pick(TABLES, r), r)),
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
  { id: "two-flowers", lesson: "6-7", slots: ["flowers", "flowers"], first: [MAKE.flowers([18, 30], 8), MAKE.flowers([14, 35], 10)] },
  { id: "two-jobs", lesson: "6-7", slots: ["sameFeast", "sameFlowers"], first: [MAKE.feast([12, 30]), MAKE.flowers([12, 30], 9)] },
  { id: "first-duet", lesson: "6-12", slots: ["duet", "three"], first: [MAKE.feast([4, 6]), MAKE.table3([4, 6, 10])] },
  { id: "the-owl", lesson: "6-12", slots: ["partner", "owl", "owl"], first: [MAKE.partner([12, 24]), MAKE.owl([14, 5, 8, 69]), MAKE.owl([15, 3, 7, 59])] },
  { id: "too-late", lesson: "6-12", mix: 1, slots: ["apart", "overlap"], first: [MAKE.feast([4, 9]), MAKE.feast([8, 12])] },
  { id: "queens-nest", lesson: "6-13", slots: ["free", "nest", "tree"], first: [MAKE.free([2, 3]), MAKE.open([2, 5]), MAKE.tree(12)] },
  { id: "two-nests", lesson: "6-13", slots: ["share", "short", "stack"], first: [MAKE.share([108, 12]), MAKE.short(108), MAKE.stack([2, 3])] },
  { id: "missed-seam", lesson: "6-13", slots: ["queen"], first: [MAKE.queen([24, 36])] },
];

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const copy = (x) => JSON.parse(JSON.stringify(x));

/** All tasks of a level with new numbers; no two tasks of one kind repeat. */
export function generate(index, r, slots = LEVELS[index].slots) {
  const out = [];
  for (const slot of slots) {
    let t = DRAW[slot](r, out.at(-1));
    for (let i = 0; i < 40 && out.some((x) => same(x, t)); i++) t = DRAW[slot](r, out.at(-1));
    out.push(t);
  }
  return out;
}

/** The one shape of a task being worked on. */
export function setUp(w) {
  const task = w.tasks[w.at];
  w.last = null;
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

/** A task with one number changed, so the trees already split are not lost. */
function close(k, trees, ok) {
  if (k.kind === "share") {
    const list = BIG.filter(([n, limit]) => n === k.n && limit !== k.limit).map((p) => MAKE.share(p)).filter(ok);
    return list.map((t) => ({ t, keep: [0] }));
  }
  if (k.kind !== "queen") return [];
  // The tree with more work in it stays.
  const order = trees[1].length > trees[0].length ? [1, 0] : [0, 1];
  for (const i of order) {
    const mine = k.roots[i];
    const list = TWO_TREES.filter((p) => p.includes(mine)).map((p) => p[p[0] === mine ? 1 : 0]);
    const out = list.map((o) => MAKE.queen(i ? [o, mine] : [mine, o])).filter((t) => lcm(t.a, t.b) !== lcm(k.a, k.b) && ok(t));
    if (out.length) return out.map((t) => ({ t, keep: [i] }));
  }
  return [];
}

/**
 * New numbers for the task in hand, and for the one after it when that one shares them.
 * `avoid`: tasks (as JSON) whose answer this student has already seen.
 */
export function renumber(w, salt = 0, avoid = []) {
  const r = () => rand(w);
  for (let i = 0; i < salt; i++) r();
  const { slots } = w;
  const was = w.tasks[w.at];
  const ok = (t) => !same(t, was) && !avoid.includes(JSON.stringify(t)) && !w.tasks.some((x, k) => k < w.at && same(x, t));
  const near = close(was, w.trees, ok);
  const old = { trees: w.trees, nests: w.nests };
  let keep = [];
  if (near.length) {
    const p = pick(near, r);
    w.tasks[w.at] = p.t;
    keep = p.keep;
  } else {
    let t = was;
    for (let i = 0; i < 200 && !ok(t); i++) t = DRAW[slots[w.at]](r, null);
    w.tasks[w.at] = t;
  }
  if (FOLLOWS[slots[w.at + 1]]) w.tasks[w.at + 1] = DRAW[slots[w.at + 1]](r, w.tasks[w.at]);
  w.misses = 0;
  w.tries = 0;
  w.shown = 0;
  w.again = 1;
  setUp(w);
  for (const i of keep) {
    w.trees[i] = old.trees[i];
    for (const p of w.trees[i]) {
      if (p.crack) p.nest = -1;
      p.crack = 0;
    }
  }
  if (keep.length) w.nests = old.nests.map((n) => n.filter((s) => keep.includes(s.tree) && w.trees[s.tree][s.node].nest >= 0));
}

/** run 0: the authored numbers. Any other number is a seed for generate(). */
export function createWorld(index, seed = 1, run = 0) {
  const w = { level: index, run, rng: (seed * 7919 + run * 104729 + index * 31) >>> 0, at: 0, slots: [], tasks: [], misses: 0, tries: 0, again: 0, shown: 0, last: null, solved: 0, over: 0 };
  const { slots, first, mix } = LEVELS[index];
  w.slots = [...slots];
  // Multiplying is enough for one of the two tables. The first play goes from the table where it
  // works to the one where it does not; after that the order must not say which is which.
  if (run && mix && rand(w) < 0.5) w.slots.reverse();
  w.tasks = run ? generate(index, () => rand(w), w.slots) : copy(first);
  setUp(w);
  return w;
}

export const POOLS = { TRIO, FUSSY, TWO_FLOWERS, SAME_PAIR, TRIOS, DUET, NOTHING_SHARED, PARTNER, OWLS, NESTS, TREES, BIG, STACKS, TWO_TREES };
export { inner, isPrime, MAKE, sum };
