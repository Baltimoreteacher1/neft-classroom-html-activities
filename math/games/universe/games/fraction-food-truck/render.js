// Fraction Food Truck — the picture. Reads the world, never writes it.
//
// Back to front: the street at dusk, the customers at the window, the truck's
// wall, the counter and what is served on it, the vessel and its travelling
// nozzle, Wren and Ori, then the dark shapes nearest to us. `Stage` holds only how
// things are moving on screen; what is true is always read from the world.

import { drawOri, drawWren, label, PAL, rr } from "../../runtime/art.js";
import { motion, Person } from "../../runtime/cast.js";
import { H, W } from "../../runtime/chrome.js";
import { clamp01, ease, inOut, lerp, outBack, span, Spring, strike } from "../../runtime/feel.js";
import { LabelField, tag } from "../../runtime/labels.js";
import { glow } from "../../runtime/light.js";
import { sheet } from "../../runtime/surface.js";
import { contact, put, slab } from "../../runtime/materials.js";
import { Arm, drawCase, drawTank, flying, gauge, inBowl, LAND, NOW, RAIL_Y, readServing, serving, settle, slicePie, SPOT, spot, val } from "./food.js";
import { FLOOR, STATIONS } from "./levels.js";
import { eq, text } from "./math.js";
import { missesOn, order } from "./rules.js";
import { board, broth, counter, COUNTER_Y, hanging, interior, lamp, nearCrate, sketch, slip, street, TANK, WINDOW, windowLight } from "./truck.js";

export const TALL = 1.42;
/** How long a good order stays on the counter before the customers carry it off. */
const CLEAR = 3.4;
const SEATS = [812, 934, 1058];
const QUEUE = [
  { skin: "#8d5a3a", coat: "#c7643f", trim: "#f2b84b", hair: "scarf", hairTone: "#1f9c98", glasses: true, build: 1.12, seed: 1, habit: "sway" },
  { skin: "#e2ab82", coat: "#2b7a78", hair: "cap", hairTone: "#b4562f", beard: true, build: 1.2, seed: 2, habit: "tap" },
  { skin: "#5f3a26", coat: "#e3a53c", trim: "#0f6f6c", stripes: true, hair: "curls", hairTone: "#24130c", build: 0.86, seed: 3, habit: "peek" },
];

/** Screen-only state: springs, timers, who is looking where. Rebuilt freely; never saved. */
export class Stage {
  constructor() {
    this.people = QUEUE.map((q) => new Person(q));
    this.arm = new Arm();
    this.labels = new LabelField(10);
    this.slipY = new Spring(90, 9);
    this.slosh = new Spring(120, 5);
    this.t = 0;
    this.beat = 0;
    this.pane = null;
    this.reset(null);
  }
  /** Start from what the world says, with nothing in motion (level start, rewind). */
  reset(w) {
    this.at = -99;
    this.pull = -99;
    this.level = -1;
    this.key = "";
    this.count = w ? w.served.length : 0;
    this.current = w ? w.current : 0;
    this.slipY.set(0);
    this.slosh.set(0);
  }
  serve(t) {
    this.pull = t;
    this.at = -99;
  }
  outcome(e, t) {
    this.at = t;
    this.key = e.key;
    this.slosh.kick(e.ok ? 10 : 34);
  }
}

function paneFor(r) {
  const g = sheet(1, 1).getContext("2d");
  g.canvas.width = r.w;
  g.canvas.height = r.h;
  return g;
}

const hand = { x: 0, y: 0 };
const look = { x: 0, y: 0 };
const wren = { x: 0, y: 0, face: 1, vx: 0, vy: 0, ground: 1, dash: 0, landed: 99, t: 0, scale: TALL, pose: "", hand: null, look: null, acting: false, mood: "" };
const orion = { x: 0, y: 0, face: 1, mood: "", t: 0, talk: 0, scale: 1.24 };
const seat = { x: 0, y: 0, t: 0, scale: 1.24, mood: "", look, hold: false };
const tankLook = { slosh: 0, rattle: 0 };
const armLook = { pour: 0, surface: 0, width: 1, cough: 0 };

export function drawBackdrop(ctx) {
  ctx.fillStyle = "#0c2a33";
  ctx.fillRect(0, 0, W, H);
}

export function draw(ctx, w, t, view) {
  const S = view.stage;
  const cam = view.cam;
  const calm = motion.calm;
  // Loose glows and steam are the first things a slow machine goes without.
  const low = motion.low || motion.plain;
  const dt = Math.max(0, Math.min(0.05, t - S.t));
  S.t = t;
  // A rewind or a restored save changes the order book without an event: settle to it.
  if (w.served.length < S.count || w.current < S.current) S.reset(w);
  S.count = w.served.length;

  const food = w.food;
  const o = order(w);
  const last = w.served.length ? w.served[w.served.length - 1] : null;
  const s = readServing(w, food);
  const since = t - S.at;
  const good = !s.active && last?.ok && since < CLEAR;
  const bad = !s.active && last && !last.ok && last.order === w.current;
  const shown = s.active ? w.serving : good || bad ? last : null;
  const left = bad && last.rest.n > 0;
  const thin = bad && !eq(last.got[last.got.length - 1], last.full);

  // How much is in the batch: exact while serving; after an order the next one is poured in.
  const book = good ? w.orders[last.order] : o || (last && w.orders[last.order]);
  const total = val(book.total);
  let level;
  if (s.active) {
    level = total;
    for (let i = 0; i < Math.min(s.i, s.n); i++) level -= val(w.serving.got[i]);
    if (s.i < s.n) level -= val(w.serving.got[s.i]) * s.poured;
  } else if (good || bad) level = val(last.rest);
  else level = o ? total : 0;
  if (s.active || good || bad || S.level < 0) S.level = level;
  else S.level += (level - S.level) * (calm ? 1 : ease(3.4, dt));
  if (Math.abs(S.level - level) < 0.004) S.level = level;

  /* ---------- outside ---------- */
  const st = street();
  const drift = cam ? (cam.x - 200) * 0.1 : 0;
  // On a slow machine the window is its own small picture, repainted every other frame.
  const own = motion.plain;
  const g = own ? (S.pane ||= paneFor(WINDOW)) : ctx;
  if (!own || S.beat++ % 2 === 0) {
    g.save();
    if (own) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.translate(-WINDOW.x, -WINDOW.y);
    }
    g.beginPath();
    g.rect(WINDOW.x, WINDOW.y, WINDOW.w, WINDOW.h);
    g.clip();
    slab(g, st, WINDOW.x - 70 + drift, WINDOW.y - 8);
    passers(g, t, drift);
    bulbs(g, t, view.title || w.done ? 1 : 0.2 + (0.8 * w.current) / w.orders.length, low);
    const mood = good ? (since < 0.7 ? "gasp" : "glad") : bad ? (since < 1 ? "gasp" : "sad") : s.active ? "watch" : view.title || w.done ? "glad" : "wait";
    for (let i = 0; i < 3; i++) {
      if (view.title && i === 0) continue;
      seat.x = SEATS[i];
      seat.y = COUNTER_Y + 8;
      seat.t = t;
      seat.mood = mood === "watch" ? "wait" : good && since > 1.7 ? "eat" : mood;
      // Everyone watches the bowl being filled; otherwise they watch the cook.
      if (s.active && s.i < s.n) {
        spot(s.i, s.n);
        look.x = SPOT.x;
        look.y = SPOT.y - 10;
      } else if (shown) {
        look.x = SEATS[i] + (i - 1) * 6;
        look.y = COUNTER_Y + 6;
      } else {
        look.x = w.p.x;
        look.y = 400;
      }
      S.people[i].draw(g, seat);
    }
    g.restore();
  }
  if (own) ctx.drawImage(g.canvas, WINDOW.x, WINDOW.y);

  /* ---------- the truck ---------- */
  if (!low && !motion.plain) slab(ctx, windowLight(), WINDOW.x, WINDOW.y);
  slab(ctx, interior(), 0, 0);
  if (!low) {
    glow(ctx, 90, 470, 70, "rgba(255,130,50,.5)", calm ? 0.6 : 0.52 + Math.sin(t * 9) * 0.06 + Math.sin(t * 23) * 0.04);
  }
  slab(ctx, counter(), 0, 424);
  burner(ctx, t, low);
  slab(ctx, board(), 174, 148);
  if (!view.title) ticket(ctx, S, w, o, t, dt, view);
  if (view.groups && o && o.kind !== "share") measure(ctx, w, o, food, view.board());
  else put(ctx, sketch(food), 188, 160);

  /* ---------- the batch ---------- */
  S.slosh.step(s.active && s.u > 0.3 ? 0.9 : 0, dt);
  tankLook.slosh = Math.min(3.4, Math.abs(S.slosh.x) + Math.abs(S.slosh.v) * 0.05);
  tankLook.rattle = left ? (since < 2.6 ? 1 : 0.45) : 0;
  if (food === "pizza") drawCase(ctx, S.level, t, tankLook);
  else {
    drawTank(ctx, food, S.level, total, t, tankLook);
    if (!view.title) gauge(ctx, total, TANK.x, TANK.y, TANK.h, GAUGE);
  }
  // The number is on the vessel only while it holds the whole batch the ticket names.
  if (o && !shown && !view.title && Math.abs(S.level - total) < 0.004) {
    tag(ctx, TANK.x + 56, TANK.y - 34, 74, 34, PAL.gold);
    label(ctx, text(o.total), TANK.x + 56, TANK.y - 33, 22, PAL.cream);
  }

  /* ---------- the servings ---------- */
  if (shown) {
    const n = shown.got.length;
    const full = val(shown.full);
    const carry = good ? inOut(span(since, 1.5, 2.3)) : 0;
    const fade = good ? 1 - span(since, 2.7, 3.3) : 1;
    for (let i = 0; i < n; i++) {
      spot(i, n);
      const x = SPOT.x;
      const amount = inBowl(shown, i, food);
      // Set down with a bump when the order is rung in, one behind another.
      const drop = s.active ? settle((w.serving.t - i * 1.6) / 60) : 1;
      const jolt = s.active && food === "pizza" && i === s.i && s.u > LAND.pizza ? Math.sin(span(s.u, LAND.pizza, 1) * Math.PI) * 3 : 0;
      const jump = good && !calm ? Math.abs(Math.sin(clamp01((since - i * 0.05) / 0.34) * Math.PI)) * 13 : 0;
      if (fade < 1) ctx.globalAlpha = fade;
      if (drop > 0.02)
        serving(ctx, food, x, SPOT.y - (1 - drop) * 46 - jump - carry * 12 + jolt, SPOT.k * lerp(1, 0.9, carry), amount, full, bad && amount < full - 1e-9, t);
      // Only a full serving is labelled: it is the student's own number or the ticket's.
      if (amount > full - 1e-9 && n <= 8) {
        tag(ctx, x, COUNTER_Y + 42, Math.max(38, view.wide(text(shown.full))), 27, PAL.gold);
        label(ctx, text(shown.full), x, COUNTER_Y + 43, 18, PAL.cream);
      }
      if (!low && !calm && amount > full * 0.5 && food !== "cake") steam(ctx, x, SPOT.y - 40 * SPOT.k, t + i * 1.3, SPOT.k);
      ctx.globalAlpha = 1;
    }
    if (thin) lens(ctx, S, w, last, food, since, t);
    if (bad && last.got[last.got.length - 1].n === 0) moth(ctx, n, since, t);
  }

  /* ---------- the arm ---------- */
  if (food !== "pizza") {
    let target = 768;
    armLook.pour = 0;
    armLook.cough = 0;
    if (s.active) {
      const i = Math.min(s.i, s.n - 1);
      spot(i, s.n);
      target = SPOT.x;
      const has = s.i < s.n && w.serving.got[s.i].n > 0;
      if (has && s.u > 0.26 && s.u < 0.94) armLook.pour = span(s.u, 0.26, 0.34) || 0.01;
      if (s.i >= s.n || (s.i < s.n && !has)) armLook.cough = w.serving.rest.n === 0 && !w.serving.ok ? 1 : 0;
      armLook.surface = SPOT.y - 3 - 32 * SPOT.k * (inBowl(shown, i, food) / val(shown.full));
      armLook.width = has ? Math.min(1.25, 0.5 + 0.7 * Math.min(1, val(w.serving.got[Math.min(s.i, s.n - 1)]))) : 1;
    } else if (thin) {
      spot(last.got.length - 1, last.got.length);
      target = SPOT.x;
      armLook.cough = since < 0.8 ? 1 : 0;
    }
    S.arm.draw(ctx, food, target, dt, t, armLook);
  } else if (s.active && s.i < s.n && w.serving.got[s.i].n > 0) {
    spot(s.i, s.n);
    flying(ctx, val(w.serving.got[s.i]), s.u, SPOT.x, SPOT.y - 9);
  }

  if (left) cat(ctx, since, t);
  lever(ctx, t - S.pull, s.active);
  lamps(ctx, t, low);
  S.labels.begin(cam ? cam.x + 8 : 0, cam ? cam.y + 60 : 0, cam ? cam.x + cam.viewW - 8 : 1200, 520);
  if (left && since > 0.5) {
    S.labels.add(ctx, view.words.left, TANK.x + 56, TANK.y + TANK.h + 54, 18, "#ffd9c4", "#e0603a");
  }

  /* ---------- the crew ---------- */
  const p = w.p;
  const px = view.title ? 872 : p.x + p.w / 2;
  const py = p.y + p.h;
  contact(ctx, px + 6, FLOOR + 1, 34 * (1 - Math.min(0.5, (FLOOR - py) / 200)), 0.6);
  wren.x = px;
  wren.y = py;
  wren.face = view.title ? -1 : p.face;
  wren.vx = p.vx;
  wren.vy = p.vy;
  wren.ground = view.title ? 1 : p.ground;
  wren.dash = p.dashT;
  wren.landed = p.landed;
  wren.t = t;
  wren.pose = "";
  wren.hand = null;
  wren.look = null;
  const near = Math.abs(px - (STATIONS.serve + 22)) < 74 && p.ground;
  const pulling = t - S.pull < 1.1;
  wren.acting = near && (view.acting || pulling);
  if (view.title) wren.pose = "carry";
  else if (wren.acting) {
    leverKnob(t - S.pull, s.active);
    hand.x = KNOB.x;
    hand.y = KNOB.y;
    wren.hand = hand;
  }
  if (s.active || shown) {
    if (s.active) spot(Math.min(s.i, s.n - 1), s.n);
    else SPOT.x = 954;
    look.x = SPOT.x;
    look.y = COUNTER_Y - 10;
    wren.look = left ? TANKEYE : look;
  }
  drawWren(ctx, wren);
  if (view.title) {
    serving(ctx, "soup", px - 34, py - 62, 1.05, 1, 1, false, t);
    if (!calm && !low) steam(ctx, px - 34, py - 104, t, 1.3);
  }
  orion.x = view.title ? 996 : px - 30 * wren.face + 10 - (left ? 46 : 0);
  orion.y = view.title ? 292 : p.y - 30;
  orion.face = view.title ? -1 : p.face;
  orion.mood = view.title ? "celebrate" : view.oriMood;
  orion.t = t;
  orion.talk = view.talk ? 1 : 0;
  drawOri(ctx, orion);
  S.labels.draw(ctx);

  /* ---------- nearest to us ---------- */
  if (!motion.low && cam) {
    slab(ctx, hanging(), 6 - cam.x * 0.22, cam.y - 34);
    slab(ctx, nearCrate(), 1010 - (cam.x - 200) * 0.3, 532);
  }
}
const TANKEYE = { x: TANK.x + 56, y: TANK.y + 80 };
const GAUGE = '700 19px "Atkinson Hyperlegible", system-ui, sans-serif';

/* ---------- the ticket ---------- */
function ticket(ctx, S, w, o, t, dt, view) {
  if (w.current !== S.current) {
    // The next order drops onto the clip and swings.
    if (t - S.at < CLEAR && S.at > 0) {
      const out = span(t - S.at, 0.6, 1.1);
      slipAt(ctx, S, w.orders[S.current], out * -240, out * -0.5, view);
      if (out < 1) return;
    }
    S.current = w.current;
    S.slipY.set(motion.calm ? 0 : -190);
  }
  S.slipY.step(0, dt);
  if (o) slipAt(ctx, S, o, S.slipY.x, motion.calm ? 0 : S.slipY.v * 0.00018 + (motion.plain ? 0 : Math.sin(t * 1.1) * 0.008), view);
}
function slipAt(ctx, S, o, dy, rot, view) {
  ctx.save();
  ctx.translate(505, 138 + dy);
  ctx.rotate(rot);
  put(ctx, slip(), -83, -8);
  label(ctx, view.words.ticket, 0, 20, 19, "#8f3f24");
  const lines = view.lines(ctx, o);
  const gap = Math.min(23, 122 / Math.max(1, lines.length - 1));
  for (let i = 0; i < lines.length; i++) label(ctx, lines[i], 0, 56 + i * gap, 19, "#24323f", i < view.lead(o) ? 700 : 600);
  ctx.fillStyle = "#c9932f";
  rr(ctx, -20, -9, 40, 14, 4);
  ctx.fill();
  ctx.fillStyle = "#ffe2a0";
  ctx.fillRect(-18, -7, 36, 2.4);
  ctx.restore();
}

/* ---------- the measuring board: help, after a miss ---------- */
function measure(ctx, w, o, food, title) {
  // The batch as a bar marked in wholes, with one serving laid under it. After a
  // second miss the first whole is cut into the portion's pieces. It never cuts the
  // whole batch: that would count the servings.
  const total = val(o.total);
  const x0 = 206;
  const width = 204;
  const one = width / total;
  const y = 218;
  for (let i = 0; i < title.length; i++) label(ctx, title[i], 308, (title.length > 1 ? 183 : 192) + i * 21, 18.5, "#f4ecd8");
  if (food === "pizza") {
    ctx.fillStyle = "#f2b84b";
    ctx.fillRect(x0, y, width, 30);
    ctx.fillStyle = "#c4532c";
    for (let i = 0; i < 12; i++) ctx.fillRect(x0 + 8 + i * 17, y + 7 + (i % 3) * 5, 6, 6);
  } else ctx.drawImage(broth(food).img, x0, y, width, 30);
  ctx.strokeStyle = "#f4ecd8";
  ctx.lineWidth = 2;
  ctx.strokeRect(x0, y, width, 30);
  const part = one * val(o.portion);
  ctx.fillStyle = "#6fe3d8";
  ctx.fillRect(x0, y + 36, part, 12);
  ctx.fillRect(x0, y + 32, 2, 20);
  ctx.fillRect(x0 + part - 2, y + 32, 2, 20);
  label(ctx, text(o.portion), Math.max(x0 + 18, x0 + part / 2), y + 65, 20, "#9ff0e6");
  ctx.fillStyle = "#0b2a30";
  for (let m = 1; m < total; m++) ctx.fillRect(x0 + m * one - 2, y - 4, 4, 38);
  if (missesOn(w) > 1) for (let m = 1; m < o.portion.d; m++) ctx.fillRect(x0 + (m * one) / o.portion.d - 0.8, y, 1.6, 30);
}

/* ---------- moving scenery ---------- */
function bulbs(ctx, t, lit, low) {
  // The lights over the street come on, order by order, and stay on.
  for (let row = 0; row < 2; row++) {
    const y0 = WINDOW.y + 14 + row * 26;
    ctx.strokeStyle = "rgba(4,20,28,.75)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let k = 0; k < 3; k++) {
      const x = WINDOW.x - 10 + k * 150 - row * 60;
      ctx.moveTo(x, y0);
      ctx.quadraticCurveTo(x + 75, y0 + 34, x + 150, y0);
    }
    ctx.stroke();
    for (let i = 0; i < 15; i++) {
      const u = (i + 0.5) / 5;
      const k = Math.floor(u);
      const f = u - k;
      const x = WINDOW.x - 10 + u * 150 - row * 60;
      const y = y0 + 4 * 17 * f * (1 - f) + 4;
      const on = (i + row * 15) / 30 < lit;
      const c = BULB[(i + row) % 3];
      if (on && !low) glow(ctx, x, y, 17, c, motion.calm ? 0.7 : 0.62 + Math.sin(t * 2 + i * 1.7) * 0.14);
      ctx.fillStyle = on ? "#fff3cf" : "#4c6a66";
      ctx.beginPath();
      ctx.arc(x, y + 1.5, on ? 3.1 : 2.6, 0, 7);
      ctx.fill();
    }
  }
}
const BULB = ["rgba(255,206,110,.9)", "rgba(255,160,90,.9)", "rgba(140,230,210,.8)"];

function passers(ctx, t, drift) {
  if (motion.low) return;
  for (let i = 0; i < 4; i++) {
    const d = i % 2 ? 1 : -1;
    const u = ((motion.calm ? 3 : t) * (0.018 + i * 0.004) + i * 0.27) % 1;
    const x = WINDOW.x + drift + (d > 0 ? u : 1 - u) * (WINDOW.w + 80) - 40;
    const y = WINDOW.y + 306;
    const step = motion.calm ? 0.4 : Math.sin(t * 5 + i * 2);
    ctx.fillStyle = ctx.strokeStyle = PASS[i];
    ctx.lineCap = "round";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x, y - 26);
    ctx.lineTo(x + step * 7, y);
    ctx.moveTo(x, y - 26);
    ctx.lineTo(x - step * 7, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(x, y - 38, 8.6, 16, d * 0.06, 0, 7);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + d * 2, y - 61 - Math.abs(step), 7.4, 0, 7);
    ctx.fill();
    ctx.fillStyle = "rgba(255,206,130,.55)";
    ctx.beginPath();
    ctx.ellipse(x - d * 5, y - 42, 2, 13, d * 0.06, 0, 7);
    ctx.fill();
  }
}
const PASS = ["#24505a", "#5e3a2a", "#2d5a4c", "#3e4a3a"];

function burner(ctx, t, low) {
  const calm = motion.calm;
  for (let i = 0; i < 2; i++) {
    const x = 62 + i * 78;
    for (let k = 0; k < 5; k++) {
      const h = 9 + (calm ? 0 : Math.sin(t * 17 + k * 2 + i) * 3);
      ctx.fillStyle = k % 2 ? "#7fe0ee" : "#ffb347";
      ctx.beginPath();
      ctx.moveTo(x - 20 + k * 10 - 4, 409);
      ctx.quadraticCurveTo(x - 20 + k * 10, 409 - h * 1.6, x - 20 + k * 10 + 4, 409);
      ctx.fill();
    }
    // A pot at a simmer: the lid lifts and drops.
    const lid = calm ? 0 : Math.max(0, Math.sin(t * 6 + i * 2)) * 2.4;
    ctx.fillStyle = i ? "#a5552f" : "#3f6d70";
    rr(ctx, x - 28, 366, 56, 36, 6);
    ctx.fill();
    ctx.fillStyle = i ? "#e29a68" : "#8fbcb8";
    rr(ctx, x - 24, 369, 9, 28, 4);
    ctx.fill();
    ctx.fillStyle = "rgba(4,20,28,.32)";
    rr(ctx, x + 8, 368, 18, 32, 5);
    ctx.fill();
    ctx.fillStyle = i ? "#c06d41" : "#5a8d8e";
    ctx.beginPath();
    ctx.ellipse(x, 366 - lid, 30, 6.4, 0, 0, 7);
    ctx.fill();
    ctx.fillStyle = "#e9c06a";
    ctx.beginPath();
    ctx.arc(x, 358 - lid, 4, 0, 7);
    ctx.fill();
    if (!low && !calm) steam(ctx, x + 10, 356, t + i, 1.5);
  }
}

/** Three wisps that rise, lean and fade; drawn from one baked glow. */
function steam(ctx, x, y, t, k) {
  for (let i = 0; i < 3; i++) {
    const u = (t * 0.42 + i / 3) % 1;
    glow(ctx, x + Math.sin(u * 5 + i * 2) * 7 * k, y - u * 46 * k, (7 + u * 15) * k, "rgba(255,246,226,.5)", Math.sin(u * Math.PI) * 0.5);
  }
}

function lamps(ctx, t, low) {
  const l = lamp();
  for (let i = 0; i < 2; i++) {
    const x = i ? 1010 : 330;
    const a = motion.calm || motion.plain ? 0 : Math.sin(t * 0.9 + i * 2) * 0.035;
    ctx.save();
    ctx.translate(x, 40);
    ctx.rotate(a);
    ctx.strokeStyle = "#0b2228";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 34);
    ctx.stroke();
    ctx.drawImage(l.img, -42, 30, 84, 60);
    if (!low) {
      glow(ctx, 0, 78, 66, "rgba(255,226,160,.85)", 0.85);
    }
    ctx.restore();
  }
}

/* ---------- the lever ---------- */
const KNOB = { x: 0, y: 0 };
function leverKnob(age, busy) {
  const k = age < 9 && (busy || age < 1) ? strike(age, PULL) : 0;
  const back = busy ? 0 : span(age, 0.7, 1.1);
  const a = -0.12 + 1.0 * k * (1 - back);
  KNOB.a = a;
  KNOB.x = STATIONS.serve + 64 + Math.sin(a) * 33;
  KNOB.y = COUNTER_Y + 8 - Math.cos(a) * 33;
}
const PULL = { wind: 0.22, windT: 0.14, strikeT: 0.09, ring: 0.2, settleT: 0.5 };
function lever(ctx, age, busy) {
  leverKnob(motion.calm ? (busy ? 5 : 99) : age, busy);
  const x = STATIONS.serve + 64;
  const y = COUNTER_Y + 8;
  ctx.fillStyle = "rgba(2,13,18,.4)";
  ctx.beginPath();
  ctx.ellipse(x + 6, y + 4, 27, 6, 0, 0, 7);
  ctx.fill();
  ctx.fillStyle = "#7c5a1c";
  rr(ctx, x - 21, y - 11, 42, 15, 5);
  ctx.fill();
  ctx.fillStyle = "#f0c66c";
  rr(ctx, x - 19, y - 10, 30, 6, 3);
  ctx.fill();
  ctx.lineCap = "round";
  ctx.strokeStyle = "#33494a";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(x, y - 6);
  ctx.lineTo(KNOB.x, KNOB.y);
  ctx.stroke();
  ctx.strokeStyle = "#b9cdc8";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - 1.6, y - 7);
  ctx.lineTo(KNOB.x - 1.6, KNOB.y);
  ctx.stroke();
  ctx.fillStyle = "#8f2f18";
  ctx.beginPath();
  ctx.arc(KNOB.x, KNOB.y, 10, 0, 7);
  ctx.fill();
  ctx.fillStyle = "#e8643c";
  ctx.beginPath();
  ctx.arc(KNOB.x - 1.4, KNOB.y - 1.6, 7.8, 0, 7);
  ctx.fill();
  ctx.fillStyle = "rgba(255,240,214,.85)";
  ctx.beginPath();
  ctx.arc(KNOB.x - 4, KNOB.y - 4.4, 2.2, 0, 7);
  ctx.fill();
}

/* ---------- when it is not enough ---------- */
/** Too thin to see: a magnifying glass comes out, and it truly is that thin. */
function lens(ctx, S, w, last, food, since, t) {
  const k = motion.calm ? 1 : outBack(span(since, 0.9, 1.35));
  if (k <= 0) return;
  const n = last.got.length;
  spot(n > 8 ? Math.ceil(n / 2) + 1 : Math.min(1, n - 1), n);
  const x = SPOT.x + (motion.calm ? 0 : Math.sin(t * 1.4) * 5);
  const y = SPOT.y - 96;
  const r = 54 * k;
  ctx.lineCap = "round";
  ctx.strokeStyle = "#5a3318";
  ctx.lineWidth = 13 * k;
  ctx.beginPath();
  ctx.moveTo(x + r * 0.74, y + r * 0.74);
  ctx.lineTo(x + r * 1.3, y + r * 1.36);
  ctx.stroke();
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 7);
  ctx.fillStyle = "#17464c";
  ctx.fill();
  ctx.clip();
  serving(ctx, food, x, y + 36 * k, 1.9 * k, val(last.got[1] ?? last.got[0]), val(last.full), true, t);
  ctx.fillStyle = "rgba(255,255,255,.13)";
  ctx.beginPath();
  ctx.ellipse(x - r * 0.3, y - r * 0.45, r * 0.5, r * 0.24, -0.6, 0, 7);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = "#7c5a1c";
  ctx.lineWidth = 9 * k;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 7);
  ctx.stroke();
  ctx.strokeStyle = "#ffdc8c";
  ctx.lineWidth = 3.4 * k;
  ctx.beginPath();
  ctx.arc(x, y, r + 1, 2.5, 5.2);
  ctx.stroke();
}
/** Food left and nobody eating it: the alley cat comes for the leftovers. */
function cat(ctx, since, t) {
  const calm = motion.calm;
  const k = calm ? 1 : outBack(span(since, 0.7, 1.15));
  if (k <= 0) return;
  const jolt = calm ? 0 : (since < 2.6 ? 1 : 0.45) * (3 + Math.abs(Math.sin(t * 17)) * 9);
  const x = TANK.x + 58;
  const y = TANK.y - 25 - jolt;
  ctx.save();
  ctx.translate(x, y + (1 - k) * 60);
  ctx.scale(1.15, 1.15 * k);
  ctx.lineCap = "round";
  ctx.strokeStyle = "#b9622a";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(24, -4);
  const w = calm ? 0 : Math.sin(t * 3.4) * 9;
  ctx.bezierCurveTo(46, -2, 40 + w, -22, 50 + w, -32);
  ctx.stroke();
  ctx.fillStyle = "#d9823c";
  ctx.beginPath();
  ctx.ellipse(8, -11, 23, 13, 0, 0, 7);
  ctx.fill();
  ctx.strokeStyle = "#a85424";
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    ctx.moveTo(8 + i * 8, -22 + i);
    ctx.lineTo(6 + i * 8, -13);
  }
  ctx.stroke();
  // Head down toward the glass, watching the food.
  const nod = calm ? 0 : Math.sin(t * 2.2) * 2;
  ctx.translate(-18, -22 + nod);
  ctx.fillStyle = "#d9823c";
  ctx.beginPath();
  ctx.moveTo(-12, -4);
  ctx.lineTo(-12, -19);
  ctx.lineTo(-2, -10);
  ctx.lineTo(3, -10);
  ctx.lineTo(12, -19);
  ctx.lineTo(13, -4);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, 0, 14.5, 12.5, 0, 0, 7);
  ctx.fill();
  ctx.fillStyle = "#f7e2b8";
  ctx.beginPath();
  ctx.ellipse(-1, 5, 8, 5.6, 0, 0, 7);
  ctx.fill();
  const shut = !calm && t % 3.1 < 0.13;
  for (let d = -1; d < 2; d += 2) {
    ctx.fillStyle = "#f6f0c4";
    ctx.beginPath();
    ctx.ellipse(d * 6 - 1, -2.4, 3.7, shut ? 0.6 : 4, 0, 0, 7);
    ctx.fill();
    ctx.fillStyle = "#17232a";
    ctx.beginPath();
    ctx.ellipse(d * 6 - 1, -1.4, 2, shut ? 0.4 : 3, 0, 0, 7);
    ctx.fill();
  }
  ctx.fillStyle = "#b4443a";
  ctx.beginPath();
  ctx.ellipse(-1, 3, 2.2, 1.5, 0, 0, 7);
  ctx.fill();
  // The tip of a tongue: this is going to be delicious.
  ctx.beginPath();
  ctx.ellipse(1, 8.4 + (calm ? 1 : Math.max(0, Math.sin(t * 7)) * 1.6), 2.2, 2.6, 0, 0, 7);
  ctx.fill();
  ctx.restore();
}
/** Nothing in the last bowl but a moth. */
function moth(ctx, n, since, t) {
  if (since < 0.7) return;
  spot(n - 1, n);
  const u = Math.min(6, since - 0.7);
  const x = SPOT.x + (motion.calm ? 14 : Math.sin(u * 2.1) * 26);
  const y = SPOT.y - 44 - (motion.calm ? 16 : outRise(u) * 74 + Math.sin(u * 5) * 7);
  const f = motion.calm ? 0.8 : Math.abs(Math.sin(t * 19));
  ctx.fillStyle = "#e9d7a8";
  for (let d = -1; d < 2; d += 2) {
    ctx.beginPath();
    ctx.ellipse(x + d * 6 * f, y - 2, 7.6 * f + 1, 6.4, d * 0.5, 0, 7);
    ctx.fill();
  }
  ctx.fillStyle = "#6b4022";
  ctx.beginPath();
  ctx.ellipse(x, y, 1.9, 6, 0, 0, 7);
  ctx.fill();
}
const outRise = (u) => 1 - Math.exp(-u * 0.9);
export { RAIL_Y, slicePie };
