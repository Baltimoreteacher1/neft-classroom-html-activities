// The last passes over the world, before any caption or panel: a filmic curve
// with environment light (warm key, cool sky, warm ground) and a small bloom off
// only the brightest things. Both are a few image copies, and both are dropped
// with the other effects on slow computers, in calm mode and in high contrast.
import { Baker, slab } from "./materials.js";
import { sheet } from "./surface.js";

const bake = new Baker();
const key = { w: 0, h: 0, id: "" };

/** Environment light over the frame. */
export function light(ctx, w, h) {
  if (key.w !== w || key.h !== h) {
    key.w = w;
    key.h = h;
    key.id = `env${Math.round(w)}x${Math.round(h)}`;
  }
  const s = bake.get(key.id, w, h, (g) => {
    const sun = g.createRadialGradient(w * 0.16, 0, 0, w * 0.16, 0, Math.hypot(w, h));
    sun.addColorStop(0, "rgba(255,232,190,1)");
    sun.addColorStop(0.5, "rgba(128,128,128,1)");
    sun.addColorStop(1, "rgba(92,112,128,1)");
    g.fillStyle = sun;
    g.fillRect(0, 0, w, h);
    const ground = g.createLinearGradient(0, h * 0.7, 0, h);
    ground.addColorStop(0, "rgba(255,190,120,0)");
    ground.addColorStop(1, "rgba(255,190,120,.35)");
    g.fillStyle = ground;
    g.fillRect(0, h * 0.7, w, h * 0.3);
  });
  ctx.save();
  // Soft light bends the tones along an S curve without crushing black or clipping white.
  ctx.globalCompositeOperation = "soft-light";
  ctx.globalAlpha = 0.55;
  slab(ctx, s, 0, 0);
  ctx.restore();
}

let small;
let tiny;
/** A soft halo around the brightest pixels only. `ctx.canvas` holds the finished world. */
export function bloom(ctx, strength = 0.2) {
  const from = ctx.canvas;
  if (!from?.width || !from.height) return;
  const w = Math.max(1, from.width >> 2);
  const h = Math.max(1, from.height >> 2);
  small ||= sheet(w, h);
  tiny ||= sheet(w >> 1, h >> 1);
  if (small.width !== w || small.height !== h) {
    small.width = w;
    small.height = h;
    tiny.width = Math.max(1, w >> 1);
    tiny.height = Math.max(1, h >> 1);
  }
  const a = small.getContext("2d");
  const b = tiny.getContext("2d");
  a.globalCompositeOperation = "copy";
  a.drawImage(from, 0, 0, w, h);
  // Multiplying the copy by itself twice (to the fourth power) leaves only the highlights.
  a.globalCompositeOperation = "multiply";
  a.drawImage(small, 0, 0);
  a.drawImage(small, 0, 0);
  b.globalCompositeOperation = "copy";
  b.drawImage(small, 0, 0, tiny.width, tiny.height);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = "screen";
  ctx.globalAlpha = strength;
  ctx.drawImage(tiny, 0, 0, from.width, from.height);
  ctx.restore();
}
