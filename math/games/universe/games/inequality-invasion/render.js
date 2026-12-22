// Inequality Invasion — drawing. Reads the world, never writes it.
// Lantern Valley before dawn. A boardwalk carries the glimmers past the student's
// gate and over a machine that obeys only the situation: a rope bridge with a
// limit line under it, a flower door on a step, a balance. Every garden that is
// lit stays lit, warms the sky, and opens the promenade in flower; every level
// finished lights one house on the far hill.
//
// Sprites (glows, flowers, sky, hills) are painted once; nothing here allocates
// per frame. Timed motion comes from world ticks, so a replay looks the same.

import { drawOri, drawWren, label, layer, PAL, rr, shadow, silhouette, tile } from "../../runtime/art.js";
import { H, W } from "../../runtime/chrome.js";
import { AT, FLOOR, machinesOf, PATH_Y, ROOM } from "./levels.js";
import { closed, exprAt, ruleText, upward, valueAt } from "./math.js";
import { FALL, FLY, HALF, SETTLE, TEST, WAVE } from "./rules.js";

const RIDE = PATH_Y - 26; // a glimmer's middle while it is on the boardwalk
const STREAM_Y = 470;
const LIMIT = 30; // how far the bridge may sag before its deck meets the limit line
const DARK = "#0d1b2e";
const TAU = Math.PI * 2;

let art = null;
let dawn = 0;

// ---------- sprites ----------
function glowSprite(color) {
  return layer(128, 128, (g) => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, color);
    r.addColorStop(0.45, `${color}66`);
    r.addColorStop(1, `${color}00`);
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
  });
}

function strip(stops) {
  return layer(4, 540, (g) => {
    const s = g.createLinearGradient(0, 0, 0, 540);
    stops.forEach(([at, c]) => s.addColorStop(at, c));
    g.fillStyle = s;
    g.fillRect(0, 0, 4, 540);
  });
}

function flower(petal, heart) {
  return layer(36, 48, (g) => {
    g.strokeStyle = PAL.sageDeep;
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(18, 48);
    g.quadraticCurveTo(15, 34, 18, 18);
    g.stroke();
    g.fillStyle = PAL.sageDeep;
    g.beginPath();
    g.ellipse(24, 36, 8, 3.4, -0.5, 0, TAU);
    g.fill();
    g.fillStyle = petal;
    for (let i = 0; i < 6; i++) {
      const a = (i * TAU) / 6;
      g.beginPath();
      g.ellipse(18 + Math.cos(a) * 7, 15 + Math.sin(a) * 7, 6, 4, a, 0, TAU);
      g.fill();
    }
    g.fillStyle = heart;
    g.beginPath();
    g.arc(18, 15, 4.5, 0, TAU);
    g.fill();
  });
}

function ridge(w, h, color, a, b, c) {
  return layer(w, h, (g) => {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(0, h);
    for (let x = 0; x <= w; x += 6) {
      const u = (x / w) * TAU;
      g.lineTo(x, h * (0.45 - 0.2 * Math.sin(u * a) - 0.13 * Math.sin(u * b + 1) - 0.07 * Math.cos(u * c)));
    }
    g.lineTo(w, h);
    g.fill();
  });
}

/** Water with depth: pale where it meets the light, dark below; ends fade so rooms blend. */
function waterSprite(deep, light) {
  return layer(620, 58, (g) => {
    const v = g.createLinearGradient(0, 0, 0, 58);
    v.addColorStop(0, light);
    v.addColorStop(0.25, deep);
    v.addColorStop(1, light);
    g.fillStyle = v;
    g.fillRect(0, 0, 620, 58);
    let s = 11;
    for (let i = 0; i < 60; i++) {
      s = (s * 16807) % 2147483647;
      g.fillStyle = `rgba(214,236,240,${0.05 + (i % 4) * 0.03})`;
      g.fillRect(s % 620, (s >> 9) % 56, 14 + (i % 5) * 7, 1.5);
    }
    g.globalCompositeOperation = "destination-in";
    const h = g.createLinearGradient(0, 0, 620, 0);
    h.addColorStop(0, "rgba(0,0,0,0)");
    h.addColorStop(0.06, "#000");
    h.addColorStop(0.94, "#000");
    h.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = h;
    g.fillRect(0, 0, 620, 58);
  });
}

/** The promenade: a grassy lip, a cobbled walk, and earth under it. Tiles at 620. */
function groundSprite(grass, stoneA, stoneB, seed, fade) {
  return layer(620, 230, (g) => {
    g.fillStyle = grass;
    g.fillRect(0, 8, 620, 222);
    let s = seed * 977;
    const next = (n) => {
      s = (s * 16807) % 2147483647;
      return s % n;
    };
    for (let row = 0; row < 3; row++)
      for (let i = 0; i < 16; i++) {
        g.fillStyle = next(2) ? stoneA : stoneB;
        g.beginPath();
        g.ellipse(((i * 38.75 + row * 19) % 620) + 19, 24 + row * 13, 18 - next(3), 5.4, 0, 0, TAU);
        g.fill();
      }
    const earth = g.createLinearGradient(0, 60, 0, 230);
    earth.addColorStop(0, "rgba(9,20,30,0.35)");
    earth.addColorStop(1, "rgba(9,20,30,0.95)");
    g.fillStyle = earth;
    g.fillRect(0, 60, 620, 170);
    // Blades along both edges.
    for (let i = 0; i < 150; i++) {
      const x = i * 4.13;
      const h = 5 + next(8);
      g.strokeStyle = i % 3 ? PAL.sageDeep : "#3e6b57";
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x, 11);
      g.quadraticCurveTo(x + 1, 11 - h / 2, x + next(6) - 3, 11 - h);
      g.moveTo(x + 2, 66);
      g.quadraticCurveTo(x + 3, 66 - h / 2, x + next(8) - 3, 64 - h);
      g.stroke();
    }
    if (!fade) return;
    g.globalCompositeOperation = "destination-in";
    const ends = g.createLinearGradient(0, 0, 620, 0);
    ends.addColorStop(0, "rgba(0,0,0,0)");
    ends.addColorStop(fade, "#000");
    ends.addColorStop(1 - fade, "#000");
    ends.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = ends;
    g.fillRect(0, 0, 620, 230);
  });
}

/** One gate arch in cut stone, 92 x 150, its opening centred. */
function stoneSprite() {
  return layer(184, 300, (g) => {
    g.scale(2, 2);
    const block = (x, y, w, h, i) => {
      g.fillStyle = ["#7c8ca6", "#8b9ab3", "#6f7f9a"][i % 3];
      rr(g, x, y, w, h, 3);
      g.fill();
      g.fillStyle = "rgba(244,236,216,0.22)";
      g.fillRect(x + 2, y + 1.5, w - 4, 2);
    };
    for (let i = 0; i < 6; i++) {
      block(4, 58 + i * 15.4, 14, 14, i);
      block(74, 58 + i * 15.4, 14, 14, i + 1);
    }
    for (let i = 0; i < 9; i++) {
      g.save();
      g.translate(46, 56);
      g.rotate(Math.PI + ((i + 0.5) * Math.PI) / 9);
      g.fillStyle = i === 4 ? PAL.gold : ["#7c8ca6", "#8b9ab3", "#6f7f9a"][i % 3];
      rr(g, 28, -6.6, i === 4 ? 18 : 14, 13.2, 3);
      g.fill();
      g.restore();
    }
    // Vines on one foot.
    g.strokeStyle = PAL.sageDeep;
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(8, 148);
    g.bezierCurveTo(22, 126, -2, 108, 14, 84);
    g.stroke();
    g.fillStyle = PAL.sage;
    for (let i = 0; i < 6; i++) {
      g.beginPath();
      g.ellipse(9 + (i % 2) * 8, 142 - i * 10, 5, 2.8, i, 0, TAU);
      g.fill();
    }
  });
}

function fernSprite() {
  return layer(170, 120, (g) => {
    g.strokeStyle = "#0a1c24";
    g.lineCap = "round";
    for (let f = 0; f < 5; f++) {
      const a = -Math.PI / 2 + (f - 2) * 0.42;
      for (let i = 0; i < 14; i++) {
        const d = i * 7;
        const x = 85 + Math.cos(a + i * 0.02 * (f - 2)) * d;
        const y = 120 + Math.sin(a) * d;
        const l = 15 - i;
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(x - l, y - l * 0.5);
        g.lineTo(x, y);
        g.lineTo(x + l, y - l * 0.5);
        g.stroke();
      }
    }
  });
}

function assets() {
  if (art) return art;
  art = {
    teal: glowSprite("#6fe3d8"),
    gold: glowSprite("#f2b84b"),
    terra: glowSprite("#d9734e"),
    cream: glowSprite("#f4ecd8"),
    night: strip([
      [0, "#060d1c"],
      [0.6, "#12294a"],
      [1, "#1c4560"],
    ]),
    morning: strip([
      [0, "#12405c"],
      [0.42, "#2f7d84"],
      [0.72, "#d9a873"],
      [1, "#f2c98a"],
    ]),
    // The far hills change with the lesson, so each part of the valley is its own place.
    far: ["#1b3a58", "#1f4a50", "#34424a", "#2b3e5c"].map((c, i) => ridge(1600, 210, c, 2 + i, 5, 9)),
    near: ["#14304a", "#17403f", "#2c3a3c", "#1f3150"].map((c, i) => ridge(1600, 170, c, 3, 7 + i, 4)),
    trees: silhouette(1600, 90, "#0e2436", 64, (i) => 0.25 + 0.55 * Math.abs(Math.sin(i * 2.7)) ** 2),
    stars: layer(1600, 260, (g) => {
      let s = 7;
      const next = () => {
        s = (s * 16807) % 2147483647;
        return s;
      };
      for (let i = 0; i < 150; i++) {
        g.fillStyle = `rgba(244,236,216,${0.25 + (i % 5) * 0.12})`;
        g.fillRect(next() % 1600, next() % 260, 2, 2);
      }
    }),
    water: waterSprite("#0f3a55", "#1d5c78"),
    waterLit: waterSprite("#1c7484", "#5cb9b4"),
    ground: groundSprite("#1b3a3c", "#2a4d4c", "#24474a", 1, 0),
    groundLit: groundSprite("#2c5a4a", "#6f7f6a", "#5f705f", 5, 0.12),
    stone: stoneSprite(),
    fern: fernSprite(),
    flowers: [
      flower(PAL.gold, PAL.terra),
      flower(PAL.tealGlow, PAL.gold),
      flower(PAL.terra, PAL.cream),
      flower(PAL.cream, PAL.goldDeep),
    ],
  };
  return art;
}

function halo(ctx, img, x, y, r, a) {
  if (a <= 0) return;
  ctx.globalAlpha = a > 1 ? 1 : a;
  ctx.drawImage(img, x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = 1;
}

// ---------- backdrop ----------
export function drawBackdrop(ctx, cam, w, t, v) {
  const a = assets();
  let lit = 0;
  for (let i = 0; i < w.rooms.length; i++) lit += w.rooms[i].done;
  const goal = lit / w.rooms.length;
  dawn = t === 0 || goal < dawn ? goal : dawn + (goal - dawn) * 0.02;
  ctx.drawImage(a.night, 0, 0, W, H);
  ctx.globalAlpha = dawn * 0.92;
  ctx.drawImage(a.morning, 0, 0, W, H);
  ctx.globalAlpha = 1;
  if (v.lowfx) return;
  if (dawn < 0.98) {
    ctx.globalAlpha = 1 - dawn;
    tile(ctx, a.stars, cam.parallax(0.03), 0, W);
    ctx.globalAlpha = 1;
  }
  // Moon by night; the sun comes up behind the hills as gardens light.
  const mx = W * 0.8 + cam.parallax(0.02);
  halo(ctx, a.cream, mx, 120, 60, 0.5 * (1 - dawn));
  ctx.globalAlpha = 1 - dawn;
  ctx.fillStyle = PAL.cream;
  ctx.beginPath();
  ctx.arc(mx, 120, 17, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = 1;
  halo(ctx, a.gold, W * 0.62, 340 - dawn * 110, 190, dawn * 0.95);
  tile(ctx, a.far[v.lesson] || a.far[0], cam.parallax(0.1), 190, W);
  // The village: one house for each level, its window lit for good once the level is done.
  const vx = cam.parallax(0.16);
  tile(ctx, a.near[v.lesson] || a.near[0], vx, 262, W);
  for (let i = 0; i < v.homes.length; i++) {
    const x = 70 + i * 104 + vx;
    if (x < -40 || x > W + 40) continue;
    const y = 318 + Math.sin(i * 2.1) * 14;
    const on = v.lit.includes(v.homes[i].id);
    ctx.fillStyle = "#0c2033";
    ctx.fillRect(x - 13, y - 14, 26, 20);
    ctx.beginPath();
    ctx.moveTo(x - 18, y - 13);
    ctx.lineTo(x, y - 29);
    ctx.lineTo(x + 18, y - 13);
    ctx.fill();
    ctx.fillStyle = on ? PAL.gold : "#1b3650";
    ctx.fillRect(x - 5, y - 8, 10, 10);
    if (on) halo(ctx, a.gold, x, y - 3, 32, 0.75);
  }
  tile(ctx, a.trees, cam.parallax(0.32), 345, W);
  ctx.fillStyle = "#0e2436";
  ctx.fillRect(0, 434, W, H - 434);
  // Mist off the stream, thinning with the light; birds once the valley is waking.
  ctx.fillStyle = "#cfe3ea";
  for (let i = 0; i < 4; i++) {
    ctx.globalAlpha = 0.07 * (1.1 - dawn);
    const x = ((i * 420 + t * (7 + i * 3)) % (W + 700)) - 350;
    ctx.beginPath();
    ctx.ellipse(x, 430 + i * 16, 260, 17, 0, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (dawn > 0.3 && t > 0) {
    ctx.strokeStyle = "#0e2436";
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const x = ((t * 26 + i * 46) % (W + 300)) - 60;
      const y = 150 + i * 11 + Math.sin(t * 0.8 + i) * 8;
      const f = Math.sin(t * 7 + i * 1.7) * 5;
      ctx.beginPath();
      ctx.moveTo(x - 9, y - f);
      ctx.quadraticCurveTo(x - 3, y - 3, x, y);
      ctx.quadraticCurveTo(x + 3, y - 3, x + 9, y - f);
      ctx.stroke();
    }
  }
}

// ---------- text ----------
const widths = new Map();
function widthOf(ctx, text, size) {
  let m = widths.get(size);
  if (!m) widths.set(size, (m = new Map()));
  let n = m.get(text);
  if (n === undefined) {
    ctx.font = `700 ${size}px "Atkinson Hyperlegible", system-ui, sans-serif`;
    m.set(text, (n = ctx.measureText(text).width));
  }
  return n;
}

function say(ctx, text, x, y, size, color = PAL.cream) {
  label(ctx, text, x, y, size, color);
}

/** Words on dark glass, centred on x. */
function board(ctx, text, x, y, size, edge, color) {
  const w = widthOf(ctx, text, size) + 22;
  const h = size + 14;
  ctx.fillStyle = "rgba(9,18,34,0.94)";
  rr(ctx, x - w / 2, y - h / 2, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = edge;
  ctx.lineWidth = 2;
  ctx.stroke();
  say(ctx, text, x, y + 1, size, color);
}

const words = new WeakMap();
/** Every string a room's drawing needs that depends on its numbers, made once. */
function wordsOf(r) {
  let m = words.get(r);
  if (!m) words.set(r, (m = { rule: new Map(), v: new Map() }));
  return m;
}

function ruleWords(r, s) {
  const m = wordsOf(r).rule;
  let text = m.get(s);
  if (!text) m.set(s, (text = ruleText(s, exprAt(r.ops, s.post))));
  return text;
}

/** What has happened to this glimmer, written out and never worked out: "3·6 + 2". */
function trailWords(r, g) {
  if (!g.ops) return "";
  const m = wordsOf(r).v;
  let list = m.get(g.v);
  if (!list) m.set(g.v, (list = []));
  return (list[g.ops] ||= exprAt(r.ops, g.ops, g.v));
}

// ---------- number line ----------
const NUM = Array.from({ length: 80 }, (_, i) => String(i));

/** The gate's graph, drawn from the rule itself: circle at k, shading on the side it accepts. */
function numberLine(ctx, cx, y, s, hot, min) {
  const unit = 17;
  const lo = Math.max(0, s.k - 5);
  const x0 = cx - 5 * unit;
  const x1 = cx + 5 * unit;
  const size = Math.max(15, min);
  ctx.fillStyle = "rgba(9,18,34,0.94)";
  rr(ctx, x0 - 20, y - 18, x1 - x0 + 40, 32 + size, 9);
  ctx.fill();
  ctx.strokeStyle = hot ? PAL.gold : PAL.navy3;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = PAL.cream;
  ctx.fillRect(x0 - 10, y - 1, x1 - x0 + 20, 2);
  for (let i = 0; i <= 10; i++) {
    ctx.fillStyle = PAL.cream;
    ctx.fillRect(x0 + i * unit - 1, y - 6, 2, 12);
    if ((lo + i - s.k) % 2 === 0) say(ctx, NUM[lo + i], x0 + i * unit, y + 10 + size / 2, size);
  }
  const x = x0 + (s.k - lo) * unit;
  if (s.sym !== "=") {
    const up = upward(s.sym);
    const tip = up ? x1 + 8 : x0 - 8;
    const d = up ? 1 : -1;
    ctx.strokeStyle = ctx.fillStyle = PAL.tealGlow;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(tip, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(tip + d * 9, y);
    ctx.lineTo(tip - d * 2, y - 8);
    ctx.lineTo(tip - d * 2, y + 8);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y, 7.5, 0, TAU);
  ctx.fillStyle = closed(s.sym) ? PAL.tealGlow : DARK;
  ctx.fill();
  ctx.strokeStyle = PAL.tealGlow;
  ctx.lineWidth = 3;
  ctx.stroke();
}

// ---------- machines ----------
/** What a machine is doing now: the glimmer on it, how far across, or how long since it gave way. */
const M = { g: null, u: 0, t: 0, ok: 1, total: 0, recoil: 0, leaving: 0 };
function machineState(r, i, mx) {
  const test = r.tests[i];
  M.g = null;
  M.total = test.load;
  M.recoil = -1;
  M.leaving = 0;
  const list = r.run ? r.run.glimmers : null;
  if (!list) return M;
  for (let n = 0; n < list.length; n++) {
    const g = list[n];
    if (g.m !== i) continue;
    if (g.state === "test" || (g.state === "proof" && g.t >= FLY && g.t < FLY + TEST)) {
      M.g = g;
      M.t = g.state === "test" ? g.t : g.t - FLY;
      M.ok = g.state === "proof" ? 1 : g.ok;
      M.u = (g.state === "test" ? g.x - (mx - HALF) : (M.t * 2 * HALF) / TEST) / (2 * HALF);
      M.total = test.load + (r.keep ? 0 : valueAt(r.ops, g.v));
      return M;
    }
    if (g.state === "fall" && g.by < 0) M.recoil = g.t;
    if (g.state === "path" && g.x > mx + HALF && g.x < mx + HALF + 70)
      M.leaving = 1 - (g.x - mx - HALF) / 70;
  }
  return M;
}

const spring = (t) => Math.exp(-t / 11) * Math.cos(t / 3.1);

function sagOf(test, s) {
  const rest = LIMIT * Math.min(1, test.load / test.c);
  if (s.g) {
    const full = Math.min(LIMIT + 14, (LIMIT * s.total) / test.c);
    const sag = rest + (full - rest) * Math.sin(Math.PI * Math.min(1, s.u));
    if (s.ok || s.t < 26) return sag;
    // Past its limit: a strained moment, then it goes.
    const k = Math.min(1, (s.t - 26) / 16);
    return full + Math.sin(s.t * 1.9) * 2 * (1 - k) + k * k * 30;
  }
  if (s.recoil >= 0) return rest + 26 * spring(s.recoil);
  return rest;
}

function openOf(test, s, t, calm) {
  const rest = test.c ? 0.24 * Math.min(1, test.load / test.c) : 0;
  if (s.g) {
    const push = test.c ? 0.3 * Math.min(1, s.total / test.c) : 0.2;
    if (s.t < 16) return rest + ((push - rest) * s.t) / 16;
    if (s.ok) return Math.min(1.12, push + (1 - push) * (1 - spring(s.t - 16)));
    if (s.t < 30) return push + (calm ? 0 : Math.sin(s.t * 1.6) * 0.03);
    return Math.max(rest * 0.4, push - (s.t - 30) * 0.03);
  }
  return Math.max(rest, s.leaving);
}

function tiltOf(test, s) {
  const rest = Math.max(-0.26, ((test.load - test.c) / test.c) * 0.5);
  if (!s.g) return s.recoil >= 0 ? rest + 0.16 * spring(s.recoil) : rest;
  const gap = s.total - test.c;
  const goal = gap === 0 ? 0 : Math.sign(gap) * Math.min(0.26, 0.09 + (Math.abs(gap) / test.c) * 0.5);
  const k = Math.min(1, s.t / 20);
  return rest + (goal - rest) * (1 - (1 - k) ** 3) + (gap === 0 ? 0.07 * spring(s.t) : 0);
}

/** The deck under a glimmer is not flat: how far down it is standing on machine i. */
function standing(r, i, u) {
  const test = r.tests[i];
  if (test.m === "bridge") return sagOf(test, M) * Math.sin(Math.PI * Math.min(1, u));
  if (test.m === "scale") return tiltOf(test, M) * 62 * (u < 0.5 ? 1 : Math.max(0, 1 - (u - 0.5) * 3));
  return test.m === "door" ? 7 * Math.sin(Math.PI * Math.min(1, u)) : 0;
}

function stone(ctx, x, y, text, min) {
  const size = Math.max(15, min);
  const w = Math.max(40, widthOf(ctx, text, size) + 14);
  ctx.fillStyle = "#54637c";
  rr(ctx, x - w / 2, y, w, size + 12, 7);
  ctx.fill();
  ctx.strokeStyle = "#8b9ab3";
  ctx.lineWidth = 2;
  ctx.stroke();
  say(ctx, text, x, y + size / 2 + 7, size);
}

function bridge(ctx, a, mx, test, load, sign, s, min) {
  const sag = sagOf(test, s);
  const broken = s.g && !s.ok && s.t > 30;
  // The limit line: the deck may come down to here.
  const near = sag >= LIMIT - 0.6;
  ctx.strokeStyle = near ? (broken ? PAL.terra : PAL.gold) : "rgba(242,184,75,0.65)";
  ctx.lineWidth = near ? 4 : 2;
  ctx.setLineDash(DASH);
  ctx.beginPath();
  ctx.moveTo(mx - 50, PATH_Y + LIMIT + 6);
  ctx.lineTo(mx + 50, PATH_Y + LIMIT + 6);
  ctx.stroke();
  ctx.setLineDash(SOLID);
  if (near) halo(ctx, broken ? a.terra : a.gold, mx, PATH_Y + LIMIT, 70, 0.55);
  // What is on the bridge already hangs under its middle.
  if (load) {
    ctx.strokeStyle = "#8b9ab3";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(mx - 12, PATH_Y + sag);
    ctx.lineTo(mx - 16, PATH_Y + sag + 16);
    ctx.moveTo(mx + 12, PATH_Y + sag);
    ctx.lineTo(mx + 16, PATH_Y + sag + 16);
    ctx.stroke();
    stone(ctx, mx, PATH_Y + sag + 14, load, min);
  }
  // Ropes, then planks, each one hung from the curve.
  ctx.strokeStyle = PAL.goldDeep;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(mx - HALF - 5, PATH_Y - 44);
  ctx.quadraticCurveTo(mx, PATH_Y - 26 + sag * 2, mx + HALF + 5, PATH_Y - 44);
  ctx.stroke();
  for (let i = 0; i < 9; i++) {
    const u = (i + 0.5) / 9;
    const x = mx - HALF + u * HALF * 2;
    const y = PATH_Y + sag * Math.sin(Math.PI * u);
    ctx.strokeStyle = "rgba(201,138,31,0.7)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - 26);
    ctx.stroke();
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((broken ? (s.t - 30) * 0.05 * (i % 2 ? 1 : -1) : 0) + Math.cos(Math.PI * u) * sag * 0.02);
    ctx.fillStyle = i % 2 ? "#b98a55" : "#a5763f";
    ctx.fillRect(-6, 0, 11, 7);
    ctx.restore();
  }
  ctx.fillStyle = "#6d5232";
  ctx.fillRect(mx - HALF - 9, PATH_Y - 52, 8, 72);
  ctx.fillRect(mx + HALF + 1, PATH_Y - 52, 8, 72);
  board(ctx, sign, mx, signY(mx), Math.max(17, min), PAL.gold);
}

/** The second machine's sign hangs higher, so two long signs never touch. */
const signY = (mx) => PATH_Y - (mx % ROOM === AT.two[1] ? 162 : 124);

function petal(ctx, x, y, dir, open) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(dir * open * 1.25);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(dir * 30, -34, 0, -78);
  ctx.quadraticCurveTo(dir * 4, -34, 0, 0);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function door(ctx, a, mx, test, load, sign, s, min, t, calm) {
  const o = openOf(test, s, t, calm);
  const bx = mx + 24;
  const sink = 7 * Math.min(1, s.total / test.c);
  if (o > 0.6) halo(ctx, a.gold, bx, PATH_Y - 36, 74, 0.7);
  // The step the glimmer stands on, with whatever is there already.
  ctx.fillStyle = "#a5763f";
  rr(ctx, mx - HALF + 2, PATH_Y - 3 + sink, 56, 8, 3);
  ctx.fill();
  ctx.fillStyle = "#6d5232";
  ctx.fillRect(mx - HALF + 26, PATH_Y + 5 + sink, 8, 26 - sink);
  if (load) stone(ctx, mx - 27, PATH_Y + 14 + sink, load, min);
  ctx.fillStyle = PAL.sageDeep;
  ctx.fillRect(bx - 34, PATH_Y - 2, 68, 9);
  ctx.strokeStyle = PAL.goldDeep;
  ctx.lineWidth = 2;
  for (let i = 2; i >= 0; i--) {
    ctx.fillStyle = i === 2 ? PAL.terraDeep : i ? PAL.terra : "#e9996f";
    petal(ctx, bx, PATH_Y, -1, o * (1 + i * 0.16) + i * 0.05);
    petal(ctx, bx, PATH_Y, 1, o * (1 + i * 0.16) + i * 0.05);
  }
  board(ctx, sign, mx, signY(mx), Math.max(17, min), PAL.gold);
}

function pan(ctx, x, y, top) {
  ctx.strokeStyle = "#c9b27c";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, top);
  ctx.lineTo(x - 26, y);
  ctx.moveTo(x, top);
  ctx.lineTo(x + 26, y);
  ctx.stroke();
  ctx.fillStyle = PAL.goldDeep;
  rr(ctx, x - 31, y, 62, 7, 3);
  ctx.fill();
}

function scale(ctx, a, mx, test, load, block, sign, s, min) {
  const k = tiltOf(test, s);
  const level = s.g && s.total === test.c && s.t > 18;
  const top = PATH_Y - 92;
  const arm = 48;
  if (level) halo(ctx, a.teal, mx, top, 90, 0.8);
  ctx.fillStyle = "#6d5232";
  ctx.fillRect(mx - 4, top, 8, FLOOR - top - 40);
  ctx.save();
  ctx.translate(mx, top);
  ctx.rotate(-k);
  ctx.fillStyle = level ? PAL.tealGlow : PAL.gold;
  rr(ctx, -arm - 6, -4, arm * 2 + 12, 8, 4);
  ctx.fill();
  ctx.restore();
  const dy = Math.sin(k) * 62;
  pan(ctx, mx - arm, PATH_Y + dy, top + Math.sin(k) * arm);
  pan(ctx, mx + arm, PATH_Y - dy, top - Math.sin(k) * arm);
  if (load) stone(ctx, mx - arm, PATH_Y + dy + 8, load, min);
  stone(ctx, mx + arm, PATH_Y - dy - 29, block, min);
  ctx.fillStyle = PAL.cream;
  ctx.beginPath();
  ctx.arc(mx, top, 6, 0, TAU);
  ctx.fill();
  board(ctx, sign, mx, Math.min(top - 36, signY(mx)), Math.max(17, min), level ? PAL.tealGlow : PAL.gold);
}

/** The garden arch of a "who belongs" room: names on boards, and a breeze that turns the others back. */
function arch(ctx, a, mx, sign, under, s, min) {
  const no = s.g && !s.ok && s.t > 18;
  const yes = s.g && s.ok && s.t > 14;
  if (yes) halo(ctx, a.gold, mx, PATH_Y - 40, 80, 0.7);
  ctx.strokeStyle = PAL.sageDeep;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(mx - 46, PATH_Y + 8);
  ctx.lineTo(mx - 46, PATH_Y - 50);
  ctx.arc(mx, PATH_Y - 50, 46, Math.PI, 0);
  ctx.lineTo(mx + 46, PATH_Y + 8);
  ctx.stroke();
  for (let i = 0; i < 9; i++) {
    const g = Math.PI + (i * Math.PI) / 8;
    ctx.fillStyle = i % 2 ? PAL.gold : PAL.terra;
    ctx.beginPath();
    ctx.arc(mx + Math.cos(g) * 46, PATH_Y - 50 + Math.sin(g) * 46, 5, 0, TAU);
    ctx.fill();
  }
  if (no) {
    ctx.strokeStyle = "rgba(207,227,234,0.85)";
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      const x = mx + 34 - ((s.t * 5 + i * 22) % 70);
      ctx.beginPath();
      ctx.moveTo(x + 26, PATH_Y - 20 - i * 16);
      ctx.quadraticCurveTo(x + 6, PATH_Y - 32 - i * 16, x - 12, PATH_Y - 20 - i * 16);
      ctx.stroke();
    }
  }
  const size = Math.max(17, min);
  board(ctx, sign, mx, PATH_Y - 160, size, PAL.gold);
  board(ctx, under, mx, PATH_Y - 120, size, PAL.terra);
}

// ---------- things on the path ----------
function thing(ctx, a, x, o, text, passed, t, min) {
  const y = PATH_Y - 46;
  const pool = o.op === "×";
  const plus = o.op === "+";
  halo(ctx, pool ? a.teal : plus ? a.gold : a.terra, x, y, 58, 0.35);
  ctx.lineWidth = 7;
  ctx.strokeStyle = pool ? PAL.teal : plus ? PAL.goldDeep : PAL.terraDeep;
  ctx.beginPath();
  ctx.arc(x, y, 40, 0, TAU);
  ctx.stroke();
  if (pool) {
    // A ring of water: a glimmer comes out of it as several of itself.
    ctx.strokeStyle = "rgba(111,227,216,0.55)";
    ctx.lineWidth = 3;
    for (let i = -2; i <= 2; i++) {
      const h = Math.sqrt(1300 - i * i * 196);
      ctx.beginPath();
      ctx.moveTo(x + i * 14, y - h);
      ctx.quadraticCurveTo(x + i * 14 + Math.sin(t * 3 + i) * 4, y, x + i * 14, y + h);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = plus ? PAL.gold : PAL.terra;
    for (let i = 0; i < 8; i++) {
      const g = (i * TAU) / 8;
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(g) * 40, y + Math.sin(g) * 40, 9, 5, g, 0, TAU);
      ctx.fill();
    }
    for (let i = 0; i < 5; i++) {
      const f = (t * 0.4 + i * 0.2) % 1;
      ctx.globalAlpha = 1 - f;
      ctx.fillRect(x - 20 + i * 10, y - 26 + (plus ? f : 1 - f) * 52, 3, 3);
    }
    ctx.globalAlpha = 1;
  }
  // One light on the ring for each glimmer that has been through: early and late gates differ here.
  for (let i = 0; i < passed; i++) {
    const g = -Math.PI / 2 + (i - (passed - 1) / 2) * 0.36;
    ctx.fillStyle = PAL.cream;
    ctx.beginPath();
    ctx.arc(x + Math.cos(g) * 40, y + Math.sin(g) * 40, 4.5, 0, TAU);
    ctx.fill();
  }
  board(ctx, text, x, y - 62, Math.max(18, min), pool ? PAL.teal : plus ? PAL.gold : PAL.terra);
}

function socket(ctx, x, hot) {
  ctx.fillStyle = "#54637c";
  ctx.fillRect(x - 38, PATH_Y - 10, 10, 40);
  ctx.fillRect(x + 28, PATH_Y - 10, 10, 40);
  ctx.strokeStyle = hot ? PAL.gold : "rgba(169,182,211,0.55)";
  ctx.lineWidth = hot ? 4 : 3;
  ctx.setLineDash(DASH);
  ctx.beginPath();
  ctx.moveTo(x - 33, PATH_Y - 10);
  ctx.lineTo(x - 33, PATH_Y - 60);
  ctx.arc(x, PATH_Y - 60, 33, Math.PI, 0);
  ctx.lineTo(x + 33, PATH_Y - 10);
  ctx.stroke();
  ctx.setLineDash(SOLID);
}

function gate(ctx, a, r, x, i, s, hot, t, min) {
  // A glimmer just turned away makes the curtain flare.
  let flare = 0;
  if (r.run)
    for (let n = 0; n < r.run.glimmers.length; n++) {
      const g = r.run.glimmers[n];
      if (g.state === "fall" && g.by === i && g.t < 20) flare = 1 - g.t / 20;
    }
  ctx.fillStyle = flare ? "rgba(217,115,78,0.5)" : "rgba(111,227,216,0.24)";
  ctx.beginPath();
  ctx.moveTo(x - 30, PATH_Y);
  ctx.lineTo(x - 30, PATH_Y - 60);
  ctx.arc(x, PATH_Y - 60, 30, Math.PI, 0);
  ctx.lineTo(x + 30, PATH_Y);
  ctx.fill();
  halo(ctx, flare ? a.terra : a.teal, x, PATH_Y - 45, 70, 0.3 + flare * 0.5 + 0.06 * Math.sin(t * 3));
  ctx.drawImage(a.stone, x - 46, PATH_Y - 114, 92, 150);
  if (hot) {
    ctx.strokeStyle = PAL.gold;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x - 45, PATH_Y + 34);
    ctx.lineTo(x - 45, PATH_Y - 58);
    ctx.arc(x, PATH_Y - 58, 45, Math.PI, 0);
    ctx.lineTo(x + 45, PATH_Y + 34);
    ctx.stroke();
  }
  if (!s) {
    board(ctx, "?", x, PATH_Y - 134, 22, hot ? PAL.gold : PAL.muted);
    return;
  }
  // A graph gate shows only its graph until the garden is lit; then the two are seen to agree.
  if (r.face !== "graph" || r.done)
    board(ctx, ruleWords(r, s), x, PATH_Y - 134, Math.max(19, min), PAL.tealGlow);
  numberLine(ctx, x, PATH_Y - 194, s, hot, min);
}

// ---------- glimmers ----------
const P = { x: 0, y: 0, k: 0 };
export const slotX = (r, g) => r.x0 + 322 + g.seed * 76;

function place(r, g, t) {
  const bob = t ? Math.sin(t * 2.6 + g.seed * 1.7) : 0;
  P.k = 0;
  if (g.state === "garden") {
    // They settle into the garden one by one, each in its own place.
    const k = g.t / SETTLE;
    const x = r.x0 + AT.garden + 12 + (g.seed % 4) * 54;
    const y = PATH_Y - 30 - Math.floor(g.seed / 4) * 58;
    P.x = g.x + (x - g.x) * k;
    P.y = RIDE + (y - RIDE) * k - Math.sin(Math.PI * k) * 30 + bob * 4;
    return;
  }
  if (g.state === "side") {
    P.x = slotX(r, g);
    P.y = STREAM_Y + bob * 3;
    P.k = 1;
    return;
  }
  if (g.state === "fall") {
    const k = g.t / FALL;
    P.x = g.x + (slotX(r, g) - g.x) * k * k;
    P.y = RIDE + (STREAM_Y - RIDE) * k * k * (3 - 2 * k) - Math.sin(Math.PI * k) * (g.by < 0 ? 8 : 34);
    P.k = k;
    return;
  }
  if (g.state === "proof") {
    const mx = r.x0 + machinesOf(r)[g.m];
    const back = g.t - FLY - TEST - WAVE;
    if (g.t < FLY || back > 0) {
      const k = back > 0 ? 1 - back / FLY : g.t / FLY;
      const to = back > 0 ? mx + HALF : mx - HALF;
      P.x = slotX(r, g) + (to - slotX(r, g)) * k;
      P.y = STREAM_Y + (RIDE - STREAM_Y) * k - Math.sin(Math.PI * k) * 46;
      return;
    }
    if (g.t < FLY + TEST) {
      const u = (g.t - FLY) / TEST;
      P.x = mx - HALF + u * HALF * 2;
      machineState(r, g.m, mx);
      P.y = RIDE + standing(r, g.m, u);
      return;
    }
    P.x = mx + HALF;
    P.y = RIDE - Math.abs(Math.sin((g.t - FLY - TEST) / 5.4)) * 16;
    return;
  }
  P.x = g.x;
  P.y = RIDE + bob * 4;
  if (g.state === "test") {
    const mx = r.x0 + machinesOf(r)[g.m];
    machineState(r, g.m, mx);
    P.y = RIDE + standing(r, g.m, (g.x - mx + HALF) / (2 * HALF));
  }
}

function body(ctx, x, y, w, h, sad, away, t, seed) {
  ctx.fillStyle = PAL.cream;
  ctx.beginPath();
  ctx.ellipse(x, y, w, h, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = away ? PAL.terra : PAL.tealGlow;
  ctx.lineWidth = 3;
  ctx.stroke();
  // Two leaf ears and small eyes above the number.
  ctx.fillStyle = away ? PAL.terra : PAL.sage;
  ctx.beginPath();
  ctx.ellipse(x - 7, y - h - 3, 3.4, 7, -0.5, 0, TAU);
  ctx.ellipse(x + 7, y - h - 3, 3.4, 7, 0.5, 0, TAU);
  ctx.fill();
  ctx.fillStyle = DARK;
  const blink = t && Math.sin(t * 1.3 + seed * 2) > 0.97 ? 0.4 : 2.2;
  ctx.beginPath();
  ctx.ellipse(x - 6, y - 10, 2.2, blink, 0, 0, TAU);
  ctx.ellipse(x + 6, y - 10, 2.2, blink, 0, 0, TAU);
  ctx.fill();
  if (sad) {
    ctx.strokeStyle = DARK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(x, y - 1, 3.5, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }
}

function glimmer(ctx, a, r, g, t, min) {
  place(r, g, t);
  const x = P.x;
  let y = P.y;
  const away = g.state === "side" || g.state === "fall";
  const size = Math.max(17, min);
  const text = nameOf(g.v);
  const w = Math.max(18, widthOf(ctx, text, size) / 2 + 6);
  halo(ctx, away ? a.terra : a.teal, x, y, 44, g.state === "side" ? 0.45 : 0.75);
  if (away && P.k > 0.8) {
    // Rings on the water where it floats, and a leaf to float on.
    ctx.strokeStyle = "rgba(207,227,234,0.5)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, STREAM_Y + 21, w + 8 + (t ? Math.sin(t * 2 + g.seed) * 3 : 0), 5, 0, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = PAL.sageDeep;
    ctx.beginPath();
    ctx.ellipse(x, STREAM_Y + 18, w + 5, 5, 0, 0, TAU);
    ctx.fill();
  }
  // After a × ring a glimmer travels with copies of itself: 3·6 is three of them.
  if (g.ops && r.ops[0].op === "×" && !away && g.state !== "garden")
    for (let i = r.ops[0].n - 1; i > 0; i--) {
      ctx.globalAlpha = 0.75;
      ctx.fillStyle = PAL.cream;
      ctx.beginPath();
      ctx.arc(x - 14 - i * 9, y - 4 + (i % 2 ? 9 : -7), 8, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  const strain = g.state === "test" && !g.ok && g.t > 14;
  if (strain && t) y += Math.sin(g.t * 1.8) * 1.5;
  body(ctx, x, y, w, 20, strain || g.state === "fall", away, t, g.seed);
  say(ctx, text, x, y + 6, size, DARK);
  const trail = trailWords(r, g);
  if (trail && !away && g.state !== "garden")
    board(ctx, trail, x, y - 44, Math.max(15, min), PAL.navy3, PAL.gold);
}

/** When a garden changes its numbers the last wave makes way: some dip under the walk, some float up. */
function leaving(ctx, a, r, gone, t, min) {
  const k = gone?.list && t ? (t - gone.at) / 0.8 : 1;
  if (!(k >= 0 && k < 1)) return;
  // The sign that has just been painted over glows for a moment.
  for (const x of machinesOf(r)) halo(ctx, a.gold, r.x0 + x, signY(r.x0 + x), 120, 0.9 * (1 - k));
  for (let i = 0; i < gone.list.length; i++) {
    const g = gone.list[i];
    ctx.save();
    ctx.translate(0, (g.state === "garden" ? -420 : 90) * k * k);
    glimmer(ctx, a, r, g, t, min);
    ctx.restore();
  }
}

const names = new Map();
function nameOf(v) {
  let s = names.get(v);
  if (!s) names.set(v, (s = String(v)));
  return s;
}

// ---------- the garden ----------
const HOOKS = [
  [-84, 236],
  [-58, 204],
  [-26, 184],
  [8, 180],
  [40, 190],
  [70, 212],
  [92, 244],
  [4, 226],
];

function garden(ctx, a, r, lit, bloom, t) {
  const x = r.x0 + AT.tree;
  if (bloom > 0) halo(ctx, a.gold, x, 250, 210, bloom * 0.75);
  // Island and trunk.
  ctx.fillStyle = bloom > 0.2 ? "#4d8460" : "#2d4d48";
  ctx.beginPath();
  ctx.ellipse(x - 4, PATH_Y + 8, 138, 17, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = "#4a3a2b";
  ctx.lineCap = "round";
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(x + 4, PATH_Y + 4);
  ctx.quadraticCurveTo(x - 10, 310, x + 4, 232);
  ctx.stroke();
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x - 2, 290);
  ctx.quadraticCurveTo(x - 50, 262, x - 84, 216);
  ctx.moveTo(x, 268);
  ctx.quadraticCurveTo(x + 56, 246, x + 92, 224);
  ctx.moveTo(x + 2, 250);
  ctx.quadraticCurveTo(x - 20, 200, x - 28, 168);
  ctx.moveTo(x + 4, 246);
  ctx.quadraticCurveTo(x + 34, 200, x + 40, 172);
  ctx.stroke();
  ctx.lineCap = "butt";
  // Leaves open when the garden is right.
  if (bloom > 0)
    for (let i = 0; i < 20; i++) {
      const g = i * 2.4;
      const d = 30 + (i % 5) * 18;
      const k = Math.min(1, Math.max(0, bloom * 2.2 - i * 0.05));
      ctx.fillStyle = i % 3 ? PAL.sage : PAL.sageDeep;
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(g) * d * 1.1, 216 + Math.sin(g) * d * 0.55, 17 * k, 11 * k, g, 0, TAU);
      ctx.fill();
    }
  for (let i = 0; i < HOOKS.length; i++) {
    const on = bloom > 0 ? bloom * 9 > i : i < lit;
    const swing = t ? Math.sin(t * 1.5 + i) * (on ? 3 : 1.5) : 0;
    const hx = x + HOOKS[i][0];
    const hy = HOOKS[i][1];
    ctx.strokeStyle = "#7f745e";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(hx, hy - 14);
    ctx.lineTo(hx + swing, hy + 6);
    ctx.stroke();
    if (on) halo(ctx, a.gold, hx + swing, hy + 14, 34, 0.9);
    ctx.fillStyle = on ? PAL.gold : "#33465e";
    rr(ctx, hx + swing - 7, hy + 5, 14, 18, 5);
    ctx.fill();
    ctx.fillStyle = on ? "#fff4d6" : "#22334a";
    ctx.fillRect(hx + swing - 3, hy + 10, 6, 8);
  }
}

const DASH = [7, 6];
const SOLID = [];

function room(ctx, a, w, r, t, v) {
  const ox = r.x0;
  const b = v.boards[r.i];
  const bloom = r.done ? (v.calm ? 1 : Math.min(1, (w.tick - r.doneAt) / 130)) : 0;
  const list = r.run ? r.run.glimmers : r.last;
  let lit = 0;
  let passed0 = 0;
  let passed1 = 0;
  if (list)
    for (let i = 0; i < list.length; i++) {
      if (list[i].state === "garden") lit++;
      if (list[i].ops > 0) passed0++;
      if (list[i].ops > 1) passed1++;
    }

  // The stream behind the promenade, then the boardwalk over it.
  if (bloom > 0) {
    ctx.globalAlpha = bloom;
    ctx.drawImage(a.waterLit, ox - 30, 452, ROOM + 60, 58);
    ctx.globalAlpha = 1;
  }
  ctx.strokeStyle = "rgba(207,227,234,0.28)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const x = ox + 40 + ((i * 137 + t * 16) % (ROOM - 90));
    ctx.beginPath();
    ctx.moveTo(x, 464 + (i % 4) * 12);
    ctx.quadraticCurveTo(x + 16, 459 + (i % 4) * 12, x + 34, 464 + (i % 4) * 12);
    ctx.stroke();
  }
  const at = machinesOf(r);
  ctx.fillStyle = "#6d5232";
  for (let x = 150; x < 1000; x += 110) {
    let clear = true;
    for (let i = 0; i < at.length; i++) if (Math.abs(x - at[i]) < HALF + 12) clear = false;
    if (clear) ctx.fillRect(ox + x, PATH_Y + 8, 9, 66);
  }
  let from = 70;
  for (let i = 0; i <= at.length; i++) {
    const to = i < at.length ? at[i] - HALF : AT.garden - 20;
    ctx.fillStyle = "#a5763f";
    ctx.fillRect(ox + from, PATH_Y, to - from, 7);
    ctx.fillStyle = "#7d5a30";
    ctx.fillRect(ox + from, PATH_Y + 7, to - from, 4);
    if (i < at.length) from = at[i] + HALF;
  }
  // The burrow the glimmers wait in.
  ctx.fillStyle = "#24435a";
  ctx.beginPath();
  ctx.arc(ox + 34, PATH_Y + 8, 58, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = "#0b1a2a";
  ctx.beginPath();
  ctx.arc(ox + 52, PATH_Y + 8, 34, Math.PI, 0);
  ctx.fill();
  if (!r.done && !r.run) {
    halo(ctx, a.teal, ox + 52, PATH_Y - 6, 44, 0.8);
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = PAL.cream;
      ctx.beginPath();
      ctx.arc(ox + 34 + i * 17, PATH_Y - 6 + (t ? Math.sin(t * 2 + i) * 2 : 0), 7, 0, TAU);
      ctx.fill();
    }
  }
  // Release lever.
  const lx = ox + AT.lever;
  const set = r.rules.every(Boolean);
  ctx.fillStyle = "#3a4d66";
  rr(ctx, lx - 17, FLOOR - 30, 34, 30, 6);
  ctx.fill();
  ctx.strokeStyle = r.run || r.done ? PAL.ok : set ? PAL.gold : PAL.muted;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(lx, FLOOR - 28);
  ctx.lineTo(lx + (r.run || r.done ? 18 : -18), FLOOR - 66);
  ctx.stroke();
  if (set && !r.done && !r.run) {
    halo(ctx, a.gold, lx - 18, FLOOR - 66, 26, 0.8);
    board(ctx, v.words.release, lx, FLOOR - 92, Math.max(15, v.min), PAL.gold);
  }

  garden(ctx, a, r, lit, bloom, t);
  // Things that happen to a glimmer's number, and the places a gate can stand.
  r.ops.forEach((o, i) =>
    thing(ctx, a, ox + AT.ops[i], o, b.ops[i], i ? passed1 : passed0, t, v.min),
  );
  const spots = r.gates > 1 ? r.gates : r.posts;
  for (let i = 0; i < spots; i++) {
    const x = ox + AT.posts[i];
    const s = r.rules[r.gates > 1 ? i : 0];
    const hot = v.hot !== null && v.hot === HOT[r.i][i];
    if (spots > 1 && r.gates === 1 && (!s || s.post !== i)) socket(ctx, x, hot);
    else gate(ctx, a, r, x, r.gates > 1 ? i : 0, s, hot, t, v.min);
  }
  for (let i = 0; i < at.length; i++) {
    const mx = ox + at[i];
    const test = r.tests[i];
    const s = machineState(r, i, mx);
    if (test.m === "bridge") bridge(ctx, a, mx, test, b.loads[i], b.tests[i], s, v.min);
    else if (test.m === "door") door(ctx, a, mx, test, b.loads[i], b.tests[i], s, v.min, t, v.calm);
    else if (test.m === "scale")
      scale(ctx, a, mx, test, b.loads[i], b.block[i], b.tests[i], s, v.min);
    else arch(ctx, a, mx, b.tests[i], b.under, s, v.min);
  }
  leaving(ctx, a, r, v.gone[r.i], t, v.min);
  if (list)
    for (let i = 0; i < list.length; i++) {
      const g = list[i];
      if (g.state !== "wait") glimmer(ctx, a, r, g, t, v.min);
    }
  // The hedge between rooms parts when the garden is lit.
  const hedge = w.solids[r.gate];
  const lift = bloom * 200;
  if (lift < 194) {
  ctx.fillStyle = "#1d4038";
  rr(ctx, hedge.x - 6, FLOOR - 200, hedge.w + 12, 200 - lift, Math.min(12, (200 - lift) / 2));
  ctx.fill();
  }
  if (!r.done) {
    ctx.fillStyle = PAL.terra;
    for (let y = FLOOR - 180; y < FLOOR - 10; y += 44) {
      ctx.beginPath();
      ctx.arc(hedge.x + 13, y, 5, 0, TAU);
      ctx.fill();
    }
  }
}

/** The promenade in front: grass, lamps, and the flowers that stay open once a garden is lit. */
function promenade(ctx, a, w, r, t, v) {
  const p = r.done ? (v.calm ? ROOM : (w.tick - r.doneAt) * 11) : 0;
  for (let i = 0; i < 26; i++) {
    const d = 1180 - i * 46;
    const k = Math.min(1, Math.max(0, (p - (1240 - d)) / 160));
    if (k <= 0) continue;
    const x = r.x0 + d + ((i * 29) % 21);
    const h = 40 * k * (1 + 0.12 * Math.sin(k * Math.PI));
    const sway = t ? Math.sin(t * 1.4 + i) * 1.5 : 0;
    ctx.drawImage(a.flowers[(i * 5) % 4], x - 15 + sway, FLOOR + 16 + (i % 3) * 8 - h, 30, h);
  }
  for (let i = 0; i < 3; i++) {
    const x = r.x0 + 200 + i * 380;
    const on = p > 1240 - (x - r.x0);
    ctx.strokeStyle = "#0c1c2c";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x, FLOOR + 66);
    ctx.lineTo(x, FLOOR - 24);
    ctx.quadraticCurveTo(x, FLOOR - 44, x + 18, FLOOR - 42);
    ctx.stroke();
    if (on) halo(ctx, a.gold, x + 20, FLOOR - 26, 60, 0.85);
    ctx.fillStyle = on ? PAL.gold : "#33465e";
    rr(ctx, x + 12, FLOOR - 40, 16, 22, 5);
    ctx.fill();
    ctx.fillStyle = on ? "#fff4d6" : "#22334a";
    ctx.fillRect(x + 17, FLOOR - 34, 6, 10);
  }
}

const HOT = Array.from({ length: 4 }, (_, r) => [`${r}:0`, `${r}:1`]);

export function draw(ctx, w, t, v) {
  const a = assets();
  const cam = v.camera;
  const left = cam.x - 60;
  const right = cam.x + cam.w / cam.zoom + 60;
  // The stream runs the whole valley; each lit garden brightens its own stretch.
  ctx.fillStyle = "#0f3a55";
  ctx.fillRect(left, 452, right - left, 66);
  for (let x = Math.floor(left / 560) * 560; x < right; x += 560) ctx.drawImage(a.water, x, 452);
  for (let i = 0; i < w.rooms.length; i++) {
    const r = w.rooms[i];
    if (r.x0 + ROOM < left || r.x0 > right) continue;
    room(ctx, a, w, r, t, v);
  }
  for (let x = Math.floor(left / 620) * 620; x < right; x += 620) {
    ctx.drawImage(a.ground, x, FLOOR - 14);
  }
  // A lit room's walk warms up; the soft ends of each strip blend it into the next room.
  for (const r of w.rooms) {
    if (!r.done || r.x0 > right || r.x0 + ROOM < left) continue;
    ctx.globalAlpha = v.calm ? 1 : Math.min(1, (w.tick - r.doneAt) / 130);
    for (let k = 0; k < 3; k++) ctx.drawImage(a.groundLit, r.x0 - 20 + k * 330, FLOOR - 14);
    ctx.globalAlpha = 1;
  }
  for (let i = 0; i < w.rooms.length; i++) {
    const r = w.rooms[i];
    if (r.x0 + ROOM >= left && r.x0 <= right) promenade(ctx, a, w, r, t, v);
  }
  const e = w.exit;
  const all = w.rooms.every((r) => r.done);
  halo(ctx, a.gold, e.x + e.w / 2, e.y + e.h / 2, 120, all ? 0.8 : 0.25);
  ctx.strokeStyle = all ? PAL.gold : PAL.muted;
  ctx.lineWidth = 5;
  rr(ctx, e.x + 20, e.y + 10, e.w - 40, e.h - 16, 30);
  ctx.stroke();
  say(ctx, "➜", e.x + e.w / 2, e.y + e.h / 2 + 6, 30, all ? PAL.gold : PAL.muted);
  const p = w.p;
  shadow(ctx, p.x + p.w / 2, p.y + p.h, 16, p.ground ? 0.35 : 0.15);
  drawWren(ctx, {
    x: p.x + p.w / 2,
    y: p.y + p.h,
    face: p.face,
    vx: v.still ? 0 : p.vx,
    vy: p.vy,
    ground: p.ground,
    dash: p.dashT,
    landed: p.landed,
    t,
    acting: v.acting,
  });
  drawOri(ctx, {
    x: p.x - 30 * p.face + 10,
    y: p.y - 30,
    face: p.face,
    mood: v.oriMood,
    t,
    talk: v.talk ? 1 : 0,
  });
  if (v.lowfx) return;
  // Ferns nearer than the path slide past a little faster than the world.
  const near = cam.x * 1.35;
  for (let i = Math.floor(near / 330); i * 330 < near + (right - left); i++)
    ctx.drawImage(a.fern, i * 330 - near + cam.x + (i % 3) * 40, FLOOR + 36 + (i % 2) * 14);
}
