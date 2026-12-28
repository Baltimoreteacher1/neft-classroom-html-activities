// The Data Chase — drawing the street and the newsroom. Reads the world, never writes it.
// Meridian at dusk: brick fronts and lit windows, lamps over wet cobbles, people to
// interview, and a machine on the pavement for every kind of story.

import { drawOri, drawWren, glow, label, layer, PAL, rr, shadow, sky, tile } from "../../runtime/art.js";
import { Person } from "../../runtime/cast.js";
import { H, W } from "../../runtime/chrome.js";
import { haze, pool, skyline } from "../../runtime/light.js";
import { Baker, paint, put, rivet, slab } from "../../runtime/materials.js";
import { FLOOR } from "./levels.js";
import { sourceX } from "./rules.js";

const bake = new Baker();
let far;
let near;

export function drawBackdrop(ctx, cam, w, t, lowfx) {
  if (!far) {
    const strip = (width, height, tone, seed, unit, fog) => {
      const c = layer(width, height, (g) => {
        skyline(g, width, height, { tone, seed, width: unit, lights: "#ffd98a" });
        haze(g, width, height, fog, 0.05, 0.6);
      });
      c.worldW = width;
      c.worldH = height;
      c.k = 1;
      return c;
    };
    far = strip(960, 280, "#2c5560", 11, 54, "#c98a5c");
    near = strip(820, 230, "#173a47", 29, 96, "#3f7f7c");
  }
  sky(ctx, W, H, "#12263f", "#e0925a", "rgba(255,206,130,0.45)");
  if (lowfx) return;
  tile(ctx, far, cam.parallax(0.18), 165, W);
  tile(ctx, near, cam.parallax(0.4), 265, W);
}

/* ---------- the pavement ---------- */
const front = (k) =>
  bake.get(`front${k}`, 320, 236, (g) => {
    const tone = ["#8a4b3a", "#2f6f6a", "#9a7146"][k];
    paint(g, "plaster", (c) => rr(c, 6, 26, 308, 210, 4), 6, 26, 308, 210, { tone, seed: k + 3 });
    g.strokeStyle = "rgba(4,20,28,.22)";
    for (let y = 40; y < 170; y += 12) {
      g.beginPath();
      g.moveTo(6, y);
      g.lineTo(314, y);
      for (let x = 14 + ((y / 12) % 2) * 14; x < 314; x += 28) {
        g.moveTo(x, y);
        g.lineTo(x, y + 12);
      }
      g.stroke();
    }
    paint(g, "stone", (c) => rr(c, 0, 14, 320, 18, 3), 0, 14, 320, 18, { tone: "#6d8078" });
    for (const x of [30, 128, 226]) {
      paint(g, "wood", (c) => rr(c, x, 50, 64, 70, 3), x, 50, 64, 70, { tone: "#4a2f1e" });
      const lit = (x + k * 40) % 3 !== 0;
      g.fillStyle = lit ? "#ffcf7a" : "#143a48";
      g.fillRect(x + 6, 56, 52, 58);
      g.fillStyle = "rgba(20,12,6,.6)";
      g.fillRect(x + 30, 56, 4, 58);
      g.fillRect(x + 6, 82, 52, 4);
    }
    paint(g, "cloth", (c) => rr(c, 30, 136, 260, 30, 4), 30, 136, 260, 30, { tone: ["#1f8f8c", "#c7643f", "#2f5f62"][k], fold: 26, drop: 4 });
    paint(g, "wood", (c) => rr(c, 136, 170, 48, 66, 3), 136, 170, 48, 66, { tone: "#4a2f1e" });
    rivet(g, 176, 204, 3, "#e0a93f");
  });

const cobble = () =>
  bake.get("cobble", 240, 110, (g) => {
    paint(g, "stone", (c) => rr(c, 0, 0, 240, 110, 0), 0, 0, 240, 110, { tone: "#41565a", rim: 0 });
    g.strokeStyle = "rgba(4,20,28,.5)";
    g.lineWidth = 1.5;
    for (let row = 0; row < 5; row++)
      for (let i = -1; i < 7; i++) {
        rr(g, i * 40 + (row % 2) * 20 + 2, 12 + row * 20, 36, 16, 6);
        g.stroke();
      }
    g.fillStyle = "#9fb0a8";
    g.fillRect(0, 0, 240, 5);
    g.fillStyle = "#e9c67a";
    g.fillRect(0, 0, 240, 1.5);
  });

const lamp = () =>
  bake.get("lamp", 40, 190, (g) => {
    paint(g, "metal", (c) => rr(c, 16, 30, 8, 158, 3), 16, 30, 8, 158, { tone: "#2d4a52", round: "x" });
    paint(g, "brass", (c) => rr(c, 8, 10, 24, 24, 8), 8, 10, 24, 24);
    g.fillStyle = "#fff1c4";
    g.fillRect(13, 16, 14, 13);
  });

/** What stands on each desk, so a student knows it from across the street. */
function emblem(g, kind) {
  if (kind === "sort") {
    paint(g, "wood", (c) => rr(c, 12, 6, 96, 58, 4), 12, 6, 96, 58, { tone: "#b98a52" });
    for (const [x, y, tone] of [[20, 14, "#fffaee"], [50, 20, "#bfe6e0"], [78, 12, "#ffe0a8"], [34, 40, "#ffd0bd"]]) {
      g.fillStyle = tone;
      g.fillRect(x, y, 24, 17);
      rivet(g, x + 12, y + 3, 2.4, "#c7643f");
    }
  } else if (kind === "hist") {
    paint(g, "wood", (c) => rr(c, 14, 14, 92, 50, 3), 14, 14, 92, 50, { tone: "#6c4222" });
    g.fillStyle = "#e9c67a";
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < [2, 4, 5, 3, 1][i]; j++) g.fillRect(20 + i * 17, 55 - j * 9, 14, 7);
  } else if (kind === "headline") {
    paint(g, "metal", (c) => rr(c, 18, 26, 84, 38, 6), 18, 26, 84, 38, { tone: "#54717a" });
    paint(g, "brass", (c) => rr(c, 30, 14, 60, 16, 8), 30, 14, 60, 16, { round: "y" });
    g.fillStyle = "#fffaee";
    g.fillRect(34, 2, 52, 16);
    g.fillStyle = "#24323f";
    g.fillRect(40, 6, 40, 3);
    g.fillRect(40, 12, 28, 2);
  } else if (kind === "mean") {
    for (let i = 0; i < 3; i++) {
      paint(g, "glass", (c) => rr(c, 18 + i * 30, 18, 24, 44, 6), 18 + i * 30, 18, 24, 44);
      g.fillStyle = "#e0a93f";
      g.fillRect(21 + i * 30, 40, 18, 19);
    }
  } else if (kind === "boxplot" || kind === "compare") {
    paint(g, "enamel", (c) => rr(c, 10, 10, 100, 54, 6), 10, 10, 100, 54, { tone: "#1b5f5c" });
    g.strokeStyle = "#ffe3a0";
    g.lineWidth = 3;
    for (const y of kind === "compare" ? [24, 48] : [36]) {
      g.strokeRect(44, y - 8, 34, 16);
      g.beginPath();
      g.moveTo(20, y);
      g.lineTo(44, y);
      g.moveTo(78, y);
      g.lineTo(100, y);
      g.moveTo(58, y - 8);
      g.lineTo(58, y + 8);
      g.stroke();
    }
  } else if (kind === "beam") {
    paint(g, "wood", (c) => rr(c, 8, 30, 104, 10, 3), 8, 30, 104, 10);
    paint(g, "brass", (c) => {
      c.beginPath();
      c.moveTo(60, 40);
      c.lineTo(42, 64);
      c.lineTo(78, 64);
      c.closePath();
    }, 42, 40, 36, 24);
    paint(g, "copper", (c) => rr(c, 18, 12, 20, 18, 3), 18, 12, 20, 18);
    paint(g, "copper", (c) => rr(c, 82, 12, 20, 18, 3), 82, 12, 20, 18);
  } else if (kind === "ribbons") {
    paint(g, "wood", (c) => rr(c, 12, 8, 96, 56, 4), 12, 8, 96, 56, { tone: "#8b5b36" });
    g.fillStyle = "#e0704a";
    [70, 40, 56, 24, 62].forEach((w, i) => g.fillRect(24, 15 + i * 9.5, w, 5));
  } else {
    paint(g, "cloth", (c) => rr(c, 14, 40, 92, 24, 4), 14, 40, 92, 24, { tone: "#2f6f6a" });
    paint(g, "copper", (c) => {
      c.beginPath();
      c.arc(60, 24, 20, 0, Math.PI * 2);
    }, 40, 4, 40, 40, { tone: "#e07b3f" });
    g.strokeStyle = "#4a2410";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(40, 24);
    g.lineTo(80, 24);
    g.moveTo(60, 4);
    g.lineTo(60, 44);
    g.stroke();
  }
}

const desk = (kind) =>
  bake.get(`desk-${kind}`, 120, 122, (g) => {
    paint(g, "wood", (c) => rr(c, 8, 64, 104, 16, 4), 8, 64, 104, 16, { tone: "#a06a3c", drop: 4 });
    paint(g, "wood", (c) => rr(c, 14, 80, 14, 42, 3), 14, 80, 14, 42, { tone: "#6c4222" });
    paint(g, "wood", (c) => rr(c, 92, 80, 14, 42, 3), 92, 80, 14, 42, { tone: "#6c4222" });
    paint(g, "wood", (c) => rr(c, 28, 82, 64, 22, 3), 28, 82, 64, 22, { tone: "#8b5b36" });
    rivet(g, 60, 93, 3, "#e0a93f");
    emblem(g, kind);
  });

/* ---------- people ---------- */
const COATS = { student: ["#5f8368", "#c7643f", "#2f6f8a"], worker: ["#34507e", "#7a5a34", "#2f6f6a"], driver: ["#a85a3c"], north: ["#2f6f6a", "#3f7f9c"], south: ["#a85a3c", "#9a7146"], player: ["#c7643f", "#1f8f8c"] };
const SKIN = ["#8d5a3a", "#c68a62", "#5f3b28", "#e0ac83", "#a86f4a"];
const HAIR = ["curls", "cap", "scarf", "long", "bun", "beanie"];
const people = new Map();
function person(s) {
  const key = `${s.who}${s.id}`;
  let p = people.get(key);
  if (!p) {
    const coats = COATS[s.who] || COATS.student;
    p = new Person({ skin: SKIN[(s.id * 3) % SKIN.length], coat: coats[s.id % coats.length], hair: HAIR[(s.id * 5) % HAIR.length], hairTone: s.id % 3 ? "#2a1a14" : "#1f9c98", glasses: s.id % 4 === 1, build: s.who === "driver" ? 1.2 : 0.9 + (s.id % 3) * 0.08, seed: s.id + 1, habit: ["sway", "tap", "peek"][s.id % 3] });
    people.set(key, p);
  }
  return p;
}
const pose = { x: 0, y: 0, t: 0, scale: 1.05, mood: "wait", look: { x: 0, y: 0 } };

function source(ctx, w, s, t, view) {
  const x = sourceX(s, w.tick);
  shadow(ctx, x, s.y, 17, 0.35);
  pose.x = x;
  pose.y = s.y;
  pose.t = t;
  pose.mood = s.got ? "glad" : "wait";
  pose.look.x = Math.max(-1, Math.min(1, (w.p.x - x) / 120));
  person(s).draw(ctx, pose);
  const y = s.y - 104;
  ctx.fillStyle = s.got ? PAL.gold : PAL.cream;
  rr(ctx, x - 20, y, 40, 28, 9);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 5, y + 27);
  ctx.lineTo(x + 5, y + 27);
  ctx.lineTo(x, y + 35);
  ctx.fill();
  label(ctx, s.got ? String(view.value(s)) : "?", x, y + 15, view.type, "#0d1b2e");
}

const wren = { x: 0, y: 0, face: 1, vx: 0, vy: 0, ground: 1, dash: 0, landed: 99, t: 0, scale: 1.05 };

export function drawStreet(ctx, w, t, view) {
  const from = ctx.getTransform().e;
  const left = -from / ctx.getTransform().a - 340;
  const right = left + W / 0.9 + 680;
  for (let i = 0, x = 40; x < w.w; x += 372, i++) if (x > left - 320 && x < right) put(ctx, front(i % 3), x, FLOOR - 236);
  for (let x = 0; x < w.w; x += 240) if (x > left - 240 && x < right) slab(ctx, cobble(), x, FLOOR - 2);
  for (let x = 290; x < w.w; x += 520) {
    if (x < left || x > right) continue;
    put(ctx, lamp(), x - 20, FLOOR - 188);
    if (!view.low) {
      glow(ctx, x, FLOOR - 166, 46, "rgba(255,214,130,.8)", 0.8);
      pool(ctx, x, FLOOR, 130, "rgba(255,190,110,.35)", 0.8, 0.18);
    }
  }
  for (const s of w.solids)
    if (s.kind === "ledge") {
      const art = bake.get(`ledge${s.w}`, s.w + 8, 40, (g) => {
        paint(g, "wood", (c) => rr(c, 4, 2, s.w, 16, 3), 4, 2, s.w, 16, { tone: "#a06a3c", drop: 4 });
        for (const x of [14, s.w - 16]) paint(g, "metal", (c) => rr(c, x, 18, 7, 18, 2), x, 18, 7, 18, { tone: "#2d4a52" });
      });
      put(ctx, art, s.x - 4, s.y - 2);
    }
  const next = w.desks.find((d) => !d.done);
  for (const d of w.desks) {
    if (d.x < left || d.x > right) continue;
    shadow(ctx, d.x, FLOOR, 58, 0.4);
    const open = view.open(d);
    if (d === next && open && !view.low) glow(ctx, d.x, FLOOR - 76, 92, "rgba(255,222,140,.7)", 0.75);
    put(ctx, desk(d.kind), d.x - 60, FLOOR - 122);
    const name = view.deskName(d);
    ctx.font = `700 ${view.type}px "Atkinson Hyperlegible", system-ui, sans-serif`;
    const nw = ctx.measureText(name).width + 18;
    const ny = FLOOR - 152 - (d.id % 2) * (view.type + 10);
    ctx.fillStyle = "rgba(7,27,38,.9)";
    rr(ctx, d.x - nw / 2, ny, nw, view.type + 10, 6);
    ctx.fill();
    ctx.strokeStyle = d.done ? PAL.ok : open ? "#e9c67a" : "#56707a";
    ctx.lineWidth = 2;
    ctx.stroke();
    label(ctx, `${d.done ? "✓ " : ""}${name}`, d.x, ny + view.type / 2 + 5, view.type, PAL.cream);
  }
  for (const s of w.sources) {
    const x = sourceX(s, w.tick);
    if (x > left && x < right) source(ctx, w, s, t, view);
  }
  const p = w.p;
  shadow(ctx, p.x + p.w / 2, p.y + p.h, 18, p.ground ? 0.4 : 0.15);
  wren.x = p.x + p.w / 2;
  wren.y = p.y + p.h;
  wren.face = p.face;
  wren.vx = p.vx;
  wren.vy = p.vy;
  wren.ground = p.ground;
  wren.dash = p.dashT;
  wren.landed = p.landed;
  wren.t = t;
  drawWren(ctx, wren);
  drawOri(ctx, { x: p.x - 34 * p.face + 10, y: p.y - 34, face: p.face, mood: view.mood, t, talk: view.talk ? 1 : 0, scale: 1.1 });
  if (w.done) glow(ctx, p.x, p.y, 120, PAL.gold, 0.2);
}

/* ---------- the newsroom ---------- */
export function drawDeskRoom(ctx, L, t, low) {
  if (!L) return;
  const { art } = L;
  const room = bake.get(`room${L.W}x${L.H}`, L.W, L.H, (g) => {
    paint(g, "plaster", (c) => rr(c, 0, 0, L.W, L.H, 0), 0, 0, L.W, L.H, { tone: "#1d4a52", rim: 0, seed: 5 });
    paint(g, "wood", (c) => rr(c, 0, L.H - 96, L.W, 96, 0), 0, L.H - 96, L.W, 96, { tone: "#5a371f", plank: 32, seed: 9 });
    // The board the work sits on, in a brass frame.
    paint(g, "wood", (c) => rr(c, art.x - 9, art.y - 8, art.w + 18, art.h + 16, 12), art.x - 9, art.y - 8, art.w + 18, art.h + 16, { tone: "#7a4f2c", drop: 7, seed: 2 });
    paint(g, "cloth", (c) => rr(c, art.x - 3, art.y - 2, art.w + 6, art.h + 4, 7), art.x - 3, art.y - 2, art.w + 6, art.h + 4, { tone: "#153c44", fold: 420, seed: 4 });
    for (const x of [art.x - 3, art.x + art.w + 3]) for (const y of [art.y - 2, art.y + art.h + 2]) rivet(g, x, y, 4, "#e0a93f");
  });
  slab(ctx, room, 0, 0);
  if (!low) pool(ctx, art.x + art.w * 0.3, art.y, art.w * 0.62, "rgba(255,206,130,.22)", 0.9, 0.8);
  if (L.narrow) return;
  // Beside the board there is room for Wren to watch.
  const y = L.act.y - 12;
  if (L.head.y + L.head.h > y - 120) return;
  wren.x = L.head.x + L.head.w / 2;
  wren.y = y;
  wren.face = -1;
  wren.vx = wren.vy = 0;
  wren.ground = 1;
  wren.landed = 99;
  wren.dash = 0;
  wren.t = t;
  wren.scale = 1.15;
  drawWren(ctx, wren);
}
