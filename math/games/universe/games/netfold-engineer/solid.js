// NetFold Engineer — a small solid renderer. Presentation only.
//
// Everything is drawn from real 3D points through one view (turn, tilt, a little
// perspective), lit from the upper left, and skinned with a baked material. The
// view and every working buffer are reused: a frame allocates nothing.

import { paint as material } from "../../runtime/materials.js";
import { sheet } from "../../runtime/surface.js";
import { dice } from "../../runtime/materials.js";

/** Screen pixels of texture per unit of the solid. */
const TX = 32;
const SPAN = 24;

const textures = new Map();
function texture(name) {
  let c = textures.get(name);
  if (c) return c;
  c = sheet(1, 1);
  c.width = c.height = SPAN * TX;
  const g = c.getContext("2d");
  const r = dice(name.length * 977 + name.charCodeAt(0));
  const size = SPAN * TX;
  const fill = (tone) => {
    g.fillStyle = tone;
    g.fillRect(0, 0, size, size);
  };
  const flecks = (n, a, b) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = r() < 0.5 ? a : b;
      g.fillRect(r() * size, r() * size, 1 + r() * 3, 1 + r() * 1.5);
    }
  };
  if (name === "kraft" || name === "kraftStart") {
    fill(name === "kraft" ? "#c99a5f" : "#2f7d77");
    // Corrugation under the liner, and the fibres of the paper.
    for (let x = 0; x < size; x += 7) {
      g.fillStyle = "rgba(255,238,200,.13)";
      g.fillRect(x, 0, 3, size);
      g.fillStyle = "rgba(60,32,8,.08)";
      g.fillRect(x + 4, 0, 2, size);
    }
    flecks(5200, "rgba(70,40,12,.3)", "rgba(255,240,210,.3)");
  } else if (name === "paper") {
    fill("#c65c3c");
    for (let x = -size; x < size; x += 22) {
      g.strokeStyle = "rgba(255,226,180,.16)";
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x + size, size);
      g.stroke();
    }
    g.fillStyle = "#f6e3b8";
    for (let y = 8; y < size; y += 23)
      for (let x = ((y / 23) | 0) % 2 ? 8 : 20; x < size; x += 23) {
        g.beginPath();
        for (let k = 0; k < 8; k++) {
          const a = (k * Math.PI) / 4;
          const d = k % 2 ? 1.6 : 5;
          g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
        }
        g.fill();
      }
  } else if (name === "pine") {
    material(
      g,
      "wood",
      (p) => {
        p.beginPath();
        p.rect(0, 0, size, size);
      },
      0,
      0,
      size,
      size,
      { tone: "#b98a55", plank: 14, rim: 0, seed: 31 },
    );
  } else if (name === "paint") {
    fill("#1f9c98");
    for (let y = 0; y < size; y += 5) {
      g.fillStyle = y % 10 ? "rgba(255,250,230,.09)" : "rgba(2,30,30,.1)";
      g.fillRect(0, y, size, 3);
    }
    flecks(2600, "rgba(2,30,30,.22)", "rgba(230,255,240,.25)");
  }
  textures.set(name, c);
  return c;
}

const LX = -0.48;
const LY = 0.5;
const LZ = 0.72;
/** Shade overlays, made once: dark for faces turned away from the lamp, warm where it lands. */
const SHADES = Array.from({ length: 24 }, (_, i) => {
  const k = i / 23;
  return k < 0.7
    ? `rgba(8,24,34,${((0.7 - k) * 0.72).toFixed(3)})`
    : `rgba(255,230,170,${((k - 0.7) * 0.8).toFixed(3)})`;
});

export class View {
  constructor() {
    this.ox = 0;
    this.oy = 0;
    this.scale = 40;
    this.cx = 0;
    this.cy = 0;
    this.cz = 0;
    this.set(0.6, 0.55);
    this.px = 0;
    this.py = 0;
  }
  set(yaw, pitch) {
    this.yaw = yaw;
    this.pitch = pitch;
    this.sy = Math.sin(yaw);
    this.cyaw = Math.cos(yaw);
    this.sp = Math.sin(pitch);
    this.cp = Math.cos(pitch);
  }
  /** Project (x, y, z) into this.px, this.py; returns the depth (bigger is nearer). */
  at(x, y, z) {
    const a = x - this.cx;
    const b = y - this.cy;
    const c = z - this.cz;
    const x1 = a * this.cyaw - b * this.sy;
    const y1 = a * this.sy + b * this.cyaw;
    const y2 = y1 * this.cp + c * this.sp;
    const z2 = -y1 * this.sp + c * this.cp;
    const f = 40 / (40 - Math.max(-30, Math.min(30, y2)) * 0.6);
    this.px = this.ox + x1 * this.scale * f;
    this.py = this.oy - z2 * this.scale * f;
    return y2;
  }
  /** Is a face with this outward normal turned toward us? */
  facing(nx, ny, nz) {
    return (nx * this.sy + ny * this.cyaw) * this.cp + nz * this.sp;
  }
  /** The overlay for a face with this unit normal. */
  shade(nx, ny, nz) {
    const x1 = nx * this.cyaw - ny * this.sy;
    const y1 = nx * this.sy + ny * this.cyaw;
    let k = x1 * LX + y1 * LY + nz * LZ;
    if (k < 0) k = 0;
    return SHADES[Math.min(23, Math.round((0.25 + k * 0.75) * 23))];
  }
}

const P = new Float64Array(16);

/** A face: a base edge a-b and a top edge d-c (a triangle has c = d). `n` is its outward normal. */
export function face(a, b, c, d, inside) {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
  let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(n[0], n[1], n[2]) || 1;
  n = n.map((x) => x / len);
  // Turn the normal away from a point inside the solid.
  if (inside && n[0] * (a[0] - inside[0]) + n[1] * (a[1] - inside[1]) + n[2] * (a[2] - inside[2]) < 0)
    n = n.map((x) => -x);
  const w = Math.hypot(u[0], u[1], u[2]);
  const along = (v[0] * u[0] + v[1] * u[1] + v[2] * u[2]) / (w || 1);
  const h = Math.hypot(v[0] - (u[0] / w) * along, v[1] - (u[1] / w) * along, v[2] - (u[2] / w) * along);
  const tri = c[0] === d[0] && c[1] === d[1] && c[2] === d[2];
  return { q: Float64Array.of(...a, ...b, ...c, ...d), n, w, h, tri, area: tri ? (w * h) / 2 : w * h };
}

/** Project the part of a face covered up to height fraction g (1 = all of it). */
function outline(view, f, g) {
  const q = f.q;
  for (let i = 0; i < 4; i++) {
    let x = q[i * 3];
    let y = q[i * 3 + 1];
    let z = q[i * 3 + 2];
    if (i > 1 && g < 1) {
      const from = i === 2 ? 1 : 0;
      x = q[from * 3] + (x - q[from * 3]) * g;
      y = q[from * 3 + 1] + (y - q[from * 3 + 1]) * g;
      z = q[from * 3 + 2] + (z - q[from * 3 + 2]) * g;
    }
    view.at(x, y, z);
    P[i * 2] = view.px;
    P[i * 2 + 1] = view.py;
  }
}

function trace(ctx) {
  ctx.beginPath();
  ctx.moveTo(P[0], P[1]);
  ctx.lineTo(P[2], P[3]);
  ctx.lineTo(P[4], P[5]);
  ctx.lineTo(P[6], P[7]);
  ctx.closePath();
}

/**
 * Draw one face in a material. `s` -1 lights it from the other side of its
 * normal; `dim` darkens an inside. `g` covers only that fraction of its height,
 * measured from the base edge.
 */
export function drawFace(ctx, view, f, tex, g = 1, edge = "rgba(10,28,36,.75)", width = 2, s = 1, dim = false) {
  if (g <= 0) return;
  outline(view, f, g);
  trace(ctx);
  ctx.save();
  ctx.clip();
  // The texture lies on the face: u along the base edge, v up toward the top edge.
  const q = f.q;
  view.at(q[0], q[1], q[2]);
  const ax = view.px;
  const ay = view.py;
  view.at(q[3], q[4], q[5]);
  const ux = (view.px - ax) / (f.w * TX);
  const uy = (view.py - ay) / (f.w * TX);
  // A triangle's apex sits over part of the base: walk v straight up from the base.
  const bx = q[3] - q[0];
  const by = q[4] - q[1];
  const bz = q[5] - q[2];
  let tx = q[9] - q[0];
  let ty = q[10] - q[1];
  let tz = q[11] - q[2];
  const k = (tx * bx + ty * by + tz * bz) / (f.w * f.w);
  tx -= bx * k;
  ty -= by * k;
  tz -= bz * k;
  view.at(q[0] + tx, q[1] + ty, q[2] + tz);
  const vx = (view.px - ax) / (f.h * TX);
  const vy = (view.py - ay) / (f.h * TX);
  ctx.transform(ux, uy, vx, vy, ax, ay);
  const w = Math.min(SPAN, f.w + 0.3) * TX;
  const h = Math.min(SPAN, f.h + 0.3) * TX;
  ctx.drawImage(texture(tex), 0, 0, w, h, 0, 0, w, h);
  ctx.restore();
  outline(view, f, g);
  trace(ctx);
  ctx.fillStyle = view.shade(f.n[0] * s, f.n[1] * s, f.n[2] * s);
  ctx.fill();
  if (dim) {
    ctx.fillStyle = "rgba(8,24,34,.24)";
    ctx.fill();
  }
  ctx.strokeStyle = edge;
  ctx.lineWidth = width;
  ctx.lineJoin = "round";
  ctx.stroke();
  // A bright lip along the top edge, where the lamp catches it.
  ctx.strokeStyle = "rgba(255,240,205,.34)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(P[4], P[5]);
  ctx.lineTo(P[6], P[7]);
  ctx.stroke();
}

/** A flat tinted face (glass, a shadow, an outline). */
export function tint(ctx, view, f, fill, stroke = "", width = 1.5) {
  outline(view, f, 1);
  trace(ctx);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}

/* ---------- cubes ---------- */
export const CUBE_PAINT = {
  timber: ["#8a5a34", "#5c3820", "#744a2a"],
  gold: ["#f0c46a", "#d9a441", "#a8762a"],
  sage: ["#b4d19a", "#8fb076", "#5f8368"],
  over: ["#f29a72", "#d9734e", "#a44d31"],
};
const Q = new Float64Array(16);

function quad(ctx, view, x, y, z, ax, ay, az, bx, by, bz, fill) {
  view.at(x, y, z);
  Q[0] = view.px;
  Q[1] = view.py;
  view.at(x + ax, y + ay, z + az);
  Q[2] = view.px;
  Q[3] = view.py;
  view.at(x + ax + bx, y + ay + by, z + az + bz);
  Q[4] = view.px;
  Q[5] = view.py;
  view.at(x + bx, y + by, z + bz);
  Q[6] = view.px;
  Q[7] = view.py;
  ctx.beginPath();
  ctx.moveTo(Q[0], Q[1]);
  ctx.lineTo(Q[2], Q[3]);
  ctx.lineTo(Q[4], Q[5]);
  ctx.lineTo(Q[6], Q[7]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.stroke();
}

/** One painted block with its low corner at (x, y, z), side s: only the faces we can see. */
export function cube(ctx, view, x, y, z, s, paint, top = true, sideX = true, sideY = true) {
  ctx.strokeStyle = "rgba(22,26,20,.72)";
  ctx.lineWidth = 1.3;
  if (sideX) {
    if (view.sy > 0) quad(ctx, view, x + s, y, z, 0, s, 0, 0, 0, s, view.cyaw > view.sy ? paint[2] : paint[1]);
    else quad(ctx, view, x, y, z, 0, s, 0, 0, 0, s, paint[2]);
  }
  if (sideY) {
    if (view.cyaw > 0) quad(ctx, view, x, y + s, z, s, 0, 0, 0, 0, s, view.cyaw > view.sy ? paint[1] : paint[2]);
    else quad(ctx, view, x, y, z, s, 0, 0, 0, 0, s, paint[2]);
  }
  if (top) quad(ctx, view, x, y, view.sp > 0 ? z + s : z, s, 0, 0, 0, s, 0, paint[0]);
}

const paintOf = (v) => (v === -1 ? CUBE_PAINT.timber : v === -2 ? CUBE_PAINT.sage : null);

/**
 * A block of cubes, far to near. `grid[x + nx·(y + ny·z)]`: -1 a timber post,
 * -2 packed before, 0 empty, k > 0 the k-th cube to arrive (drawn once k ≤ shown).
 */
export function voxels(ctx, view, grid, nx, ny, nz, s, shown, paint) {
  const fx = view.sy > 0;
  const fy = view.cyaw > 0;
  const layer = nx * ny;
  const there = (i) => {
    const v = grid[i];
    return v < 0 || (v > 0 && v <= shown);
  };
  for (let l = 0; l < nz; l++) {
    const iz = view.sp > 0 ? l : nz - 1 - l;
    for (let b = 0; b < ny; b++) {
      const iy = fy ? b : ny - 1 - b;
      for (let a = 0; a < nx; a++) {
        const ix = fx ? a : nx - 1 - a;
        const i = iz * layer + iy * nx + ix;
        if (!there(i)) continue;
        const top = !(view.sp > 0 ? iz + 1 < nz && there(i + layer) : iz > 0);
        const sideX = !((fx ? ix + 1 < nx : ix > 0) && there(fx ? i + 1 : i - 1));
        const sideY = !((fy ? iy + 1 < ny : iy > 0) && there(fy ? i + nx : i - nx));
        if (top || sideX || sideY)
          cube(ctx, view, ix * s, iy * s, iz * s, s, paintOf(grid[i]) ?? paint, top, sideX, sideY);
      }
    }
  }
}

/** Can the student see this side of a crate? `q`: its four corners; `c`: the crate's centre. */
export const faceShown = (view, q, c) =>
  view.facing((q[0] + q[6]) / 2 - c[0], (q[1] + q[7]) / 2 - c[1], (q[2] + q[8]) / 2 - c[2]) > 0.02;
