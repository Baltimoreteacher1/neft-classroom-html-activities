// Small as a Giant — the things Tuck borrows a height from. Canvas paths only.
//
// Each is drawn in a box 100 units tall whose top is the exact top of the
// thing, then scaled by its height in centimeters. halfWidth() is the outline
// the 100 bands of Tuck's tail wrap around.

import { PAL, rr } from "../../runtime/art.js";
import { num } from "./math.js";

const TAU = Math.PI * 2;
const INK = "#14233c";
const cache = new Map();
/** A left-to-right shading, made once per material. */
function shade(ctx, key, hw, dark, mid, light) {
  let g = cache.get(key);
  if (!g) {
    g = ctx.createLinearGradient(-hw, 0, hw, 0);
    g.addColorStop(0, dark);
    g.addColorStop(0.3, mid);
    g.addColorStop(0.62, light);
    g.addColorStop(1, mid);
    cache.set(key, g);
  }
  return g;
}

/** Half the width at height u (0 floor, 1 top), in the same 100-unit box. */
export function halfWidth(kind, u) {
  switch (kind) {
    case "thimble":
      return 38 - 10 * u - (u > 0.86 ? (u - 0.86) * 70 : 0);
    case "mug":
      return 36;
    case "bottle":
      return u < 0.56 ? 21 : u < 0.74 ? 21 - (u - 0.56) * 78 : 7.4;
    case "jug":
      return u < 0.12 ? 17 + u * 60 : u < 0.55 ? 25 : u < 0.76 ? 25 - (u - 0.55) * 60 : 12.4 + (u - 0.76) * 14;
    case "matchbox":
      return 30;
    case "teapot":
      return u < 0.72 ? 30 + Math.sin(u * 4.3) * 16 : u < 0.86 ? 26 - (u - 0.72) * 130 : 6;
    case "ladder":
      return 17;
    case "broom":
      return u < 0.34 ? 15 - u * 12 : 3.4;
    case "candle":
      return u < 0.1 ? 23 : u < 0.86 ? 9 : 5;
    case "boot":
      return u < 0.36 ? 36 : 20;
    case "clock":
      return u < 0.06 ? 18 : u < 0.84 ? Math.sqrt(Math.max(100, 1600 - (u * 100 - 45) ** 2)) : 10;
    case "tuck":
      return u < 0.5 ? 25 : 31 - Math.abs(u - 0.62) * 26;
    default:
      return 7;
  }
}

function ink(ctx, fill, lw = 1.4) {
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = lw;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

function thimble(ctx) {
  ctx.beginPath();
  ctx.moveTo(-38, 0);
  ctx.lineTo(-28, -86);
  ctx.quadraticCurveTo(-24, -100, 0, -100);
  ctx.quadraticCurveTo(24, -100, 28, -86);
  ctx.lineTo(38, 0);
  ctx.closePath();
  ink(ctx, shade(ctx, "thimble", 38, "#6f8893", "#a9bfc2", "#e8f1ec"));
  ctx.fillStyle = "rgba(20,35,60,0.28)";
  for (let r = 0; r < 6; r++)
    for (let c = -3; c <= 3; c++) {
      const y = -28 - r * 11;
      const x = c * (9 - r * 0.32) + (r % 2 ? 4 : 0);
      if (Math.abs(x) > 28) continue;
      ctx.beginPath();
      ctx.arc(x, y, 2.6, 0, TAU);
      ctx.fill();
    }
  rr(ctx, -40, -14, 80, 14, 5);
  ink(ctx, shade(ctx, "rimgold", 40, PAL.goldDeep, PAL.gold, "#ffe2a0"));
}

function mug(ctx) {
  ctx.beginPath();
  ctx.ellipse(42, -50, 20, 27, 0, 0, TAU);
  ctx.lineWidth = 14;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.lineWidth = 11;
  ctx.strokeStyle = PAL.tealInk;
  ctx.stroke();
  rr(ctx, -36, -100, 72, 100, 10);
  ink(ctx, shade(ctx, "mug", 36, PAL.tealInk, PAL.teal, "#6fcfc6"));
  ctx.fillStyle = PAL.cream;
  ctx.fillRect(-35.3, -72, 70.6, 7);
  ctx.fillRect(-35.3, -26, 70.6, 7);
  ctx.fillStyle = PAL.gold;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 14, -56);
    ctx.lineTo(i * 14 + 5, -46);
    ctx.lineTo(i * 14, -36);
    ctx.lineTo(i * 14 - 5, -46);
    ctx.fill();
  }
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  rr(ctx, -30, -96, 60, 3, 1.5);
  ctx.fill();
}

function bottle(ctx) {
  rr(ctx, -6.4, -100, 12.8, 12, 2);
  ink(ctx, "#c99a63");
  ctx.beginPath();
  ctx.moveTo(-21, -3);
  ctx.lineTo(-21, -56);
  ctx.bezierCurveTo(-21, -70, -7.6, -68, -7.6, -80);
  ctx.lineTo(-7.6, -92);
  ctx.lineTo(7.6, -92);
  ctx.lineTo(7.6, -80);
  ctx.bezierCurveTo(7.6, -68, 21, -70, 21, -56);
  ctx.lineTo(21, -3);
  ctx.quadraticCurveTo(0, 1, -21, -3);
  ink(ctx, shade(ctx, "bottle", 21, "#3f6b52", "#6f9c79", "#b5d3ac"));
  rr(ctx, -17, -46, 34, 30, 2);
  ctx.fillStyle = PAL.cream;
  ctx.fill();
  ctx.fillStyle = PAL.terra;
  ctx.beginPath();
  ctx.arc(0, -33, 7, 0, TAU);
  ctx.fill();
  ctx.fillStyle = PAL.sageDeep;
  ctx.fillRect(-1, -45, 2, 6);
  ctx.fillStyle = "rgba(255,255,255,0.45)";
  rr(ctx, -17, -62, 3.4, 48, 1.7);
  ctx.fill();
}

function jug(ctx) {
  ctx.beginPath();
  ctx.moveTo(13, -88);
  ctx.bezierCurveTo(42, -92, 42, -52, 23, -46);
  ctx.lineWidth = 8;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.lineWidth = 6;
  ctx.strokeStyle = PAL.terraDeep;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-17, 0);
  ctx.bezierCurveTo(-28, -14, -27, -52, -16, -66);
  ctx.bezierCurveTo(-11, -74, -12, -84, -14, -92);
  ctx.lineTo(-22, -99);
  ctx.quadraticCurveTo(0, -101, 16, -100);
  ctx.bezierCurveTo(12, -86, 11, -74, 16, -66);
  ctx.bezierCurveTo(27, -52, 28, -14, 17, 0);
  ctx.closePath();
  ink(ctx, shade(ctx, "jug", 26, PAL.terraDeep, PAL.terra, "#f0a27c"), 1);
  ctx.strokeStyle = PAL.cream;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = -5; i <= 5; i++) {
    const x = i * 4.4;
    if (i === -5) ctx.moveTo(x, -40);
    else ctx.lineTo(x, i % 2 ? -34 : -40);
  }
  ctx.stroke();
  ctx.fillStyle = PAL.cream;
  ctx.fillRect(-25.4, -46, 50.8, 1.6);
  ctx.fillRect(-25.6, -29, 51.2, 1.6);
  ctx.fillStyle = "rgba(255,255,255,0.28)";
  ctx.beginPath();
  ctx.ellipse(6, -56, 3, 9, 0.2, 0, TAU);
  ctx.fill();
}

function matchbox(ctx) {
  rr(ctx, -30, -100, 60, 100, 3);
  ink(ctx, shade(ctx, "matchbox", 30, PAL.goldDeep, PAL.gold, "#ffdc93"));
  ctx.fillStyle = PAL.terraDeep;
  ctx.fillRect(-30, -99, 9, 98);
  ctx.fillStyle = PAL.cream;
  rr(ctx, -16, -84, 40, 68, 3);
  ctx.fill();
  ctx.fillStyle = PAL.tealInk;
  ctx.beginPath();
  ctx.arc(4, -50, 15, 0, TAU);
  ctx.fill();
  ctx.fillStyle = PAL.gold;
  ctx.beginPath();
  ctx.moveTo(4, -63);
  ctx.quadraticCurveTo(14, -48, 4, -40);
  ctx.quadraticCurveTo(-6, -48, 4, -63);
  ctx.fill();
}

function teapot(ctx) {
  ctx.beginPath();
  ctx.ellipse(-46, -46, 18, 20, 0, 0, TAU);
  ctx.lineWidth = 10;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.lineWidth = 7;
  ctx.strokeStyle = PAL.sageDeep;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(34, -26);
  ctx.quadraticCurveTo(56, -30, 60, -66);
  ctx.lineTo(70, -66);
  ctx.quadraticCurveTo(68, -20, 34, -12);
  ink(ctx, PAL.sageDeep);
  ctx.beginPath();
  ctx.moveTo(-28, 0);
  ctx.bezierCurveTo(-56, -14, -52, -66, -24, -76);
  ctx.lineTo(24, -76);
  ctx.bezierCurveTo(52, -66, 56, -14, 28, 0);
  ctx.closePath();
  ink(ctx, shade(ctx, "teapot", 48, PAL.sageDeep, PAL.sage, "#dbe8cf"));
  ctx.beginPath();
  ctx.moveTo(-26, -75);
  ctx.quadraticCurveTo(0, -96, 26, -75);
  ctx.closePath();
  ink(ctx, PAL.sageDeep);
  ctx.beginPath();
  ctx.arc(0, -93.6, 6, 0, TAU);
  ink(ctx, PAL.gold);
  ctx.strokeStyle = PAL.cream;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-46, -40);
  ctx.quadraticCurveTo(0, -28, 46, -40);
  ctx.stroke();
}

/** Two rails and `n` equal steps: step k stands at exactly k/n of the height. */
let rungs = 10;
function ladder(ctx) {
  for (const x of [-14, 14]) {
    rr(ctx, x - 3, -100, 6, 100, 2);
    ink(ctx, shade(ctx, "wood", 18, "#6b4632", "#a87450", "#d9a878"), 1.1);
  }
  const th = Math.min(4, 26 / rungs);
  for (let i = 1; i <= rungs; i++) {
    const y = -(i / rungs) * 100;
    rr(ctx, -17, y, 34, th, 1);
    ink(ctx, i % 5 === 0 || i === rungs ? PAL.gold : "#c99a6b", 0.9);
    ctx.fillStyle = "rgba(255,244,214,0.45)";
    ctx.fillRect(-15, y + 0.5, 30, th * 0.26);
  }
}

function broom(ctx) {
  rr(ctx, -2.6, -100, 5.2, 74, 2.4);
  ink(ctx, shade(ctx, "stick", 3, "#7a4f36", "#b98a67", "#e0b98c"), 1);
  ctx.beginPath();
  ctx.moveTo(-6, -34);
  ctx.lineTo(6, -34);
  ctx.quadraticCurveTo(13, -20, 15, 0);
  ctx.lineTo(-15, 0);
  ctx.quadraticCurveTo(-13, -20, -6, -34);
  ink(ctx, shade(ctx, "straw", 15, PAL.goldDeep, PAL.gold, "#ffdc93"), 1.1);
  ctx.strokeStyle = "rgba(94,60,20,0.55)";
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  for (let i = -5; i <= 5; i++) {
    ctx.moveTo(i * 1.05, -30);
    ctx.lineTo(i * 2.7, -0.6);
  }
  ctx.stroke();
  for (const y of [-33, -27]) {
    rr(ctx, -7.6, y, 15.2, 2.6, 1);
    ink(ctx, PAL.terra, 0.7);
  }
}

function candle(ctx) {
  ctx.beginPath();
  ctx.ellipse(20, -9, 8, 7, 0, 0, TAU);
  ctx.lineWidth = 4;
  ctx.strokeStyle = PAL.goldDeep;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-24, -9);
  ctx.quadraticCurveTo(0, -4, 24, -9);
  ctx.quadraticCurveTo(18, 0, 10, 0);
  ctx.lineTo(-10, 0);
  ctx.quadraticCurveTo(-18, 0, -24, -9);
  ink(ctx, shade(ctx, "dish", 24, PAL.goldDeep, PAL.gold, "#ffe2a0"));
  ctx.beginPath();
  ctx.moveTo(-9, -8);
  ctx.lineTo(-9, -80);
  ctx.quadraticCurveTo(-6, -86, 0, -83);
  ctx.quadraticCurveTo(7, -86, 9, -78);
  ctx.lineTo(9, -8);
  ctx.closePath();
  ink(ctx, shade(ctx, "wax", 9, "#cbbd98", PAL.cream, "#fffaf0"));
  ctx.beginPath();
  ctx.moveTo(-9, -72);
  ctx.quadraticCurveTo(-13, -58, -9.4, -50);
  ctx.moveTo(5, -82);
  ctx.quadraticCurveTo(7, -64, 4, -58);
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#e6dcc0";
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -100);
  ctx.quadraticCurveTo(7, -89, 0, -83);
  ctx.quadraticCurveTo(-7, -89, 0, -100);
  ink(ctx, "#ffc861", 0.8);
  ctx.fillStyle = "#fff3c9";
  ctx.beginPath();
  ctx.ellipse(0, -87.5, 1.9, 3.4, 0, 0, TAU);
  ctx.fill();
}

function boot(ctx) {
  ctx.beginPath();
  ctx.moveTo(-20, -4);
  ctx.lineTo(-18, -92);
  ctx.lineTo(18, -92);
  ctx.lineTo(18, -44);
  ctx.quadraticCurveTo(44, -40, 42, -4);
  ctx.closePath();
  ink(ctx, shade(ctx, "boot", 40, "#4e2f26", "#7f4b38", "#b9775a"));
  rr(ctx, -21, -100, 42, 13, 4);
  ink(ctx, PAL.sageDeep);
  rr(ctx, -22, -7, 66, 7, 2);
  ink(ctx, "#33241f");
  ctx.strokeStyle = PAL.gold;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    ctx.moveTo(4, -78 + i * 11);
    ctx.lineTo(17, -72 + i * 11);
  }
  ctx.stroke();
  ctx.fillStyle = "rgba(255,244,214,0.3)";
  ctx.beginPath();
  ctx.ellipse(27, -29, 8, 4, 0.5, 0, TAU);
  ctx.fill();
}

function clock(ctx) {
  for (const x of [-16, 16]) {
    ctx.beginPath();
    ctx.ellipse(x, -5, 5, 5, 0, 0, TAU);
    ink(ctx, PAL.goldDeep);
  }
  ctx.beginPath();
  ctx.moveTo(0, -84);
  ctx.lineTo(0, -92);
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-13, -84, 10, Math.PI * 0.86, Math.PI * 1.92);
  ctx.closePath();
  ink(ctx, PAL.gold);
  ctx.beginPath();
  ctx.arc(13, -84, 10, Math.PI * 1.08, Math.PI * 0.14);
  ctx.closePath();
  ink(ctx, PAL.gold);
  rr(ctx, -5, -100, 10, 7, 3);
  ink(ctx, PAL.goldDeep);
  ctx.beginPath();
  ctx.arc(0, -45, 40, 0, TAU);
  ink(ctx, shade(ctx, "clock", 40, PAL.tealInk, PAL.teal, "#6fcfc6"));
  ctx.beginPath();
  ctx.arc(0, -45, 31, 0, TAU);
  ink(ctx, PAL.cream);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    const k = i % 3 ? 26.5 : 23;
    ctx.moveTo(Math.cos(a) * k, -45 + Math.sin(a) * k);
    ctx.lineTo(Math.cos(a) * 28.5, -45 + Math.sin(a) * 28.5);
  }
  ctx.stroke();
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(-9, -58);
  ctx.lineTo(0, -45);
  ctx.lineTo(16, -52);
  ctx.stroke();
  ctx.fillStyle = PAL.terra;
  ctx.beginPath();
  ctx.arc(0, -45, 3, 0, TAU);
  ctx.fill();
}

const DRAW = { thimble, mug, bottle, jug, matchbox, teapot, ladder, broom, candle, boot, clock };

/** A thing standing with its base at (x, y), h centimeters tall. */
export function drawThing(ctx, kind, x, y, h, steps = 10) {
  rungs = steps;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(h / 100, h / 100);
  DRAW[kind](ctx);
  ctx.restore();
}

/** The looking glass: a standing oval in a gilt frame, `h` cm tall. */
export function drawMirror(ctx, x, h, t, spent) {
  ctx.save();
  ctx.translate(x, 0);
  ctx.scale(h / 100, h / 100);
  ctx.beginPath();
  ctx.moveTo(-26, 0);
  ctx.lineTo(0, -22);
  ctx.lineTo(26, 0);
  ctx.lineWidth = 7;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.strokeStyle = PAL.goldDeep;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, -56, 32, 44, 0, 0, TAU);
  ink(ctx, shade(ctx, "gilt", 32, PAL.goldDeep, PAL.gold, "#ffe2a0"));
  ctx.beginPath();
  ctx.ellipse(0, -56, 26, 38, 0, 0, TAU);
  let g = cache.get("glass");
  if (!g) {
    g = ctx.createLinearGradient(-26, -94, 26, -18);
    g.addColorStop(0, "#d8f3ee");
    g.addColorStop(0.45, "#6fb9bd");
    g.addColorStop(1, "#24566c");
    cache.set("glass", g);
  }
  ink(ctx, spent ? "#2b4557" : g);
  if (!spent) {
    ctx.strokeStyle = "rgba(255,255,255,0.7)";
    ctx.lineWidth = 2.4;
    const s = Math.sin(t * 1.4) * 4;
    ctx.beginPath();
    ctx.moveTo(-14 + s, -44);
    ctx.lineTo(4 + s, -76);
    ctx.moveTo(-4 + s, -40);
    ctx.lineTo(14 + s, -72);
    ctx.stroke();
  }
  ctx.restore();
}

/** The bean pot (14 cm), its carved plate, and the stalk `h` cm tall from the floor. */
export function drawPot(ctx, x, h, t, top) {
  if (h > 0) {
    // One stem, a leaf every few centimeters, the bud exactly at h.
    const y1 = Math.min(h, top);
    const steps = Math.max(6, Math.min(26, Math.round(y1 / 7)));
    const lw = 1.2 + Math.min(4, h * 0.022);
    ctx.lineCap = "round";
    for (let pass = 0; pass < 2; pass++) {
      ctx.beginPath();
      ctx.moveTo(x, -10);
      for (let i = 1; i <= steps; i++) {
        const u = i / steps;
        ctx.lineTo(x + Math.sin(u * 9) * lw * 1.1 * (1 - u), -(10 + (y1 - 10) * u));
      }
      ctx.lineWidth = pass ? lw : lw + 1.2;
      ctx.strokeStyle = pass ? "#7fb06f" : INK;
      ctx.stroke();
    }
    for (let i = 1; i < steps; i++) {
      const u = i / steps;
      const side = i % 2 ? 1 : -1;
      const L = lw * (4.4 - 2.4 * u);
      const lx = x + Math.sin(u * 9) * lw * 1.1 * (1 - u);
      const ly = -(10 + (y1 - 10) * u);
      const nod = Math.sin(t * 1.5 + i) * 0.12;
      ctx.beginPath();
      ctx.ellipse(lx + side * L * 0.8, ly - L * 0.2, L, L * 0.44, side * (-0.5 + nod), 0, TAU);
      ctx.fillStyle = i % 3 ? "#5f8f58" : "#8fbd78";
      ctx.fill();
      ctx.lineWidth = 0.3;
      ctx.strokeStyle = INK;
      ctx.stroke();
    }
    if (h > top) {
      // Out of room: the stalk folds over under the shelf.
      ctx.beginPath();
      ctx.moveTo(x, -y1 + 4);
      ctx.bezierCurveTo(x + 30, -y1 - 2, x + 62, -y1 + 10, x + 66, -y1 + 74);
      ctx.lineWidth = lw;
      ctx.strokeStyle = "#7fb06f";
      ctx.stroke();
    } else {
      const b = lw * 1.5;
      ctx.beginPath();
      ctx.ellipse(x, -y1 + b, b * 0.72, b, 0, 0, TAU);
      ctx.fillStyle = PAL.gold;
      ctx.fill();
      ctx.lineWidth = 0.4;
      ctx.strokeStyle = INK;
      ctx.stroke();
    }
  }
  ctx.beginPath();
  ctx.moveTo(x - 9.5, -14);
  ctx.lineTo(x + 9.5, -14);
  ctx.lineTo(x + 7, 0);
  ctx.lineTo(x - 7, 0);
  ctx.closePath();
  ctx.fillStyle = PAL.terra;
  ctx.fill();
  ctx.lineWidth = 0.6;
  ctx.strokeStyle = INK;
  ctx.stroke();
  rr(ctx, x - 10.6, -16.4, 21.2, 4, 1.2);
  ctx.fillStyle = PAL.terraDeep;
  ctx.fill();
  ctx.stroke();
  if (h <= 0) {
    // The bean, waiting.
    ctx.beginPath();
    ctx.ellipse(x, -17.6, 3, 2, -0.3, 0, TAU);
    ctx.fillStyle = PAL.sage;
    ctx.fill();
    ctx.stroke();
  }
}

/**
 * Tuck's tail around a thing: 100 equal bands from floor to top, whatever the
 * height. `n` bands are laid on; when `lit` >= 0 the first `lit` of them glow
 * and the rest go dim. Past 100 the bands keep going up the same way.
 */
export function drawBands(ctx, kind, x, y, h, n, lit) {
  const step = h / 100;
  const most = Math.min(400, Math.max(n, lit));
  // Dim, cream, gold, ten-marks: four batched paths.
  for (let pass = 0; pass < 4; pass++) {
    ctx.beginPath();
    let any = false;
    for (let i = 0; i < most; i++) {
      const on = lit < 0 ? i < n : i < lit;
      const ten = i % 10 === 9;
      const cls = !on ? 0 : ten ? 3 : i % 2 ? 1 : 2;
      if (cls !== pass || (!on && i >= 100)) continue;
      any = true;
      const yy = y - (i + 0.5) * step;
      const hw = (halfWidth(kind, Math.min(0.995, (i + 0.5) / 100)) * h) / 100 + step * 0.9;
      ctx.moveTo(x - hw, yy);
      ctx.quadraticCurveTo(x, yy + step * 1.1, x + hw, yy);
    }
    if (!any) continue;
    ctx.lineWidth = step * 0.86;
    ctx.lineCap = "butt";
    ctx.strokeStyle =
      pass === 0 ? "rgba(20,35,60,0.5)" : pass === 1 ? PAL.cream : pass === 2 ? PAL.gold : PAL.terra;
    ctx.stroke();
  }
}

/** A brass plate screwed to a thing: a percent carved in it, or a dial that reads parts of 1. */
export function drawPlate(ctx, x, y, h, dial) {
  ctx.save();
  ctx.translate(x, y - h * 0.5);
  ctx.scale(h / 100, h / 100);
  if (dial) {
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, TAU);
    ink(ctx, PAL.cream, 1.6);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI * (0.8 + 1.4 * (i / 10));
      const k = i % 5 ? 8.6 : 6.6;
      ctx.moveTo(Math.cos(a) * k, Math.sin(a) * k);
      ctx.lineTo(Math.cos(a) * 10.4, Math.sin(a) * 10.4);
    }
    ctx.stroke();
    ctx.strokeStyle = PAL.terra;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-6, -5);
    ctx.stroke();
  } else {
    rr(ctx, -13, -8, 26, 16, 3);
    ink(ctx, PAL.gold, 1.4);
    ctx.fillStyle = "#5b3a12";
    ctx.font = '700 13px "Atkinson Hyperlegible", system-ui, sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("%", 0, 1);
  }
  ctx.restore();
}

export const heightOf = (t) => (t.cm ? num(t.cm) : t.grown ? num(t.grown) : 0);
