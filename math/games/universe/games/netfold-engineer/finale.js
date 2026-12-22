// The ending, after the last level: the day's parcels ride the belt into the
// truck, the door drops, and the truck drives out into the evening. It is drawn
// over the stage in its own 900 × 520 frame and allocates nothing per frame.

import { drawOri, drawWren, PAL, rr } from "../../runtime/art.js";
import { clamp01, inOut, outBounce } from "../../runtime/feel.js";
import { put } from "../../runtime/materials.js";
import * as art from "./workshop.js";

/** Over before the runtime's completion card opens (ENDING_MS, 7 s). */
export const ENDING_SECONDS = 6;

const KINDS = ["net", "wrap", "tent", "fill", "net", "tent", "wrap", "fill", "net"];
const wren = { x: -330, y: 150, face: 1, vx: 0, vy: 0, ground: 1, dash: 0, landed: 99, t: 0, acting: false, scale: 1.5 };
const ori = { x: -385, y: 40, face: 1, mood: "glad", t: 0, talk: 0, scale: 1.3 };
const TONES = ["#f2c15b", "#1fa6a2", "#d9734e", "#f7f4ec"];

/** A wheel with spokes, so the truck is seen to roll. */
function wheel(ctx, x, y, turn) {
  ctx.fillStyle = "#0b1a22";
  ctx.beginPath();
  ctx.arc(x, y, 30, 0, 7);
  ctx.fill();
  ctx.strokeStyle = "#c9d6d8";
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const a = turn + (i * Math.PI) / 3;
    ctx.moveTo(x - Math.cos(a) * 15, y - Math.sin(a) * 15);
    ctx.lineTo(x + Math.cos(a) * 15, y + Math.sin(a) * 15);
  }
  ctx.stroke();
}

/** `s` seconds since the ending began; `still` (reduced motion) holds one picture. */
export function drawEnding(ctx, seconds, still) {
  // The story is paced in 7.5 beats and played a quarter faster.
  const s = still ? seconds : seconds * 1.25;
  const { width, height } = ctx.canvas;
  const scale = Math.min(width / 920, height / 600);
  ctx.save();
  // In screen pixels, whatever the camera was doing: centred, with room below for the button.
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "rgb(5,20,29)";
  ctx.fillRect(0, 0, width, height);
  ctx.translate(width / 2, height * 0.42);
  ctx.scale(scale, scale);
  // The loading dock: the evening beyond the door, and the belt.
  ctx.fillStyle = "#f0bd72";
  ctx.fillRect(40, -200, 400, 350);
  ctx.fillStyle = "#c96b44";
  ctx.fillRect(40, 60, 400, 90);
  ctx.fillStyle = "#ffe4aa";
  ctx.beginPath();
  ctx.arc(360, -110, 38, 0, 7);
  ctx.fill();
  ctx.fillStyle = "#17324d";
  ctx.fillRect(-450, 150, 900, 80);
  ctx.fillStyle = "#48636a";
  rr(ctx, -450, 108, 500, 20, 9);
  ctx.fill();
  ctx.strokeStyle = "#0b1a22";
  ctx.lineWidth = 3;
  const roll = still ? 0 : (s * 90) % 30;
  ctx.beginPath();
  for (let x = -450 + roll; x < 44; x += 30) {
    ctx.moveTo(x, 111);
    ctx.lineTo(x, 125);
  }
  ctx.stroke();

  const drive = still ? 0 : inOut(clamp01((s - 5.2) / 1.9));
  const truck = drive * drive * 720;
  const jolt = still || s < 4.6 ? 0 : Math.sin(s * 38) * 1.6;
  ctx.save();
  ctx.translate(truck, jolt);
  // The cargo box, open at the back until the last parcel is in.
  ctx.fillStyle = "#0e2533";
  ctx.fillRect(52, -40, 210, 170);
  ctx.restore();

  // Parcels ride the belt and stack up inside.
  for (let i = 0; i < KINDS.length; i++) {
    const k = still ? 1 : clamp01((s - 0.2 - i * 0.4) / 1.3);
    if (k <= 0) continue;
    const col = i % 3;
    const row = Math.floor(i / 3);
    const tx = 176 - col * 58;
    const ty = 56 - row * 52;
    const ride = clamp01(k / 0.75);
    const up = clamp01((k - 0.75) / 0.25);
    const x = -480 + (tx + 460) * ride;
    const y = 36 + (ty - 36) * outBounce(up);
    put(ctx, art.parcel(KINDS[i]), x + (up >= 1 ? truck : 0), y + (up >= 1 ? jolt : 0));
  }

  ctx.save();
  ctx.translate(truck, jolt);
  // The rolling door comes down, then the side of the truck shows the seal.
  const shut = still ? 0 : clamp01((s - 4.5) / 0.55);
  if (shut > 0) {
    ctx.fillStyle = "#1f8f8c";
    ctx.fillRect(52, -40, 210, 170 * outBounce(shut));
  }
  ctx.strokeStyle = "#f7f4ec";
  ctx.lineWidth = 9;
  ctx.strokeRect(52, -40, 210, 170);
  ctx.fillStyle = "#f2c15b";
  rr(ctx, 262, 30, 110, 100, 18);
  ctx.fill();
  ctx.fillStyle = "#a7dcd8";
  rr(ctx, 298, 44, 58, 38, 8);
  ctx.fill();
  ctx.fillStyle = "#17324d";
  ctx.fillRect(46, 128, 334, 14);
  wheel(ctx, 108, 146, truck / 30);
  wheel(ctx, 322, 146, truck / 30);
  ctx.restore();

  wren.t = ori.t = still ? 1 : s;
  wren.ground = still || s < 5.6 || Math.sin(s * 9) < 0 ? 1 : 0;
  wren.y = wren.ground ? 150 : 128;
  drawWren(ctx, wren);
  drawOri(ctx, ori);

  // Paper confetti as the truck pulls out.
  const burst = still ? 1.2 : s - 5;
  if (burst > 0) {
    for (let i = 0; i < 70; i++) {
      const fall = burst * (70 + ((i * 37) % 90));
      const y = -270 + fall - ((i * 53) % 120);
      if (y > 215) continue;
      ctx.fillStyle = TONES[i % 4];
      ctx.fillRect(-430 + ((i * 131) % 860) + Math.sin(burst * 3 + i) * 14, y, 9, 5 + (i % 3) * 3);
    }
  }
  ctx.strokeStyle = PAL.gold;
  ctx.lineWidth = 3;
  ctx.strokeRect(-450, -230, 900, 460);
  ctx.restore();
}
