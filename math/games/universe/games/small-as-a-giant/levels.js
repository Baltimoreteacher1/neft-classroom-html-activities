// Small as a Giant — level data and world construction. No DOM.
//
// Everything here is in centimeters: x to the right, heights above the floor.
// A level is a row of rooms on one floor; each room ends at a wall (a giant's
// book) with an arch through it. The world is built from this data alone, so
// a new level is a new entry in LEVELS and nothing else.
//
//   gate.type   "latch"   bell above, plate below: exactly the target
//               "span"    a bell on a spring: any size from lo to hi
//               "plank"   Bo waits under one end of a plank with a lamp on it;
//                         Bo's tag is a fraction, decimal or percent `of` a thing
//               "bar"     a door bar the STUDENT sets, in cm, before Tuck changes
//               "mirror"  a looking-glass doorway: whoever walks through
//                         becomes `pct` percent of themselves
//   gate.rungOf the target is a rung of this ladder, named and not measured
//   pool        what this gate can ask, the authored one first; after two resets
//               the room keeps its idea and draws another:
//                 cm | [lo, hi] | rung number | {f: [n, d]} | {d: 0.35} | {p: 45}
//                 | {pcts: [carved in each thing], hi: beam, lo: handle}
//   linked      the rooms of this group take the same place in their pools, so a
//               chain of mirrors always comes out exact
//   group       rooms that share one doormat. A later room of the group has a
//               draft that carries Tuck back to it, so a wrong first size
//               really does spoil the second.
//   thing.kind  a height to borrow: Tuck becomes p% of it (the student types p)
//               "mirror"  the whole is Tuck, now
//               "pot"     `pct` is fixed; the student types the beanstalk's height
//   thing.dial  "one": the dial reads parts of one whole, a fraction or a decimal
//   thing.rungs a ladder's equal steps
//   thing.up    height of the ledge it stands on
//   thing.max   only a Tuck this small can get up there (by the thread)
//   note        what the mouse wrote about this room: always a real mix-up
//   nook        a discovery only a wrong size makes: "low" for a small Tuck
//               (a gap between the boards), "high" for a very tall one

import { makeBody } from "../../runtime/physics.js";
import { randInt } from "../../runtime/sim.js";
import { frac, num, percentFor, ratio } from "./math.js";

/** World units per centimeter: the body physics likes numbers from 10 to 1000. */
export const U = 10;
/** Tuck's own size, from the doormat. Never printed anywhere. */
export const HOME = 40;
/** Underside of the giant's shelf: the ceiling of every room. */
export const CEIL = 420;
/** Tuck's body: a little narrower and shorter than the drawing, so an exact fit never sticks. */
export const BODY_W = 0.46;
export const BODY_H = 0.975;
/** How high the opening is where a plank or a bar, and not the arch, is the test. */
export const TOP = 300;

const thing = (kind, x, cm, o = {}) => ({ kind, x, cm, up: 0, ...o });
const mirror = (x) => ({ kind: "mirror", x, up: 0 });
/** A thing with its percent carved in: the student works out the part. */
const carved = (kind, x, cm) => ({ kind, x, cm, up: 0, carved: 1 });
const pot = (x, pct) => ({ kind: "pot", x, pct, up: 0 });

export const LEVELS = [
  // ---------- 4-1: supply the percent ----------
  {
    id: "4-1-meet",
    lesson: "4-1",
    hello: "helloMeet",
    exit: 120,
    rooms: [
      { len: 175, group: 0, things: [thing("thimble", 92, 20)], gate: { type: "latch", thick: 16 }, pool: [12, 9, 14, 7] },
      {
        len: 215,
        group: 1,
        things: [thing("mug", 95, 50)],
        nook: { type: "low", x: 158, gap: 3.2, what: "parlour" },
        gate: { type: "latch", thick: 34 },
        pool: [35, 45, 30, 20, 15],
      },
      { len: 340, group: 2, things: [thing("jug", 135, 200)], gate: { type: "latch", thick: 80 }, pool: [60, 80, 120, 140, 90, 50] },
    ],
  },
  {
    id: "4-1-stretch",
    lesson: "4-1",
    hello: "helloStretch",
    exit: 170,
    rooms: [
      {
        len: 250,
        group: 0,
        things: [thing("bottle", 95, 160), thing("mug", 178, 50, { up: 28 })],
        ledges: [{ x: 148, w: 60, up: 28, look: "book" }],
        gate: { type: "span", thick: 18 },
        pool: [[6, 7], [6.3, 7.3], [6.1, 7.1]],
      },
      {
        len: 250,
        group: 0,
        things: [thing("thimble", 82, 20, { up: 14 }), thing("matchbox", 184, 50, { up: 44, max: 6.5 })],
        ledges: [
          { x: 64, w: 36, up: 14, look: "book" },
          { x: 142, w: 70, up: 44, look: "shelf" },
        ],
        ropes: [{ x: 147, up: 44, max: 6.5 }],
        gate: { type: "latch", thick: 52 },
        pool: [60, 70, 80, 90, 55, 65],
      },
      {
        len: 440,
        group: 1,
        things: [thing("jug", 140, 200), thing("bottle", 262, 125, { up: 42 })],
        ledges: [{ x: 214, w: 96, up: 42, look: "shelf" }],
        nook: { type: "high", x: 372, min: 250, what: "star" },
        gate: { type: "latch", thick: 92 },
        pool: [150, 130, 170, 110, 160, 120],
      },
    ],
  },
  {
    id: "4-1-catch",
    lesson: "4-1",
    hello: "helloRung",
    exit: 130,
    rooms: [
      {
        len: 290,
        group: 0,
        things: [thing("ladder", 95, 50, { rungs: 10 }), thing("bottle", 185, 125)],
        nook: { type: "low", x: 245, gap: 2.6, what: "parlour" },
        note: "noteRung",
        gate: { type: "latch", thick: 34, rungOf: "ladder" },
        pool: [7, 3, 9, 6],
      },
      {
        len: 340,
        group: 1,
        things: [thing("ladder", 130, 200, { rungs: 10 }), thing("mug", 245, 50)],
        gate: { type: "latch", thick: 90, rungOf: "ladder" },
        pool: [3, 7, 6, 4, 9],
      },
      {
        len: 340,
        group: 2,
        things: [thing("ladder", 110, 90, { rungs: 5 }), thing("jug", 235, 150)],
        gate: { type: "latch", thick: 54, rungOf: "ladder" },
        pool: [3, 4, 2],
      },
    ],
  },
  // ---------- 4-2: one value, three ways to write it ----------
  {
    id: "4-2-meet",
    lesson: "4-2",
    hello: "helloBo",
    exit: 130,
    rooms: [
      {
        len: 200,
        group: 0,
        things: [thing("mug", 100, 50)],
        gate: { type: "plank", of: "mug", thick: 72 },
        pool: [{ f: [3, 4] }, { f: [9, 20] }, { f: [7, 20] }, { f: [7, 10] }, { f: [1, 4] }],
      },
      {
        len: 300,
        group: 1,
        things: [thing("bottle", 105, 120), thing("mug", 195, 50)],
        nook: { type: "low", x: 250, gap: 3.6, what: "parlour" },
        gate: { type: "plank", of: "bottle", thick: 112 },
        pool: [{ d: 0.35 }, { d: 0.07 }, { d: 0.6 }, { d: 0.45 }, { d: 0.08 }],
      },
      {
        len: 380,
        group: 2,
        things: [thing("jug", 130, 200), thing("bottle", 260, 125)],
        gate: { type: "plank", of: "jug", thick: 150 },
        pool: [{ f: [3, 8] }, { f: [1, 8] }, { f: [7, 8] }, { f: [3, 20] }],
      },
    ],
  },
  {
    id: "4-2-stretch",
    lesson: "4-2",
    hello: "helloDials",
    exit: 140,
    rooms: [
      {
        len: 300,
        group: 0,
        things: [thing("bottle", 105, 120, { dial: "one" }), thing("mug", 205, 50)],
        gate: { type: "plank", of: "bottle", thick: 118 },
        pool: [{ p: 45 }, { p: 65 }, { p: 15 }, { p: 5 }],
      },
      {
        len: 380,
        group: 1,
        things: [thing("jug", 130, 200), thing("bottle", 255, 80, { dial: "one" })],
        gate: { type: "plank", of: "jug", thick: 100 },
        pool: [{ d: 0.28 }, { d: 0.32 }, { d: 0.14 }, { d: 0.07 }],
      },
      {
        len: 380,
        group: 1,
        things: [thing("mug", 105, 50), thing("bottle", 210, 125, { dial: "one" })],
        nook: { type: "high", x: 318, min: 250, what: "star" },
        gate: { type: "plank", of: "mug", thick: 110 },
        pool: [{ f: [6, 5] }, { f: [3, 2] }, { f: [7, 5] }, { f: [11, 10] }],
      },
    ],
  },
  {
    id: "4-2-catch",
    lesson: "4-2",
    hello: "helloTilt",
    exit: 110,
    rooms: [
      {
        len: 300,
        group: 0,
        things: [thing("mug", 100, 50), thing("bottle", 200, 125, { dial: "one" })],
        note: "noteFrac",
        gate: { type: "plank", of: "mug", thick: 60 },
        pool: [{ f: [3, 5] }, { f: [1, 4] }, { f: [2, 5] }, { f: [3, 10] }],
      },
      {
        len: 400,
        group: 1,
        things: [thing("jug", 130, 200), thing("mug", 265, 50, { dial: "one" })],
        note: "noteDec",
        gate: { type: "plank", of: "jug", thick: 220 },
        pool: [{ d: 0.6 }, { d: 0.3 }, { d: 0.9 }, { d: 0.7 }, { d: 0.4 }],
      },
      {
        len: 300,
        group: 2,
        things: [thing("bottle", 100, 150), thing("thimble", 190, 20, { dial: "one" })],
        nook: { type: "low", x: 250, gap: 2.4, what: "cellar" },
        note: "noteDec",
        gate: { type: "plank", of: "bottle", thick: 34 },
        pool: [{ d: 0.08 }, { d: 0.06 }, { d: 0.09 }, { d: 0.05 }],
      },
    ],
  },
  // ---------- 4-3: awkward heights, roomy bells, and a whole that moves ----------
  {
    id: "4-3-meet",
    lesson: "4-3",
    hello: "helloNear",
    exit: 110,
    rooms: [
      {
        len: 370,
        group: 0,
        things: [thing("jug", 125, 198), thing("bottle", 245, 82)],
        gate: { type: "span", thick: 90 },
        pool: [[144, 147], [83, 86], [111, 114]],
      },
      {
        len: 300,
        group: 1,
        things: [thing("clock", 100, 62), thing("boot", 195, 29)],
        nook: { type: "low", x: 252, gap: 4.6, what: "parlour" },
        gate: { type: "span", thick: 26 },
        pool: [[19.5, 20.2], [13.5, 14.3], [23.5, 24.3]],
      },
      {
        len: 340,
        group: 2,
        things: [thing("candle", 105, 48), thing("jug", 225, 202)],
        gate: { type: "span", thick: 14 },
        pool: [[7.6, 8.1], [5.7, 6.2], [12.1, 12.5]],
      },
    ],
  },
  {
    id: "4-3-mirror",
    lesson: "4-3",
    hello: "helloMirror",
    exit: 90,
    rooms: [
      {
        len: 370,
        group: 0,
        things: [thing("jug", 125, 198), thing("bottle", 245, 148)],
        gate: { type: "span", thick: 44 },
        pool: [[53, 55], [62, 64], [46, 48]],
      },
      {
        len: 310,
        group: 0,
        things: [mirror(105), thing("thimble", 190, 19, { up: 40 })],
        ledges: [{ x: 160, w: 60, up: 40, look: "book" }],
        nook: { type: "low", x: 258, gap: 5, what: "parlour" },
        gate: { type: "span", thick: 24 },
        pool: [[21.9, 22.7], [25.7, 26.5], [17.2, 18]],
      },
      {
        len: 330,
        group: 1,
        things: [thing("teapot", 120, 77), thing("matchbox", 225, 41)],
        gate: { type: "span", thick: 16 },
        pool: [[12.7, 13.3], [9, 9.6], [10.5, 11.1]],
      },
      { len: 190, group: 1, things: [mirror(70), mirror(125)], gate: { type: "span", thick: 28 }, pool: [[24, 28], [18, 21], [30, 35]] },
    ],
  },
  {
    id: "4-3-catch",
    lesson: "4-3",
    hello: "helloBack",
    exit: 130,
    rooms: [
      {
        len: 350,
        group: 0,
        linked: 1,
        things: [thing("broom", 110, 80), thing("jug", 230, 200)],
        gate: { type: "latch", thick: 64 },
        pool: [60, 75, 30, 24, 120],
      },
      {
        len: 250,
        group: 0,
        linked: 1,
        things: [mirror(85), mirror(150)],
        nook: { type: "low", x: 205, gap: 6, what: "cellar" },
        note: "noteOld",
        gate: { type: "latch", thick: 54 },
        pool: [48, 60, 24, 30, 96],
      },
      {
        len: 230,
        group: 0,
        linked: 1,
        things: [mirror(85), mirror(150)],
        note: "noteBack",
        gate: { type: "latch", thick: 64 },
        pool: [60, 75, 30, 24, 120],
      },
    ],
  },
  // ---------- 4-4: the percent is carved; the student sets the part ----------
  {
    id: "4-4-meet",
    lesson: "4-4",
    hello: "helloBar",
    exit: 130,
    rooms: [
      {
        len: 230,
        group: 0,
        things: [carved("broom", 110, 80)],
        gate: { type: "bar", thick: 52 },
        pool: [{ pcts: [35] }, { pcts: [45] }, { pcts: [15] }, { pcts: [65] }],
      },
      {
        len: 390,
        group: 1,
        things: [carved("jug", 130, 200), carved("bottle", 255, 120)],
        gate: { type: "bar", thick: 90 },
        pool: [{ pcts: [45, 30] }, { pcts: [35, 55] }, { pcts: [65, 15] }, { pcts: [85, 45] }],
      },
      {
        len: 330,
        group: 2,
        things: [carved("mug", 100, 50), carved("broom", 215, 80)],
        gate: { type: "bar", thick: 80 },
        pool: [{ pcts: [120, 45] }, { pcts: [140, 25] }, { pcts: [180, 60] }, { pcts: [170, 35] }],
      },
    ],
  },
  {
    id: "4-4-stretch",
    lesson: "4-4",
    hello: "helloBeam",
    exit: 130,
    rooms: [
      {
        len: 370,
        group: 0,
        things: [carved("clock", 120, 150), carved("broom", 245, 80)],
        gate: { type: "bar", thick: 64 },
        pool: [
          { pcts: [40, 70], hi: 58 },
          { pcts: [30, 60], hi: 46 },
          { pcts: [60, 90], hi: 80 },
          { pcts: [20, 45], hi: 33 },
        ],
      },
      {
        len: 370,
        group: 1,
        things: [carved("jug", 130, 200), carved("mug", 250, 50)],
        gate: { type: "bar", thick: 64 },
        pool: [
          { pcts: [25, 110], lo: 52 },
          { pcts: [30, 130], lo: 62 },
          { pcts: [35, 120], lo: 65 },
          { pcts: [15, 50], lo: 28 },
        ],
      },
      {
        len: 380,
        group: 2,
        things: [carved("jug", 130, 200), carved("broom", 255, 80)],
        gate: { type: "bar", thick: 64 },
        pool: [{ pcts: [25, 60] }, { pcts: [45, 75] }, { pcts: [10, 35] }, { pcts: [35, 90] }],
      },
      {
        len: 250,
        group: 2,
        things: [{ ...mirror(85), carved: 1 }, { ...mirror(160), carved: 1 }],
        gate: { type: "bar", thick: 64 },
        pool: [{ pcts: [120, 50] }, { pcts: [80, 150] }, { pcts: [125, 60] }, { pcts: [75, 140] }],
      },
    ],
  },
  {
    id: "4-4-catch",
    lesson: "4-4",
    hello: "helloRoof",
    exit: 110,
    rooms: [
      {
        len: 330,
        group: 0,
        things: [carved("broom", 110, 80), carved("mug", 220, 50)],
        note: "noteTimes",
        gate: { type: "bar", thick: 52 },
        pool: [{ pcts: [30, 90] }, { pcts: [20, 70] }, { pcts: [60, 30] }],
      },
      {
        len: 390,
        group: 1,
        things: [carved("clock", 120, 150), carved("jug", 255, 200)],
        note: "noteMinus",
        gate: { type: "bar", thick: 90 },
        pool: [{ pcts: [40, 15] }, { pcts: [20, 45] }, { pcts: [30, 35] }],
      },
      {
        len: 340,
        group: 2,
        things: [carved("clock", 120, 150), carved("bottle", 235, 125)],
        note: "noteTen",
        gate: { type: "bar", thick: 14 },
        pool: [{ pcts: [4, 8] }, { pcts: [6, 3] }, { pcts: [2, 9] }],
      },
    ],
  },
  // ---------- 4-5: supply the whole ----------
  {
    id: "4-5-meet",
    lesson: "4-5",
    hello: "helloSprout",
    exit: 130,
    rooms: [
      {
        len: 230,
        group: 0,
        things: [pot(100, 40)],
        nook: { type: "low", x: 172, gap: 5.6, what: "parlour" },
        gate: { type: "latch", thick: 54 },
        pool: [48, 36, 60, 30],
      },
      { len: 340, group: 1, things: [pot(110, 60), pot(220, 20)], gate: { type: "latch", thick: 56 }, pool: [54, 48, 66, 72] },
      { len: 370, group: 2, things: [pot(115, 30), pot(235, 75)], gate: { type: "latch", thick: 78 }, pool: [72, 90, 60, 84] },
    ],
  },
  {
    id: "4-5-stretch",
    lesson: "4-5",
    hello: "helloOver",
    exit: 130,
    rooms: [
      { len: 360, group: 0, things: [pot(110, 150), pot(225, 45)], gate: { type: "latch", thick: 92 }, pool: [90, 63, 54, 108] },
      {
        len: 330,
        group: 1,
        things: [pot(110, 15), pot(215, 125)],
        nook: { type: "low", x: 275, gap: 4, what: "cellar" },
        gate: { type: "latch", thick: 50 },
        pool: [30, 45, 36, 24],
      },
      { len: 350, group: 2, linked: 1, things: [pot(115, 30), pot(230, 75)], gate: { type: "latch", thick: 54 }, pool: [45, 60, 24, 48] },
      { len: 220, group: 2, linked: 1, things: [mirror(80), mirror(145)], gate: { type: "latch", thick: 62 }, pool: [54, 45, 42, 60] },
    ],
  },
  {
    id: "4-5-catch",
    lesson: "4-5",
    hello: "helloBean",
    exit: 150,
    wakes: true,
    rooms: [
      {
        len: 350,
        group: 0,
        things: [pot(115, 60), pot(205, 25)],
        note: "notePot",
        nook: { type: "low", x: 288, gap: 10, what: "cellar" },
        gate: { type: "latch", thick: 44 },
        pool: [42, 54, 48, 30, 24, 51],
      },
      {
        len: 400,
        group: 1,
        things: [pot(130, 120), pot(255, 45)],
        gate: { type: "latch", thick: 80 },
        pool: [90, 72, 108, 126, 63],
      },
      {
        len: 350,
        group: 2,
        things: [pot(120, 30), pot(235, 50)],
        gate: { type: "mirror", pct: 80, thick: 40 },
        pool: [260],
      },
      {
        len: 190,
        group: 2,
        things: [],
        gate: { type: "latch", thick: 52 },
        pool: [36, 24, 48, 60, 84],
      },
    ],
  },
];

/** The thing of this kind that a tag or a rung is measured from. */
const thingOf = (r, kind) => r.things.find((t) => t.kind === kind);

/** How high the way through is, in cm: the arch, or a bar or beam below it. */
export function openTo(g) {
  if (g.type === "plank") return TOP;
  if (g.type !== "bar") return num(g.hi);
  return Math.min(TOP, g.bar ? num(g.bar) : 1, g.beam ? num(g.beam) : TOP);
}

/** Move the wall to where the way through is now. */
export function fitWall(w, r) {
  const g = r.gate;
  const clear = openTo(g) * U;
  const lintel = w.solids[g.lintel];
  lintel.h = -clear - lintel.y;
  if (g.door >= 0) {
    w.solids[g.door].y = -clear;
    w.solids[g.door].h = clear;
  }
}

/** Ask entry `k` of the room's pool: the gate, its tag and any carved percents. */
export function setTarget(w, r, k) {
  const g = r.gate;
  const pick = LEVELS[w.level].rooms[r.i].pool[k];
  r.pick = k;
  if (g.type === "bar") {
    g.bar = null;
    g.beam = pick.hi ? frac(pick.hi) : null;
    g.handle = pick.lo ? frac(pick.lo) : null;
    g.lo = g.hi = frac(1);
    r.things.forEach((t, i) => (t.pct = frac(pick.pcts[i])));
  } else if (g.type === "plank") {
    const whole = thingOf(r, g.of).cm;
    const [n, d] = pick.f || [Math.round((pick.d ? pick.d * 100 : pick.p) * 100), 10000];
    g.tag = pick.f ? { form: "f", a: n, b: d } : pick.d ? { form: "d", a: pick.d } : { form: "p", a: pick.p };
    g.lo = g.hi = ratio(n * whole.n, d * whole.d);
  } else if (g.rungOf) {
    const t = thingOf(r, g.rungOf);
    g.rung = { k: pick, m: t.rungs };
    g.lo = g.hi = ratio(t.cm.n * pick, t.cm.d * t.rungs);
  } else {
    const [lo, hi] = Array.isArray(pick) ? pick : [pick, pick];
    g.lo = g.type === "mirror" ? frac(0.01) : frac(lo);
    g.hi = frac(hi);
  }
  fitWall(w, r);
}

/** A percent a student can type in full, and not 100%. */
const typeable = (p) => 10000 % p.d === 0 && Number.isInteger((p.n * 100) / p.d) && p.n !== 100 * p.d;

/** New numbers for rooms that are still shut, same ideas: any pool entry but the one showing. */
export function renumber(w, rooms) {
  const spec = LEVELS[w.level].rooms;
  const shut = rooms.filter((r) => !r.solved);
  const chain = shut.find((r) => spec[r.i].linked);
  if (chain) {
    // Halfway down a chain, only numbers that Tuck's present size can still reach.
    const fromTuck = chain.things.every((t) => t.kind === "mirror");
    const ok = [];
    spec[chain.i].pool.forEach((p, k) => {
      if (k !== chain.pick && (!fromTuck || typeable(percentFor(frac(p), w.size)))) ok.push(k);
    });
    if (ok.length) {
      const k = ok[randInt(w, 0, ok.length - 1)];
      for (const r of shut) if (spec[r.i].linked && r.group === chain.group) setTarget(w, r, k);
    }
  }
  for (const r of shut) {
    const n = spec[r.i].pool.length;
    if (spec[r.i].linked ? r.group === chain.group : n < 2) continue;
    setTarget(w, r, (r.pick + randInt(w, 1, n - 1)) % n);
  }
}

export function createWorld(level, seed) {
  const L = LEVELS[level];
  const total = L.rooms.reduce((s, r) => s + r.len + r.gate.thick, 0) + L.exit;
  const w = {
    level,
    rng: seed >>> 0,
    w: total,
    exit: total - L.exit * 0.45,
    p: makeBody(0, 0, HOME * U * BODY_W, HOME * U * BODY_H),
    size: frac(HOME),
    at: 0,
    solids: [
      { x: -400 * U, y: 0, w: (total + 800) * U, h: 200 * U, kind: "floor" },
      { x: -200 * U, y: -CEIL * U, w: 200 * U, h: CEIL * U, kind: "end" },
      { x: total * U, y: -CEIL * U, w: 200 * U, h: CEIL * U, kind: "end" },
      { x: -400 * U, y: -(CEIL + 200) * U, w: (total + 800) * U, h: 200 * U, kind: "ceiling" },
    ],
    ropes: [],
    rooms: [],
    borrow: null, // the last borrowing: what was typed, of what
    judged: "", // the size and arch already spoken for
    morph: null, // a change of size in progress
    dive: null, // a trip under the floorboards in progress
    hold: null, // a plank coming to rest on Tuck's cap
    climb: -1,
    stride: 0,
    crouch: 0,
    guided: 0,
    claim: null, // a height the student penciled on the wall: kept, never checked
    wakes: L.wakes ? 1 : 0,
    woke: 0,
    end: 0,
    done: 0,
  };
  let x = 0;
  L.rooms.forEach((spec, i) => {
    const gx = x + spec.len;
    const g = spec.gate;
    const r = {
      i,
      x0: x,
      group: spec.group,
      first: i === 0 || L.rooms[i - 1].group !== spec.group,
      rug: x + 24,
      things: spec.things.map((t) => ({
        kind: t.kind,
        x: x + t.x,
        up: t.up,
        cm: t.cm ? frac(t.cm) : null,
        pct: t.pct ? frac(t.pct) : null,
        carved: t.carved || 0,
        dial: t.dial || "",
        rungs: t.rungs || 0,
        max: t.max || 0,
        spent: 0,
        grown: null,
      })),
      nook: spec.nook ? { ...spec.nook, x: x + spec.nook.x, found: 0 } : null,
      gate: {
        type: g.type,
        x: gx,
        thick: g.thick,
        lo: null,
        hi: null,
        pct: g.pct ? frac(g.pct) : null,
        of: g.of || "",
        rungOf: g.rungOf || "",
        tag: null, // what Bo's label says
        rung: null,
        bar: null, // where the student set the door bar
        beam: null,
        handle: null,
        lintel: w.solids.length,
        door: -1,
      },
      solved: 0,
      lit: 0,
      pick: 0,
      misses: 0,
      tipped: 0, // the lamp is on the floor here
      hole: 0, // a bar went through the roof here
      resets: 0,
    };
    w.solids.push({ x: gx * U, y: -CEIL * U, w: g.thick * U, h: 0, kind: "wall" });
    if (g.type !== "mirror") {
      r.gate.door = w.solids.length;
      w.solids.push({ x: (gx + g.thick - 2) * U, y: 0, w: 2 * U, h: 0, kind: "door", open: 0 });
    }
    for (const l of spec.ledges || [])
      w.solids.push({
        x: (x + l.x) * U,
        y: -l.up * U,
        w: l.w * U,
        h: 2 * U,
        kind: "ledge",
        oneWay: 1,
        look: l.look,
      });
    for (const o of spec.ropes || []) w.ropes.push({ x: x + o.x, up: o.up, max: o.max });
    setTarget(w, r, 0);
    w.rooms.push(r);
    x = gx + g.thick;
  });
  w.p.x = 40 * U - w.p.w / 2;
  w.p.y = -w.p.h;
  w.p.ground = 1;
  return w;
}

