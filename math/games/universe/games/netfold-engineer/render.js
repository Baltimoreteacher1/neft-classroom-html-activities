// NetFold Engineer — the picture. Reads the world, never writes it.
//
// Back to front: the evening through the windows, the brick wall, the slate
// board each order turns in front of, the bench, the sliding doors and the
// shelf of finished parcels, the customer, Wren and Ori, then the dark tools
// nearest to us. `Stage` holds only how things are moving on screen; what is
// true is always read from the world.
//
// The solid on the board is always the real one: a net folds on its hinges,
// paper covers exactly its area, and exactly the named cubes are packed.

import { drawOri, drawWren, PAL, rr } from "../../runtime/art.js";
import { motion, Person } from "../../runtime/cast.js";
import { H, W } from "../../runtime/chrome.js";
import { clamp01, inOut, outBounce, Spring } from "../../runtime/feel.js";
import { tag } from "../../runtime/labels.js";
import { glow } from "../../runtime/light.js";
import { contact, put, slab } from "../../runtime/materials.js";
import { crateNet, fold } from "./geo3d.js";
import { FLOOR, ROOM } from "./levels.js";
import { drawEnding } from "./finale.js";
import { hasBlock, sheetOf } from "./math.js";
import { CUBE_PAINT, cube as block, drawFace, face, faceShown, tint, View, voxels } from "./solid.js";
import * as art from "./workshop.js";

const SOLID_Y = 278;
const LONG_AGO = 99;
const FONT_DIM = `700 22px ${art.FONT}`;
const FONT_Q = `700 30px ${art.FONT}`;

export function drawBackdrop(ctx, cam) {
  ctx.fillStyle = "#123a49";
  ctx.fillRect(0, 0, W, H);
  const s = art.evening();
  const off = -((cam.x * 0.22) % 500) - 20;
  slab(ctx, s, off, Math.round(30 - cam.y * 0.5));
}

/* ---------- how things move on screen ---------- */

class Bay {
  constructor() {
    this.turn = new Spring(46, 11, 0);
    this.tip = new Spring(46, 11, 0);
    this.door = new Spring(60, 11, 0);
    this.at = -LONG_AGO;
    this.ok = true;
    this.solvedAt = -LONG_AGO;
    this.mesh = null;
    this.job = undefined;
    this.cells = undefined;
    this.tried = [];
    this.turnTo = 0;
    this.tipTo = 0;
    this.who = null;
  }
}

export class Stage {
  constructor() {
    this.bays = [];
    this.view = new View();
    this.t = 0;
  }
  bay(i) {
    let b = this.bays[i];
    if (!b) {
      b = this.bays[i] = new Bay();
      b.who = new Person(PEOPLE[i % PEOPLE.length]);
    }
    return b;
  }
  reset(world) {
    this.bays.length = 0;
    if (world)
      for (const r of world.rooms) {
        const b = this.bay(r.i);
        b.door.set(r.done ? 1 : 0);
      }
  }
  /** A bench's order changed: forget what was built for the old one. */
  clear(i) {
    const b = this.bay(i);
    b.mesh = null;
    b.tried.length = 0;
  }
  outcome(r, ok, at) {
    const b = this.bay(r.i);
    b.at = at;
    b.ok = ok;
    const dims = r.job?.dims;
    if (dims && !b.tried.some((d) => d.join() === dims.join())) {
      b.tried.push(dims);
      if (b.tried.length > 4) b.tried.shift();
    }
  }
}

const PEOPLE = [
  { skin: "#8d5a3a", coat: "#c7643f", hair: "scarf", hairTone: "#1f9c98", glasses: true, seed: 1, habit: "sway" },
  { skin: "#c98e66", coat: "#1f8f8c", hair: "cap", hairTone: "#d9a441", build: 1.12, seed: 4, habit: "tap" },
  { skin: "#e0b08a", coat: "#8fb076", hair: "bun", hairTone: "#5a3a26", seed: 7, habit: "peek" },
];

/* ---------- building the solids ---------- */

const corner = (x, y, z) => [x, y, z];

/** The faces of an l × w × h box in the order paper covers them. */
function boxFaces(l, w, h, lid = true) {
  const p = corner;
  const mid = [l / 2, w / 2, h / 2];
  const out = [
    face(p(0, 0, 0), p(l, 0, 0), p(l, w, 0), p(0, w, 0), mid),
    face(p(0, w, 0), p(l, w, 0), p(l, w, h), p(0, w, h), mid),
    face(p(l, w, 0), p(l, 0, 0), p(l, 0, h), p(l, w, h), mid),
    face(p(l, 0, 0), p(0, 0, 0), p(0, 0, h), p(l, 0, h), mid),
    face(p(0, 0, 0), p(0, w, 0), p(0, w, h), p(0, 0, h), mid),
  ];
  if (lid) out.push(face(p(0, 0, h), p(l, 0, h), p(l, w, h), p(0, w, h), mid));
  return out;
}

/** A right-triangle prism lying on its long side's partner: legs a (across) and b (up). */
function triFaces(a, b, len) {
  const p = corner;
  const mid = [a / 3, len / 2, b / 3];
  const end = (y) => face(p(0, y, 0), p(a, y, 0), p(0, y, b), p(0, y, b), mid);
  return [
    face(p(0, 0, 0), p(a, 0, 0), p(a, len, 0), p(0, len, 0), mid),
    end(len),
    face(p(a, len, 0), p(a, 0, 0), p(0, 0, b), p(0, len, b), mid),
    face(p(0, 0, 0), p(0, len, 0), p(0, len, b), p(0, 0, b), mid),
    end(0),
  ];
}

/** A square pyramid from base and slant height; `sidesFirst` wraps the floor last. */
function pyrFaces(b, s, floorIn, sidesFirst) {
  const z = Math.sqrt(Math.max(0.04, s * s - (b * b) / 4));
  const p = corner;
  const apex = p(b / 2, b / 2, z);
  const mid = [b / 2, b / 2, z / 3];
  const base = [p(0, b, 0), p(b, b, 0), p(b, 0, 0), p(0, 0, 0)];
  const sides = base.map((c, i) => face(c, base[(i + 1) % 4], apex, apex, mid));
  if (!floorIn) return sides;
  const floor = face(p(0, 0, 0), p(b, 0, 0), p(b, b, 0), p(0, b, 0), mid);
  return sidesFirst ? [...sides, floor] : [floor, ...sides];
}

/** A box's net as six rectangles hinged on the middle one, folding away from us. */
function boxNet(l, w, h) {
  const rect = (id, x, y, a, b, parent, hinge) => ({
    id,
    pts: [
      [x, y],
      [x + a, y],
      [x + a, y + b],
      [x, y + b],
    ],
    parent,
    hinge,
    angle: parent === null ? 0 : Math.PI / 2,
  });
  // In paper order: the flap that ends up underneath first, the top of the box last.
  return [
    rect("lid", 0, -h - w, l, w, "back", [2, 3]),
    rect("left", -h, 0, h, w, "top", [1, 2]),
    rect("back", 0, -h, l, h, "top", [2, 3]),
    rect("right", l, 0, h, w, "top", [3, 0]),
    rect("front", 0, w, l, h, "top", [0, 1]),
    rect("top", 0, 0, l, w, null, null),
  ];
}

const faceOfPts = (p3, inside) => face(p3[0], p3[1], p3[2], p3[3], inside);

/** Bounds of a set of faces: centre and half-size. */
function boundsOf(faces) {
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  for (const f of faces)
    for (let i = 0; i < 12; i++) {
      lo[i % 3] = Math.min(lo[i % 3], f.q[i]);
      hi[i % 3] = Math.max(hi[i % 3], f.q[i]);
    }
  return {
    c: [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2],
    r: Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2,
  };
}

/** One fold position of a net, made the first time it is shown. */
function foldAt(mesh, step) {
  let m = mesh.steps[step];
  if (!m) {
    const faces = fold(mesh.net, step / 48).map((f) => faceOfPts(f.p3));
    m = mesh.steps[step] = { faces, ...boundsOf(faces), order: faces.map((_, i) => i), depth: new Float64Array(faces.length) };
  }
  return m;
}

const SIDES = [[0, 1, 0], [1, 0, 0], [0, -1, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]];

/** What a failed cube net looks like: every face that doubles up, and every side left open. */
function flaw(mesh) {
  const m = foldAt(mesh, 48);
  const mid = (f, k) => (f.q[k] + f.q[3 + k] + f.q[6 + k] + f.q[9 + k]) / 4;
  const centres = m.faces.map((f) => [mid(f, 0), mid(f, 1), mid(f, 2)]);
  const near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 0.01;
  const extra = [];
  for (let i = 0; i < 6; i++) {
    let under = 0;
    for (let j = 0; j < i; j++) if (near(centres[i], centres[j])) under++;
    if (under) extra.push({ i, up: under });
  }
  const c = m.c;
  const open = SIDES.filter((n) => !centres.some((p) => near(p, [c[0] + n[0] / 2, c[1] + n[1] / 2, c[2] + n[2] / 2])));
  // The four corners of each open side, to ring it.
  const holes = open.map((n) => {
    const axis = n.findIndex((v) => v);
    const [a, b] = [0, 1, 2].filter((k) => k !== axis);
    return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => {
      const p = [c[0] + n[0] / 2, c[1] + n[1] / 2, c[2] + n[2] / 2];
      p[a] += (i * 0.5);
      p[b] += (j * 0.5);
      return p;
    });
  });
  return { extra, open, holes };
}

/** The edges cardboard would split along: squares of a 2 × 2 block that no hinge holds together. */
function tears(net, cells) {
  const out = [];
  const EDGE = { "1,0": [1, 2], "-1,0": [3, 0], "0,1": [2, 3], "0,-1": [0, 1] };
  cells.forEach((a, i) =>
    cells.forEach((b, j) => {
      const side = EDGE[`${b[0] - a[0]},${b[1] - a[1]}`];
      if (side && net[i].parent !== j && net[j].parent !== i) out.push({ i, side });
    }),
  );
  return out;
}

/** The squares of a failed or finished crate that the student named. */
function marksOf(game, r, job, cells) {
  const picks = job ?? game.netPicks(r);
  const floor = game.startOf(r)[0];
  const at = (p) => (p ? cells.findIndex((c) => c[0] === p[0] && c[1] === p[1]) : -1);
  return [
    { i: at(floor), mark: "★" },
    { i: at(picks.lid), mark: "▲" },
    ...(picks.pair ?? []).map((p) => ({ i: at(p), mark: "●" })),
  ].filter((m) => m.i >= 0);
}
/** A flat net of an a × b × c box as rectangles [x, y, w, h], for the comparison strip. */
const flatBox = ([a, b, c]) => [
  [c, 0, a, c],
  [0, c, c, b],
  [c, c, a, b],
  [c + a, c, c, b],
  [c, c + b, a, c],
  [c, 2 * c + b, a, b],
];
const flatTent = ([b, s]) => [
  [s, s, b, b],
  [s, 0, b, s, "up"],
  [s, s + b, b, s, "down"],
  [0, s, s, b, "left"],
  [s + b, s, s, b, "right"],
];

function makeMesh(game, r, job, cells) {
  const mesh = { dims: [], lines: null, ticket: null };
  if (r.kind === "net") {
    mesh.net = crateNet(cells);
    mesh.steps = [];
    const why = job && !job.result.ok ? job.result.why : null;
    mesh.flaw = why === "overlap" ? flaw(mesh) : null;
    mesh.tear = why === "tear" && hasBlock(cells) ? tears(mesh.net, cells) : null;
  } else if (r.kind === "netarea") {
    mesh.net = boxNet(r.l, r.w, r.h);
    mesh.steps = [];
    mesh.dims = [String(r.l), String(r.w), String(r.h)];
  } else if (r.kind === "wrap" || r.kind === "paper" || r.kind === "tent") {
    let dims = job?.dims;
    if (r.kind === "paper") mesh.faces = dims ? boxFaces(...dims) : null;
    else if (r.kind === "tent") mesh.faces = dims ? pyrFaces(dims[0], dims[1], true, true) : null;
    else if (r.solid === "prism") mesh.faces = boxFaces(r.l, r.w, r.h);
    else if (r.solid === "open") mesh.faces = boxFaces(r.l, r.w, r.h, false);
    else if (r.solid === "tri") mesh.faces = triFaces(r.a, r.b, r.len);
    else mesh.faces = pyrFaces(r.b, r.s, r.solid === "pyramid", !!r.floorLast);
    if (mesh.faces) {
      Object.assign(mesh, boundsOf(mesh.faces));
      mesh.dims = (
        dims ??
        (r.solid === "tri" ? [r.a, r.b, r.len, r.c] : r.l === undefined ? [r.b, r.s] : [r.l, r.w, r.h])
      ).map(String);
    }
  } else if (r.kind === "fill" || r.kind === "edge") {
    const s = r.cube;
    mesh.s = s;
    // Before a height is named the walls stand at 2: they say nothing about the order.
    const h = r.kind === "fill" ? r.h : (job?.value ?? 2);
    mesh.size = [r.l, r.w, h];
    mesh.faces = boxFaces(r.l, r.w, h);
    let nx = Math.round(r.l / s);
    let ny = Math.round(r.w / s);
    const nz = Math.round(h / s);
    if (job && r.kind === "fill" && !r.block && !r.core) {
      // Rounding the edges down packs a smaller box, and leaves the part edges bare.
      const floor = [r.l, r.w, h].map(Math.floor);
      if (Math.abs(job.value - floor[0] * floor[1] * floor[2]) < 1e-9 && job.value < r.l * r.w * r.h) {
        nx = floor[0] / s;
        ny = floor[1] / s;
      }
    }
    // What already stands in the crate: a post, or the part packed by rounding down.
    const stands = r.block ? r.block.map((e) => Math.round(e / s)) : r.core ? [r.l, r.w, h].map((e) => Math.floor(e) / s) : null;
    fillGrid(mesh, nx, ny, nz, (x, y, z) =>
      stands && x < stands[0] && y < stands[1] && z < stands[2] ? (r.block ? -1 : -2) : 0,
    );
    let want = 0;
    if (job) want = r.kind === "edge" ? mesh.free : r.count ? job.cubes : Math.round(job.value / s ** 3);
    mesh.want = want;
    mesh.units = r.count && job ? job.value : null;
    mesh.dims = [String(r.l), String(r.w), r.kind === "fill" ? String(r.h) : job ? String(job.value) : "?"];
    mesh.c = [r.l / 2, r.w / 2, h / 2];
    mesh.r = Math.hypot(r.l, r.w, h + s) / 2;
  } else {
    // design, shelf: the box the student named, holding the order's cubes.
    const s = r.kind === "design" ? 1 : r.step;
    const count = Math.round((r.kind === "design" ? r.cubes : r.vol) / s ** 3);
    mesh.s = s;
    mesh.want = count;
    const dims = job?.dims;
    if (dims) {
      mesh.size = dims;
      mesh.faces = boxFaces(...dims);
      fillGrid(mesh, Math.round(dims[0] / s), Math.round(dims[1] / s), Math.round(dims[2] / s), () => 0);
      const big = r.kind === "shelf" ? r.max : 0;
      mesh.c = [dims[0] / 2, dims[1] / 2, dims[2] / 2];
      mesh.r = Math.hypot(Math.max(dims[0], big), Math.max(dims[1], big), Math.max(dims[2], big)) / 2;
      // Room beside a small box for the cubes that will not go in.
      if (count > mesh.free) mesh.r = Math.max(mesh.r, s * 4.2);
      mesh.dims = dims.map(String);
    } else {
      mesh.nx = Math.min(count, 12);
      mesh.c = [(mesh.nx * s * 1.35) / 2, (Math.ceil(count / mesh.nx) * s * 1.35) / 2, 0];
      mesh.r = Math.max(mesh.c[0], mesh.c[1]) * 1.05;
    }
    if (r.kind === "shelf") mesh.shelf = boxFaces(r.max, r.max, r.max);
  }
  // The slip is kept under its own words, so two benches can never share one by mistake.
  const lines = game.ticket(r);
  mesh.ticket = art.ticket(lines.join("|"), lines, 356);
  return mesh;
}

/** Cubes arrive layer by layer into every cell that is not already taken. */
function fillGrid(mesh, nx, ny, nz, taken) {
  const grid = new Int32Array(nx * ny * nz);
  let free = 0;
  for (let z = 0; z < nz; z++)
    for (let y = 0; y < ny; y++)
      for (let x = 0; x < nx; x++) grid[z * nx * ny + y * nx + x] = taken(x, y, z) || ++free;
  Object.assign(mesh, { grid, nx, ny, nz, free });
}

/** The highest layer the first `shown` cubes (or anything standing) reach. */
function reach(mesh, shown) {
  const { grid, nx, ny } = mesh;
  for (let i = grid.length - 1; i >= 0; i--)
    if (grid[i] === -1 || (grid[i] !== 0 && grid[i] <= shown)) return Math.floor(i / (nx * ny)) + 1;
  return 0;
}

const HEAP = 24;
/** Cubes that will not go in: heaped on the bench beside the box, and still falling if there are more. */
function leftovers(ctx, view, mesh, l, w, n, age, game) {
  if (n <= 0) return;
  const s = mesh.s;
  const right = view.sy > 0;
  const rows = Math.max(3, Math.min(6, Math.round(w / s)));
  for (let i = Math.min(n, HEAP) - 1; i >= 0; i--) {
    const col = Math.floor(i / rows) % 3;
    const up = Math.floor(i / (rows * 3));
    const x = right ? l + s * (0.5 + col * 1.15) : -s * (1.5 + col * 1.15);
    block(ctx, view, x, (i % rows) * s * 1.1, up * s, s, CUBE_PAINT.over);
  }
  if (n <= HEAP) return;
  // Too many to draw: they keep coming down.
  for (let i = 0; i < 6; i++) {
    const k = motion.calm ? i / 6 : (game.now * 0.9 + i / 6) % 1;
    const x = right ? l + s * 1.6 : -s * 2.6;
    block(ctx, view, x, ((i * 2) % rows) * s, s * (2 + (1 - k) * 7), s, CUBE_PAINT.over);
  }
}

/** The volume the student named, as unit cubes set out beside the crate. */
function unitBlocks(ctx, x, value) {
  const n = Math.min(24, Math.ceil(value - 1e-9));
  for (let i = 0; i < n; i++) {
    const px = x - 216 + (i % 3) * 27;
    const py = 200 + Math.floor(i / 3) * 27;
    const part = Math.min(1, value - i);
    ctx.fillStyle = "#8fb076";
    ctx.fillRect(px, py + 22 * (1 - part), 22, 22 * part);
    ctx.strokeStyle = "#f6e3b8";
    ctx.lineWidth = 2;
    ctx.strokeRect(px, py, 22, 22);
  }
}

/** A balance: the walls you built on one pan, the order on the other. It tips, and shows no number. */
function balance(ctx, x, heavy, k) {
  // Low on the board, clear of the height label of a tall crate.
  const cx = x - 168;
  const cy = 312;
  const tilt = (heavy ? 0.3 : -0.3) * outBounce(k);
  const dx = 52 * Math.cos(tilt);
  const dy = 52 * Math.sin(tilt);
  ctx.strokeStyle = "#f6e3b8";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx, cy + 92);
  ctx.moveTo(cx - 28, cy + 92);
  ctx.lineTo(cx + 28, cy + 92);
  // Your crate is the right-hand pan, nearest the crate on the board.
  ctx.moveTo(cx - dx, cy - dy);
  ctx.lineTo(cx + dx, cy + dy);
  ctx.stroke();
  for (let side = -1; side <= 1; side += 2) {
    const px = cx + side * dx;
    const py = cy + side * dy;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px - 20, py + 34);
    ctx.moveTo(px, py);
    ctx.lineTo(px + 20, py + 34);
    ctx.stroke();
    ctx.fillStyle = "#c99a5f";
    rr(ctx, px - 24, py + 34, 48, 7, 3);
    ctx.fill();
    if (side > 0) {
      ctx.fillStyle = "#d9a441";
      ctx.fillRect(px - 14, py + 14, 28, 20);
    } else {
      // The order slip.
      ctx.fillStyle = "#efe3c2";
      ctx.fillRect(px - 11, py + 10, 22, 24);
      ctx.fillStyle = PAL.navy;
      for (let i = 0; i < 3; i++) ctx.fillRect(px - 7, py + 15 + i * 6, 14, 2);
    }
  }
}

/* ---------- labels ---------- */

/** A measure pinned to the middle of an edge, pushed a little outward. */
function measure(ctx, view, text, x, y, z, dx = 0, dy = 0) {
  view.at(x, y, z);
  const px = view.px + dx;
  const py = view.py + dy;
  const w = 20 + text.length * 12;
  tag(ctx, px, py, w, 28, PAL.gold);
  ctx.font = FONT_DIM;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = PAL.cream;
  ctx.fillText(text, px, py + 1);
}

/** Length, width and height on the three edges we can see. */
function boxMeasures(ctx, view, d, l, w, h) {
  const y = view.cyaw > 0 ? w : 0;
  const x = view.sy > 0 ? l : 0;
  // A very thin box puts its two floor labels on top of each other: part them.
  view.at(l / 2, y, 0);
  const ax = view.px;
  view.at(x, w / 2, 0);
  const side = view.sy > 0 ? 1 : -1;
  const part = Math.max(0, 52 - Math.abs(view.px + side * 18 - ax)) / 2;
  measure(ctx, view, d[0], l / 2, y, 0, -side * part, 20);
  measure(ctx, view, d[1], x, w / 2, 0, side * (18 + part), 16);
  measure(ctx, view, d[2], view.sy > 0 ? 0 : l, y, h / 2, -26, 0);
}

/* ---------- the kinds ---------- */

const EDGE_BAD = "#ffd166";

function drawNet(ctx, view, bay, r, mesh, job, tick, age, game, x) {
  let k = job ? inOut(clamp01(tick / 120)) : 0;
  // Cardboard with four squares round a corner only gets this far.
  if (mesh.tear) k = Math.min(k, 0.34);
  const m = foldAt(mesh, Math.round(k * 48));
  const [cols, rows] = sheetOf(r);
  const flat = [cols / 2, rows / 2, 0];
  view.cx = flat[0] + (m.c[0] - flat[0]) * k;
  view.cy = flat[1] + (m.c[1] - flat[1]) * k;
  view.cz = flat[2] + (m.c[2] - flat[2]) * k;
  const flatScale = Math.min(330 / cols, 216 / rows);
  view.scale = flatScale + (110 - flatScale) * k;
  view.ox = x;
  view.oy = SOLID_Y + 14 - 8 * k;
  view.set((0.6 + game.drag) * k + bay.turn.x, 1.42 - 0.84 * k + bay.tip.x);
  // The sheet the net is cut from.
  if (k < 0.99) {
    ctx.globalAlpha = 1 - k;
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const hole = r.holes?.some((h) => h[0] === i && h[1] === j);
        view.at(i + 0.04, j + 0.04, 0);
        const ax = view.px;
        const ay = view.py;
        view.at(i + 0.96, j + 0.96, 0);
        const w = view.px - ax;
        const h = view.py - ay;
        ctx.fillStyle = hole ? "#4a2c18" : "rgba(233,203,150,.14)";
        rr(ctx, Math.min(ax, ax + w), Math.min(ay, ay + h), Math.abs(w), Math.abs(h), Math.min(4, Math.abs(h) / 2, Math.abs(w) / 2));
        ctx.fill();
        if (hole) {
          ctx.fillStyle = "#0e2b33";
          ctx.beginPath();
          ctx.ellipse(ax + w / 2, ay + h / 2, Math.abs(w) * 0.3, Math.abs(h) * 0.27, 0.4, 0, 7);
          ctx.fill();
          ctx.strokeStyle = "#8a5a34";
          ctx.lineWidth = 2.5;
          ctx.stroke();
        }
      }
    ctx.globalAlpha = 1;
  }
  // Far to near, without making anything new: an insertion sort over six.
  const { order, depth, faces } = m;
  for (let i = 0; i < faces.length; i++) {
    const q = faces[i].q;
    depth[i] = view.at((q[0] + q[6]) / 2, (q[1] + q[7]) / 2, (q[2] + q[8]) / 2);
  }
  for (let i = 1; i < order.length; i++) {
    const v = order[i];
    let j = i - 1;
    while (j >= 0 && depth[order[j]] > depth[v]) {
      order[j + 1] = order[j];
      j--;
    }
    order[j + 1] = v;
  }
  const bad = mesh.flaw && tick >= 120;
  const given = r.start ?? game.startOf(r);
  for (let n = 0; n < order.length; n++) {
    const i = order[n];
    const f = faces[i];
    const cell = bay.cells[i];
    const start = given.some((s) => s[0] === cell[0] && s[1] === cell[1]);
    const inside = view.facing(f.n[0], f.n[1], f.n[2]) > 0 && k > 0.05;
    drawFace(ctx, view, f, start ? "kraftStart" : "kraft", 1, "rgba(52,28,8,.85)", 2.2, 1, inside && k > 0.5);
  }
  if (mesh.tear && tick >= 40) torn(ctx, view, faces, mesh.tear);
  if (mesh.marks) badges(ctx, view, m, mesh.marks, k > 0.5);
  if (bad) {
    // Each doubled face slides out of its twin, so all of them are plain to see.
    const slide = 0.34 * outBounce(clamp01(age / 0.8));
    for (const { i: n, up } of mesh.flaw.extra) {
      const f = faces[n];
      const dx = (f.q[0] + f.q[6]) / 2 - m.c[0];
      const dy = (f.q[1] + f.q[7]) / 2 - m.c[1];
      const dz = (f.q[2] + f.q[8]) / 2 - m.c[2];
      const len = Math.hypot(dx, dy, dz) || 1;
      const out = slide * up;
      view.cx -= (dx / len) * out;
      view.cy -= (dy / len) * out;
      view.cz -= (dz / len) * out;
      ctx.globalAlpha = 0.9;
      drawFace(ctx, view, f, "paper", 1, EDGE_BAD, 4);
      ctx.globalAlpha = 1;
      view.cx += (dx / len) * out;
      view.cy += (dy / len) * out;
      view.cz += (dz / len) * out;
    }
    // Every open side is ringed.
    ctx.setLineDash(DASH);
    ctx.strokeStyle = EDGE_BAD;
    ctx.lineWidth = 4;
    for (const hole of mesh.flaw.holes) {
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        view.at(hole[i][0], hole[i][1], hole[i][2]);
        if (i) ctx.lineTo(view.px, view.py);
        else ctx.moveTo(view.px, view.py);
      }
      ctx.closePath();
      ctx.stroke();
    }
    ctx.setLineDash(NO_DASH);
    if (mesh.flaw.open.length) marbles(ctx, view, m.c, mesh.flaw.open[0], age);
  }
  if (job?.result.ok && tick >= 120) seal(ctx, view, m.c[0], m.c[1], m.c[2] + 0.5, age, 112);
}

/** A jagged rip along each edge that came apart. */
function torn(ctx, view, faces, list) {
  ctx.strokeStyle = "#ff8a5c";
  ctx.lineWidth = 4;
  for (const { i, side } of list) {
    const q = faces[i].q;
    const a = side[0] * 3;
    const b = side[1] * 3;
    ctx.beginPath();
    for (let n = 0; n <= 8; n++) {
      const t = n / 8;
      view.at(q[a] + (q[b] - q[a]) * t, q[a + 1] + (q[b + 1] - q[a + 1]) * t, q[a + 2] + (q[b + 2] - q[a + 2]) * t);
      const jag = n > 0 && n < 8 ? (n % 2 ? 5 : -5) : 0;
      if (n) ctx.lineTo(view.px + jag, view.py + jag);
      else ctx.moveTo(view.px, view.py);
    }
    ctx.stroke();
  }
}

/** ★ floor, ▲ lid, ● the other pair: pinned to the faces we can see. */
function badges(ctx, view, m, marks, folded) {
  ctx.font = FONT_DIM;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const { i, mark } of marks) {
    const q = m.faces[i].q;
    // A mark on a side turned away is not drawn: it would read as a mark on this side.
    if (folded && !faceShown(view, q, m.c)) continue;
    view.at((q[0] + q[6]) / 2, (q[1] + q[7]) / 2, (q[2] + q[8]) / 2);
    ctx.fillStyle = "rgba(7,27,38,.85)";
    ctx.beginPath();
    ctx.arc(view.px, view.py, 14, 0, 7);
    ctx.fill();
    ctx.fillStyle = PAL.gold;
    ctx.fillText(mark, view.px, view.py + 1);
  }
}

/** The test load pours out of the open side and rolls away. */
function marbles(ctx, view, c, n, age) {
  for (let i = 0; i < 7; i++) {
    const a = age - 0.5 - i * 0.09;
    if (a <= 0) continue;
    const drop = clamp01(a / 0.3);
    const go = clamp01((a - 0.3) / 0.9);
    const side = ((i * 37) % 7) / 7 - 0.5;
    let x = c[0] + side * 0.3;
    let y = c[1] - side * 0.2;
    let z = c[2] + 1.6 * (1 - drop * drop) - 0.3 * drop;
    const reach = go * (1.1 + (i % 3) * 0.3);
    x += n[0] * reach + side * go * Math.abs(n[1]) * 1.4;
    y += n[1] * reach + side * go * Math.abs(n[0]) * 1.4;
    if (n[2] > 0) {
      x += side * go * 2.6;
      y += go * 1.2;
      z += 1.4 * Math.sin(go * Math.PI) - 0.9 * go * go;
    } else z -= (n[2] < 0 ? 1 : 0.45) * go * go;
    view.at(x, y, z);
    const r = view.scale * 0.11;
    ctx.fillStyle = i % 2 ? "#d9a441" : "#bfe6e0";
    ctx.beginPath();
    ctx.arc(view.px, view.py, r, 0, 7);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.75)";
    ctx.beginPath();
    ctx.arc(view.px - r * 0.3, view.py - r * 0.35, r * 0.3, 0, 7);
    ctx.fill();
  }
}

/** The inspector's stamp comes down on a good job. */
function seal(ctx, view, x, y, z, age, dx = 0) {
  view.at(x, y, z);
  const k = clamp01((age - 0.15) / 0.25);
  if (k <= 0) return;
  const s = 1 + (1 - k) * 1.6;
  // `dx` sets it beside the work, so it never covers a mark on the lid.
  const px = view.px + dx;
  // Never up under the order slip.
  const py = Math.max(218, view.py - 34 - (1 - k) * 60);
  glow(ctx, px, py, 70 * s, "rgba(160,226,160,.55)", k);
  ctx.globalAlpha = k;
  ctx.fillStyle = "#2f7d5c";
  ctx.beginPath();
  ctx.arc(px, py, 22 * s, 0, 7);
  ctx.fill();
  ctx.strokeStyle = "#f6e3b8";
  ctx.lineWidth = 3 * s;
  ctx.stroke();
  ctx.lineWidth = 5 * s;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(px - 10 * s, py);
  ctx.lineTo(px - 2 * s, py + 9 * s);
  ctx.lineTo(px + 12 * s, py - 9 * s);
  ctx.stroke();
  ctx.lineCap = "butt";
  ctx.globalAlpha = 1;
}

function drawNetArea(ctx, view, bay, r, mesh, job, tick, age, game, x) {
  // A wrong amount stays flat: the bare squares are the evidence.
  const k = job && (job.result.ok || job.value > 2 * (r.l * r.w + r.l * r.h + r.w * r.h)) ? inOut(clamp01((tick - 70) / 50)) : 0;
  const m = foldAt(mesh, Math.round(k * 48));
  const flat = [r.l / 2, 0, 0];
  view.cx = flat[0] + (m.c[0] - flat[0]) * k;
  view.cy = flat[1] + (m.c[1] - flat[1]) * k;
  view.cz = flat[2] + (m.c[2] - flat[2]) * k;
  const flatScale = Math.min(360 / (r.l + 2 * r.h), 198 / (2 * r.w + 2 * r.h));
  view.scale = flatScale + (105 / m.r - flatScale) * k;
  view.ox = x;
  view.oy = SOLID_Y + 16 - 10 * k;
  view.set((0.6 + game.drag) * k + bay.turn.x, 1.45 - 0.87 * k + bay.tip.x);
  const { order, depth, faces } = m;
  for (let i = 0; i < faces.length; i++) {
    const q = faces[i].q;
    depth[i] = view.at((q[0] + q[6]) / 2, (q[1] + q[7]) / 2, (q[2] + q[8]) / 2);
  }
  for (let i = 1; i < order.length; i++) {
    const v = order[i];
    let j = i - 1;
    while (j >= 0 && depth[order[j]] > depth[v]) {
      order[j + 1] = order[j];
      j--;
    }
    order[j + 1] = v;
  }
  const paint = job ? job.value * clamp01(tick / 66) : 0;
  const mid = m.c;
  for (let n = 0; n < order.length; n++) {
    const i = order[n];
    const f = faces[i];
    let before = 0;
    for (let j = 0; j < i; j++) before += faces[j].area;
    const g = clamp01((paint - before) / f.area);
    if (k > 0.5) {
      // Once folded, draw only the faces whose outside is towards us.
      const q = f.q;
      const dx = (q[0] + q[6]) / 2 - mid[0];
      const dy = (q[1] + q[7]) / 2 - mid[1];
      const dz = (q[2] + q[8]) / 2 - mid[2];
      if (view.facing(dx, dy, dz) <= 0) continue;
    }
    drawFace(ctx, view, f, "kraft", 1, "rgba(52,28,8,.85)", 2.4);
    if (g > 0) drawFace(ctx, view, f, "paint", g, "#a7dcd8", 2);
  }
  if (job && !job.result.ok && job.value > r.l * r.w * r.h && tick >= 66 && paint > 0) {
    let all = 0;
    for (const f of faces) all += f.area;
    if (paint > all) drips(ctx, view, m, age);
  }
  if (k < 0.05) {
    measure(ctx, view, mesh.dims[0], r.l / 2, r.w + r.h, 0, 0, 16);
    measure(ctx, view, mesh.dims[2], r.l, r.w + r.h / 2, 0, 22, 0);
    measure(ctx, view, mesh.dims[1], r.l + r.h, r.w / 2, 0, 22, 0);
  } else if (k > 0.99) boxMeasures(ctx, view, mesh.dims, r.l, r.w, r.h);
  if (job?.result.ok && tick >= 125) seal(ctx, view, m.c[0], m.c[1], m.c[2] + m.r * 0.6, age);
}

/** Paint that had nowhere to go runs off the finished box. */
function drips(ctx, view, m, age) {
  ctx.fillStyle = "#2ab3ad";
  for (let i = 0; i < 9; i++) {
    const a = (age * 0.8 + i * 0.13) % 1;
    view.at(m.c[0] + Math.cos(i * 2.4) * m.r * 0.7, m.c[1] + Math.sin(i * 2.4) * m.r * 0.6, m.c[2] - a * m.r);
    ctx.beginPath();
    ctx.ellipse(view.px, view.py + a * 40, 3.2, 6, 0, 0, 7);
    ctx.fill();
  }
}

function drawWrapped(ctx, view, bay, r, mesh, job, tick, age, game, x) {
  const { faces } = mesh;
  view.cx = mesh.c[0];
  view.cy = mesh.c[1];
  view.cz = mesh.c[2];
  view.scale = 101 / mesh.r;
  view.ox = x;
  view.oy = SOLID_Y + 4;
  view.set(0.6 + game.drag + bay.turn.x, 0.55 + bay.tip.x);
  const given = r.kind === "wrap" ? job?.value : r.area;
  const paper = job ? given * clamp01(tick / 118) : 0;
  const inOpen = r.solid === "open" || r.solid === "roof";
  if (inOpen)
    for (let i = 0; i < faces.length; i++) {
      const f = faces[i];
      if (view.facing(f.n[0], f.n[1], f.n[2]) <= 0) drawFace(ctx, view, f, "pine", 1, undefined, 2, -1, true);
    }
  let before = 0;
  for (let i = 0; i < faces.length; i++) {
    const f = faces[i];
    const k = clamp01((paper - before) / f.area);
    before += f.area;
    if (view.facing(f.n[0], f.n[1], f.n[2]) <= 0.001) continue;
    drawFace(ctx, view, f, "pine");
    // A triangle filled to height g holds 1 − (1 − g)² of its area.
    if (k > 0) drawFace(ctx, view, f, "paper", f.tri ? 1 - Math.sqrt(1 - k) : k, "#f2b84b", 2.4);
    // Out of material: what stayed bare is ringed, even a face that only shows its shadow side.
    if (k < 1 && job && !job.result.ok && tick >= 118) tint(ctx, view, f, "rgba(255,236,190,.16)", EDGE_BAD, 3);
  }
  if (job && paper > before + 1e-9 && tick >= 110) {
    // Extra paper: one flap size, whatever is left over, so it does not measure the miss.
    const wave = motion.calm ? 0 : Math.sin(game.now * 5) * 0.06;
    view.at(mesh.c[0], mesh.c[1], mesh.c[2] + mesh.r * 0.55);
    const s = view.scale * mesh.r * 0.5;
    const up = outBounce(clamp01((tick - 110) / 30));
    ctx.fillStyle = "#d9734e";
    ctx.strokeStyle = "#f6e3b8";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(view.px, view.py);
    ctx.quadraticCurveTo(view.px + s * 0.7, view.py - s * (1.1 + wave) * up, view.px + s * 1.5, view.py - s * 0.5 * up);
    ctx.lineTo(view.px + s * 1.25, view.py + s * 0.25);
    ctx.quadraticCurveTo(view.px + s * 0.6, view.py - s * 0.3 * up, view.px, view.py);
    ctx.fill();
    ctx.stroke();
  }
  const d = mesh.dims;
  if (r.kind === "paper" || r.solid === "prism" || r.solid === "open") {
    const dims = r.kind === "paper" ? job.dims : null;
    boxMeasures(ctx, view, d, dims ? dims[0] : r.l, dims ? dims[1] : r.w, dims ? dims[2] : r.h);
  } else if (r.solid === "tri") {
    const y = view.cyaw > 0 ? r.len : 0;
    measure(ctx, view, d[0], r.a / 2, y, 0, 0, 20);
    measure(ctx, view, d[1], 0, y, r.b / 2, -22, 0);
    measure(ctx, view, d[3], r.a / 2, y, r.b / 2, 16, -18);
    measure(ctx, view, d[2], view.sy > 0 ? r.a : 0, r.len / 2, 0, 22, 14);
  } else {
    const b = r.kind === "tent" ? job.dims[0] : r.b;
    const z = faces[0].q[8];
    const y = view.cyaw > 0 ? b : 0;
    measure(ctx, view, d[0], b / 2, y, 0, 0, 20);
    // The slant height runs up the middle of a face, from the middle of its edge.
    view.at(b / 2, y, 0);
    const ax = view.px;
    const ay = view.py;
    view.at(b / 2, b / 2, z);
    ctx.setLineDash(DASH);
    ctx.strokeStyle = "#f6e3b8";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(view.px, view.py);
    ctx.stroke();
    ctx.setLineDash(NO_DASH);
    measure(ctx, view, d[1], b / 2, (y + b / 2) / 2, z / 2, -24, 0);
  }
  if (job?.result.ok && tick >= 125) seal(ctx, view, mesh.c[0], mesh.c[1], mesh.c[2] + mesh.r * 0.6, age);
}
const DASH = [6, 5];
const NO_DASH = [];

/** A roll of paper waiting on the turntable. */
function roll(ctx, x, y) {
  ctx.fillStyle = "rgba(2,13,18,.4)";
  ctx.beginPath();
  ctx.ellipse(x, y + 62, 118, 12, 0, 0, 7);
  ctx.fill();
  ctx.fillStyle = "#c65c3c";
  rr(ctx, x - 104, y - 6, 208, 66, 30);
  ctx.fill();
  ctx.fillStyle = "rgba(255,230,180,.3)";
  rr(ctx, x - 96, y + 2, 188, 11, 5);
  ctx.fill();
  ctx.fillStyle = "#f6e3b8";
  ctx.beginPath();
  ctx.ellipse(x + 92, y + 27, 15, 33, 0, 0, 7);
  ctx.fill();
  ctx.strokeStyle = "#8a5a34";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(x + 92, y + 27, 6, 13, 0, 0, 7);
  ctx.stroke();
}

function drawFill(ctx, view, bay, r, mesh, job, tick, age, game, x) {
  const [l, w, h] = mesh.size;
  const s = mesh.s;
  view.cx = mesh.c[0];
  view.cy = mesh.c[1];
  view.cz = mesh.c[2];
  view.scale = 101 / mesh.r;
  view.ox = x;
  view.oy = SOLID_Y + 2;
  view.set(0.6 + game.drag + bay.turn.x, 0.55 + bay.tip.x);
  const faces = mesh.faces;
  // The crate: its far walls, then the floor boards.
  drawFace(ctx, view, faces[0], "pine", 1, undefined, 2, -1, true);
  for (let i = 1; i < 5; i++) {
    const f = faces[i];
    if (view.facing(f.n[0], f.n[1], f.n[2]) <= 0) tint(ctx, view, f, "rgba(167,220,216,.16)", "rgba(246,227,184,.55)", 2);
  }
  const shown = job ? Math.round(mesh.want * clamp01(tick / 112)) : 0;
  voxels(ctx, view, mesh.grid, mesh.nx, mesh.ny, mesh.nz, s, Math.min(shown, mesh.free), CUBE_PAINT.gold);
  // The near walls are glass in a timber frame.
  for (let i = 1; i < 5; i++) {
    const f = faces[i];
    if (view.facing(f.n[0], f.n[1], f.n[2]) > 0) {
      tint(ctx, view, f, "rgba(190,236,232,.08)", "#8a5a34", 5);
      tint(ctx, view, f, "", "rgba(255,230,180,.55)", 1.4);
    }
  }
  leftovers(ctx, view, mesh, l, w, shown - mesh.free, age, game);
  if (job && tick >= 112) lid(ctx, view, mesh, l, w, h, shown, tick, age, job.result.ok);
  boxMeasures(ctx, view, mesh.dims, l, w, h);
  if (mesh.units !== null && mesh.units !== undefined && tick >= 60) unitBlocks(ctx, x, mesh.units);
  if (r.kind === "edge" && job && !job.result.ok && tick >= 112)
    balance(ctx, x, h * l * w > r.vol, motion.calm ? 1 : clamp01((tick - 112) / 36));
}

/** The lid comes down: flush on a full crate, through to the cubes of a short one, tipped on a pile. */
function lid(ctx, view, mesh, l, w, h, shown, tick, age, ok) {
  const over = shown > mesh.free;
  const rest = ok || shown >= mesh.free ? h : reach(mesh, shown) * mesh.s;
  const fall = outBounce(clamp01((tick - 112) / 36));
  const z = h + 1.7 + (rest - h - 1.7) * fall;
  const rock = over && !motion.calm ? Math.sin(age * 9) * Math.exp(-age * 2) * 0.25 : 0;
  const tip = over ? 0.14 * Math.min(1, l) : 0;
  const t = mesh.lidFace || (mesh.lidFace = face([0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]));
  const q = t.q;
  q[0] = 0;
  q[1] = 0;
  q[2] = z - tip - rock + (over ? tip : 0);
  q[3] = l;
  q[4] = 0;
  q[5] = z + tip + rock + (over ? tip : 0);
  q[6] = l;
  q[7] = w;
  q[8] = z + tip + rock + (over ? tip : 0);
  q[9] = 0;
  q[10] = w;
  q[11] = z - tip - rock + (over ? tip : 0);
  t.w = l;
  t.h = w;
  t.n[2] = 1;
  ctx.globalAlpha = ok ? 1 : 0.82;
  drawFace(ctx, view, t, "pine", 1, ok ? "#8a5a34" : EDGE_BAD, ok ? 2.5 : 3.5);
  ctx.globalAlpha = 1;
  if (ok) seal(ctx, view, l / 2, w / 2, h, age);
}

function drawDesign(ctx, view, bay, r, mesh, job, tick, age, game, x) {
  view.cx = mesh.c[0];
  view.cy = mesh.c[1];
  view.cz = mesh.c[2];
  view.ox = x;
  view.oy = SOLID_Y - 8;
  view.scale = 92 / mesh.r;
  const s = mesh.s;
  if (!job?.dims) {
    // Nothing designed yet: just the cubes, set out on the turntable.
    view.set(0.6 + game.drag + bay.turn.x, 0.75);
    view.oy = SOLID_Y + 10;
    view.scale = 130 / mesh.r;
    const rows = Math.ceil(mesh.want / mesh.nx);
    for (let j = 0; j < rows; j++) {
      const y = view.cyaw > 0 ? j : rows - 1 - j;
      for (let i = 0; i < mesh.nx; i++) {
        const a = view.sy > 0 ? i : mesh.nx - 1 - i;
        if (y * mesh.nx + a < mesh.want) block(ctx, view, a * s * 1.35, y * s * 1.35, 0, s, CUBE_PAINT.gold);
      }
    }
    return;
  }
  view.set(0.6 + game.drag + bay.turn.x, 0.55 + bay.tip.x);
  const [l, w, h] = mesh.size;
  // The shelf it must fit: a frame of the largest side allowed.
  if (mesh.shelf)
    for (let i = 1; i < 6; i++) tint(ctx, view, mesh.shelf[i], "", "rgba(246,227,184,.34)", 2);
  const faces = mesh.faces;
  drawFace(ctx, view, faces[0], "pine", 1, undefined, 2, -1, true);
  for (let i = 1; i < 6; i++) {
    const f = faces[i];
    if (view.facing(f.n[0], f.n[1], f.n[2]) <= 0) tint(ctx, view, f, "rgba(167,220,216,.14)", "rgba(246,227,184,.5)", 2);
  }
  const shown = Math.round(mesh.want * clamp01(tick / 112));
  const paint = job.result.ok && tick > 120 ? CUBE_PAINT.sage : CUBE_PAINT.gold;
  voxels(ctx, view, mesh.grid, mesh.nx, mesh.ny, mesh.nz, s, Math.min(shown, mesh.free), paint);
  for (let i = 1; i < 6; i++) {
    const f = faces[i];
    if (view.facing(f.n[0], f.n[1], f.n[2]) > 0) {
      tint(ctx, view, f, "rgba(190,236,232,.07)", tick > 120 && !job.result.ok ? EDGE_BAD : "#c08c52", 4);
    }
  }
  leftovers(ctx, view, mesh, l, w, shown - mesh.free, age, game);
  boxMeasures(ctx, view, mesh.dims, l, w, h);
  if (job.result.ok && tick >= 125) seal(ctx, view, l / 2, w / 2, h, age);
}

/** Every build at this bench laid flat at one scale: how much cardboard each one takes. */
function compare(ctx, r, bay, x) {
  const found = r.found;
  const tried = bay.tried;
  const n = tried.length;
  if (!n || r.kind === "net") return;
  const tent = r.kind === "tent";
  const nets = bay.flat && bay.flatN === n && bay.flatLast === tried[n - 1] ? bay.flat : null;
  let flats = nets;
  if (!flats) {
    const list = tried.map((d) => (tent ? flatTent(d) : flatBox(d)));
    const size = list.map((f) => [
      Math.max(...f.map((q) => q[0] + q[2])),
      Math.max(...f.map((q) => q[1] + q[3])),
    ]);
    const k = Math.min(80 / Math.max(...size.map((z) => z[0])), 50 / Math.max(...size.map((z) => z[1])));
    flats = bay.flat = list.map((f, i) => ({
      f,
      k,
      w: size[i][0] * k,
      h: size[i][1] * k,
      key: [...tried[i]].sort((a, b) => a - b).join("."),
    }));
    if (tent) flats.forEach((t, i) => (t.key = tried[i].join(".")));
    bay.flatN = n;
    bay.flatLast = tried[n - 1];
  }
  // Down the left of the board, clear of the solid and its measures.
  const cx = x - 178;
  for (let i = 0; i < n; i++) {
    const t = flats[i];
    const y = 172 + i * 64;
    let good = false;
    for (let j = 0; j < (found?.length ?? 0); j++) if (found[j].key === t.key) good = true;
    ctx.fillStyle = i === n - 1 ? "rgba(246,227,184,.14)" : "rgba(246,227,184,.05)";
    rr(ctx, cx - 45, y, 90, 60, 8);
    ctx.fill();
    ctx.fillStyle = good ? "#8fb076" : "#c99a5f";
    ctx.strokeStyle = "#3a2410";
    ctx.lineWidth = 1;
    const ox = cx - t.w / 2;
    const oy = y + 30 - t.h / 2;
    for (let j = 0; j < t.f.length; j++) {
      const q = t.f[j];
      const a = ox + q[0] * t.k;
      const b = oy + q[1] * t.k;
      const w = q[2] * t.k;
      const h = q[3] * t.k;
      ctx.beginPath();
      if (q[4] === "up") {
        ctx.moveTo(a, b + h);
        ctx.lineTo(a + w / 2, b);
        ctx.lineTo(a + w, b + h);
      } else if (q[4] === "down") {
        ctx.moveTo(a, b);
        ctx.lineTo(a + w / 2, b + h);
        ctx.lineTo(a + w, b);
      } else if (q[4] === "left") {
        ctx.moveTo(a + w, b);
        ctx.lineTo(a, b + h / 2);
        ctx.lineTo(a + w, b + h);
      } else if (q[4] === "right") {
        ctx.moveTo(a, b);
        ctx.lineTo(a + w, b + h / 2);
        ctx.lineTo(a, b + h);
      } else ctx.rect(a, b, w, h);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }
}

/** The nets found so far on a net bench, as small shapes. */
function foundNets(ctx, r, x) {
  const found = r.found;
  if (!found?.length) return;
  const n = Math.min(found.length, 5);
  for (let i = 0; i < n; i++) {
    const cells = found[found.length - n + i].cells;
    let mx = 9;
    let my = 9;
    for (let j = 0; j < cells.length; j++) {
      mx = Math.min(mx, cells[j][0]);
      my = Math.min(my, cells[j][1]);
    }
    const cx = x - 196 + i * 66;
    ctx.fillStyle = "#8fb076";
    ctx.strokeStyle = "#1d3a2c";
    ctx.lineWidth = 1.4;
    for (let j = 0; j < cells.length; j++) {
      ctx.fillRect(cx + (cells[j][0] - mx) * 10, 374 + (cells[j][1] - my) * 10, 10, 10);
      ctx.strokeRect(cx + (cells[j][0] - mx) * 10, 374 + (cells[j][1] - my) * 10, 10, 10);
    }
  }
}

/** Where the board should turn to, so a miss shows its own evidence. */
function aim(bay, r, mesh, job, tick, age, yaw, pitch) {
  bay.turnTo = 0;
  bay.tipTo = 0;
  if (!job || job.result.ok || tick < 118 || age > LONG_AGO - 1) return;
  let n = null;
  if (r.kind === "net") n = mesh.flaw?.open[0];
  else if (mesh.faces && (r.kind === "wrap" || r.kind === "paper" || r.kind === "tent")) {
    const given = r.kind === "wrap" ? job.value : r.area;
    let before = 0;
    for (const f of mesh.faces) {
      before += f.area;
      if (before > given + 1e-9) {
        n = f.n;
        break;
      }
    }
  }
  if (!n) return;
  if (Math.abs(n[2]) < 0.9) {
    let d = Math.atan2(n[0], n[1]) - yaw - 0.2;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    bay.turnTo = d;
  } else if (n[2] < 0) bay.tipTo = -0.7 - pitch;
}

function drawRoom(ctx, game, stage, r, g, t, dt) {
  const bay = stage.bay(r.i);
  const x = r.bench + art.BOARD.dx + art.BOARD.w / 2;
  put(ctx, art.board(), r.bench + art.BOARD.dx - 20, art.BOARD.y - 20);
  // The lamp over the board.
  const lx = x - 45;
  put(ctx, art.lamp(), lx, 12);
  if (!motion.low && !motion.plain) {
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = r.done ? 0.62 : 0.4;
    put(ctx, art.lampLight(), x - 230, 70);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }

  const editing = r.kind === "net" && game.editing(r);
  const job = editing || (r.kind === "design" && game.editing(r)) ? null : r.job;
  const cells = r.kind === "net" ? (job ? job.cells : game.netCells(r)) : null;
  if (!bay.mesh || bay.job !== job || bay.cells !== cells || bay.lang !== game.lang) {
    bay.mesh = makeMesh(game, r, job, cells);
    bay.job = job;
    bay.cells = cells;
    bay.lang = game.lang;
  }
  const mesh = bay.mesh;
  if (r.kind === "net") {
    // Named squares are pinned to their faces; the list is remade only when a pick changes.
    const picks = job ?? game.netPicks(r);
    if (mesh.picked !== picks) {
      mesh.picked = picks;
      mesh.marks = marksOf(game, r, job, cells);
    }
  }
  const tick = job ? (motion.calm ? 150 : job.t) : 0;
  const age = motion.calm ? 9 : Math.min(LONG_AGO, t - bay.at);

  const yaw = 0.6 + game.drag;
  aim(bay, r, mesh, job, tick, age, yaw, 0.55);
  if (motion.calm) {
    bay.turn.set(bay.turnTo);
    bay.tip.set(bay.tipTo);
  } else {
    bay.turn.step(bay.turnTo, dt);
    bay.tip.step(bay.tipTo, dt);
  }

  const view = stage.view;
  // A soft shadow on the turntable under whatever is being made.
  contact(ctx, x, 428, 110, 0.55);
  if (r.kind === "net") drawNet(ctx, view, bay, r, mesh, job, tick, age, game, x);
  else if (r.kind === "netarea") drawNetArea(ctx, view, bay, r, mesh, job, tick, age, game, x);
  else if (r.kind === "fill" || r.kind === "edge") drawFill(ctx, view, bay, r, mesh, job, tick, age, game, x);
  else if (r.kind === "design" || r.kind === "shelf") drawDesign(ctx, view, bay, r, mesh, job, tick, age, game, x);
  else if (mesh.faces) drawWrapped(ctx, view, bay, r, mesh, job, tick, age, game, x);
  else roll(ctx, x, SOLID_Y - 10);
  // The title shot keeps the board clear behind the words.
  if (game.mode !== "title") put(ctx, mesh.ticket, x - mesh.ticket.w / 2, art.BOARD.y);
  if (r.kind === "net") foundNets(ctx, r, x);
  else compare(ctx, r, bay, x);
}

/** The sliding door, the parcel on its shelf, and the customer waiting for it. */
function drawBay(ctx, game, stage, r, g, t, dt, world) {
  const bay = stage.bay(r.i);
  const open = g.open ? 1 : 0;
  if (motion.calm) bay.door.set(open);
  else bay.door.step(open, dt);
  const lift = bay.door.x * 300;
  ctx.save();
  ctx.beginPath();
  ctx.rect(g.x - 30, 56, 90, FLOOR - 56);
  ctx.clip();
  put(ctx, art.door(), g.x - 9, 116 - lift);
  ctx.restore();
  if (r.done) {
    // Finished work goes up on the shelf, and the bay lights up.
    const since = motion.calm ? 9 : t - bay.solvedAt;
    const drop = 1 - outBounce(clamp01((since - 0.3) / 0.8));
    const kind = r.kind === "tent" || r.solid === "pyramid" || r.solid === "roof" ? "tent" : r.kind === "fill" || r.kind === "edge" ? "fill" : r.kind === "wrap" || r.kind === "paper" ? "wrap" : "net";
    const px = r.x0 + 862;
    put(ctx, art.parcel(kind), px, 280 - drop * 190);
    if (drop > 0.02) {
      ctx.strokeStyle = "#c9b27c";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px + 40, 58);
      ctx.lineTo(px + 40, 290 - drop * 190);
      ctx.stroke();
    }
    glow(ctx, r.x0 + 902, 262, 66, "rgba(255,206,110,.5)", 0.7);
  }
  const who = bay.who;
  const p = game.pose;
  p.x = r.x0 + 168;
  p.y = FLOOR - 4;
  p.t = t;
  const age = t - bay.at;
  p.mood = r.done || (bay.ok && age < 4) ? "glad" : age < 1.6 ? "gasp" : age < 5 ? "sad" : "wait";
  p.look.x = 1;
  p.look.y = -0.3;
  contact(ctx, p.x, p.y + 4, 28, 0.45);
  who.draw(ctx, p);
}

export function draw(ctx, w, t, game) {
  const stage = game.stage;
  const cam = game.camera;
  const dt = Math.min(0.05, Math.max(0, t - stage.t));
  stage.t = t;
  const left = cam.x - 40;
  const right = cam.x + cam.viewW + 40;
  const bays = w.rooms.length + 1;
  for (let i = 0; i < bays; i++) {
    const x0 = i * ROOM;
    if (x0 + ROOM < left || x0 > right) continue;
    slab(ctx, art.wall(), x0, 0);
    slab(ctx, art.floor(), x0, FLOOR);
  }
  // The loading door at the far end, lit when the last order is done.
  const e = w.exit;
  put(ctx, art.loadingDoor(), e.x - 30, FLOOR - 212);
  if (w.rooms.every((r) => r.done)) glow(ctx, e.x + 55, FLOOR - 110, 120, "rgba(255,206,110,.6)", 0.7);
  for (let i = 0; i < w.rooms.length; i++) {
    const r = w.rooms[i];
    if (r.x0 + ROOM < left || r.x0 > right) continue;
    const g = w.solids[r.gate];
    drawRoom(ctx, game, stage, r, g, t, dt);
    put(ctx, art.bench(), r.bench + 74, 416);
    drawBay(ctx, game, stage, r, g, t, dt, w);
    put(ctx, art.lectern(), r.bench + 6, FLOOR - 78);
  }
  const p = w.p;
  const hero = game.hero;
  // On the title Wren already stands at the first bench, in the shot with the work.
  hero.x = game.mode === "title" ? w.rooms[0].bench + 36 : p.x + p.w / 2;
  hero.y = p.y + p.h;
  hero.face = p.face;
  hero.vx = p.vx;
  hero.vy = p.vy;
  hero.ground = p.ground;
  hero.dash = p.dashT;
  hero.landed = p.landed;
  hero.t = t;
  hero.acting = game.mode === "panel";
  contact(ctx, hero.x, hero.y + 2, 24, p.ground ? 0.55 : 0.25);
  drawWren(ctx, hero);
  const ori = game.oriPose;
  ori.x = hero.x - 52 * p.face;
  if (game.mode === "title") ori.x = hero.x + 46;
  ori.y = p.y - 46;
  ori.face = p.face;
  ori.mood = game.oriMood;
  ori.t = t;
  ori.talk = game.caption?.who === "ori" ? 1 : 0;
  drawOri(ctx, ori);
  if (!motion.low && !motion.plain) {
    // Sawdust turning over in the lamp light.
    ctx.fillStyle = "rgba(255,228,170,.5)";
    for (let i = 0; i < 22; i++) {
      const x = cam.x + ((i * 137 + (motion.calm ? 0 : t * (5 + (i % 4)))) % Math.max(1, cam.viewW));
      const y = 90 + ((i * 89) % 320) + (motion.calm ? 0 : Math.sin(t * 0.7 + i) * 9);
      ctx.fillRect(x, y, 2, 2);
    }
    const near = art.foreground();
    const far = Math.max(1600, w.w);
    for (let fx = 560; fx < far; fx += 1000) {
      const x = fx - (cam.x - fx + 700) * 0.28;
      if (x + near.w > left && x < right) put(ctx, near, x, Math.max(cam.y + cam.viewH - 92, FLOOR - 6));
    }
  }
  if (game.ending) drawEnding(ctx, motion.calm ? 3.6 : t - game.ending.at, motion.calm);
}
