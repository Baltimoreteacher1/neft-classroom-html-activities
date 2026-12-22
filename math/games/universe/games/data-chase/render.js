// The Data Chase — drawing. Reads the world, never writes it.
// Meridian at dusk: people to interview along the street (a "?" until you ask,
// their value after), the newsroom desks, and boards that draw the student's
// own counts and numbers, so a wrong one is a picture that disagrees with the
// dots underneath it.

import {
  drawOri,
  drawWren,
  glow,
  label,
  PAL,
  plate,
  rr,
  shadow,
  silhouette,
  sky,
  tile,
} from "../../runtime/art.js";
import { H, W } from "../../runtime/chrome.js";
import { BOX_BOARD, BOX_MAX, dataFor, FLOOR } from "./levels.js";
import { histogram, num } from "./math.js";
import { deskOpen, sourceX } from "./rules.js";

let skyline;
let near;

export function drawBackdrop(ctx, cam, w, t, lowfx) {
  if (!skyline) {
    skyline = silhouette(
      640,
      260,
      "#1d2c4c",
      16,
      (i) => 0.3 + ((i * 41) % 13) / 20,
      "rgba(242,184,75,0.35)",
    );
    near = silhouette(
      520,
      200,
      "#24375e",
      12,
      (i) => 0.25 + ((i * 29) % 9) / 14,
      "rgba(111,227,216,0.25)",
    );
  }
  sky(ctx, W, H, "#16213e", "#a3586a", "rgba(242,184,75,0.3)");
  if (lowfx) return;
  tile(ctx, skyline, cam.parallax(0.2), 180, W);
  tile(ctx, near, cam.parallax(0.45), 260, W);
}

const HUE = {
  student: "#5f8368",
  worker: "#34507e",
  driver: "#a85a3c",
  okafor: "#3f7f8c",
  bus: "#8a6a3c",
  north: "#2f6f6a",
  south: "#a85a3c",
};

function person(ctx, s, x, y, t) {
  const bob = Math.sin(t * 2.4 + s.phase) * 1.5;
  shadow(ctx, x, y, 14, 0.3);
  ctx.fillStyle = HUE[s.who] || "#5f8368";
  rr(ctx, x - 12, y - 40 + bob, 24, 30, 8);
  ctx.fill();
  ctx.fillStyle = PAL.cream;
  ctx.beginPath();
  ctx.arc(x, y - 50 + bob, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#2a2f45";
  ctx.fillRect(x - 6, y - 10 + bob, 4, 10);
  ctx.fillRect(x + 2, y - 10 + bob, 4, 10);
  // Speech bubble: "?" until asked, then the value.
  const text = s.got ? s.show || String(s.v) : "?";
  ctx.fillStyle = s.got ? PAL.gold : PAL.cream;
  rr(ctx, x - 18, y - 92 + bob, 36, 26, 8);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 4, y - 66 + bob);
  ctx.lineTo(x + 4, y - 66 + bob);
  ctx.lineTo(x, y - 60 + bob);
  ctx.fill();
  label(ctx, text, x, y - 79 + bob, 14, "#0d1b2e");
}

function desk(ctx, d, x, open) {
  ctx.fillStyle = "#3a2c22";
  rr(ctx, x - 50, FLOOR - 50, 100, 50, 6);
  ctx.fill();
  ctx.fillStyle = "#0d1b2e";
  rr(ctx, x - 26, FLOOR - 92, 52, 38, 4);
  ctx.fill();
  ctx.fillStyle = d.done ? PAL.ok : open ? PAL.tealGlow : "#3a4565";
  ctx.fillRect(x - 22, FLOOR - 88, 44, 30);
}

/** A number line from lo to hi, `x` to `x + w` at height y. Returns value -> x. */
function numberLine(ctx, x, y, w, lo, hi, every) {
  const ax = (v) => x + ((v - lo) / (hi - lo)) * w;
  ctx.fillStyle = PAL.muted;
  ctx.fillRect(x, y, w, 2);
  for (let v = Math.ceil(lo / every) * every; v <= hi; v += every) {
    ctx.fillRect(ax(v) - 1, y - 3, 2, 8);
    label(ctx, String(v), ax(v), y + 15, 11, PAL.cream, 400);
  }
  return ax;
}

/** The student's bars over a number line, with the real values as dots under it. */
function histogramBoard(ctx, w, d) {
  const data = dataFor(w, d);
  const { width, counts, peak } = d.answer;
  const bins = histogram(data, width);
  const x = d.x - 190;
  plate(ctx, x, 110, 380, 285, d.done ? PAL.ok : PAL.terra);
  const ax = numberLine(ctx, x + 24, 290, 332, bins[0].from, bins.at(-1).to, width);
  const max = Math.max(4, ...counts);
  bins.forEach((b, i) => {
    const h = (counts[i] / max) * 135;
    ctx.fillStyle = b.from === peak ? PAL.gold : PAL.teal;
    ctx.fillRect(ax(b.from) + 1, 290 - h, ax(b.to) - ax(b.from) - 2, h);
    label(ctx, String(counts[i]), (ax(b.from) + ax(b.to)) / 2, 281 - h, 12, PAL.cream);
  });
  dots(ctx, data, ax, 375, PAL.cream);
}

/** Both districts on one number line, so their spreads can be compared by eye. */
function boxBoard(ctx, w, view) {
  const x = BOX_BOARD - 240;
  plate(ctx, x, 110, 480, 285, PAL.navy3);
  const ax = numberLine(ctx, x + 20, 362, 440, 0, BOX_MAX, 5);
  const compare = w.desks.find((d) => d.kind === "compare");
  for (const d of w.desks) {
    if (d.kind !== "boxplot") continue;
    const y = d.set === "north" ? 150 : 268;
    label(ctx, view.setName(d.set), ax(37), y - 22, 13, PAL.cream);
    if (!d.answer) continue;
    boxPlot(ctx, d.answer, ax, y, d.done ? PAL.ok : PAL.terra);
    dots(ctx, dataFor(w, d), ax, y + 78, PAL.cream);
    if (compare?.answer) {
      // The student's IQR, laid along the box from its left side.
      const n = compare.answer.iqr[d.set];
      ctx.fillStyle = PAL.gold;
      ctx.fillRect(ax(d.answer.q1), y + 20, ax(n) - ax(0), 6);
      label(ctx, num(n), ax(d.answer.q1) + (ax(n) - ax(0)) / 2, y + 37, 12, PAL.gold);
    }
  }
}

/** Fair share: the tips poured into one jar each, filled to the student's line in turn. */
function shareBoard(ctx, w, d, view) {
  const data = dataFor(w, d);
  const { value } = d.answer;
  const x = d.x - 185;
  plate(ctx, x, 200, 370, 150, d.done ? PAL.ok : PAL.terra);
  let rest = data.reduce((s, v) => s + v, 0);
  data.forEach((_, i) => {
    const jx = x + 16 + i * 48;
    const got = Math.min(value, rest);
    rest -= got;
    const h = 70 * (got / value);
    ctx.fillStyle = PAL.gold;
    ctx.fillRect(jx, 310 - h, 36, h);
    ctx.strokeStyle = got < value ? PAL.terra : PAL.cream;
    ctx.lineWidth = 2;
    ctx.strokeRect(jx, 240, 36, 70);
    label(ctx, num(value), jx + 18, 326, 12, PAL.cream);
  });
  if (rest > 1e-9) {
    // One pile, whatever is left: its size is not the answer to read off.
    ctx.fillStyle = PAL.gold;
    for (const [dx, dy] of [
      [-10, 0],
      [0, 0],
      [10, 0],
      [-5, -9],
      [5, -9],
    ]) {
      ctx.beginPath();
      ctx.arc(x + 336 + dx, 304 + dy, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    label(ctx, view.leftOver, x + 334, 326, 11, PAL.cream);
  }
}

function dots(ctx, values, ax, base, color) {
  const seen = new Map();
  for (const v of values) {
    const k = seen.get(v) || 0;
    seen.set(v, k + 1);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(ax(v), base - 6 - k * 9, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function boxPlot(ctx, five, ax, y, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(ax(five.min), y);
  ctx.lineTo(ax(five.q1), y);
  ctx.moveTo(ax(five.q3), y);
  ctx.lineTo(ax(five.max), y);
  ctx.stroke();
  ctx.strokeRect(ax(five.q1), y - 12, ax(five.q3) - ax(five.q1), 24);
  ctx.beginPath();
  ctx.moveTo(ax(five.median), y - 12);
  ctx.lineTo(ax(five.median), y + 12);
  for (const v of [five.min, five.max]) {
    ctx.moveTo(ax(v), y - 7);
    ctx.lineTo(ax(v), y + 7);
  }
  ctx.stroke();
}

export function draw(ctx, w, t, view) {
  ctx.fillStyle = "#2a3048";
  ctx.fillRect(0, FLOOR, w.w, 200);
  ctx.fillStyle = PAL.gold;
  ctx.fillRect(0, FLOOR, w.w, 3);
  for (const s of w.solids)
    if (s.kind === "ledge") {
      ctx.fillStyle = "#3a4565";
      rr(ctx, s.x, s.y, s.w, s.h, 4);
      ctx.fill();
      ctx.fillStyle = PAL.gold;
      ctx.fillRect(s.x + 6, s.y, s.w - 12, 3);
    }
  for (const s of w.sources) person(ctx, s, sourceX(s, w.tick), s.y, t);
  if (w.desks.some((d) => d.kind === "boxplot")) boxBoard(ctx, w, view);
  for (const d of w.desks) {
    if (d.kind === "start") continue;
    desk(ctx, d, d.x, deskOpen(w, d));
    label(ctx, view.deskName(d), d.x, FLOOR - 106, 12, PAL.cream);
    // The student's own chart, drawn above the desk once they have made one.
    if (d.kind === "histogram" && d.answer) histogramBoard(ctx, w, d);
    if (d.kind === "mean" && d.answer) shareBoard(ctx, w, d, view);
    if (d.kind === "headline" && d.answer) {
      plate(ctx, d.x - 170, 180, 340, 150, d.done ? PAL.ok : PAL.terra);
      label(ctx, view.factcheck(d.answer), d.x, 206, 14, PAL.cream);
      const ax = numberLine(ctx, d.x - 150, 296, 300, 0, 100, 20);
      dots(ctx, dataFor(w, d), ax, 294, PAL.cream);
      ctx.fillStyle = PAL.gold;
      ctx.fillRect(ax(d.answer.value) - 1.5, 228, 3, 68);
    }
  }
  const p = w.p;
  shadow(ctx, p.x + p.w / 2, p.y + p.h, 16, p.ground ? 0.35 : 0.15);
  drawWren(ctx, {
    x: p.x + p.w / 2,
    y: p.y + p.h,
    face: p.face,
    vx: p.vx,
    vy: p.vy,
    ground: p.ground,
    dash: p.dashT,
    landed: p.landed,
    t,
    acting: view.acting,
  });
  drawOri(ctx, {
    x: p.x - 30 * p.face + 10,
    y: p.y - 30,
    face: p.face,
    mood: view.oriMood,
    t,
    talk: view.talk ? 1 : 0,
  });
  if (w.done) glow(ctx, p.x, p.y, 120, PAL.gold, 0.2);
}

/** Screen space: the reporter's notebook, a live dot plot of everything collected. */
export function drawOverlay(ctx, w, words) {
  if (!w.notebook.length && !w.sources.length) return;
  const x = W - 300;
  const y = 70;
  plate(ctx, x, y, 286, 96, PAL.gold);
  label(
    ctx,
    `${words.notebook}: ${w.notebook.length} / ${w.sources.length}`,
    x + 143,
    y + 14,
    12,
    PAL.muted,
  );
  if (!w.notebook.length) return;
  const vals = w.notebook.map((n) => n.v);
  const lo = Math.min(...vals) - 1;
  const hi = Math.max(...vals) + 1;
  const ax = (v) => x + 16 + ((v - lo) / Math.max(1, hi - lo)) * 254;
  ctx.fillStyle = PAL.muted;
  ctx.fillRect(x + 16, y + 78, 254, 2);
  if (w.notebook.length > 1) {
    label(ctx, num(lo + 1), ax(lo + 1), y + 88, 9, PAL.muted, 400);
    label(ctx, num(hi - 1), ax(hi - 1), y + 88, 9, PAL.muted, 400);
  } else label(ctx, w.notebook[0].show || num(vals[0]), ax(vals[0]), y + 88, 9, PAL.muted, 400);
  const seen = new Map();
  for (const n of w.notebook) {
    const k = seen.get(n.v) || 0;
    seen.set(n.v, k + 1);
    ctx.fillStyle = HUE[n.who] ? (n.who === "south" ? PAL.terra : PAL.tealGlow) : PAL.tealGlow;
    ctx.beginPath();
    ctx.arc(ax(n.v), y + 72 - k * 8, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
}
