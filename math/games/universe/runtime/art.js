// Original procedural art for the Math Gaming Runtime. This is the front door the
// games import from; the work is done in palette, materials, light and cast.
// Everything is drawn with canvas paths at run time (no image files, nothing
// borrowed), so it is sharp at any size and weighs nothing on the network.
//
// Characters:
//   Wren — the player. A field engineer in a deep-teal hooded jacket with a
//          warm-gold scarf; the scarf is the silhouette cue and the motion trail.
//   Ori  — the Mathematical Apprentice. A hovering sage-and-cream unit whose
//          face is a small screen; its eyes carry every mood.

import { sheet } from "./surface.js";
import { glow, skyline } from "./light.js";
import { bakeScale, contact, levelView, rr } from "./materials.js";
import { alpha, darken, lighten, mix, PAL, safe } from "./palette.js";

export { drawOri, drawWren } from "./cast.js";
export { glow, PAL, rr };

/** Pre-render something static to its own canvas once. */
export function layer(w, h, paint) {
  const c = sheet(1, 1);
  c.width = w;
  c.height = h;
  paint(/** @type {CanvasRenderingContext2D} */ (c.getContext("2d")), w, h);
  return c;
}

const skies = [];
/** Vertical gradient sky with an optional horizon glow. Baked: the last few are kept. */
export function sky(ctx, w, h, top, bottom, glowColor) {
  const k = bakeScale();
  let s = null;
  for (let i = 0; i < skies.length; i++)
    if (skies[i].w === w && skies[i].h === h && skies[i].k === k && skies[i].top === top && skies[i].bottom === bottom && skies[i].glow === glowColor) s = skies[i];
  if (!s) {
    const a = safe(top);
    const b = safe(bottom);
    const img = layer(Math.ceil(w * k), Math.ceil(h * k), (g, pw, ph) => {
      g.scale(pw / 120, ph / 135);
      const v = g.createLinearGradient(0, 0, 0, 135);
      v.addColorStop(0, a);
      // A cool sky meets a warm horizon through teal and sand, never through mauve.
      const mid = warm(b) ? mix(mix(a, "#2f7a78", 0.5), "#c9a878", 0.42) : mix(a, b, 0.55);
      v.addColorStop(0.55, warm(b) ? mix(a, "#2a6a6e", 0.55) : mid);
      if (warm(b)) v.addColorStop(0.78, mid);
      v.addColorStop(1, b);
      g.fillStyle = v;
      g.fillRect(0, 0, 120, 135);
      if (glowColor) {
        const r = g.createRadialGradient(60, 124, 2, 60, 124, 84);
        r.addColorStop(0, glowColor);
        r.addColorStop(0.4, alpha(glowColor, 0.35 * Number(glowColor.match(/[\d.]+(?=\)$)/)?.[0] ?? 1)));
        r.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = r;
        g.fillRect(0, 0, 120, 135);
      }
    });
    s = { top, bottom, glow: glowColor, img, w, h, k };
    if (skies.length > 2) skies.shift();
    skies.push(s);
  }
  ctx.imageSmoothingEnabled = !levelView();
  ctx.drawImage(s.img, 0, 0, s.img.width / k, s.img.height / k);
  ctx.imageSmoothingEnabled = true;
}
const warm = (hex) => Number.parseInt(hex.slice(1, 3), 16) > Number.parseInt(hex.slice(5, 7), 16);

/**
 * A tiling silhouette strip for parallax. `profile(i)` is the height of column i
 * (0..1); the strip tiles at `w`. With `lights` it is a town (roofs, towers,
 * windows); without, a ridge of hills with a lit crest. Haze thickens at its foot.
 */
export function silhouette(w, h, color, columns, profile, lights) {
  const k = bakeScale();
  const tone = safe(color);
  const c = layer(Math.round(w * k), Math.round(h * k), (g) => {
    g.scale(k, k);
    if (lights) {
      skyline(g, w, h, {
        tone,
        lights,
        seed: Math.round(w * 3 + h * 7 + columns),
        width: Math.max(46, w / columns),
        height: (u) => Math.min(0.86, profile(Math.floor(u * columns) % columns)),
      });
    } else {
      const top = (i) => h - Math.min(0.97, profile(((i % columns) + columns) % columns)) * h;
      const cw = w / columns;
      g.beginPath();
      g.moveTo(-2, h + 2);
      g.lineTo(-2, (top(-1) + top(0)) / 2);
      for (let i = 0; i <= columns; i++)
        g.quadraticCurveTo((i + 0.5) * cw, top(i), (i + 1) * cw, (top(i) + top(i + 1)) / 2);
      g.lineTo(w + 2, h + 2);
      g.closePath();
      const v = g.createLinearGradient(0, h * 0.2, 0, h);
      v.addColorStop(0, lighten(tone, 0.08));
      v.addColorStop(1, darken(tone, 0.2));
      g.fillStyle = v;
      g.fill();
      g.strokeStyle = alpha(lighten(tone, 0.6), 0.35);
      g.lineWidth = 2;
      g.stroke();
    }
    g.globalCompositeOperation = "source-atop";
    const f = g.createLinearGradient(0, h * 0.3, 0, h);
    f.addColorStop(0, alpha(tone, 0));
    f.addColorStop(1, alpha(mix(tone, "#7fb3ad", 0.3), 0.55));
    g.fillStyle = f;
    g.fillRect(0, 0, w, h);
  });
  c.k = k;
  c.worldW = w;
  c.worldH = h;
  return c;
}

/** Draw a tiling strip across the view with a parallax offset. */
export function tile(ctx, img, offsetX, y, viewW) {
  const w = img.worldW || img.width;
  const h = img.worldH || img.height;
  let x = offsetX % w;
  if (x > 0) x -= w;
  if (!img.worldW) {
    for (; x < viewW; x += w) ctx.drawImage(img, Math.round(x), y, w + 0.5, h);
    return;
  }
  // On whole device pixels, so the strip is copied, not resampled.
  const k = img.k;
  const y0 = Math.round(y * k) / k;
  ctx.imageSmoothingEnabled = !levelView();
  for (; x < viewW; x += img.width / k) ctx.drawImage(img, Math.round(x * k) / k, y0, img.width / k, img.height / k);
  ctx.imageSmoothingEnabled = true;
}

/** Soft contact shadow under anything that stands or hovers. */
export function shadow(ctx, x, y, w, a = 0.35) {
  contact(ctx, x, y, w * 1.25, Math.min(1, a * 1.5));
}

/** A machine nameplate / in-world readout: dark glass with a lit edge. */
export function plate(ctx, x, y, w, h, edge = PAL.teal) {
  ctx.fillStyle = "rgba(7,27,38,0.93)";
  rr(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = edge;
  ctx.lineWidth = 2;
  ctx.stroke();
}

/** Centered text with the runtime's display face. */
export function label(ctx, text, x, y, size = 16, color = PAL.ink, weight = 700) {
  ctx.font = fontOf(weight, size);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

const fonts = new Map();
function fontOf(weight, size) {
  const k = weight * 1000 + size;
  let f = fonts.get(k);
  if (!f) {
    f = `${weight} ${size}px "Atkinson Hyperlegible", system-ui, sans-serif`;
    if (fonts.size < 200) fonts.set(k, f);
  }
  return f;
}
