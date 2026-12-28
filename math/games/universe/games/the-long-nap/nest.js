// The Long Nap — a nest of shells. Every shell has as many ribs as its number.
//
// The outer shell lights one rib a year. When all its ribs are lit it opens at the top
// and lights one rib of the shell inside it. When every gap lines up, the way out is clear.

import { glow } from "../../runtime/light.js";
import { motion } from "../../runtime/cast.js";
import { coreR, nestR, shellR, shellT } from "./place.js";

const TAU = Math.PI * 2;
export const SHELL = { 2: "#e8b84f", 3: "#d9734e", 5: "#5fbdb2", 7: "#a9c97e" };
const DARK = { 2: "#6b4a16", 3: "#63301c", 5: "#1d5450", 7: "#3f5a2c" };
const LIT = { 2: "#fff0b8", 3: "#ffd2b0", 5: "#d6fff6", 7: "#eeffc9" };
export const toneOf = (v) => SHELL[v] || "#c9b98a";

/**
 * @param {number[]} vals shells from the outside in
 * @param {number[]} lit ribs lit in each
 * @param {number[]} gap how far each stands open, 0 to 1 (eased by the stage)
 * @param {{frost: number, crack: number[], ghost: number, pulse: number[], numbers: boolean, font: number}} o
 */
export function drawNest(ctx, l, x, y, vals, lit, gap, o) {
  const n = vals.length;
  const th = shellT(l, n) - 2.4;
  ctx.lineCap = "butt";
  for (let i = 0; i < n; i++) {
    const v = vals[i];
    const r = shellR(l, n, i);
    const g = gap[i] || 0;
    const open = 0.1 + g * 0.62; // half the gap at the top, in radians
    const from = -Math.PI / 2 + open;
    const span = TAU - open * 2;
    const crack = o.crack?.[i] || 0;
    const lift = (o.pulse?.[i] || 0) * 2.4;
    const cy = y - lift;
    // The shell itself: a dark edge, its colour, and light along the upper left.
    ctx.strokeStyle = "rgba(4,18,16,.75)";
    ctx.lineWidth = th + 3;
    ctx.beginPath();
    ctx.arc(x, cy + 1, r, from, from + span);
    ctx.stroke();
    // Ribs: one for every count, with a groove between them.
    const step = span / v;
    const pad = Math.min(0.09, step * 0.12) * (30 / Math.max(30, r));
    for (let j = 0; j < v; j++) {
      const on = j < (lit[i] || 0);
      ctx.strokeStyle = on ? toneOf(v) : DARK[v] || "#5a4a2c";
      ctx.lineWidth = th;
      ctx.beginPath();
      ctx.arc(x, cy, r, from + j * step + pad, from + (j + 1) * step - pad);
      ctx.stroke();
      ctx.strokeStyle = on ? LIT[v] || "#fff4cf" : "rgba(255,240,205,.2)";
      ctx.lineWidth = on ? 2.6 : 1.4;
      ctx.beginPath();
      ctx.arc(x, cy, r + th * 0.24, from + j * step + pad * 1.8, from + (j + 1) * step - pad * 1.8);
      ctx.stroke();
    }
    if (crack > 0) {
      // A seam: the shell gapes on both sides.
      ctx.strokeStyle = "#f3fbf6";
      ctx.lineWidth = 2 + crack * 2.5;
      for (const a of [0.12, Math.PI - 0.12]) {
        ctx.beginPath();
        for (let k = 0; k <= 5; k++) {
          const q = r - th * 0.62 + (th * 1.24 * k) / 5;
          const b = a + (k % 2 ? 0.07 : -0.07) * crack;
          ctx.lineTo(x + Math.cos(b) * q, cy + Math.sin(b) * q);
        }
        ctx.stroke();
      }
    }
  }
  if (!motion.low && n && gap.length && Math.min(...gap.slice(0, n)) > 0.5) glow(ctx, x, y - 6, coreR(l) * 2.6, "rgba(255,214,120,.8)", 0.8);
}
/** The numbers sit on the ribs at the foot of each shell. */
export function nestNumbers(ctx, l, x, y, vals, font) {
  const n = vals.length;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `800 ${font}px "Atkinson Hyperlegible", system-ui, sans-serif`;
  // Many thin shells: the numbers step outside, in order from the outer shell in, each on a thread to its own.
  const side = n > 4;
  for (let i = 0; i < n; i++) {
    const r = shellR(l, n, i);
    if (side) {
      const row = i >> 1;
      const rows = Math.ceil(n / 2);
      const s = i % 2 ? 1 : -1;
      const gap = Math.min(font * 1.42, (l.half * 1.9) / rows);
      const ny = y + ((rows - 1) / 2 - row) * gap;
      const nx = x + s * (nestR(l) + font * 0.95);
      const a = Math.asin(Math.max(-0.9, Math.min(0.9, (ny - y) / nestR(l))));
      const [ex, ey] = [x + s * Math.cos(a) * r, y + Math.sin(a) * r];
      ctx.strokeStyle = "rgba(255,248,224,.75)";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(nx, ny);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.fillStyle = "#fff8e0";
      ctx.beginPath();
      ctx.arc(ex, ey, 2.2, 0, TAU);
      ctx.fill();
      disc(ctx, nx, ny, font, vals[i]);
      continue;
    }
    const a = Math.PI / 2 + (i % 2 ? -0.62 : 0.62) * (n > 2 ? 1 : 0.5);
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    disc(ctx, px, py, font, vals[i]);
  }
}
function disc(ctx, x, y, font, v) {
  ctx.fillStyle = "#10241f";
  ctx.beginPath();
  ctx.arc(x, y, font * 0.62, 0, TAU);
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = toneOf(v);
  ctx.stroke();
  ctx.fillStyle = "#fff3d2";
  ctx.fillText(String(v), x, y + 1);
}
