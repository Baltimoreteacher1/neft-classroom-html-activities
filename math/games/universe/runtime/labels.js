// World labels that never sit on each other. A game adds what it wants to say;
// the field finds each one a free place (its own spot, then above, below, beside),
// keeps it on screen and out of reserved boxes, and drops the least important one
// when there is truly no room. `place` is pure and unit tested.

import { Baker } from "./materials.js";
import { PAL } from "./palette.js";

const TRY = [0, 0, 0, -1, 0, 1, 1, 0, -1, 0, 0, -2, 0, 2, 1, -1, -1, -1, 1, 1, -1, 1];

/**
 * Find a free spot for box i among boxes 0..i-1 already placed.
 * @param {{x: Float64Array, y: Float64Array, w: Float64Array, h: Float64Array}} b centres and sizes
 * @param {{x0: number, y0: number, x1: number, y1: number}} view
 * @returns {boolean} false when nothing is free
 */
export function place(b, i, view, gap = 4) {
  const cx = b.x[i];
  const cy = b.y[i];
  const w = b.w[i];
  const h = b.h[i];
  for (let t = 0; t < TRY.length; t += 2) {
    const x = Math.max(view.x0 + w / 2 + gap, Math.min(view.x1 - w / 2 - gap, cx + TRY[t] * (w * 0.62 + 14)));
    const y = Math.max(view.y0 + h / 2 + gap, Math.min(view.y1 - h / 2 - gap, cy + TRY[t + 1] * (h + gap)));
    let free = true;
    for (let k = 0; k < i && free; k++)
      if (
        b.w[k] > 0 &&
        Math.abs(x - b.x[k]) < (w + b.w[k]) / 2 + gap &&
        Math.abs(y - b.y[k]) < (h + b.h[k]) / 2 + gap
      )
        free = false;
    if (free) {
      b.x[i] = x;
      b.y[i] = y;
      return true;
    }
  }
  b.w[i] = 0;
  return false;
}

export class LabelField {
  constructor(max = 24) {
    this.x = new Float64Array(max);
    this.y = new Float64Array(max);
    this.w = new Float64Array(max);
    this.h = new Float64Array(max);
    this.text = new Array(max).fill("");
    this.size = new Float64Array(max);
    this.color = new Array(max).fill("");
    this.edge = new Array(max).fill("");
    this.max = max;
    this.n = 0;
    this.view = { x0: 0, y0: 0, x1: 960, y1: 540 };
    this.widths = new Map();
    this.fonts = new Map();
  }
  begin(x0, y0, x1, y1) {
    const v = this.view;
    v.x0 = x0;
    v.y0 = y0;
    v.x1 = x1;
    v.y1 = y1;
    this.n = 0;
  }
  /** Keep labels out of a box (the hero, the HUD). */
  reserve(cx, cy, w, h) {
    const i = this.n;
    if (i >= this.max) return;
    this.text[i] = "";
    this.x[i] = cx;
    this.y[i] = cy;
    this.w[i] = w;
    this.h[i] = h;
    this.n++;
  }
  /** Add in order of importance. Returns false when it could not be placed. */
  add(ctx, text, cx, cy, size = 18, color = PAL.ink, edge = "") {
    const i = this.n;
    if (i >= this.max || !text) return false;
    let w = this.widths.get(text);
    if (w === undefined) {
      ctx.font = this.font(100);
      w = ctx.measureText(text).width / 100;
      if (this.widths.size > 300) this.widths.clear();
      this.widths.set(text, w);
    }
    this.text[i] = text;
    this.size[i] = size;
    this.color[i] = color;
    this.edge[i] = edge;
    this.x[i] = cx;
    this.y[i] = cy;
    this.w[i] = w * size + (edge ? size * 1.1 : 6);
    this.h[i] = size * (edge ? 1.62 : 1.2);
    this.n++;
    return place(this, i, this.view);
  }
  font(size) {
    let f = this.fonts.get(size);
    if (!f) {
      f = `700 ${size}px "Atkinson Hyperlegible", system-ui, sans-serif`;
      this.fonts.set(size, f);
    }
    return f;
  }
  draw(ctx) {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    for (let i = 0; i < this.n; i++) {
      if (!this.text[i] || !(this.w[i] > 0)) continue;
      const x = this.x[i];
      const y = this.y[i];
      if (this.edge[i]) tag(ctx, x, y, this.w[i], this.h[i], this.edge[i]);
      ctx.font = this.font(this.size[i]);
      if (!this.edge[i]) {
        ctx.strokeStyle = "rgba(4,20,28,.82)";
        ctx.lineWidth = this.size[i] * 0.26;
        ctx.strokeText(this.text[i], x, y + 1);
      }
      ctx.fillStyle = this.color[i];
      ctx.fillText(this.text[i], x, y + this.size[i] * 0.05);
    }
  }
}

const bake = new Baker();
/** An enamel tag: nine-patch, baked once per edge colour, stretched to any width. */
export function tag(ctx, cx, cy, w, h, edge = PAL.gold) {
  const s = bake.get(edge, 60, 40, (g) => {
    g.fillStyle = "rgba(2,13,18,.45)";
    g.beginPath();
    g.roundRect(2, 4, 56, 36, 11);
    g.fill();
    const c = g.createLinearGradient(0, 0, 0, 38);
    c.addColorStop(0, "#1c4459");
    c.addColorStop(0.5, "#102f41");
    c.addColorStop(1, "#0a2230");
    g.fillStyle = c;
    g.beginPath();
    g.roundRect(2, 1, 56, 36, 11);
    g.fill();
    g.strokeStyle = edge;
    g.lineWidth = 2.4;
    g.stroke();
    g.strokeStyle = "rgba(255,248,224,.28)";
    g.lineWidth = 1;
    g.beginPath();
    g.roundRect(5, 4, 50, 30, 8);
    g.stroke();
  });
  const k = s.img.width / 60;
  const e = 16;
  const y = cy - h / 2;
  const x = cx - w / 2;
  ctx.drawImage(s.img, 0, 0, e * k, 40 * k, x, y, e, h);
  ctx.drawImage(s.img, e * k, 0, 28 * k, 40 * k, x + e, y, Math.max(0, w - e * 2), h);
  ctx.drawImage(s.img, 44 * k, 0, e * k, 40 * k, x + w - e, y, e, h);
}
