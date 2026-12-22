// Small as a Giant — the play plane. World space is centimeters, floor at y = 0,
// up is negative; every thing, arch and Tuck is drawn at that one scale. Words
// and measuring marks go on top in screen space, at a size a phone can read.
// Presentation only: reads the world, never writes it.

import { PAL, rr } from "../../runtime/art.js";
import { motion } from "../../runtime/cast.js";
import { place } from "../../runtime/labels.js";
import { Baker, dice } from "../../runtime/materials.js";
import { sprites } from "./house.js";
import { CEIL, openTo, TOP, U } from "./levels.js";
import { num } from "./math.js";
import { boAt, centerCm, currentRoom, DIVE, feetCm, HOLD, nookDepth, phase, plankAt, tall } from "./rules.js";
import { drawBands, drawMirror, drawPlate, drawPot, drawThing, heightOf } from "./things.js";
import { drawTuck, POSE } from "./tuck.js";

const TAU = Math.PI * 2;
const INK = "#0c182b";
const BOOKS = ["#8a4330", "#17605f", "#4f7059", "#274468", "#8d6a24"];
const EDGE = ["#6b3226", "#0f4748", "#3b5746", "#1b3250", "#6c4f18"];
const DASH = [6, 5];
const NONE = [];
const PH = { name: "", u: 0 };

const ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2);
const out = (u) => 1 - (1 - u) ** 3;

// ---------- small clutter, true to size: crumbs, dust bunnies, a pin, a button ----------
let litter = null;
let litterW = 0;
function scatter(width) {
  if (litterW === width) return;
  litterW = width;
  const n = Math.round(width / 4);
  litter = new Float32Array(n * 3);
  let s = 4177;
  for (let i = 0; i < n; i++) {
    s = (s * 16807) % 2147483647;
    litter[i * 3] = (s / 2147483647) * width;
    s = (s * 16807) % 2147483647;
    litter[i * 3 + 1] = s / 2147483647;
    s = (s * 16807) % 2147483647;
    litter[i * 3 + 2] = s % 11;
  }
}

// ---------- puffs of dust, sized with whoever kicked them up ----------
const N = 120;
const P = new Float32Array(N * 7); // x y vx vy r life max
let pi = 0;
let ps = 77;
const pr = () => {
  ps = (ps * 16807) % 2147483647;
  return ps / 2147483647;
};
/** n puffs at (x, y) cm; `size` is the height of the one who made them. */
export function puff(x, y, n, size, up = 0.4, wide = 1) {
  for (let i = 0; i < n; i++) {
    const o = pi * 7;
    pi = (pi + 1) % N;
    const side = pr() * 2 - 1;
    P[o] = x + side * size * 0.2 * wide;
    P[o + 1] = y - pr() * size * 0.05;
    P[o + 2] = side * size * 0.9 * wide * (0.4 + pr());
    P[o + 3] = -size * up * pr();
    P[o + 4] = size * (0.03 + pr() * 0.05);
    P[o + 5] = P[o + 6] = 0.4 + pr() * 0.5;
  }
}
export function clearPuffs() {
  P.fill(0);
}
/** `most`: a cloud kicked up by a giant must not fill the screen once Tuck is small again. */
function drawPuffs(ctx, dt, most) {
  ctx.fillStyle = "#d9d2bd";
  for (let o = 0; o < P.length; o += 7) {
    if (P[o + 5] <= 0) continue;
    P[o + 5] -= dt;
    P[o] += P[o + 2] * dt;
    P[o + 1] += P[o + 3] * dt;
    P[o + 2] *= 1 - dt * 3;
    const u = Math.max(0, P[o + 5] / P[o + 6]);
    ctx.globalAlpha = u * 0.5;
    ctx.beginPath();
    ctx.arc(P[o], P[o + 1], Math.min(most, P[o + 4]) * (1.6 - u * 0.6), 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ---------- surfaces, baked once: worn cloth for the books, grain for the boards ----------
const bake = new Baker();
/** 96 x 64 cm of scuffed, woven book cloth, to lay over a flat color. */
function clothTile(g) {
  const r = dice(37);
  g.lineWidth = 0.12;
  for (let y = 0; y < 64; y += 0.55) {
    g.strokeStyle = r() < 0.5 ? `rgba(255,244,214,${0.05 + r() * 0.07})` : `rgba(4,18,26,${0.06 + r() * 0.1})`;
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(96, y + (r() - 0.5) * 0.3);
    g.stroke();
  }
  for (let i = 0; i < 70; i++) {
    g.strokeStyle = r() < 0.6 ? `rgba(255,240,206,${0.08 + r() * 0.16})` : `rgba(4,18,26,${0.1 + r() * 0.16})`;
    g.lineWidth = 0.1 + r() * 0.3;
    const x = r() * 96;
    const y = r() * 64;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (r() - 0.5) * 5, y + r() * 4);
    g.stroke();
  }
}
/** A spine is round: dark at the hinges, a long soft light down one side. */
function roundTile(g, w) {
  const c = g.createLinearGradient(0, 0, w, 0);
  for (const [at, k] of [[0, "4,18,26,.62"], [0.07, "4,18,26,.2"], [0.26, "255,244,214,.26"], [0.42, "255,244,214,.04"], [0.8, "4,18,26,.26"], [1, "4,18,26,.68"]])
    c.addColorStop(at, `rgba(${k})`);
  g.fillStyle = c;
  g.fillRect(0, 0, w, 4);
}
/** Pull one clean row of a tile down a whole wall; its outer rows are soft and would let the room through. */
function strip(ctx, key, tile, x, y, w, h) {
  const im = bake.get(key, 96, 4, tile).img;
  ctx.drawImage(im, 1, 2, im.width - 3, 1, x, y, w, h);
}
function insideTile(g, w) {
  g.fillStyle = "#1a2638";
  g.fillRect(0, 0, w, 4);
  g.globalAlpha = 0.7;
  roundTile(g, w);
}
function insideLitTile(g, w) {
  g.fillStyle = "#745036";
  g.fillRect(0, 0, w, 4);
  g.globalAlpha = 0.7;
  roundTile(g, w);
}
/** 96 cm of floorboard edge. */
function grainTile(g) {
  const r = dice(81);
  const c = g.createLinearGradient(0, 0, 0, 3.6);
  c.addColorStop(0, "#94664b");
  c.addColorStop(0.4, "#70493a");
  c.addColorStop(1, "#442a26");
  g.fillStyle = c;
  g.fillRect(0, 0, 96, 3.6);
  for (let i = 0; i < 46; i++) {
    g.strokeStyle = r() < 0.6 ? `rgba(44,22,12,${0.16 + r() * 0.34})` : `rgba(255,214,160,${0.06 + r() * 0.16})`;
    g.lineWidth = 0.05 + r() * 0.12;
    const x = r() * 90;
    const y = 0.4 + r() * 3;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + 5, y + (r() - 0.5) * 0.7, x + 6 + r() * 14, y + (r() - 0.5) * 0.4);
    g.stroke();
  }
  for (let i = 0; i < 4; i++) {
    const x = 8 + r() * 80;
    const y = 1.2 + r() * 1.4;
    g.strokeStyle = "rgba(44,22,12,.6)";
    g.lineWidth = 0.1;
    for (let k = 1; k < 4; k++) {
      g.beginPath();
      g.ellipse(x, y, k * 0.55, k * 0.26, 0, 0, TAU);
      g.stroke();
    }
  }
}

// ---------- floor ----------
function drawFloor(ctx, w, cam, xl, xr, bottom) {
  // Joists hold the boards up; behind them is the mice's street, painted with the far wall.
  const jw = Math.min(6, 20 / cam.z);
  for (let x = Math.floor(xl / 128) * 128; x < xr; x += 128) {
    ctx.fillStyle = "#33261f";
    ctx.fillRect(x, 3.6, jw, bottom);
    ctx.fillStyle = "#4d382c";
    ctx.fillRect(x, 3.6, jw * 0.3, bottom);
  }
  ctx.strokeStyle = "rgba(170,206,208,0.2)";
  ctx.lineWidth = 0.3;
  ctx.beginPath();
  for (let x = Math.floor(xl / 128) * 128; x < xr; x += 128)
    for (let k = 1; k < 4; k++) {
      ctx.moveTo(x + jw, 3.6 + k * 4);
      ctx.quadraticCurveTo(x + jw + k * 1.4, 3.6 + k * 1.4, x + jw + k * 4, 3.6);
    }
  ctx.stroke();
  const grain = bake.get("grain", 96, 3.6, grainTile, 5);
  for (let x = Math.floor(xl / 96) * 96; x < xr; x += 96) ctx.drawImage(grain.img, x, 0, 96.05, 3.6);
  ctx.fillStyle = "#c08a68";
  ctx.fillRect(xl, 0, xr - xl, Math.max(0.5, 1.6 / cam.z));
  ctx.fillStyle = "#452d28";
  ctx.fillRect(xl, 3, xr - xl, 0.6);
  for (let x = Math.floor(xl / 48) * 48; x < xr; x += 48) {
    ctx.fillStyle = "#3a2622";
    ctx.fillRect(x, 0, 0.4, 3.6);
    if (cam.z > 4) {
      ctx.fillStyle = "#c9c3b0";
      ctx.fillRect(x - 1.6, 0.5, 0.7, 0.7);
      ctx.fillRect(x + 1.3, 0.5, 0.7, 0.7);
    }
  }
}

function drawLitter(ctx, cam, xl, xr) {
  if (cam.z < 2.4) return;
  for (let i = 0; i < litter.length; i += 3) {
    const x = litter[i];
    if (x < xl || x > xr) continue;
    const v = litter[i + 1];
    const kind = litter[i + 2];
    if (kind < 7) {
      const r = 0.25 + v * 0.75;
      ctx.fillStyle = kind % 2 ? "#d9b27a" : "#c4935c";
      ctx.beginPath();
      ctx.moveTo(x - r, 0);
      ctx.lineTo(x - r * 0.7, -r * 1.1);
      ctx.lineTo(x + r * 0.3, -r * 1.4);
      ctx.lineTo(x + r, -r * 0.5);
      ctx.lineTo(x + r * 0.8, 0);
      ctx.fill();
    } else if (kind < 9) {
      ctx.strokeStyle = "rgba(190,206,206,0.45)";
      ctx.lineWidth = 0.14;
      const r = 1 + v * 1.4;
      for (let k = 0; k < 4; k++) {
        ctx.beginPath();
        ctx.ellipse(x + (k - 1.5) * r * 0.3, -r * 0.8, r, r * 0.7, k * 0.8, 0, TAU);
        ctx.stroke();
      }
    } else if (kind === 9) {
      // A lost button.
      ctx.fillStyle = PAL.teal;
      ctx.beginPath();
      ctx.ellipse(x, -0.35, 1.5, 0.4, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = PAL.tealInk;
      ctx.fillRect(x - 0.5, -0.45, 0.25, 0.2);
      ctx.fillRect(x + 0.25, -0.45, 0.25, 0.2);
    } else {
      // A dropped pin.
      ctx.strokeStyle = "#c5d2d6";
      ctx.lineWidth = 0.16;
      ctx.beginPath();
      ctx.moveTo(x, -0.15);
      ctx.lineTo(x + 3.4, -0.15);
      ctx.stroke();
      ctx.fillStyle = PAL.terra;
      ctx.beginPath();
      ctx.arc(x, -0.4, 0.42, 0, TAU);
      ctx.fill();
    }
  }
}

/** `loose` light is mood only: a slow machine goes without it. */
function glow(ctx, img, x, y, r, a, loose) {
  if (loose && motion.plain) return;
  ctx.globalAlpha = a;
  ctx.drawImage(img, x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = 1;
}

// ---------- the little room under the boards ----------
function drawNook(ctx, n, t, o) {
  if (n.type === "high") {
    const lit = n.found;
    const y = -n.min - 16;
    ctx.strokeStyle = "#7f8ea6";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(n.x, -CEIL);
    ctx.lineTo(n.x, y - 15);
    ctx.stroke();
    if (lit) glow(ctx, sprites.warm, n.x, y, 95, 0.75);
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU - Math.PI / 2 + Math.sin(t * 0.8) * 0.06 * (o.reduced ? 0 : 1);
      const r = i % 2 ? 7.5 : 16;
      if (i) ctx.lineTo(n.x + Math.cos(a) * r, y + Math.sin(a) * r);
      else ctx.moveTo(n.x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fillStyle = lit ? "#ffe2a0" : "#51637d";
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = lit ? PAL.goldDeep : INK;
    ctx.stroke();
    return;
  }
  const g = n.gap;
  const d = nookDepth(n);
  const hw = g * 4.6;
  const x = n.x;
  const top = 3.6;
  if (n.found) glow(ctx, sprites.warm, x, d * 0.6, hw * 1.5, 0.55);
  if (n.found) {
    ctx.fillStyle = "#5a3a2c";
    rr(ctx, x - hw, top, hw * 2, d - top, g * 0.3);
    ctx.fill();
  }
  if (n.found) {
    // Papered walls, a stair, a table with a lamp, and who lives here.
    ctx.fillStyle = "#7a4c36";
    for (let i = -4; i < 5; i += 2) ctx.fillRect(x + i * g, top, g, d - top);
    ctx.fillStyle = "#3b2620";
    ctx.fillRect(x - hw, d - g * 0.18, hw * 2, g * 0.18);
    ctx.fillStyle = PAL.sageDeep;
    for (let i = 0; i < 6; i++) ctx.fillRect(x + hw - g * (0.5 + i * 0.42), d - g * 0.36 * (6 - i), g * 0.44, g * 0.36 * (6 - i));
    const lx = x - g * 2.6;
    ctx.fillStyle = PAL.terraDeep;
    ctx.fillRect(lx - g * 0.75, d - g * 0.95, g * 1.5, g * 0.16);
    ctx.fillRect(lx - g * 0.1, d - g * 0.9, g * 0.2, g * 0.9);
    glow(ctx, sprites.warm, lx, d - g * 1.6, g * 1.6, 0.9);
    ctx.fillStyle = PAL.gold;
    ctx.beginPath();
    ctx.moveTo(lx - g * 0.36, d - g * 1.35);
    ctx.lineTo(lx - g * 0.18, d - g * 1.85);
    ctx.lineTo(lx + g * 0.18, d - g * 1.85);
    ctx.lineTo(lx + g * 0.36, d - g * 1.35);
    ctx.fill();
    // The sofa spring that sends Tuck home.
    ctx.strokeStyle = "#c5d2d6";
    ctx.lineWidth = g * 0.09;
    ctx.beginPath();
    for (let i = 0; i <= 8; i++) {
      const sx = x + (i % 2 ? 0.55 : -0.55) * g;
      const sy = d - g * 0.18 - i * g * 0.06;
      if (i) ctx.lineTo(sx, sy);
      else ctx.moveTo(sx, sy);
    }
    ctx.stroke();
    mouse(ctx, x - g * 1.35, d - g * 0.18, g * 1.15, t);
    if (n.what === "cellar") {
      ctx.fillStyle = "#4e2f26";
      for (let i = 0; i < 3; i++) {
        rr(ctx, x + g * (1.1 + i * 0.7), d - g * 0.75, g * 0.6, g * 0.6, g * 0.12);
        ctx.fill();
      }
    }
  }
  // The gap itself, and the light that leaks out of it.
  ctx.fillStyle = n.found ? "#8a5f48" : INK;
  ctx.fillRect(x - g / 2, -0.05, g, 3.7);
  if (!n.found) {
    glow(ctx, sprites.warm, x, 1.5, g * 1.3, 0.34 + (o.reduced ? 0 : Math.sin(t * 2.2) * 0.1));
    ctx.fillStyle = "#452d28";
    ctx.fillRect(x - g / 2 - 0.4, 0, 0.4, 3.6);
    ctx.fillRect(x + g / 2, 0, 0.4, 3.6);
  }
}

function mouse(ctx, x, y, h, t) {
  const b = Math.sin(t * 3) * h * 0.015;
  ctx.strokeStyle = "#a98a80";
  ctx.lineWidth = h * 0.05;
  ctx.beginPath();
  ctx.moveTo(x - h * 0.2, y - h * 0.08);
  ctx.quadraticCurveTo(x - h * 0.6, y - h * 0.02, x - h * 0.56, y - h * 0.4);
  ctx.stroke();
  ctx.fillStyle = "#9aa7ad";
  ctx.beginPath();
  ctx.ellipse(x, y - h * 0.3, h * 0.25, h * 0.3, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = PAL.sage;
  ctx.beginPath();
  ctx.ellipse(x + h * 0.03, y - h * 0.24, h * 0.2, h * 0.22, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#b4bfc2";
  ctx.beginPath();
  ctx.arc(x - h * 0.12, y - h * 0.86 + b, h * 0.15, 0, TAU);
  ctx.arc(x + h * 0.2, y - h * 0.86 + b, h * 0.15, 0, TAU);
  ctx.ellipse(x + h * 0.06, y - h * 0.68 + b, h * 0.23, h * 0.19, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(x + h * 0.08, y - h * 0.71 + b, h * 0.035, 0, TAU);
  ctx.arc(x + h * 0.2, y - h * 0.71 + b, h * 0.035, 0, TAU);
  ctx.arc(x + h * 0.28, y - h * 0.64 + b, h * 0.04, 0, TAU);
  ctx.fill();
}

// ---------- walls: a giant's books, standing, each with an arch cut through ----------
function drawWall(ctx, w, r, cam, t, o) {
  const g = r.gate;
  const x = g.x;
  const T = g.thick;
  const free = g.type === "plank" || g.type === "bar";
  const hi = free ? TOP : num(g.hi);
  const lit = r.lit / 60;
  const c = r.i % BOOKS.length;
  // Inside of the arch: one opaque picture dark, one lit.
  if (lit < 1) strip(ctx, "in", insideTile, x, -hi, T, hi);
  if (lit) {
    ctx.globalAlpha = lit;
    strip(ctx, "inlit", insideLitTile, x, -hi, T, hi);
    ctx.globalAlpha = 1;
  }
  if (free) {
    // A tall doorway: page edges for walls, and a patch of lamplight that has found its way in.
    ctx.fillStyle = "rgba(217,207,180,0.1)";
    for (let i = 1; i < 9; i++) ctx.fillRect(x + (T * i) / 9, -hi, T * 0.012, hi);
    ctx.fillStyle = "rgba(12,24,43,0.35)";
    for (let y = 40; y < hi; y += 52) ctx.fillRect(x, -y, T, 1.4);
    if (!motion.plain) {
      ctx.globalAlpha = 0.16;
      ctx.drawImage(sprites.warm, 28, 0, 72, 128, x, -T * 1.35, T, T * 1.35);
      ctx.globalAlpha = 1;
    }
  }
  if (g.type === "mirror") {
    // A looking glass from floor to top, standing in the doorway.
    ctx.fillStyle = "#4f9ba6";
    ctx.globalAlpha = 0.85;
    ctx.fillRect(x + T * 0.36, -hi, T * 0.28, hi);
    ctx.fillStyle = "#d8f3ee";
    for (let i = 0; i < 5; i++) {
      const y = -((i * 57 + (o.reduced ? 0 : t * 9)) % hi);
      ctx.globalAlpha = 0.45;
      ctx.fillRect(x + T * 0.4, y, T * 0.2, 9);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = PAL.gold;
    ctx.fillRect(x + T * 0.32, -hi, T * 0.05, hi);
    ctx.fillRect(x + T * 0.63, -hi, T * 0.05, hi);
  }
  if (g.type === "bar") drawBar(ctx, r, w, cam, lit, o);
  // The far door lifts when the circuit closes.
  if (g.door >= 0 && lit < 1) {
    const up = hi * out(lit);
    ctx.fillStyle = PAL.goldDeep;
    ctx.fillRect(x + T - 2, -hi, 2, hi - up);
    ctx.fillStyle = "rgba(255,226,160,0.5)";
    ctx.fillRect(x + T - 2, -hi, 0.5, hi - up);
  }
  // The book above the arch.
  const h = CEIL - hi;
  ctx.fillStyle = BOOKS[c];
  ctx.fillRect(x, -CEIL, T, h);
  const cloth = bake.get("cloth", 96, 64, clothTile, 3);
  for (let y = 0; y < h; y += 64) {
    const part = Math.min(64, h - y);
    ctx.drawImage(cloth.img, 0, 0, (cloth.img.width * T) / 96, (cloth.img.height * part) / 64, x, -CEIL + y, T, part);
  }
  for (let y = 46; y < CEIL; y += 62) {
    if (y < hi + T * 0.1) continue;
    ctx.fillStyle = EDGE[c];
    ctx.fillRect(x, -y - 4, T, 4);
    ctx.fillStyle = PAL.goldDeep;
    ctx.fillRect(x, -y - 5, T, 0.9);
    ctx.fillRect(x, -y, T, 0.9);
    if (y + 34 > CEIL) continue;
    const m = Math.min(T * 0.26, 9);
    ctx.beginPath();
    ctx.moveTo(x + T / 2, -y - 33 - m);
    ctx.lineTo(x + T / 2 + m * 0.7, -y - 33);
    ctx.lineTo(x + T / 2, -y - 33 + m);
    ctx.lineTo(x + T / 2 - m * 0.7, -y - 33);
    ctx.fill();
  }
  strip(ctx, "round", roundTile, x, -CEIL, T, h);
  // A shadow under the lip and along the floor, so the arch is a place and not a hole.
  ctx.fillStyle = "rgba(4,14,24,0.5)";
  ctx.fillRect(x, -hi, T, hi * 0.1);
  ctx.fillRect(x, -hi, Math.min(1.6, T * 0.06), hi);
  // Brass lip: the height that matters is its underside.
  const lip = Math.max(0.5, Math.min(2, hi * 0.03));
  ctx.fillStyle = PAL.gold;
  ctx.fillRect(x - lip * 0.6, -hi - lip, T + lip * 1.2, lip);

  if (g.type === "latch" || g.type === "span") {
    const lo = num(g.lo);
    const bx = x + T - 2 - Math.max(2.4, T * 0.4);
    const inside = r === o.room && o.cx > x && o.cx < x + T;
    const press = inside ? Math.max(lo, Math.min(hi, o.h)) : lo;
    const s = Math.max(0.9, Math.min(5, hi * 0.055));
    // Bell on its spring (a latch has no travel: the bell sits flush).
    ctx.strokeStyle = "#c5d2d6";
    ctx.lineWidth = s * 0.22;
    if (hi - press > 0.2) {
      ctx.beginPath();
      for (let i = 0; i <= 8; i++) {
        const sx = bx + (i % 2 ? s : -s) * 0.7;
        const sy = -hi + ((hi - press - s * 0.3) * i) / 8;
        if (i) ctx.lineTo(sx, sy);
        else ctx.moveTo(sx, sy);
      }
      ctx.stroke();
    }
    if (lit) glow(ctx, sprites.warm, bx, -hi, hi * 0.9, 0.7 * lit);
    ctx.fillStyle = lit ? "#ffe2a0" : PAL.gold;
    ctx.fillRect(bx - s * 1.5, -press - (g.type === "latch" ? 0 : s * 0.5), s * 3, g.type === "latch" ? -s * 0.7 : s * 0.5);
    if (g.type === "latch") {
      ctx.beginPath();
      ctx.arc(bx, -hi - s * 0.6, s * 1.2, Math.PI, 0);
      ctx.fill();
    }
    // Plate, and the wire between the two.
    ctx.fillStyle = inside ? "#ffe2a0" : PAL.gold;
    ctx.fillRect(bx - s * 2.4, -Math.max(0.12, s * 0.12), s * 4.8, Math.max(0.12, s * 0.12) + 0.2);
    ctx.strokeStyle = lit ? "#ffe2a0" : "#8f7a4a";
    ctx.lineWidth = Math.max(0.16, s * 0.16);
    ctx.beginPath();
    ctx.moveTo(x + T - 1, 0.3);
    ctx.lineTo(x + T - 1, -hi - s * 2.2);
    ctx.lineTo(bx, -hi - s * 2.2);
    ctx.lineTo(bx, -hi - s * 1.2);
    ctx.stroke();
  }
  // A lamp on the wall: dark until this room is done, then lit for good.
  const at = free ? Math.max(20, g.tag ? num(g.hi) : 40) : hi;
  const L = Math.max(2.4, Math.min(12, at * 0.13));
  const ly = -at - L * 5.2 - 46 / cam.z;
  if (lit) glow(ctx, sprites.warm, x - L * 0.8, ly, L * 9, 0.8 * lit);
  ctx.strokeStyle = PAL.goldDeep;
  ctx.lineWidth = L * 0.16;
  ctx.beginPath();
  ctx.moveTo(x, ly - L * 1.3);
  ctx.lineTo(x - L * 0.8, ly - L * 1.3);
  ctx.lineTo(x - L * 0.8, ly - L * 0.7);
  ctx.stroke();
  ctx.fillStyle = lit > 0.4 ? "#ffe2a0" : "#33475f";
  rr(ctx, x - L * 1.3, ly - L * 0.7, L, L * 1.5, L * 0.3);
  ctx.fill();
  ctx.stroke();
}

/** The height the bar shows now: sliding while the change begins, at rest otherwise. */
function barNow(w, r) {
  const m = w.morph;
  const to = r.gate.bar ? num(r.gate.bar) : 1;
  if (!m?.bar || m.room !== r.i || PH.name !== "grow") return m?.fit === "bar" && m.room === r.i ? 900 : to;
  if (m.fit === "bar") return m.barFrom + (900 - m.barFrom) * Math.min(1, PH.u * 1.4) ** 2;
  return m.barFrom + (to - m.barFrom) * out(PH.u);
}

/** A shutter of slats on two rails. Its lower edge is the bar, and the student sets it. */
function drawBar(ctx, r, w, cam, lit, o) {
  const g = r.gate;
  const x = g.x;
  const T = g.thick;
  const at = barNow(w, r);
  const lip = Math.max(0.7, Math.min(3.4, 6 / cam.z));
  // Rails with a notch every 10 cm, plain: nothing to read a height from.
  ctx.fillStyle = "#6d5a34";
  ctx.fillRect(x + T * 0.08, -TOP, Math.min(2, T * 0.05), TOP);
  ctx.fillRect(x + T * 0.88, -TOP, Math.min(2, T * 0.05), TOP);
  if (at < TOP && lit < 1) {
    const edge = at + (TOP - at) * out(lit);
    ctx.fillStyle = "#4b5f6a";
    ctx.fillRect(x + T * 0.05, -TOP, T * 0.9, TOP - edge);
    ctx.fillStyle = "#384a55";
    const slat = Math.max(4, T * 0.14);
    for (let y = edge + slat; y < TOP; y += slat) ctx.fillRect(x + T * 0.05, -y, T * 0.9, slat * 0.16);
    ctx.fillStyle = lit ? "#ffe2a0" : PAL.terra;
    rr(ctx, x - 1, -edge - lip, T + 2, lip, lip * 0.4);
    ctx.fill();
    ctx.lineWidth = lip * 0.14;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = PAL.gold;
    ctx.fillRect(x - 1, -edge - lip * 0.24, T + 2, lip * 0.24);
  }
  if (g.beam) {
    // An oak beam across the front: it does not move.
    const y = -num(g.beam);
    ctx.fillStyle = "#6b4632";
    rr(ctx, x - T * 0.14, y - lip * 2.2, T * 1.1, lip * 2.2, lip * 0.3);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = "#a87450";
    ctx.fillRect(x - T * 0.12, y - lip * 1.9, T * 1.06, lip * 0.4);
  }
  if (g.handle) {
    const y = -num(g.handle);
    const hx = x + T - 3;
    ctx.strokeStyle = lit ? "#ffe2a0" : PAL.gold;
    ctx.lineWidth = Math.max(0.8, 2.4 / cam.z);
    ctx.beginPath();
    ctx.moveTo(hx, y - 14);
    ctx.lineTo(hx, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(hx, y + 0, Math.max(1.6, 5 / cam.z), 0, TAU);
    ctx.fillStyle = PAL.terra;
    ctx.fill();
    ctx.stroke();
  }
  if (r.hole) {
    // Where a bar went through: moonlight, and who was asleep up there.
    const hx = x + T / 2;
    const s = 34;
    ctx.fillStyle = "#2f6a86";
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      const k = i % 2 ? s : s * 0.7;
      ctx.lineTo(hx + Math.cos(a) * k, -CEIL + 26 + Math.sin(a) * k * 0.8);
    }
    ctx.closePath();
    ctx.fill();
    glow(ctx, sprites.cool, hx, -CEIL + 26, 60, 0.8);
    owl(ctx, hx, -CEIL + 44, 36, o.reduced ? 0 : POSE.t);
  }
}

function owl(ctx, x, y, h, t) {
  ctx.fillStyle = "#8a6248";
  ctx.beginPath();
  ctx.ellipse(x, y - h * 0.46, h * 0.36, h * 0.46, 0, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - h * 0.3, y - h * 0.72);
  ctx.lineTo(x - h * 0.28, y - h * 1.04);
  ctx.lineTo(x, y - h * 0.88);
  ctx.lineTo(x + h * 0.28, y - h * 1.04);
  ctx.lineTo(x + h * 0.3, y - h * 0.72);
  ctx.fill();
  ctx.fillStyle = PAL.cream;
  ctx.beginPath();
  ctx.ellipse(x, y - h * 0.26, h * 0.22, h * 0.24, 0, 0, TAU);
  ctx.arc(x - h * 0.15, y - h * 0.68, h * 0.16, 0, TAU);
  ctx.arc(x + h * 0.15, y - h * 0.68, h * 0.16, 0, TAU);
  ctx.fill();
  const open = Math.sin(t * 1.1) > 0.96 ? 0.1 : 1;
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(x - h * 0.14, y - h * 0.68, h * 0.08, h * 0.09 * open, 0, 0, TAU);
  ctx.ellipse(x + h * 0.14, y - h * 0.68, h * 0.08, h * 0.09 * open, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = PAL.gold;
  ctx.beginPath();
  ctx.moveTo(x - h * 0.05, y - h * 0.6);
  ctx.lineTo(x + h * 0.05, y - h * 0.6);
  ctx.lineTo(x, y - h * 0.5);
  ctx.fill();
}

const KEEP = { ...POSE };
/**
 * Bo, the plank and the lamp. Bo's end rests on Bo's cap. The near end hangs
 * from a cord until Tuck is under it, and then the plank shows the truth.
 */
function drawPlank(ctx, w, r, t, o) {
  const g = r.gate;
  const bo = num(g.hi);
  const lit = r.lit / 60;
  const ax = plankAt(g);
  const bx = boAt(g);
  Object.assign(KEEP, POSE);
  const hold = w.hold && w.hold.room === r.i ? w.hold : null;
  const failed = !hold && r.tipped === 1;
  POSE.bo = 1;
  POSE.arms = lit < 0.3 ? 1 : 0;
  POSE.x = bx + out(lit) * (g.thick * 0.3 + bo * 1.4);
  POSE.y = 0;
  POSE.h = bo;
  POSE.face = lit > 0 ? 1 : -1;
  POSE.mood = failed ? "worry" : lit > 0 ? "cheer" : "calm";
  POSE.run = lit > 0 && lit < 1 ? 1 : 0;
  POSE.stride = lit * 3;
  POSE.air = POSE.look = 0;
  POSE.tail = 1;
  POSE.sx = POSE.sy = 1;
  POSE.alpha = 1 - Math.max(0, lit - 0.55) / 0.45;
  if (POSE.alpha > 0.02) drawTuck(ctx, POSE);
  Object.assign(POSE, KEEP);
  if (lit >= 1) return;

  const under = Math.abs(centerCm(w) - ax) < Math.max(1, tall(w) * 0.12) && (hold || failed || r.solved);
  const u = hold ? out(Math.min(1, hold.t / HOLD.rest)) : under ? 1 : 0;
  const near = bo + (tall(w) - bo) * u;
  const th = Math.max(0.5, bo * 0.05);
  const L = bo * 0.34;
  ctx.globalAlpha = 1 - lit;
  // The cord, slack once somebody is carrying.
  ctx.strokeStyle = "#b9a985";
  ctx.lineWidth = Math.max(0.25, bo * 0.012);
  ctx.beginPath();
  ctx.moveTo(ax, -TOP);
  if (u < 0.5) ctx.lineTo(ax, -near - th);
  else ctx.quadraticCurveTo(ax + bo * 0.3, -near - bo * 0.7, ax, -near - bo * 0.5);
  ctx.stroke();
  const over = bo * 0.12;
  const slope = (bo - near) / (bx - ax);
  ctx.beginPath();
  ctx.moveTo(ax - over, -(near - slope * over));
  ctx.lineTo(bx + over, -(bo + slope * over));
  ctx.lineTo(bx + over, -(bo + slope * over) - th);
  ctx.lineTo(ax - over, -(near - slope * over) - th);
  ctx.closePath();
  ctx.fillStyle = "#b98a67";
  ctx.fill();
  ctx.lineWidth = th * 0.18;
  ctx.strokeStyle = INK;
  ctx.stroke();
  // The lamp: upright on a level plank; off the low end of a tilted one.
  let lx = (ax + bx) / 2;
  let ly = -(near + bo) / 2 - th;
  let on = 1;
  let turn = 0;
  if (hold || failed) {
    const gap = near - bo;
    const v = failed ? 1 : Math.max(0, (hold.t - HOLD.rest) / (HOLD.slide - HOLD.rest));
    if (Math.abs(tall(w) - bo) > 1e-9 && v > 0) {
      const down = tall(w) > bo ? 1 : -1; // toward the lower cap
      const half = (bx - ax) / 2 + over;
      const run = Math.min(1, v / 0.55);
      const fall = Math.max(0, (v - 0.55) / 0.45);
      lx += down * (half * run * run + L * 0.7 * fall);
      const edge = -((near + bo) / 2 + (down * run * run * -gap) / 2) - th;
      ly = failed ? 0 : edge + (0 - edge) * fall * fall;
      turn = down * fall * Math.PI * 0.5;
      on = fall > 0.9 ? 0 : 1;
      if (failed) turn = down * Math.PI * 0.5;
    }
  }
  if (on) glow(ctx, sprites.warm, lx, ly - L * 0.5, L * (2.6 + lit * 3), 0.6);
  ctx.save();
  ctx.translate(lx, ly);
  if (turn) ctx.translate(0, -L * 0.28), ctx.rotate(turn), ctx.translate(0, L * 0.28);
  lamp(ctx, L, on);
  ctx.restore();
  ctx.globalAlpha = 1;
}

function lamp(ctx, h, on) {
  ctx.lineWidth = h * 0.05;
  ctx.strokeStyle = INK;
  ctx.fillStyle = PAL.goldDeep;
  rr(ctx, -h * 0.3, -h * 0.14, h * 0.6, h * 0.14, h * 0.04);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = on ? "#ffe2a0" : "#40556b";
  rr(ctx, -h * 0.24, -h * 0.72, h * 0.48, h * 0.58, h * 0.12);
  ctx.fill();
  ctx.stroke();
  if (on) {
    ctx.fillStyle = PAL.terra;
    ctx.beginPath();
    ctx.moveTo(0, -h * 0.6);
    ctx.quadraticCurveTo(h * 0.14, -h * 0.32, 0, -h * 0.2);
    ctx.quadraticCurveTo(-h * 0.14, -h * 0.32, 0, -h * 0.6);
    ctx.fill();
  }
  ctx.fillStyle = PAL.gold;
  rr(ctx, -h * 0.28, -h * 0.84, h * 0.56, h * 0.13, h * 0.04);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -h * 0.86, h * 0.13, Math.PI, 0);
  ctx.stroke();
}

function drawLedge(ctx, s) {
  const x = s.x / U;
  const y = s.y / U;
  const w = s.w / U;
  const h = -y;
  if (s.look === "book") {
    // Books lying flat, stacked to exactly this height.
    const n = h > 24 ? 3 : 1;
    for (let i = 0; i < n; i++) {
      const bh = h / n;
      const by = y + i * bh;
      const inset = i === 1 ? w * 0.07 : i === 2 ? w * 0.03 : 0;
      ctx.fillStyle = BOOKS[(i + 1) % 4];
      rr(ctx, x + inset, by, w - inset * 2, bh, Math.min(2, bh * 0.2));
      ctx.fill();
      ctx.lineWidth = 0.5;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.fillStyle = "#d9cfb4";
      ctx.fillRect(x + inset + w * 0.12, by + bh * 0.2, w * 0.88 - inset * 2 - 0.6, bh * 0.6);
      ctx.fillStyle = "rgba(12,24,43,0.25)";
      for (let k = 1; k < 4; k++) ctx.fillRect(x + inset + w * 0.12, by + bh * (0.2 + k * 0.15), w * 0.88 - inset * 2 - 0.6, 0.25);
    }
    return;
  }
  // A stool: a plank and two splayed legs.
  ctx.fillStyle = "#5f443a";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.6;
  for (const side of SIDES) {
    const lx = x + w / 2 + side * w * 0.36;
    ctx.beginPath();
    ctx.moveTo(lx - 2.6, y + 3);
    ctx.lineTo(lx + 2.6, y + 3);
    ctx.lineTo(lx + side * w * 0.07 + 1.8, 0);
    ctx.lineTo(lx + side * w * 0.07 - 1.8, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillRect(x + w * 0.14, y + h * 0.55, w * 0.72, 2.4);
  ctx.fillStyle = "#8a6248";
  rr(ctx, x, y, w, 5, 1.6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#b98a67";
  ctx.fillRect(x + 1, y, w - 2, 1);
}
const SIDES = [-1, 1];

function drawRope(ctx, o) {
  ctx.strokeStyle = PAL.gold;
  ctx.lineWidth = 0.55;
  ctx.beginPath();
  for (let i = 0; i <= 22; i++) {
    const y = -o.up + (i / 22) * (o.up - 0.6);
    const x = o.x + Math.sin(i * 1.3) * 0.28;
    if (i) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
  }
  ctx.stroke();
  ctx.fillStyle = PAL.goldDeep;
  for (let i = 1; i < 11; i++) {
    ctx.beginPath();
    ctx.arc(o.x + Math.sin(i * 2.6) * 0.28, -o.up + i * 4, 0.6, 0, TAU);
    ctx.fill();
  }
}

/** The doormat, or in a later room of the group the draft that leads back to it. */
function drawMat(ctx, r, t, o) {
  const x = r.rug;
  if (r.first) {
    ctx.fillStyle = PAL.sageDeep;
    rr(ctx, x - 13, -1.1, 26, 1.1, 0.4);
    ctx.fill();
    ctx.fillStyle = PAL.cream;
    for (let i = -5; i <= 5; i += 2) ctx.fillRect(x + i * 2 - 0.6, -1.1, 1.2, 1.1);
    ctx.strokeStyle = PAL.sage;
    ctx.lineWidth = 0.3;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      ctx.moveTo(x - 13, -0.2 * i - 0.15);
      ctx.lineTo(x - 14.4, -0.2 * i - 0.05);
      ctx.moveTo(x + 13, -0.2 * i - 0.15);
      ctx.lineTo(x + 14.4, -0.2 * i - 0.05);
    }
    ctx.stroke();
    return;
  }
  ctx.fillStyle = "#9fb3b8";
  rr(ctx, x - 7, -0.5, 14, 0.9, 0.3);
  ctx.fill();
  ctx.fillStyle = INK;
  for (let i = -5; i <= 5; i += 2) ctx.fillRect(x + i - 0.35, -0.35, 0.7, 0.6);
  ctx.strokeStyle = "rgba(200,240,238,0.55)";
  ctx.lineWidth = 0.35;
  for (let i = 0; i < 3; i++) {
    const v = o.reduced ? 0.4 + i * 0.2 : (t * 0.45 + i / 3) % 1;
    ctx.globalAlpha = Math.sin(v * Math.PI);
    const y = -2 - v * 15;
    const sx = x - 4 + i * 4;
    ctx.beginPath();
    ctx.moveTo(sx, y + 4);
    ctx.bezierCurveTo(sx - 3, y + 2, sx + 3, y - 1, sx - 1.4, y - 3);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

// ---------- home, at the end of the row: a matchbox bed ----------
function drawHome(ctx, w, t) {
  const x = w.exit + 26;
  const on = w.end > 0;
  glow(ctx, sprites.warm, x, -24, 80, on ? 0.85 : 0.4, !on);
  ctx.fillStyle = "#8d6a24";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.8;
  rr(ctx, x - 26, -16, 52, 14, 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PAL.cream;
  rr(ctx, x - 24, -22, 16, 8, 4);
  ctx.fill();
  ctx.fillStyle = PAL.teal;
  rr(ctx, x - 10, -20, 35, 9, 4);
  ctx.fill();
  ctx.stroke();
  // Bunting, and a jar of slow lights.
  ctx.beginPath();
  ctx.moveTo(x - 40, -62);
  ctx.quadraticCurveTo(x, -48, x + 40, -62);
  ctx.stroke();
  for (let i = 0; i < 6; i++) {
    const u = (i + 0.5) / 6;
    const fx = x - 40 + u * 80;
    const fy = -62 + 4 * 7 * u * (1 - u);
    ctx.fillStyle = BUNTING[i % 4];
    ctx.beginPath();
    ctx.moveTo(fx - 4, fy);
    ctx.lineTo(fx + 4, fy);
    ctx.lineTo(fx, fy + 8);
    ctx.fill();
  }
  ctx.fillStyle = "#ffe2a0";
  for (let i = 0; i < 4; i++) {
    ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 1.7 + i * 2);
    ctx.beginPath();
    ctx.arc(x + 33 + Math.sin(t * 0.9 + i * 2) * 3, -8 + Math.cos(t * 0.7 + i) * 4, 0.9, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
const BUNTING = [PAL.terra, PAL.sage, PAL.gold, PAL.teal];

// ---------- Tuck ----------
/** The height on screen during a change; the true one the rest of the time. */
export function shownHeight(w, reduced) {
  const m = w.morph;
  if (!m) return tall(w);
  const a = num(m.from);
  const b = Math.max(0.7, Math.min(m.top, num(m.to)));
  phase(m, PH);
  if (PH.name === "whoosh") return a * (b / a) ** ease(PH.u);
  if (PH.name !== "settle") return a;
  if (m.fit !== "ok") return b * (a / b) ** ease(Math.min(1, PH.u * 1.4));
  return reduced ? b : b * (1 + 0.1 * Math.exp(-PH.u * 5) * Math.sin(PH.u * 17));
}

const cmpTo = (w) => Math.abs(tall(w) - num(w.rooms[w.hold.room].gate.hi)) > 1e-9;
let sway = 0;
let landed = 1;
function pose(w, t, o) {
  const p = w.p;
  const P0 = POSE;
  const h = shownHeight(w, o.reduced);
  P0.h = h;
  P0.x = centerCm(w);
  P0.y = -feetCm(w);
  P0.face = p.face || 1;
  P0.t = t;
  const v = Math.min(1, Math.abs(p.vx) / (tall(w) * U * 0.03 + 4));
  P0.run = p.ground && !w.morph ? v : 0;
  P0.stride = w.stride;
  const fall = p.vy / (tall(w) ** 0.6 * 6);
  P0.air = p.ground || w.morph || w.climb >= 0 ? 0 : Math.max(-1, Math.min(1, fall));
  sway += ((p.ground ? 0 : -P0.air * 0.6) - v * 0.5 - sway) * 0.14;
  P0.sway = o.reduced ? 0 : sway;
  P0.sx = P0.sy = 1;
  P0.tail = 1;
  P0.alpha = 1;
  P0.mood = o.mood;
  P0.look = v > 0.1 || o.reduced ? 0 : Math.max(-1, Math.min(1, Math.sin(t * 0.55) * 1.9));
  if (w.climb >= 0) P0.mood = "climb";
  if (w.crouch) {
    P0.sy = 0.86;
    P0.sx = 1.1;
    P0.mood = "strain";
  }
  landed = p.ground ? Math.min(1, landed + 0.09) : 0;
  if (p.ground && landed < 1 && !w.morph && !o.reduced) {
    const k = Math.sin(landed * Math.PI) * 0.16;
    P0.sy = 1 - k;
    P0.sx = 1 + k * 0.7;
  }
  if (w.end > 20) P0.mood = "cheer";
  if (w.hold) P0.mood = w.hold.t < HOLD.rest ? "strain" : cmpTo(w) ? "wow" : "cheer";
  if (w.dive) P0.mood = w.dive.t < DIVE.fall ? "wow" : "cheer";
  const m = w.morph;
  if (!m) return;
  P0.tail = PH.name === "settle" || PH.name === "grow" || PH.name === "droop" ? 1 : 0;
  const up = num(m.to) > num(m.from);
  if (PH.name === "wrap" || PH.name === "count") P0.mood = "calm";
  else if (PH.name === "wind") {
    const k = Math.sin(PH.u * Math.PI * 0.5) * (o.reduced ? 0.06 : up ? 0.26 : 0.12);
    P0.sy = 1 - k;
    P0.sx = 1 + k * 0.8;
    P0.mood = "strain";
  } else if (PH.name === "whoosh") {
    const k = o.reduced ? 0 : Math.sin(PH.u * Math.PI) * 0.22;
    P0.sy = up ? 1 + k * 0.6 : 1 - k * 0.5;
    P0.sx = up ? 1 - k * 0.7 : 1 + k * 0.6;
    P0.mood = "wow";
  } else if (PH.name === "settle") {
    const k = o.reduced ? 0 : 0.12 * Math.exp(-PH.u * 5) * Math.sin(PH.u * 17 + 1.5);
    P0.sy = 1 - k * 0.5;
    P0.sx = 1 + k;
    P0.mood = m.fit === "ok" ? "cheer" : "worry";
  } else if (PH.name === "droop") P0.mood = "worry";
}

/** Rings and after-images: the loudest moment in the game. Nothing here under reduced motion. */
function drawWhoosh(ctx, w, o) {
  const m = w.morph;
  if (!m || o.reduced) return;
  const x = centerCm(w);
  const y = -feetCm(w);
  if (PH.name === "whoosh") {
    const a = num(m.from);
    const b = Math.max(0.7, Math.min(m.top, num(m.to)));
    const keepA = POSE.alpha;
    const keepH = POSE.h;
    for (let i = 3; i > 0; i--) {
      const u = PH.u - i * 0.13;
      if (u <= 0) continue;
      POSE.h = a * (b / a) ** ease(u);
      POSE.alpha = 0.3 - i * 0.07;
      drawTuck(ctx, POSE);
    }
    POSE.h = keepH;
    POSE.alpha = keepA;
  }
  const since = PH.name === "whoosh" ? PH.u * 0.45 : PH.name === "settle" ? 0.45 + PH.u * 0.9 : -1;
  if (since < 0 || since > 1) return;
  const R = Math.max(num(m.from), Math.min(m.top, num(m.to)));
  const shrink = num(m.to) < num(m.from);
  for (let i = 0; i < 3; i++) {
    const u = since - i * 0.12;
    if (u <= 0 || u >= 1) continue;
    const r = R * (shrink ? 1 - out(u) * 0.86 : 0.12 + out(u) * 1.05);
    ctx.globalAlpha = (1 - u) * 0.75;
    ctx.strokeStyle = i === 1 ? PAL.gold : PAL.tealGlow;
    ctx.lineWidth = R * 0.03 * (1 - u) + R * 0.004;
    ctx.beginPath();
    ctx.ellipse(x, y - R * 0.04, r, r * 0.2, 0, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const an = (k / 8) * TAU + i * 0.3;
      const cy = y - keepMid(w) * 0.5;
      ctx.moveTo(x + Math.cos(an) * r * 0.62, cy + Math.sin(an) * r * 0.62);
      ctx.lineTo(x + Math.cos(an) * r * 0.76, cy + Math.sin(an) * r * 0.76);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
const keepMid = (w) => Math.min(CEIL, POSE.h || tall(w));

/** Tuck's tail, from the hip to the foot of the thing it is wrapped around. */
function drawTether(ctx, x0, y0, x1, y1, h) {
  ctx.beginPath();
  ctx.moveTo(x0, y0 - h * 0.15);
  ctx.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + h * 0.02, x1, y1 - 0.4);
  ctx.lineCap = "round";
  ctx.lineWidth = h * 0.11;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.lineWidth = h * 0.08;
  ctx.strokeStyle = PAL.gold;
  ctx.stroke();
}

/** Whoever is shorter stands in front, so neither hides the other. */
const inFront = (th, o) =>
  th.up ? ledgeFront(th.up, o) : (th.cm ? num(th.cm) : th.kind === "pot" && !th.grown ? 14 : 999) < o.h;
/** A stool and what stands on it move forward together, once Tuck on the floor would tower over them. */
const ledgeFront = (up, o) => o.feet < 0.5 && o.h > up * 1.6;
function drawThings(ctx, w, t, o, xl, xr, front) {
  const m = w.morph;
  for (const r of w.rooms)
    for (let k = 0; k < r.things.length; k++) {
      const th = r.things[k];
      if (inFront(th, o) !== front) continue;
      if (th.x < xl - 60 || th.x > xr + 60) continue;
      const mine = m && m.room === r.i && m.thing === k;
      if (th.kind === "mirror") drawMirror(ctx, th.x, 66, t, th.spent && !mine), !th.spent && reflect(ctx, th.x);
      else if (th.kind === "pot") {
        let h = heightOf(th);
        if (mine && PH.name === "grow") {
          const u = out(PH.u);
          h *= o.reduced ? u : u + Math.sin(PH.u * Math.PI * 3) * 0.03 * (1 - PH.u);
        }
        drawPot(ctx, th.x, h, o.reduced ? 0 : t, CEIL - 1);
      } else {
        drawThing(ctx, th.kind, th.x, -th.up, num(th.cm), th.rungs || 10);
        if (th.carved || th.dial) drawPlate(ctx, th.x, -th.up, num(th.cm), th.dial);
      }
      // Open console: the tail lies loosely around it, all 100 bands, none counted.
      if (o.subject === th && th.kind !== "pot") bandsOn(ctx, w, th, 100, -1);
      else if (mine && PH.name === "wrap") bandsOn(ctx, w, th, Math.round(100 * out(PH.u)), -1);
      else if (mine && (PH.name === "count" || PH.name === "wind"))
        bandsOn(ctx, w, th, 100, PH.name === "wind" ? num(m.p) : num(m.p) * ease(PH.u));
    }
}

/**
 * A thing at least as tall as Tuck stands behind; where Tuck covers it, it shows
 * through, so nothing a student needs is ever lost behind a big back.
 */
function showThrough(ctx, w, o) {
  if (o.h < 24 || w.morph || PH.name) return;
  const r = o.room;
  const half = POSE.h * 0.4;
  for (let k = 0; k < r.things.length; k++) {
    const th = r.things[k];
    if (th.spent || inFront(th, o) || Math.abs(th.x - POSE.x) > half + 6) continue;
    ctx.save();
    ctx.beginPath();
    ctx.rect(POSE.x - half, POSE.y - POSE.h * 1.02, half * 2, POSE.h * 1.04);
    ctx.clip();
    ctx.globalAlpha = 0.42;
    if (th.kind === "pot") drawPot(ctx, th.x, heightOf(th), 0, CEIL - 1);
    else if (th.kind !== "mirror") drawThing(ctx, th.kind, th.x, -th.up, num(th.cm), th.rungs || 10);
    ctx.restore();
  }
}

/** What the glass sees: Tuck, the other way round, a little farther off. */
function reflect(ctx, x) {
  const d = POSE.x - x;
  if (Math.abs(d) > 60) return;
  const { face, alpha, h } = POSE;
  const px = POSE.x;
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x, -37, 17, 25, 0, 0, TAU);
  ctx.clip();
  POSE.x = x - d * 0.35;
  POSE.face = -face;
  POSE.alpha = 0.5;
  POSE.h = h * 0.92;
  const y = POSE.y;
  POSE.y = Math.min(y - 6, -8);
  drawTuck(ctx, POSE);
  ctx.restore();
  POSE.x = px;
  POSE.y = y;
  POSE.face = face;
  POSE.alpha = alpha;
  POSE.h = h;
}

export function draw(ctx, w, t, dt, cam, o) {
  scatter(w.w);
  const half = cam.w / cam.z;
  const xl = cam.cx - half;
  const xr = cam.cx + half;
  const m = w.morph;
  o.h = tall(w);
  o.cx = centerCm(w);
  o.feet = feetCm(w);
  o.room = currentRoom(w);

  // The shelf overhead.
  ctx.fillStyle = "#26292d";
  ctx.fillRect(xl, -CEIL - 900, xr - xl, 900);
  ctx.fillStyle = "#4a352f";
  ctx.fillRect(xl, -CEIL - 14, xr - xl, 14);
  ctx.fillStyle = "#6d4a3a";
  ctx.fillRect(xl, -CEIL - 3, xr - xl, 3);

  drawFloor(ctx, w, cam, xl, xr, 400);
  for (const r of w.rooms) if (r.nook) drawNook(ctx, r.nook, t, o);
  for (const s of w.solids) if (s.kind === "ledge" && !ledgeFront(-s.y / U, o)) drawLedge(ctx, s);
  for (const r of w.rooms) drawMat(ctx, r, t, o);
  for (const g of w.ropes) drawRope(ctx, g);
  drawHome(ctx, w, t);

  if (m) phase(m, PH);
  else PH.name = "";
  pose(w, t, o);
  drawThings(ctx, w, t, o, xl, xr, false);
  for (const r of w.rooms) if (r.gate.x < xr + 10 && r.gate.x + r.gate.thick > xl - 10) drawWall(ctx, w, r, cam, t, o);

  for (const r of w.rooms) if (r.gate.type === "plank" && r.gate.x < xr + 10 && r.gate.x + r.gate.thick > xl - 10) drawPlank(ctx, w, r, t, o);

  // Contact shadow.
  const feet = Math.max(0, feetCm(w));
  if (!w.dive) {
    ctx.globalAlpha = Math.max(0.08, 0.4 - (feet / tall(w)) * 0.2);
    ctx.fillStyle = "#050b16";
    ctx.beginPath();
    ctx.ellipse(POSE.x, w.climb < 0 && w.p.ground ? POSE.y : 0, POSE.h * 0.3, POSE.h * 0.035, 0, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  if (m && m.thing >= 0 && !POSE.tail) {
    const th = w.rooms[m.room].things[m.thing];
    if (th.kind !== "mirror") drawTether(ctx, POSE.x, POSE.y, th.x, -th.up, POSE.h);
  }
  drawWhoosh(ctx, w, o);
  drawTuck(ctx, POSE);
  for (const s of w.solids) if (s.kind === "ledge" && ledgeFront(-s.y / U, o)) drawLedge(ctx, s);
  drawThings(ctx, w, t, o, xl, xr, true);
  showThrough(ctx, w, o);
  if (m && (m.thing < 0 || w.rooms[m.room].things[m.thing].kind === "mirror")) {
    // The mirror measures Tuck: the 100 bands are on Tuck.
    const a = num(m.from);
    if (PH.name === "wrap") drawBands(ctx, "tuck", POSE.x, POSE.y, a, Math.round(100 * out(PH.u)), -1);
    else if (PH.name === "count") drawBands(ctx, "tuck", POSE.x, POSE.y, a, 100, num(m.p) * ease(PH.u));
  }
  // A little night light of Tuck's own, so a 3 cm Tuck is never lost in the dark.
  glow(ctx, sprites.cool, POSE.x, POSE.y - POSE.h * 0.55, POSE.h * 1.1, 0.12, POSE.h > 12);
  drawPuffs(ctx, dt, 34 / cam.z);
}

function bandsOn(ctx, w, th, n, lit) {
  if (th.kind === "mirror") {
    if (lit < 0 && !w.morph) drawBands(ctx, "tuck", centerCm(w), -feetCm(w), tall(w), n, lit);
    return;
  }
  drawBands(ctx, th.kind, th.x, -th.up, heightOf(th), n, lit);
}

// ---------- words and measuring marks, in screen space ----------
const BOX = { x: new Float64Array(16), y: new Float64Array(16), w: new Float64Array(16), h: new Float64Array(16) };
const VIEW = { x0: 0, y0: 0, x1: 960, y1: 540 };
/**
 * tags: { x, up, text, kind, on } in centimeters; built by the game only when
 * something they say changes. fs is the type size in canvas px.
 */
export function overlay(ctx, w, cam, tags, fs, o, t) {
  const floor = cam.Y(0);
  const top = o.stack ? 6 : 78;
  const low = cam.vh - fs * 2.2;
  ctx.lineCap = "butt";
  const r = currentRoom(w);
  // The arch's height, marked from floor to lip on its near side.
  for (const x of w.rooms) {
    if (Math.abs(x.i - r.i) > 1 || x.gate.type === "mirror" || x.gate.type === "plank") continue;
    if (x.gate.type === "bar" && !x.gate.bar) continue;
    const gx = cam.X(x.gate.x) - 11;
    if (gx < -20 || gx > cam.vw + 20) continue;
    const y = cam.Y(x.gate.type === "bar" ? barNow(w, x) : num(x.gate.hi));
    ctx.strokeStyle = PAL.gold;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(gx, floor);
    ctx.lineTo(gx, y);
    ctx.moveTo(gx - 6, y);
    ctx.lineTo(gx + 9, y);
    ctx.moveTo(gx - 6, floor);
    ctx.lineTo(gx + 6, floor);
    ctx.stroke();
  }
  if (cam.point && !cam.point.quiet && !w.morph) recallMark(ctx, w, cam, t);
  if (w.judged && w.borrow && !w.morph && !r.solved && !o.subject) misfit(ctx, w, cam, r);

  ctx.font = o.font;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const ph = fs * 1.75;
  // Tuck's own box is taken first, so no tag lands on that face.
  let n = 1;
  BOX.x[0] = cam.X(centerCm(w));
  BOX.y[0] = cam.Y(feetCm(w) + POSE.h * 0.6);
  BOX.w[0] = POSE.h * 0.5 * cam.z;
  BOX.h[0] = POSE.h * 0.6 * cam.z;
  VIEW.x1 = cam.vw;
  VIEW.y0 = top;
  VIEW.y1 = low + ph;
  for (let i = 0; i < tags.length && n < BOX.x.length; i++) {
    const a = tags[i];
    if (a.room !== r.i && !(r.solved && a.room === r.i + 1)) continue;
    const x = cam.X(a.x);
    // Out of the picture: a pointer at the edge says what is that way.
    const off = x < 6 ? -1 : x > cam.vw - 6 ? 1 : 0;
    if (off && (!a.on || a.room !== r.i || r.solved || a.kind === "claim" || a.kind === "rope" || a.kind === "bar" || w.morph || cam.point || o.subject)) continue;
    const text = off ? a.far : a.text;
    const bw = (off ? a.fw + fs * 1.2 : a.w) + fs * 1.1;
    let y = off ? top + fs * 0.4 : cam.Y(a.up) - ph - 9;
    if (a.kind === "gate" && y < top + ph && cam.Y(a.up) > top) y = top;
    y = Math.max(top, Math.min(low, y));
    // Beside Tuck rather than on top of the thing, when the two would collide.
    const clear = (bw + BOX.w[0]) / 2 + 6;
    const d = x - BOX.x[0];
    const side = !off && Math.abs(d) < clear && Math.abs(d) > clear - bw * 0.6 && Math.abs(y + ph / 2 - BOX.y[0]) < (ph + BOX.h[0]) / 2;
    BOX.x[n] = Math.max(bw / 2 + 4, Math.min(cam.vw - bw / 2 - 4, side ? BOX.x[0] + Math.sign(d) * clear : x));
    BOX.y[n] = y + ph / 2;
    BOX.w[n] = bw;
    BOX.h[n] = ph;
    if (!place(BOX, n, VIEW, 4)) continue;
    const cx = BOX.x[n];
    y = BOX.y[n] - ph / 2;
    n++;
    ctx.fillStyle = a.kind === "claim" ? "rgba(244,236,216,0.94)" : "rgba(9,18,34,0.9)";
    rr(ctx, cx - bw / 2, y, bw, ph, 7);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = a.kind === "gate" ? PAL.gold : a.kind === "bar" || a.kind === "claim" ? PAL.terra : a.on ? PAL.teal : "#5d6f8c";
    ctx.stroke();
    ctx.fillStyle = a.kind === "claim" ? "#2a1a12" : a.on || a.kind === "gate" ? PAL.ink : PAL.muted;
    ctx.fillText(text, cx - off * fs * 0.6, y + ph / 2 + 1);
    if (!off) continue;
    const px = cx + off * (bw / 2 - fs * 0.5);
    ctx.fillStyle = PAL.gold;
    ctx.beginPath();
    ctx.moveTo(px, y + ph / 2);
    ctx.lineTo(px - off * fs * 0.62, y + ph / 2 - fs * 0.45);
    ctx.lineTo(px - off * fs * 0.62, y + ph / 2 + fs * 0.45);
    ctx.fill();
  }
  if (w.claim) {
    const y = cam.Y(w.claim.cm);
    const x = cam.X(w.rooms[w.claim.room].gate.x);
    ctx.strokeStyle = PAL.cream;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 2, y);
    ctx.quadraticCurveTo(x + 14, y - 3, x + 30, y + 1);
    ctx.stroke();
  }
}

/** The thing Tuck's line is about: its whole height, marked and lit for a moment. */
function recallMark(ctx, w, cam, t) {
  const q = cam.point;
  const x = cam.X(q.x);
  const y0 = cam.Y(0);
  const y1 = cam.Y(Math.min(CEIL, q.up));
  const side = q.side * cam.z + 16;
  const r = Math.max(40, (y0 - y1) * 0.8);
  glow(ctx, sprites.warm, x, (y0 + y1) / 2, r, 0.28 + (cam.reducedMotion ? 0 : Math.sin((t - q.since) * 5) * 0.08));
  ctx.strokeStyle = PAL.tealGlow;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - side, y0);
  ctx.lineTo(x - side, y1);
  ctx.moveTo(x - side - 7, y1);
  ctx.lineTo(x + side, y1);
  ctx.moveTo(x - side - 7, y0);
  ctx.lineTo(x - side + 7, y0);
  ctx.stroke();
}

/** After a wrong size: how far off it is, shown and never measured out loud. */
function misfit(ctx, w, cam, r) {
  const h = tall(w);
  const g = r.gate;
  const x = cam.X(centerCm(w));
  const head = cam.Y(feetCm(w) + h);
  // The mark that was missed: the bar, or failing that the beam or the handle.
  if (g.type === "bar" && !g.bar) return;
  const met = g.type === "bar" && g.bar && Math.abs(h - num(g.bar)) < 1e-9;
  const lo = met ? (g.handle ? num(g.handle) : 0) : num(g.lo);
  const hi = met ? (g.beam ? num(g.beam) : CEIL) : num(g.hi);
  const short = h < lo;
  const y = cam.Y(short ? lo : hi);
  if (!short && h <= hi) return;
  ctx.strokeStyle = PAL.terra;
  ctx.lineWidth = 3;
  ctx.setLineDash(DASH);
  const half = Math.max(16, h * cam.z * 0.34);
  ctx.beginPath();
  ctx.moveTo(x - half, y);
  ctx.lineTo(short ? x + half : Math.max(x + half, cam.X(g.x)), y);
  ctx.moveTo(x - half, head);
  ctx.lineTo(x + half, head);
  ctx.stroke();
  ctx.setLineDash(NONE);
  if (Math.abs(head - y) < 12) return;
  const ax = x - half + 5;
  const d = head > y ? 1 : -1;
  ctx.beginPath();
  ctx.moveTo(ax, y);
  ctx.lineTo(ax, head);
  ctx.moveTo(ax - 5, y + 7 * d);
  ctx.lineTo(ax, y);
  ctx.lineTo(ax + 5, y + 7 * d);
  ctx.moveTo(ax - 5, head - 7 * d);
  ctx.lineTo(ax, head);
  ctx.lineTo(ax + 5, head - 7 * d);
  ctx.stroke();
}
