// NetFold Engineer — the mathematics and the fresh orders. Pure, no DOM.
//
// generate(levelId, seed) is a pure function: the same level and seed give the
// same benches, and every bench it gives can be solved (tools/universe/
// netfold-engineer.test.mjs checks 500 seeds of every level).

import { rand } from "../../runtime/sim.js";
import { prismSA, prismV, pyramidSA } from "./geo3d.js";

/** The eleven nets of a cube, as squares on a grid. */
export const CUBE_NETS = [
  [[0, 0], [0, 1], [1, 1], [1, 2], [1, 3], [2, 2]],
  [[0, 1], [1, 0], [1, 1], [1, 2], [1, 3], [2, 2]],
  [[0, 0], [0, 1], [1, 1], [1, 2], [1, 3], [2, 1]],
  [[0, 0], [0, 1], [1, 1], [1, 2], [2, 1], [3, 1]],
  [[0, 1], [1, 0], [1, 1], [1, 2], [1, 3], [2, 1]],
  [[0, 0], [0, 1], [1, 1], [2, 1], [2, 2], [3, 1]],
  [[0, 0], [0, 1], [0, 2], [1, 1], [2, 1], [3, 1]],
  [[0, 0], [0, 1], [1, 1], [1, 2], [2, 2], [2, 3]],
  [[0, 0], [0, 1], [1, 1], [1, 2], [1, 3], [2, 3]],
  [[0, 0], [0, 1], [0, 2], [1, 2], [1, 3], [1, 4]],
  [[0, 0], [0, 1], [1, 1], [2, 1], [3, 1], [3, 2]],
];

/** The default net bench: a 5 × 5 sheet. */
export const SHEET = [5, 5];
export const sheetOf = (r) => r.sheet ?? SHEET;

const has = (cells, c) => cells.some((p) => p[0] === c[0] && p[1] === c[1]);
const keyOf = (cells) =>
  cells
    .map((c) => c[1] * 100 + c[0])
    .sort((a, b) => a - b)
    .join(".");

/** The eight ways a flat shape can lie on the table (turned and flipped). */
function orientations(cells) {
  const out = new Map();
  let cur = cells;
  for (let turn = 0; turn < 4; turn++) {
    cur = cur.map(([x, y]) => [y, -x]);
    for (const shape of [cur, cur.map(([x, y]) => [-x, y])]) {
      const mx = Math.min(...shape.map((c) => c[0]));
      const my = Math.min(...shape.map((c) => c[1]));
      const n = shape.map(([x, y]) => [x - mx, y - my]);
      out.set(keyOf(n), n);
    }
  }
  return [...out.values()];
}
const SHAPES = CUBE_NETS.flatMap((net, kind) => orientations(net).map((cells) => ({ kind, cells })));

const placedCache = new Map();
/** Every cube net lying on a sheet of this size: { kind, cells }. */
export function placements(sheet = SHEET) {
  const id = sheet.join("x");
  let out = placedCache.get(id);
  if (out) return out;
  out = [];
  for (const s of SHAPES) {
    const w = Math.max(...s.cells.map((c) => c[0]));
    const h = Math.max(...s.cells.map((c) => c[1]));
    for (let x = 0; x + w < sheet[0]; x++)
      for (let y = 0; y + h < sheet[1]; y++)
        out.push({ kind: s.kind, cells: s.cells.map(([a, b]) => [a + x, b + y]) });
  }
  placedCache.set(id, out);
  return out;
}

/** The cube nets that contain the bench's start squares and use no hole. */
export const netAnswers = (r) =>
  placements(sheetOf(r)).filter(
    (p) => r.start.every((c) => has(p.cells, c)) && !(r.holes ?? []).some((h) => has(p.cells, h)),
  );

/* ---------- areas and volumes ---------- */

/** Every whole-number or half-number box for a shelf order, each as sorted sides. */
export function shelfAnswers(r) {
  const out = new Map();
  const n = Math.round(r.max / r.step);
  for (let a = 1; a <= n; a++)
    for (let b = a; b <= n; b++)
      for (let c = b; c <= n; c++)
        if (Math.abs(a * b * c * r.step ** 3 - r.vol) < 1e-9)
          out.set(`${a},${b},${c}`, [a * r.step, b * r.step, c * r.step]);
  return [...out.values()];
}

/** Every whole-number box with exactly this surface area (sorted sides, up to 24). */
export function paperAnswers(area) {
  const out = [];
  for (let a = 1; a <= 24; a++)
    for (let b = a; b <= 24; b++)
      for (let c = b; c <= 24; c++) if (prismSA(a, b, c) === area) out.push([a, b, c]);
  return out;
}

/** Every square pyramid [base, slant height] using exactly this area. The slant must pass half the base. */
export function tentAnswers(area) {
  const out = [];
  for (let b = 1; b <= 24; b++)
    for (let s = 1; s <= 40; s++) if (2 * s > b && pyramidSA(b, s) === area) out.push([b, s]);
  return out;
}

/** The right number for a bench that asks for one number. */
export function answerOf(r) {
  if (r.kind === "netarea") return prismSA(r.l, r.w, r.h);
  if (r.kind === "wrap") {
    if (r.solid === "pyramid") return pyramidSA(r.b, r.s);
    if (r.solid === "roof") return pyramidSA(r.b, r.s) - r.b * r.b;
    if (r.solid === "open") return prismSA(r.l, r.w, r.h) - r.l * r.w;
    if (r.solid === "tri") return r.a * r.b + (r.a + r.b + r.c) * r.len;
    return prismSA(r.l, r.w, r.h);
  }
  if (r.kind === "fill") return prismV(r.l, r.w, r.h);
  if (r.kind === "edge") return r.vol / (r.l * r.w);
  if (r.kind === "design") return leastCardboard(r.cubes);
  return null;
}

/** The least cardboard any whole-number box of this volume needs. */
export function leastCardboard(volume) {
  let least = Number.POSITIVE_INFINITY;
  for (let l = 1; l <= volume; l++)
    for (let b = 1; l * b <= volume; b++)
      if (volume % (l * b) === 0) least = Math.min(least, prismSA(l, b, volume / (l * b)));
  return least;
}

/** Benches that have more than one right answer. */
export const manyAnswers = (r) => ["net", "shelf", "paper", "tent"].includes(r.kind);
/** Benches that take one typed number (a new order replaces them after many misses). */
export const oneNumber = (r) => ["netarea", "wrap", "fill", "edge"].includes(r.kind);

/* ---------- fresh orders ---------- */

const int = (rng, lo, hi) => lo + Math.floor(rand(rng) * (hi - lo + 1));
const pick = (rng, list) => list[Math.floor(rand(rng) * list.length)];

/** Pythagorean pyramids: base, slant height, height. */
const PYRAMIDS = [
  [6, 5, 4],
  [8, 5, 3],
  [10, 13, 12],
  [12, 10, 8],
  [16, 10, 6],
  [18, 15, 12],
  [14, 25, 24],
  [10, 13, 12],
  [10, 7, null],
  [4, 7, null],
  [6, 9, null],
  [8, 11, null],
  [4, 5, null],
  [12, 7, null],
];
const TRIANGLES = [
  [3, 4, 5],
  [6, 8, 10],
  [5, 12, 13],
];
const DESIGNS = [12, 16, 18, 20, 24, 30, 32, 36, 40, 48, 54, 60];
const SHELF = [];
for (const step of [1, 0.5])
  for (const vol of step === 1 ? [24, 30, 36, 40, 48, 60, 72] : [3, 4.5, 6, 9, 12, 13.5])
    for (const max of step === 1 ? [6, 8, 10, 12] : [3, 4, 6])
      if (shelfAnswers({ vol, max, step }).length >= 2) SHELF.push({ vol, max, step });
const PAPERS = [];
for (let a = 24; a <= 200; a += 2) if (paperAnswers(a).length >= 2) PAPERS.push(a);
const TENTS = [];
for (let a = 24; a <= 240; a++) if (tentAnswers(a).length >= 2) TENTS.push(a);

function netRoom(rng, sheet, holes) {
  const all = placements(sheet);
  for (;;) {
    const target = pick(rng, all);
    // Keep squares that stay one piece: drop two of the six (or five, for a bare sheet).
    const cells = target.cells.slice();
    const keep = holes ? 1 : 4;
    while (cells.length > keep) {
      const ends = cells.filter((_, i) => oneSheet(cells.filter((__, k) => k !== i)));
      const out = pick(rng, ends);
      cells.splice(cells.indexOf(out), 1);
    }
    const room = { kind: "net", start: cells };
    if (holes) {
      room.sheet = sheet;
      const free = [];
      for (let y = 0; y < sheet[1]; y++)
        for (let x = 0; x < sheet[0]; x++) if (!has(target.cells, [x, y])) free.push([x, y]);
      room.holes = [];
      for (let k = 0; k < holes; k++)
        room.holes.push(...free.splice(Math.floor(rand(rng) * free.length), 1));
    }
    const good = netAnswers(room);
    const shapes = new Set(good.map((p) => p.kind)).size;
    if (holes ? good.length >= 2 && good.length <= 24 && shapes >= 2 : good.length >= 3) return room;
  }
}

/** One new bench of the same kind as `like`. */
export function roll(rng, like) {
  const k = like.kind;
  const base = { kind: k, lesson: like.lesson };
  if (k === "net")
    return { ...base, ...netRoom(rng, sheetOf(like), like.holes ? like.holes.length : 0) };
  if (k === "netarea")
    for (;;) {
      const [l, w, h] = [int(rng, 3, 8), int(rng, 2, 6), int(rng, 2, 5)];
      if (prismSA(l, w, h) !== prismV(l, w, h)) return { ...base, l, w, h };
    }
  if (k === "wrap") {
    const solid = like.solid;
    const room = { ...base, solid };
    if (like.floorLast) room.floorLast = true;
    if (solid === "pyramid" || solid === "roof") {
      const [b, s, h] = pick(rng, solid === "roof" ? PYRAMIDS : PYRAMIDS.slice(0, 8));
      return h === null ? { ...room, b, s } : { ...room, b, s, h };
    }
    if (solid === "tri") {
      const [a, b, c] = pick(rng, TRIANGLES);
      return { ...room, a, b, c, len: int(rng, 2, 9) };
    }
    for (;;) {
      const [l, w, h] = [int(rng, 3, 10), int(rng, 2, 7), int(rng, 2, 6)];
      if (prismSA(l, w, h) !== prismV(l, w, h)) return { ...room, l, w, h };
    }
  }
  if (k === "fill") {
    const cube = like.cube;
    for (;;) {
      if (cube === 1) {
        const [l, w, h] = [int(rng, 3, 7), int(rng, 2, 5), int(rng, 2, 4)];
        if (l * w * h <= 90) return { ...base, l, w, h, cube };
      } else {
        const [l, w, h] = [int(rng, 3, 8) / 2, int(rng, 2, 6) / 2, int(rng, 2, 4) / 2];
        const cubes = prismV(l, w, h) * 8;
        if (cubes <= 120 && [l, w, h].some((e) => e % 1)) return { ...base, l, w, h, cube };
      }
    }
  }
  if (k === "edge") {
    const cube = like.cube;
    for (;;) {
      if (cube === 1) {
        const [l, w, h] = [int(rng, 3, 6), int(rng, 2, 5), int(rng, 2, 5)];
        if (l * w * h <= 90) return { ...base, l, w, cube, vol: l * w * h };
      } else {
        const [l, w, h] = [int(rng, 3, 7) / 2, int(rng, 2, 5) / 2, int(rng, 2, 6) / 2];
        const vol = prismV(l, w, h);
        if (vol * 8 <= 120 && [l, w, h].some((e) => e % 1))
          return { ...base, l, w, cube, vol };
      }
    }
  }
  if (k === "design") return { ...base, cubes: pick(rng, DESIGNS) };
  if (k === "shelf") {
    const s = pick(
      rng,
      SHELF.filter((x) => x.step === like.step),
    );
    return { ...base, ...s };
  }
  if (k === "paper") return { ...base, area: pick(rng, PAPERS) };
  return { ...base, area: pick(rng, TENTS) };
}

/** The fields that make one order different from another. */
export const signature = (r) =>
  [r.kind, r.solid, r.l, r.w, r.h, r.b, r.s, r.a, r.len, r.cube, r.cubes, r.vol, r.max, r.area]
    .concat(r.start ? keyOf(r.start) : [], r.holes ? keyOf(r.holes) : [])
    .join("|");

/** Fresh benches shaped like `rooms` (the authored level): none repeats another. */
export function generate(rooms, seed) {
  const rng = { rng: (Math.imul(seed >>> 0, 2654435761) >>> 0) || 1 };
  for (let i = 0; i < 4; i++) rand(rng);
  const used = new Set(rooms.map(signature));
  return rooms.map((like) => {
    let room = roll(rng, like);
    for (let tries = 0; used.has(signature(room)) && tries < 60; tries++) room = roll(rng, like);
    used.add(signature(room));
    return room;
  });
}

/** Every square joined to the first one by full sides: one sheet of cardboard. */
export function oneSheet(cells) {
  const seen = [cells[0]];
  for (let i = 0; i < seen.length; i++)
    for (const c of cells)
      if (
        Math.abs(seen[i][0] - c[0]) + Math.abs(seen[i][1] - c[1]) === 1 &&
        !has(seen, c)
      )
        seen.push(c);
  return seen.length === cells.length;
}
