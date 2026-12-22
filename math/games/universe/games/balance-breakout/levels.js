// Balance Breakout — level data and world construction. No DOM.
//
// Each level is a row of vault rooms. A room holds one great balance whose two
// pans ARE the two sides of an equation, with a mystery crate (weight x). The
// vault door at the end of the room is locked by the beam.
//
//   mode "keypad"   (8-1) make the beam level with blocks from the racks,
//                   then key in the value of x that makes the equation true.
//                   `xs` lists the crate's weight and its replacements: three
//                   wrong keys and the vault swaps the crate, so running
//                   through the numbers does not open the door
//   mode "isolate"  (8-2, 8-3) the door only listens when the crate stands
//                   ALONE on a level beam: transform the equation with the
//                   room's tools until x is by itself, then key in x
//   mode "make"     the Lockmaker twist: the crate's weight is stamped on it,
//                   and the student builds an equation that weight solves
//   mode "forge"    (8-1) the words of a clue, built into an equation on the
//                   Clue Forge; the hidden crate tests whether it says the clue
//
// Tools (machines in the room, each with a console):
//   crane    the Twin Crane: lifts a block of the typed weight off BOTH pans,
//            or lowers one onto both; where `balloons`, it can also tie a
//            balloon of that size onto both
//   changer  splits one block into the two typed parts (they must add up to it)
//   divider  sorts both pans into k equal groups and keeps one; the student
//            types k and the weight of one group
//   doubler  the multiplier: k copies of both pans; the student types k and the
//            new weight (the id stays "doubler" so saved games keep working)
//   maker    the Lockmaker bench ("make" rooms)
//   forge    the Clue Forge ("forge" rooms)
// Every room can be solved from every state its tools can reach, and any room can be reset.

import { makeBody } from "../../runtime/physics.js";
import { generate } from "./math.js";

export const FLOOR = 520;
export const ROOM = 980;
const floor = (x, w) => ({ x, y: FLOOR, w, h: 200, kind: "floor" });
const ledge = (x, y, w) => ({ x, y, w, h: 16, kind: "ledge", oneWay: 1 });
const X = () => ({ k: "x" });
const W = (v) => ({ k: "w", v });
const B = (v) => ({ k: "b", v });
const HALF = () => ({ k: "half" });
const THIRD = () => ({ k: "part", n: 1, d: 3 });

/** A room at index i of a level: geometry is relative to its left edge. */
function room(i, o) {
  const x0 = i * ROOM;
  return {
    x0,
    bx: x0 + 470,
    ...o,
    racks: (o.racks || []).map((r) => ({ ...r, x: x0 + r.x })),
    ledges: (o.ledges || []).map((l) => ({ ...l, x: x0 + l.x })),
  };
}

const SOLVE_8_2 = ["crane", "changer"];
const SOLVE_8_3 = ["crane", "changer", "divider", "doubler"];
const iso = (i, x, left, right, tools, more) => room(i, { mode: "isolate", x, left, right, racks: [], tools, ...more });
const lock = (i, xs, ops) => room(i, { mode: "make", x: xs[0], xs, ops, left: [], right: [], racks: [], tools: ["maker"] });
const forge = (i, clues, x) => room(i, { mode: "forge", x, clues, left: [], right: [], racks: [], tools: ["forge"] });
const clue = (say, op, n, total) => ({ say, op, n, total });

// Saved games store a level by its place in this list: new levels go at the END.
export const LEVELS = [
  {
    id: "counterweight",
    lesson: "8-1",
    rooms: [
      room(0, {
        mode: "keypad",
        x: 6,
        xs: [6, 8, 4, 7],
        left: [X()],
        right: [],
        racks: [
          { x: 180, y: 435, items: [W(1), W(2)] },
          { x: 780, y: FLOOR, items: [W(3), W(5)] },
        ],
        ledges: [{ x: 110, y: 435, w: 160 }],
        tools: [],
      }),
      room(1, {
        mode: "keypad",
        x: 5,
        xs: [5, 8, 3, 9],
        left: [X(), W(2)],
        right: [],
        racks: [
          { x: 160, y: 380, items: [W(3), W(4)] },
          { x: 800, y: FLOOR, items: [W(1), W(6)] },
        ],
        ledges: [
          { x: 60, y: 440, w: 120 },
          { x: 120, y: 380, w: 140 },
        ],
        tools: [],
      }),
    ],
  },
  {
    id: "twin-crane",
    lesson: "8-2",
    rooms: [
      iso(0, 5, [X(), W(3)], [W(8)], SOLVE_8_2),
      iso(1, 9, [X(), W(4)], [W(3), W(10)], SOLVE_8_2),
      iso(2, 8, [X(), B(2)], [W(6)], SOLVE_8_2),
    ],
  },
  {
    id: "splitter",
    lesson: "8-3",
    rooms: [
      iso(0, 4, [X(), X(), X()], [W(12)], SOLVE_8_3),
      iso(1, 10, [HALF()], [W(5)], SOLVE_8_3),
      iso(2, 4, [X(), X(), W(1)], [W(9)], SOLVE_8_3),
    ],
  },
  // ---------- added levels: more to play, never more to owe ----------
  {
    id: "lockmaker",
    lesson: "8-1",
    extra: true,
    rooms: [lock(0, [6, 9, 4], ["+", "-", "*", "/"]), lock(1, [8, 12, 10], ["+", "-", "*", "/"])],
  },
  {
    id: "clue-forge",
    lesson: "8-1",
    extra: true,
    rooms: [
      forge(0, [clue("clueDecreased", "-", 8, 5), clue("clueLess", "-", 6, 7), clue("clueTaken", "-", 9, 2)], 13),
      forge(1, [clue("clueDivided", "/", 4, 6), clue("clueDivided", "/", 3, 5), clue("clueDivided", "/", 2, 9)], 24),
      forge(2, [clue("clueLess", "-", 5, 9), clue("clueDecreased", "-", 7, 4), clue("clueTaken", "-", 4, 8)], 14),
    ],
  },
  {
    id: "far-side",
    lesson: "8-2",
    extra: true,
    rooms: [
      iso(0, 8, [W(14)], [X(), W(6)], SOLVE_8_2, { balloons: 1 }),
      lock(1, [9, 7, 11], ["+", "-"]),
      iso(2, 6, [X(), W(7)], [W(4), W(9)], SOLVE_8_2, { balloons: 1 }),
    ],
  },
  {
    id: "backfire",
    lesson: "8-2",
    extra: true,
    rooms: [
      iso(0, 13, [X(), B(4)], [W(9)], SOLVE_8_2, { balloons: 1 }),
      iso(1, 8, [X(), W(6)], [W(14)], SOLVE_8_2, { balloons: 1 }),
      iso(2, 12, [X(), B(5)], [W(3), W(4)], SOLVE_8_2, { balloons: 1 }),
    ],
  },
  {
    id: "press-room",
    lesson: "8-3",
    extra: true,
    rooms: [
      iso(0, 5, [X(), X(), X(), X()], [W(20)], SOLVE_8_3, { fine: 1 }),
      lock(1, [6, 8, 10], ["*", "/"]),
      iso(2, 12, [{ k: "part", n: 1, d: 4 }], [W(3)], SOLVE_8_3, { fine: 1 }),
    ],
  },
  {
    id: "overload",
    lesson: "8-3",
    extra: true,
    rooms: [
      iso(0, 18, [THIRD()], [W(6)], SOLVE_8_3, { fine: 1, big: 1 }),
      iso(1, 5, [X(), X(), X(), X()], [W(20)], SOLVE_8_3, { fine: 1, big: 1 }),
      iso(2, 14, [HALF()], [W(7)], SOLVE_8_3, { fine: 1, big: 1 }),
    ],
  },
];

/** Machine positions inside a room, relative to its balance. */
export const TOOL_DX = { crane: 0, changer: -300, divider: 290, doubler: 390, maker: -270, forge: -270 };
export const PAN_DX = 150;
export const DOOR_DX = 470;

const copy = (items) => items.map((it) => ({ ...it }));
const copyRacks = (racks) => racks.map((k) => ({ x: k.x, y: k.y, items: copy(k.items) }));

/** The rooms of a level: the authored ones (run 0) or a fresh set of numbers on the same floor plan. */
export function roomsFor(index, run = 0) {
  const L = LEVELS[index];
  if (!run) return L.rooms;
  const fresh = generate(L.id, run);
  return L.rooms.map((r, i) => {
    const f = fresh[i];
    return {
      ...r,
      ...f,
      racks: f.rackItems ? r.racks.map((k, j) => ({ ...k, items: f.rackItems[j] })) : r.racks,
    };
  });
}

/** `run` 0 is the authored level; any other number is a fresh set from generate(). */
export function createWorld(index, seed, run = 0) {
  const list = roomsFor(index, run);
  const solids = [];
  const n = list.length;
  solids.push(floor(0, n * ROOM + 300));
  const rooms = list.map((r, i) => {
    for (const l of r.ledges) solids.push(ledge(l.x, l.y, l.w));
    const gate = solids.length;
    solids.push({ x: r.bx + DOOR_DX, y: 120, w: 26, h: FLOOR - 120, kind: "gate", open: 0 });
    return {
      i,
      x0: r.x0,
      bx: r.bx,
      mode: r.mode,
      x: r.x,
      left: copy(r.left),
      right: copy(r.right),
      racks: copyRacks(r.racks),
      tools: r.tools.slice(),
      /** how the room was built, so it can always be put back */
      init: {
        left: copy(r.left),
        right: copy(r.right),
        racks: copyRacks(r.racks),
        xs: r.xs ? r.xs.slice() : null,
        clues: r.clues ? r.clues.map((c) => ({ ...c })) : null,
      },
      ops: r.ops || null,
      clue: r.clues ? { ...r.clues[0] } : null,
      /** the sentence the student forged, when the pans cannot write it themselves */
      text: "",
      built: 0,
      /** the machine moves made here, stamped over the door once it opens */
      trail: [],
      fine: r.fine || 0,
      big: r.big || 0,
      balloons: r.balloons || 0,
      gate,
      solved: 0,
      alone: 0, // 1 while the crate stands alone on a level beam
      misses: 0, // opens the hints
      wrong: 0, // wrong tries since the crate was last swapped
      crate: 0, // index into the authored xs or clues
      angle: 0,
      av: 0,
    };
  });
  return {
    rng: seed >>> 0 || 1,
    tick: 0,
    level: index,
    run,
    w: n * ROOM + 300,
    h: 620,
    p: makeBody(60, FLOOR - 40),
    safe: { x: 60, y: FLOOR - 40 },
    carry: null,
    rooms,
    solids,
    exit: { x: n * ROOM + 120, y: FLOOR - 140, w: 120, h: 140 },
    checkpoints: rooms.map((r) => ({ id: `cp${r.i}`, x: r.x0 + 40, y: FLOOR, hit: 0 })),
    done: 0,
  };
}
