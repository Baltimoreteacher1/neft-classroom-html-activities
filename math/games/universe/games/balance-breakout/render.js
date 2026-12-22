// Balance Breakout — the picture. Reads the world, never writes it.
//
// Back to front: the deep hall, each room's wall and lamps, the door, the great
// balance with its two pans (they ARE the two sides), the machines, Wren and
// Ori, then the dark shapes nearest to us. `Stage` holds only how things are
// moving on screen; what is true is always read from the world.

import { drawOri, drawWren, PAL } from "../../runtime/art.js";
import { motion } from "../../runtime/cast.js";
import { H, W } from "../../runtime/chrome.js";
import { clamp01, inCubic, inOut, outBack, span } from "../../runtime/feel.js";
import { tag } from "../../runtime/labels.js";
import { glow, pool } from "../../runtime/light.js";
import { contact, put, slab } from "../../runtime/materials.js";
import { DOOR_DX, FLOOR, LEVELS, PAN_DX, ROOM, TOOL_DX } from "./levels.js";
import { compare, equationText, weight as weigh } from "./math.js";
import { isLevel, roomShows } from "./rules.js";
import * as V from "./vault.js";

const PIVOT = V.PIVOT_Y;
/** Pan plate height when level, and how far the beam's end can swing. */
const PAN_Y = FLOOR - 122;
/** Any inequality is plain to see: the heavier pan goes right down to its stone stop. */
const TILT_PER_UNIT = 0.012;
const TILT_MIN = 0.22;
const TILT_MAX = 0.32;
const LOAD_W = 190;
const WREN = 1.04;
const FONT = '"Atkinson Hyperlegible", system-ui, sans-serif';
const EQ_FONT = `700 28px ${FONT}`;
/** Text in the vault is never under 14 CSS px: on a small stage it is drawn larger. */
let EQ_SMALL = "";
let WORD_FONT = "";
let WORD = 19;
let fontScale = 0;
function setFonts(scale) {
  if (scale === fontScale) return false;
  fontScale = scale;
  const least = Math.ceil(14.4 / scale);
  WORD = Math.max(19, least);
  WORD_FONT = `700 ${WORD}px ${FONT}`;
  EQ_SMALL = `700 ${Math.max(21, least)}px ${FONT}`;
  return true;
}

/** The beam's true set: which side is down, never less than can be seen. */
export function tiltFor(r) {
  const c = compare(r.left, r.right, r.x);
  if (!c) return 0;
  const d = Math.abs(weigh(r.left, r.x) - weigh(r.right, r.x));
  return c * Math.min(TILT_MAX, TILT_MIN + d * TILT_PER_UNIT);
}

/** A cheap fingerprint of a room's pans, so text is rewritten only when they change. */
function print(r) {
  let h = r.x * 31 + r.right.length;
  // A forged sentence keeps its own order, which the pans alone do not show.
  if (r.text) h = h * 33 + r.text.length * 7 + r.text.charCodeAt(0);
  for (let p = 0; p < 2; p++) {
    const items = p ? r.right : r.left;
    h = (h * 33 + 7) | 0;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      h = (h * 33 + it.k.charCodeAt(0) * 64 + it.k.length * 4096 + (it.v || it.d || 0) * 8 + (it.n || 0)) | 0;
    }
  }
  return h;
}

function roomStage() {
  return {
    a: 0,
    av: 0,
    lift: 0,
    liftV: 0,
    print: null,
    eq: "",
    size: 0,
    wide: 200,
    reach: 120,
    count: [0, 0],
    born: [new Float64Array(64).fill(-99), new Float64Array(64).fill(-99)],
    px: new Float32Array(2),
    py: new Float32Array(2),
    craneAt: -99,
    craneV: 0,
    craneDir: 1,
    craneBalloon: 0,
    splitAt: -99,
    sawAt: -99,
    copyAt: -99,
    buildAt: -99,
    missAt: -99,
    slamAt: -99,
    solvedAt: -99,
  };
}

/** Screen-only state: springs, timers, who is looking where. Rebuilt freely; never saved. */
export class Stage {
  constructor() {
    this.rooms = [];
    this.reset();
  }
  reset() {
    this.rooms.length = 0;
    this.tick = -1;
    this.level = -1;
    this.t = 0;
    this.glad = -99;
    this.sorry = -99;
    this.words = "";
    /** show-clock time the last door began to open; null before that */
    this.finaleAt = null;
  }
  room(r) {
    let s = this.rooms[r.i];
    if (!s) {
      s = this.rooms[r.i] = roomStage();
      // Start from what the world says, with nothing in motion.
      s.a = tiltFor(r);
      s.lift = r.solved;
      s.count[0] = r.left.length;
      s.count[1] = r.right.length;
    }
    return s;
  }
  event(e, w, t) {
    const r = e.room !== undefined ? w.rooms[e.room] : null;
    const s = r ? this.room(r) : null;
    if (e.type === "crane") {
      s.craneAt = t;
      s.craneV = e.v;
      s.craneDir = e.dir;
      s.craneBalloon = e.balloon || 0;
    } else if (e.type === "change") s.splitAt = t;
    else if (e.type === "divide") s.sawAt = t;
    else if (e.type === "double") s.copyAt = t;
    else if (e.type === "build") s.buildAt = t;
    else if (e.type === "solved") {
      s.solvedAt = t;
      this.glad = t;
    } else if (e.type === "outcome") {
      if (e.ok) this.glad = t;
      else this.sorry = t;
    } else if (e.type === "tilt") s.missAt = t;
  }
  /** The heavy pan hits the floor: dust, and the light pan jumps. */
  slam(w, i, fx, t) {
    const r = w.rooms[i];
    if (!r || motion.calm) return;
    const s = this.room(r);
    s.slamAt = t;
    const c = compare(r.left, r.right, r.x);
    if (!c) return;
    const x = r.bx - c * PAN_DX;
    fx.burst("dust", x - 70, FLOOR - 52, { count: 9, speed: 150, angle: Math.PI, spread: 0.8, size: 9 });
    fx.burst("dust", x + 70, FLOOR - 52, { count: 9, speed: 150, angle: 0, spread: 0.8, size: 9 });
    fx.burst("spark", x, FLOOR - 52, { count: 10, speed: 190, color: 4, spread: 2.6 });
    fx.burst("crumb", r.bx + DOOR_DX + 13, 150, { count: 8, speed: 60, angle: Math.PI / 2, spread: 1.4 });
  }
}

export function drawBackdrop(ctx, cam) {
  if (motion.low) {
    ctx.fillStyle = "#123b45";
    ctx.fillRect(0, 0, W, H);
    return;
  }
  const s = V.far();
  let x = (cam.parallax(0.22) % 720) - 720;
  for (; x < W; x += 720) if (x + 720 > 0) slab(ctx, s, x, 0);
}

/* ---------- loads ---------- */
const BOX = { x: new Float32Array(64), y: new Float32Array(64), w: new Float32Array(64) };
const floats = (it) => it.k === "b" || it.k === "nx";
const widthOf = (it) =>
  it.k === "x" ? V.CRATE : it.k === "half" ? V.HALF_W : it.k === "part" ? V.PART_W : it.k === "inv" ? 56 : V.weightW(it.v);
const heightOf = (it) => (it.k === "w" ? V.weightH(it.v) + 8 : it.k === "inv" ? 38 : V.CRATE);

const ROW = { start: 0, used: 0, up: 0, tall: 0 };
/** Centre the row just gathered and start the next one above it. */
function closeRow(items, end) {
  let x = -ROW.used / 2;
  for (let i = ROW.start; i < end; i++) {
    if (floats(items[i])) continue;
    BOX.x[i] = x + BOX.w[i] / 2;
    BOX.y[i] = -ROW.up;
    x += BOX.w[i] + 3;
  }
  ROW.up += ROW.tall;
  ROW.start = end;
  ROW.used = ROW.tall = 0;
}
/** Stand a pan's load in centred rows: crates and blocks stack, balloons hang above. */
function arrange(items) {
  const n = Math.min(64, items.length);
  ROW.start = ROW.used = ROW.up = ROW.tall = 0;
  let balloons = 0;
  for (let i = 0; i < n; i++) {
    const it = items[i];
    if (floats(it)) {
      balloons++;
      continue;
    }
    const w = widthOf(it);
    if (ROW.used && ROW.used + w + 3 > LOAD_W) closeRow(items, i);
    BOX.w[i] = w;
    ROW.used += ROW.used ? w + 3 : w;
    ROW.tall = Math.max(ROW.tall, heightOf(it));
  }
  if (ROW.used) closeRow(items, n);
  for (let i = 0, k = 0; i < n; i++) {
    if (!floats(items[i])) continue;
    const row = Math.floor(k / 4);
    const inRow = Math.min(4, balloons - row * 4);
    BOX.x[i] = ((k % 4) - (inRow - 1) / 2) * 52;
    BOX.y[i] = -ROW.up - 34 - row * 56;
    k++;
  }
}

function sprite(it) {
  if (it.k === "x") return V.crate();
  if (it.k === "half") return V.half();
  if (it.k === "part") return V.part(it.n, it.d);
  if (it.k === "inv") return V.wafer(it.v);
  return V.weight(it.v);
}

const balloonText = [];
/** One item standing at (x, y): y is its foot, or the middle of a balloon. */
function item(ctx, it, x, y) {
  if (floats(it)) {
    const s = V.balloon(it.k === "nx" ? "−x" : (balloonText[it.v] ||= `−${it.v}`));
    put(ctx, s, x - 27, y - 27);
    return;
  }
  const s = sprite(it);
  const wide = it.k === "w" ? V.weightW(it.v) : widthOf(it);
  const high = it.k === "w" ? V.weightH(it.v) + 10 : it.k === "inv" ? 40 : V.CRATE + 3;
  put(ctx, s, x - wide / 2 - 3, y - high);
}

function load(ctx, items, s, side, cx, py, t, calm) {
  arrange(items);
  const born = s.born[side];
  const n = Math.min(64, items.length);
  for (let i = 0; i < n; i++) {
    const it = items[i];
    const age = t - born[i];
    // A new arrival drops onto the pan, and lands with a small bounce.
    let drop = 0;
    if (!calm && age < 0.62) drop = age < 0.4 ? (1 - inCubic(age / 0.4)) * 130 : Math.sin(span(age, 0.4, 0.62) * Math.PI) * 6;
    if (floats(it)) {
      const bob = calm ? 0 : Math.sin(t * 1.7 + i * 1.9) * 3;
      const x = cx + BOX.x[i];
      const y = py + BOX.y[i] + bob + drop * 0.4;
      ctx.strokeStyle = "rgba(244,236,216,.7)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y + 28);
      ctx.quadraticCurveTo(x - 6, (y + py) / 2 + 14, cx + BOX.x[i] * 0.7, py + 3);
      ctx.stroke();
      item(ctx, it, x, y);
    } else {
      // The light pan's load jumps when the heavy one hits the floor.
      const hop = !calm && s.hop === side && t - s.slamAt < 0.5 ? Math.abs(Math.sin((t - s.slamAt) * 13)) * 16 * (1 - (t - s.slamAt) * 2) : 0;
      item(ctx, it, cx + BOX.x[i], py + BOX.y[i] - drop - hop);
    }
  }
}

function link(ctx, x0, y0, x1, y1) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  const s = V.chain();
  ctx.save();
  ctx.translate(x0, y0);
  ctx.rotate(Math.atan2(dy, dx));
  ctx.drawImage(s.img, 0, 0, (s.img.width * len) / 300, s.img.height, 0, -7, len, 14);
  ctx.restore();
}

/* ---------- the balance ---------- */
function balance(ctx, r, s, t, dt, view) {
  const calm = motion.calm;
  const goal = tiltFor(r);
  if (calm) s.a = goal;
  else {
    // A heavy beam: slow to start, overshoots, rings down.
    s.av += ((goal - s.a) * 62 - s.av * 7.5) * dt;
    s.a += s.av * dt;
    // The heavy pan cannot go through the floor: it bounces off it.
    if (Math.abs(s.a) > TILT_MAX + 0.01) {
      s.a = Math.sign(s.a) * (TILT_MAX + 0.01);
      s.av *= -0.35;
    }
  }
  s.hop = goal > 0 ? 1 : 0;
  const bx = r.bx;
  const level = isLevel(r);
  // Stone stops under each pan: what a heavy side crashes down on.
  put(ctx, V.stop(), bx - PAN_DX - 52, FLOOR - 54);
  put(ctx, V.stop(), bx + PAN_DX - 52, FLOOR - 54);
  put(ctx, V.stand(), bx - 90, PIVOT - 22);
  put(ctx, V.dial(), bx - 70, PIVOT - 80);
  // Needle.
  const na = -Math.PI / 2 - s.a * 2.6;
  ctx.strokeStyle = level ? "#c8ffd0" : "#ff8f68";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(bx, PIVOT - 6);
  ctx.lineTo(bx + Math.cos(na) * 54, PIVOT - 6 + Math.sin(na) * 54);
  ctx.stroke();
  ctx.lineCap = "butt";

  const sin = Math.sin(s.a);
  const cos = Math.cos(s.a);
  ctx.save();
  ctx.translate(bx, PIVOT);
  ctx.rotate(-s.a);
  const b = V.beam();
  ctx.drawImage(b.img, -V.BEAM_W / 2, -19, b.w, b.h);
  ctx.restore();
  put(ctx, V.hub(), bx - 30, PIVOT - 30);
  if (!motion.low) glow(ctx, bx, PIVOT - 66, level ? 30 : 46, level ? "rgba(123,220,143,.8)" : "rgba(255,110,70,.85)", level ? 0.55 : calm ? 0.7 : 0.55 + Math.sin(t * 8) * 0.25);

  const jolt = !calm && t - s.slamAt < 0.7 ? Math.sin((t - s.slamAt) * 40) * 5 * (1 - (t - s.slamAt) / 0.7) : 0;
  for (let side = 0; side < 2; side++) {
    const sign = side ? 1 : -1;
    const ex = bx + sign * cos * PAN_DX;
    const ey = PIVOT - sign * sin * PAN_DX;
    // The pan hangs level under the end of the beam: the left goes down when heavier.
    const py = PAN_Y - sign * sin * PAN_DX;
    const x = ex + (side === s.hop ? jolt : jolt * 0.4);
    link(ctx, ex, ey + 4, x - 96, py + 4);
    link(ctx, ex, ey + 4, x + 96, py + 4);
    const items = side ? r.right : r.left;
    // Which items are new since the last frame.
    const born = s.born[side];
    if (items.length > s.count[side]) for (let i = s.count[side]; i < Math.min(64, items.length); i++) born[i] = t + (i - s.count[side]) * 0.07;
    s.count[side] = items.length;
    put(ctx, V.pan(), x - V.PAN_W / 2, py - 2);
    s.px[side] = x;
    s.py[side] = py + 2;
    if (!level && !motion.low && (goal > 0) === !side) glow(ctx, x, FLOOR - 46, 120, "rgba(255,96,52,.55)", 0.5);
  }

  plaqueFor(ctx, r, s, view);
}

function plaqueFor(ctx, r, s, view) {
  const fp = print(r);
  if (s.print !== fp || s.words !== view.words) {
    s.print = fp;
    s.words = view.words;
    const empty = !r.left.length && !r.right.length;
    s.eq = empty ? "? = ?" : roomShows(r);
    ctx.font = EQ_FONT;
    let w = ctx.measureText(s.eq).width;
    s.size = w > 252 ? 1 : 0;
    if (s.size) {
      ctx.font = EQ_SMALL;
      w = ctx.measureText(s.eq).width;
    }
    s.wide = Math.max(170, w + 52);
    ctx.font = WORD_FONT;
    s.reach = Math.max(s.wide, ctx.measureText(view.words.tipped).width + 8) / 2 + 6;
  }
  // On a narrow screen the plaque slides along with the view, so it is never cut off.
  const cam = view.cam;
  const slid = Math.max(cam.x + s.reach, Math.min(cam.x + cam.viewW - s.reach, r.bx));
  const bx = view.title ? r.bx : Math.max(r.bx - 170, Math.min(r.bx + 170, slid));
  const y = PIVOT - 138;
  const level = isLevel(r);
  const w = s.wide;
  const p = V.plaque();
  const k = p.img.width / 200;
  // Hung on two short chains; three slices so long equations keep their corners.
  link(ctx, bx - w * 0.36, 66, bx - w * 0.36, y - 26);
  link(ctx, bx + w * 0.36, 66, bx + w * 0.36, y - 26);
  ctx.drawImage(p.img, 0, 0, 40 * k, p.img.height, bx - w / 2, y - 31, 40, p.h);
  ctx.drawImage(p.img, 40 * k, 0, 120 * k, p.img.height, bx - w / 2 + 39.5, y - 31, w - 79, p.h);
  ctx.drawImage(p.img, 160 * k, 0, 40 * k, p.img.height, bx + w / 2 - 40, y - 31, 40, p.h);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = s.size ? EQ_SMALL : EQ_FONT;
  ctx.fillStyle = level || (!r.left.length && !r.right.length) ? "#fff6e0" : "#ffb59a";
  ctx.fillText(s.eq, bx, y + 1);
  if (!level && !view.title) {
    ctx.font = WORD_FONT;
    ctx.lineWidth = 5;
    ctx.strokeStyle = "rgba(2,13,18,.85)";
    ctx.strokeText(view.words.tipped, bx, y + 38);
    ctx.fillStyle = "#ffc3ab";
    ctx.fillText(view.words.tipped, bx, y + 38);
  }
}

/* ---------- machines ---------- */
function machine(ctx, kind, r, s, t) {
  const x = r.bx + TOOL_DX[kind];
  const calm = motion.calm;
  if (kind === "crane") {
    // The gantry over both pans, and the lever desk in front of the column.
    put(ctx, V.machine("crane"), x - 55, FLOOR - 130);
    const pull = calm ? 0 : clamp01(1 - (t - s.craneAt) / 0.5);
    for (let side = -1; side <= 1; side += 2) {
      ctx.strokeStyle = "#cfd8d4";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x + side * 14, FLOOR - 40);
      ctx.lineTo(x + side * (26 - pull * 30), FLOOR - 62 + pull * 6);
      ctx.stroke();
      ctx.fillStyle = "#d9734e";
      ctx.beginPath();
      ctx.arc(x + side * (26 - pull * 30), FLOOR - 62 + pull * 6, 6, 0, 7);
      ctx.fill();
    }
    gantry(ctx, r, s, t);
    return;
  }
  contact(ctx, x, FLOOR, 56, 0.55);
  if (kind === "divider") {
    const age = t - s.sawAt;
    const turn = calm ? 0 : age < 1.2 ? (1 - (1 - age / 1.2) ** 3) * 22 : 0;
    const b = V.blade();
    ctx.save();
    ctx.translate(x, FLOOR - 62);
    ctx.rotate(turn);
    ctx.drawImage(b.img, -32, -32, b.w, b.h);
    ctx.restore();
    if (!calm && age < 0.7 && !motion.low) glow(ctx, x, FLOOR - 88, 34, "rgba(255,220,140,.9)", 1 - age / 0.7);
  }
  put(ctx, V.machine(kind), x - 55, FLOOR - 130);
  if (kind === "changer") {
    const age = t - s.splitAt;
    const down = calm || age > 0.9 ? 0 : age < 0.18 ? inCubic(age / 0.18) : 1 - inOut(span(age, 0.3, 0.9));
    put(ctx, V.piston(), x - 24, FLOOR - 98 + down * 24);
  } else if (kind === "doubler") {
    const age = t - s.copyAt;
    const turn = calm || age > 1.4 ? 0 : (1 - (1 - age / 1.4) ** 3) * 10;
    const c = V.cog();
    for (let side = -1; side <= 1; side += 2) {
      ctx.save();
      ctx.translate(x + side * 19, FLOOR - 61);
      ctx.rotate(turn * side);
      ctx.drawImage(c.img, -17, -17, 34, 34);
      ctx.restore();
    }
  } else if (kind === "maker" || kind === "forge") {
    const age = t - s.buildAt;
    // Raise, strike, ring.
    const a = calm || age > 1 ? -0.5 : age < 0.28 ? -0.5 - outBack(age / 0.28) * 0.8 : age < 0.38 ? -1.3 + inCubic(span(age, 0.28, 0.38)) * 1.5 : 0.2 - inOut(span(age, 0.5, 1)) * 0.7;
    const m = V.hammer();
    ctx.save();
    ctx.translate(x + (kind === "forge" ? 6 : -4), FLOOR - 66);
    ctx.rotate(a);
    ctx.drawImage(m.img, -8, -22, m.w, m.h);
    ctx.restore();
    if (!motion.low && kind === "forge") glow(ctx, x - 18, FLOOR - 34, 54, "rgba(255,140,50,.8)", calm ? 0.6 : 0.55 + Math.sin(t * 11) * 0.1 + Math.sin(t * 27) * 0.06);
    if (!motion.low && !calm && age > 0.38 && age < 0.8) glow(ctx, x + 28, FLOOR - 48, 46, "rgba(255,226,150,1)", 1 - span(age, 0.38, 0.8));
  }
}

const CRANE_Y = 104;
const ghost = { k: "w", v: 1 };
const ghostBalloon = { k: "b", v: 1 };
function gantry(ctx, r, s, t) {
  ctx.fillStyle = "#24444d";
  ctx.fillRect(r.bx - 290, CRANE_Y - 40, 580, 9);
  ctx.fillStyle = "#c9922f";
  ctx.fillRect(r.bx - 290, CRANE_Y - 40, 580, 2);
  const age = t - s.craneAt;
  const busy = !motion.calm && age < 1.3;
  for (let side = -1; side <= 1; side += 2) {
    const x = r.bx + side * 215;
    // Hooks come in to their pan, down to the load, and back out.
    const inward = busy ? inOut(span(age, 0, 0.3)) - inOut(span(age, 0.95, 1.3)) : 0;
    const hx = x - side * 65 * inward;
    const dive = busy ? inOut(span(age, 0.1, 0.45)) - inOut(span(age, 0.55, 1.1)) : 0;
    const items = side < 0 ? r.left : r.right;
    const py = PAN_Y + (side < 0 ? 1 : -1) * Math.sin(s.a) * PAN_DX;
    const hy = CRANE_Y - 14 + dive * Math.max(0, py - 90 - CRANE_Y - (items.length > 4 ? 40 : 0));
    ctx.fillStyle = "#3f6670";
    ctx.fillRect(hx - 14, CRANE_Y - 44, 28, 17);
    link(ctx, hx, CRANE_Y - 28, hx, hy);
    ctx.strokeStyle = "#e8bc55";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(hx, hy + 8, 8, -Math.PI / 2, Math.PI);
    ctx.stroke();
    // What the hook carries: down with a new load, up with a lifted one.
    const carries = busy && (s.craneDir > 0 ? age < 0.45 : age > 0.5);
    if (carries) {
      if (s.craneBalloon) {
        ghostBalloon.v = s.craneV;
        item(ctx, ghostBalloon, hx, hy + 44);
      }
      else {
        ghost.v = s.craneV;
        item(ctx, ghost, hx, hy + 24 + V.weightH(s.craneV));
      }
    }
  }
}

/* ---------- the door ---------- */
function door(ctx, w, r, s, t, dt, view) {
  const g = w.solids[r.gate];
  const x = g.x + 13;
  const calm = motion.calm;
  const age = t - s.solvedAt;
  if (!r.solved) s.lift = s.liftV = 0;
  else if (calm || age > 6) s.lift = 1;
  else if (age > 0.55) {
    // Hauled up heavily: a strain, a run, and a clank at the top.
    s.liftV += ((1 - s.lift) * 16 - s.liftV * 4.6) * dt;
    s.lift += s.liftV * dt;
    if (s.lift > 1.03) {
      s.lift = 1.03;
      s.liftV *= -0.3;
    }
  }
  const rattle = !calm && t - s.slamAt < 0.5 ? Math.sin((t - s.slamAt) * 55) * 3 * (1 - (t - s.slamAt) * 2) : 0;
  if (s.lift > 0.4 && !motion.low) glow(ctx, x, FLOOR - 120, 130, "rgba(255,214,140,.75)", Math.min(1, s.lift) * 0.55);
  put(ctx, V.doorFrame(), x - 60, FLOOR - 452);
  const gate = V.gate();
  const full = V.GATE_H;
  const shown = Math.max(52, full * (1 - clamp01(s.lift) * 0.87));
  const k = gate.img.height / gate.h;
  ctx.drawImage(gate.img, 0, (full - shown) * k, gate.img.width, shown * k, x - 32 + rattle, FLOOR - full, gate.w, shown);
  const spin = r.solved ? (calm ? 2 : inOut(clamp01(age / 1.1)) * 8) : rattle * 0.03;
  const wheel = V.wheel();
  ctx.save();
  ctx.translate(x, FLOOR - 420);
  ctx.rotate(spin);
  ctx.drawImage(wheel.img, -34, -34, wheel.w, wheel.h);
  ctx.restore();
  if (r.mode !== "make") {
    const rx = r.bx + DOOR_DX - 36;
    put(ctx, V.reader(), rx - 30, FLOOR - 208);
    if (!motion.low) glow(ctx, rx, FLOOR - 184, 34, r.solved ? "rgba(123,220,143,.9)" : "rgba(255,206,110,.7)", 0.6);
  }
  if (r.mode === "make" && r.bolts) boltPlate(ctx, r, t);
  // The way this door was opened stays on it: the student's own moves.
  if (r.solved && r.trail?.length) {
    if (s.trailN !== r.trail.length || s.trailOf !== r.trail) {
      s.trailOf = r.trail;
      s.trailN = r.trail.length;
      s.trail = r.trail.join(",  ");
      ctx.font = WORD_FONT;
      s.trailW = ctx.measureText(s.trail).width + 28;
    }
    const tx = Math.min(x, r.x0 + ROOM - 12 - s.trailW / 2);
    tag(ctx, tx, 176, s.trailW, WORD + 13, PAL.gold);
    ctx.font = WORD_FONT;
    ctx.fillStyle = "#fff6e0";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(s.trail, tx, 177);
  }
}

/** What the lock still asks of the known pan, and a bolt for each one, drawn back once it is met. */
function boltPlate(ctx, r, t) {
  const cx = r.bx + DOOR_DX - 40;
  r.bolts.forEach((b, i) => {
    const k = WORD / 19;
    const y = FLOOR - 236 + i * 40 * k;
    const met = i < r.drawn;
    tag(ctx, cx, y, 92 * k, 34 * k, met ? PAL.ok : i === r.drawn ? PAL.gold : PAL.muted);
    ctx.font = WORD_FONT;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = met ? PAL.ok : "#fff6e0";
    ctx.fillText(met ? "✓" : `${b.k === "more" ? ">" : "<"} ${b.v}`, cx, y + 1);
    ctx.fillStyle = "#c9932f";
    ctx.fillRect(cx + 46 * k, y - 6, met ? 6 : 26, 12);
  });
  if (r.drawn < r.bolts.length && !motion.low) glow(ctx, cx, FLOOR - 236 + r.drawn * 40 * (WORD / 19), 60, "rgba(255,206,110,.6)", motion.calm ? 0.4 : 0.35 + Math.sin(t * 2) * 0.12);
}

/** Lamps and a gear that come alive once a room is solved, and stay so. */
function lamps(ctx, r, s, t) {
  const calm = motion.calm;
  const on = r.solved ? (calm ? 1 : clamp01((t - s.solvedAt - 0.9) * 2)) : 0;
  const flick = !calm && t - s.slamAt < 0.8 ? (Math.sin(t * 60) > 0 ? 0.3 : 1) : 1;
  const c = V.cog();
  ctx.save();
  ctx.translate(r.x0 + 862, 96);
  ctx.rotate(on && !calm ? t * 0.7 : 0);
  ctx.globalAlpha = 0.55 + on * 0.45;
  ctx.drawImage(c.img, -34, -34, 68, 68);
  ctx.restore();
  ctx.globalAlpha = 1;
  for (let i = 0; i < 2; i++) {
    const x = r.x0 + (i ? 900 : 52);
    const tall = 9 + on * 9 + (calm ? 0 : Math.sin(t * 13 + i * 2 + r.i) * 2);
    ctx.fillStyle = on ? "#ffd98a" : "#6d8a88";
    ctx.beginPath();
    ctx.ellipse(x, 144 - tall * 0.8, on ? 6 : 3, on ? tall : 5, 0, 0, 7);
    ctx.fill();
    if (!motion.low && on) glow(ctx, x, 132, 120, "rgba(255,190,100,.75)", on * 0.8 * flick);
  }
}

/* ---------- the last door ---------- */
/**
 * The way out of the last vault: a round door held by three bolts, one for each room's
 * own equation. When the last level is done each equation shows the x that makes it
 * true, its bolt draws back, and the door rolls aside on the morning.
 */
export const FINALE = { bolt: 0.5, step: 0.65, turn: 2.45, roll: 3, open: 3.9, end: 5.4 };
export const exitDoorX = (w) => w.exit.x + w.exit.w / 2;
export const isLast = (w) => w.level === LEVELS.length - 1;
const plates = [];
function lastDoor(ctx, w, S, t) {
  const calm = motion.calm;
  const x = exitDoorX(w);
  const y = FLOOR - V.ROUND;
  const age = S.finaleAt === null ? -1 : t - S.finaleAt;
  const roll = calm ? 0 : inOut(span(age, FINALE.roll, FINALE.open));
  const open = calm ? span(age, FINALE.roll, FINALE.open) : roll;
  put(ctx, V.roundFrame(), x - V.ROUND - 26, y - V.ROUND - 26);
  put(ctx, V.dawn(), x - V.ROUND, y - V.ROUND);
  // Rolling: it turns exactly as far as it travels.
  const far = roll * (V.ROUND * 2 + 24);
  const d = V.roundDoor();
  if (open < 1 || !calm) {
    ctx.save();
    if (calm) ctx.globalAlpha = 1 - open;
    ctx.translate(x + far, y);
    ctx.rotate(far / V.ROUND);
    ctx.drawImage(d.img, -V.ROUND - 4, -V.ROUND - 4, d.w, d.h);
    const wheel = V.wheel();
    ctx.rotate(calm ? 0 : inOut(span(age, FINALE.turn, FINALE.roll)) * Math.PI * 1.5);
    ctx.drawImage(wheel.img, -44, -44, 88, 88);
    ctx.restore();
  }
  for (let i = 0; i < w.rooms.length; i++) {
    const r = w.rooms[i];
    const p = (plates[i] ||= {});
    if (p.init !== r.init || p.x !== r.x) {
      p.init = r.init;
      p.x = r.x;
      p.eq = equationText(r.init.left, r.init.right);
      p.is = `x = ${r.x}`;
    }
    const at = age - FINALE.bolt - i * FINALE.step;
    const free = at >= 0;
    const h = WORD * 2 + 28;
    const py = FLOOR - 300 + i * (h + 12);
    const px = x + V.ROUND + 108;
    const drawn = free ? (calm ? 1 : outBack(clamp01(at / 0.3))) : 0;
    // The bolt runs from the plate into the door's rim.
    ctx.fillStyle = "#c9932f";
    ctx.fillRect(px - 100 + drawn * 34, py - 8, 60, 16);
    ctx.fillStyle = "#f6dda0";
    ctx.fillRect(px - 100 + drawn * 34, py - 8, 60, 4);
    tag(ctx, px, py, 146, h, free ? PAL.ok : PAL.gold);
    if (free && !motion.low) glow(ctx, px, py, 110, "rgba(123,220,143,.8)", calm ? 0.25 : 0.25 + (1 - clamp01(at / 0.7)) * 0.6);
    ctx.font = WORD_FONT;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#fff6e0";
    ctx.fillText(p.eq, px, py - WORD * 0.62);
    ctx.fillStyle = free ? PAL.ok : "#ffd98a";
    ctx.fillText(free ? p.is : "x = ?", px, py + WORD * 0.66);
  }
  if (open > 0 && !motion.low) {
    glow(ctx, x, y, 330, "rgba(255,222,150,.8)", open * 0.55);
    pool(ctx, x, FLOOR + 4, 260, "rgba(255,206,120,.8)", open * 0.5, 0.16);
  }
}

/* ---------- the whole frame ---------- */
const wren = { x: 0, y: 0, face: 1, vx: 0, vy: 0, ground: 1, dash: 0, landed: 99, t: 0, scale: WREN, pose: "", hand: null, look: null, acting: false };
const orion = { x: 0, y: 0, face: 1, mood: "", t: 0, talk: 0, scale: 1.15 };
const lookAt = { x: 0, y: 0 };
const handAt = { x: 0, y: 0 };

export function draw(ctx, w, t, view) {
  const S = view.stage;
  if (setFonts(view.scale)) for (const s of S.rooms) if (s) s.print = s.trailOf = null;
  const calm = motion.calm;
  // A new level or a rewind changes the world without events: settle to what it says.
  if (w.level !== S.level || w.tick < S.tick) {
    S.rooms.length = 0;
    S.glad = S.sorry = -99;
    S.finaleAt = null;
    S.t = t;
  }
  S.level = w.level;
  S.tick = w.tick;
  const dt = Math.max(0, Math.min(0.033, t - S.t));
  S.t = t;
  const cam = view.cam;
  const left = cam.x - 80;
  const right = cam.x + cam.viewW + 80;

  const wall = V.wall();
  const floor = V.floorStrip();
  const rooms = w.rooms.length;
  // Past the last room the wall carries on to the way out.
  for (let i = -1; i <= rooms; i++) {
    const x0 = i * ROOM;
    if (x0 > right || x0 + ROOM < left) continue;
    slab(ctx, wall, x0, V.WALL_TOP);
    slab(ctx, floor, x0, FLOOR - 4);
  }

  const e = w.exit;
  if (isLast(w)) {
    if (e.x - V.ROUND < right) lastDoor(ctx, w, S, t);
  } else if (e.x < right) {
    if (!motion.low) glow(ctx, e.x + e.w / 2, FLOOR - 80, 200, "rgba(255,214,140,.8)", w.rooms.every(allSolved) ? 0.8 : 0.35);
    put(ctx, V.exitArch(), e.x - 13, FLOOR - 174);
  }

  for (let i = 0; i < rooms; i++) {
    const r = w.rooms[i];
    if (r.x0 > right || r.x0 + ROOM < left) continue;
    const s = S.room(r);
    lamps(ctx, r, s, t);
    door(ctx, w, r, s, t, dt, view);
  }
  for (let i = 0; i < w.solids.length; i++) {
    const s = w.solids[i];
    if (s.kind === "ledge" && s.x < right && s.x + s.w > left) put(ctx, V.ledge(s.w), s.x - 4, s.y - 4);
  }
  for (let i = 0; i < rooms; i++) {
    const r = w.rooms[i];
    if (r.x0 > right || r.x0 + ROOM < left) continue;
    const s = S.room(r);
    balance(ctx, r, s, t, dt, view);
    for (let k = 0; k < r.tools.length; k++) machine(ctx, r.tools[k], r, s, t);
    for (let k = 0; k < r.racks.length; k++) {
      const rk = r.racks[k];
      put(ctx, V.rack(), rk.x - 68, rk.y - 9);
      // Spread along the shelf, each block whole and readable.
      let x = rk.x - 32;
      for (let j = 0; j < rk.items.length; j++, x += 58) item(ctx, rk.items[j], x, rk.y - 7);
    }
  }

  /* ---------- the crew ---------- */
  const p = w.p;
  const px = p.x + p.w / 2;
  const py = p.y + p.h;
  let here = w.rooms[0];
  for (let i = 1; i < rooms; i++) if (px >= w.rooms[i].x0) here = w.rooms[i];
  contact(ctx, px, py, 30, p.ground ? 0.55 : 0.25);
  wren.x = px;
  wren.y = py;
  wren.face = p.face;
  wren.vx = p.vx;
  wren.vy = p.vy;
  wren.ground = p.ground;
  wren.dash = p.dashT;
  wren.landed = p.landed;
  wren.t = t;
  wren.acting = view.acting;
  // The world waits while a console is open, so Wren comes to a stop instead of freezing mid-stride.
  if (view.still && p.ground) wren.vx = 0;
  const busy = Math.abs(wren.vx) > 0.4 || !p.ground;
  wren.pose = busy ? (w.carry ? "carry" : "") : t - S.glad < 2.2 ? "celebrate" : t - S.sorry < 2 ? "worry" : w.carry ? "carry" : view.acting ? "operate" : "";
  if (wren.pose === "operate") {
    handAt.x = px + p.face * 30;
    handAt.y = py - 56;
    wren.hand = handAt;
  } else wren.hand = null;
  if (S.finaleAt !== null) {
    const age = t - S.finaleAt;
    wren.vx = 0;
    wren.pose = age > FINALE.open ? "celebrate" : "";
  }
  lookAt.x = here.bx + (t - S.sorry < 3 ? -Math.sign(S.room(here).a) * PAN_DX : 0);
  lookAt.y = t - S.sorry < 3 ? FLOOR - 40 : PIVOT - 60;
  if (S.finaleAt !== null) {
    lookAt.x = exitDoorX(w) + 60;
    lookAt.y = FLOOR - 180;
    wren.face = 1;
  }
  wren.look = busy ? null : lookAt;
  if (view.title) {
    wren.x = here.bx + 84;
    wren.y = FLOOR;
    wren.face = -1;
  }
  drawWren(ctx, wren);
  // Held out in front, at the hip: never up among what is on a pan.
  if (w.carry) item(ctx, w.carry, wren.x + wren.face * 30, floats(w.carry) ? wren.y - 70 : wren.y - 22);
  orion.x = wren.x - 48 * wren.face;
  orion.y = wren.y - 74 + (calm ? 0 : Math.sin(t * 2.1) * 4);
  orion.face = wren.face;
  orion.mood = view.oriMood;
  orion.t = t;
  orion.talk = view.talk ? 1 : 0;
  drawOri(ctx, orion);
  // What is on the pans is drawn last: nobody ever stands in front of the math.
  for (let i = 0; i < rooms; i++) {
    const r = w.rooms[i];
    if (r.x0 > right || r.x0 + ROOM < left) continue;
    const s = S.room(r);
    load(ctx, r.left, s, 0, s.px[0], s.py[0], t, calm);
    load(ctx, r.right, s, 1, s.px[1], s.py[1], t, calm);
  }

  if (!motion.low && !motion.plain) {
    const chains = V.nearChains();
    const rubble = V.nearRubble();
    const off = (cam.x - 200) * -0.18;
    for (let i = 0; i <= rooms; i++) {
      const x = i * ROOM + off;
      if (x + 200 < left || x - 200 > right) continue;
      put(ctx, chains, x - 60, cam.y - 6);
      put(ctx, rubble, x - 110, 540);
    }
  }
}
const allSolved = (r) => r.solved;
