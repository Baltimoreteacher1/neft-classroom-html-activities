// Borrowed Wind — cloth, spars and chain. The cloth is one woven tile with the sun behind
// it; every sail is the exact outline from shapes.js filled with that tile, so what is
// drawn is always what is measured.

import { alpha, bake, darken, lighten } from "./scenery.js";
import { dice } from "../../runtime/materials.js";

const TAU = Math.PI * 2;
const memo = new WeakMap();
function tile(ctx, key, size, draw) {
  const s = bake.get(key, size, size, draw);
  let p = memo.get(s.img);
  if (!p) {
    p = ctx.createPattern(s.img, "repeat");
    p.scale = s.img.width / size;
    memo.set(s.img, p);
  }
  return p;
}
const M = typeof DOMMatrix === "undefined" ? null : new DOMMatrix();
function placeTile(p, x, y, k = 1) {
  if (!M) return p;
  M.a = M.d = k / p.scale;
  M.b = M.c = 0;
  M.e = x;
  M.f = y;
  p.setTransform(M);
  return p;
}
const canvasTile = (ctx) =>
  tile(ctx, "canvas", 240, (g) => {
    g.fillStyle = "#f3e6c8";
    g.fillRect(0, 0, 240, 240);
    const r = dice(3);
    g.lineWidth = 0.6;
    for (let i = 0; i < 240; i += 2.4) {
      g.strokeStyle = `rgba(120,84,44,${0.05 + r() * 0.09})`;
      g.beginPath();
      g.moveTo(0, i);
      g.lineTo(240, i);
      g.moveTo(i, 0);
      g.lineTo(i, 240);
      g.stroke();
    }
    for (let i = 0; i < 26; i++) {
      const [x, y, s] = [r() * 240, r() * 240, 14 + r() * 34];
      for (const [dx, dy] of [[0, 0], [240, 0], [-240, 0], [0, 240], [0, -240]]) {
        const c = g.createRadialGradient(x + dx, y + dy, 1, x + dx, y + dy, s);
        c.addColorStop(0, i % 3 ? "rgba(255,252,236,.22)" : "rgba(196,142,84,.13)");
        c.addColorStop(1, "rgba(255,252,236,0)");
        g.fillStyle = c;
        g.fillRect(x + dx - s, y + dy - s, s * 2, s * 2);
      }
    }
    // Widths of cloth sewn side by side: the overlap is darker with the sun behind it.
    for (const x of [0, 80, 160]) {
      g.fillStyle = "rgba(150,98,52,.2)";
      g.fillRect(x, 0, 6, 240);
      g.strokeStyle = "rgba(176,84,50,.55)";
      g.lineWidth = 1;
      g.setLineDash([4, 4]);
      g.beginPath();
      g.moveTo(x + 1, 0);
      g.lineTo(x + 1, 240);
      g.moveTo(x + 5, 0);
      g.lineTo(x + 5, 240);
      g.stroke();
      g.setLineDash([]);
    }
  });
/** Soft folds that travel through the cloth. */
const foldTile = (ctx) =>
  tile(ctx, "folds", 260, (g) => {
    for (let i = 0; i < 4; i++) {
      const x = i * 65;
      const c = g.createLinearGradient(x, 0, x + 65, 0);
      c.addColorStop(0, "rgba(116,72,34,0)");
      c.addColorStop(0.3, "rgba(116,72,34,.24)");
      c.addColorStop(0.52, "rgba(255,250,228,.36)");
      c.addColorStop(0.7, "rgba(255,250,228,.08)");
      c.addColorStop(1, "rgba(116,72,34,0)");
      g.fillStyle = c;
      g.fillRect(x, 0, 65, 260);
    }
  });

function trace(ctx, p) {
  ctx.moveTo(p[0][0], p[0][1]);
  for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]);
  ctx.closePath();
}
function line(ctx, a, b) {
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]);
  ctx.lineTo(b[0], b[1]);
}
/** A round spar from a to b in the current units. */
export function spar(ctx, a, b, w, tone = "#8a5a34") {
  ctx.lineCap = "round";
  line(ctx, a, b);
  ctx.strokeStyle = "rgba(38,22,10,.55)";
  ctx.lineWidth = w * 1.45;
  ctx.stroke();
  ctx.strokeStyle = tone;
  ctx.lineWidth = w;
  ctx.stroke();
  ctx.save();
  ctx.translate(-w * 0.16, -w * 0.2);
  line(ctx, a, b);
  ctx.strokeStyle = "rgba(255,226,170,.6)";
  ctx.lineWidth = w * 0.28;
  ctx.stroke();
  ctx.restore();
}
const COLD = "rgba(23,57,74,.35)";

/**
 * Draw one sail. The context's origin is the middle of its foot, y up is negative, one foot
 * is `u` units.
 * @param {any} s a sail from shapes.js
 * @param {{u: number, t: number, calm?: boolean, grid?: boolean, cut?: number, rolled?: number, roll?: number, warm?: string, strain?: number}} o
 *   cut: a chalked seam (1, 2); rolled: the part the cord takes in; roll: 0..1
 */
export function drawSail(ctx, s, o) {
  const { u } = o;
  const at = ([x, y]) => [x * u, -y * u];
  const live = [];
  const away = [];
  const holes = [];
  for (const q of s.parts) {
    const p = q.p.map(at);
    if (q.hole) holes.push(p);
    else if (q.off || (o.rolled === q.part && o.roll >= 1)) away.push({ p, q });
    else live.push({ p, q });
  }
  const b = s.box;
  const [x0, x1, y0, y1] = [b.x0 * u, b.x1 * u, -b.y1 * u, -b.y0 * u];
  if (live.length) {
    ctx.beginPath();
    for (const l of live) {
      if (o.rolled === l.q.part && o.roll > 0) {
        // The part is being taken in: it closes toward the seam.
        const [a, c] = s.seam.map(at);
        const mid = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
        trace(ctx, l.p.map((v) => (near(v, a) || near(v, c) ? v : [v[0] + (mid[0] - v[0]) * o.roll, v[1] + (mid[1] - v[1]) * o.roll])));
      } else trace(ctx, l.p);
    }
    for (const h of holes) trace(ctx, h);
    ctx.fillStyle = placeTile(canvasTile(ctx), x0, y0);
    ctx.fill("evenodd");
    const c = ctx.createLinearGradient(x0, y0, x1, y1);
    c.addColorStop(0, o.warm || "rgba(255,238,190,.5)");
    c.addColorStop(0.45, "rgba(255,240,205,.06)");
    c.addColorStop(1, "rgba(96,70,44,.4)");
    ctx.fillStyle = c;
    ctx.fill("evenodd");
    if (!o.plain) {
      ctx.fillStyle = placeTile(foldTile(ctx), o.calm ? 0 : -((o.t * (46 + (o.strain || 0) * 120)) % 260), 0);
      ctx.fill("evenodd");
    }
    if (o.grid) {
      ctx.save();
      ctx.clip("evenodd");
      ctx.beginPath();
      for (let x = Math.floor(b.x0 * 2) / 2 - 1; x <= b.x1 + 1; x++) {
        const gx = (Math.round(s.hang[0] * 100) / 100 + Math.round(x - Math.floor(b.x0))) * u;
        ctx.moveTo(gx - Math.ceil(Math.abs(b.x0 - s.hang[0])) * u, y0);
        ctx.lineTo(gx - Math.ceil(Math.abs(b.x0 - s.hang[0])) * u, y1);
      }
      for (let y = 0; y <= b.y1; y++) {
        ctx.moveTo(x0, -y * u);
        ctx.lineTo(x1, -y * u);
      }
      ctx.strokeStyle = "rgba(15,90,92,.5)";
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }
  }
  // Cloth rolled to its spoke, and the bare spars it left.
  for (const { p, q } of away) {
    ctx.beginPath();
    trace(ctx, p);
    ctx.strokeStyle = COLD;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    if (q.off) roll(ctx, p[1], p[2], u * 0.42);
  }
  if (o.rolled >= 0 && o.roll > 0 && s.seam) roll(ctx, at(s.seam[0]), at(s.seam[1]), u * (0.3 + 0.5 * o.roll));
  const w = Math.max(3, u * 0.19);
  for (const { p, q } of live) {
    if (o.rolled === q.part && o.roll > 0) continue;
    // Stitching just inside the edges.
    ctx.save();
    ctx.beginPath();
    trace(ctx, p);
    ctx.clip();
    ctx.setLineDash([u * 0.24, u * 0.2]);
    ctx.strokeStyle = "rgba(190,84,48,.75)";
    ctx.lineWidth = w * 2.6;
    ctx.beginPath();
    trace(ctx, p);
    ctx.globalAlpha = 0.16;
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.restore();
    if (q.panel) for (let i = 0; i < 3; i++) spar(ctx, p[i], p[(i + 1) % 3], w * 0.75);
    else for (let i = 0; i < p.length; i++) spar(ctx, p[i], p[(i + 1) % p.length], w);
  }
  for (const h of holes) {
    ctx.beginPath();
    trace(ctx, h);
    ctx.strokeStyle = "rgba(120,60,30,.9)";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = "#f0a27c";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (s.seam && !(o.roll > 0)) stitch(ctx, at(s.seam[0]), at(s.seam[1]), "#b8472a", 3);
  if (o.cut && s.cut?.[o.cut - 1]) stitch(ctx, at(s.cut[o.cut - 1][0]), at(s.cut[o.cut - 1][1]), "#0f6f6c", 4);
  for (const e of s.edges)
    if (e.k === "slant") {
      // The painted pole: the one edge somebody put a number on.
      spar(ctx, at(e.a), at(e.b), w * 1.5, "#d9734e");
      const [a, c] = [at(e.a), at(e.b)];
      ctx.lineCap = "butt";
      ctx.setLineDash([u * 0.35, u * 0.9]);
      line(ctx, a, c);
      ctx.strokeStyle = "#fbf1d9";
      ctx.lineWidth = w * 1.1;
      ctx.stroke();
      ctx.setLineDash([]);
    }
  if (s.wheel || s.wheels)
    for (const q of s.wheels || [s.wheel]) ring(ctx, q.x * u, -q.y * u, u * 0.34);
  if (s.frame) {
    const [fx, fy, fw, fh] = s.frame;
    ctx.strokeStyle = "rgba(15,90,92,.75)";
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 5]);
    ctx.strokeRect(fx * u, -(fy + fh) * u, fw * u, fh * u);
    ctx.setLineDash([]);
  }
  if (s.bite) {
    const [a, m, c] = s.bite.map(at);
    ctx.strokeStyle = "#a8583a";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (const [p, q] of [[a, m], [m, c]])
      for (let i = 0; i <= 9; i++) {
        const k = i / 9;
        const d = i % 2 ? 3.4 : -0.6;
        const [x, y] = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
        if (p === a) ctx.lineTo(x, y + d);
        else ctx.lineTo(x - d, y);
      }
    ctx.stroke();
  }
}
const near = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) < 0.5;
function stitch(ctx, a, b, tone, w) {
  line(ctx, a, b);
  ctx.strokeStyle = "rgba(90,52,24,.35)";
  ctx.lineWidth = w * 2.4;
  ctx.stroke();
  ctx.setLineDash([9, 6]);
  ctx.strokeStyle = tone;
  ctx.lineWidth = w;
  ctx.stroke();
  ctx.setLineDash([]);
}
function roll(ctx, a, b, w) {
  ctx.lineCap = "round";
  line(ctx, a, b);
  ctx.strokeStyle = "#5d3f26";
  ctx.lineWidth = w * 1.12;
  ctx.stroke();
  ctx.strokeStyle = "#cdb083";
  ctx.lineWidth = w * 0.92;
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,240,205,.7)";
  ctx.lineWidth = w * 0.24;
  ctx.stroke();
  ctx.lineCap = "butt";
  ctx.setLineDash([3, w * 1.5]);
  ctx.strokeStyle = "#b8472a";
  ctx.lineWidth = w * 1.16;
  ctx.stroke();
  ctx.setLineDash([]);
}
export function ring(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = "#7a5316";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - r * 0.12, y - r * 0.14, r * 0.78, 0, TAU);
  ctx.fillStyle = "#f2c566";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.34, 0, TAU);
  ctx.fillStyle = "#5a3a10";
  ctx.fill();
}

/* ---------- chain ---------- */
/** Two sizes are painted, because the camera zooms freely; a frame scales the nearer one. */
const sized = (key, L, a, b, draw) => {
  const l = L > 5 ? 8 : 4;
  return { img: bake.get(`${key}${l}`, l * a, l * b, (g) => draw(g, l)).img, w: L * a, h: L * b };
};
/** Ten hanging links, the last one with a brass tag. One link is `l` units long. */
export function strip(L) {
  return sized("strip", L, 2.6, 10.6, (g, l) => {
    const x = l * 1.1;
    for (let i = 0; i < 10; i++) {
      const y = i * l + l * 0.5;
      if (i % 2) {
        g.strokeStyle = "#10252f";
        g.lineWidth = l * 0.34;
        g.beginPath();
        g.ellipse(x, y, l * 0.27, l * 0.56, 0, 0, TAU);
        g.stroke();
        g.strokeStyle = "#7d97a0";
        g.lineWidth = l * 0.17;
        g.stroke();
        g.strokeStyle = "rgba(255,250,230,.85)";
        g.lineWidth = l * 0.08;
        g.beginPath();
        g.ellipse(x - l * 0.05, y, l * 0.27, l * 0.56, 0, 2.2, 4.4);
        g.stroke();
      } else {
        g.fillStyle = "#10252f";
        g.beginPath();
        g.roundRect(x - l * 0.19, y - l * 0.68, l * 0.38, l * 1.36, l * 0.19);
        g.fill();
        g.fillStyle = "#93abb0";
        g.beginPath();
        g.roundRect(x - l * 0.11, y - l * 0.6, l * 0.2, l * 1.2, l * 0.1);
        g.fill();
      }
    }
    g.fillStyle = "#7a5316";
    g.beginPath();
    g.arc(x + l * 0.62, l * 9.5, l * 0.62, 0, TAU);
    g.fill();
    g.fillStyle = "#f2c566";
    g.beginPath();
    g.arc(x + l * 0.56, l * 9.4, l * 0.44, 0, TAU);
    g.fill();
  });
}
const lying = (L) =>
  sized("lie", L, 2, 1.4, (g, l) => {
    g.strokeStyle = "#0e222b";
    g.lineWidth = l * 0.36;
    g.beginPath();
    g.ellipse(l, l * 0.72, l * 0.6, l * 0.32, 0, 0, TAU);
    g.stroke();
    g.strokeStyle = "#8aa2a8";
    g.lineWidth = l * 0.19;
    g.stroke();
    g.strokeStyle = "rgba(255,250,230,.8)";
    g.lineWidth = l * 0.09;
    g.beginPath();
    g.ellipse(l, l * 0.68, l * 0.6, l * 0.32, 0, 3.3, 5.2);
    g.stroke();
  });
/** `n` links (whole) hanging from (x, y) down; `drift` bends the chain with the wind. */
export function hangChain(ctx, x, y, n, l, drift, bottom = 1e9) {
  const s = strip(l);
  const k = s.img.width / s.w;
  for (let i = 0; i * 10 < n; i++) {
    const y0 = y + i * 10 * l;
    if (y0 > bottom) break;
    const m = Math.min(10, n - i * 10);
    const dx = drift * ((i * 10) / 60) ** 1.4 * 12;
    if (y0 + 11 * l < 0) continue;
    const h = Math.min(s.h, m === 10 ? s.h : m * l + l * 0.1);
    ctx.drawImage(s.img, 0, 0, s.img.width, h * k, x - l * 1.1 + dx, y0, s.w, h);
  }
}
/** Where the i-th link of a heap lies, in link lengths: a pile that grows outward. */
const spots = [];
{
  const r = dice(1234);
  for (let i = 0; i < 420; i++) {
    const R = 0.75 * Math.sqrt(i + 1);
    const x = (r() * 2 - 1) * R;
    spots.push([x, Math.max(0, (R - Math.abs(x)) * 0.42 * r()), r()]);
  }
}
/** A heap of exactly `n` links on the ground at (x, y). */
export function heap(ctx, x, y, n, l) {
  const s = lying(l);
  for (let i = Math.min(n, spots.length) - 1; i >= 0; i--) {
    const [dx, dy] = spots[i];
    ctx.drawImage(s.img, x + dx * l - l, y - dy * l - l, s.w, s.h);
  }
}
/**
 * The hauled chain on its rail: every ten links hang doubled on a peg with a brass tag,
 * the rest hang in one strand. Returns the width used.
 */
export function rail(ctx, x, y, n, l, room) {
  const tens = Math.floor(n / 10);
  const rest = n % 10;
  const s = strip(l);
  const k = s.img.width / s.w;
  const step = Math.min(l * 3, room / Math.max(1, tens + (rest ? 1 : 0)));
  // They fill the rail from its right end: the loose strand hangs nearest to Bruma.
  x -= (tens + (rest ? 1 : 0)) * step - l;
  for (let i = 0; i < tens; i++) {
    const px = x + i * step;
    ctx.drawImage(s.img, 0, 0, s.img.width, 5 * l * k, px - l * 0.6, y, s.w, 5 * l);
    ctx.drawImage(s.img, 0, 5 * l * k, s.img.width, 5.6 * l * k, px + l * 0.1, y, s.w, 5.6 * l);
  }
  if (rest) ctx.drawImage(s.img, 0, 0, s.img.width, (rest * l + l * 0.1) * k, x + tens * step - l * 0.4, y, s.w, rest * l + l * 0.1);
  return (tens + (rest ? 1 : 0)) * step;
}
export { alpha, darken, lighten };
