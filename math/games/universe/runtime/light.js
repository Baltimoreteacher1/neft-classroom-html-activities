// Light: soft pools that add, shafts, haze that thickens with distance, a dark
// out-of-focus foreground, skylines with real roofs, and one last grade over the
// frame. Every gradient is baked; drawing one is a single image copy.

import { sheet } from "./surface.js";
import { Baker, dice, slab } from "./materials.js";
import { alpha, mix, parse, safe } from "./palette.js";

const bake = new Baker();

/* ---------- pools ---------- */
const glows = new Map();
function glowSprite(color) {
  let c = glows.get(color);
  if (c) return c;
  if (glows.size > 80) glows.clear();
  const [r, g, b, a] = parse(color);
  c = sheet(1, 1);
  c.width = c.height = 96;
  const x = c.getContext("2d");
  const rad = x.createRadialGradient(48, 48, 0, 48, 48, 48);
  // Falls off like light does, not in a straight line.
  for (const [at, k] of [[0, 1], [0.12, 0.82], [0.3, 0.45], [0.55, 0.16], [0.8, 0.04], [1, 0]])
    rad.addColorStop(at, `rgba(${r},${g},${b},${a * k})`);
  x.fillStyle = rad;
  x.fillRect(0, 0, 96, 96);
  glows.set(color, c);
  return c;
}
/** A soft glow laid over the picture. */
export function glow(ctx, x, y, r, color, a = 1) {
  ctx.globalAlpha = Math.max(0, Math.min(1, a));
  ctx.drawImage(glowSprite(color), x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = 1;
}
/** Light that adds: a lamp on a wall, a fire, a lit window. `sy` flattens it into a pool on the ground. */
export function pool(ctx, x, y, r, color, a = 1, sy = 1) {
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = Math.max(0, Math.min(1, a));
  ctx.drawImage(glowSprite(color), x - r, y - r * sy, r * 2, r * 2 * sy);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
}
/** A cone of light from (x, y) downward: `spread` wide at the far end. */
export function shaft(ctx, x, y, spread, len, color, a = 0.3) {
  const s = bake.get(color, 128, 128, (g) => {
    for (let i = 0; i < 24; i++) {
      const k = i / 24;
      const v = g.createLinearGradient(0, 0, 0, 128);
      v.addColorStop(0, alpha(color, 0.09));
      v.addColorStop(1, alpha(color, 0));
      g.fillStyle = v;
      g.beginPath();
      g.moveTo(64 - 7 * (1 - k * 0.6), 0);
      g.lineTo(64 + 7 * (1 - k * 0.6), 0);
      g.lineTo(64 + 62 * (1 - k * 0.8), 128);
      g.lineTo(64 - 62 * (1 - k * 0.8), 128);
      g.fill();
    }
  });
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = a;
  ctx.drawImage(s.img, x - spread, y, spread * 2, len);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
}

/* ---------- distance ---------- */
/** Paint haze over what is already in a bake: thicker toward the bottom. */
export function haze(g, w, h, color, top = 0, bottom = 0.6) {
  g.save();
  g.globalCompositeOperation = "source-atop";
  const c = g.createLinearGradient(0, 0, 0, h);
  c.addColorStop(0, alpha(color, top));
  c.addColorStop(1, alpha(color, bottom));
  g.fillStyle = c;
  g.fillRect(0, 0, w, h);
  g.restore();
}

/** Out of focus: paint small, enlarge. Works where ctx.filter does not. */
export function defocus(g, w, h, blur, draw) {
  const k = 1 / Math.max(1, blur);
  let c = sheet(1, 1);
  c.width = Math.ceil(w * k * 2);
  c.height = Math.ceil(h * k * 2);
  const x = c.getContext("2d");
  x.scale(k * 2, k * 2);
  draw(x, w, h);
  for (let i = 0; i < 2; i++) {
    const d = sheet(1, 1);
    d.width = c.width;
    d.height = c.height;
    const y = d.getContext("2d");
    y.globalAlpha = 0.34;
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [0, 0]]) y.drawImage(c, dx, dy);
    c = d;
  }
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = "high";
  g.drawImage(c, 0, 0, w, h);
}

/**
 * A town, not a bar chart: gables, sheds, domes, water towers, chimneys, masts,
 * and windows that are lit in clusters. Bottom-aligned in w x h; tiles at w.
 * @param {{tone: string, seed?: number, lights?: string, min?: number, max?: number, width?: number, height?: (k: number) => number}} o
 */
export function skyline(g, w, h, o) {
  const r = dice(o.seed || 7);
  const lo = o.min ?? 0.3;
  const hi = o.max ?? 0.85;
  const unit = o.width || 58;
  const n = Math.max(3, Math.round(w / unit));
  const tone = safe(o.tone);
  for (let i = 0; i < n; i++) {
    const bw = (w / n) * (0.86 + r() * 0.3);
    const x = (i * w) / n;
    const bh = (o.height ? o.height(i / n) : lo + (hi - lo) * r()) * h;
    const top = h - bh;
    const lit = g.createLinearGradient(x, 0, x + bw, 0);
    lit.addColorStop(0, mix(tone, "#f0b265", 0.16));
    lit.addColorStop(0.24, tone);
    lit.addColorStop(1, mix(tone, "#04141c", 0.22));
    g.fillStyle = lit;
    g.fillRect(x, top, bw + 1, bh);
    const kind = Math.floor(r() * 6);
    g.beginPath();
    if (kind === 0) {
      g.moveTo(x - 3, top + 1);
      g.lineTo(x + bw / 2, top - bw * 0.34);
      g.lineTo(x + bw + 3, top + 1);
    } else if (kind === 1) {
      g.moveTo(x, top + 1);
      g.lineTo(x, top - bw * 0.26);
      g.lineTo(x + bw, top + 1);
    } else if (kind === 2) {
      g.ellipse(x + bw / 2, top + 1, bw * 0.4, bw * 0.34, 0, Math.PI, 0);
    } else if (kind === 3) {
      // Water tower on legs.
      const tx = x + bw * 0.5;
      const s = Math.min(1, bw / 50);
      g.rect(tx - 11 * s, top - 30 * s, 22 * s, 18 * s);
      g.moveTo(tx - 13 * s, top - 30 * s);
      g.lineTo(tx, top - 40 * s);
      g.lineTo(tx + 13 * s, top - 30 * s);
      g.rect(tx - 9 * s, top - 13 * s, 2 * s, 14 * s);
      g.rect(tx + 7 * s, top - 13 * s, 2 * s, 14 * s);
    } else if (kind === 4) {
      g.rect(x + bw * 0.62, top - 17, 9, 18);
      g.rect(x + bw * 0.6, top - 19, 13, 3);
      g.rect(x - 2, top - 3, bw + 4, 4);
    } else {
      g.rect(x + bw * 0.3, top - 26, 1.6, 27);
      g.rect(x + bw * 0.3 - 6, top - 21, 13, 1.4);
      g.rect(x + bw * 0.3 - 4, top - 16, 9, 1.4);
      g.rect(x, top - 6, bw * 0.55, 7);
    }
    g.fill();
    if (o.lights) {
      const cols = Math.max(2, Math.floor(bw / 13));
      const home = r();
      for (let yy = top + 11; yy < h - 6; yy += 15)
        for (let c = 0; c < cols; c++) {
          if (r() > 0.28 + home * 0.34) continue;
          g.globalAlpha = 0.25 + r() * 0.65;
          g.fillStyle = r() < 0.8 ? o.lights : mix(o.lights, "#fff6e0", 0.5);
          g.fillRect(x + ((c + 0.32) * bw) / cols, yy, Math.min(5.5, bw / cols / 2), 7);
        }
      g.globalAlpha = 1;
    }
  }
}

/* ---------- the last pass ---------- */
/** Vignette over the whole frame, in screen space. `o`: a constant { key, edge, lift }. */
export function grade(ctx, w, h, o = GRADE) {
  if (o.w !== w || o.h !== h) {
    o.w = w;
    o.h = h;
    o.id = `${o.key}${Math.round(w)}x${Math.round(h)}`;
  }
  const s = bake.get(o.id, w, h, (g) => {
    g.scale(w / 160, h / 90);
    const v = g.createRadialGradient(80, 42, 34, 80, 45, 104);
    v.addColorStop(0, "rgba(2,13,18,0)");
    v.addColorStop(0.55, "rgba(2,13,18,.05)");
    v.addColorStop(1, `rgba(2,13,18,${o.edge})`);
    g.fillStyle = v;
    g.fillRect(0, 0, 160, 90);
    const t = g.createLinearGradient(0, 0, 0, 90);
    t.addColorStop(0, `rgba(2,13,18,${o.lift})`);
    t.addColorStop(0.24, "rgba(2,13,18,0)");
    g.fillStyle = t;
    g.fillRect(0, 0, 160, 90);
  });
  slab(ctx, s, 0, 0);
}
const GRADE = { key: "grade", edge: 0.5, lift: 0.22, w: 0, h: 0, id: "" };
