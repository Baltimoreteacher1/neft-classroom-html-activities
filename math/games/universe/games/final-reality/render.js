// The Final Reality — the chamber, the Engine, and where everything stands on each shape of
// screen. Reads the world, never writes it.

import { drawOri, drawWren, glow, PAL, rr, shadow } from "../../runtime/art.js";
import { Baker, paint, rivet, slab } from "../../runtime/materials.js";
import { commons, MACHINES, RIG } from "./machines.js";
import { onStage } from "./rules.js";

const RING = [PAL.gold, PAL.tealGlow, PAL.terra, PAL.sage, PAL.cream];
const bake = new Baker();

export const isShort = (view) => view.mode === "wide" && view.scale < 0.85;

/**
 * Where the machine, Wren and the Engine go. `view` is the shell's stage in units; on a
 * wide screen the top holds the goal and the bottom the words being said.
 */
export function layout(view) {
  const { W, H, mode, scale } = view;
  // A short, wide window (a phone on its side with a mouse): words left, machine right.
  const short = isShort(view);
  const top = mode === "wide" && !short ? 76 : 6;
  const bottom = mode === "stack" || short ? H - 6 : H - 74;
  const s = Math.min(1.12, (W - 10) / RIG.w, (bottom - top) / RIG.h);
  const room = W - RIG.w * s;
  const ox = mode === "stack" ? room / 2 : short ? room - 6 : Math.min(room - 12, room * 0.64);
  const oy = mode === "stack" ? Math.max(top, (bottom - RIG.h * s) * 0.42) : top;
  const floor = Math.min(H - 14, mode === "stack" ? oy + RIG.h * s + 112 : H - 84);
  const wren =
    mode === "stack"
      ? floor - (oy + RIG.h * s) > 70
        ? { x: W * 0.2, y: floor, scale: Math.min(0.9, (floor - oy - RIG.h * s - 4) / 105), low: true }
        : null
      : ox > 150 && !short
        ? { x: ox * 0.56, y: floor, scale: 1 }
        : null;
  const engine =
    mode === "stack"
      ? { x: W / 2, y: oy + RIG.h * s * 0.42, k: 1.15 }
      : { x: W - 150, y: top + 130, k: 1.25 };
  // Letters stay readable: at least 12 px on the glass.
  return { s, ox, oy, floor, wren, engine, W, H, mode, short, min: 12 / (scale * s) };
}

function chamber(W, H, floor, fixed) {
  return bake.get(`room${W}x${H}:${floor}:${fixed}`, W, H, (g) => {
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#071a26");
    sky.addColorStop(0.55, fixed ? "#1f5a55" : "#173c48");
    sky.addColorStop(1, fixed ? "#3b7a63" : "#3d2a24");
    g.fillStyle = sky;
    g.fillRect(0, 0, W, H);
    // Arched windows onto the broken sky.
    for (let i = 0; i * 210 < W; i++) {
      const x = 30 + i * 210;
      g.beginPath();
      g.moveTo(x, floor);
      g.lineTo(x, 170);
      g.arc(x + 70, 170, 70, Math.PI, 0);
      g.lineTo(x + 140, floor);
      g.closePath();
      const v = g.createLinearGradient(0, 100, 0, floor);
      v.addColorStop(0, "#0d2c3a");
      v.addColorStop(1, fixed ? "#4f9a86" : "#8a5238");
      g.fillStyle = v;
      g.fill();
      g.strokeStyle = "rgba(233,198,122,.28)";
      g.lineWidth = 5;
      g.stroke();
      g.fillStyle = "rgba(244,236,216,.12)";
      for (let k = 0; k < 7; k++) {
        const sx = x + 14 + ((k * 47 + i * 29) % 110);
        const sy = 130 + ((k * 83) % Math.max(60, floor - 200));
        g.beginPath();
        g.moveTo(sx, sy);
        g.lineTo(sx + 14, sy + 5);
        g.lineTo(sx + 4, sy + 17);
        g.fill();
      }
    }
    for (let x = -20; x < W; x += 210) {
      paint(g, "stone", (c) => rr(c, x, -10, 36, floor + 10, 4), x, -10, 36, floor + 10, {
        tone: "#2a4652",
      });
      rivet(g, x + 18, 40, 4, "#c9a35a");
      rivet(g, x + 18, floor - 30, 4, "#c9a35a");
    }
    paint(g, "wood", (c) => rr(c, -6, floor, W + 12, H - floor + 8, 2), -6, floor, W + 12, H - floor + 8, {
      tone: "#4a3526",
      plank: 26,
    });
  });
}

/** The work board the machine stands on, so it reads against anything behind it. */
function board(L) {
  const w = Math.round(RIG.w * L.s);
  const h = Math.round(RIG.h * L.s);
  return bake.get(`board${w}x${h}`, w + 12, h + 12, (g) => {
    g.fillStyle = "rgba(5,24,34,.8)";
    rr(g, 6, 6, w, h, 20);
    g.fill();
    g.strokeStyle = "rgba(201,147,47,.75)";
    g.lineWidth = 3;
    g.stroke();
    for (const [x, y] of [
      [18, 18],
      [w - 6, 18],
      [18, h - 6],
      [w - 6, h - 6],
    ])
      rivet(g, x, y, 3.5, "#c9a35a");
  });
}

/** Five rings round a core. A ring that has been solved is flung off. */
function engine(ctx, w, e, t, calm, falling) {
  const still = w.done && !w.show;
  const time = calm ? 0 : t;
  glow(ctx, e.x, e.y, 130 * e.k, still ? "rgba(111,227,216,.8)" : "rgba(217,115,78,.8)", 0.3);
  w.stages.forEach((s, i) => {
    const flung = s.done ? (falling?.stage === i ? falling.p : 1) : 0;
    const r = (38 + i * 19) * e.k * (1 + flung * 0.5);
    const spin = time * (0.35 + i * 0.12) * (i % 2 ? -1 : 1) + i;
    ctx.globalAlpha = s.done ? Math.max(0.08, 0.8 - flung) : 0.62;
    ctx.strokeStyle = RING[i];
    ctx.lineWidth = 9 * e.k;
    ctx.beginPath();
    for (let k = 0; k < 5; k++) {
      const a = spin + (k * Math.PI * 2) / 5;
      ctx.moveTo(e.x + Math.cos(a) * r, e.y + Math.sin(a) * r);
      ctx.arc(e.x, e.y, r, a, a + 0.95);
    }
    ctx.stroke();
  });
  ctx.globalAlpha = 1;
  ctx.fillStyle = still ? "#6fe3d8" : "#d9734e";
  ctx.beginPath();
  ctx.arc(e.x, e.y, 24 * e.k, 0, 7);
  ctx.fill();
  ctx.fillStyle = "#061b27";
  ctx.beginPath();
  for (const d of [-8, 8]) ctx.ellipse(e.x + d * e.k, e.y - 3, 4 * e.k, still ? 1.5 : 4 * e.k, 0, 0, 7);
  ctx.fill();
}

const wren = { x: 0, y: 0, face: 1, vx: 0, vy: 0, ground: 1, dash: 0, landed: 99, t: 0, scale: 1, pose: "", hand: null, look: null };
const ori = { x: 0, y: 0, face: 1, mood: "curious", t: 0, scale: 1 };

function friends(ctx, L, at, t, v, lookAt) {
  if (!at) return;
  shadow(ctx, at.x, at.y, 24 * at.scale, 0.4);
  wren.x = at.x;
  wren.y = at.y;
  wren.t = t;
  wren.scale = 1.05 * at.scale;
  wren.pose = v.showing ? (v.ok ? (v.p > 0.7 ? "celebrate" : "") : v.p > 0.55 ? "worry" : "") : "";
  wren.look = lookAt;
  drawWren(ctx, wren);
  // Under the board on a phone there is no head room: Ori stands beside, not above.
  ori.x = at.x + (at.low ? 62 : -58) * at.scale;
  ori.y = at.y - (at.low ? 62 : 112) * at.scale;
  ori.t = t;
  ori.mood = v.oriMood;
  ori.scale = 0.9 * at.scale;
  drawOri(ctx, ori);
}

/** The title: the Engine over the chamber, Wren and Ori looking up at it. */
export function drawTitle(ctx, w, t, view, v) {
  const stack = view.mode === "stack";
  const { W, H } = view;
  const floor = stack ? H * 0.55 : H - 92;
  slab(ctx, chamber(W, H, Math.round(floor), false), 0, 0);
  const e = { x: W * (stack ? 0.6 : 0.26), y: stack ? H * 0.32 : H * 0.34, k: stack ? 0.95 : 1.4 };
  engine(ctx, w, e, t, v.calm);
  friends(ctx, null, { x: W * (stack ? 0.28 : 0.27), y: floor, scale: stack ? 1 : 1.5 }, t, v, e);
}

/**
 * Draw the chamber and the machine in play. Returns the layout and the controls, for the
 * hands that touch them.
 */
export function draw(ctx, w, t, view, v) {
  const L = layout(view);
  const show = w.show;
  const s = show ? show.was : onStage(w);
  const p = show ? (v.calm ? 1 : Math.min(1, (show.t + v.frac) / (show.len * 0.9))) : 0;
  slab(ctx, chamber(L.W, L.H, Math.round(L.floor), !!(w.done && !show)), 0, 0);
  engine(ctx, w, L.engine, t, v.calm, show?.ok && !show.move ? { stage: show.stage, p } : null);
  const shown = {
    ...v,
    show: !!show,
    showing: !!show && !show.move,
    move: !!show?.move,
    ok: !!show?.ok,
    action: show?.action,
    p,
  };
  friends(ctx, L, L.wren, t, shown, { x: L.ox + 200 * L.s, y: L.oy + 180 * L.s });
  if (w.done && !show) return { L, list: [] };
  const machine = MACHINES[s.kind];
  // A new ring slides in from the side.
  const slide = v.calm ? 0 : (1 - Math.min(1, v.since / 0.45)) ** 3 * (L.W - L.ox);
  ctx.save();
  ctx.translate(L.ox + slide, L.oy);
  ctx.drawImage(board(L).img, -6, -6, board(L).w, board(L).h);
  ctx.scale(L.s, L.s);
  const list = machine.controls(s, v.desk);
  machine.draw(ctx, L, s, v.desk, shown);
  commons(ctx, L, list, shown, s.kind);
  if (!show && v.ring) {
    const c = list.find((k) => k.id === v.ring);
    if (c) {
      ctx.strokeStyle = "#ffe9b8";
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 5]);
      rr(ctx, c.x - c.w / 2 - 4, c.y - c.h / 2 - 4, c.w + 8, c.h + 8, 16);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  if (show?.ok && !show.move && p > 0.75) glow(ctx, 250, 190, 230, "rgba(123,220,143,.55)", (p - 0.75) * 1.6);
  ctx.restore();
  return { L, list };
}
