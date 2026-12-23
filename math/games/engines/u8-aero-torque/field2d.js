// The flat drawing of the craft and containment deck, used when 3D is unavailable.
// Integer coordinates and a Pivot instead of ctx.rotate keep it allocation-free per frame.
import { alphaLevel, dot, line, rect, ring, roundRect, staticLayer, text } from "../core/draw.js";
import {
  ARM,
  H,
  LINE_MAX,
  LINE_X0,
  LINE_X1,
  LINE_Y,
  PIVOT_X,
  PIVOT_Y,
  PROBES,
  S_ANGLE,
  S_BOUND,
  S_FIELD,
  W,
} from "./layout.js";

const GAUGE_Y = PIVOT_Y + 120;
const HALF_PI = Math.PI / 2;
const HALF_W = W / 2;
const ARC_FROM = Math.PI * 1.15;
const ARC_TO = Math.PI * 1.85;

export function renderField(g, ctx) {
  g.backdrop(ctx);
  if (g.mode === "eq") drawCraft(g, ctx);
  else drawDeck(g, ctx);
}

function drawCraft(g, ctx) {
  const a = g.springs.pos[S_ANGLE];
  const pv = g.pivot;
  pv.setFrom(PIVOT_X, PIVOT_Y, g.springs.pos, S_ANGLE);
  // Fulcrum pylon.
  ctx.fillStyle = "#24365c";
  ctx.beginPath();
  ctx.moveTo(PIVOT_X - 46, H - 40);
  ctx.lineTo(PIVOT_X + 46, H - 40);
  ctx.lineTo(PIVOT_X + 10, PIVOT_Y);
  ctx.lineTo(PIVOT_X - 10, PIVOT_Y);
  ctx.closePath();
  ctx.fill();
  // Beam, level mark and thrusters, rotated in JS.
  ctx.fillStyle = "#3b5785";
  pv.rectPath(ctx, 0, 0, ARM * 2 + 40, 20);
  ctx.fill();
  ctx.fillStyle = "#ffd166";
  pv.rectPath(ctx, 0, 0, 4, 32);
  ctx.fill();
  ctx.fillStyle = "#1c2a45";
  pv.rectPath(ctx, -(ARM - 30), 25, 44, 30);
  ctx.fill();
  pv.rectPath(ctx, ARM - 30, 25, 44, 30);
  ctx.fill();
  // Level bubble on an arc gauge (diegetic HUD).
  ctx.strokeStyle = "#2c3e63";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(PIVOT_X, GAUGE_Y, 60, ARC_FROM, ARC_TO);
  ctx.stroke();
  const bubble = -HALF_PI + a * 1.6;
  ctx.fillStyle = Math.abs(a) < 0.01 ? "#7bdc8f" : "#f2b45a";
  dot(ctx, (PIVOT_X + Math.cos(bubble) * 60) | 0, (GAUGE_Y + Math.sin(bubble) * 60) | 0, 9);
  // Pans hang vertically from the beam ends.
  // Pan contents go through a typed array: a load from it is always a raw
  // double, never a mix of representations V8 would have to box.
  const pan = g.panW;
  pan[0] = g.lw;
  pan[1] = g.rw;
  drawPan(g, ctx, pv.px(-ARM, 0), pv.py(-ARM, 0), true);
  drawPan(g, ctx, pv.px(ARM, 0), pv.py(ARM, 0), false);
  if (g.tier >= 1) drawScaffold(g, ctx);
}

/**
 * One pan. Reads its own weights: a double FIELD passed as an argument to a
 * call V8 does not inline is re-boxed every frame once the caller is optimized.
 */
function drawPan(g, ctx, x, y, left) {
  const cans = left ? g.lc | 0 : 0;
  const weights = g.panW[left ? 0 : 1];
  const gauge = left ? g.labels.lGauge : g.labels.rGauge;
  const floor = y + 134;
  ctx.strokeStyle = "#5b6f96";
  ctx.lineWidth = 2;
  ctx.beginPath();
  line(ctx, x, y, x - 70, floor);
  line(ctx, x, y, x + 70, floor);
  ctx.stroke();
  ctx.fillStyle = "#2c3e63";
  roundRect(ctx, x - 82, floor, 164, 12, 5);
  ctx.fill();
  // Canisters.
  let cx = x - 74;
  ctx.font = "700 15px system-ui";
  ctx.textAlign = "center";
  for (let i = 0; i < cans; i++) {
    ctx.fillStyle = "#46c2b8";
    roundRect(ctx, cx, floor - 44, 26, 44, 8);
    ctx.fill();
    ctx.fillStyle = "#04201d";
    text(ctx, "x", cx + 13, floor - 16);
    cx += 30;
  }
  // Iron weights in rows (a gap after five when a row holds ten); a half weight draws half-width.
  const startX = cans > 0 ? cx + 4 : x - 74;
  // Math.max yields a float in optimized code (-0 rules): truncate it.
  const perRow = cans > 0 ? Math.max(3, ((x + 80 - startX) / 14) | 0) | 0 : 10;
  // Whole blocks, then (for a half-unit pan) one half-width block. Integer math
  // only: weights are whole or end in .5, so halves = 2 * weights is exact.
  const halves = (weights * 2 + 0.5) | 0;
  const full = halves >> 1;
  const count = full + (halves & 1);
  ctx.fillStyle = "#8d99ad";
  for (let i = 0; i < count; i++) {
    const w = i < full ? 12 : 6;
    const col = i % perRow;
    const row = (i / perRow) | 0;
    rect(ctx, startX + col * 14 + (col >= 5 && perRow === 10 ? 4 : 0), floor - 13 - row * 13, w, 12);
  }
  // Engraved gauge plate: the iron mass on this pan.
  ctx.fillStyle = "#111a2e";
  roundRect(ctx, x - 34, floor + 18, 68, 26, 6);
  ctx.fill();
  ctx.fillStyle = "#e8eefc";
  ctx.font = "700 16px system-ui";
  text(ctx, gauge, x, floor + 37);
}

function drawScaffold(g, ctx) {
  const L = g.labels;
  ctx.textAlign = "center";
  ctx.font = "700 20px system-ui";
  ctx.fillStyle = "#ffd166";
  ctx.fillText(L.left, PIVOT_X - ARM, 70);
  ctx.fillText(L.right, PIVOT_X + ARM, 70);
  ctx.fillText(L.torque, PIVOT_X, 70);
  // Gravity vectors scaled by each side's total.
  const lTot = g.lc * g.eq.x + g.lw;
  const rTot = g.rw;
  const scale = 90 / Math.max(lTot, rTot, 1);
  ctx.strokeStyle = "#ffd166";
  ctx.lineWidth = 4;
  ctx.beginPath();
  line(ctx, PIVOT_X - ARM + 120, 100, PIVOT_X - ARM + 120, 100 + lTot * scale);
  line(ctx, PIVOT_X + ARM - 120, 100, PIVOT_X + ARM - 120, 100 + rTot * scale);
  ctx.stroke();
  // Tier 2, multiply rounds: ghost partition of the right pan into equal groups.
  if (g.tier >= 2 && g.lc > 1) {
    const pv = g.pivot;
    const x = pv.px(ARM, 0);
    const y = pv.py(ARM, 0) + 134;
    ctx.strokeStyle = "rgba(255,209,102,0.7)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let k = 1; k < g.lc; k++) {
      const gx = x - 82 + (164 * k) / g.lc;
      line(ctx, gx, y - 110, gx, y);
    }
    ctx.stroke();
  }
}

function drawDeck(g, ctx) {
  const field = g.springs.pos[S_FIELD];
  // Inline, not g.probeX(): a spring position passed as an argument is boxed.
  const bx = (LINE_X0 + ((LINE_X1 - LINE_X0) * g.springs.pos[S_BOUND]) / LINE_MAX) | 0;
  // Laser field band, sweeping out from the boundary.
  if (field > 0.01) {
    // Plain comparisons, not Math.min/Math.abs: a builtin call V8 does not
    // inline returns a boxed double.
    alphaLevel(ctx, ((field > 1 ? 1 : field) * 7 + 0.5) | 0);
    ctx.fillStyle = "#46c2b8";
    const end = g.right ? LINE_X1 + 20 : LINE_X0 - 20;
    const reach = ((end - bx) * field) | 0;
    rect(ctx, reach < 0 ? bx + reach : bx, LINE_Y - 90, reach < 0 ? -reach : reach, 80);
    ctx.globalAlpha = 1;
  }
  // Number deck (static ticks and numerals are a pre-rendered layer).
  if (!g.deckLayer) {
    g.deckLayer = staticLayer(W, H, (c) => {
      c.strokeStyle = "#a9b6d3";
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(LINE_X0 - 30, LINE_Y);
      c.lineTo(LINE_X1 + 30, LINE_Y);
      c.stroke();
      c.fillStyle = "#e8eefc";
      c.font = "16px system-ui";
      c.textAlign = "center";
      for (let i = 0; i <= LINE_MAX; i++) {
        const x = g.probeX(i);
        c.fillRect(x - 1, LINE_Y - (i % 2 === 0 ? 10 : 6), 2, i % 2 === 0 ? 20 : 12);
        if (i % 2 === 0) c.fillText(String(i), x, LINE_Y + 32);
      }
    });
  }
  ctx.drawImage(g.deckLayer, 0, 0, W, H);
  // Probes light up by the TRUE inequality once the field fires.
  for (let v = 0; v < PROBES; v++) {
    const s = g.probeState[v];
    ctx.fillStyle = s === 1 ? "#7bdc8f" : s === -1 ? "#ff6b6b" : s === 2 ? "#f2b45a" : "#3b5785";
    dot(ctx, g.probeX(v), LINE_Y - 50, 7);
  }
  // Boundary thruster with its engraved value, the node, and the sweep chevron.
  ctx.fillStyle = "#24365c";
  roundRect(ctx, bx - 18, LINE_Y - 150, 36, 46, 8);
  ctx.fill();
  ctx.fillStyle = "#e8eefc";
  ctx.font = "700 18px system-ui";
  ctx.textAlign = "center";
  // The number engraved on the thruster is where the dial is now.
  text(ctx, g.bound.input.value, bx, LINE_Y - 120);
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#ffd166";
  ctx.fillStyle = g.closed ? "#ffd166" : "#070d1a";
  ring(ctx, bx, LINE_Y, 11);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#ffd166";
  const d = g.right ? 1 : -1;
  ctx.beginPath();
  ctx.moveTo((bx + d * 26) | 0, LINE_Y - 128);
  ctx.lineTo((bx + d * 44) | 0, LINE_Y - 118);
  ctx.lineTo((bx + d * 26) | 0, LINE_Y - 108);
  ctx.closePath();
  ctx.fill();
  // Inequality plate.
  ctx.font = "700 26px system-ui";
  ctx.fillText(g.labels.left, HALF_W, 80);
}
