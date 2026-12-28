// Ratio Rush — the line and its signals. No DOM.
//
// Distances along the line are in miles, one mile is MI pixels. The train
// drives from signal to signal; each signal is one act (acts.js). Every signal
// holds twelve sets of numbers, and `dealt` says how many have been shown, so a
// miss, a reload, a restart or a rewind always meets numbers not yet answered.
// The first three ids and their order are the save format: new levels go at
// the end.

import { ACTS } from "./acts.js";

export const MI = 80;
export const RAIL = 420;
export const UPPER = 292;
export const LOWER = 510;
export const TICKS_PER_MIN = 60;

const level = (id, lesson, sky, acts) => ({
  id,
  lesson,
  sky,
  stops: acts.map(([kind, variant], i) => ({
    id: `${id[0]}${i + 1}`,
    kind,
    variant,
    // 2.5 miles of run-up, then a signal every 11 miles.
    x: 3.5 + i * 11,
    span: ACTS[kind].span,
  })),
  len: 38,
  exit: 37,
});

export const LEVELS = [
  level("coupling-run", "3-3", "dusk", [["couple", 0], ["couple", 1], ["couple", 2]]),
  level("junction-run", "3-5", "noon", [["junction", 0], ["junction", 1], ["junction", 2]]),
  level("charge-line", "3-8", "night", [["depot", 0], ["depot", 1], ["depot", 2]]),
  level("freight-yard", "3-1", "dawn", [["yard", 0], ["yard", 1], ["yard", 2]]),
  level("fuel-dock", "3-2", "noon", [["market", 0], ["bridge", 0], ["coal", 0]]),
  level("signal-tower", "3-4", "night", [["graph", 0], ["graph", 1], ["graph", 2]]),
  level("sorting-yard", "3-9", "dawn", [["check", 0], ["missing", 0], ["pairs", 0]]),
];
// Stop ids must be unique inside a level and short enough to read in the save.

function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The twelve sets of numbers one signal can deal, for one seed. */
export function poolFor(seed, index, i) {
  const s = LEVELS[index].stops[i];
  return ACTS[s.kind].pool(s.variant, random(Math.imul(seed + 7, 2654435761) + index * 131 + i * 17));
}

/** The key a signal's deal count is saved under. */
export const dealKey = (index, stopId) => `${LEVELS[index].id}:${stopId}`;

/** Build the world for a level. `dealt` is the save's count per signal. */
export function createWorld(index, seed, dealt = {}) {
  const L = LEVELS[index];
  return {
    rng: seed >>> 0 || 1,
    seed: seed >>> 0 || 1,
    tick: 0,
    level: index,
    len: L.len,
    sky: L.sky,
    exit: L.exit,
    done: 0,
    train: { x: 1, v: 0, mode: "drive" },
    stops: L.stops.map((s, i) => {
      const n = dealt[dealKey(index, s.id)] | 0;
      const pool = poolFor(seed >>> 0 || 1, index, i);
      return { ...s, i, n, form: pool[n % pool.length], done: 0, misses: 0, tries: 0, last: null };
    }),
    run: null,
  };
}
