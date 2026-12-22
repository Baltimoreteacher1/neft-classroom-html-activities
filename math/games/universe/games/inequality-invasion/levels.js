// Inequality Invasion — the valley and its missions. No DOM.
//
// Glimmers (gentle light creatures, each carrying a number) drift along a path
// toward a lantern garden. The student's gate holds a rule; a glimmer the rule
// accepts goes on, any other is guided down to the stream. What happens next is
// up to the situation, not the rule: past the gate stands a real machine (a
// bridge with a limit, a flower door, a scale) that holds or gives way by its own
// arithmetic. A room is won when every glimmer ends where it belongs.
//
// Four lessons, three levels each: meet it, stretch it, catch the mistake.
//   8-4  situations: the limit has something on it already, so the boundary has to be worked out
//   8-5  graphs: place the circle, open or close it, choose the side to shade
//   8-6  the sign holds a longer inequality, and its numbers are things on the path
//   8-7  one number or many: an equation, an inequality, or two limits at once
//
// THE TWIST (from pollen-path on): the gate can stand before or after a thing on
// the path. x ≤ 8 before the pool and 2x ≤ 16 after it are the same garden, so the
// student decides where to stop undoing. Both are right; the world shows the difference.
//
// Every wave carries the boundary itself AND a decimal right next to it, so
// x < 9 is visibly not "at most 8". Only a count of whole lanterns stays whole.

import { makeBody } from "../../runtime/physics.js";
import { generate, MODELS, signRoom, sortRoom, storyRoom, waveFor } from "./math.js";

export const FLOOR = 520;
export const PATH_Y = 392;
export const ROOM = 1240;
/** Where things stand in a room, from its left edge. */
export const AT = {
  lever: 90,
  start: 40,
  posts: [260, 480],
  ops: [370, 590],
  one: [760],
  two: [700, 880],
  garden: 965,
  tree: 1060,
  gate: 1208,
};
export const machinesOf = (r) => (r.tests.length > 1 ? AT.two : AT.one);

const rooms = (id, list) =>
  list.map(([r, wave], i) => ({ ...r, wave: wave || waveFor(r, id * 10 + i, id % 3 === 2) }));
const graph = { face: "graph" };
const eq = { syms: MODELS };

export const LEVELS = [
  {
    id: "first-light",
    lesson: "8-4",
    rooms: rooms(0, [
      [storyRoom([["atMost", 20, 12]]), [3, 7, 8, 9, 8.5, 5]],
      [storyRoom([["moreThan", 10, 6]]), [2, 4, 5, 9, 4.5, 6]],
      [storyRoom([["atLeast", 15, 5]]), [10, 9, 11, 14, 6, 9.5]],
    ]),
  },
  {
    id: "pollen-path",
    lesson: "8-4",
    rooms: rooms(1, [
      [storyRoom([["atMost", 20, 5]], { ops: [{ op: "+", n: 3 }], posts: 2 })],
      [storyRoom([["moreThan", 14, 4]], { ops: [{ op: "+", n: 2 }], posts: 2 })],
      [storyRoom([["lessThan", 12, 5]], { whole: 1 })],
    ]),
  },
  {
    id: "the-edge",
    lesson: "8-4",
    rooms: rooms(2, [
      [storyRoom([["atLeast", 18, 6]])],
      [storyRoom([["noMore", 12, 5]])],
      [storyRoom([["lessThan", 16, 7]])],
    ]),
  },
  {
    id: "open-closed",
    lesson: "8-5",
    rooms: rooms(3, [
      [signRoom({ a: 1, b: 0, sym: "≥", c: 6 }, graph)],
      [signRoom({ a: 1, b: 0, sym: "<", c: 9 }, graph)],
      [signRoom({ a: 1, b: 0, sym: ">", c: 3 }, graph)],
    ]),
  },
  {
    id: "who-belongs",
    lesson: "8-5",
    rooms: rooms(4, [
      [sortRoom([6, 7.5], [3, 4])],
      [sortRoom([5, 7], [9, 10])],
      [sortRoom([4.5, 6], [3, 4])],
    ]),
  },
  {
    id: "mirror-signs",
    lesson: "8-5",
    rooms: rooms(5, [
      [signRoom({ a: 1, b: 0, sym: "≥", c: 6, flip: 1 }, graph)],
      [signRoom({ a: 1, b: 0, sym: "<", c: 9, flip: 1 }, graph)],
      [signRoom({ a: 1, b: 0, sym: "≤", c: 5, flip: 1 }, graph)],
    ]),
  },
  {
    id: "deep-valley",
    lesson: "8-6",
    rooms: rooms(6, [
      [signRoom({ a: 3, b: 2, sym: "≤", c: 20 }), [5, 6, 7, 2, 9, 6.5]],
      [signRoom({ a: 1, b: -4, sym: ">", c: 3 }), [6, 7, 8, 12, 5, 7.5]],
      [signRoom({ a: 4, b: 0, sym: "<", c: 28 }), [6, 7, 8, 1, 6.5, 10]],
    ]),
  },
  {
    id: "moving-gate",
    lesson: "8-6",
    rooms: rooms(7, [
      [signRoom({ a: 2, b: 6, sym: "≤", c: 22 }, { posts: 2 })],
      // This dial stops at 20, and 5x would need more: only the first post can do it.
      [signRoom({ a: 5, b: 4, sym: "≥", c: 34 }, { posts: 2, dial: 20 })],
      [signRoom({ a: 3, b: -5, sym: "<", c: 16 }, { posts: 2 })],
    ]),
  },
  {
    id: "which-way",
    lesson: "8-6",
    rooms: rooms(8, [
      [signRoom({ a: 1, b: 4, sym: ">", c: 10 }, graph)],
      [signRoom({ a: 2, b: 4, sym: "≤", c: 20, flip: 1 }, graph)],
      [signRoom({ a: 3, b: 1, sym: ">", c: 13, flip: 1 }, graph)],
    ]),
  },
  {
    id: "exact-or-limit",
    lesson: "8-7",
    rooms: rooms(9, [
      [storyRoom([["exactly", 20, 11]], eq)],
      [storyRoom([["noMore", 18, 6]], eq)],
      [storyRoom([["exactly", 30, 0]], { ...eq, ops: [{ op: "×", n: 5 }] })],
    ]),
  },
  {
    id: "twin-gates",
    lesson: "8-7",
    rooms: rooms(10, [
      [
        storyRoom([
          ["atLeast", 9, 4],
          ["atMost", 15, 6],
        ]),
        [4, 5, 7, 9, 10, 9.5, 4.5],
      ],
      [
        storyRoom(
          [
            ["moreThan", 5, 3],
            ["lessThan", 12, 4],
          ],
          { whole: 1 },
        ),
        [2, 3, 6, 7, 8, 11],
      ],
      // Two limits that meet: at least 7 and at most 7 leave one number, so x = 7 works too.
      [
        storyRoom(
          [
            ["atLeast", 12, 5],
            ["atMost", 10, 3],
          ],
          eq,
        ),
      ],
    ]),
  },
  {
    id: "one-or-many",
    lesson: "8-7",
    rooms: rooms(11, [
      [storyRoom([["noMore", 14, 8]], eq)],
      [storyRoom([["exactly", 40, 0]], { ...eq, ops: [{ op: "×", n: 5 }] })],
      [storyRoom([["atLeast", 17, 6]], eq)],
    ]),
  },
];

/** `run` 0 is the authored level; any other number is a fresh set from generate(). */
export function createWorld(index, seed, run = 0) {
  const L = LEVELS[index];
  const data = run ? generate(L.id, run) : L.rooms;
  const width = data.length * ROOM + 420;
  const solids = [{ x: 0, y: FLOOR, w: width, h: 200, kind: "floor" }];
  const list = data.map((r, i) => {
    const gate = solids.length;
    solids.push({ x: i * ROOM + AT.gate, y: 60, w: 26, h: FLOOR - 60, kind: "gate", open: 0 });
    return {
      ...JSON.parse(JSON.stringify(r)),
      i,
      x0: i * ROOM,
      /** the student's rules, one per gate; null until set */
      rules: Array.from({ length: r.gates }, () => null),
      gate,
      run: null,
      last: null,
      done: 0,
      doneAt: 0,
      runs: 0,
    };
  });
  return {
    rng: seed >>> 0 || 1,
    tick: 0,
    level: index,
    run,
    w: width,
    h: 620,
    p: makeBody(150, FLOOR - 40),
    rooms: list,
    solids,
    /** After a wave the camera stays on this room's garden until Wren walks. */
    show: -1,
    exit: { x: data.length * ROOM + 160, y: FLOOR - 140, w: 120, h: 140 },
    checkpoints: list.map((r) => ({ id: `cp${r.i}`, x: r.x0 + 40, y: FLOOR, hit: r.i ? 0 : 1 })),
    done: 0,
  };
}

/**
 * Saves written before the levels were grouped by lesson store places 0, 1, 2 for
 * first-light, deep-valley, twin-gates. Finished levels are stored by id and need
 * nothing; the place is moved, and a half-played old room (whose situations have
 * changed) starts its level again.
 */
export function migrateSave(save) {
  save.objects ||= {};
  if (save.objects.layout === 2) return save;
  save.objects.layout = 2;
  const place = ["first-light", "deep-valley", "twin-gates"];
  const at = (n) => Math.max(0, LEVELS.findIndex((l) => l.id === place[n]));
  save.level = at(save.level);
  save.unlocked = at(save.unlocked);
  save.checkpoint = null;
  return save;
}
