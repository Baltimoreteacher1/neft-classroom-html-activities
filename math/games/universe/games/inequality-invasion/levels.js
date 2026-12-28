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
// THE WAVE gathers round the number the student put on the gate: that number and a
// decimal right beside it, so x < 9 is visibly not "at most 8" (8.5 breaks the
// bridge). It says nothing about numbers the student did not name, and after a miss
// the garden asks again with new numbers: what was seen explains the slip and
// cannot be copied. Only a count of whole lanterns stays whole.

import { makeBody } from "../../runtime/physics.js";
import { generate, MODELS, signRoom, sortRoom, storyRoom, variant } from "./math.js";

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

const graph = { face: "graph" };
const eq = { syms: MODELS };

export const LEVELS = [
  {
    id: "first-light",
    lesson: "8-4",
    rooms: [
      storyRoom([["atMost", 20, 12]]),
      storyRoom([["moreThan", 10, 6]]),
      storyRoom([["atLeast", 15, 5]]),
    ],
  },
  {
    id: "pollen-path",
    lesson: "8-4",
    rooms: [
      storyRoom([["atMost", 20, 5]], { ops: [{ op: "+", n: 3 }], posts: 2 }),
      storyRoom([["moreThan", 14, 4]], { ops: [{ op: "+", n: 2 }], posts: 2 }),
      storyRoom([["lessThan", 12, 5]], { whole: 1 }),
    ],
  },
  {
    id: "the-edge",
    lesson: "8-4",
    rooms: [
      storyRoom([["atLeast", 18, 6]]),
      storyRoom([["noMore", 12, 5]]),
      storyRoom([["lessThan", 16, 7]]),
    ],
  },
  {
    id: "open-closed",
    lesson: "8-5",
    rooms: [
      signRoom({ a: 1, b: 0, sym: "≥", c: 6 }, graph),
      signRoom({ a: 1, b: 0, sym: "<", c: 9 }, graph),
      signRoom({ a: 1, b: 0, sym: ">", c: 3 }, graph),
    ],
  },
  {
    id: "who-belongs",
    lesson: "8-5",
    rooms: [
      sortRoom([6, 7.5], [3, 4]),
      sortRoom([5, 7], [9, 10]),
      sortRoom([4.5, 6], [3, 4]),
    ],
  },
  {
    id: "mirror-signs",
    lesson: "8-5",
    rooms: [
      signRoom({ a: 1, b: 0, sym: "≥", c: 6, flip: 1 }, graph),
      signRoom({ a: 1, b: 0, sym: "<", c: 9, flip: 1 }, graph),
      signRoom({ a: 1, b: 0, sym: "≤", c: 5, flip: 1 }, graph),
    ],
  },
  {
    id: "deep-valley",
    lesson: "8-6",
    rooms: [
      signRoom({ a: 3, b: 2, sym: "≤", c: 20 }),
      signRoom({ a: 1, b: -4, sym: ">", c: 3 }),
      signRoom({ a: 4, b: 0, sym: "<", c: 28 }),
    ],
  },
  {
    id: "moving-gate",
    lesson: "8-6",
    rooms: [
      signRoom({ a: 2, b: 6, sym: "≤", c: 22 }, { posts: 2 }),
      // This dial stops at 20, and 5x would need more: only the first post can do it.
      signRoom({ a: 5, b: 4, sym: "≥", c: 34 }, { posts: 2, dial: 20 }),
      signRoom({ a: 3, b: -5, sym: "<", c: 16 }, { posts: 2 }),
    ],
  },
  {
    id: "which-way",
    lesson: "8-6",
    rooms: [
      signRoom({ a: 1, b: 4, sym: ">", c: 10 }, graph),
      signRoom({ a: 2, b: 4, sym: "≤", c: 20, flip: 1 }, graph),
      signRoom({ a: 3, b: 1, sym: ">", c: 13, flip: 1 }, graph),
    ],
  },
  {
    id: "exact-or-limit",
    lesson: "8-7",
    rooms: [
      storyRoom([["exactly", 20, 11]], eq),
      storyRoom([["noMore", 18, 6]], eq),
      storyRoom([["exactly", 30, 0]], { ...eq, ops: [{ op: "×", n: 5 }] }),
    ],
  },
  {
    id: "twin-gates",
    lesson: "8-7",
    rooms: [
      storyRoom([
        ["atLeast", 9, 4],
        ["atMost", 15, 6],
      ]),
      storyRoom(
        [
          ["moreThan", 5, 3],
          ["lessThan", 12, 4],
        ],
        { whole: 1 },
      ),
      // Two limits that meet: at least 7 and at most 7 leave one number, so x = 7 works too.
      storyRoom(
        [
          ["atLeast", 12, 5],
          ["atMost", 10, 3],
        ],
        eq,
      ),
    ],
  },
  {
    id: "one-or-many",
    lesson: "8-7",
    rooms: [
      storyRoom([["noMore", 14, 8]], eq),
      storyRoom([["exactly", 40, 0]], { ...eq, ops: [{ op: "×", n: 5 }] }),
      storyRoom([["atLeast", 17, 6]], eq),
    ],
  },
];

/** The numbers of room `i` in run `run`, after `n` misses. */
function numbers(level, run, i, n) {
  const { id, rooms } = LEVELS[level];
  return variant(id, i, run, n, run ? generate(id, run)[i] : rooms[i]);
}

/** A room as the world holds it. `gate`: the index of its hedge among the solids. */
function roomOf(level, run, i, n, gate) {
  const r = JSON.parse(JSON.stringify(numbers(level, run, i, n)));
  return {
    ...r,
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
    /** misses so far on this garden (picks its numbers), and whether it is waiting to change them */
    n,
    stale: 0,
  };
}

/** The garden asks again with new numbers: same place, same kind of question. */
export function renewRoom(w, i, n) {
  const was = w.rooms[i];
  w.rooms[i] = { ...roomOf(w.level, w.run, i, n, was.gate), runs: was.runs };
}

/**
 * `run` 0 is the authored level; any other number is a fresh set from generate().
 * `misses` (saved with the game) says how often each garden has already been missed,
 * so starting the level again does not bring back numbers a wave has been tried on.
 */
export function createWorld(index, seed, run = 0, misses = []) {
  const count = LEVELS[index].rooms.length;
  const width = count * ROOM + 420;
  const solids = [{ x: 0, y: FLOOR, w: width, h: 200, kind: "floor" }];
  const list = Array.from({ length: count }, (_, i) => {
    solids.push({ x: i * ROOM + AT.gate, y: 60, w: 26, h: FLOOR - 60, kind: "gate", open: 0 });
    return roomOf(index, run, i, misses[i] | 0, i + 1);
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
    /** 1 while the student hurries a wave along */
    fast: 0,
    exit: { x: count * ROOM + 160, y: FLOOR - 140, w: 120, h: 140 },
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
