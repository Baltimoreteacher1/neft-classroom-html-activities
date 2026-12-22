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

/** Pots so that only the longest shared sleep reaches the second flower. */
export function potsFor(a, b, r = () => 0) {
  const [g, next] = commonFactors(a, b);
  const need = b / g;
  const spoil = next ? b / next : need + 3;
  // Anywhere up to what the next sleep would eat, so the pots do not give the sleep away.
  const top = Math.min(spoil - 1, Math.max(need, 9));
  return need + Math.floor(r() * (top - need + 1));
}

// ---------- the pools ----------
const inner = (y) => factors(y).filter((f) => f > 1 && f < y);
const TRIO = [12, 15, 16, 20, 21, 27, 28, 32, 35, 40, 42, 45];
const FUSSY = [18, 20, 24, 28, 30, 32, 40, 42, 44, 45, 50, 63, 66, 70, 75].filter((y) => inner(y).length >= 3);
const TWO_FLOWERS = pairs(8, 48, (a, b) => {
  const g = gcd(a, b);
  return g >= 4 && b / g <= 8 && b - a !== g;
});
// Never a pair whose difference is the answer: subtracting is not finding a common factor.
const SAME_PAIR = [[6, 10], [10, 35], [6, 15], [6, 16], [8, 18], [8, 20], [9, 15], [9, 24], [10, 14], [10, 16], [10, 25], [12, 20], [12, 28], [12, 30], [14, 35], [15, 25]];
// Mixed on purpose: twice the longer sleep, or half the product, is right less than half of the time.
const DUET = [[4, 6], [4, 10], [6, 8], [6, 9], [6, 10], [6, 15], [8, 10], [8, 12], [9, 12], [9, 15], [9, 24], [10, 14], [10, 15], [12, 15], [12, 20]];
const NOTHING_SHARED = pairs(3, 12, (a, b) => gcd(a, b) === 1 && lcm(a, b) <= 72);
// Dividing the duet year by the first sleep must not be enough: it lands on a shared factor.
const PARTNER = [];
for (let a = 6; a <= 20; a++)
  for (let d = 2 * a; d <= 60; d += a) {
    const all = partners(a, d, d - 1);
    if (all.length && !all.includes(d / a) && (!all.includes(d / 2) || all.length > 1)) PARTNER.push([a, d]);
  }
// [visitor, shortest, longest, through]: chosen together so that no simple rule (the lowest
// odd number, the longest nap, one next to the owl's) is right even half of the time.
const OWLS = [
  [6, 9, 15, 65], [10, 10, 15, 109], [10, 4, 9, 69], [14, 6, 11, 125], [14, 4, 9, 69], [14, 7, 13, 125], [14, 5, 9, 69],
  [15, 5, 10, 104], [15, 3, 9, 59], [15, 4, 10, 59], [15, 5, 9, 104], [21, 3, 7, 83], [21, 3, 9, 83], [21, 5, 9, 104],
];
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
  { id: "two-flowers", lesson: "6-7", slots: ["flowers", "flowers"], first: [MAKE.flowers([18, 30], 7), MAKE.flowers([20, 32], 9)] },
  { id: "two-jobs", lesson: "6-7", slots: ["sameFeast", "sameFlowers"], first: [MAKE.feast([9, 15]), MAKE.flowers([9, 15], 7)] },
  { id: "first-duet", lesson: "6-12", slots: ["duet", "duet"], first: [MAKE.feast([4, 6]), MAKE.feast([6, 10])] },
  { id: "the-owl", lesson: "6-12", slots: ["partner", "owl", "owl"], first: [MAKE.partner([12, 24]), MAKE.owl([10, 4, 9, 69]), MAKE.owl([15, 3, 7, 59])] },
  { id: "too-late", lesson: "6-12", slots: ["apart", "overlap"], first: [MAKE.feast([4, 9]), MAKE.feast([8, 12])] },
  { id: "queens-nest", lesson: "6-13", slots: ["free", "nest", "tree"], first: [MAKE.free([2, 3]), MAKE.open([2, 5]), MAKE.tree(12)] },
  { id: "two-nests", lesson: "6-13", slots: ["share", "short", "stack"], first: [MAKE.share([108, 12]), MAKE.short(108), MAKE.stack([2, 3])] },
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
  const { slots } = LEVELS[w.level];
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
  const w = { level: index, run, rng: (seed * 7919 + run * 104729 + index * 31) >>> 0, at: 0, tasks: [], misses: 0, tries: 0, again: 0, shown: 0, last: null, solved: 0, over: 0 };
  w.tasks = run ? generate(index, () => rand(w)) : copy(LEVELS[index].first);
  setUp(w);
  return w;
}

export const POOLS = { TRIO, FUSSY, TWO_FLOWERS, SAME_PAIR, DUET, NOTHING_SHARED, PARTNER, OWLS, NESTS, TREES, BIG, STACKS, TWO_TREES };
export { inner, isPrime, MAKE, sum };
