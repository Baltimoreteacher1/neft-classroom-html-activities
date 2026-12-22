// Expression Factory — the room: a bright packing hall with tall windows on a sunny town.
// Painted once for each screen shape; only the bonbons and the wheel move.

import { Baker, dice, paint, put, rr, slab } from "../../runtime/materials.js";
import { motion } from "../../runtime/cast.js";
import { oneSprite } from "./goods.js";

const TAU = Math.PI * 2;
const bake = new Baker();
const yard = (l) => l.kind === "weigh" || l.kind === "twin";

/** Where the table (or the yard) begins behind the goods. */
export const topOf = (l) => (yard(l) ? (l.wide ? l.H * 0.62 : l.H * 0.55) : l.who.y);

function windows(l) {
  if (l.wide) return [[96, 40, 178, 208], [312, 40, 178, 208], [528, 40, 178, 208], [748, 40, 178, 208], [964, 40, 178, 208], [1180, 40, 178, 208]];
  return [[18, -30, 214, l.kind === "weigh" || l.kind === "twin" ? 270 : 168], [262, -30, 214, l.kind === "weigh" || l.kind === "twin" ? 270 : 168]];
}

function town(g, l, top) {
  const { W } = l;
  const s = g.createLinearGradient(0, 0, 0, top);
  s.addColorStop(0, "#7cc9dc");
  s.addColorStop(0.7, "#d3eee6");
  s.addColorStop(1, "#fbeac2");
  g.fillStyle = s;
  g.fillRect(0, 0, W, top);
  const sun = g.createRadialGradient(W * 0.7, 66, 6, W * 0.7, 66, 170);
  sun.addColorStop(0, "rgba(255,248,214,1)");
  sun.addColorStop(0.16, "rgba(255,240,180,.85)");
  sun.addColorStop(1, "rgba(255,240,180,0)");
  g.fillStyle = sun;
  g.fillRect(0, 0, W, top);
  const base = l.wide ? 246 : windows(l)[0][3] - 26;
  const r = dice(41);
  g.fillStyle = "#a9cfa2";
  g.beginPath();
  g.moveTo(0, base);
  for (let x = 0; x <= W; x += 40) g.lineTo(x, base - 62 - Math.sin(x * 0.011) * 26 - Math.sin(x * 0.03) * 8);
  g.lineTo(W, base);
  g.fill();
  g.fillStyle = "#7fb58c";
  g.beginPath();
  g.moveTo(0, base + 10);
  for (let x = 0; x <= W; x += 30) g.lineTo(x, base - 34 - Math.sin(x * 0.017 + 2) * 14);
  g.lineTo(W, base + 10);
  g.fill();
  for (let x = 6; x < W; ) {
    const w = 26 + r() * 22;
    const h = 24 + r() * 30;
    const y = base - h;
    g.fillStyle = ["#fbe3b8", "#f6cfa0", "#fff0d2", "#e9c9a0"][Math.floor(r() * 4)];
    g.fillRect(x, y, w, h + 20);
    g.fillStyle = ["#d0643d", "#b9502f", "#de8450"][Math.floor(r() * 3)];
    g.beginPath();
    g.moveTo(x - 4, y);
    g.lineTo(x + w / 2, y - 15 - r() * 8);
    g.lineTo(x + w + 4, y);
    g.fill();
    g.fillStyle = "#5e8f96";
    for (let k = 0; k < 2; k++) g.fillRect(x + 6 + k * (w / 2 - 2), y + 9, 6, 8);
    x += w + r() * 26;
  }
}

function room(g, l) {
  const { W, full: H } = l;
  const top = topOf(l);
  town(g, l, top + 20);
  // The wall with the windows cut out of it.
  const wall = g.createLinearGradient(0, 0, 0, top);
  wall.addColorStop(0, "#f6d7a4");
  wall.addColorStop(1, "#fbe9c6");
  g.fillStyle = wall;
  g.beginPath();
  g.rect(0, 0, W, top + 4);
  for (const [x, y, w, h] of windows(l)) {
    g.moveTo(x, y + h);
    g.lineTo(x + w, y + h);
    g.lineTo(x + w, y + w * 0.3);
    g.quadraticCurveTo(x + w / 2, y - w * 0.16, x, y + w * 0.3);
    g.closePath();
  }
  g.fill("evenodd");
  // Tiles along the foot of the wall.
  const foot = l.wide ? 250 : windows(l)[0][3] - 22;
  g.save();
  g.beginPath();
  g.rect(0, foot, W, top - foot + 2);
  g.clip();
  g.fillStyle = "#f3c98f";
  g.fillRect(0, foot, W, top - foot);
  for (let y = foot, k = 0; y < top; y += 20, k++)
    for (let x = -20 + (k % 2) * 20; x < W; x += 40) {
      g.fillStyle = (x / 20 + k) % 3 ? "#fbe2b8" : "#f7d6a0";
      rr(g, x + 1, y + 1, 38, 18, 3);
      g.fill();
    }
  g.restore();
  for (const [x, y, w, h] of windows(l)) {
    g.strokeStyle = "#b9683f";
    g.lineWidth = 8;
    g.lineJoin = "round";
    const arch = () => {
      g.beginPath();
      g.moveTo(x, y + h);
      g.lineTo(x, y + w * 0.3);
      g.quadraticCurveTo(x + w / 2, y - w * 0.16, x + w, y + w * 0.3);
      g.lineTo(x + w, y + h);
    };
    arch();
    g.stroke();
    g.strokeStyle = "#fff3da";
    g.lineWidth = 4;
    arch();
    g.moveTo(x + w / 2, y + 12);
    g.lineTo(x + w / 2, y + h);
    g.moveTo(x, y + h * 0.56);
    g.lineTo(x + w, y + h * 0.56);
    g.stroke();
    paint(g, "wood", (c) => rr(c, x - 12, y + h - 4, w + 24, 13, 4), x - 12, y + h - 4, w + 24, 13, { tone: "#c98a4e" });
  }
  // Sunlight falling in.
  g.fillStyle = "rgba(255,246,210,.20)";
  for (const [x, y, w, h] of windows(l)) {
    g.beginPath();
    g.moveTo(x, y + h);
    g.lineTo(x + w, y + h);
    g.lineTo(x + w - 70, H);
    g.lineTo(x - 90, H);
    g.fill();
  }
  if (yard(l)) {
    const s = g.createLinearGradient(0, top, 0, H);
    s.addColorStop(0, "#e2b67c");
    s.addColorStop(1, "#c08550");
    g.fillStyle = s;
    g.fillRect(0, top, W, H - top);
    g.strokeStyle = "rgba(110,58,20,.28)";
    g.lineWidth = 2;
    for (let y = top + 10, d = 16; y < H; y += d, d *= 1.3) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(W, y);
      g.stroke();
    }
    for (let x = -W; x < W * 2; x += 90) {
      g.beginPath();
      g.moveTo(W / 2 + (x - W / 2) * 0.7, top);
      g.lineTo(W / 2 + (x - W / 2) * 1.5, H);
      g.stroke();
    }
  } else {
    paint(g, "wood", traceRect(-10, top, W + 20, H - top + 10), -10, top, W + 20, H - top + 10, { tone: "#e6b277", plank: 46 });
    g.fillStyle = "rgba(255,240,205,.55)";
    g.fillRect(0, top, W, 5);
    g.fillStyle = "rgba(90,44,14,.25)";
    g.fillRect(0, top + 5, W, 3);
  }
}
const traceRect = (x, y, w, h) => (c) => {
  c.beginPath();
  c.rect(x, y, w, h);
};

/** The front ledge where the finished animals stand. */
export function ledge(ctx, l, y) {
  const s = bake.get(`ledge${l.W}`, l.W, 50, (g) => {
    paint(g, "wood", traceRect(-6, 0, l.W + 12, 54), -6, 0, l.W + 12, 54, { tone: "#c98a4e", plank: 70 });
    g.fillStyle = "rgba(255,236,196,.6)";
    g.fillRect(0, 0, l.W, 3);
  });
  slab(ctx, s, 0, y);
}

export function backdrop(ctx, l, t, low) {
  const s = bake.get(`room${l.W}x${l.H}|${l.full}${yard(l)}${l.who.y}`, l.W, l.full, (g) => room(g, l));
  slab(ctx, s, 0, 0);
  if (low || !l.wide) return;
  const calm = motion.calm;
  const y = 236;
  const rail = bake.get(`rail${l.W}`, l.W, 22, (g) => {
    paint(g, "copper", (c) => rr(c, -10, 8, l.W + 20, 10, 5), -10, 8, l.W + 20, 10, { tone: "#c5764a" });
  });
  if (!yard(l)) {
    put(ctx, rail, 0, y);
    const bon = oneSprite(20);
    const run = calm ? 0 : (t * 16) % 46;
    for (let x = -46 + run; x < l.W; x += 46) put(ctx, bon, x, y - 12);
  }
  // The mixing wheel over the desk.
  const wheel = bake.get("wheel", 96, 96, (g) => {
    g.translate(48, 48);
    g.fillStyle = "#c5764a";
    for (let i = 0; i < 10; i++) {
      g.rotate(TAU / 10);
      rr(g, -7, -45, 14, 16, 3);
      g.fill();
    }
    g.beginPath();
    g.arc(0, 0, 36, 0, TAU);
    g.fill();
    g.fillStyle = "#f2b84b";
    g.beginPath();
    g.arc(0, 0, 27, 0, TAU);
    g.fill();
    g.strokeStyle = "#8a4a24";
    g.lineWidth = 6;
    for (let i = 0; i < 5; i++) {
      g.rotate(TAU / 5);
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(0, -27);
      g.stroke();
    }
    g.fillStyle = "#8a4a24";
    g.beginPath();
    g.arc(0, 0, 8, 0, TAU);
    g.fill();
  });
  ctx.save();
  ctx.translate(l.W - 40, 214);
  if (!calm) ctx.rotate(t * 0.25);
  ctx.drawImage(wheel.img, -48, -48, 96, 96);
  ctx.restore();
}
