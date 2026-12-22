// Power Plant — the rounds of every level: authored for a first play, dealt fresh after that.
//
// Kinds of round:
//   build  stand prisms in a row        { t, sup, room, live?, plate?: [b, e], way?: 1.. }
//   write  engrave a base and exponent  { t, row: number[] | null }   (row: the old prisms to copy)
//   fill   put parts in the gaps        { t, cells, sup }
//   ring   slide the ring into place    { t, cells }
//   order  write a whole expression     { t, cells, sup, story, v, want, wantRing? }
//   guess  open windows before the light{ t, cells, ring }

import { rand } from "../../runtime/sim.js";
import { closes, leftToRight, opens, power, ringFits, run } from "./math.js";

/** The most windows the town has. */
export const TOWN = 130;
const ROOM = 6;

const build = (t, sup, o = {}) => ({ k: "build", t, sup, room: ROOM, ...o });
const plate = (b, e) => build(power(b, e), b < e ? [b, e] : [e, b], { plate: [b, e] });
const write = (b, e) => ({ k: "write", t: power(b, e), row: Array(e).fill(b) });
const free = (t) => ({ k: "write", t, row: null });
const fill = (full, gaps, sup) => ({ k: "fill", t: run(full).v, cells: full.map((c, i) => (gaps.includes(i) ? null : c)), sup });
const ring = (cells, at) => ({ k: "ring", t: run(cells, at).v, cells });
const guess = (cells, at = null) => ({ k: "guess", t: run(cells, at).v, cells, ring: at });
const order = (story, a, b, e, c) => {
  const p = `${b}^${e}`;
  const want = { boats: [a, "×", p, "+", c], broken: [a, "×", p, "−", c], share: [p, "÷", a, "+", c], pairs: [a, "+", c, "×", p] }[story];
  const wantRing = story === "pairs" ? [0, 2] : null;
  return { k: "order", t: run(want, wantRing).v, cells: want.map(() => null), sup: [a, p, c].sort((x, y) => String(x).localeCompare(String(y))), story, v: { a, b, e, c }, want, wantRing };
};

/** Every place a ring can stand on a rail. */
export function rings(cells) {
  const out = [];
  for (const a of opens(cells)) for (const b of closes(cells)) if (b > a && ringFits(cells, [a, b]) && !(a === 0 && b === cells.length - 1)) out.push([a, b]);
  return out;
}

const pick = (list, r) => list[Math.floor(r() * list.length)];
const int = (a, b, r) => a + Math.floor(r() * (b - a + 1));
/** Deal until the round passes its own test; every pool below passes often. */
const deal = (make, good) => {
  for (let i = 0; i < 4000; i++) {
    const x = make();
    if (x && good(x)) return x;
  }
  throw new Error("Power Plant: no round could be dealt");
};
const fits = (t) => t >= 2 && t <= TOWN;

const PLATES = [[2, 4], [2, 5], [3, 4], [4, 3], [2, 6], [5, 3], [3, 5]].filter(([b, e]) => power(b, e) <= TOWN);
const WRITES = [[2, 3], [2, 4], [2, 5], [2, 6], [3, 3], [3, 4], [4, 3], [5, 3], [4, 2], [6, 2], [7, 2]];
const SQUARES = [25, 36, 49, 100, 121];
const TWO_WAYS = [[16, [2, 3, 4, 8]], [81, [3, 6, 9, 27]], [8, [2, 4, 6, 8]], [9, [2, 3, 6, 9]]];
export const SWAPS = [[2, 5], [3, 4], [2, 6], [2, 3], [2, 7]];
const SMALL = [[2, 3], [3, 3], [4, 2], [3, 2], [2, 4]];
const LARGE = [[10, 2], [5, 3], [3, 4], [4, 3], [11, 2]];
const pw = ([b, e]) => [`${b}^${e}`];

/** The ring shapes: a rail and where the ring belongs. */
const RINGS = {
  ringA: (r) => ring([int(2, 4, r), "×", int(2, 5, r), "^2"], [0, 2]),
  ringB: (r) => ring([int(2, 8, r), "+", int(1, 6, r), "×", `${int(2, 3, r)}^2`], [0, 2]),
  ringC: (r) => (r() < 0.5 ? ring([int(2, 9, r), "+", int(2, 4, r), "×", int(2, 3, r), "^2"], [2, 4]) : ring([int(2, 5, r), "+", int(2, 6, r), "×", int(2, 4, r), "^2"], [0, 2])),
  ringD: (r) => ring([int(10, 40, r), "−", int(2, 12, r), "÷", "2^2"], [0, 2]),
};
const plain = (x) => run(x.cells).v;

export const DRAW = {
  live1: (r) => {
    const b = pick([2, 3, 4, 5], r);
    return build(b * b, [b], { live: 1 });
  },
  live2: (r, was) => {
    const b = was ? was.sup[0] : 3;
    return build(power(b, 3), [b], { live: 1 });
  },
  plate: (r, was) => deal(() => plate(...pick(PLATES, r)), (x) => x.t !== was?.t),
  write: (r, was) => deal(() => write(...pick(WRITES, r)), (x) => x.t !== was?.t && x.row.length !== was?.row?.length),
  one: (r) => write(int(6, 12, r), 1),
  free: (r) => free(pick(SQUARES, r)),
  way1: (r) => {
    const [t, sup] = pick(TWO_WAYS, r);
    return build(t, sup, { way: 1 });
  },
  again: (_r, was) => ({ ...was, way: was.way + 1 }),
  way64: (r) => build(64, [2, pick([3, 5, 6], r), 4, 8], { way: 1 }),
  small: (r) => guess(pw(pick(SMALL, r))),
  swapA: (r, was) => deal(() => guess(pw(pick(SWAPS, r))), (x) => x.cells[0] !== was?.cells[0]),
  swapB: (r, was) => {
    const [b, e] = was ? was.cells[0].split("^") : pick(SWAPS, r);
    return guess([`${e}^${b}`]);
  },
  oneG: (r) => guess([`${int(5, 12, r)}^1`]),
  large: (r) => guess(pw(pick(LARGE, r))),
  fillA: (r) => deal(() => fill([int(2, 6, r), "×", `${int(2, 5, r)}^2`], [0], [2, 3, 4, 5, 6]), (x) => fits(x.t)),
  // Two numbers that would be right from left to right are on the shelf, too.
  fillB: (r) =>
    deal(
      () => fill([int(2, 9, r), "+", int(2, 6, r), "×", `${int(2, 3, r)}^2`], [0, 2], [2, 3, 4, 5, 6, 8]),
      (x) => fits(x.t) && x.sup.some((a) => x.sup.some((b) => leftToRight([a, "+", b, "×", x.cells[4]]) === x.t)) && x.sup.some((a) => x.sup.some((b) => run([a, "+", b, "×", x.cells[4]]).v === x.t)),
    ),
  fillC: (r) =>
    deal(
      () => fill([`${int(2, 5, r)}^2`, pick(["+", "−"], r), int(2, 6, r), "×", int(2, 5, r)], [1, 3], ["+", "−", "×", "÷"]),
      (x) => fits(x.t),
    ),
  fillD: (r) =>
    deal(
      () => fill([int(6, 20, r), "−", `${pick([2, 4, 6], r)}^2`, "÷", pick([2, 4], r)], [0, 4], [2, 4, 7, 9, 12, 15]),
      (x) => fits(x.t) && x.sup.some((a) => [2, 4].some((b) => run([a, "−", x.cells[2], "÷", b]).v === x.t)),
    ),
  ...Object.fromEntries(
    Object.entries(RINGS).map(([k, make]) => [k, (r) => deal(() => make(r), (x) => x.t !== null && fits(x.t) && plain(x) !== x.t && rings(x.cells).filter((g) => run(x.cells, g).v === x.t).length === 1)]),
  ),
  orderA: (r) => deal(() => order("boats", int(2, 6, r), int(2, 5, r), 2, int(3, 9, r)), apart),
  orderB: (r) => deal(() => order("broken", int(3, 10, r), 2, 3, int(4, 9, r)), apart),
  orderC: (r) => deal(() => order("share", pick([2, 3, 4, 6], r), pick([4, 6, 8, 9], r), 2, int(2, 9, r)), apart),
  orderD: (r) => deal(() => order("pairs", int(2, 7, r), pick([2, 3], r), 2, int(3, 8, r)), apart),
  guessA: (r) => tempting(() => guess([int(2, 5, r), "×", `${int(2, 5, r)}^2`])),
  guessB: (r) => tempting(() => guess([int(2, 9, r), "+", int(2, 6, r), "×", `${int(2, 4, r)}^2`])),
  /** The same rail with a ring on it. */
  guessC: (r, was) => {
    const same = was?.cells.length === 5 && was.cells[1] === "+" && guess(was.cells, [0, 2]);
    return same && fits(same.t) ? same : deal(() => guess([int(2, 7, r), "+", int(2, 5, r), "×", `${int(2, 3, r)}^2`], [0, 2]), (x) => fits(x.t));
  },
  guessD: (r) => tempting(() => guess([int(20, 60, r), "−", `${int(2, 3, r)}^${int(2, 3, r)}`, "×", int(2, 4, r)])),
  guessE: (r) => tempting(() => guess([int(4, 20, r), "+", `${pick([4, 6, 8], r)}^2`, "÷", pick([2, 4], r)])),
};
const apart = (x) => fits(x.t) && new Set([x.v.a, x.v.c, x.v.b, power(x.v.b, x.v.e)]).size === 4;
const tempting = (make) => deal(make, (x) => x.t !== null && fits(x.t) && (x.cells.length < 5 || leftToRight(x.cells) !== x.t));

export const LEVELS = [
  { id: "cold-start", slots: ["live1", "live2", "plate", "plate"], first: [build(9, [3], { live: 1 }), build(27, [3], { live: 1 }), plate(2, 4), plate(3, 4)] },
  { id: "brass-plate", slots: ["write", "write", "one", "free"], first: [write(5, 3), write(2, 5), write(7, 1), free(49)] },
  {
    id: "coil-budget",
    slots: ["way1", "again", "way64", "again", "again"],
    first: [1, 2].map((way) => build(16, [2, 3, 4, 8], { way })).concat([1, 2, 3].map((way) => build(64, [2, 3, 4, 8], { way }))),
  },
  { id: "swapped", slots: ["small", "swapA", "swapB", "oneG", "large"], first: [guess(["2^3"]), guess(["2^5"]), guess(["5^2"]), guess(["9^1"]), guess(["10^2"])] },
  {
    id: "sequencer-hall",
    slots: ["fillA", "fillB", "fillC", "fillD"],
    first: [fill([2, "×", "3^2"], [0], [2, 3, 4, 5, 6]), fill([4, "+", 4, "×", "2^2"], [0, 2], [2, 3, 4, 5, 6, 8]), fill(["3^2", "+", 3, "×", 2], [1, 3], ["+", "−", "×", "÷"]), fill([12, "−", "4^2", "÷", 2], [0, 4], [2, 4, 7, 9, 12, 15])],
  },
  {
    id: "bracket-ring",
    slots: ["ringA", "ringB", "ringC", "ringD"],
    first: [ring([2, "×", 3, "^2"], [0, 2]), ring([5, "+", 1, "×", "3^2"], [0, 2]), ring([2, "+", 3, "×", 2, "^2"], [2, 4]), ring([20, "−", 8, "÷", "2^2"], [0, 2])],
  },
  { id: "harbor-orders", slots: ["orderA", "orderB", "orderC", "orderD"], first: [order("boats", 3, 4, 2, 5), order("broken", 10, 2, 3, 6), order("share", 4, 6, 2, 3), order("pairs", 5, 3, 2, 4)] },
  {
    id: "helix-core",
    slots: ["guessA", "guessB", "guessC", "guessD", "guessE"],
    first: [guess([2, "×", "3^2"]), guess([5, "+", 2, "×", "3^2"]), guess([5, "+", 2, "×", "3^2"], [0, 2]), guess([40, "−", "2^3", "×", 3]), guess([4, "+", "6^2", "÷", 2])],
  },
];

export function generate(index, r) {
  const out = [];
  for (const slot of LEVELS[index].slots) out.push(DRAW[slot](r, out.at(-1)));
  return out;
}

/** Everything the student has set, cleared for the round in hand. */
export function setUp(w) {
  const k = w.rounds[w.at];
  w.phase = "set";
  w.t = 0;
  w.end = 0;
  w.marks = [];
  w.ok = 0;
  w.light = 0;
  w.row = [];
  w.cells = k.cells ? [...k.cells] : [];
  w.ring = k.ring ? [...k.ring] : null;
  w.n = 0;
  w.b = 0;
  w.e = 0;
  w.sel = 0;
  if (!(k.way > 1)) w.used = [];
}

/** run 0: the authored rounds. Any other number deals fresh ones. */
export function createWorld(index, seed = 1, deals = 0) {
  const w = { game: 2, level: index, deals, rng: (seed * 7919 + deals * 104729 + index * 31) >>> 0, at: 0, rounds: [], misses: 0, solved: 0, over: 0, used: [], hold: 0 };
  w.rounds = deals ? generate(index, () => rand(w)) : JSON.parse(JSON.stringify(LEVELS[index].first));
  setUp(w);
  return w;
}

/** A guess that was missed has shown its value: ask the same idea with other numbers. */
export function redeal(w) {
  const slots = LEVELS[w.level].slots;
  const old = JSON.stringify(w.rounds[w.at].cells);
  const r = () => rand(w);
  // A partner round depends on the one before it, so it is dealt on its own here.
  for (let i = 0; i < 60 && JSON.stringify(w.rounds[w.at].cells) === old; i++) w.rounds[w.at] = DRAW[slots[w.at]](r, null);
  if (slots[w.at] === "swapA") w.rounds[w.at + 1] = DRAW.swapB(r, w.rounds[w.at]);
  if (slots[w.at] === "guessB") w.rounds[w.at + 1] = DRAW.guessC(r, w.rounds[w.at]);
  setUp(w);
}
