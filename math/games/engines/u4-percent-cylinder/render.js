// The flat sky, drawn only when WebGL is not available. Same story and same words as the 3D view.
// Allocation-free after the first frame: every string comes from g.labels, built on state change.

import { H, W } from "../core/engine.js";

const BASE = 455; // the pad, 0%
const SCALE = 350; // canvas units per 100%
const LEFT = 250;
const RIGHT = 710;
const MID = W / 2;
const INK = "#f7f4ec";
const GOLD = "#f2c15b";
const TEAL = "#5fd4d0";
const NAVY = "#17324d";
const FONT = "800 38px system-ui";
const SMALL = "700 30px system-ui";

const y = (share) => (BASE - share * SCALE) | 0;

function plate(ctx, text, x, top, fill, ink, width) {
  if (!text) return;
  ctx.fillStyle = fill;
  ctx.fillRect((x - width / 2) | 0, top - 23, width, 46);
  ctx.fillStyle = ink;
  ctx.textAlign = "center";
  ctx.fillText(text, x, top + 1);
}

function rail(ctx, x, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 2, y(1), 4, SCALE);
  for (let i = 0; i <= 10; i++) ctx.fillRect(x - 10, y(i / 10) - 1, 20, 3);
}

function station(ctx, at, docked) {
  const top = y(at);
  ctx.strokeStyle = docked ? "#7bdc8f" : GOLD;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.ellipse(MID, top, 74, 15, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#1d6f8c";
  ctx.fillRect(MID - 150, top - 18, 56, 36);
  ctx.fillRect(MID + 94, top - 18, 56, 36);
}

function rocket(ctx, height, flying) {
  const c = y(height);
  ctx.save();
  ctx.translate(MID, c);
  ctx.scale(1.35, 1.35);
  ctx.translate(-MID, -c);
  ctx.fillStyle = INK;
  ctx.fillRect(MID - 18, c - 26, 36, 52);
  ctx.fillStyle = "#ff7a59";
  ctx.beginPath();
  ctx.moveTo(MID - 18, c - 26);
  ctx.lineTo(MID, c - 56);
  ctx.lineTo(MID + 18, c - 26);
  ctx.moveTo(MID - 18, c + 4);
  ctx.lineTo(MID - 34, c + 36);
  ctx.lineTo(MID - 18, c + 26);
  ctx.moveTo(MID + 18, c + 4);
  ctx.lineTo(MID + 34, c + 36);
  ctx.lineTo(MID + 18, c + 26);
  ctx.fill();
  ctx.fillStyle = NAVY;
  ctx.beginPath();
  ctx.arc(MID, c - 4, 11, 0, Math.PI * 2);
  ctx.fill();
  if (flying) {
    ctx.fillStyle = "#ff8a3a";
    ctx.beginPath();
    ctx.moveTo(MID - 12, c + 28);
    ctx.lineTo(MID, c + 74);
    ctx.lineTo(MID + 12, c + 28);
    ctx.fill();
  }
  ctx.restore();
}

export function drawSky(ctx, g) {
  const { q, labels: L } = g;
  ctx.fillStyle = "#0b1f3a";
  ctx.fillRect(0, 0, W, H);
  if (!q) return;
  const cal = g.mode === "calibrate";
  const at = g.stationAt();
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#2a3553";
  ctx.fillRect(MID - 90, BASE + 36, 180, 16);
  ctx.font = SMALL;
  rail(ctx, LEFT, TEAL);
  ctx.textAlign = "right";
  ctx.fillStyle = INK;
  for (let i = 0; i <= 10; i++) {
    if (g.tier < 1 && i % 5 !== 0) continue;
    if (g.revealed && Math.abs(i / 10 - at) < 0.055) continue;
    ctx.fillText(L.pct[i], LEFT - 20, y(i / 10));
  }
  ctx.font = FONT;
  if (!cal) {
    rail(ctx, RIGHT, TEAL);
    ctx.fillStyle = INK;
    ctx.textAlign = "left";
    ctx.fillText(L.zero, RIGHT + 24, BASE);
    ctx.fillStyle = GOLD;
    ctx.fillRect(LEFT, y(at) - 1, RIGHT - LEFT, 2);
  }
  if (g.revealed) station(ctx, at, g.docked && g.phase === 2);
  else {
    ctx.fillStyle = "rgba(219,231,250,0.25)";
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.arc(MID - 90 + ((i * 71) % 190), y(0.2 + i * 0.11), 42, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (g.phase === 0 && g.lastTry >= 0) {
    ctx.fillStyle = INK;
    ctx.fillRect(MID - 60, y(g.lastTry) - 1, 120, 3);
    plate(ctx, L.last, MID + 190, y(g.lastTry), NAVY, INK, 260);
  }
  rocket(ctx, g.flight[0], g.phase === 1);
  if (g.revealed) plate(ctx, L.station, LEFT - 90, y(at), GOLD, NAVY, 140);
  plate(ctx, L.mark, RIGHT + 100, y(L.markAt), g.mode === "whole" ? NAVY : GOLD, g.mode === "whole" ? TEAL : NAVY, 150);
  plate(ctx, L.top, RIGHT + 100, y(1), g.mode === "whole" ? GOLD : NAVY, g.mode === "whole" ? NAVY : TEAL, 150);
  plate(ctx, L.cloud, MID, 34, NAVY, GOLD, 720);
  plate(ctx, L.you, MID, Math.max(26, y(g.flight[0]) - 100), INK, NAVY, 250);
}
