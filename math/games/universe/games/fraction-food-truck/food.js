// The food and the machine that portions it. The picture is the arithmetic: the
// level in the vessel falls by exactly what lands in each bowl, a pizza portion is
// a sector of that many pans, and an amount that is short is drawn short.

import { rr } from "../../runtime/art.js";
import { ease, inCubic, inOut, lerp, outBack, span } from "../../runtime/feel.js";
import { glow } from "../../runtime/light.js";
import { put } from "../../runtime/materials.js";
import { motion } from "../../runtime/cast.js";
import { BOWL, bowlFront, broth, COUNTER_Y, hotCase, pie, plateDish, TANK, tankBack, tankFront } from "./truck.js";

const val = (f) => f.n / f.d;
const SURF = { soup: "#ffb06a", cake: "#fff0cc", lemon: "#fff3a6", sauce: "#c4dc8c" };
const STREAM = { soup: "#e8763c", cake: "#f3d8a4", lemon: "#f7d451", sauce: "#7fa648" };
export const LAND = { pizza: 0.72 };
export const RAIL_Y = 196;

/**
 * Where serving i of n stands: one row up to six, two checkered rows up to sixteen. The
 * whole set is 256 units wide, so a phone shows every serving and the vessel at once.
 */
export const SPOT = { x: 0, y: 0, k: 1 };
const MID = 920;
const SPAN = 256;
export function spot(i, n) {
  const two = n > 6;
  const back = two ? Math.ceil(n / 2) : 0;
  const row = two && i < back;
  const count = two ? back : n;
  const at = two && !row ? i - back : i;
  const per = count > 1 ? Math.min(74, SPAN / (count - (two ? 0.5 : 1))) : 0;
  SPOT.x = MID - ((count - (two ? 0.5 : 1)) / 2) * per + (at + (two && !row ? 0.5 : 0)) * per;
  SPOT.y = COUNTER_Y + (two ? (row ? -4 : 14) : 11);
  SPOT.k = Math.min(1, count > 1 ? per / 56 : 1) * (two ? (row ? 0.82 : 0.92) : 1);
  return SPOT;
}

/**
 * What the counter shows at this instant, read from the world.
 * from: how much food had left the batch; got(i): how much is in bowl i; u: progress of the one in hand.
 */
export const NOW = { i: 0, u: 0, poured: 0, active: false, n: 0 };
export function readServing(w, food) {
  const s = w.serving;
  NOW.active = !!s;
  if (!s) return NOW;
  const n = s.got.length;
  const i = Math.floor(s.t / s.tk);
  NOW.n = n;
  NOW.i = i;
  NOW.u = (s.t % s.tk) / s.tk;
  NOW.poured = i < n ? (food === "pizza" ? inOut(span(NOW.u, 0.2, 0.3)) : inOut(span(NOW.u, 0.3, 0.92))) : 1;
  return NOW;
}
/** Food in bowl i right now, as a number of the batch's units. */
export function inBowl(shown, i, food) {
  if (!NOW.active || i < NOW.i) return val(shown.got[i]);
  if (i > NOW.i) return 0;
  return food === "pizza" ? (NOW.u > LAND.pizza ? val(shown.got[i]) : 0) : val(shown.got[i]) * NOW.poured;
}

/* ---------- the batch ---------- */
export function drawTank(ctx, food, level, total, t, o) {
  const T = TANK;
  put(ctx, tankBack(), T.x - 39, 80);
  const h = T.h * Math.max(0, Math.min(1, level / total));
  const y = T.y + T.h - h;
  if (h > 0.4) {
    const b = broth(food);
    const k = b.img.height / T.h;
    ctx.drawImage(b.img, 0, (T.h - h) * k, b.img.width, h * k, T.x + 2, y, T.w - 4, h);
    // The surface: a lit skin that rocks when the machine runs.
    const slop = motion.calm ? 0 : o.slosh;
    ctx.fillStyle = SURF[food];
    ctx.beginPath();
    ctx.moveTo(T.x + 2, y + 3);
    for (let i = 0; i <= 8; i++) {
      const x = T.x + 2 + ((T.w - 4) * i) / 8;
      ctx.lineTo(x, y + Math.sin(t * 5 + i * 0.9) * (0.6 + slop) * (motion.calm ? 0 : 1) + (i - 4) * slop * 0.5 * Math.sin(t * 9));
    }
    ctx.lineTo(T.x + T.w - 2, y + 3.4);
    ctx.fill();
    if (!motion.calm)
      for (let i = 0; i < 5; i++) {
        const u = (t * (0.24 + i * 0.05) + i * 0.37) % 1;
        const by = T.y + T.h - 4 - u * (h - 8);
        if (h < 18) break;
        ctx.fillStyle = "rgba(255,236,196,.55)";
        ctx.beginPath();
        ctx.arc(T.x + 18 + i * 19 + Math.sin(u * 9 + i) * 3, by, 1.4 + i * 0.4, 0, 7);
        ctx.fill();
      }
    if (!motion.low && !motion.plain) glow(ctx, T.x + T.w / 2, y + h / 2, 92, "rgba(255,150,80,.34)", 0.8);
  }
  put(ctx, tankFront(), T.x - 39, 80);
  // Lid: it jumps when there is food left and nowhere for it to go.
  const lift = motion.calm ? (o.rattle ? 7 : 0) : o.rattle * (3 + Math.abs(Math.sin(t * 17)) * 9);
  const tip = motion.calm ? 0 : o.rattle * Math.sin(t * 23) * 0.09;
  ctx.save();
  ctx.translate(T.x + T.w / 2, T.y - 20 - lift);
  ctx.rotate(tip);
  ctx.fillStyle = "#8a4a2a";
  ctx.beginPath();
  ctx.ellipse(0, 0, 52, 9, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = "#dd9560";
  ctx.beginPath();
  ctx.ellipse(-6, -1.6, 40, 5.6, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = "#c9932f";
  ctx.beginPath();
  ctx.arc(0, -11, 5, 0, 7);
  ctx.fill();
  ctx.restore();
}

/** Gauge: whole numbers only. A mark for every portion would count the servings out. */
export function gauge(ctx, total, x, y, h, fonts) {
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  ctx.font = fonts;
  const by = total > 6 ? 2 : 1;
  for (let m = 0; m <= total + 1e-9; m += by) {
    const yy = y + h - (h * m) / total;
    ctx.fillStyle = "rgba(4,20,28,.7)";
    ctx.fillRect(x - 11, yy - 0.4, 13, 3);
    ctx.fillStyle = "#ffd98a";
    ctx.fillRect(x - 11, yy - 1.4, 13, 2.4);
    ctx.fillStyle = "rgba(4,20,28,.75)";
    ctx.fillText(DIGIT[m], x - 14.4, yy + 1.8);
    ctx.fillStyle = "#ffe9bd";
    ctx.fillText(DIGIT[m], x - 15, yy + 0.6);
  }
}
const DIGIT = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"];

/** The cooler's own marks: its equal parts, and the line it is full to. Never a number of cups. */
export function partMarks(ctx, d, T) {
  for (let m = 0; m <= d; m++) {
    const y = T.y + T.h - (T.h * m) / d;
    ctx.fillStyle = "rgba(4,20,28,.6)";
    ctx.fillRect(T.x - 14, y - 0.4, T.w * 0.34 + 14, 3.4);
    ctx.fillStyle = m === d ? "#6fe3d8" : "#ffd98a";
    ctx.fillRect(T.x - 14, y - 1.4, T.w * 0.34 + 14, 2.6);
  }
}

/** A sector of a pan: `amount` pans, any size (more than one pan stacks). */
export function slicePie(ctx, cx, cy, r, amount, sy = 1, rot = 0) {
  const p = pie();
  let left = amount;
  for (let layer = 0; left > 1e-6 && layer < 6; layer++) {
    const f = Math.min(1, left);
    left -= f;
    ctx.save();
    ctx.translate(cx, cy - layer * 5);
    ctx.scale(1, sy);
    ctx.rotate(rot);
    if (f < 0.999) {
      const a = f * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r * 1.05, -Math.PI / 2, -Math.PI / 2 + a);
      ctx.closePath();
      // The cut edge has thickness and a crumb.
      ctx.save();
      ctx.translate(0, r * 0.09);
      ctx.fillStyle = "#8f4f22";
      ctx.fill();
      ctx.restore();
      ctx.clip();
    }
    ctx.drawImage(p.img, -r * 1.08, -r * 1.08, r * 2.16, r * 2.16);
    ctx.restore();
  }
}

const PIES = [[-34, -36], [34, -36], [-34, 40], [34, 40]];
export function drawCase(ctx, level, t, o) {
  put(ctx, hotCase(), TANK.x - 39, 80);
  const cx = TANK.x + 52;
  const cy = TANK.y + 66;
  const shake = motion.calm ? 0 : o.rattle * Math.sin(t * 31) * 1.6;
  for (let i = 0; i < 4; i++) {
    const a = Math.max(0, Math.min(1, level - i));
    ctx.strokeStyle = "rgba(255,206,130,.28)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx + PIES[i][0], cy + PIES[i][1], 31, 0, 7);
    ctx.stroke();
    if (a > 0.001) slicePie(ctx, cx + PIES[i][0] + shake, cy + PIES[i][1] - Math.abs(shake), 31, a);
  }
  if (!motion.low && !motion.plain) glow(ctx, cx, cy - 66, 110, "rgba(255,190,100,.5)", 0.6 + (motion.calm ? 0 : Math.sin(t * 3) * 0.05));
}

/* ---------- the servings ---------- */
/**
 * One serving. `amount` is what is in it and `full` what a whole portion is, in
 * the batch's units; the level (or the sector) is their true proportion.
 */
export function serving(ctx, food, x, y, k, amount, full, short, t) {
  const frac = amount / full;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.fillStyle = "rgba(2,13,18,.34)";
  ctx.beginPath();
  ctx.ellipse(5, 1, 30, 5.6, 0, 0, 7);
  ctx.fill();
  if (food === "pizza") {
    put(ctx, plateDish(), -40, -30);
    // Where a whole portion would reach.
    ctx.save();
    ctx.translate(0, -7);
    ctx.scale(1, 0.5);
    if (frac < 0.999) {
      const f = Math.min(1, full);
      ctx.strokeStyle = short ? "#e0603a" : "rgba(168,79,49,.6)";
      ctx.lineWidth = short ? 3 : 2;
      ctx.setLineDash(DASH);
      ctx.beginPath();
      if (f < 0.999) ctx.moveTo(0, 0);
      ctx.arc(0, 0, 27, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2);
      if (f < 0.999) ctx.closePath();
      ctx.stroke();
      ctx.setLineDash(NONE);
    }
    ctx.restore();
    if (amount > 0) slicePie(ctx, 0, -9, 27, amount, 0.5);
  } else {
    // Over its line it is full to the brim, with a dome on top, and runs down the glass.
    const over = frac > 1.001;
    const h = over ? BOWL.h * lerp(0.9, 1, Math.min(1, (frac - 1) * 3)) : BOWL.h * 0.84 * frac;
    if (h > 0.3) {
      const b = broth(food);
      const kk = b.img.height / b.h;
      ctx.drawImage(b.img, 8 * kk, 34 * kk, 88 * kk, h * 2 * kk, -21, -1.5 - h, 42, h);
      ctx.fillStyle = SURF[food];
      ctx.beginPath();
      ctx.ellipse(0, -1.5 - h, 21, over ? 6.5 : 2.6, 0, 0, 7);
      ctx.fill();
    }
    put(ctx, bowlFront(food), -32, -46);
    // The portion line, etched on the glass.
    const ly = -1.5 - BOWL.h * 0.84;
    ctx.fillStyle = short ? "#ff7a4e" : "#ffd98a";
    ctx.fillRect(-21, ly - 0.9, 42, short ? 2.6 : 1.8);
    if (over) spillOver(ctx, food, h, t);
    if (short) {
      // The gap it should have filled, plain to see.
      ctx.globalAlpha = 0.24 + (motion.calm ? 0 : Math.sin(t * 5) * 0.08);
      ctx.fillStyle = "#ff7a4e";
      ctx.fillRect(-20, ly, 40, Math.max(0, BOWL.h * 0.84 - h));
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
}
/** Too much for the jar: runs down both sides into a puddle, over the line for all to see. */
function spillOver(ctx, food, h, t) {
  ctx.fillStyle = STREAM[food];
  ctx.beginPath();
  ctx.ellipse(0, 1, 34, 5, 0, 0, 7);
  ctx.fill();
  for (let i = 0; i < 4; i++) {
    const x = [-24, -17, 18, 24][i];
    const len = [30, 15, 21, 33][i] + (motion.calm ? 0 : Math.sin(t * 2.2 + i * 2) * 3);
    ctx.fillStyle = STREAM[food];
    rr(ctx, x - 2.6, -h - 3, 5.2, len, 2.6);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, -h - 3 + len, 3.6, 0, 7);
    ctx.fill();
  }
  ctx.fillStyle = SURF[food];
  ctx.beginPath();
  ctx.ellipse(0, -h - 2.5, 25, 6, 0, Math.PI, 0);
  ctx.fill();
}
const DASH = [5, 4];
const NONE = [];

/* ---------- the arm ---------- */
export class Arm {
  constructor() {
    this.x = 768;
    this.lastX = 768;
    this.v = 0;
  }
  /** The nozzle slides along its rail to the bowl in hand; the hose follows. */
  draw(ctx, food, target, dt, t, o) {
    const calm = motion.calm;
    this.x += (target - this.x) * (calm || !dt ? 1 : ease(16, dt));
    this.v += ((dt ? (this.x - this.lastX) / dt : 0) - this.v) * 0.25;
    this.lastX = this.x;
    const x = this.x + (calm ? 0 : o.cough * Math.sin(t * 61) * 3);
    // Rail.
    ctx.lineCap = "round";
    stroke(ctx, "#4a2c12", 11, 742, RAIL_Y + 1.5, 1166, RAIL_Y + 1.5);
    stroke(ctx, "#c9932f", 8, 742, RAIL_Y, 1166, RAIL_Y);
    stroke(ctx, "#ffe2a0", 2, 742, RAIL_Y - 2, 1166, RAIL_Y - 2);
    // Hose from the valve: it hangs, and swings with the carriage.
    const vx = TANK.x + 56;
    const vy = TANK.y + TANK.h + 38;
    const swing = calm ? 0 : Math.max(-26, Math.min(26, -this.v * 0.05));
    for (let p = 0; p < 3; p++) {
      ctx.strokeStyle = p === 0 ? "#04141c" : p === 1 ? "#2f7f7c" : "rgba(160,240,230,.5)";
      ctx.lineWidth = p === 0 ? 12 : p === 1 ? 8.6 : 2;
      const d = p === 2 ? -2.2 : 0;
      ctx.beginPath();
      ctx.moveTo(vx, vy + d);
      ctx.bezierCurveTo(vx + 40, vy + 42 + d, 742 + swing, 322 + d, Math.min(x - 6, 800) + swing, 252 + d);
      ctx.quadraticCurveTo(Math.min(x - 20, 830) + swing * 0.5, RAIL_Y + 22 + d, x, RAIL_Y + 18 + d);
      ctx.stroke();
    }
    // Carriage and nozzle: heavier than it looks, so it leans into the move.
    ctx.save();
    ctx.translate(x, RAIL_Y);
    ctx.rotate(calm ? 0 : Math.max(-0.2, Math.min(0.2, -this.v * 0.00028)));
    box(ctx, -19, -11, 38, 24, "#8a4a2a", "#e0985f");
    for (const wx of [-11, 11]) {
      ctx.fillStyle = "#3a2210";
      ctx.beginPath();
      ctx.arc(wx, 0, 6, 0, 7);
      ctx.fill();
      ctx.fillStyle = "#ffd98a";
      ctx.beginPath();
      ctx.arc(wx - 0.8, -0.8, 2.8, 0, 7);
      ctx.fill();
    }
    const dip = o.pour > 0 && !calm ? 4 : 0;
    box(ctx, -8, 12, 16, 30 + dip, "#7c5a1c", "#f0c66c");
    ctx.fillStyle = "#5a3d10";
    ctx.beginPath();
    ctx.moveTo(-12, 42 + dip);
    ctx.lineTo(12, 42 + dip);
    ctx.lineTo(7, 56 + dip);
    ctx.lineTo(-7, 56 + dip);
    ctx.fill();
    ctx.fillStyle = "#f0c66c";
    ctx.beginPath();
    ctx.moveTo(-10, 42 + dip);
    ctx.lineTo(1, 42 + dip);
    ctx.lineTo(-1, 54 + dip);
    ctx.lineTo(-6, 54 + dip);
    ctx.fill();
    ctx.restore();
    // The stream: it thins as it falls, and it lands in the bowl, not near it.
    if (o.pour > 0) {
      const y0 = RAIL_Y + 58;
      const y1 = o.surface;
      const tail = o.pour < 1 ? y0 + (y1 - y0) * inCubic(o.pour) : y1;
      const w = 5.4 * o.width;
      ctx.fillStyle = STREAM[food];
      ctx.beginPath();
      ctx.moveTo(x - w, y0);
      const wob = calm ? 0 : Math.sin(t * 40) * 0.9;
      ctx.quadraticCurveTo(x - w * 0.5 + wob, (y0 + tail) / 2, x - w * 0.62, tail);
      ctx.lineTo(x + w * 0.62, tail);
      ctx.quadraticCurveTo(x + w * 0.5 + wob, (y0 + tail) / 2, x + w, y0);
      ctx.fill();
      ctx.fillStyle = "rgba(255,236,196,.6)";
      ctx.fillRect(x - w * 0.34, y0, 1.7, Math.max(0, tail - y0));
      if (o.pour >= 1) {
        ctx.fillStyle = SURF[food];
        ctx.beginPath();
        ctx.ellipse(x, y1, w * 1.9, 2.4, 0, 0, 7);
        ctx.fill();
      }
    }
  }
}
function stroke(ctx, c, w, x0, y0, x1, y1) {
  ctx.strokeStyle = c;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}
function box(ctx, x, y, w, h, dark, lit) {
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 4);
  ctx.fill();
  ctx.fillStyle = lit;
  ctx.beginPath();
  ctx.roundRect(x + 1.5, y + 1.5, w * 0.52, h - 4, 3);
  ctx.fill();
}

/** A pizza portion in the air: flung from the case, turning over, landing flat. */
export function flying(ctx, amount, u, x1, y1) {
  if (u < 0.2 || u > LAND.pizza) return;
  const k = span(u, 0.2, LAND.pizza);
  const x0 = TANK.x + 120;
  const y0 = TANK.y + 60;
  const x = x0 + (x1 - x0) * k;
  const y = y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * 74;
  slicePie(ctx, x, y, 28, amount, 0.5 + Math.abs(Math.cos(k * Math.PI * 2)) * 0.45, motion.calm ? 0 : k * Math.PI * 4);
}
export const settle = (age) => (motion.calm ? 1 : outBack(span(age, 0, 0.32), 2.6));
export { val };
