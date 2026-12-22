// The Opposite of Falling — the troupe: Brasa the fox, Tejo the badger, Rana the
// frog and Pico (luz) the stork. Heads and bodies are painted once with fur, light and
// shade; limbs, tails, eyes and mouths move every frame. One pose object each, so a
// frame allocates nothing. A pose is in world units; (x, y) is the hips.

import { ik2 } from "../../runtime/rig.js";
import { Baker, darken, dice, lighten } from "../../runtime/materials.js";

const TAU = Math.PI * 2;
const bake = new Baker();
const INK = "#12222b";

/** Bodies. arm/leg are bone lengths, torso is hips to shoulders; all at scale 1. */
export const KIND = {
  fox: { torso: 27, wide: 11.5, arm: 23, leg: 17.5, neck: 15, armW: 6.6, legW: 8.2, fur: "#d9683c", dark: "#8f3b20", light: "#f39a63", hand: "#5a2a1c", foot: "#5a2a1c", belly: "#f6e6c8", tail: "#d9683c", tip: "#fbf1dc" },
  badger: { torso: 32, wide: 20, arm: 21, leg: 15.5, neck: 15, armW: 10.4, legW: 12.4, fur: "#1d4254", dark: "#0c2533", light: "#43758a", hand: "#f2e8d2", foot: "#0f2b39", belly: "#efe3ca", tail: "", tip: "" },
  frog: { torso: 23, wide: 12, arm: 21, leg: 19, neck: 11, armW: 5.2, legW: 6.6, fur: "#7fa668", dark: "#476b43", light: "#b4cf8c", hand: "#8fb872", foot: "#6d9559", belly: "#eef0c9", tail: "", tip: "" },
  stork: { torso: 25, wide: 11.5, arm: 25, leg: 24, neck: 27, armW: 7, legW: 3.6, fur: "#f1e8d6", dark: "#a9a184", light: "#fffaf0", hand: "#1a3b49", foot: "#cf6a3a", belly: "#fffaf0", tail: "#1a3b49", tip: "#1a3b49" },
};
export const WHO = {
  brasa: { kind: "fox", suit: "#1f8f8c", trim: "#f2b84b" },
  tejo: { kind: "badger", suit: "#c25a35", trim: "#f2b84b" },
  rana: { kind: "frog", suit: "#c9572f", trim: "#f6e6c8" },
  luz: { kind: "stork", suit: "#d39a2c", trim: "#0f6f6c" },
};
/** The same badger family in other sashes: one catcher for each flyer. */
export const CATCHERS = { brasa: { kind: "badger", suit: "#1f8f8c", trim: "#f2b84b" }, rana: { kind: "badger", suit: "#c9572f", trim: "#f6e6c8" }, luz: { kind: "badger", suit: "#d39a2c", trim: "#0f6f6c" } };

const poly = (g, pts) => {
  g.beginPath();
  g.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 4) g.quadraticCurveTo(pts[i], pts[i + 1], pts[i + 2], pts[i + 3]);
  g.closePath();
};
/** Fill with fur: lit from the upper left, darker below, with hairs along the shape. */
function furry(g, trace, x, y, w, h, tone, seed = 3, hair = 1) {
  g.save();
  trace(g);
  const c = g.createLinearGradient(x + w * 0.15, y, x + w * 0.6, y + h);
  c.addColorStop(0, lighten(tone, 0.34));
  c.addColorStop(0.4, tone);
  c.addColorStop(1, darken(tone, 0.4));
  g.fillStyle = c;
  g.fill();
  g.clip();
  const r = dice(seed);
  g.lineWidth = 0.55;
  for (let i = 0; i < w * h * 0.12 * hair; i++) {
    const px = x + r() * w;
    const py = y + r() * h;
    g.strokeStyle = r() < 0.5 ? "rgba(255,246,224,.24)" : "rgba(4,20,28,.16)";
    g.beginPath();
    g.moveTo(px, py);
    g.lineTo(px + 1.2 - r() * 2.4, py + 2.4 + r() * 2);
    g.stroke();
  }
  g.restore();
  // Rim: the spot from the upper left, and a cool edge where the light does not reach.
  g.save();
  trace(g);
  g.clip();
  const e = g.createLinearGradient(x, y, x + w, y + h);
  e.addColorStop(0, "rgba(255,240,205,.95)");
  e.addColorStop(0.36, "rgba(255,240,205,.12)");
  e.addColorStop(0.7, "rgba(4,20,28,.16)");
  e.addColorStop(1, "rgba(4,20,28,.6)");
  g.strokeStyle = e;
  g.lineWidth = 2.2;
  trace(g);
  g.stroke();
  g.restore();
}

/* ---------- heads, facing right, centred on the skull ---------- */
const HEADS = {
  fox(g) {
    const ear = (pts, inner) => {
      furry(g, (c) => poly(c, pts), -20, -40, 36, 30, "#c9572f", 5);
      g.fillStyle = "#4a2217";
      poly(g, inner);
      g.fill();
    };
    ear([-16, -5, -21, -24, -15, -37, -4, -30, 0, -14], [-13, -12, -17, -23, -13.6, -31, -7, -26, -4, -15]);
    furry(g, (c) => poly(c, [-18, 2, -19, -19, 0, -19, 14, -19, 18, -5, 23, 1, 31, 3, 31, 8, 22, 11, 14, 19, 1, 18, -14, 17, -18, 2]), -20, -20, 52, 40, "#dd6c3e", 8);
    ear([1, -15, 5, -31, 14, -39, 20, -27, 15, -9], [5.4, -16, 8, -27, 13.4, -32.5, 16, -24, 12, -12.5]);
    // Cream cheeks and muzzle.
    g.save();
    poly(g, [31, 4, 21, 4, 15, 0, 9, 3, 5, 8, -6, 6, -15, 9, -12, 17, 1, 18, 14, 19, 22, 11, 31, 8, 31, 4]);
    g.clip();
    const c = g.createLinearGradient(0, 0, 4, 20);
    c.addColorStop(0, "#fff6e2");
    c.addColorStop(1, "#d9bf97");
    g.fillStyle = c;
    g.fillRect(-20, -10, 60, 40);
    g.restore();
    // Cheek tuft.
    g.fillStyle = "#fbeed3";
    poly(g, [-12, 8, -20, 9, -22, 14, -15, 14, -14, 18, -8, 16, -4, 15]);
    g.fill();
    g.fillStyle = INK;
    g.beginPath();
    g.ellipse(29.6, 3.4, 3.6, 2.8, 0.1, 0, TAU);
    g.fill();
    g.fillStyle = "rgba(255,255,255,.75)";
    g.beginPath();
    g.ellipse(28.8, 2.3, 1.2, 0.7, 0, 0, TAU);
    g.fill();
  },
  badger(g) {
    for (const [x, y] of [[-13, -15], [10, -18]]) {
      furry(g, (c) => { c.beginPath(); c.ellipse(x, y, 6.6, 6.4, 0, 0, TAU); }, x - 7, y - 7, 14, 14, "#17394a", 4);
      g.fillStyle = "#f2e8d2";
      g.beginPath();
      g.ellipse(x, y - 1.4, 3.4, 3, 0, 0, TAU);
      g.fill();
    }
    const skull = (c) => poly(c, [-21, 2, -21, -20, 1, -20, 18, -20, 21, -4, 25, -1, 31, 4, 30, 11, 21, 13, 13, 21, 0, 20, -18, 19, -21, 2]);
    furry(g, skull, -22, -21, 54, 42, "#f3ead6", 9, 0.8);
    g.save();
    skull(g);
    g.clip();
    const band = (pts) => {
      const c = g.createLinearGradient(-10, -20, 20, 14);
      c.addColorStop(0, "#2e5c70");
      c.addColorStop(0.5, "#173848");
      c.addColorStop(1, "#0b2230");
      g.fillStyle = c;
      poly(g, pts);
      g.fill();
    };
    band([-17, -20, -6, -14, 1, -5, 7, 4, 4, 8, -4, 9, -12, 2, -19, -6, -24, -12]);
    band([7, -22, 14, -16, 18, -6, 23, 0, 21, 4, 15, 6, 10, -1, 5, -10, 1, -20]);
    g.restore();
    g.fillStyle = INK;
    g.beginPath();
    g.ellipse(28.4, 3.6, 4.2, 3.3, 0.15, 0, TAU);
    g.fill();
    g.fillStyle = "rgba(255,255,255,.7)";
    g.beginPath();
    g.ellipse(27.4, 2.3, 1.4, 0.8, 0, 0, TAU);
    g.fill();
  },
  frog(g) {
    const skull = (c) => poly(c, [-19, 3, -19, -9, -8, -11, 3, -13, 14, -11, 23, -8, 23, 3, 21, 14, 3, 14, -17, 14, -19, 3]);
    for (const x of [-6, 13]) furry(g, (c) => { c.beginPath(); c.ellipse(x, -13, 7.6, 7.6, 0, 0, TAU); }, x - 8, -21, 16, 16, "#86ae6b", 4, 0);
    furry(g, skull, -20, -13, 44, 28, "#86ae6b", 6, 0);
    g.save();
    skull(g);
    g.clip();
    g.fillStyle = "rgba(238,240,201,.9)";
    g.beginPath();
    g.ellipse(6, 14, 24, 8.5, 0, 0, TAU);
    g.fill();
    g.fillStyle = "rgba(60,96,56,.4)";
    for (const [x, y, r] of [[-12, -3, 2.4], [-8, 2, 1.5], [-14, 4, 1.4]]) {
      g.beginPath();
      g.arc(x, y, r, 0, TAU);
      g.fill();
    }
    g.restore();
    for (const x of [-6, 13]) {
      g.fillStyle = "#fdf6e2";
      g.beginPath();
      g.arc(x + 1, -13.6, 5.4, 0, TAU);
      g.fill();
    }
  },
  stork(g) {
    // Crest, skull, then a long two-part beak.
    g.fillStyle = "#1a3b49";
    poly(g, [-6, -8, -17, -14, -21, -8, -14, -8, -19, -2, -11, -3, -5, 0]);
    g.fill();
    const beak = (y, tone) => {
      const c = g.createLinearGradient(0, y - 4, 0, y + 5);
      c.addColorStop(0, lighten(tone, 0.4));
      c.addColorStop(1, darken(tone, 0.25));
      g.fillStyle = c;
    };
    beak(0, "#e0883a");
    poly(g, [6, -5, 22, -3, 41, 4, 22, 3.6, 6, 3]);
    g.fill();
    furry(g, (c) => { c.beginPath(); c.ellipse(0, -1, 11.6, 11, 0, 0, TAU); }, -12, -12, 24, 24, "#f7efdf", 5, 0.8);
    g.fillStyle = "#c9532f";
    poly(g, [4, -8, 13, -6, 13, -1, 12, 4, 5, 4, 2, -2, 4, -8]);
    g.fill();
  },
};
export const headOf = (k) => bake.get(`head-${k}`, 80, 72, (g) => {
  g.translate(34, 44);
  g.lineCap = g.lineJoin = "round";
  HEADS[k](g);
}, 1.5);

/** A torso, hips at (30, 58), shoulders up: costume, sash and star. */
function torsoOf(look) {
  const k = KIND[look.kind];
  return bake.get(`torso-${look.kind}-${look.suit}`, 60, 74, (g) => {
    g.translate(30, 60);
    g.lineCap = "round";
    const w = k.wide;
    const h = k.torso;
    const big = look.kind === "badger";
    const shape = (c) => {
      c.beginPath();
      c.moveTo(-w * 0.72, 4);
      c.bezierCurveTo(-w * (big ? 1.42 : 1.1), -h * 0.3, -w * 1.05, -h * 0.92, -w * 0.5, -h - 4);
      c.quadraticCurveTo(0, -h - 8, w * 0.5, -h - 4);
      c.bezierCurveTo(w * 1.12, -h * 0.9, w * (big ? 1.5 : 1.14), -h * 0.3, w * 0.76, 4);
      c.quadraticCurveTo(0, 11, -w * 0.72, 4);
    };
    furry(g, shape, -w * 1.4, -h - 8, w * 2.8, h + 18, k.fur, 7);
    g.save();
    shape(g);
    g.clip();
    // Belly, then the costume over it.
    g.fillStyle = k.belly;
    g.globalAlpha = 0.92;
    g.beginPath();
    g.ellipse(w * 0.42, -h * 0.5, w * 0.62, h * 0.56, 0.05, 0, TAU);
    g.fill();
    g.globalAlpha = 1;
    const cloth = g.createLinearGradient(-w, -h, w, 0);
    cloth.addColorStop(0, lighten(look.suit, 0.32));
    cloth.addColorStop(0.45, look.suit);
    cloth.addColorStop(1, darken(look.suit, 0.45));
    g.fillStyle = cloth;
    if (big) {
      // Braces and a wide belt: a strong back in a small waistcoat.
      g.beginPath();
      g.moveTo(-w * 1.5, -h - 9);
      g.lineTo(w * 0.05, -h - 9);
      g.quadraticCurveTo(-w * 0.16, -h * 0.5, -w * 0.02, 12);
      g.lineTo(-w * 1.6, 12);
      g.fill();
      g.beginPath();
      g.moveTo(w * 1.6, -h - 9);
      g.lineTo(w * 0.72, -h - 9);
      g.quadraticCurveTo(w * 1.02, -h * 0.4, w * 0.8, 12);
      g.lineTo(w * 1.6, 12);
      g.fill();
      g.fillStyle = look.trim;
      g.fillRect(-w * 1.6, -5.4, w * 3.2, 7.4);
      g.fillStyle = "rgba(255,248,224,.5)";
      g.fillRect(-w * 1.6, -5.4, w * 3.2, 1.6);
      g.fillStyle = "#7a4d12";
      g.fillRect(w * 0.18, -6.6, 9, 9.8);
      g.fillStyle = "#ffe7ae";
      g.fillRect(w * 0.18 + 1.8, -4.8, 5.4, 6.2);
    } else {
      g.beginPath();
      g.moveTo(-w * 1.6, -h * 0.98);
      g.quadraticCurveTo(-w * 0.2, -h * 0.55, w * 1.6, -h * 0.98);
      g.lineTo(w * 1.6, 14);
      g.lineTo(-w * 1.6, 14);
      g.fill();
      g.strokeStyle = look.trim;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(-w * 1.6, -h * 0.98);
      g.quadraticCurveTo(-w * 0.2, -h * 0.55, w * 1.6, -h * 0.98);
      g.stroke();
      g.fillStyle = look.trim;
      star(g, w * 0.26, -h * 0.36, 4.6);
      g.fill();
    }
    const sh = g.createLinearGradient(-w, 0, w * 1.2, 0);
    sh.addColorStop(0, "rgba(255,244,214,.3)");
    sh.addColorStop(0.3, "rgba(255,244,214,0)");
    sh.addColorStop(1, "rgba(4,20,28,.4)");
    g.fillStyle = sh;
    g.fillRect(-w * 1.6, -h - 10, w * 3.2, h + 26);
    g.restore();
  }, 1.5);
}
function star(g, x, y, r) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const q = i % 2 ? r * 0.45 : r;
    g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  g.closePath();
}

/* ---------- the moving parts ---------- */
const limbs = [{}, {}, {}, {}];
/** With everybody in the air at once, limbs go without their lit edge. */
export const crowded = { on: false };
/** A limb as one soft tapering stroke: shade, colour, and a lit edge on the upper left. */
function limb(ctx, l, ax, ay, w, tone, dark, light, s) {
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.quadraticCurveTo(l.jx, l.jy, (l.jx + l.ex) / 2, (l.jy + l.ey) / 2);
  ctx.quadraticCurveTo(l.jx * 0.3 + l.ex * 0.7, l.jy * 0.3 + l.ey * 0.7, l.ex, l.ey);
  ctx.lineWidth = (w + 1.6) * s;
  ctx.strokeStyle = dark;
  ctx.stroke();
  ctx.lineWidth = w * s;
  ctx.strokeStyle = tone;
  ctx.stroke();
  if (crowded.on) return;
  ctx.save();
  ctx.translate(-w * 0.2 * s, -w * 0.2 * s);
  ctx.lineWidth = w * 0.26 * s;
  ctx.strokeStyle = light;
  ctx.globalAlpha *= 0.6;
  ctx.stroke();
  ctx.restore();
}

/** A pose. Reused every frame. */
export const pose = () => ({
  x: 0, y: 0, a: 0, s: 1, face: 1,
  h1x: 0, h1y: 0, h2x: 0, h2y: 0, // hands
  f1x: 0, f1y: 0, f2x: 0, f2y: 0, // feet
  toe: 0, // turn of the feet
  head: 0, // tilt, on top of the body's
  lx: 0, ly: 0, // where the eyes look, -1..1
  mood: "calm", // calm | hold | wow | joy | worry | shut
  t: 0, seed: 0, tail: 0, sx: 1, sy: 1, dim: 0, knee: 1, elbow: -1,
});

export class Performer {
  constructor(look) {
    this.look = look;
    this.k = KIND[look.kind];
    // The tail: angles that follow the body with a lag, so it shows the speed.
    this.bend = 0;
    this.px = 0;
    this.py = 0;
    this.vx = 0;
    this.vy = 0;
    this.live = false;
    this.lastT = 0;
  }

  /** Watch the body move; the tail and scarf trail behind it. */
  trail(p) {
    const dt = Math.max(0, Math.min(0.05, p.t - this.lastT));
    this.lastT = p.t;
    if (!this.live || Math.abs(p.x - this.px) + Math.abs(p.y - this.py) > 150) {
      this.vx = this.vy = 0;
      this.live = true;
    } else if (dt > 0) {
      const k = 1 - Math.exp(-dt * 9);
      this.vx += ((p.x - this.px) / dt - this.vx) * k;
      this.vy += ((p.y - this.py) / dt - this.vy) * k;
    }
    this.px = p.x;
    this.py = p.y;
  }

  /** part: "" all of it, "back" all but the near arm, "arm" the near arm alone (over someone held). */
  draw(ctx, p, part = "") {
    if (part !== "arm") this.trail(p);
    const { k, look } = this;
    const s = p.s;
    const f = p.face;
    const c = Math.cos(p.a);
    const n = Math.sin(p.a);
    // Body axes: up the spine, and toward the face.
    const ux = n;
    const uy = -c;
    const T = k.torso * s * p.sy;
    const cx = p.x + ux * T;
    const cy = p.y + uy * T;
    const fx = c * f;
    const fy = n * f;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (k.tail && part !== "arm") this.tail(ctx, p, ux, uy, fx, fy);

    const hip = k.wide * 0.4 * s;
    const sh = k.wide * 0.62 * s;
    const [far, near, armF, armN] = limbs;
    ik2(far, p.x + fx * hip, p.y + fy * hip, p.f2x, p.f2y, k.leg * s, k.leg * s, -f * p.knee);
    ik2(near, p.x - fx * hip, p.y - fy * hip, p.f1x, p.f1y, k.leg * s, k.leg * s, -f * p.knee);
    ik2(armF, cx + fx * sh, cy + fy * sh, p.h2x, p.h2y, k.arm * s, k.arm * s, f * p.elbow);
    ik2(armN, cx - fx * sh, cy - fy * sh, p.h1x, p.h1y, k.arm * s, k.arm * s, f * p.elbow);
    const shade = darkOf(k.fur);
    const sleeve = k.fur;
    if (part === "arm") return this.hand(ctx, armN, cx - fx * sh, cy - fy * sh, s, sleeve, k.dark);

    this.hand(ctx, armF, cx + fx * sh, cy + fy * sh, s, shade, k.dark);
    this.foot(ctx, far, p.x + fx * hip, p.y + fy * hip, s, f, p.toe, shade, k.dark);
    const tor = torsoOf(look);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.a);
    ctx.scale(f * s * p.sx, s * p.sy);
    ctx.drawImage(tor.img, -30, -60, tor.w, tor.h);
    ctx.restore();
    this.foot(ctx, near, p.x - fx * hip, p.y - fy * hip, s, f, p.toe, sleeve, k.dark);

    // Head.
    const hx = cx + ux * k.neck * s;
    const hy = cy + uy * k.neck * s;
    if (look.kind === "stork") {
      ctx.beginPath();
      ctx.moveTo(cx - ux * 4 * s, cy - uy * 4 * s);
      ctx.quadraticCurveTo(cx + ux * 12 * s - fx * 9 * s, cy + uy * 12 * s - fy * 9 * s, hx - fx * 2 * s, hy - fy * 2 * s);
      ctx.lineWidth = 9.4 * s;
      ctx.strokeStyle = k.dark;
      ctx.stroke();
      ctx.lineWidth = 7.8 * s;
      ctx.strokeStyle = k.fur;
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(hx, hy);
    // The head keeps its own level, and follows the body all the way round in a somersault.
    const wr = p.a - TAU * Math.round(p.a / TAU);
    const roll = Math.min(1, Math.max(0, (Math.abs(wr) - 0.9) / 1.6));
    ctx.rotate(wr * (0.45 + 0.55 * roll * roll * (3 - 2 * roll)) + p.head * f);
    ctx.scale(f * s, s);
    const hd = headOf(look.kind);
    ctx.drawImage(hd.img, -34, -44, hd.w, hd.h);
    this.face(ctx, p);
    ctx.restore();
    this.scarf(ctx, p, cx, cy, ux, uy, fx, fy);
    if (!part) this.hand(ctx, armN, cx - fx * sh, cy - fy * sh, s, sleeve, k.dark);
  }

  hand(ctx, l, ax, ay, s, tone, dark) {
    const k = this.k;
    limb(ctx, l, ax, ay, k.armW, tone, dark, k.light, s);
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(l.ex, l.ey, (k.armW * 0.62 + 1) * s, 0, TAU);
    ctx.fill();
    ctx.fillStyle = k.hand;
    ctx.beginPath();
    ctx.arc(l.ex - 0.4 * s, l.ey - 0.4 * s, k.armW * 0.62 * s, 0, TAU);
    ctx.fill();
  }

  foot(ctx, l, ax, ay, s, f, toe, tone, dark) {
    const k = this.k;
    limb(ctx, l, ax, ay, k.legW, tone, dark, k.light, s);
    ctx.save();
    ctx.translate(l.ex, l.ey);
    ctx.scale(f, 1);
    ctx.rotate(toe);
    ctx.fillStyle = k.foot;
    ctx.beginPath();
    const long = this.look.kind === "frog" || this.look.kind === "stork" ? 9 : 7.4;
    ctx.ellipse(3 * s, 0.6 * s, long * s, 3.6 * s, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "rgba(255,240,205,.28)";
    ctx.beginPath();
    ctx.ellipse(2 * s, -0.8 * s, long * 0.6 * s, 1.2 * s, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  /** A brush that streams away from the way the body is going, and curls when it is still. */
  tail(ctx, p, ux, uy, fx, fy) {
    const k = this.k;
    const s = p.s;
    const speed = Math.min(1, Math.hypot(this.vx, this.vy) / 420);
    const bird = this.look.kind === "stork";
    const len = (bird ? 20 : 50) * s;
    const sway = Math.sin(p.t * 1.9 + p.seed) * 0.16 * (1 - speed);
    // At rest: back and curled up. At speed: straight out behind.
    let dx = -fx * 0.86 - ux * 0.1;
    let dy = -fy * 0.86 - uy * 0.1 + 0.25;
    if (speed > 0.02) {
      const v = Math.hypot(this.vx, this.vy) || 1;
      dx += (-this.vx / v) * speed * 2.4;
      dy += (-this.vy / v) * speed * 2.4;
    }
    const d = Math.hypot(dx, dy) || 1;
    dx /= d;
    dy /= d;
    const nx = -dy;
    const ny = dx;
    const up = ny * -1 > 0 ? 1 : -1;
    const curl = (1 - speed) * 0.62 * up + sway + Math.sin(p.t * 13) * 0.07 * speed;
    const x0 = p.x - fx * 5 * s;
    const y0 = p.y - fy * 5 * s;
    const mx = x0 + dx * len * 0.55 + nx * len * 0.1 * curl;
    const my = y0 + dy * len * 0.55 + ny * len * 0.1 * curl;
    const ex = x0 + dx * len * (0.94 - Math.abs(curl) * 0.1) + nx * len * 0.66 * curl;
    const ey = y0 + dy * len * (0.94 - Math.abs(curl) * 0.1) + ny * len * 0.66 * curl;
    const w = (bird ? 5 : 10.5) * s * (1 - speed * 0.18);
    // Outline by two curves either side of the spine.
    const tx = ex - mx;
    const ty = ey - my;
    const tl = Math.hypot(tx, ty) || 1;
    const px = (-ty / tl) * w;
    const py = (tx / tl) * w;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.bezierCurveTo(x0 + dx * len * 0.2 + nx * w * 0.5, y0 + dy * len * 0.2 + ny * w * 0.5, mx + px * 1.25, my + py * 1.25, ex, ey);
    ctx.bezierCurveTo(mx - px * 1.25, my - py * 1.25, x0 + dx * len * 0.2 - nx * w * 0.5, y0 + dy * len * 0.2 - ny * w * 0.5, x0, y0);
    ctx.fillStyle = k.tail;
    ctx.fill();
    ctx.lineWidth = 1.2 * s;
    ctx.strokeStyle = k.dark;
    ctx.stroke();
    if (bird) return;
    // Cream tip, and light along the upper edge.
    const q = 0.62;
    const bx = mx + (ex - mx) * q * 0.55;
    const by = my + (ey - my) * q * 0.55;
    ctx.fillStyle = k.tip;
    ctx.beginPath();
    ctx.moveTo(bx + px * 0.72, by + py * 0.72);
    ctx.quadraticCurveTo(mx + (ex - mx) * 0.8 + px * 0.5, my + (ey - my) * 0.8 + py * 0.5, ex, ey);
    ctx.quadraticCurveTo(mx + (ex - mx) * 0.8 - px * 0.5, my + (ey - my) * 0.8 - py * 0.5, bx - px * 0.72, by - py * 0.72);
    ctx.quadraticCurveTo(bx + (ex - mx) * 0.12, by + (ey - my) * 0.12, bx + px * 0.72, by + py * 0.72);
    ctx.fill();
  }

  scarf(ctx, p, cx, cy, ux, uy, fx, fy) {
    if (this.look.kind === "badger") return;
    const s = p.s;
    const w = this.k.wide * 0.66 * s;
    ctx.strokeStyle = this.look.trim;
    ctx.lineWidth = 4.2 * s;
    ctx.beginPath();
    ctx.moveTo(cx - fx * w + ux * 3 * s, cy - fy * w + uy * 3 * s);
    ctx.quadraticCurveTo(cx - ux * 2 * s, cy - uy * 2 * s, cx + fx * w + ux * 3 * s, cy + fy * w + uy * 3 * s);
    ctx.stroke();
  }

  face(ctx, p) {
    const kind = this.look.kind;
    const e = EYES[kind];
    const mood = p.mood;
    const blink = mood === "shut" || (mood === "calm" && (p.t * 0.31 + p.seed * 0.37) % 1 < 0.035);
    for (let i = 0; i < e.n; i++) {
      const x = e.x[i];
      const y = e.y;
      const r = e.r * (i ? 1 : 0.92);
      if (mood === "joy") {
        ctx.strokeStyle = e.ink;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y + 1.6, r * 0.95, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
        continue;
      }
      if (blink) {
        ctx.strokeStyle = e.ink;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(x, y - 1, r * 0.9, Math.PI * 0.15, Math.PI * 0.85);
        ctx.stroke();
        continue;
      }
      const wide = mood === "wow" || mood === "hold" ? 1.2 : 1;
      if (e.white) {
        ctx.fillStyle = "#fffdf4";
        ctx.beginPath();
        ctx.ellipse(x, y, r * 1.42 * wide, r * 1.55 * wide, 0, 0, TAU);
        ctx.fill();
      }
      ctx.fillStyle = INK;
      ctx.beginPath();
      const ox = p.lx * r * 0.42;
      const oy = p.ly * r * 0.42;
      ctx.ellipse(x + ox, y + oy, r * 0.94, r * 1.12 * wide, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(x + ox - r * 0.3, y + oy - r * 0.42, r * 0.34, 0, TAU);
      ctx.fill();
      if (mood === "worry" || mood === "hold") {
        ctx.strokeStyle = e.brow;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        const d = mood === "worry" ? (i ? -1 : 1) : 0;
        ctx.moveTo(x - r, y - r * 2 - d * 1.6 - (d ? 0 : 1));
        ctx.lineTo(x + r, y - r * 2 + d * 1.6 - (d ? 0 : 1));
        ctx.stroke();
      }
    }
    // The mouth.
    const mx = e.mx;
    const my = e.my;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (kind === "stork") {
      if (mood === "joy" || mood === "wow") {
        ctx.fillStyle = "#b5562c";
        ctx.moveTo(7, 3);
        ctx.lineTo(34, 9.5);
        ctx.lineTo(8, 7);
        ctx.fill();
      }
    } else if (mood === "joy") {
      ctx.fillStyle = "#5a1f16";
      ctx.moveTo(mx - 6.4, my - 1.4);
      ctx.quadraticCurveTo(mx, my + 1, mx + 5.4, my - 2);
      ctx.quadraticCurveTo(mx + 1, my + 8.4, mx - 6.4, my - 1.4);
      ctx.fill();
      ctx.fillStyle = "#e58468";
      ctx.beginPath();
      ctx.ellipse(mx - 0.4, my + 3, 2.4, 1.3, 0.1, 0, TAU);
      ctx.fill();
    } else if (mood === "wow") {
      ctx.fillStyle = "#5a1f16";
      ctx.ellipse(mx, my + 1.6, 2.4, 3.2, 0, 0, TAU);
      ctx.fill();
    } else if (mood === "worry") {
      ctx.moveTo(mx - 4, my + 2.4);
      ctx.quadraticCurveTo(mx, my - 1.2, mx + 4, my + 1.6);
      ctx.stroke();
    } else {
      ctx.moveTo(mx - 5, my);
      ctx.quadraticCurveTo(mx, my + (mood === "hold" ? 0.4 : 3), mx + 4.6, my - 0.8);
      ctx.stroke();
    }
  }
}
const EYES = {
  fox: { n: 2, x: [2.4, 14.6], y: -4, r: 2.9, mx: 17, my: 12, ink: INK, brow: "#6f2c17", white: true },
  badger: { n: 2, x: [0.6, 14.4], y: -3.4, r: 2.7, mx: 17, my: 13.4, ink: "#f7edd6", brow: "#f7edd6", white: true },
  frog: { n: 2, x: [-5, 14], y: -13.6, r: 3.1, mx: 7, my: 4, ink: INK, brow: "#476b43", white: false },
  stork: { n: 1, x: [6], y: -3, r: 2.6, mx: 0, my: 0, ink: INK, brow: "#6f2c17", white: false },
};
const darks = new Map();
function darkOf(c) {
  let d = darks.get(c);
  if (!d) darks.set(c, (d = darken(c, 0.26)));
  return d;
}
