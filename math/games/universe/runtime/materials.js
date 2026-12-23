// Baked materials. Everything rich is painted ONCE, at the screen's own scale,
// into a cached canvas; a frame only copies it. A material is not a colour: it is
// a lit top edge, a shaded side, a surface (brush marks, grain, weave, chips) and
// a contact shadow, all from the same key light (upper left).
//
//   const bake = new Baker();
//   const shelf = bake.get("shelf", 200, 40, (g) => {
//     paint(g, "wood", (g) => rr(g, 4, 4, 192, 24, 5), 4, 4, 192, 24, { tone: "#8a5a34" });
//   });
//   put(ctx, shelf, x, y);

import { relieve } from "./relief.js";
import { sheet } from "./surface.js";
import { alpha, darken, lighten, mix } from "./palette.js";

let K = 1.5;
let epoch = 0;
let bytes = 0;

/**
 * Device pixels per world unit, exactly: a sprite baked at the screen's own scale is
 * copied to it pixel for pixel, which is several times cheaper than resampling and sharper.
 */
export function setBakeScale(k) {
  const next = Math.max(1, Math.min(2, k));
  if (next !== K) {
    K = next;
    epoch++;
  }
}
export const bakeScale = () => K;
/** Bytes of baked canvas alive now (the budget is 60 MB for one game). */
export const bakedBytes = () => bytes;

/** One owner's cache of baked sprites: { img, w, h } in world units. */
export class Baker {
  constructor() {
    this.map = new Map();
    this.epoch = epoch;
    this.k = 0;
  }

  /** @param {string} key @param {number} w @param {number} h @param {(g: CanvasRenderingContext2D, w: number, h: number) => void} draw @param {number} [q] extra sharpness for a sprite drawn enlarged */
  get(key, w, h, draw, q = 1) {
    if (this.epoch !== epoch) this.clear();
    let s = this.map.get(key);
    if (!s) {
      const k = K * q;
      const img = sheet(1, 1);
      img.width = Math.max(1, Math.ceil(w * k));
      img.height = Math.max(1, Math.ceil(h * k));
      const g = img.getContext("2d");
      g.scale(k, k);
      draw(g, w, h);
      s = { img, w: q === 1 ? img.width / k : w, h: q === 1 ? img.height / k : h };
      bytes += img.width * img.height * 4;
      this.map.set(key, s);
    }
    return s;
  }

  clear() {
    for (const s of this.map.values()) bytes -= s.img.width * s.img.height * 4;
    this.map.clear();
    this.epoch = epoch;
  }
}

export function put(ctx, s, x, y) {
  ctx.drawImage(s.img, Math.round(x * K) / K, Math.round(y * K) / K, s.w, s.h);
}
let level = true;
/** The camera says each frame whether the world is drawn at exactly one unit to one unit. */
export function setLevelView(on) {
  level = on;
}
export const levelView = () => level;
/**
 * A big still layer (a wall, a floor, a sky) straight onto the view, never inside a
 * scaled or turned context: copied pixel for pixel, without resampling.
 */
export function slab(ctx, s, x, y) {
  if (!level) return put(ctx, s, x, y);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(s.img, Math.round(x * K) / K, Math.round(y * K) / K, s.w, s.h);
  ctx.imageSmoothingEnabled = true;
}
/** Draw a sprite around its own centre, scaled and turned. */
export function putAt(ctx, s, cx, cy, sx = 1, sy = 1, rot = 0) {
  if (!rot) {
    ctx.drawImage(s.img, cx - (s.w * sx) / 2, cy - (s.h * sy) / 2, s.w * sx, s.h * sy);
    return;
  }
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.drawImage(s.img, (-s.w * sx) / 2, (-s.h * sy) / 2, s.w * sx, s.h * sy);
  ctx.restore();
}

/** Seeded noise for bakes: the same wear on the same plank every time. */
export function dice(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

export function rr(g, x, y, w, h, r) {
  const q = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + q, y);
  g.arcTo(x + w, y, x + w, y + h, q);
  g.arcTo(x + w, y + h, x, y + h, q);
  g.arcTo(x, y + h, x, y, q);
  g.arcTo(x, y, x + w, y, q);
  g.closePath();
}

const TONE = {
  metal: "#8fa6ad",
  brass: "#c9932f",
  copper: "#b9683f",
  wood: "#8b5b36",
  enamel: "#1f8f8c",
  cloth: "#c7643f",
  glass: "#a7dcd8",
  stone: "#6d8078",
  plaster: "#d9c9a4",
};

function surface(g, kind, x, y, w, h, tone, r, o) {
  const n = (k) => Math.min(900, Math.round(((w * h) / 1000) * k));
  if (kind === "metal" || kind === "brass" || kind === "copper") {
    // Brush marks along the length, then a cylinder's highlight if it is round.
    g.lineWidth = 0.6;
    for (let i = 0; i < n(28); i++) {
      g.strokeStyle = r() < 0.5 ? `rgba(255,250,235,${r() * 0.13})` : `rgba(4,20,28,${r() * 0.13})`;
      const yy = y + r() * h;
      const xx = x + r() * w;
      const len = 8 + r() * 46;
      g.beginPath();
      if (o.round === "x") {
        g.moveTo(xx, yy);
        g.lineTo(xx, yy + len);
      } else {
        g.moveTo(xx, yy);
        g.lineTo(xx + len, yy);
      }
      g.stroke();
    }
    if (o.round) {
      const c = o.round === "x" ? g.createLinearGradient(x, 0, x + w, 0) : g.createLinearGradient(0, y, 0, y + h);
      c.addColorStop(0, "rgba(4,20,28,.5)");
      c.addColorStop(0.16, "rgba(4,20,28,.08)");
      c.addColorStop(0.3, "rgba(255,248,224,.62)");
      c.addColorStop(0.42, "rgba(255,248,224,.08)");
      c.addColorStop(0.78, "rgba(4,20,28,.36)");
      c.addColorStop(0.95, "rgba(4,20,28,.6)");
      c.addColorStop(1, "rgba(242,184,75,.35)");
      g.fillStyle = c;
      g.fillRect(x, y, w, h);
    }
  } else if (kind === "wood") {
    const plank = o.plank || h;
    for (let py = y, i = 0; py < y + h; py += plank, i++) {
      g.fillStyle = i % 2 ? "rgba(255,220,160,.06)" : "rgba(4,20,28,.08)";
      g.fillRect(x, py, w, plank);
      g.lineWidth = 0.8;
      for (let k = 0; k < Math.max(3, plank / 3.2); k++) {
        const gy = py + r() * plank;
        const amp = 0.6 + r() * 1.8;
        const ph = r() * 9;
        g.strokeStyle = r() < 0.62 ? `rgba(48,22,8,${0.1 + r() * 0.22})` : `rgba(255,214,150,${r() * 0.18})`;
        g.beginPath();
        for (let xx = x - 4; xx <= x + w + 8; xx += 14)
          g.lineTo(xx, gy + Math.sin(xx * 0.021 + ph) * amp + Math.sin(xx * 0.06 + ph * 2) * amp * 0.4);
        g.stroke();
      }
      if (w > 90 && r() < 0.75) {
        const kx = x + (0.12 + r() * 0.76) * w;
        const ky = py + plank * (0.35 + r() * 0.3);
        for (let q = 3; q > 0; q--) {
          g.strokeStyle = `rgba(48,22,8,${0.42 - q * 0.08})`;
          g.beginPath();
          g.ellipse(kx, ky, q * 2.6, q * 1.3, 0.1, 0, 7);
          g.stroke();
        }
      }
      if (plank < h) {
        g.fillStyle = "rgba(20,8,2,.55)";
        g.fillRect(x, py + plank - 1.4, w, 1.4);
        g.fillStyle = "rgba(255,225,170,.2)";
        g.fillRect(x, py, w, 1);
      }
    }
  } else if (kind === "enamel") {
    const c = g.createLinearGradient(x, y, x, y + h);
    c.addColorStop(0, "rgba(255,252,240,.34)");
    c.addColorStop(0.18, "rgba(255,252,240,.1)");
    c.addColorStop(0.22, "rgba(255,252,240,0)");
    c.addColorStop(1, "rgba(4,20,28,.12)");
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
    if (o.wear !== 0)
      for (let i = 0; i < Math.max(2, n(0.5)); i++) {
        // Chips show the iron underneath, on the edges where things knock.
        const side = r();
        const cx = side < 0.4 ? x + r() * w : side < 0.7 ? x + 1 : x + w - 1;
        const cy = side < 0.4 ? y + h - 1 : y + r() * h;
        g.fillStyle = "rgba(38,26,18,.75)";
        g.beginPath();
        g.ellipse(cx, cy, 1 + r() * 3.4, 0.8 + r() * 1.8, r() * 3, 0, 7);
        g.fill();
      }
  } else if (kind === "cloth") {
    g.lineWidth = 0.5;
    g.strokeStyle = "rgba(4,20,28,.12)";
    g.beginPath();
    for (let xx = x; xx < x + w; xx += 2.4) {
      g.moveTo(xx, y);
      g.lineTo(xx, y + h);
    }
    g.stroke();
    g.strokeStyle = "rgba(255,246,224,.1)";
    g.beginPath();
    for (let yy = y; yy < y + h; yy += 2.4) {
      g.moveTo(x, yy);
      g.lineTo(x + w, yy);
    }
    g.stroke();
    for (let xx = x; xx < x + w; xx += o.fold || 34) {
      const c = g.createLinearGradient(xx, 0, xx + (o.fold || 34), 0);
      c.addColorStop(0, "rgba(4,20,28,.2)");
      c.addColorStop(0.45, "rgba(255,246,224,.13)");
      c.addColorStop(1, "rgba(4,20,28,.2)");
      g.fillStyle = c;
      g.fillRect(xx, y, o.fold || 34, h);
    }
  } else if (kind === "stone" || kind === "plaster") {
    for (let i = 0; i < n(26); i++) {
      g.fillStyle = r() < 0.5 ? `rgba(255,248,226,${r() * 0.12})` : `rgba(4,20,28,${r() * 0.12})`;
      g.beginPath();
      g.ellipse(x + r() * w, y + r() * h, 0.5 + r() * 2.4, 0.4 + r() * 1.5, r() * 3, 0, 7);
      g.fill();
    }
    g.strokeStyle = "rgba(4,20,28,.2)";
    g.lineWidth = 0.7;
    for (let i = 0; i < n(0.12); i++) {
      let cx = x + r() * w;
      let cy = y + r() * h;
      g.beginPath();
      g.moveTo(cx, cy);
      for (let k = 0; k < 5; k++) g.lineTo((cx += r() * 12 - 4), (cy += r() * 9));
      g.stroke();
    }
  }
}

/**
 * Paint one object in a material.
 * @param {CanvasRenderingContext2D} g
 * @param {"metal"|"brass"|"copper"|"wood"|"enamel"|"cloth"|"glass"|"stone"|"plaster"} kind
 * @param {(g: CanvasRenderingContext2D) => void} trace builds the outline (beginPath included)
 * @param {{tone?: string, seed?: number, round?: "x"|"y", plank?: number, wear?: number, rim?: number, fold?: number, drop?: number}} [o]
 */
export function paint(g, kind, trace, x, y, w, h, o = {}) {
  const tone = o.tone || TONE[kind];
  const r = dice(o.seed || Math.round(x * 7 + y * 13 + w * 31 + h * 17 + 5));
  if (o.drop) {
    g.save();
    g.shadowColor = "rgba(2,13,18,.5)";
    g.shadowBlur = o.drop * K * 2;
    g.shadowOffsetX = o.drop * 0.5 * K;
    g.shadowOffsetY = o.drop * K;
    trace(g);
    g.fillStyle = darken(tone, 0.4);
    g.fill();
    g.restore();
  }
  g.save();
  trace(g);
  g.clip();
  if (kind === "glass") {
    const c = g.createLinearGradient(x, 0, x + w, 0);
    c.addColorStop(0, alpha(lighten(tone, 0.5), 0.5));
    c.addColorStop(0.07, alpha(tone, 0.16));
    c.addColorStop(0.5, alpha(tone, 0.05));
    c.addColorStop(0.93, alpha(tone, 0.2));
    c.addColorStop(1, alpha(lighten(tone, 0.6), 0.6));
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
    g.fillStyle = "rgba(255,253,244,.4)";
    rr(g, x + w * 0.1, y + h * 0.07, Math.max(2, w * 0.05), h * 0.72, w * 0.03);
    g.fill();
    g.fillStyle = "rgba(255,253,244,.16)";
    rr(g, x + w * 0.18, y + h * 0.05, Math.max(1.5, w * 0.1), h * 0.55, w * 0.05);
    g.fill();
  } else {
    const c = g.createLinearGradient(x + w * 0.2, y, x + w * 0.45, y + h);
    c.addColorStop(0, lighten(tone, 0.2));
    c.addColorStop(0.35, tone);
    c.addColorStop(1, darken(tone, 0.42));
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
    surface(g, kind, x, y, w, h, tone, r, o);
    relieve(g, kind, x, y, w, h);
  }
  // Edge light: bright where the key light catches, dark where it cannot reach.
  const e = g.createLinearGradient(x, y, x + Math.min(w, h * 2), y + h);
  const rim = o.rim ?? 1;
  e.addColorStop(0, `rgba(255,248,224,${0.75 * rim})`);
  e.addColorStop(0.4, `rgba(255,248,224,${0.16 * rim})`);
  e.addColorStop(0.62, "rgba(4,20,28,.12)");
  e.addColorStop(1, "rgba(4,20,28,.55)");
  g.strokeStyle = e;
  g.lineWidth = o.edge || 3;
  trace(g);
  g.stroke();
  g.restore();
}

/** Soft contact shadow, baked once and stretched to fit. */
const shared = new Baker();
export function contact(ctx, x, y, halfW, a = 0.4) {
  const s = shared.get("contact", 64, 64, (g) => {
    const c = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    c.addColorStop(0, "rgba(2,13,18,1)");
    c.addColorStop(0.45, "rgba(2,13,18,.62)");
    c.addColorStop(1, "rgba(2,13,18,0)");
    g.fillStyle = c;
    g.fillRect(0, 0, 64, 64);
  });
  const was = ctx.globalAlpha;
  ctx.globalAlpha = was * a;
  ctx.drawImage(s.img, x - halfW * 1.25, y - halfW * 0.3, halfW * 2.5, halfW * 0.6);
  ctx.globalAlpha = was;
}

/** A rivet or screw head; bake-time. */
export function rivet(g, x, y, r = 2.2, tone = "#c9d3cf") {
  const c = g.createRadialGradient(x - r * 0.4, y - r * 0.5, r * 0.1, x, y, r);
  c.addColorStop(0, lighten(tone, 0.6));
  c.addColorStop(0.6, tone);
  c.addColorStop(1, darken(tone, 0.6));
  g.fillStyle = "rgba(2,13,18,.4)";
  g.beginPath();
  g.arc(x + r * 0.3, y + r * 0.5, r * 1.05, 0, 7);
  g.fill();
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fill();
}

export { alpha, darken, lighten, mix };
