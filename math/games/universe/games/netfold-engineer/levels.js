// NetFold Engineer — the workshop benches. No DOM.
//
// Each room is a workbench under a lit display. A choice made at the bench is
// carried out in 3D by the simulation, tick by tick (so the Time Machine can
// rewind a fold halfway):
//
//   net      add squares to finish a net; it folds on its own hinges
//   netarea  the cardboard of a box's net: it is painted, then folded
//   wrap     paper of a chosen area: a prism, a pyramid, a tent roof, an open
//            tray or a triangular prism is wrapped face by face
//   fill     name the volume; that many cubes are packed
//   edge     name the missing height; the walls are built and the order packed
//   design   a box for the cubes with the least cardboard
//   shelf    a box of a given volume that fits the shelf (more than one works)
//   paper    a box that uses a fixed sheet of paper exactly (more than one works)
//   tent     a square pyramid that uses a fixed sheet exactly (more than one works)
//
// The first three levels are the original game (they alone count toward the
// grade); every other level is marked `extra` in the game's definition.

import { makeBody } from "../../runtime/physics.js";
import { generate, orderFor, SHEET } from "./math.js";

export const FLOOR = 520;
export const ROOM = 1000;

/** The net bench's grid is GRID × GRID squares; a crate has FACES of them. */
export const GRID = SHEET[0];
export const FACES = 6;

const net = (start, more) => ({ kind: "net", lesson: "5-6", start, ...more });
const wrap = (lesson, solid, more) => ({ kind: "wrap", lesson, solid, ...more });
const prism = (l, w, h, lesson = "5-7") => wrap(lesson, "prism", { l, w, h });
const fill = (lesson, l, w, h, cube = 1) => ({ kind: "fill", lesson, l, w, h, cube });

export const LEVELS = [
  {
    id: "net-lab",
    lesson: "5-6",
    // Each bench starts a net; the student adds the last squares. Any net that closes counts.
    rooms: [
      net([[0, 2], [1, 2], [2, 2], [3, 2]]),
      net([[1, 1], [2, 1], [3, 1], [2, 2]]),
      net([[1, 1], [2, 1], [2, 2], [3, 2]]),
    ],
  },
  {
    id: "wrap-lab",
    lesson: "5-7",
    rooms: [
      prism(4, 3, 2),
      prism(5, 5, 2),
      wrap("5-8", "pyramid", { b: 6, s: 5, h: 4 }),
    ],
  },
  {
    id: "packing",
    lesson: "5-5",
    rooms: [
      fill("5-5", 4, 3, 2),
      fill("5-10", 1.5, 2, 3, 0.5),
      { kind: "design", lesson: "5-7", cubes: 24 },
    ],
  },

  // ---------- 5-6: nets ----------
  {
    id: "offcut",
    lesson: "5-6",
    // The twist: an off-cut sheet with knot holes. The net must close AND miss every hole.
    rooms: [
      net([[2, 2]], {
        sheet: [6, 5],
        holes: [[1, 1], [3, 1], [1, 3], [4, 3], [0, 2], [2, 4], [4, 0], [5, 2]],
      }),
      net([[1, 2]], {
        sheet: [6, 5],
        holes: [[0, 1], [2, 1], [3, 3], [1, 0], [4, 1], [2, 4], [5, 3], [0, 3], [4, 4]],
      }),
    ],
  },
  {
    id: "six-faces",
    lesson: "5-6",
    rooms: [
      { kind: "netarea", lesson: "5-6", l: 5, w: 3, h: 2 },
      { kind: "netarea", lesson: "5-6", l: 6, w: 4, h: 3 },
    ],
  },

  // ---------- 5-7: surface area of prisms ----------
  {
    id: "paper-roll",
    lesson: "5-7",
    rooms: [
      wrap("5-7", "tri", { a: 3, b: 4, c: 5, len: 6 }),
      { kind: "paper", lesson: "5-7", area: 64 },
    ],
  },
  {
    id: "lid-trap",
    lesson: "5-7",
    rooms: [
      prism(8, 2, 2),
      wrap("5-7", "open", { l: 5, w: 4, h: 3 }),
      prism(9, 7, 2),
    ],
  },

  // ---------- 5-8: surface area of pyramids ----------
  {
    id: "first-tent",
    lesson: "5-8",
    rooms: [
      wrap("5-8", "pyramid", { b: 8, s: 5, h: 3 }),
      wrap("5-8", "pyramid", { b: 10, s: 13, h: 12 }),
    ],
  },
  {
    id: "tent-maker",
    lesson: "5-8",
    rooms: [
      wrap("5-8", "roof", { b: 6, s: 7 }),
      { kind: "tent", lesson: "5-8", area: 96 },
    ],
  },
  {
    id: "tent-floor",
    lesson: "5-8",
    // The paper goes up the sides first: a forgotten base is a bare floor.
    rooms: [
      wrap("5-8", "pyramid", { b: 12, s: 10, h: 8, floorLast: true }),
      wrap("5-8", "pyramid", { b: 16, s: 10, h: 6, floorLast: true }),
    ],
  },

  // ---------- 5-5: volume with whole edges ----------
  {
    id: "tall-order",
    lesson: "5-5",
    rooms: [
      { kind: "edge", lesson: "5-5", l: 5, w: 4, cube: 1, vol: 60 },
      { kind: "shelf", lesson: "5-5", vol: 36, max: 6, step: 1 },
    ],
  },
  {
    id: "all-layers",
    lesson: "5-5",
    // The twist: a timber post already stands in the crate and takes room in every layer it reaches.
    rooms: [
      { ...fill("5-5", 6, 4, 3), block: [2, 2, 2] },
      { ...fill("5-5", 5, 3, 4), block: [1, 2, 4] },
    ],
  },

  // ---------- 5-10: volume with fractional edges ----------
  {
    id: "half-cubes",
    lesson: "5-10",
    // Two numbers: how many little cubes, and how much space they take.
    rooms: [
      { ...fill("5-10", 2.5, 2, 1, 0.5), count: true },
      { ...fill("5-10", 3, 1.5, 2, 0.5), count: true },
    ],
  },
  {
    id: "half-height",
    lesson: "5-10",
    rooms: [
      { kind: "edge", lesson: "5-10", l: 2.5, w: 2, cube: 0.5, vol: 7.5 },
      { kind: "shelf", lesson: "5-10", vol: 4.5, max: 3, step: 0.5 },
    ],
  },
  {
    id: "no-rounding",
    lesson: "5-10",
    // The crate is packed as if every edge were rounded down; the student says what is left to fill.
    rooms: [
      { ...fill("5-10", 2.5, 1.5, 2, 0.5), core: true },
      { ...fill("5-10", 3.5, 2.5, 1.5, 0.5), core: true },
    ],
  },
];

/** The squares a net bench starts with. Older saves did not keep them in the world. */
export const startOf = (w, r) => r.start ?? LEVELS[w.level].rooms[r.i].start;

/**
 * `run` 0 is the authored level; any other number seeds a fresh set of orders.
 * `spent[k]` counts the orders missed at bench k: it opens on the next one.
 */
export function createWorld(index, seed, run = 0, spent = []) {
  const L = LEVELS[index];
  const data = run ? generate(L.rooms, run) : L.rooms;
  const solids = [{ x: 0, y: FLOOR, w: data.length * ROOM + 400, h: 200, kind: "floor" }];
  const rooms = data.map((base, i) => {
    const order = spent[i] | 0;
    const r = order ? orderFor(L.rooms, index, run, i, order) : base;
    const x0 = i * ROOM;
    const gate = solids.length;
    solids.push({ x: x0 + 960, y: 120, w: 26, h: FLOOR - 120, kind: "gate", open: 0 });
    return {
      ...JSON.parse(JSON.stringify(r)),
      i,
      x0,
      bench: x0 + 300,
      gate,
      job: null,
      done: 0,
      tries: 0,
      misses: 0,
      order,
      found: [],
    };
  });
  return {
    rng: seed >>> 0 || 1,
    tick: 0,
    level: index,
    run,
    w: data.length * ROOM + 400,
    h: 620,
    p: makeBody(70, FLOOR - 40),
    rooms,
    solids,
    exit: { x: data.length * ROOM + 160, y: FLOOR - 140, w: 120, h: 140 },
    checkpoints: rooms.map((r) => ({ id: `cp${r.i}`, x: r.x0 + 40, y: FLOOR, hit: 0 })),
    done: 0,
  };
}
