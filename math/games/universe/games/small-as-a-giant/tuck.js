// Small as a Giant — Tuck, a felt house-spirit. Canvas paths only.
//
// Drawn from the feet in a box exactly 100 units tall: the crown of the cap is
// the top of the box, so what the student sees IS the height the rules use.
// The tail is a striped measuring tape: gold and cream bands.

import { PAL } from "../../runtime/art.js";

const TAU = Math.PI * 2;
/** Tuck, and Bo: the same pattern, sewn from other cloth. */
const cloth = (felt, light, dark, cap, capDark, capLight, trim, trimDark, scarf, shoe, tail) => ({
  felt, light, dark, cap, capDark, capLight, trim, trimDark, scarf, shoe, tail, body: null, head: null, hat: null,
});
const TUCK = cloth("#e08a5e", "#f0a878", "#b85c3c", "#1f8f8c", "#0f5f60", "#3cb8b0", PAL.gold, PAL.goldDeep, PAL.sage, PAL.sage, PAL.gold);
const BO = cloth("#8fb59a", "#b9d3b6", "#5b8069", "#c9683f", "#8a4026", "#e58d5f", PAL.cream, "#b9a985", PAL.gold, PAL.goldDeep, "#5b8069");
const INK = "#14233c";
const RIM = "rgba(196,238,236,0.75)";
const BANDS = [5, 5];
const STITCH = [2.6, 2.6];
const NONE = [];

let C = TUCK;
function fills(ctx) {
  if (C.body) return;
  C.body = ctx.createLinearGradient(-24, 0, 24, 0);
  C.body.addColorStop(0, C.dark);
  C.body.addColorStop(0.55, C.felt);
  C.body.addColorStop(1, C.light);
  C.head = ctx.createRadialGradient(10, -64, 4, 2, -56, 34);
  C.head.addColorStop(0, C.light);
  C.head.addColorStop(0.6, C.felt);
  C.head.addColorStop(1, C.dark);
  C.hat = ctx.createLinearGradient(-30, 0, 32, 0);
  C.hat.addColorStop(0, C.capDark);
  C.hat.addColorStop(0.6, C.cap);
  C.hat.addColorStop(1, C.capLight);
}

/** One reusable pose. The renderer fills it in; nothing is allocated per frame. */
export const POSE = {
  x: 0,
  y: 0,
  h: 40,
  bo: 0, // 1: draw Bo
  face: 1,
  run: 0, // 0..1 how much of a run
  stride: 0,
  air: 0, // -1 rising .. 1 falling, 0 on the ground
  sx: 1,
  sy: 1,
  mood: "calm", // calm | strain | wow | worry | cheer | climb
  tail: 1, // 0 while the tail is wrapped around something
  alpha: 1,
  t: 0,
  sway: 0,
  arms: 0, // 1: both arms up, carrying
  look: 0, // -1..1 where the eyes are turned
};

function felt(ctx, fill, lw = 1.8) {
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = lw;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

function drawTail(ctx, p) {
  const w = Math.sin(p.t * 2.6) * 4 + p.sway * 6;
  ctx.beginPath();
  ctx.moveTo(-14, -15);
  ctx.bezierCurveTo(-40, -6, -58 - p.run * 6, -20 + w, -52 - p.run * 8, -40 + w);
  ctx.bezierCurveTo(-49, -52 + w, -36, -50 + w, -38, -41 + w);
  ctx.lineCap = "round";
  ctx.lineWidth = 12;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.lineWidth = 9;
  ctx.strokeStyle = C.tail;
  ctx.stroke();
  ctx.lineCap = "butt";
  ctx.setLineDash(BANDS);
  ctx.strokeStyle = PAL.cream;
  ctx.stroke();
  ctx.setLineDash(NONE);
  ctx.lineCap = "round";
}

function limb(ctx, x0, y0, x1, y1, w, color) {
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.lineWidth = w + 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.lineWidth = w;
  ctx.strokeStyle = color;
  ctx.stroke();
}

function foot(ctx, x, y) {
  ctx.beginPath();
  ctx.ellipse(x + 2, y - 4.4, 9, 4.6, 0, 0, TAU);
  felt(ctx, C.shoe);
}

function eye(ctx, x, y, rx, ry, shut) {
  if (shut) {
    ctx.beginPath();
    ctx.arc(x, y - 1, rx, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = INK;
    ctx.stroke();
    return;
  }
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.ellipse(x + rx * 0.3, y - ry * 0.38, rx * 0.36, ry * 0.3, 0, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x - rx * 0.3, y + ry * 0.4, rx * 0.18, ry * 0.14, 0, 0, TAU);
  ctx.fill();
}

export function drawTuck(ctx, p) {
  C = p.bo ? BO : TUCK;
  fills(ctx);
  const s = p.h / 100;
  ctx.save();
  ctx.globalAlpha = p.alpha;
  ctx.translate(p.x, p.y);
  ctx.scale(p.face * s * p.sx, s * p.sy);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const lean = p.run * 0.09;
  ctx.rotate(lean);
  const cyc = p.stride * TAU;
  const climb = p.mood === "climb";
  const swing = climb ? Math.sin(cyc) * 6 : Math.sin(cyc) * 13 * p.run;
  const liftA = Math.max(0, Math.cos(cyc)) * 8 * p.run;
  const liftB = Math.max(0, -Math.cos(cyc)) * 8 * p.run;
  const bob = p.run ? Math.abs(Math.sin(cyc)) * -2 * p.run : Math.sin(p.t * 2.1) * 0.5;
  const dangle = p.air ? 5 : 0;

  if (p.tail) drawTail(ctx, p);

  // Far leg and arm, body, near leg and arm.
  limb(ctx, 8, -16, 9 - swing, -6 - liftB + dangle * 0.4, 7, C.dark);
  foot(ctx, 9 - swing, -liftB + dangle * 0.4);
  const armUp = p.arms || p.mood === "cheer" ? -26 : p.air < 0 || climb ? -20 : p.air > 0 ? -12 : 0;
  limb(ctx, 15, -36 + bob, 25 + swing * 0.5, -24 + bob + armUp + (climb ? swing : 0), 7, C.dark);

  ctx.beginPath();
  ctx.moveTo(-19, -13 + bob);
  ctx.bezierCurveTo(-28, -34 + bob, -17, -50 + bob, 0, -50 + bob);
  ctx.bezierCurveTo(17, -50 + bob, 28, -34 + bob, 19, -13 + bob);
  ctx.bezierCurveTo(14, -6 + bob, -14, -6 + bob, -19, -13 + bob);
  felt(ctx, C.body);
  ctx.fillStyle = PAL.cream;
  ctx.beginPath();
  ctx.ellipse(6, -22 + bob, 12, 11, 0, 0, TAU);
  ctx.fill();
  ctx.setLineDash(STITCH);
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = C.dark;
  ctx.beginPath();
  ctx.moveTo(7, -31 + bob);
  ctx.lineTo(7, -13 + bob);
  ctx.stroke();
  ctx.setLineDash(NONE);

  limb(ctx, -8, -16, -8 + swing, -6 - liftA + dangle, 7, C.felt);
  foot(ctx, -8 + swing, -liftA + dangle);

  // Ears: two soft leaves that lag behind the head.
  const twitch = p.run || p.air ? 0 : Math.max(0, Math.sin(p.t * 0.9) - 0.97) * 90 * Math.sin(p.t * 38);
  const flop = p.sway * 7 + p.air * -7 + twitch;
  ctx.beginPath();
  ctx.moveTo(-20, -68);
  ctx.bezierCurveTo(-40, -78 + flop, -52, -62 + flop, -46, -50 + flop);
  ctx.bezierCurveTo(-36, -47 + flop, -26, -52, -21, -57);
  ctx.closePath();
  felt(ctx, C.body);
  ctx.beginPath();
  ctx.moveTo(-25, -63);
  ctx.bezierCurveTo(-36, -68 + flop, -43, -60 + flop, -41, -54 + flop);
  ctx.lineWidth = 3;
  ctx.strokeStyle = PAL.cream;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(26, -68);
  ctx.bezierCurveTo(42, -76 + flop, 48, -62 + flop, 42, -52 + flop);
  ctx.bezierCurveTo(36, -50 + flop, 30, -54, 27, -58);
  ctx.closePath();
  felt(ctx, C.dark);

  // Head and face, turned toward where Tuck is going.
  ctx.beginPath();
  ctx.ellipse(3, -58 + bob, 30, 24, 0, 0, TAU);
  felt(ctx, C.head);
  ctx.fillStyle = PAL.cream;
  ctx.beginPath();
  ctx.ellipse(10, -54 + bob, 21, 16, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "rgba(217,115,78,0.5)";
  ctx.beginPath();
  ctx.ellipse(-5, -47 + bob, 4.6, 3, 0, 0, TAU);
  ctx.ellipse(26, -47 + bob, 4, 3, 0, 0, TAU);
  ctx.fill();
  const blink = Math.sin(p.t * 1.3) > 0.985;
  const wow = p.mood === "wow";
  const shut = p.mood === "strain" || p.mood === "cheer" || blink;
  const er = wow ? 6 : 5;
  const lx = p.look * 2.4;
  eye(ctx, 2 + lx, -56 + bob, er, wow ? 8.4 : 7.2, shut);
  eye(ctx, 19 + lx, -56 + bob, er * 0.94, wow ? 8.4 : 7.2, shut);
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  if (p.mood === "worry") {
    ctx.beginPath();
    ctx.moveTo(-4, -65 + bob);
    ctx.lineTo(4, -67.5 + bob);
    ctx.moveTo(25, -65 + bob);
    ctx.lineTo(18, -67.5 + bob);
    ctx.stroke();
  }
  ctx.fillStyle = PAL.terraDeep;
  ctx.beginPath();
  ctx.ellipse(11, -49.5 + bob, 2.6, 2, 0, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  if (wow) ctx.ellipse(11, -43.5 + bob, 3, 3.8, 0, 0, TAU);
  else if (p.mood === "worry") ctx.arc(11, -41 + bob, 3.6, 1.15 * Math.PI, 1.85 * Math.PI);
  else if (p.mood === "strain") {
    ctx.moveTo(7, -44 + bob);
    ctx.lineTo(15, -44 + bob);
  } else ctx.arc(11, -47 + bob, p.mood === "cheer" ? 5 : 4, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  // Scarf.
  ctx.beginPath();
  ctx.moveTo(-17, -38 + bob);
  ctx.quadraticCurveTo(2, -30 + bob, 20, -38 + bob);
  ctx.lineWidth = 9;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.lineWidth = 6;
  ctx.strokeStyle = C.scarf;
  ctx.stroke();

  // Near arm over the scarf.
  limb(ctx, -15, -35 + bob, -23 - swing * 0.6, -22 + bob + armUp - (climb ? swing : 0), 7, C.felt);

  // Cap: the crown touches 100 exactly; the tip flops with the motion.
  const tip = p.sway * 10;
  ctx.beginPath();
  ctx.moveTo(2, -99);
  ctx.bezierCurveTo(-18, -101, -40 + tip, -98 + flop, -45 + tip, -78 + flop);
  ctx.bezierCurveTo(-36 + tip, -86 + flop, -22, -84, -14, -78);
  ctx.closePath();
  felt(ctx, C.capDark);
  ctx.beginPath();
  ctx.moveTo(-27, -68);
  ctx.bezierCurveTo(-26, -90, -12, -100, 4, -100);
  ctx.bezierCurveTo(21, -100, 32, -88, 32, -69);
  ctx.quadraticCurveTo(4, -83, -27, -68);
  felt(ctx, C.hat);
  ctx.beginPath();
  ctx.moveTo(-27, -68);
  ctx.quadraticCurveTo(4, -83, 32, -69);
  ctx.lineWidth = 8;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.lineWidth = 5.4;
  ctx.strokeStyle = C.trim;
  ctx.stroke();
  ctx.setLineDash(STITCH);
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = C.trimDark;
  ctx.stroke();
  ctx.setLineDash(NONE);
  ctx.beginPath();
  ctx.arc(-45 + tip, -76 + flop, 5, 0, TAU);
  felt(ctx, C.trim);
  // Moonlight along the crown.
  ctx.beginPath();
  ctx.moveTo(-20, -84);
  ctx.bezierCurveTo(-14, -93, -6, -97, 6, -97.4);
  ctx.lineWidth = 2;
  ctx.strokeStyle = RIM;
  ctx.stroke();
  ctx.restore();
}
