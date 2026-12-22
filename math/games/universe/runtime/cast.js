// The cast: Wren, Ori and anyone else a world needs.
//
// A character is a jointed puppet. Its parts (hood, jacket, boots, gloves) are
// painted once with real shading, then placed every frame by the rig: feet are
// planted by the gait, knees and elbows come from two-bone IK, hands ease from
// pose to pose, the scarf is a hanging cord, and the face is drawn live so it can
// blink, look at things and react. Nothing here changes the world: a body's
// collision box is still 26 x 40 whatever the drawing does.
//
//   drawWren(ctx, { x, y, face, vx, vy, ground, dash, landed, t, acting })     as before
//   optional: scale, pose ("carry" | "operate" | "celebrate" | "worry" | "taste"),
//             hand {x, y}, look {x, y}, mood ("glad" | "worried" | "focused"), id

import { ease, Spring } from "./feel.js";
import { glow } from "./light.js";
import { Baker, contact, dice, paint, rivet, rr } from "./materials.js";
import { alpha, darken, lighten, mix, PAL } from "./palette.js";
import { Cord, gait, ik2 } from "./rig.js";

/** Set by the shell from the student's settings. */
export const motion = { calm: false, low: false, plain: false };
/** The shell sets this after an outcome, so every game's Wren reacts to it. */
export const feeling = { mood: "", until: -1 };

/** Counts Wren's footfalls, so the shell can sound each one as the boot lands. */
export const steps = { n: 0 };

/** Wren's height in design units, and how large other games draw it (world units per design unit). */
export const TALL = 100;
export const HERO = 0.74;

const J = { jx: 0, jy: 0, ex: 0, ey: 0 };
const FOOT_A = { x: 0, y: 0, down: 0, pitch: 0 };
const FOOT_B = { x: 0, y: 0, down: 0, pitch: 0 };

/* ---------- painted parts ---------- */
/** A tapered limb along +y from (w/2, r0) for `len`; `side` is which edge the key light catches. */
function limb(g, w, len, r0, r1, tone, side, cuff) {
  const cx = w / 2;
  const trace = (c) => {
    c.beginPath();
    c.arc(cx, r0, r0, Math.PI, 0);
    c.lineTo(cx + r1, r0 + len);
    c.arc(cx, r0 + len, r1, 0, Math.PI);
    c.closePath();
  };
  trace(g);
  const s = g.createLinearGradient(cx - side * r0, 0, cx + side * r0, 0);
  s.addColorStop(0, lighten(tone, 0.34));
  s.addColorStop(0.3, tone);
  s.addColorStop(0.78, darken(tone, 0.42));
  s.addColorStop(1, darken(tone, 0.2));
  g.fillStyle = s;
  g.fill();
  g.save();
  trace(g);
  g.clip();
  g.strokeStyle = "rgba(4,20,28,.28)";
  g.lineWidth = 0.7;
  for (let i = 0; i < 3; i++) {
    g.beginPath();
    g.moveTo(cx - r0, r0 + len * (0.72 + i * 0.1));
    g.quadraticCurveTo(cx, r0 + len * (0.78 + i * 0.1), cx + r0, r0 + len * (0.7 + i * 0.1));
    g.stroke();
  }
  if (cuff) {
    g.fillStyle = cuff;
    g.fillRect(0, r0 + len - r1 * 0.9, w, r1 * 1.1);
  }
  g.restore();
}

function limbSprite(bake, key, len, r0, r1, tone, side, q, cuff) {
  const w = Math.max(r0, r1) * 2 + 2;
  return bake.get(key, w, r0 + len + r1 + 1, (g) => limb(g, w, len, r0, r1, tone, side, cuff), q);
}

/** Lay a limb sprite from joint a to joint b. */
function bone(ctx, s, r0, ax, ay, bx, by) {
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(Math.atan2(by - ay, bx - ax) - Math.PI / 2);
  if (motion.plain) ctx.imageSmoothingEnabled = false;
  ctx.drawImage(s.img, -s.w / 2, -r0, s.w, s.h);
  ctx.restore();
}
function part(ctx, s, ox, oy, x, y, rot) {
  ctx.save();
  ctx.translate(x, y);
  if (rot) ctx.rotate(rot);
  if (motion.plain) ctx.imageSmoothingEnabled = false;
  ctx.drawImage(s.img, -ox, -oy, s.w, s.h);
  ctx.restore();
}

function boot(g, tone, sole, side) {
  // Ankle joint at (9, 5); toe toward +x.
  const trace = (c) => {
    c.beginPath();
    c.moveTo(4, 2);
    c.lineTo(13.4, 2);
    c.quadraticCurveTo(13.6, 6.4, 18, 7.4);
    c.quadraticCurveTo(22.6, 8.6, 22.4, 12.4);
    c.lineTo(3.4, 12.4);
    c.quadraticCurveTo(2.6, 7, 4, 2);
    c.closePath();
  };
  trace(g);
  const s = g.createLinearGradient(side > 0 ? 0 : 22, 0, side > 0 ? 22 : 4, 12);
  s.addColorStop(0, lighten(tone, 0.4));
  s.addColorStop(0.45, tone);
  s.addColorStop(1, darken(tone, 0.45));
  g.fillStyle = s;
  g.fill();
  g.strokeStyle = "rgba(255,236,200,.6)";
  g.lineWidth = 0.9;
  g.beginPath();
  g.moveTo(8, 5);
  g.lineTo(12.6, 4.4);
  g.moveTo(8.4, 7.4);
  g.lineTo(13.4, 6.7);
  g.stroke();
  g.fillStyle = sole;
  rr(g, 2.6, 11.6, 20.4, 3, 1.4);
  g.fill();
  g.fillStyle = "rgba(4,20,28,.35)";
  g.fillRect(3, 13.4, 19.6, 1.2);
}

function glove(g, tone, side) {
  g.beginPath();
  g.ellipse(6, 6.2, 4.5, 5, 0, 0, 7);
  g.ellipse(9.6, 4.6, 1.9, 2.9, 0.7, 0, 7);
  const s = g.createLinearGradient(side > 0 ? 1 : 11, 1, side > 0 ? 11 : 1, 11);
  s.addColorStop(0, lighten(tone, 0.45));
  s.addColorStop(0.5, tone);
  s.addColorStop(1, darken(tone, 0.4));
  g.fillStyle = s;
  g.fill();
}

const W_JACKET = "#2a6a88";
const W_PANTS = "#51412f";
const W_BOOT = "#a4532f";
const W_SKIN = "#bd7c51";

function jacket(g, side) {
  // Hip at (17, 34).
  const trace = (c) => {
    c.beginPath();
    c.moveTo(10, 8);
    c.quadraticCurveTo(17, 2.6, 24.4, 7.6);
    c.quadraticCurveTo(28.6, 16, 28.2, 27);
    c.lineTo(29, 38.6);
    c.quadraticCurveTo(17, 41.6, 6.4, 38.4);
    c.lineTo(6.8, 24);
    c.quadraticCurveTo(6.2, 13, 10, 8);
    c.closePath();
  };
  trace(g);
  const s = g.createLinearGradient(side > 0 ? 5 : 30, 4, side > 0 ? 30 : 6, 30);
  s.addColorStop(0, lighten(W_JACKET, 0.42));
  s.addColorStop(0.26, lighten(W_JACKET, 0.08));
  s.addColorStop(0.62, darken(W_JACKET, 0.2));
  s.addColorStop(1, darken(W_JACKET, 0.52));
  g.fillStyle = s;
  g.fill();
  g.save();
  trace(g);
  g.clip();
  // Yoke and hem, quilted seams, zip, pocket.
  g.fillStyle = alpha(PAL.teal, 0.92);
  g.fillRect(4, 23.4, 28, 3.6);
  g.fillStyle = "rgba(255,248,224,.35)";
  g.fillRect(4, 23.4, 28, 0.8);
  g.strokeStyle = "rgba(4,20,28,.34)";
  g.lineWidth = 0.7;
  for (const y of [13, 18.4]) {
    g.beginPath();
    g.moveTo(4, y);
    g.quadraticCurveTo(17, y + 2.6, 31, y - 0.6);
    g.stroke();
  }
  g.strokeStyle = "rgba(255,236,200,.75)";
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(22.6, 7);
  g.quadraticCurveTo(24.6, 20, 23.8, 40);
  g.stroke();
  g.fillStyle = darken(W_JACKET, 0.36);
  rr(g, 10.4, 27.6, 8.6, 7, 1.6);
  g.fill();
  g.strokeStyle = "rgba(255,236,200,.4)";
  g.lineWidth = 0.6;
  g.stroke();
  g.fillStyle = PAL.cream;
  g.fillRect(4, 36.4, 28, 1.7);
  // Belt.
  g.fillStyle = "#6b4022";
  g.fillRect(4, 32.6, 28, 3.6);
  g.fillStyle = PAL.gold;
  rr(g, 21.6, 32, 4.6, 4.8, 1);
  g.fill();
  g.restore();
  // Spanner in the belt loop.
  g.strokeStyle = "#c9d3cf";
  g.lineWidth = 1.7;
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(8.4, 33);
  g.lineTo(6.8, 42.4);
  g.stroke();
  g.beginPath();
  g.arc(6.5, 44.4, 2, 0.6, 5.2);
  g.stroke();
}

function wrenHead(g, side) {
  // Head joint at (23, 25).
  const light = (x0, x1, y0, y1, tone, hi = 0.34, lo = 0.42) => {
    const s = g.createLinearGradient(side > 0 ? x0 : x1, y0, side > 0 ? x1 : x0, y1);
    s.addColorStop(0, lighten(tone, hi));
    s.addColorStop(0.42, tone);
    s.addColorStop(1, darken(tone, lo));
    return s;
  };
  // Hood.
  g.beginPath();
  g.moveTo(8, 34);
  g.bezierCurveTo(1.6, 20, 7, 5.4, 22, 5);
  g.bezierCurveTo(34, 4.6, 39.6, 13, 38, 23);
  g.bezierCurveTo(37.6, 31, 32, 38, 23, 39);
  g.quadraticCurveTo(12, 40, 8, 34);
  g.closePath();
  g.fillStyle = light(6, 38, 5, 36, W_JACKET, 0.4, 0.5);
  g.fill();
  g.strokeStyle = "rgba(4,20,28,.28)";
  g.lineWidth = 0.8;
  g.beginPath();
  g.moveTo(9, 16);
  g.quadraticCurveTo(14, 24, 11, 35);
  g.stroke();
  // Hood lining, then face.
  g.fillStyle = "#8a4a2c";
  g.beginPath();
  g.ellipse(27.4, 24, 11.8, 13.6, 0.06, 0, 7);
  g.fill();
  g.fillStyle = light(17, 40, 12, 36, W_SKIN, 0.28, 0.26);
  g.beginPath();
  g.ellipse(28.4, 25, 10.4, 11.8, 0.04, 0, 7);
  g.fill();
  g.fillStyle = "rgba(4,20,28,.2)";
  g.beginPath();
  g.ellipse(28, 15.4, 11, 4.2, 0.05, 0, 7);
  g.fill();
  // Hair: a swept fringe with a couple of loose curls.
  g.fillStyle = "#33190f";
  g.beginPath();
  g.moveTo(16.8, 22);
  g.bezierCurveTo(16, 12, 24, 9.6, 30, 10.6);
  g.bezierCurveTo(37, 11.6, 39.6, 16, 38.8, 21);
  g.quadraticCurveTo(37, 15.4, 32, 16.4);
  g.quadraticCurveTo(29.4, 20.4, 24, 18.4);
  g.quadraticCurveTo(20, 18, 19, 26);
  g.quadraticCurveTo(17, 25, 16.8, 22);
  g.fill();
  g.strokeStyle = "rgba(255,206,150,.35)";
  g.lineWidth = 0.9;
  g.beginPath();
  g.moveTo(21, 14.6);
  g.quadraticCurveTo(26, 11.6, 32, 13);
  g.stroke();
  g.fillStyle = "rgba(217,115,78,.4)";
  g.beginPath();
  g.ellipse(23.4, 29.4, 2.7, 1.8, 0, 0, 7);
  g.ellipse(35.6, 29, 2, 1.7, 0, 0, 7);
  g.fill();
  g.strokeStyle = darken(W_SKIN, 0.36);
  g.lineWidth = 1;
  g.lineCap = "round";
  g.beginPath();
  g.arc(31.6, 26.6, 1.4, 0.3, 2.2);
  g.stroke();
  // Goggles pushed up on the hood.
  g.strokeStyle = "#5a3318";
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(5.8, 18);
  g.quadraticCurveTo(12, 9.6, 21, 9.4);
  g.stroke();
  for (const [x, y, r] of [[23.4, 8.6, 5], [33.2, 9.6, 4.4]]) {
    g.fillStyle = "#c9932f";
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
    const l = g.createRadialGradient(x - 1.4, y - 1.6, 0.4, x, y, r - 1.2);
    l.addColorStop(0, "#eafffb");
    l.addColorStop(0.35, PAL.tealGlow);
    l.addColorStop(1, PAL.tealInk);
    g.fillStyle = l;
    g.beginPath();
    g.arc(x, y, r - 1.3, 0, 7);
    g.fill();
  }
  // Rim light on the back of the hood.
  g.strokeStyle = "rgba(255,226,170,.55)";
  g.lineWidth = 1.1;
  g.beginPath();
  if (side > 0) {
    g.moveTo(6, 27);
    g.bezierCurveTo(4.4, 17, 9, 7, 19, 5.6);
  } else {
    g.moveTo(37.8, 26);
    g.bezierCurveTo(39.2, 14, 32, 6, 24, 5.4);
  }
  g.stroke();
}

function scarfWrap(g, side) {
  g.beginPath();
  g.moveTo(3, 6);
  g.quadraticCurveTo(13, 1, 25, 5);
  g.quadraticCurveTo(29, 9, 25, 13);
  g.quadraticCurveTo(13, 17.4, 3.6, 13);
  g.quadraticCurveTo(0.6, 9.6, 3, 6);
  const s = g.createLinearGradient(side > 0 ? 0 : 28, 2, side > 0 ? 28 : 0, 14);
  s.addColorStop(0, "#ffdf8e");
  s.addColorStop(0.4, PAL.gold);
  s.addColorStop(1, "#a8691a");
  g.fillStyle = s;
  g.fill();
  g.strokeStyle = "rgba(120,66,12,.55)";
  g.lineWidth = 0.9;
  for (const k of [0, 3.6]) {
    g.beginPath();
    g.moveTo(3, 9 + k);
    g.quadraticCurveTo(14, 12.6 + k, 26, 7 + k);
    g.stroke();
  }
}

/* ---------- Wren ---------- */
const KEYS = ["thigh", "shin", "upper", "fore", "boot", "glove", "torso", "head", "wrap", "thighB", "shinB", "upperB", "foreB"].reduce(
  (m, k) => ({ ...m, [k]: [`${k}0`, `${k}1`] }),
  {},
);

class Rig {
  constructor(scale) {
    this.bake = new Baker();
    this.q = Math.max(1, Math.min(1.7, scale));
    this.t = -1;
    this.x = 0;
    this.travel = 0;
    this.run = 0;
    this.face = 1;
    this.turn = new Spring(260, 24, 1);
    this.lean = new Spring(120, 15);
    this.squat = new Spring(320, 19);
    this.tilt = new Spring(90, 12);
    this.hx = new Float64Array(2);
    this.hy = new Float64Array(2).fill(-40);
    this.gx = 0;
    this.gy = 0;
    this.fall = 0;
    this.wasGround = true;
    this.cord = new Cord(8, 4.4 * scale);
    this.cord2 = new Cord(6, 4.2 * scale);
    this.down = 3;
  }
}
const rigs = new Map();
/** The last place Wren was drawn, so Ori can keep to the trailing shoulder. */
const hero = { x: 0, y: 0, face: 1, s: HERO, t: -9 };

function blinkAt(t, seed) {
  const u = (t * 0.31 + seed) % 1;
  return u > 0.965 ? 0.12 : u > 0.955 || (u > 0.5 && u < 0.508) ? 0.45 : 1;
}

export function drawWren(ctx, p) {
  const s = p.scale || HERO;
  let R = rigs.get(p.id || "wren");
  if (!R || Math.abs(R.scale - s) > 0.01) {
    R = new Rig(s);
    R.scale = s;
    rigs.set(p.id || "wren", R);
  }
  const calm = motion.calm;
  const jumped = R.t < 0 || p.t < R.t || p.t - R.t > 0.6 || Math.abs(p.x - R.x) > 130;
  const dt = jumped ? 0 : Math.min(0.05, p.t - R.t);
  const face = p.face < 0 ? -1 : 1;
  if (jumped) {
    R.cord.live = R.cord2.live = false;
    R.run = 0;
    R.lean.set(0);
    R.squat.set(0);
    R.turn.set(face);
  } else R.travel += (p.x - R.x) * face;
  R.t = p.t;
  R.x = p.x;
  if (!Number.isFinite(R.travel)) R.travel = 0;

  const ground = !!p.ground;
  // The world waits while a console is open: she stands at it, not frozen in mid-stride.
  const speed = p.acting && p.ground ? 0 : Math.abs(p.vx);
  const moving = ground && speed > 0.35;
  const k = (rate) => (jumped ? 1 : ease(rate, dt));
  R.run += ((moving ? Math.min(1, 0.35 + speed / 3.2) : 0) - R.run) * k(moving ? 14 : 11);
  if (!ground) R.fall = Math.max(R.fall, p.vy);
  if (ground && !R.wasGround && !calm) R.squat.kick(60 + R.fall * 16);
  if (ground) R.fall = 0;
  if (!ground && R.wasGround && !calm) R.squat.kick(-70);
  R.wasGround = ground;
  const squat = R.squat.step(0, dt);

  // What Wren is doing, and what it feels like.
  const mood = p.mood || (p.t < feeling.until ? feeling.mood : "");
  const pose = p.pose || (p.acting ? "operate" : mood === "glad" && !moving && ground ? "celebrate" : mood === "worried" && !moving && ground ? "worry" : "");
  const t = calm ? 0.6 : p.t;
  const dash = p.dash > 0;
  const idle = !moving && ground && !pose;
  const biz = idle && !calm ? Math.floor(p.t / 6.5) % 4 : 0;
  const bizT = (p.t % 6.5) / 6.5;
  const busy = bizT > 0.12 && bizT < 0.46;

  const lean = R.lean.step(
    dash ? 0.55 : moving ? 0.1 + speed * 0.035 : !ground ? p.vx * face * 0.028 : pose === "operate" ? 0.12 : pose === "worry" ? -0.07 : 0,
    dt,
  );
  gait(FOOT_A, R.travel, 0, 40 * s, 17, 0.4);
  gait(FOOT_B, R.travel, 0.5, 40 * s, 17, 0.4);
  const run = R.run;
  const down = FOOT_A.down + FOOT_B.down * 2;
  if (moving && down & ~R.down) steps.n++;
  R.down = down;
  const stepPhase = (R.travel / ((40 * s) / 0.4)) * Math.PI * 4;
  const bob = ground ? (calm ? 0 : run * Math.cos(stepPhase + 0.9) * 2.1 + (1 - run) * Math.sin(p.t * 2.1) * 0.7) : 0;
  const hop = pose === "celebrate" && !calm ? Math.abs(Math.sin(p.t * 6.4)) * 9 : 0;
  const shift = idle && !calm ? Math.sin(p.t * 0.7) * 1.2 : 0;
  const hipY = -42.6 + Math.max(-4, Math.min(13, squat)) + bob - hop + run * 2.6 + (pose === "operate" ? 2.4 : 0);
  const hipX = shift + (dash ? -2 : 0);
  const cs = Math.cos(lean);
  const sn = Math.sin(lean);
  const shX = hipX + 24 * sn;
  const shY = hipY - 24 * cs;
  const headX = hipX + 41 * sn + 0.8;
  const headY = hipY - 41 * cs;

  // Feet: planted stance, the stride, or the air.
  let ax = -9.5;
  let ay = 0;
  let ap = 0;
  let bx = 0.5;
  let by = 0;
  let bp = 0;
  if (ground) {
    ax += (FOOT_A.x / s - 3 - ax) * run;
    bx += (FOOT_B.x / s - 3 - bx) * run;
    ay = FOOT_A.y * run;
    by = FOOT_B.y * run;
    ap = FOOT_A.pitch * run;
    bp = FOOT_B.pitch * run;
    if (hop) {
      ay = hop * 0.92;
      by = hop * 0.92;
    }
  } else {
    const up = Math.max(-1, Math.min(1, -p.vy / 8));
    ax = -11 - up * 5;
    ay = 7 + up * 8;
    ap = 0.55 + up * 0.3;
    bx = 8 + up * 4;
    by = 8 + up * 11;
    bp = 0.12 + up * 0.3;
  }
  if (dash) {
    ax = -24;
    ay = 14;
    ap = 1.1;
    bx = -13;
    by = 8;
    bp = 0.8;
  }

  // Hands (0 is the far one, 1 the near one), in design units, facing right.
  let h0x = shX - 1;
  let h0y = shY + 28;
  let h1x = shX + 3;
  let h1y = shY + 28.6;
  if (p.hand && pose !== "celebrate") {
    h1x = ((p.hand.x - p.x) * face) / s;
    h1y = (p.hand.y - p.y) / s;
    h0x = pose === "operate" ? h1x - 7 : h0x;
    h0y = pose === "operate" ? h1y + 4 : h0y;
  } else if (pose === "operate") {
    const w = calm ? 0 : Math.sin(p.t * 5);
    h1x = shX + 21 + w * 1.4;
    h1y = shY + 9 + Math.cos(p.t * 5) * (calm ? 0 : 1.6);
    h0x = shX + 18 - w * 1.8;
    h0y = shY + 14;
  } else if (pose === "carry") {
    h1x = shX + 15;
    h1y = shY + 17 + bob * 0.5;
    h0x = shX + 12;
    h0y = shY + 18 + bob * 0.5;
  } else if (pose === "celebrate") {
    const w = calm ? 0 : Math.sin(p.t * 12.8) * 3;
    h1x = shX + 21 + w;
    h1y = shY - 19;
    h0x = shX - 17 + w;
    h0y = shY - 22;
  } else if (pose === "worry") {
    h1x = headX + 13;
    h1y = headY + 12;
    h0x = headX - 3;
    h0y = headY + 13;
  } else if (dash) {
    h0x = shX - 18;
    h0y = shY + 10;
    h1x = shX - 13;
    h1y = shY + 17;
  } else if (!ground) {
    const up = Math.max(-1, Math.min(1, -p.vy / 8));
    h0x = shX - 15;
    h0y = shY + 6 + up * 8;
    h1x = shX + 14;
    h1y = shY + 2 - up * 10;
  } else if (run > 0.05) {
    const w = Math.max(-1, Math.min(1, FOOT_A.x / (18 * s)));
    h1x += (w * 17 + 4) * run;
    h1y += (-11 - w * 5) * run;
    h0x += (-w * 17 + 4) * run;
    h0y += (-11 + w * 5) * run;
  } else if (busy && biz === 1) {
    h1x = headX + 1; // tugs the scarf straight
    h1y = headY + 19 + Math.sin(p.t * 9) * 1.2;
  } else if (busy && biz === 3) {
    h1x = shX + 13; // reads the gauge on the wrist
    h1y = shY + 14;
    h0x = shX + 9;
    h0y = shY + 17;
  }
  const hk = k(p.hand ? 22 : pose || !ground ? 17 : 26);
  R.hx[0] += (h0x - R.hx[0]) * hk;
  R.hy[0] += (h0y - R.hy[0]) * hk;
  R.hx[1] += (h1x - R.hx[1]) * hk;
  R.hy[1] += (h1y - R.hy[1]) * hk;

  // Head and eyes go to what matters.
  let gx = 0.25;
  let gy = 0;
  if (p.look) {
    const dx = (p.look.x - p.x) * face;
    const dy = p.look.y - (p.y + headY * s);
    const d = Math.hypot(dx, dy) || 1;
    gx = dx / d;
    gy = dy / d;
  } else if (busy && biz === 0) gx = bizT < 0.28 ? -1 : 1;
  else if (busy && biz === 3) gy = 0.9;
  else if (pose === "operate") gy = 0.35;
  R.gx += (gx - R.gx) * k(9);
  R.gy += (gy - R.gy) * k(9);
  const tilt =
    R.tilt.step((mood === "worried" ? 0.13 : 0) + R.gy * 0.2 + (busy && biz === 2 ? Math.sin(p.t * 1.7) * 0.12 : 0), dt) - lean * 0.45;

  const turn = calm || jumped ? face : R.turn.step(face, dt);
  if (calm) R.turn.set(face);
  const flip = Math.abs(turn) < 0.22 ? (turn < 0 ? -0.22 : 0.22) : Math.max(-1.06, Math.min(1.06, turn));
  const L = flip > 0 ? 1 : 0;
  const side = L ? 1 : -1;
  const b = R.bake;
  const q = R.q;

  hero.x = p.x;
  hero.y = p.y;
  hero.face = face;
  hero.s = s;
  hero.t = p.t;

  // Scarf tails hang from the back of the neck, in the world, so they trail for real.
  const nx = p.x + flip * s * (headX - 7);
  const ny = p.y + s * (headY + 15);
  if (calm) {
    R.cord.reset(nx, ny, -0.42 * face, 0.9);
    R.cord2.reset(nx, ny, -0.2 * face, 0.97);
  } else {
    const gust = Math.sin(p.t * 1.9) * 130 + Math.sin(p.t * 5.1) * 90;
    R.cord.step(nx, ny, -face * (60 + run * 420) + gust * (0.35 + run), 900 - run * 420, dt);
    R.cord2.step(nx, ny + 1, -face * (30 + run * 300) + gust * 0.4, 980 - run * 300, dt);
  }
  ribbon(ctx, R.cord2, 5.4 * s, "#a8691a", "#c98a1f");
  ribbon(ctx, R.cord, 6.8 * s, "#a8691a", PAL.gold);

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(flip * s, s);
  // Far arm.
  arm(ctx, b, q, L, side, "B", shX - 2.4, shY + 2.4, R.hx[0], R.hy[0]);
  // Legs.
  leg(ctx, b, q, L, side, "B", hipX - 1.8, hipY, ax, ay, ap);
  leg(ctx, b, q, L, side, "", hipX + 2, hipY, bx, by, bp);
  part(ctx, b.get(KEYS.torso[L], 36, 48, (g) => jacket(g, side), q), 17, 34, hipX, hipY, lean);
  part(ctx, b.get(KEYS.head[L], 44, 44, (g) => wrenHead(g, side), q), 23, 25, headX, headY, tilt + lean * 0.6);
  // Face, live.
  ctx.save();
  ctx.translate(headX, headY);
  ctx.rotate(tilt + lean * 0.6);
  wrenFace(ctx, R.gx * 1.5, R.gy * 1.3, calm ? 1 : blinkAt(p.t, 0.37), mood || (pose === "celebrate" ? "glad" : pose === "operate" ? "focused" : ""), t);
  ctx.restore();
  part(ctx, b.get(KEYS.wrap[L], 29, 18, (g) => scarfWrap(g, side), q), 14, 9, headX - 1.4, headY + 15.4, lean);
  arm(ctx, b, q, L, side, "", shX + 1.6, shY + 3, R.hx[1], R.hy[1]);
  ctx.restore();
}

function arm(ctx, b, q, L, side, far, ax, ay, hx, hy) {
  const tone = far ? darken2 : W_JACKET;
  ik2(J, ax, ay, hx, hy, 15, 14.4, 1);
  const { jx, jy, ex, ey } = J;
  bone(ctx, limbSprite(b, KEYS[far ? "upperB" : "upper"][L], 15, 5, 4.1, tone, side, q), 5, ax, ay, jx, jy);
  bone(ctx, limbSprite(b, KEYS[far ? "foreB" : "fore"][L], 14, 4.2, 3.5, tone, side, q, PAL.teal), 4.2, jx, jy, ex, ey);
  part(ctx, b.get(KEYS.glove[L], 12, 12, (g) => glove(g, "#c98a4a", side), q), 6, 5, ex, ey, Math.atan2(ey - jy, ex - jx) - Math.PI / 2);
}
const darken2 = "#1d4a61";
const darkPants = "#372c20";

function leg(ctx, b, q, L, side, far, ax, ay, fx, fy, pitch) {
  const tone = far ? darkPants : W_PANTS;
  // The ankle rides above the sole and swings with the foot's pitch.
  const anx = fx - Math.sin(pitch) * 5;
  const any = -fy - 9 * Math.cos(pitch * 0.6);
  ik2(J, ax, ay, anx, any, 17.4, 17, -1);
  const { jx, jy, ex, ey } = J;
  bone(ctx, limbSprite(b, KEYS[far ? "thighB" : "thigh"][L], 17.4, 6.2, 5, tone, side, q), 6.2, ax, ay, jx, jy);
  bone(ctx, limbSprite(b, KEYS[far ? "shinB" : "shin"][L], 17, 5, 4, tone, side, q), 5, jx, jy, ex, ey);
  part(ctx, b.get(KEYS.boot[L], 24, 15, (g) => boot(g, W_BOOT, PAL.cream, side), q), 9, 5.6, ex, ey, pitch);
}

function ribbon(ctx, c, w, dark, lit) {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (let pass = 0; pass < 2; pass++) {
    ctx.strokeStyle = pass ? lit : dark;
    ctx.lineWidth = pass ? w * 0.66 : w;
    const o = pass ? -w * 0.1 : 0;
    ctx.beginPath();
    ctx.moveTo(c.x[0], c.y[0] + o);
    for (let i = 1; i < c.n - 1; i++)
      ctx.quadraticCurveTo(c.x[i], c.y[i] + o, (c.x[i] + c.x[i + 1]) / 2, (c.y[i] + c.y[i + 1]) / 2 + o);
    ctx.lineTo(c.x[c.n - 1], c.y[c.n - 1] + o);
    ctx.stroke();
  }
}

function wrenFace(ctx, gx, gy, blink, mood, t) {
  ctx.lineCap = "round";
  const glad = mood === "glad";
  const wor = mood === "worried";
  for (let i = 0; i < 2; i++) {
    const x = (i ? 10.2 : 3) + gx;
    const y = 0.6 + gy;
    if (glad) {
      ctx.strokeStyle = "#24130c";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y + 1, 2.2, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
      continue;
    }
    const r = i ? 1.95 : 2.2;
    const tall = (wor ? 3.3 : mood === "focused" ? 2.2 : 2.9) * blink;
    ctx.fillStyle = "#fffaf0";
    ctx.beginPath();
    ctx.ellipse(x, y, r + 0.9, tall + 0.7 * blink, 0, 0, 7);
    ctx.fill();
    ctx.fillStyle = "#24130c";
    ctx.beginPath();
    ctx.ellipse(x + gx * 0.5, y + gy * 0.4, r * (wor ? 0.72 : 0.92), tall * (wor ? 0.72 : 0.94), 0, 0, 7);
    ctx.fill();
    if (blink > 0.4) {
      ctx.fillStyle = "#fffaf0";
      ctx.beginPath();
      ctx.arc(x + gx * 0.5 - 0.6, y - 1.1, 0.75, 0, 7);
      ctx.fill();
    }
  }
  ctx.strokeStyle = "#33190f";
  ctx.lineWidth = 1.4;
  const lift = glad ? -5.4 : wor ? -5.2 : -4.6;
  const slope = wor ? -1.5 : mood === "focused" ? 1 : 0;
  ctx.beginPath();
  ctx.moveTo(0.6 + gx * 0.6, lift - slope * -1 + gy * 0.5);
  ctx.lineTo(5 + gx * 0.6, lift + slope + gy * 0.5);
  ctx.moveTo(8.8 + gx * 0.6, lift + slope + gy * 0.5);
  ctx.lineTo(12 + gx * 0.6, lift - slope * -1 + gy * 0.5);
  ctx.stroke();
  const mx = 7.2 + gx * 0.5;
  if (glad) {
    ctx.fillStyle = "#5a1f16";
    ctx.beginPath();
    ctx.arc(mx, 5.4, 3.3, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = "#fffaf0";
    ctx.fillRect(mx - 2.5, 5.4, 5, 1);
  } else {
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    if (wor) {
      ctx.moveTo(mx - 2.6, 7.6);
      ctx.quadraticCurveTo(mx - 1.2, 5.6, mx, 7);
      ctx.quadraticCurveTo(mx + 1.2, 8.2, mx + 2.4, 6.4);
    } else if (mood === "focused") {
      ctx.moveTo(mx - 1.6, 7);
      ctx.lineTo(mx + 1.8, 6.6);
    } else ctx.arc(mx, 4.8, 2.7, 0.5, 2.4);
    ctx.stroke();
  }
  if (wor && t >= 0) {
    ctx.fillStyle = "#bfe9ee";
    ctx.beginPath();
    ctx.ellipse(-2.6, -3 + ((t * 5) % 6), 1.1, 1.7, 0, 0, 7);
    ctx.fill();
  }
}

/* ---------- Ori ---------- */
export const MOOD_LIGHT = {
  curious: PAL.tealGlow,
  confused: PAL.warn,
  surprised: PAL.gold,
  focused: "#4fd0c8",
  thinking: PAL.muted,
  eureka: PAL.gold,
  celebrate: PAL.ok,
  worried: "#f09a72",
};

function oriShell(g) {
  // Centre at (32, 34).
  g.fillStyle = "#6f8a78";
  for (const x of [5, 53]) {
    rr(g, x, 26, 6, 15, 3);
    g.fill();
  }
  const trace = (c) => {
    c.beginPath();
    c.moveTo(32, 12);
    c.bezierCurveTo(50, 12, 56, 20, 56, 33);
    c.bezierCurveTo(56, 47, 47, 55, 32, 55);
    c.bezierCurveTo(17, 55, 8, 47, 8, 33);
    c.bezierCurveTo(8, 20, 14, 12, 32, 12);
    c.closePath();
  };
  paint(g, "enamel", trace, 8, 12, 48, 43, { tone: "#efe4c8", seed: 5, wear: 0.4, edge: 2.4 });
  g.save();
  trace(g);
  g.clip();
  const s = g.createLinearGradient(0, 44, 0, 55);
  s.addColorStop(0, "#a9c6a6");
  s.addColorStop(1, "#4f7259");
  g.fillStyle = s;
  g.beginPath();
  g.moveTo(4, 45);
  g.quadraticCurveTo(32, 51, 60, 45);
  g.lineTo(60, 60);
  g.lineTo(4, 60);
  g.fill();
  g.strokeStyle = "rgba(4,20,28,.35)";
  g.lineWidth = 0.8;
  g.beginPath();
  g.moveTo(4, 45);
  g.quadraticCurveTo(32, 51, 60, 45);
  g.stroke();
  g.restore();
  rivet(g, 13.4, 40, 1.4, "#c9932f");
  rivet(g, 50.6, 40, 1.4, "#c9932f");
  // Screen.
  g.fillStyle = "#2a3f3a";
  rr(g, 13, 17, 38, 24, 11);
  g.fill();
  const d = g.createLinearGradient(0, 18, 0, 41);
  d.addColorStop(0, "#07222d");
  d.addColorStop(1, "#0d3a45");
  g.fillStyle = d;
  rr(g, 14.6, 18.6, 34.8, 20.8, 9.4);
  g.fill();
  g.strokeStyle = "rgba(111,227,216,.35)";
  g.lineWidth = 1;
  g.stroke();
  g.fillStyle = "rgba(255,255,255,.13)";
  g.beginPath();
  g.moveTo(18, 20.4);
  g.lineTo(34, 19.6);
  g.lineTo(25, 29);
  g.lineTo(16.6, 31);
  g.quadraticCurveTo(15.6, 22, 18, 20.4);
  g.fill();
}

class OriRig {
  constructor() {
    this.bake = new Baker();
    this.t = -1;
    this.x = 0;
    this.y = 0;
    this.sx = new Spring(46, 11);
    this.sy = new Spring(60, 11);
    this.ant = new Spring(150, 7);
    this.tilt = new Spring(60, 9);
    this.light = "";
  }
}
let ori = null;

export function drawOri(ctx, p) {
  if (!ori) ori = new OriRig();
  const O = ori;
  const s = p.scale || 0.98;
  const calm = motion.calm;
  const t = calm ? 0.4 : p.t;
  const mood = MOOD_LIGHT[p.mood] ? p.mood : "curious";
  let x = p.x;
  let y = p.y;
  // The bigger hero needs room: keep to the trailing shoulder, never over the face.
  if (hero.t === p.t && !p.free && Math.abs(p.x - hero.x) < 62 && Math.abs(p.y - (hero.y - 60 * hero.s)) < 80 * hero.s + 30) {
    x = hero.x - hero.face * (46 * hero.s + 20 * s);
    y = hero.y - 96 * hero.s - 4;
  }
  const jumped = O.t < 0 || p.t < O.t || p.t - O.t > 0.6 || Math.abs(x - O.sx.x) > 260 || Math.abs(y - O.sy.x) > 260;
  const dt = jumped ? 0 : Math.min(0.05, p.t - O.t);
  O.t = p.t;
  const px = O.sx.x;
  if (jumped || calm) {
    O.sx.set(x);
    O.sy.set(y);
    O.tilt.set(0);
  } else {
    O.sx.step(x, dt);
    O.sy.step(y, dt);
  }
  const vx = dt > 0 ? (O.sx.x - px) / dt : 0;
  const hop = mood === "celebrate" && !calm ? Math.abs(Math.sin(p.t * 7)) * 9 : 0;
  const hover = calm ? 0 : Math.sin(p.t * 2.2) * 3.2 - hop;
  const want =
    vx * 0.0016 +
    (calm ? 0 : mood === "confused" ? Math.sin(p.t * 1.6) * 0.2 : mood === "curious" ? 0.07 * p.face : mood === "worried" ? Math.sin(p.t * 21) * 0.035 : 0);
  const tilt = calm ? 0 : O.tilt.step(want, dt);
  const color = MOOD_LIGHT[mood];
  ctx.save();
  ctx.translate(O.sx.x, O.sy.x + hover);
  if (!motion.low) glow(ctx, 0, 27 * s, 24 * s, color, 0.5);
  ctx.rotate(tilt);
  ctx.scale(s, s);
  // Thruster.
  ctx.fillStyle = "#4b6a5a";
  ctx.beginPath();
  ctx.ellipse(0, 20.5, 9, 4, 0, 0, 7);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.ellipse(0, 22.4, 5.4 + (calm ? 0 : Math.sin(p.t * 23) * 0.8), 2, 0, 0, 7);
  ctx.fill();
  ctx.globalAlpha = 1;
  // Antenna whips with the movement.
  const whip = calm ? 0 : O.ant.step(-vx * 0.035 + Math.sin(p.t * 3) * 1.2, dt);
  ctx.strokeStyle = "#6f8a78";
  ctx.lineWidth = 2.4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, -21);
  ctx.quadraticCurveTo(0, -29, whip, -34);
  ctx.stroke();
  const big = mood === "eureka";
  if (!motion.low) glow(ctx, whip, -35, big ? 26 : 13, color, big ? 0.8 : 0.55);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(whip, -35, big ? 4.6 : 3.3, 0, 7);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,.7)";
  ctx.beginPath();
  ctx.arc(whip - 1, -36, 1.1, 0, 7);
  ctx.fill();
  const shell = O.bake.get("shell", 64, 64, oriShell, 1.7);
  ctx.drawImage(shell.img, -32, -34, 64, 64);
  oriEyes(ctx, mood, color, p.face * 2.4, calm ? 1 : blinkAt(p.t, 0.12), t);
  // Two little mitts, each with something to say.
  const up = mood === "celebrate" || mood === "eureka" ? -13 : mood === "worried" ? -4 : mood === "thinking" ? (0) : 6;
  for (let i = 0; i < 2; i++) {
    const d = i ? 1 : -1;
    const w = calm ? 0 : Math.sin(p.t * (up < -8 ? 13 : 2.6) + i * 2) * (up < -8 ? 3 : 1.4);
    const mx = mood === "worried" ? d * 13 : mood === "thinking" && i ? 9 : d * 27;
    const my = mood === "thinking" && i ? 9 : up + 8 + w;
    ctx.fillStyle = "#48685a";
    ctx.beginPath();
    ctx.ellipse(mx + 0.6, my + 1, 5, 4.7, 0, 0, 7);
    ctx.fill();
    ctx.fillStyle = "#c3d8bd";
    ctx.beginPath();
    ctx.ellipse(mx - 0.4, my - 0.4, 4.3, 3.9, 0, 0, 7);
    ctx.fill();
  }
  if (p.talk) {
    ctx.fillStyle = color;
    const w = 9 * (calm ? 0.7 : 0.35 + Math.abs(Math.sin(p.t * 16)) * 0.65);
    rr(ctx, -w / 2, 2.4, w, 1.8, 0.9);
    ctx.fill();
  }
  ctx.restore();
}

function oriEyes(ctx, mood, color, look, blink, t) {
  ctx.strokeStyle = ctx.fillStyle = color;
  ctx.lineWidth = 2.6;
  ctx.lineCap = "round";
  const y = -5.6;
  for (let i = 0; i < 2; i++) {
    const x = (i ? 7.4 : -7.4) + look;
    ctx.beginPath();
    switch (mood) {
      case "eureka":
      case "celebrate":
        ctx.arc(x, y + 2, 4, Math.PI * 1.08, Math.PI * 1.92);
        ctx.stroke();
        break;
      case "thinking":
        for (let k = 0; k < 3 && !i; k++) {
          ctx.globalAlpha = Math.floor(t * 3) % 3 === k ? 1 : 0.35;
          ctx.beginPath();
          ctx.arc(-7 + k * 7, y, 2.2, 0, 7);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        break;
      default: {
        const r = mood === "surprised" ? 4.8 : mood === "confused" ? (i ? 4.6 : 3) : 3.7;
        const tall = (mood === "focused" ? 0.42 : 1.18) * blink;
        ctx.ellipse(x, y, r, r * tall, 0, 0, 7);
        ctx.fill();
        if (tall > 0.6) {
          ctx.fillStyle = "rgba(255,255,255,.85)";
          ctx.beginPath();
          ctx.arc(x - 1.2, y - 1.6, 1.1, 0, 7);
          ctx.fill();
          ctx.fillStyle = color;
        }
        if (mood === "worried") {
          const d = i ? 1 : -1;
          ctx.beginPath();
          ctx.moveTo(x + d * 4, y - 5);
          ctx.lineTo(x - d * 2.6, y - 7.4);
          ctx.stroke();
        }
      }
    }
  }
}

/* ---------- side characters ---------- */
/**
 * Someone with a body, a face and a habit, seen from the front, standing behind a
 * counter, a window or a fence.
 *   const nana = new Person({ skin: "#8d5a3a", coat: "#c7643f", hair: "scarf", hairTone: "#1fa6a2", glasses: true, build: 1.1 });
 *   nana.draw(ctx, { x, y, t, mood: "wait" | "glad" | "sad" | "gasp" | "eat", look: {x, y}, scale })
 * y is the line they stand behind (their hips); hands rest on it.
 * @typedef {{skin: string, coat: string, hair: "curls"|"bun"|"short"|"long"|"scarf"|"cap"|"beanie", hairTone: string,
 *   trim?: string, stripes?: boolean, beard?: boolean, glasses?: boolean, build?: number, seed?: number, habit?: "tap"|"sway"|"peek"}} Look
 */
export class Person {
  constructor(/** @type {Look} */ look) {
    this.o = { trim: PAL.cream, build: 1, seed: 1, habit: "sway", ...look };
    this.bake = new Baker();
    this.t = -1;
    this.lift = new Spring(150, 12);
    this.gx = 0;
    this.gy = 0;
    this.hx = new Float64Array(2);
    this.hy = new Float64Array(2);
  }

  draw(ctx, p) {
    const o = this.o;
    const calm = motion.calm;
    const dt = this.t < 0 || p.t < this.t || p.t - this.t > 0.6 ? 0 : Math.min(0.05, p.t - this.t);
    const first = dt === 0;
    this.t = p.t;
    const s = p.scale || 1;
    const mood = p.mood || "wait";
    const beat = p.t + o.seed * 1.7;
    const glad = mood === "glad" || mood === "eat";
    const hop = glad && !calm ? Math.abs(Math.sin(beat * 6)) * 7 : 0;
    const rise = this.lift.step(mood === "gasp" ? -7 : mood === "sad" ? 6 : 0, calm ? 0.5 : dt);
    const sway = calm ? 0 : Math.sin(beat * (o.habit === "sway" ? 1.3 : 0.8)) * (o.habit === "sway" ? 2.6 : 1);
    const breathe = calm ? 0 : Math.sin(beat * 2) * 0.8;
    const by = rise + breathe - hop;
    const w = o.build;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(s, s);
    const torso = this.bake.get("torso", 64, 60, (g) => personTorso(g, o), s);
    ctx.drawImage(torso.img, -32 * w + sway * 0.5, -50 + by, 64 * w, 62);
    // Hands: resting, tapping, up, or holding what they were given.
    for (let i = 0; i < 2; i++) {
      const d = i ? 1 : -1;
      let hx = d * 19 * w;
      let hy = -2;
      if (p.hold) {
        hx = d * 13;
        hy = -14 - (mood === "eat" && !calm ? Math.abs(Math.sin(beat * 4)) * 5 : 0);
      } else if (glad) {
        hx = d * 25 * w;
        hy = -62;
      } else if (mood === "sad") {
        hx = d * 9;
        hy = -30; // both hands to the cheeks
      } else if (mood === "gasp") {
        hx = d * 22;
        hy = -30;
      } else if (o.habit === "tap" && i && !calm) hy = -2 - Math.max(0, Math.sin(beat * 8)) * 3;
      const k = first ? 1 : ease(14, dt);
      this.hx[i] += (hx - this.hx[i]) * k;
      this.hy[i] += (hy - this.hy[i]) * k;
      const ax = d * 14.5 * w + sway * 0.6;
      const ay = -37 + by;
      ik2(J, ax, ay, this.hx[i], this.hy[i], 19, 18, this.hy[i] < ay ? d : -d);
      const { jx, jy, ex, ey } = J;
      bone(ctx, limbSprite(this.bake, i ? "u1" : "u0", 19, 6, 5, o.coat, 1, s), 6, ax, ay, jx, jy);
      bone(ctx, limbSprite(this.bake, i ? "f1" : "f0", 17, 5, 4.2, o.coat, 1, s, o.trim), 5, jx, jy, ex, ey);
      ctx.fillStyle = darken2skin(this, o.skin);
      ctx.beginPath();
      ctx.ellipse(ex, ey, 4.6, 4.2, 0, 0, 7);
      ctx.fill();
      ctx.fillStyle = o.skin;
      ctx.beginPath();
      ctx.ellipse(ex - 0.6, ey - 0.7, 3.8, 3.3, 0, 0, 7);
      ctx.fill();
    }
    const hy = -65 + by * 1.25;
    const nod = calm ? 0 : mood === "sad" ? 0.1 : Math.sin(beat * 0.9) * 0.05 + (glad ? Math.sin(beat * 6) * 0.08 : 0);
    ctx.translate(sway, hy);
    ctx.rotate(nod);
    const head = this.bake.get("head", 56, 60, (g) => personHead(g, o), s);
    ctx.drawImage(head.img, -28, -32, 56, 60);
    let gx = 0;
    let gy = 0.4;
    if (p.look) {
      const dx = p.look.x - p.x;
      const dy = p.look.y - (p.y + hy * s);
      const d = Math.hypot(dx, dy) || 1;
      gx = dx / d;
      gy = dy / d;
    } else if (!calm) gx = Math.sin(beat * 0.5) > 0.6 ? 1 : Math.sin(beat * 0.5) < -0.6 ? -1 : 0;
    const k = first ? 1 : ease(8, dt);
    this.gx += (gx - this.gx) * k;
    this.gy += (gy - this.gy) * k;
    personFace(ctx, o, mood, this.gx * 2.2, this.gy * 1.6, calm ? 1 : blinkAt(beat, 0.2), beat);
    ctx.restore();
  }
}
function darken2skin(who, skin) {
  if (!who.dark) who.dark = darken(skin, 0.35);
  return who.dark;
}

function personTorso(g, o) {
  const trace = (c) => {
    c.beginPath();
    c.moveTo(24, 6);
    c.quadraticCurveTo(32, 3, 40, 6);
    c.quadraticCurveTo(50, 9, 51.6, 22);
    c.lineTo(52, 60);
    c.lineTo(12, 60);
    c.lineTo(12.4, 22);
    c.quadraticCurveTo(14, 9, 24, 6);
    c.closePath();
  };
  paint(g, "cloth", trace, 12, 4, 40, 58, { tone: o.coat, fold: 20, edge: 2.4 });
  g.save();
  trace(g);
  g.clip();
  if (o.stripes) {
    g.fillStyle = alpha(o.trim, 0.72);
    for (let y = 16; y < 60; y += 9) g.fillRect(10, y, 44, 3.2);
  }
  g.fillStyle = darken(o.coat, 0.45);
  g.beginPath();
  g.moveTo(24, 4);
  g.lineTo(32, 17);
  g.lineTo(40, 4);
  g.fill();
  g.fillStyle = o.trim;
  g.beginPath();
  g.moveTo(26.6, 4);
  g.lineTo(32, 13);
  g.lineTo(37.4, 4);
  g.fill();
  g.fillStyle = darken(o.skin, 0.22);
  rr(g, 27.4, -2, 9.2, 11, 4);
  g.fill();
  g.restore();
  g.fillStyle = o.trim;
  for (const y of [24, 34, 44]) {
    g.beginPath();
    g.arc(32, y, 1.5, 0, 7);
    g.fill();
  }
}

function personHead(g, o) {
  const light = (tone, hi = 0.3, lo = 0.34) => {
    const s = g.createLinearGradient(12, 8, 46, 52);
    s.addColorStop(0, lighten(tone, hi));
    s.addColorStop(0.45, tone);
    s.addColorStop(1, darken(tone, lo));
    return s;
  };
  const hair = o.hairTone;
  g.fillStyle = light(hair);
  if (o.hair === "long") {
    rr(g, 10, 12, 36, 42, 16);
    g.fill();
  } else if (o.hair === "bun") {
    g.beginPath();
    g.arc(28, 7, 7, 0, 7);
    g.fill();
  } else if (o.hair === "curls") {
    const r = dice(o.seed + 3);
    for (let i = 0; i < 15; i++) {
      const a = Math.PI * (0.92 + (i / 14) * 1.16);
      g.beginPath();
      g.arc(28 + Math.cos(a) * 15.5, 27 + Math.sin(a) * 16, 6 + r() * 2.6, 0, 7);
      g.fill();
    }
  } else if (o.hair === "scarf") {
    g.beginPath();
    g.moveTo(28, 5);
    g.bezierCurveTo(50, 5, 49, 36, 43, 50);
    g.quadraticCurveTo(28, 60, 13, 50);
    g.bezierCurveTo(7, 36, 6, 5, 28, 5);
    g.fill();
  }
  // Ears, face.
  if (o.hair !== "scarf" && o.hair !== "long") {
    g.fillStyle = darken(o.skin, 0.16);
    g.beginPath();
    g.ellipse(12.6, 32, 3.4, 4.6, 0, 0, 7);
    g.ellipse(43.4, 32, 3.4, 4.6, 0, 0, 7);
    g.fill();
  }
  g.fillStyle = light(o.skin, 0.28, 0.26);
  g.beginPath();
  g.moveTo(28, 13);
  g.bezierCurveTo(43, 13, 43.6, 28, 42, 36);
  g.bezierCurveTo(40, 46, 34, 50, 28, 50);
  g.bezierCurveTo(22, 50, 16, 46, 14, 36);
  g.bezierCurveTo(12.4, 28, 13, 13, 28, 13);
  g.fill();
  g.fillStyle = "rgba(217,100,70,.3)";
  g.beginPath();
  g.ellipse(19, 38.4, 3.6, 2.4, 0, 0, 7);
  g.ellipse(37, 38.4, 3.6, 2.4, 0, 0, 7);
  g.fill();
  if (o.beard) {
    g.fillStyle = light(hair, 0.2, 0.3);
    g.beginPath();
    g.moveTo(13.6, 33);
    g.quadraticCurveTo(19, 40, 28, 38.4);
    g.quadraticCurveTo(37, 40, 42.4, 33);
    g.bezierCurveTo(43, 50, 34, 56, 28, 56);
    g.bezierCurveTo(22, 56, 13, 50, 13.6, 33);
    g.fill();
  }
  // Fringe or hat over the brow.
  g.fillStyle = light(hair);
  g.beginPath();
  if (o.hair === "cap") {
    g.moveTo(11, 25);
    g.bezierCurveTo(10, 6, 46, 6, 45, 25);
    g.closePath();
    g.fill();
    g.fillStyle = darken(hair, 0.3);
    g.beginPath();
    g.ellipse(28, 25, 20, 4.6, 0, 0, 7);
    g.fill();
    g.fillStyle = PAL.gold;
    g.beginPath();
    g.arc(28, 16, 3.4, 0, 7);
    g.fill();
  } else if (o.hair === "beanie") {
    g.moveTo(11, 24);
    g.bezierCurveTo(11, 4, 45, 4, 45, 24);
    g.closePath();
    g.fill();
    g.fillStyle = PAL.cream;
    rr(g, 9.6, 19, 36.8, 7.6, 3.6);
    g.fill();
    g.strokeStyle = "rgba(4,20,28,.2)";
    g.lineWidth = 0.9;
    for (let x = 13; x < 45; x += 4) {
      g.beginPath();
      g.moveTo(x, 20);
      g.lineTo(x, 26);
      g.stroke();
    }
    g.fillStyle = PAL.gold;
    g.beginPath();
    g.arc(28, 6, 5, 0, 7);
    g.fill();
  } else if (o.hair === "scarf") {
    g.moveTo(12, 30);
    g.bezierCurveTo(12, 10, 44, 10, 44, 30);
    g.bezierCurveTo(40, 17, 16, 17, 12, 30);
    g.fill();
  } else {
    g.moveTo(12.4, 30);
    g.bezierCurveTo(9, 8, 47, 6, 43.6, 30);
    g.quadraticCurveTo(42, 20, 33, 19);
    g.quadraticCurveTo(24, 24, 15.4, 21.6);
    g.quadraticCurveTo(13, 24, 12.4, 30);
    g.fill();
  }
  // Rim light from the truck behind the viewer.
  g.strokeStyle = "rgba(255,226,170,.4)";
  g.lineWidth = 1.2;
  g.beginPath();
  g.arc(28, 29, 18.6, Math.PI * 0.92, Math.PI * 1.45);
  g.stroke();
}

function personFace(ctx, o, mood, gx, gy, blink, t) {
  ctx.lineCap = "round";
  const glad = mood === "glad" || mood === "eat";
  for (let i = 0; i < 2; i++) {
    const d = i ? 1 : -1;
    const x = d * 6.4 + gx;
    const y = 0.4 + gy;
    ctx.fillStyle = ctx.strokeStyle = "#24130c";
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    if (glad) {
      ctx.arc(x, y + 1.4, 2.6, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
    } else {
      const r = mood === "gasp" ? 3 : 2.3;
      ctx.ellipse(x, y, r, r * 1.28 * blink, 0, 0, 7);
      ctx.fill();
      if (blink > 0.4) {
        ctx.fillStyle = "#fffaf0";
        ctx.beginPath();
        ctx.arc(x - 0.8, y - 1.1, 0.85, 0, 7);
        ctx.fill();
      }
    }
    ctx.strokeStyle = o.hair === "scarf" ? "#33190f" : o.hairTone;
    ctx.lineWidth = 1.7;
    const up = mood === "sad" ? 1.7 : 0;
    const high = mood === "gasp" ? -8.6 : glad ? -7 : -6.2;
    ctx.beginPath();
    ctx.moveTo(d * 9.6 + gx * 0.5, high + up + gy * 0.5);
    ctx.lineTo(d * 4 + gx * 0.5, high - up + gy * 0.5);
    ctx.stroke();
    if (o.glasses) {
      ctx.strokeStyle = PAL.gold;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(d * 6.6, 1, 5.1, 0, 7);
      if (i) {
        ctx.moveTo(-1.5, 0.4);
        ctx.lineTo(1.5, 0.4);
      }
      ctx.stroke();
    }
  }
  ctx.strokeStyle = darkLine;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(gx * 0.6, 4.4, 1.8, 0.4, 2.7);
  ctx.stroke();
  const mx = gx * 0.4;
  if (glad) {
    const open = mood === "eat" ? 2 + Math.abs(Math.sin(t * 9)) * 2 : 4.6;
    ctx.fillStyle = "#5a1f16";
    ctx.beginPath();
    ctx.ellipse(mx, 9, 4.6, open, 0, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = "#fffaf0";
    ctx.fillRect(mx - 3.4, 9, 6.8, 1.2);
  } else if (mood === "gasp") {
    ctx.fillStyle = "#5a1f16";
    ctx.beginPath();
    ctx.ellipse(mx, 11, 2.7, 3.6, 0, 0, 7);
    ctx.fill();
  } else {
    ctx.strokeStyle = "#5a1f16";
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    if (mood === "sad") ctx.arc(mx, 14.4, 4, Math.PI * 1.18, Math.PI * 1.82);
    else ctx.arc(mx, 7, 4, 0.6, 2.54);
    ctx.stroke();
  }
}
const darkLine = "rgba(70,30,16,.55)";

export { contact, mix };
