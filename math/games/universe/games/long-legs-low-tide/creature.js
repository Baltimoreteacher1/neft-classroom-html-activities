// Long Legs, Low Tide — the cane creatures. A woven hull with ribs, two buoy-glass eyes
// that look and blink, a cloth crest that shows the mood, plain two-bone cane legs, and a
// paddle drum in a sling. Lengths come in as true metres; this file only draws them.

import { motion } from "../../runtime/cast.js";
import { Spring } from "../../runtime/feel.js";
import { dice } from "../../runtime/materials.js";
import { alpha, darken, lighten, mix } from "../../runtime/palette.js";
import { ik2 } from "../../runtime/rig.js";
import { bake } from "./scenery.js";

const TAU = Math.PI * 2;
export const CANE = { lit: "#ffe3a0", tone: "#d9a548", dark: "#8a5a22", ink: "#4a2f14" };
const FAR = { lit: "#c7a05a", tone: "#9d763a", dark: "#5f4322", ink: "#33230f" };
export const DYES = ["#c9603c", "#2b8a86", "#e0a53a", "#a8492e"];

/** Many canes at once: each stroke style is set once. `segs` is a flat list x1,y1,x2,y2. */
export function canes(ctx, segs, w, far = false) {
  const p = far ? FAR : CANE;
  const draw = (tone, width, dx, dy) => {
    ctx.strokeStyle = tone;
    ctx.lineWidth = width;
    ctx.beginPath();
    for (let i = 0; i < segs.length; i += 4) {
      ctx.moveTo(segs[i] + dx, segs[i + 1] + dy);
      ctx.lineTo(segs[i + 2] + dx, segs[i + 3] + dy);
    }
    ctx.stroke();
  };
  ctx.lineCap = "round";
  draw(p.ink, w + 1.8, 0, 0);
  draw(p.tone, w, 0, 0);
  if (w > 2.4) draw(p.lit, Math.max(0.8, w * 0.3), -w * 0.22, -w * 0.1);
}
/** Dark nodes and cord lashings across a cane at a point. */
function ties(ctx, pts, w, tone) {
  ctx.strokeStyle = tone;
  ctx.lineWidth = Math.max(1.4, w * 0.42);
  ctx.beginPath();
  for (let i = 0; i < pts.length; i += 4) {
    const [x, y, dx, dy] = [pts[i], pts[i + 1], pts[i + 2], pts[i + 3]];
    ctx.moveTo(x - dy * w * 0.62, y + dx * w * 0.62);
    ctx.lineTo(x + dy * w * 0.62, y - dx * w * 0.62);
  }
  ctx.stroke();
}

/** The hull: a boat-shaped basket, w x h in pixels, its keel on the bottom edge. */
function hull(w, h, dye) {
  const W = Math.round(w);
  const Hh = Math.round(h);
  return bake.get(`hull${W}x${Hh}x${dye}`, W + 12, Hh + 12, (g) => {
    g.translate(6, 6);
    const shape = () => {
      g.beginPath();
      g.moveTo(0, h * 0.1);
      g.quadraticCurveTo(w * 0.5, h * 0.24, w, 0);
      g.quadraticCurveTo(w * 0.99, h * 0.74, w * 0.78, h * 0.94);
      g.quadraticCurveTo(w * 0.5, h * 1.06, w * 0.2, h * 0.92);
      g.quadraticCurveTo(w * 0.02, h * 0.7, 0, h * 0.1);
      g.closePath();
    };
    shape();
    const v = g.createLinearGradient(0, 0, w * 0.2, h);
    v.addColorStop(0, "#f1cd85");
    v.addColorStop(0.4, "#c99548");
    v.addColorStop(1, "#6f4a26");
    g.fillStyle = v;
    g.fill();
    g.save();
    shape();
    g.clip();
    // Weave: over and under, two directions.
    const s = Math.max(4, h / 11);
    for (let y = 0, r = 0; y < h + s; y += s, r++)
      for (let x = -s, k = 0; x < w + s; x += s * 2, k++) {
        const o = r % 2 ? s : 0;
        g.fillStyle = "rgba(74,44,16,.26)";
        g.fillRect(x + o, y + s * 0.72, s * 1.9, s * 0.28);
        g.fillStyle = "rgba(255,238,190,.2)";
        g.fillRect(x + o, y, s * 1.7, s * 0.24);
      }
    // Patches of dyed cloth sewn over the weave.
    const n = Math.max(2, Math.round(w / (h * 1.5)));
    const r = dice(40 + dye);
    for (let i = 0; i < n; i++) {
      const pw = (w / n) * 0.56;
      const x = (i + 0.22) * (w / n);
      const y = h * (0.3 + 0.1 * r());
      const ph = h * 0.46;
      const tone = DYES[(dye + i) % DYES.length];
      const cc = g.createLinearGradient(x, y, x + pw * 0.4, y + ph);
      cc.addColorStop(0, lighten(tone, 0.28));
      cc.addColorStop(0.5, tone);
      cc.addColorStop(1, darken(tone, 0.32));
      g.fillStyle = cc;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + pw, y - h * 0.03);
      g.lineTo(x + pw * 0.95, y + ph);
      g.lineTo(x + pw * 0.05, y + ph * 0.96);
      g.closePath();
      g.fill();
      g.setLineDash([3, 3]);
      g.strokeStyle = alpha("#fff0cc", 0.7);
      g.lineWidth = 1.1;
      g.stroke();
      g.setLineDash([]);
    }
    const sh = g.createLinearGradient(0, 0, 0, h);
    sh.addColorStop(0, "rgba(255,246,216,.28)");
    sh.addColorStop(0.35, "rgba(255,246,216,0)");
    sh.addColorStop(1, "rgba(9,32,40,.5)");
    g.fillStyle = sh;
    g.fillRect(-4, -4, w + 8, h + 12);
    g.restore();
    // Ribs, keel and rail in cane.
    const ribs = [];
    const m = Math.max(3, Math.round(w / (h * 0.85)));
    for (let i = 1; i < m; i++) {
      const x = (i / m) * w;
      const top = h * (0.1 + 0.2 * (i / m) * (1 - i / m) * 2 - 0.1 * (i / m) ** 2);
      ribs.push(x, top, x + (x < w / 2 ? 1 : -1) * w * 0.018, h * 0.96);
    }
    canes(g, ribs, Math.max(2, h * 0.055));
    g.lineCap = "round";
    for (const [tone, lw, dy] of [[CANE.ink, h * 0.12 + 1.6, 0], [CANE.tone, h * 0.12, 0], [CANE.lit, h * 0.04, -h * 0.03]]) {
      g.strokeStyle = tone;
      g.lineWidth = lw;
      g.beginPath();
      g.moveTo(-1, h * 0.1 + dy);
      g.quadraticCurveTo(w * 0.5, h * 0.24 + dy, w + 1, dy);
      g.stroke();
    }
    g.strokeStyle = CANE.ink;
    g.lineWidth = Math.max(1.6, h * 0.05);
    g.beginPath();
    g.moveTo(0, h * 0.12);
    g.quadraticCurveTo(w * 0.02, h * 0.7, w * 0.2, h * 0.93);
    g.quadraticCurveTo(w * 0.5, h * 1.06, w * 0.78, h * 0.95);
    g.quadraticCurveTo(w * 0.99, h * 0.74, w, 2);
    g.stroke();
  });
}

/** One glass buoy in its net. */
function buoy(r) {
  const R = Math.max(3, Math.round(r * 2) / 2);
  return bake.get(`buoy${R}`, R * 2 + 6, R * 2 + 6, (g) => {
    const c = R + 3;
    g.fillStyle = CANE.ink;
    g.beginPath();
    g.arc(c, c, R + 1.4, 0, TAU);
    g.fill();
    const v = g.createRadialGradient(c - R * 0.35, c - R * 0.4, R * 0.1, c, c, R);
    v.addColorStop(0, "#fbfff2");
    v.addColorStop(0.4, "#c9efe2");
    v.addColorStop(0.8, "#6dbdb0");
    v.addColorStop(1, "#2f7f7a");
    g.fillStyle = v;
    g.beginPath();
    g.arc(c, c, R, 0, TAU);
    g.fill();
  });
}

const POSE = { calm: [0, 1, 0.1], glad: [0.35, 1.12, 0.55], worry: [-0.35, 0.92, -0.3], shock: [0.1, 1.3, -0.55], sleepy: [-0.2, 0.45, 0] };

/** Head on its neck. (x, y): where the neck leaves the hull; k: size, 1 = 100 px of creature. */
export class Head {
  constructor() {
    this.up = new Spring(70, 10);
    this.nod = new Spring(60, 7);
    this.crest = new Spring(90, 7);
    this.lid = new Spring(140, 15, 1);
    this.t = -1;
    this.x = 0;
    this.y = 0;
  }
  draw(ctx, x, y, k, o) {
    const [tilt, lid, crest] = POSE[o.mood] || POSE.calm;
    const dt = this.t < 0 || o.t < this.t || o.t - this.t > 0.5 ? 0 : o.t - this.t;
    this.t = o.t;
    const want = o.reach || 0;
    if (!dt || motion.calm) {
      this.up.set(want);
      this.nod.set(tilt);
      this.crest.set(crest);
      this.lid.set(lid);
    } else {
      this.up.step(want, dt);
      this.nod.step(tilt + (o.sway || 0), dt);
      this.crest.step(crest, dt);
      this.lid.step(lid, dt);
    }
    const breathe = motion.calm ? 0 : Math.sin(o.t * 1.7 + (o.seed || 0)) * 1.6 * k;
    const far = o.far;
    const cane = far ? FAR : CANE;
    const hx = x + (40 - this.nod.x * 6 + this.up.x * 8) * k;
    const hy = y - (46 + this.up.x * 52 + this.nod.x * 8) * k + breathe;
    this.x = hx;
    this.y = hy;
    // Neck: two canes that bow, lashed together three times.
    ctx.lineCap = "round";
    for (const [tone, w, dx] of [[cane.ink, 9.4, 0], [cane.tone, 7, 0], [cane.lit, 2, -1.8]]) {
      ctx.strokeStyle = tone;
      ctx.lineWidth = w * k;
      ctx.beginPath();
      ctx.moveTo(x + dx * k, y);
      ctx.quadraticCurveTo(x + (6 + dx) * k, hy + 20 * k, hx + (dx - 8) * k, hy + 6 * k);
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(-this.nod.x * 0.32);
    ctx.scale(k, k);
    // Crest: cloth streamers behind the eyes.
    const n = 5;
    for (let i = 0; i < n; i++) {
      const a = -2.5 + (i / (n - 1)) * 1.15 - this.crest.x * 0.32;
      const sway = motion.calm ? 0 : Math.sin(o.t * 2.4 + i * 0.8 + (o.seed || 0)) * 0.09;
      const len = 33 - Math.abs(i - 1.6) * 5;
      const ex = Math.cos(a + sway) * len;
      const ey = Math.sin(a + sway) * len;
      ctx.fillStyle = DYES[((o.dye || 0) + (i % 2)) % DYES.length];
      ctx.beginPath();
      ctx.moveTo(-9 + i * 1.6, -9);
      ctx.quadraticCurveTo(ex * 0.5 - 8, ey * 0.7 - 5, ex - 5, ey - 5);
      ctx.quadraticCurveTo(ex * 0.6 + 6, ey * 0.6 + 2, -2 + i * 1.6, -7);
      ctx.fill();
      ctx.strokeStyle = "rgba(40,20,8,.45)";
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }
    // Muzzle: a small woven basket with a cane jaw.
    const b = bake.get(far ? "snoutF" : "snout", 64, 46, (g) => {
      g.translate(18, 8);
      const v = g.createLinearGradient(0, 0, 8, 28);
      v.addColorStop(0, far ? "#c9a566" : "#f4d38e");
      v.addColorStop(0.5, far ? "#a07b42" : "#cf9a4c");
      v.addColorStop(1, "#7a5227");
      g.fillStyle = v;
      g.beginPath();
      g.moveTo(-14, 4);
      g.quadraticCurveTo(-6, -7, 12, -5);
      g.quadraticCurveTo(38, -1, 40, 11);
      g.quadraticCurveTo(38, 23, 14, 25);
      g.quadraticCurveTo(-12, 25, -14, 4);
      g.fill();
      g.save();
      g.clip();
      g.strokeStyle = "rgba(80,46,16,.34)";
      g.lineWidth = 1.2;
      for (let i = -14; i < 46; i += 5) {
        g.beginPath();
        g.moveTo(i, -8);
        g.quadraticCurveTo(i + 5, 9, i, 28);
        g.stroke();
      }
      g.restore();
      g.strokeStyle = CANE.ink;
      g.lineWidth = 1.8;
      g.stroke();
    }, 1.6);
    ctx.drawImage(b.img, -18, -18, b.w, b.h);
    ctx.strokeStyle = CANE.ink;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    const grin = o.mood === "glad" ? 4.5 : o.mood === "worry" || o.mood === "shock" ? -3.4 : 1.6;
    ctx.moveTo(14, 6);
    ctx.quadraticCurveTo(26, 6 + grin, 37, 3.4);
    ctx.stroke();
    if (o.mood === "shock") {
      ctx.fillStyle = "#3a2412";
      ctx.beginPath();
      ctx.ellipse(28, 7, 4, 3.2, 0, 0, TAU);
      ctx.fill();
    }
    // Eyes: the far one first.
    const open = Math.max(0.06, Math.min(1.2, this.lid.x * blink(o.t, o.seed || 0)));
    const lx = Math.max(-1, Math.min(1, o.lookX ?? 0.6));
    const ly = Math.max(-1, Math.min(1, o.lookY ?? 0.1));
    for (const [ex, ey, r] of [[13, -14, 9.4], [-3, -11, 11.4]]) {
      const s = buoy(r * (this.big = k > 1.2 ? 2 : 1.4));
      ctx.drawImage(s.img, ex - r - 1.6, ey - r - 1.6, r * 2 + 3.2, r * 2 + 3.2);
      ctx.fillStyle = "#12313a";
      ctx.beginPath();
      ctx.ellipse(ex + lx * r * 0.36, ey + ly * r * 0.36, r * 0.47, r * 0.52, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "#fffdf0";
      ctx.beginPath();
      ctx.arc(ex + lx * r * 0.36 - r * 0.17, ey + ly * r * 0.36 - r * 0.2, r * 0.17, 0, TAU);
      ctx.fill();
      if (open < 0.98) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(ex, ey, r + 0.6, 0, TAU);
        ctx.clip();
        ctx.fillStyle = cane.tone;
        ctx.fillRect(ex - r - 1, ey - r - 1, r * 2 + 2, (1 - open) * r * 1.9 + 1);
        ctx.strokeStyle = cane.ink;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(ex - r, ey - r + (1 - open) * r * 1.9);
        ctx.lineTo(ex + r, ey - r + (1 - open) * r * 1.9);
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
  }
}
const blink = (t, seed) => {
  if (motion.calm) return 1;
  const u = (t * 0.23 + seed * 0.37) % 1;
  return u > 0.972 ? 0.08 : 1;
};

const L = { jx: 0, jy: 0, ex: 0, ey: 0 };
/**
 * Legs of true length. Each entry: { hx, hy, fx, fy, len, bend, far } in pixels.
 * `marks`: fractions of the length where one piece of cane is lashed to the next.
 */
export function legs(ctx, list, w, marks = []) {
  for (const far of [true, false]) {
    const segs = [];
    const knots = [];
    const feet = [];
    for (const l of list) {
      if (!!l.far !== far || l.len < 1) continue;
      ik2(L, l.hx, l.hy, l.fx, l.fy, l.len / 2, l.len / 2, l.bend || 1);
      segs.push(l.hx, l.hy, L.jx, L.jy, L.jx, L.jy, L.ex, L.ey);
      const ux = (L.jx - l.hx) / (l.len / 2);
      const uy = (L.jy - l.hy) / (l.len / 2);
      const vx = (L.ex - L.jx) / (l.len / 2);
      const vy = (L.ey - L.jy) / (l.len / 2);
      knots.push(L.jx, L.jy, vx, vy);
      if (!far)
        for (const m of l.marks || marks) {
          const d = m * l.len;
          if (d < l.len / 2) knots.push(l.hx + ux * d, l.hy + uy * d, ux, uy);
          else knots.push(L.jx + vx * (d - l.len / 2), L.jy + vy * (d - l.len / 2), vx, vy);
        }
      feet.push(L.ex, L.ey, l.lift || 0);
    }
    if (!segs.length) continue;
    canes(ctx, segs, w, far);
    ties(ctx, knots, w, far ? "#3c5a55" : "#2b6f6b");
    // Woven pads: they are what touches the ground.
    ctx.fillStyle = far ? "#5f4322" : "#7a4a22";
    ctx.beginPath();
    for (let i = 0; i < feet.length; i += 3) {
      ctx.moveTo(feet[i] + w * 1.7, feet[i + 1]);
      ctx.ellipse(feet[i], feet[i + 1] - w * 0.12, w * 1.7, w * 0.62, -feet[i + 2] * 0.3, 0, TAU);
    }
    ctx.fill();
  }
}

/** The paddle drum in its sling: (x, y) its axle, r its radius, a its turn. */
export function drum(ctx, x, y, r, a, wet) {
  const R = Math.max(4, Math.round(r));
  const s = bake.get(`drum${R}`, R * 2 + 8, R * 2 + 8, (g) => {
    g.translate(R + 4, R + 4);
    for (let i = 0; i < 8; i++) {
      g.save();
      g.rotate((i / 8) * TAU);
      g.fillStyle = i % 2 ? "#2b8a86" : "#c9603c";
      g.fillRect(-R * 0.13, -R, R * 0.26, R * 0.66);
      g.strokeStyle = CANE.ink;
      g.lineWidth = 1;
      g.strokeRect(-R * 0.13, -R, R * 0.26, R * 0.66);
      g.restore();
    }
    for (const [tone, w] of [[CANE.ink, R * 0.2 + 1.6], [CANE.tone, R * 0.2]]) {
      g.strokeStyle = tone;
      g.lineWidth = w;
      g.beginPath();
      g.arc(0, 0, R * 0.62, 0, TAU);
      g.stroke();
    }
    g.fillStyle = "#c9932f";
    g.beginPath();
    g.arc(0, 0, R * 0.2, 0, TAU);
    g.fill();
  });
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.drawImage(s.img, -s.w / 2, -s.h / 2, s.w, s.h);
  ctx.restore();
  if (wet && !motion.low) {
    ctx.fillStyle = "rgba(255,253,240,.75)";
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const u = (a * 0.7 + i * 0.25) % 1;
      ctx.moveTo(x - r * (0.8 + u) + 2, y + r * 0.7 - Math.sin(u * 3.1) * r * 0.9);
      ctx.arc(x - r * (0.8 + u), y + r * 0.7 - Math.sin(u * 3.1) * r * 0.9, 2.2 * (1 - u) + 0.6, 0, TAU);
    }
    ctx.fill();
  }
}

/** The hull with its head and tail. (x, y): the middle of the keel; a: tilt. */
export function body(ctx, head, x, y, w, h, a, o) {
  const s = hull(w, h, o.dye || 0);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  // Tail: three loose canes with a rag.
  ctx.strokeStyle = CANE.dark;
  ctx.lineWidth = Math.max(1.6, h * 0.05);
  ctx.lineCap = "round";
  ctx.beginPath();
  for (let i = -1; i <= 1; i++) {
    ctx.moveTo(-w * 0.49, -h * 0.84);
    ctx.quadraticCurveTo(-w * 0.5 - h * 0.35, -h * (1 + i * 0.12), -w * 0.5 - h * 0.62, -h * (1.02 + i * 0.3 + (motion.calm ? 0 : Math.sin(o.t * 2 + i) * 0.05)));
  }
  ctx.stroke();
  ctx.drawImage(s.img, -w / 2 - 6, -h - 6, s.w, s.h);
  head.draw(ctx, w * 0.45, -h * 0.94, (h / 58) * (o.headK || 1), o);
  // Floats it has taken hang along the rail.
  for (let i = 0; i < (o.floats || 0); i++) bauble(ctx, -w * 0.36 + (i * w * 0.62) / Math.max(4, o.floats), -h * 0.52, Math.max(3, h * 0.11), i);
  ctx.restore();
}
const GLASS = ["#6fe3d8", "#ffd27a", "#f29a6b", "#b7e6b0"];
export function bauble(ctx, x, y, r, i) {
  const s = bake.get(`bauble${Math.round(r)}x${i % 4}`, r * 6, r * 6, (g, w) => {
    const c = w / 2;
    const tone = GLASS[i % 4];
    const halo = g.createRadialGradient(c, c, r * 0.6, c, c, c);
    halo.addColorStop(0, alpha(tone, 0.6));
    halo.addColorStop(1, alpha(tone, 0));
    g.fillStyle = halo;
    g.fillRect(0, 0, w, w);
    const v = g.createRadialGradient(c - r * 0.35, c - r * 0.35, r * 0.1, c, c, r);
    v.addColorStop(0, "#fffdf0");
    v.addColorStop(0.5, tone);
    v.addColorStop(1, mix(tone, "#0f4a4e", 0.5));
    g.fillStyle = v;
    g.beginPath();
    g.arc(c, c, r, 0, TAU);
    g.fill();
    g.strokeStyle = "rgba(74,47,20,.8)";
    g.lineWidth = Math.max(0.8, r * 0.12);
    g.beginPath();
    g.arc(c, c, r, 0, TAU);
    g.moveTo(c - r, c);
    g.quadraticCurveTo(c, c + r * 0.5, c + r, c);
    g.moveTo(c, c - r);
    g.lineTo(c, c + r);
    g.stroke();
  });
  ctx.drawImage(s.img, x - s.w / 2, y - s.h / 2, s.w, s.h);
}

/** Two crossed trestles: where a creature with no legs waits. */
export function trestle(ctx, x, y, h) {
  canes(ctx, [x - h * 0.4, y, x + h * 0.3, y - h, x + h * 0.4, y, x - h * 0.3, y - h], Math.max(2.4, h * 0.07), true);
}
