// The Final Reality — what goes on, in which order: the whole orrery, one wheel up close
// with its machine, and the ending. Reads the world, never writes it.

import { drawOri, drawWren } from "../../runtime/art.js";
import { ease, span } from "../../runtime/feel.js";
import { glow } from "../../runtime/light.js";
import { putAt } from "../../runtime/materials.js";
import { bake, C, clamp01, disc, INK, sign, solid } from "./kit.js";
import { machineOf } from "./machines.js";
import { drawClouds, drawSky, drawSun, frameSprite, planet, wheelSprite } from "./orrery.js";
import { wheelOf } from "./place.js";
import { RUN, task, whole } from "./rules.js";

const TAU = Math.PI * 2;
/** The pawl's place on the rim, and one notch. */
const PAWL = -0.62;
const NOTCH = 0.62;
const BIG = { x: 344, y: 208, r: 232 };

/** What is only seen: how close we are, how bright the day is, how far wheels have turned. */
export class Stage {
  constructor() {
    this.z = 0;
    this.near = 0;
    this.day = 0;
    this.last = 0;
    this.turn = new Float64Array(8);
    this.shown = -1;
    this.wren = { x: 0, y: 0, face: 1, vx: 0, vy: 0, ground: 1, dash: 0, landed: 99, t: 0, scale: 1, pose: "", hand: null, look: null };
    this.hand = { x: 0, y: 0 };
    this.look = { x: 0, y: 0 };
    this.ori = { x: 0, y: 0, face: 1, mood: "curious", t: 0, scale: 0.9, free: true };
    this.p = { set: true, t: 0, now: 0, calm: false, grab: -1, j: null };
  }
  /** A level begins: from the whole machine, and in. */
  reset() {
    this.z = 0;
    this.near = 0;
  }
}

/** How much of the machine runs: before this level's four, and with those done. */
const running = (w, i) => {
  const mine = i - (w.level % 2) * 4;
  if (mine >= 0 && mine < 4) return w.done[mine];
  return whole(w) ? 1 : 0;
};
const total = (w) => (whole(w) ? 4 : 0) + w.done[0] + w.done[1] + w.done[2] + w.done[3];

export function drawScene(ctx, w, t, l, v) {
  const s = v.stage;
  const dt = Math.max(0, Math.min(0.1, t - s.last));
  s.last = t;
  const end = w.phase === "finale" ? w.t / 60 : 0;
  s.near = w.at >= 0 ? 1 : 0;
  if (v.calm) s.z = s.near;
  else s.z += Math.sign(s.near - s.z) * Math.min(Math.abs(s.near - s.z), dt / (s.near ? 1.1 : 0.8));
  const day = total(w) / 8;
  s.day = v.calm ? day : s.day + (day - s.day) * ease(1.6, dt);
  for (let i = 0; i < 8; i++) if (running(w, i) && !v.calm && (!end || !whole(w) || end > i * 0.45 || i < 4)) s.turn[i] += dt * (i % 2 ? -1 : 1) * (0.5 + 26 / l.wheels[i].r) * (end ? 1 + clamp01(end / 5) : 1);
  const z = v.title ? 0 : s.z;
  const night = end && whole(w) ? span(end, 8, 10) * (1 - span(end, 12.4, 14.4)) : 0;
  drawSky(ctx, l.W, l.H, s.day, night);
  if (z < 0.72) hall(ctx, w, t, l, v, z, end, night);
  if (z > 0.3) {
    ctx.globalAlpha = 1;
    bench(ctx, w, t, l, v, span(z, 0.32, 0.75));
  }
}

// ---------- the whole machine ----------
function hall(ctx, w, t, l, v, z, end, night) {
  const s = v.stage;
  const at = w.at >= 0 ? wheelOf(w, w.at) : s.shown;
  if (w.at >= 0) s.shown = at;
  ctx.save();
  if (z > 0 && at >= 0) {
    const h = l.wheels[at];
    const u = z * z * (3 - 2 * z);
    const k = 1 + 3.2 * u;
    // The chosen wheel glides to the middle of the scene while everything grows around it.
    ctx.translate(h.x + (l.scene / 2 - h.x) * u - h.x * k, h.y + (l.H * 0.5 - h.y) * u - h.y * k);
    ctx.scale(k, k);
  }
  if (end && !v.calm) {
    // The ending starts close to Wren and draws back until the whole machine is in sight.
    const k = 1 + 0.42 * (1 - span(end, 0.6, 5)) ** 2 + 0.03 * Math.sin(end * 0.5);
    ctx.translate(l.sun.x * (1 - k), l.H * 0.62 * (1 - k));
    ctx.scale(k, k);
  }
  drawClouds(ctx, l.W, l.H, t, false);
  const lit = Math.min(1, total(w) / 8 + (end ? span(end, 1, 4) * 0.4 : 0));
  rings(ctx, l, t, v.calm, lit, end);
  const f = frameSprite(l);
  ctx.drawImage(f.img, 0, 0, f.w, f.h);
  if (end || total(w) === 8) orbit(ctx, w, t, l, v, end, false);
  if (end > 15 && whole(w)) beams(ctx, l, span(end, 15, 16.4));
  drawSun(ctx, l.sun, lit, t, v.calm);
  for (let i = 0; i < 8; i++) {
    const h = l.wheels[i];
    const on = running(w, i);
    const mine = i - (w.level % 2) * 4;
    const open = mine >= 0 && mine < 4 && !on;
    if (open && !v.title) glow(ctx, h.x, h.y, h.r * (1.55 + (v.calm ? 0 : 0.08 * Math.sin(t * 3 + i))), "rgba(255,220,120,.95)", v.sel === mine ? 1 : 0.75);
    // A stopped wheel strains against its fault now and then.
    const tug = open && !v.calm ? Math.max(0, Math.sin(t * 0.9 + i * 1.7) - 0.9) * Math.sin(t * 40) * 0.12 : 0;
    // In the ending each wheel swells as it joins in, and shines while it is night.
    const join = end ? Math.sin(Math.PI * span(end, 0.5 + i * 0.45, 1.3 + i * 0.45)) * (whole(w) || i < 4 ? 1 : 0) : 0;
    if (join || night) glow(ctx, h.x, h.y, h.r * 1.75, "rgba(255,222,130,.95)", Math.max(join, night * 0.85));
    const big = 1 + 0.09 * (v.calm ? 0 : join);
    putAt(ctx, wheelSprite(i, h.r), h.x, h.y, big, big, s.turn[i] + i * 0.4 + tug);
    if (!v.title && !end && (open || on)) sign(ctx, v.names[i], h.x, h.y, l.wide ? 18 : 19, open ? C.goldLt : "#cfeccb");
    if (open && v.sel === mine && v.keys) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.r + 7, 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = "#ffe09a";
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
  }
  if (end || total(w) === 8) orbit(ctx, w, t, l, v, end, true);
  drawClouds(ctx, l.W, l.H, t, true, true);
  if (l.wide || v.title || end) {
    const q = l.person;
    hero(ctx, s, q.x - 20, q.y + 6, q.s, t, end ? "celebrate" : "", null, end ? null : l.sun, l.wide || end);
  }
  if (end) petals(ctx, l, t, end, v.calm);
  ctx.restore();
}
function hero(ctx, s, x, y, scale, t, pose, hand, look, ori = true) {
  const p = s.wren;
  p.x = x;
  p.y = y;
  p.scale = scale;
  p.t = t;
  p.pose = pose;
  p.hand = hand;
  if (look) {
    s.look.x = look.x;
    s.look.y = look.y;
    p.look = s.look;
  } else p.look = null;
  drawWren(ctx, p);
  if (!ori) return;
  const o = s.ori;
  o.x = x + 62;
  o.y = y - 92;
  o.t = t;
  o.face = -1;
  drawOri(ctx, o);
}
/** Three great hoops round the sun, turning like a gyroscope. */
function rings(ctx, l, t, calm, lit, end) {
  const { x, y } = l.sun;
  const spin = calm ? 0.6 : t * (0.12 + 0.3 * lit + (end ? 0.5 : 0));
  for (let i = 0; i < 3; i++) {
    const R = (l.wide ? 225 : 190) + i * 26;
    const k = Math.abs(Math.cos(spin * (1 + i * 0.3) + i * 1.1)) * 0.9 + 0.08;
    for (const [q, c] of HOOP) {
      ctx.strokeStyle = c;
      ctx.lineWidth = q;
      ctx.beginPath();
      ctx.ellipse(x, y, R, R * k, 0.5 * i - 0.4, 0, TAU);
      ctx.stroke();
    }
  }
}
const HOOP = [[9, INK], [5, C.gold]];
/** The little worlds: back half behind the wheels, front half before them. */
function orbit(ctx, w, t, l, v, end, front) {
  const rx = l.wide ? 432 : 218;
  const ry = l.wide ? 128 : 236;
  const n = whole(w) ? 8 : 4;
  // In the last seconds they draw level: eight worlds in one line of light.
  const line = whole(w) ? span(end, 14.5, 16.4) : 0;
  for (let i = 0; i < n; i++) {
    const show = end ? span(end, 1.5 + i * 0.4, 2.6 + i * 0.4) : 1;
    if (!show) continue;
    const a = (v.calm ? 0 : (end || t) * (0.55 + 0.05 * (7 - i))) + (i * TAU) / n;
    const back = Math.sin(a) < 0;
    if (back === front && line < 0.5) continue;
    if (line >= 0.5 && !front) continue;
    const q = 0.72 + 0.28 * Math.sin(a);
    const x = l.sun.x + Math.cos(a) * rx * (0.62 + i * 0.05) * (1 - line) + (i - 3.5) * (l.wide ? 104 : 54) * line;
    const y = l.sun.y + 26 + Math.sin(a) * ry * (0.62 + i * 0.05) * (1 - line) + line * (l.wide ? 0 : 20);
    const r = l.wide ? 21 : 18;
    putAt(ctx, planet(i, r), x, y, show * (q + line * 0.3), show * (q + line * 0.3));
  }
}
function beams(ctx, l, u) {
  const { x, y } = l.sun;
  ctx.save();
  ctx.globalAlpha = 0.5 * u;
  ctx.fillStyle = "#fff0b4";
  for (let i = 0; i < 8; i++) {
    const h = l.wheels[i];
    const a = Math.atan2(h.y - y, h.x - x);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a - 0.08) * 900 * u, y + Math.sin(a - 0.08) * 900 * u);
    ctx.lineTo(x + Math.cos(a + 0.08) * 900 * u, y + Math.sin(a + 0.08) * 900 * u);
    ctx.fill();
  }
  ctx.restore();
}
/** Paper lanterns go up from the clouds. */
function petals(ctx, l, t, end, calm) {
  const n = l.wide ? 22 : 14;
  for (let i = 0; i < n; i++) {
    const rise = calm ? 0.2 + (i % 5) * 0.16 : ((end * (0.05 + (i % 4) * 0.014) + i * 0.137) % 1.1) - 0.05;
    const show = span(end, 3 + (i % 6) * 0.6, 5 + (i % 6) * 0.6);
    if (!show) continue;
    const x = ((i * 0.618) % 1) * l.W + (calm ? 0 : Math.sin(t * 0.8 + i) * 12);
    const y = l.H * (1.02 - rise);
    ctx.globalAlpha = show;
    glow(ctx, x, y, 26, "rgba(255,214,120,.9)", 0.7 * show);
    ctx.globalAlpha = show;
    solid(ctx, x - 8, y - 10, 16, 20, 6, i % 3 ? "#ffd27a" : "#f2a583", "rgba(255,252,230,.7)", 1.8);
    ctx.globalAlpha = 1;
  }
}

// ---------- one wheel, up close ----------
function bench(ctx, w, t, l, v, a) {
  const s = v.stage;
  const k = task(w) || v.lastTask;
  if (!k) return;
  const at = w.at >= 0 ? wheelOf(w, w.at) : s.shown;
  const shown = w.at >= 0;
  const p = s.p;
  p.set = v.live;
  p.now = t;
  p.t = shown ? w.t / 60 : 9;
  p.calm = v.calm && w.phase !== "set";
  p.grab = v.grab;
  p.j = v.j;
  if (!p.set && !p.j) return;
  ctx.save();
  ctx.globalAlpha = a;
  if (a < 1) {
    const q = 0.8 + 0.2 * a;
    ctx.translate((l.scene / 2) * (1 - q), l.H * 0.5 * (1 - q));
    ctx.scale(q, q);
  }
  if (!(a < 1)) drawClouds(ctx, l.W, l.H, t, false);
  ctx.save();
  ctx.translate(l.ox, l.oy);
  ctx.scale(l.k, l.k);
  // The great wheel stands behind its machine, and turns by what it is given.
  const moved = p.set ? 0 : turned(p, v.j, w.phase);
  putAt(ctx, wheelSprite(at, BIG.r), BIG.x, BIG.y, 1, 1, moved);
  if (a >= 1) {
    ctx.fillStyle = "rgba(255,243,214,.34)";
    ctx.beginPath();
    ctx.arc(BIG.x, BIG.y, BIG.r * 0.88, 0, TAU);
    ctx.fill();
  }
  const m = PAWL - NOTCH + moved;
  const home = !p.set && v.j.ok && p.t > 1.6;
  if (home) glow(ctx, BIG.x + Math.cos(PAWL) * BIG.r, BIG.y + Math.sin(PAWL) * BIG.r, 74, "rgba(255,236,160,.95)", 0.9);
  disc(ctx, BIG.x + Math.cos(m) * BIG.r * 0.93, BIG.y + Math.sin(m) * BIG.r * 0.93, 12, home ? "#fff3b0" : C.gold, 3);
  ctx.save();
  ctx.translate(BIG.x + Math.cos(PAWL) * (BIG.r + 4), BIG.y + Math.sin(PAWL) * (BIG.r + 4));
  ctx.rotate(PAWL);
  ctx.beginPath();
  ctx.moveTo(-6, 0);
  ctx.lineTo(24, -13);
  ctx.lineTo(24, 13);
  ctx.closePath();
  ctx.fillStyle = home ? "#7bd08a" : C.terra;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.restore();
  // The deck.
  const x0 = l.wide ? -40 : 90;
  const d = bake.get("deck", 700, 26, (g) => {
    solid(g, 2, 2, 696, 20, 6, "#a8703f", "rgba(255,226,170,.55)", 2.6);
    for (let i = 1; i < 12; i++) disc(g, i * 58, 13, 3, C.goldLt, 1.4);
  });
  ctx.drawImage(d.img, x0, 404, d.w, d.h);
  machineOf(k).draw(ctx, k, v.draft, p, v.labels);
  ctx.restore();
  drawClouds(ctx, l.W, l.H, t, true, true);
  lever(ctx, l, w, p, v, t);
  ctx.restore();
}
/** The great wheel's angle after the lever: a pull, then exactly as far as the value takes it. */
export function turned(p, j, phase) {
  const u = p.calm ? 1 : clamp01((p.t - 1.35) / 0.7);
  const e = u * u * (3 - 2 * u);
  const past = p.t - RUN / 60;
  if (j.ok) return NOTCH * e + (past > 0.5 && !p.calm && phase === "won" ? 0.012 * Math.sin(past * 5) : 0);
  // It lurches there, shudders, and is held.
  return NOTCH * j.f * e + (past > 0 && past < 0.8 && !p.calm ? Math.sin(past * 46) * 0.018 * (0.8 - past) : 0);
}
function lever(ctx, l, w, p, v, t) {
  const s = v.stage;
  const { x, y } = l.lever;
  const u = p.set ? 0 : p.calm ? 1 : clamp01(p.t / 0.22);
  const len = l.wide ? 86 : 58;
  const a = -0.42 + u * 1.0;
  const hx = x + Math.sin(a) * len;
  const hy = y - 12 - Math.cos(a) * len;
  if (!l.wide) solid(ctx, -20, y, 190, 30, 6, "#a8703f", "rgba(255,226,170,.55)", 2.6);
  if (p.set) glow(ctx, hx, hy, 34, "rgba(255,226,140,.95)", 0.8);
  ctx.lineCap = "round";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(x, y - 8);
  ctx.lineTo(hx, hy);
  ctx.stroke();
  ctx.strokeStyle = "#d9e4dc";
  ctx.lineWidth = 7;
  ctx.stroke();
  disc(ctx, hx, hy, 12, C.terra, 2.6);
  solid(ctx, x - 19, y - 16, 38, 18, 7, C.gold, C.goldLt);
  s.hand.x = hx;
  s.hand.y = hy;
  const busy = !p.set && w.phase === "run";
  s.look.x = v.gaze.x;
  s.look.y = v.gaze.y;
  hero(ctx, s, l.wren.x, l.wren.y, l.wren.s, t, w.phase === "won" ? "celebrate" : "", busy || p.set ? s.hand : null, s.look, false);
}
