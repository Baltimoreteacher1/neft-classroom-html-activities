// Power Plant — fresh numbers. A miss deals the machine that missed a new
// target (the core: a new load). Deal 0 is the authored number in levels.js, so
// a save from before deals existed means exactly what it meant. Pure functions.

import { clamps, evaluate, leftToRight, power } from "./math.js";

/** Small deterministic generator. */
export function dice(seed) {
  let s = seed >>> 0 || 1;
  return (n) => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s % n;
  };
}

const hash = (text) => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
};

/** Each exponent 2..5 three times, so no one exponent is a good standing guess. */
const COLD = [
  [3, 2], [4, 2], [5, 2],
  [3, 3], [4, 3], [5, 3],
  [2, 4], [3, 4], [4, 4],
  [2, 5], [3, 5], [10, 5],
].map(([b, e]) => ({ target: power(b, e), bases: [b] }));

const pair = (target, bases) => ({ target, bases });

/** Targets of one feed of the twin door (the door needs twice this). Two bases make each. */
const TWIN = [pair(64, [2, 4]), pair(81, [3, 9]), pair(16, [2, 4]), pair(9, [3, 9]), pair(625, [5, 25]), pair(4, [2, 4])];

/** Coil Budget's two flexible reactors. */
const WIDE = [
  pair(64, [2, 4, 8]),
  pair(81, [3, 9]),
  pair(729, [3, 9]),
  pair(16, [2, 4]),
  pair(625, [5, 25]),
  pair(256, [4, 16]),
];
/** Coil Budget's one-base reactor: the coils it needs differ from deal to deal. */
const NARROW = [pair(32, [2]), pair(27, [3]), pair(64, [2]), pair(256, [4]), pair(125, [5]), pair(81, [3])];

const POOLS = {
  "cold-start": { r1: COLD, r3: TWIN },
  "coil-budget": { r1: WIDE, r2: WIDE, r3: NARROW },
};

/** The nth power deal (n >= 1): a walk through the pool that never repeats twice running. */
function powerDeal(pool, authored, n, seed) {
  const start = (seed >>> 0) % pool.length;
  let prev = authored;
  let out = null;
  for (let i = 0, k = 0; k < n; i++) {
    const next = pool[(start + i) % pool.length];
    if (next.target === prev) continue;
    prev = next.target;
    out = next;
    k++;
  }
  return out;
}

/** Placements a student can make that differ: no clamp, and every clamp short of the whole. */
export const placements = (tokens) => [null, ...clamps(tokens)];

/** The different numbers the placements can make, in placement order. */
export const outcomes = (tokens) => [
  ...new Set(placements(tokens).map((g) => evaluate(tokens, g).value)),
];

const SHAPES = {
  // Sequencer 1: two products and a sum, no powers.
  s1: (r) => [2 + r(4), "×", 2 + r(4), "+", 2 + r(4), "×", 2 + r(4)],
  // Sequencer 3: a power in the middle of it.
  s3: (r) => [2 + r(4), "+", 2 + r(4), "×", 2 + r(3), "^", 2],
};

/**
 * A sequencer deal. The target is drawn evenly from the different numbers the
 * placements can make (one of them needs no clamp), so no standing placement pays.
 */
export function opsDeal(id, n, seed) {
  const r = dice(hash(`${id}:${n}`) ^ seed);
  const shape = SHAPES[id];
  const want = r(60);
  for (let i = 0; i < 4000; i++) {
    const tokens = shape(r);
    const all = outcomes(tokens);
    const target = all[want % all.length];
    if (all.length >= 4 && target >= 2 && target <= 200) return { tokens, target };
  }
  return null;
}

/**
 * A core load: three powers whose A + B × C fits the coil budget, and reads
 * differently left to right.
 */
export function coreDeal(n, seed, avoid = 0) {
  const r = dice(hash(`core:${n}`) ^ seed);
  for (let i = 0; i < 500; i++) {
    const a = power([2, 3][r(2)], 1 + r(3));
    const b = power([2, 5][r(2)], 1 + r(2));
    const c = power([2, 3, 4][r(3)], 1 + r(2));
    const load = a + b * c;
    if (load < 14 || load > 160 || load === avoid || (a + b) * c === load) continue;
    return load;
  }
  return 40;
}

/** Every number a level deals, as the deal action carries it. */
export function dealt(levelId, machine, n, seed) {
  if (!n) return null;
  if (machine.kind === "ops") return SHAPES[machine.id] ? opsDeal(machine.id, n, seed) : null;
  const id = machine.id === "r4" ? "r3" : machine.id;
  const pool = POOLS[levelId]?.[id];
  return pool ? powerDeal(pool, machine.authored ?? machine.target, n, hash(`${levelId}:${id}`) ^ seed) : null;
}

export { leftToRight };
