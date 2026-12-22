// NetFold Engineer — the mathematics and the fresh orders. Pure, no DOM.
//
// generate(levelId, seed) is a pure function: the same level and seed give the
// same benches, and every bench it gives can be solved (tools/universe/
// netfold-engineer.test.mjs checks 500 seeds of every level).

import { rand } from "../../runtime/sim.js";
import { closes, fold, prismSA, prismV, pyramidSA, squareNet } from "./geo3d.js";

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
  // A post takes up room; a rounded-down core is already packed; the rest is asked.
  if (r.kind === "fill")
    return prismV(r.l, r.w, r.h) - (r.block ? prismV(...r.block) : 0) - (r.core ? coreOf(r) : 0);
  if (r.kind === "edge") return r.vol / (r.l * r.w);
  if (r.kind === "design") return leastCardboard(r.cubes);
  return null;
}

/** The part of a crate that rounding every edge down would pack. */
export const coreOf = (r) => prismV(Math.floor(r.l), Math.floor(r.w), Math.floor(r.h));

/* ---------- what a net really does when folded ---------- */

/** Four squares around one corner: cardboard cannot fold that, it tears. */
export const hasBlock = (cells) =>
  cells.some(
    ([x, y]) => has(cells, [x + 1, y]) && has(cells, [x, y + 1]) && has(cells, [x + 1, y + 1]),
  );

/**
 * Fold the six squares all the way and say where they land: `tear`, how many
 * sides stay `open`, or a closed crate with every face's `centre`.
 */
export function foldVerdict(cells) {
  if (hasBlock(cells)) return { ok: false, why: "tear" };
  const folded = fold(squareNet(cells), 1);
  const centre = folded.map((f) =>
    [0, 1, 2].map((k) => Math.round((f.p3[0][k] + f.p3[2][k]) * 50) / 100),
  );
  const places = new Set(centre.map(String)).size;
  if (places < 6) return { ok: false, why: "overlap", open: 6 - places, centre };
  return { ...closes(folded), centre };
}

/** Do two squares of a closing net end up on opposite faces of the crate? */
export function opposite(cells, centre, a, b) {
  const i = cells.findIndex((c) => c[0] === a[0] && c[1] === a[1]);
  const j = cells.findIndex((c) => c[0] === b[0] && c[1] === b[1]);
  if (i < 0 || j < 0 || i === j) return false;
  return [0, 1, 2].every((k) => {
    const mid = (Math.min(...centre.map((c) => c[k])) + Math.max(...centre.map((c) => c[k]))) / 2;
    return Math.abs(centre[i][k] + centre[j][k] - 2 * mid) < 0.05;
  });
}

/** The longest straight run of squares in a shape. */
export function longestRow(cells) {
  let best = 0;
  for (const [x, y] of cells)
    for (const [dx, dy] of [[1, 0], [0, 1]]) {
      let n = 1;
      while (has(cells, [x + dx * n, y + dy * n])) n++;
      best = Math.max(best, n);
    }
  return best;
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

/* ---------- fresh orders ---------- */

const int = (rng, lo, hi) => lo + Math.floor(rand(rng) * (hi - lo + 1));
const pick = (rng, list) => list[Math.floor(rand(rng) * list.length)];
/** Within reach of the authored order: new numbers are never a harder job. */
const band = (v, ref, lo = 0.65, hi = 1.55) => v >= ref * lo - 1e-9 && v <= ref * hi + 1e-9;
const around = (rng, ref, d, min = 2) => int(rng, Math.max(min, ref - d), ref + d);

/** Pythagorean pyramids: base, slant height, height. */
const PYRAMIDS = [
  [6, 5, 4],
  [8, 5, 3],
  [5, 6.5, 6],
  [10, 13, 12],
  [7, 12.5, 12],
  [12, 10, 8],
  [16, 10, 6],
  [9, 7.5, 6],
  [12, 7.5, 4.5],
  [18, 15, 12],
  [15, 12.5, 10],
];
/** Volumes that leave a real choice of box. */
export const DESIGNS = [16, 18, 20, 24, 28, 30, 32, 36, 40, 42, 45, 48];
const SHELF = [];
for (const [step, vols, maxes] of [
  [1, [24, 27, 28, 30, 32, 36, 40, 42, 45, 48, 54, 56, 60, 64], [6, 8]],
  [0.5, [3, 3.75, 4, 4.5, 5, 6, 6.25, 7, 7.5, 8, 9, 10, 10.5, 12], [3, 4]],
])
  for (const vol of vols)
    for (const max of maxes)
      if (shelfAnswers({ vol, max, step }).length >= 2) SHELF.push({ vol, max, step });
const PAPERS = [];
for (let a = 24; a <= 200; a += 2) if (paperAnswers(a).length >= 2) PAPERS.push(a);
const TENTS = [];
for (let a = 24; a <= 700; a++) if (tentAnswers(a).length >= 2) TENTS.push(a);

/** Draw until `make` gives an order (it returns null for one out of bounds). */
function draw(make) {
  for (let i = 0; i < 4000; i++) {
    const room = make();
    if (room) return room;
  }
  throw new Error("netfold: no order fits");
}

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

function fillRoom(rng, like, base) {
  const { cube, block, core, count } = like;
  const ref = answerOf(like);
  return draw(() => {
    if (block) {
      const [l, w, h] = [int(rng, 4, 7), int(rng, 3, 5), int(rng, 3, 4)];
      const post = [int(rng, 1, 3), int(rng, 1, 2), int(rng, 1, h)];
      const room = { ...base, l, w, h, cube, block: post };
      return post[0] < l && post[1] < w && band(answerOf(room), ref, 0.55, 1.6) ? room : null;
    }
    if (cube === 1) {
      const [l, w, h] = [around(rng, like.l, 2), around(rng, like.w, 2), around(rng, like.h, 2)];
      return l * w * h <= 120 && band(l * w * h, ref, 0.55, 1.8) ? { ...base, l, w, h, cube } : null;
    }
    const [l, w, h] = [int(rng, 3, 8) / 2, int(rng, 2, 6) / 2, int(rng, 2, 5) / 2];
    const room = { ...base, l, w, h, cube };
    if (core) {
      room.core = true;
      const halves = [l, w, h].filter((e) => e % 1).length;
      return halves >= 2 && l >= 1.5 && w >= 1 && h >= 1 && prismV(l, w, h) <= 18 && band(answerOf(room), ref, 0.4, 2.5)
        ? room
        : null;
    }
    if (count) room.count = true;
    return prismV(l, w, h) <= 15 && [l, w, h].some((e) => e % 1) && band(prismV(l, w, h), ref, 0.45, 2.2)
      ? room
      : null;
  });
}

/** One new bench of the same kind as `like`, about as hard as `like`. */
export function roll(rng, like) {
  const k = like.kind;
  const base = { kind: k, lesson: like.lesson };
  if (k === "net")
    return { ...base, ...netRoom(rng, sheetOf(like), like.holes ? like.holes.length : 0) };
  if (k === "netarea" || (k === "wrap" && (like.solid === "prism" || like.solid === "open"))) {
    const room = k === "wrap" ? { ...base, solid: like.solid } : base;
    return draw(() => {
      const o = { ...room, l: around(rng, like.l, 2), w: around(rng, like.w, 2), h: around(rng, like.h, 2) };
      return band(answerOf(o), answerOf(like)) && prismSA(o.l, o.w, o.h) !== prismV(o.l, o.w, o.h) ? o : null;
    });
  }
  if (k === "wrap") {
    const room = { ...base, solid: like.solid };
    if (like.floorLast) room.floorLast = true;
    const ref = answerOf(like);
    if (like.solid === "tri")
      return draw(() => {
        const [a, b, c] = pick(rng, [[3, 4, 5], [6, 8, 10]]);
        const o = { ...room, a, b, c, len: int(rng, 1, 11) };
        return band(answerOf(o), ref, 0.55, 1.7) ? o : null;
      });
    // Sometimes a tent whose true height is printed too, to be left unused.
    const exact = like.h ? PYRAMIDS.filter(([b, s]) => band(answerOf({ ...room, b, s }), ref, 0.5, 2)) : [];
    if (exact.length && rand(rng) < 0.22) {
      const [b, s, h] = pick(rng, exact);
      return { ...room, b, s, h };
    }
    return draw(() => {
      const b = int(rng, Math.max(4, like.b - 3), like.b + 4);
      const o = { ...room, b, s: int(rng, Math.max(Math.floor(b / 2) + 2, like.s - 3), like.s + 4) };
      return band(answerOf(o), ref) ? o : null;
    });
  }
  if (k === "fill") return fillRoom(rng, like, base);
  if (k === "edge") {
    const cube = like.cube;
    return draw(() => {
      if (cube === 1) {
        const [l, w, h] = [around(rng, like.l, 1, 3), around(rng, like.w, 1), int(rng, 2, 12)];
        return { ...base, l, w, cube, vol: l * w * h };
      }
      const [l, w, h] = [around(rng, like.l * 2, 1, 3) / 2, around(rng, like.w * 2, 1) / 2, int(rng, 2, 12) / 2];
      return [l, w, h].some((e) => e % 1) ? { ...base, l, w, cube, vol: prismV(l, w, h) } : null;
    });
  }
  if (k === "design") return { ...base, cubes: pick(rng, DESIGNS) };
  if (k === "shelf")
    return {
      ...base,
      ...pick(
        rng,
        SHELF.filter((x) => x.step === like.step && band(x.vol, like.vol, 0.6, 1.8)),
      ),
    };
  const pool = k === "paper" ? PAPERS : TENTS;
  return { ...base, area: pick(rng, pool.filter((a) => band(a, like.area, 0.6, 1.7))) };
}

/** The fields that make one order different from another. */
export const signature = (r) =>
  [r.kind, r.solid, r.l, r.w, r.h, r.b, r.s, r.a, r.len, r.cube, r.cubes, r.vol, r.max, r.area, r.block]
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

/**
 * The `n`th new order for bench `k` of a level (authored rooms `rooms`): the one
 * that follows a miss. Fixed by the level, the run and `n`, so a reload, a
 * checkpoint or the Time Machine all arrive at the same numbers, never old ones.
 */
export function orderFor(rooms, level, run, k, n) {
  const like = rooms[k];
  const used = new Set([signature(like)]);
  if (run) used.add(signature(generate(rooms, run)[k]));
  let room = null;
  for (let i = 1; i <= n; i++) {
    const rng = { rng: (Math.imul((((level + 1) * 131 + k) * 8191 + run) * 1009 + i, 2654435761) >>> 0) || 1 };
    for (let j = 0; j < 4; j++) rand(rng);
    const before = room;
    room = roll(rng, like);
    for (let t = 0; used.has(signature(room)) && t < 60; t++) room = roll(rng, like);
    // A small pool can run out: then at least never the order just missed.
    for (let t = 0; before && signature(room) === signature(before) && t < 60; t++) room = roll(rng, like);
    used.add(signature(room));
  }
  return room;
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
