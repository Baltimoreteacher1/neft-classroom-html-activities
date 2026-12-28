// The Long Nap — who lives here: three broods, the queen, the toad and guests, the owl,
// and the things they use (husks, pots, pods, the moonflower, the table).
//
// Bodies are baked once; only lids, wings, arms and petals are drawn live.

import { glow } from "../../runtime/light.js";
import { motion } from "../../runtime/cast.js";
import { alpha, Baker, contact, darken, dice, lighten, paint, put, putAt, rr } from "../../runtime/materials.js";

const TAU = Math.PI * 2;
const INK = "#14231f";
const bake = new Baker();
export const COATS = ["#d9734e", "#2f9f98", "#e0a93c"];
const FONT = '"Atkinson Hyperlegible", system-ui, sans-serif';

const ball = (g, x, y, rx, ry, tone, rot = 0) => {
  const v = g.createRadialGradient(x - rx * 0.35, y - ry * 0.45, 1, x, y, Math.max(rx, ry) * 1.15);
  v.addColorStop(0, lighten(tone, 0.45));
  v.addColorStop(0.45, tone);
  v.addColorStop(1, darken(tone, 0.5));
  g.fillStyle = v;
  g.beginPath();
  g.ellipse(x, y, rx, ry, rot, 0, TAU);
  g.fill();
};
const eye = (g, x, y, r) => {
  ball(g, x, y, r, r * 1.08, "#2c1a12");
  g.fillStyle = "#fffdf2";
  g.beginPath();
  g.arc(x - r * 0.3, y - r * 0.38, r * 0.32, 0, TAU);
  g.fill();
  g.beginPath();
  g.arc(x + r * 0.32, y + r * 0.34, r * 0.14, 0, TAU);
  g.fill();
};
const lid = (g, x, y, r) => {
  g.strokeStyle = "#3a2216";
  g.lineWidth = 1.7;
  g.lineCap = "round";
  g.beginPath();
  g.arc(x, y - r * 0.1, r * 0.8, 0.25, Math.PI - 0.25);
  g.stroke();
};

/** A hat for each brood: acorn cap, folded leaf, bell flower. */
function hat(g, i, x, y, s) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.rotate(-0.08);
  if (i === 0) {
    ball(g, 0, 0, 12, 7.5, "#a5512f");
    g.strokeStyle = "rgba(60,24,12,.55)";
    g.lineWidth = 0.9;
    for (let k = -2; k < 3; k++) {
      g.beginPath();
      g.moveTo(k * 4 - 3, -6);
      g.lineTo(k * 4 + 3, 5);
      g.moveTo(k * 4 + 3, -6);
      g.lineTo(k * 4 - 3, 5);
      g.stroke();
    }
    g.fillStyle = "#6b3a1e";
    g.fillRect(-1.3, -12, 2.8, 6);
  } else if (i === 1) {
    g.fillStyle = "#1f7f79";
    g.beginPath();
    g.moveTo(-13, 5);
    g.quadraticCurveTo(-7, -13, 8, -15);
    g.quadraticCurveTo(17, -16, 16, -9);
    g.quadraticCurveTo(8, -7, 12, 5);
    g.quadraticCurveTo(0, 1, -13, 5);
    g.fill();
    g.fillStyle = "rgba(180,244,230,.55)";
    g.beginPath();
    g.moveTo(-11, 3);
    g.quadraticCurveTo(-4, -11, 8, -13);
    g.quadraticCurveTo(0, -6, -11, 3);
    g.fill();
  } else {
    g.fillStyle = "#efc152";
    g.beginPath();
    g.moveTo(-12, 6);
    g.quadraticCurveTo(-8, 1, -7, -7);
    g.quadraticCurveTo(0, -17, 7, -7);
    g.quadraticCurveTo(8, 1, 12, 6);
    g.quadraticCurveTo(8, 3, 5, 6);
    g.quadraticCurveTo(0, 2, -5, 6);
    g.quadraticCurveTo(-8, 3, -12, 6);
    g.fill();
    g.fillStyle = "rgba(255,250,220,.65)";
    g.beginPath();
    g.ellipse(-3.5, -5, 1.8, 6, 0.2, 0, TAU);
    g.fill();
    g.fillStyle = "#5c7d3f";
    g.fillRect(-1.2, -17, 2.4, 5);
  }
  g.restore();
}

/** A singer from the front: big eyes wide apart, a striped front, a hat. */
const singer = (i, mouth) =>
  bake.get(`s${i}${mouth}`, 44, 56, (g) => {
    const tone = ["#c98a55", "#7fae8f", "#d8b465"][i];
    g.strokeStyle = darken(tone, 0.6);
    g.lineWidth = 2;
    g.lineCap = "round";
    for (const s of [-1, 1])
      for (const [dy, dx] of [[42, 9], [46, 6]]) {
        g.beginPath();
        g.moveTo(22 + s * 7, dy - 5);
        g.quadraticCurveTo(22 + s * (dx + 5), dy - 4, 22 + s * (dx + 3), dy + 7);
        g.stroke();
      }
    ball(g, 22, 38, 11, 14, tone);
    g.save();
    g.beginPath();
    g.ellipse(22, 38, 11, 14, 0, 0, TAU);
    g.clip();
    g.strokeStyle = alpha(darken(tone, 0.55), 0.6);
    g.lineWidth = 2.4;
    for (const y of [38, 43.5, 49]) {
      g.beginPath();
      g.arc(22, y - 9, 13, 0.6, Math.PI - 0.6);
      g.stroke();
    }
    g.restore();
    ball(g, 22, 24, 14, 11, lighten(tone, 0.08));
    eye(g, 11.5, 22, 6.2);
    eye(g, 32.5, 22, 6.2);
    g.fillStyle = "rgba(217,104,72,.5)";
    g.beginPath();
    g.ellipse(14, 30, 2.6, 1.7, 0, 0, TAU);
    g.ellipse(30, 30, 2.6, 1.7, 0, 0, TAU);
    g.fill();
    if (mouth) {
      g.fillStyle = "#4a1c14";
      g.beginPath();
      g.ellipse(22, 30.4, 3.6, 4, 0, 0, TAU);
      g.fill();
      g.fillStyle = "#e88a66";
      g.beginPath();
      g.ellipse(22, 32.8, 2.2, 1.4, 0, 0, TAU);
      g.fill();
    } else {
      g.strokeStyle = "#4a1c14";
      g.lineWidth = 1.5;
      g.beginPath();
      g.arc(22, 27.6, 3.2, 0.3, Math.PI - 0.3);
      g.stroke();
    }
    hat(g, i, 22, 13, 0.98);
  });

/** A veined wing of gold glass, root at the left. */
const wing = () =>
  bake.get("wing", 96, 48, (g) => {
    const trace = () => {
      g.beginPath();
      g.moveTo(2, 28);
      g.bezierCurveTo(18, 2, 66, -4, 92, 14);
      g.bezierCurveTo(98, 24, 78, 40, 46, 44);
      g.bezierCurveTo(24, 46, 8, 38, 2, 28);
      g.closePath();
    };
    trace();
    const v = g.createLinearGradient(0, 0, 96, 40);
    v.addColorStop(0, "rgba(255,226,150,.85)");
    v.addColorStop(0.5, "rgba(214,240,214,.5)");
    v.addColorStop(1, "rgba(255,240,196,.7)");
    g.fillStyle = v;
    g.fill();
    g.strokeStyle = "rgba(150,96,30,.85)";
    g.lineWidth = 1.7;
    g.stroke();
    g.save();
    trace();
    g.clip();
    g.lineWidth = 1;
    g.strokeStyle = "rgba(150,96,30,.6)";
    for (const [x, y] of [[92, 12], [84, 24], [68, 36], [46, 42], [26, 42]]) {
      g.beginPath();
      g.moveTo(3, 28);
      g.quadraticCurveTo(x * 0.45, y * 0.4 + 8, x, y);
      g.stroke();
    }
    for (const x of [30, 48, 64, 78]) {
      g.beginPath();
      g.moveTo(x, 4);
      g.quadraticCurveTo(x + 5, 22, x - 4, 44);
      g.stroke();
    }
    g.restore();
    g.fillStyle = "rgba(255,255,244,.5)";
    g.beginPath();
    g.ellipse(48, 12, 26, 3.4, -0.12, 0, TAU);
    g.fill();
  });

/** A singer with its wings, in one of three beats: one picture to copy instead of three. */
const bug = (i, mouth, beat) =>
  bake.get(`bug${i}${mouth}${beat}`, 100, 78, (g) => {
    const w = wing();
    for (const side of [-1, 1]) {
      g.save();
      g.translate(50 + side * 4, 49);
      g.scale(side * 0.46, 0.54);
      g.rotate(-0.4 - beat * 0.13);
      g.drawImage(w.img, 0, -28, w.w, w.h);
      g.restore();
    }
    g.drawImage(singer(i, mouth).img, 28, 22, 44, 56);
  });
/** Paint the singers before anyone wakes, so the first song does not stutter. */
export function rehearse(n) {
  if (n < 18) bug(n % 3, Math.floor(n / 3) % 2, Math.floor(n / 6));
  else if (n < 21) relic(n - 18);
}

/** One brood on the bough. k: 0 still below, 1 up and singing. */
export function crowd(ctx, i, x, y, n, k, t, sing, size = 1) {
  const calm = motion.calm;
  ctx.globalAlpha = Math.min(1, k * 2);
  for (const back of [1, 0])
    for (let j = back; j < n; j += 2) {
      const beat = calm ? 0 : Math.sin(t * 7 + j * 1.3 + i) * (sing ? 1 : 0.25);
      const s = size * (back ? 0.86 : 1) * (0.35 + 0.65 * k);
      const px = x + (j - (n - 1) / 2) * 21 * size;
      const py = y - (back ? 12 : 0) * size - Math.abs(beat) * 3 * k;
      const b = bug(i, sing && (calm || beat > -0.2) ? 1 : 0, beat > 0.35 ? 2 : beat < -0.35 ? 0 : 1);
      ctx.drawImage(b.img, px - 50 * s, py - 76 * s, 100 * s, 78 * s);
    }
  ctx.globalAlpha = 1;
}

/** Notes that rise while a brood sings. */
export function notes(ctx, i, x, y, t, k) {
  if (motion.low || k < 0.1) return;
  ctx.fillStyle = COATS[i];
  ctx.strokeStyle = COATS[i];
  ctx.lineWidth = 2;
  for (let j = 0; j < 3; j++) {
    const u = motion.calm ? 0.35 + j * 0.2 : (t * 0.42 + j / 3 + i * 0.13) % 1;
    const px = x + (j - 1) * 24 + Math.sin(u * 6 + j) * 7;
    const py = y - 62 - u * 46;
    ctx.globalAlpha = k * Math.sin(u * Math.PI);
    ctx.beginPath();
    ctx.ellipse(px, py, 4.6, 3.6, -0.4, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(px + 4, py - 1);
    ctx.lineTo(px + 4, py - 15);
    ctx.lineTo(px + 10, py - 11);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

// ---------- husks ----------
/** Rings, one a year; every tenth is dark, so a long sleep can still be read. */
function rings(ctx, i, x, y, hw, hh, years) {
  const n = Math.min(years, 99);
  const span = hw * 1.62;
  const gap = Math.min(hw * 0.2, span / n);
  ctx.lineCap = "round";
  for (let k = 1; k <= n; k++) {
    const u = -hw * 0.86 + gap * k;
    const e = Math.sqrt(Math.max(0.04, 1 - (u / hw) ** 2));
    const ten = k % 10 === 0;
    ctx.strokeStyle = ten ? "#4a200e" : COATS[i];
    ctx.lineWidth = ten ? Math.min(4, gap * 0.8) : Math.min(3, gap * 0.55);
    ctx.beginPath();
    ctx.ellipse(x + u, y, Math.max(1, hw * 0.09), hh * 0.93 * e, 0, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
  }
}
/** A brood asleep: a papery husk with one ring for every year of the sleep. */
export function husk(ctx, i, x, y, hw, hh, years, up, t, o) {
  // Once a sleep is chosen its rings are painted into the husk; while it is being chosen they are drawn live.
  const kept = o.chosen && years > 0;
  const s = bake.get(`husk${i}.${Math.round(hw)}${kept ? `.${years}` : ""}`, hw * 2 + 8, hh * 2 + 8, (g) => {
    const [cx, cy] = [hw + 4, hh + 4];
    const trace = () => {
      g.beginPath();
      g.moveTo(cx - hw, cy);
      g.bezierCurveTo(cx - hw * 0.86, cy - hh * 1.25, cx + hw * 0.5, cy - hh * 1.2, cx + hw, cy - hh * 0.12);
      g.bezierCurveTo(cx + hw * 0.62, cy + hh * 1.2, cx - hw * 0.84, cy + hh * 1.22, cx - hw, cy);
      g.closePath();
    };
    trace();
    g.lineWidth = 4;
    g.strokeStyle = "rgba(38,18,10,.7)";
    g.stroke();
    const v = g.createRadialGradient(cx - hw * 0.1, cy + hh * 0.1, 4, cx, cy, hw);
    v.addColorStop(0, "#ffdf9c");
    v.addColorStop(0.45, "#dfa050");
    v.addColorStop(1, "#8a5426");
    g.fillStyle = v;
    g.fill();
    // Light through paper, and the sleepers curled inside it.
    g.save();
    trace();
    g.clip();
    const r = dice(5 + i);
    for (let k = 0; k < 40; k++) {
      g.strokeStyle = r() < 0.5 ? "rgba(255,246,214,.22)" : "rgba(110,60,24,.2)";
      g.lineWidth = 0.8;
      const yy = cy - hh + r() * hh * 2;
      g.beginPath();
      g.moveTo(cx - hw, yy);
      g.quadraticCurveTo(cx, yy + r() * 10 - 5, cx + hw, yy + r() * 6 - 3);
      g.stroke();
    }
    g.fillStyle = "rgba(255,252,232,.42)";
    g.beginPath();
    g.ellipse(cx - hw * 0.1, cy - hh * 0.62, hw * 0.6, hh * 0.12, -0.03, 0, TAU);
    g.fill();
    g.restore();
    if (kept) rings(g, i, cx, cy, hw, hh, years);
  });
  const calm = motion.calm;
  const breath = calm || up > 0.4 ? 0 : Math.sin(t * 1.5 + i) * 0.014;
  ctx.globalAlpha = 1 - 0.55 * up;
  putAt(ctx, s, x, y, 1 + breath, 1 + breath * 1.6);
  if (years > 0 && !kept) rings(ctx, i, x, y, hw, hh, years);
  ctx.globalAlpha = 1;
  if (up < 0.6) {
    // Three sleepy heads out of the open end.
    const a = 1 - up / 0.6;
    ctx.globalAlpha = a;
    const h = bake.get(`nod${i}`, 40, 40, (g) => {
      const tone = ["#c98a55", "#7fae8f", "#d8b465"][i];
      ball(g, 20, 24, 14, 11.5, tone);
      lid(g, 12.5, 23, 5);
      lid(g, 27.5, 23, 5);
      g.strokeStyle = "#4a1c14";
      g.lineWidth = 1.4;
      g.beginPath();
      g.arc(20, 28.6, 2.2, 0, TAU);
      g.stroke();
      hat(g, i, 20, 14, 0.96);
    });
    const nod = calm ? 0 : Math.sin(t * 1.5 + i) * 1.6;
    putAt(ctx, h, x + hw * 0.78, y + 4 + nod, 1.05 * o.size, 1.05 * o.size, 0.22);
    if (!motion.low && years > 0)
      for (let j = 0; j < 2; j++) {
        const u = calm ? 0.3 + j * 0.35 : (t * 0.28 + j * 0.5 + i * 0.2) % 1;
        ctx.globalAlpha = a * Math.sin(u * Math.PI) * 0.9;
        const k = (11 + u * 8) / 19;
        putAt(ctx, snore(), x + hw * 0.86 + u * 12, y - hh * 0.6 - u * 24 - 5 * k, k, k);
      }
    ctx.globalAlpha = 1;
  }
}
/** One sleepy z, painted once: a letter of a new size in every frame is slow. */
const snore = () =>
  bake.get("z", 18, 18, (g) => {
    g.fillStyle = "#ffeec2";
    g.font = `800 19px ${FONT}`;
    g.textAlign = "center";
    g.fillText("z", 9, 14);
  });
/** The empty shell a brood leaves on the bough each time it has sung. */
export const relic = (i) =>
  bake.get(`relic${i}`, 15, 19, (g) => {
    const tone = i < 3 ? COATS[i] : ["#e8dfc4", "#e8b84f"][i - 3];
    ball(g, 7.5, 10, 5.4, 7.6, tone);
    g.strokeStyle = alpha(darken(tone, 0.7), 0.8);
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(7.5, 3);
    g.lineTo(7.5, 15);
    g.moveTo(3.4, 9);
    g.lineTo(11.6, 9);
    g.stroke();
  });

// ---------- honey ----------
const jar = (full) =>
  bake.get(`jar${full}`, 24, 26, (g) => {
    if (full) {
      paint(g, "glass", (c) => rr(c, 3, 6, 18, 18, 5), 3, 6, 18, 18, { tone: "#f6e3b0" });
      const v = g.createLinearGradient(0, 9, 0, 23);
      v.addColorStop(0, "#ffd873");
      v.addColorStop(1, "#c27a1c");
      g.fillStyle = v;
      rr(g, 5, 9.5, 14, 13, 4);
      g.fill();
      g.fillStyle = "rgba(255,255,236,.6)";
      g.fillRect(7, 11, 2.2, 8);
      paint(g, "cloth", (c) => rr(c, 2, 2, 20, 6, 3), 2, 2, 20, 6, { tone: "#d9734e", fold: 7 });
    } else {
      g.save();
      g.translate(12, 16);
      g.rotate(1.35);
      g.translate(-12, -14);
      paint(g, "glass", (c) => rr(c, 4, 6, 16, 16, 5), 4, 6, 16, 16, { tone: "#cfd8c4" });
      g.restore();
      g.fillStyle = "rgba(226,160,54,.75)";
      g.beginPath();
      g.ellipse(19, 23, 4, 1.6, 0, 0, TAU);
      g.fill();
    }
  });
export function pots(ctx, x, y, n, eaten, wide) {
  const gap = Math.min(23, wide / n);
  for (let i = 0; i < n; i++) put(ctx, jar(i < n - eaten ? 1 : 0), x + (i - (n - 1) / 2) * gap - 12, y - 22);
}

// ---------- pods ----------
export const podSprite = (kind) =>
  bake.get(`pod${kind}`, 46, 48, (g) => {
    const tone = kind === "old" ? "#8a6a42" : "#6f9a52";
    const trace = (c) => {
      c.beginPath();
      c.moveTo(23, 2);
      c.bezierCurveTo(29, 7, 43, 12, 43, 27);
      c.bezierCurveTo(43, 40, 33, 46, 23, 46);
      c.bezierCurveTo(13, 46, 3, 40, 3, 27);
      c.bezierCurveTo(3, 12, 17, 7, 23, 2);
      c.closePath();
    };
    g.save();
    g.shadowColor = "rgba(2,13,18,.55)";
    g.shadowBlur = 5;
    g.shadowOffsetY = 3;
    trace(g);
    g.fillStyle = darken(tone, 0.5);
    g.fill();
    g.restore();
    const v = g.createRadialGradient(15, 16, 2, 23, 26, 25);
    v.addColorStop(0, lighten(tone, 0.55));
    v.addColorStop(0.4, tone);
    v.addColorStop(1, darken(tone, 0.45));
    trace(g);
    g.fillStyle = v;
    g.fill();
    g.save();
    trace(g);
    g.clip();
    g.strokeStyle = alpha(darken(tone, 0.6), 0.35);
    g.lineWidth = 1.4;
    for (const d of [-13, 13]) {
      g.beginPath();
      g.moveTo(23, 2);
      g.quadraticCurveTo(23 + d * 1.7, 26, 23 + d * 0.4, 47);
      g.stroke();
    }
    g.fillStyle = "rgba(255,255,236,.42)";
    g.beginPath();
    g.ellipse(13, 18, 3.4, 8, 0.5, 0, TAU);
    g.fill();
    g.restore();
    g.strokeStyle = alpha(lighten(tone, 0.6), 0.7);
    g.lineWidth = 1.2;
    trace(g);
    g.stroke();
  });
export function pod(ctx, x, y, v, o = {}) {
  const s = o.scale || 1;
  if (o.on) {
    ctx.strokeStyle = "#ffe9b0";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y + 1, 25 * s, 0, TAU);
    ctx.stroke();
  }
  if (o.ring) {
    ctx.strokeStyle = "#6fe3d8";
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(x, y + 1, 30 * s, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.globalAlpha = o.a ?? 1;
  putAt(ctx, podSprite(o.old ? "old" : "new"), x, y, s, s, o.rot || 0);
  ctx.fillStyle = o.old ? "#f3e2bd" : "#fffbe6";
  ctx.font = `800 ${Math.max(o.px || 0, Math.round((o.old ? 18 : 22) * s))}px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 3.4;
  ctx.strokeStyle = "rgba(18,34,16,.75)";
  ctx.lineJoin = "round";
  ctx.strokeText(v, x, y + 4 * s);
  ctx.fillText(v, x, y + 4 * s);
  ctx.globalAlpha = 1;
}
export const seed = () =>
  bake.get("seed", 10, 12, (g) => {
    ball(g, 5, 6.4, 3.8, 5, "#c98b4a");
    g.fillStyle = "rgba(255,250,226,.7)";
    g.fillRect(3.2, 3.6, 1.3, 3);
  });

// ---------- the moonflower ----------
export function flower(ctx, x, y, open, t, big = 1) {
  const calm = motion.calm;
  const sway = calm ? 0 : Math.sin(t * 1.1 + x) * 0.05;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(sway);
  ctx.strokeStyle = "#3f6b3a";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -6);
  ctx.bezierCurveTo(8, 4, -8, 12, 0, 24);
  ctx.stroke();
  ctx.fillStyle = "#6f9a52";
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(s * 8, 8, 8, 3.6, s * 0.5, 0, TAU);
    ctx.fill();
  }
  ctx.translate(0, 34);
  ctx.scale(big, big);
  if (open > 0.05 && !motion.low) glow(ctx, 0, 0, 66 * open, "rgba(255,248,214,.9)", 0.75 * open);
  if (open < 0.12) {
    // A furled bud, tip down.
    const v = bake.get("bud", 26, 40, (g) => {
      g.fillStyle = "#cfd9b4";
      g.beginPath();
      g.moveTo(13, 38);
      g.bezierCurveTo(-2, 22, 3, 4, 13, 2);
      g.bezierCurveTo(23, 4, 28, 22, 13, 38);
      g.fill();
      g.strokeStyle = "rgba(90,120,70,.7)";
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(9, 4);
      g.quadraticCurveTo(4, 20, 13, 37);
      g.moveTo(17, 4);
      g.quadraticCurveTo(18, 20, 13, 37);
      g.stroke();
      g.fillStyle = "#6f9a52";
      g.beginPath();
      g.moveTo(4, 9);
      g.quadraticCurveTo(13, -4, 22, 9);
      g.lineTo(17, 6);
      g.lineTo(13, 12);
      g.lineTo(9, 6);
      g.fill();
    });
    putAt(ctx, v, 0, 2);
  } else {
    const petal = bake.get("petal", 22, 40, (g) => {
      const v = g.createLinearGradient(0, 40, 0, 0);
      v.addColorStop(0, "#f2d58a");
      v.addColorStop(0.35, "#fbf6e0");
      v.addColorStop(1, "#fffdf4");
      g.fillStyle = v;
      g.beginPath();
      g.moveTo(11, 39);
      g.bezierCurveTo(-3, 22, 2, 2, 11, 1);
      g.bezierCurveTo(20, 2, 25, 22, 11, 39);
      g.fill();
      g.strokeStyle = "rgba(170,150,90,.4)";
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(11, 36);
      g.lineTo(11, 8);
      g.stroke();
    });
    for (let ring = 0; ring < 2; ring++)
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU + ring * 0.35;
        const len = (ring ? 0.62 : 0.86) * (0.35 + 0.65 * open);
        ctx.save();
        ctx.rotate(a * open + Math.PI * (1 - open));
        ctx.scale(0.5 + 0.5 * open, len);
        ctx.drawImage(petal.img, -11, -40, 22, 40);
        ctx.restore();
      }
    ctx.fillStyle = "#e6a93c";
    ctx.beginPath();
    ctx.arc(0, 0, 6 * open, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

// ---------- the table, the toad, the guests ----------
const table = () =>
  bake.get("table", 104, 52, (g) => {
    paint(g, "stone", (c) => rr(c, 22, 20, 14, 30, 4), 22, 20, 14, 30, { tone: "#93907a" });
    paint(g, "stone", (c) => rr(c, 68, 20, 14, 30, 4), 68, 20, 14, 30, { tone: "#7f7d6a" });
    paint(g, "stone", (c) => rr(c, 4, 10, 96, 14, 6), 4, 10, 96, 14, { tone: "#b8b293", drop: 3 });
    paint(g, "cloth", (c) => (c.beginPath(), c.moveTo(28, 9), c.lineTo(76, 9), c.lineTo(72, 32), c.lineTo(52, 26), c.lineTo(32, 32), c.closePath()), 28, 9, 48, 23, { tone: "#2f8f88", fold: 14 });
  });
const dish = (hot) =>
  bake.get(`dish${hot}`, 26, 16, (g) => {
    ball(g, 13, 12, 11, 3.6, "#efe4c6");
    if (hot) ball(g, 13, 8.6, 7.6, 4.8, "#c8643c");
  });
const toadBody = () =>
  bake.get("toad", 84, 74, (g) => {
    const skin = "#7d8f4e";
    ball(g, 14, 62, 13, 9, darken(skin, 0.15));
    ball(g, 70, 62, 13, 9, darken(skin, 0.25));
    ball(g, 42, 50, 30, 23, skin);
    ball(g, 42, 56, 22, 15, "#d9cf96");
    ball(g, 42, 30, 28, 17, skin);
    const r = dice(4);
    for (let i = 0; i < 16; i++) ball(g, 16 + r() * 52, 22 + r() * 34, 1.4 + r() * 1.8, 1.3 + r() * 1.4, "#9aa862");
    // A napkin, tied under the chin.
    g.fillStyle = "#f4ecd8";
    g.beginPath();
    g.moveTo(24, 44);
    g.quadraticCurveTo(42, 52, 60, 44);
    g.lineTo(43, 70);
    g.closePath();
    g.fill();
    g.strokeStyle = "#d9734e";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(29, 50);
    g.quadraticCurveTo(42, 56, 55, 50);
    g.stroke();
    for (const x of [26, 58]) ball(g, x, 16, 11, 10.5, skin);
    for (const [x, y] of [[8, 70], [30, 72], [54, 72], [76, 70]]) ball(g, x, y - 2, 7, 3, darken(skin, 0.2));
  });
/** mood: wait | glad | sad | eat. `look` is a point he watches. */
export function toad(ctx, x, y, t, mood, look, s = 1) {
  const calm = motion.calm;
  contact(ctx, x, y + 1, 38 * s, 0.5);
  const puff = calm ? 0 : Math.sin(t * 1.7) * 0.02;
  const hop = mood === "glad" && !calm ? Math.abs(Math.sin(t * 5)) * 6 : 0;
  ctx.save();
  ctx.translate(x, y - hop);
  ctx.scale(s * (1 - puff), s * (1 + puff));
  ctx.drawImage(toadBody().img, -42, -72, 84, 74);
  const blink = !calm && (t * 0.31) % 1 < 0.035;
  for (const side of [-1, 1]) {
    const ex = side * 16;
    const ey = -57;
    ctx.fillStyle = "#f7f0d2";
    ctx.beginPath();
    ctx.ellipse(ex, ey, 7.4, blink ? 1 : 7.4, 0, 0, TAU);
    ctx.fill();
    if (!blink) {
      const a = Math.atan2(look.y - (y - 57 * s), look.x - (x + ex));
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.ellipse(ex + Math.cos(a) * 2.6, ey + Math.sin(a) * 2.6, 4.4, 3.2, 0, 0, TAU);
      ctx.fill();
      if (mood === "sad" || mood === "eat") {
        ctx.fillStyle = "#6c7c42";
        ctx.beginPath();
        ctx.ellipse(ex, ey - 4.4, 8.4, 4.6, side * 0.14, 0, TAU);
        ctx.fill();
      }
    }
  }
  ctx.strokeStyle = "#3c4722";
  ctx.lineWidth = 2.4;
  ctx.lineCap = "round";
  ctx.beginPath();
  if (mood === "glad") {
    ctx.fillStyle = "#7a2f22";
    ctx.arc(0, -43, 13, 0.1, Math.PI - 0.1);
    ctx.closePath();
    ctx.fill();
  } else if (mood === "eat") ctx.ellipse(0, -36, 4 + (calm ? 0 : Math.sin(t * 9) * 1.4), 2.4, 0, 0, TAU);
  else if (mood === "sad") ctx.arc(0, -27, 12, Math.PI + 0.5, TAU - 0.5);
  else ctx.arc(0, -45, 15, 0.45, Math.PI - 0.45);
  ctx.stroke();
  ctx.restore();
}
const snail = (tone) =>
  bake.get(`snail${tone}`, 44, 34, (g) => {
    g.fillStyle = "#cdb98a";
    g.beginPath();
    g.moveTo(3, 32);
    g.quadraticCurveTo(20, 22, 30, 27);
    g.quadraticCurveTo(31, 14, 37, 13);
    g.quadraticCurveTo(43, 15, 40, 32);
    g.closePath();
    g.fill();
    ball(g, 18, 18, 13, 12, tone);
    g.strokeStyle = alpha(darken(tone, 0.6), 0.7);
    g.lineWidth = 1.8;
    g.beginPath();
    for (let i = 0; i < 40; i++) g.lineTo(18 + Math.cos(i * 0.32) * i * 0.27, 18 + Math.sin(i * 0.32) * i * 0.25);
    g.stroke();
    g.strokeStyle = "#cdb98a";
    g.lineWidth = 1.6;
    for (const dx of [-1, 3]) {
      g.beginPath();
      g.moveTo(37, 14);
      g.lineTo(37 + dx, 5);
      g.stroke();
      ball(g, 37 + dx, 4.5, 2, 2, INK);
    }
  });
/** The feast. k: how far the guests have come; late: the snails' beards. */
export function feast(ctx, x, y, t, k, mood, late, look) {
  contact(ctx, x, y + 1, 52, 0.5);
  if (k > 0.02) {
    ctx.globalAlpha = Math.min(1, k * 1.5);
    const calm = motion.calm;
    for (const [i, dx, tone] of [[0, -84, "#d9734e"], [1, -50, "#2f9f98"]]) {
      const px = x + dx - (1 - k) * 60;
      const py = y - (mood === "glad" && !calm ? Math.abs(Math.sin(t * 6 + i)) * 5 : 0);
      contact(ctx, px, y + 1, 18, 0.4);
      ctx.drawImage(snail(tone).img, px - 22, py - 33, 44, 34);
      if (late) {
        ctx.fillStyle = "#eef2e2";
        ctx.beginPath();
        ctx.moveTo(px + 12, py - 14);
        ctx.quadraticCurveTo(px + 24, py - 6, px + 16, py + 1);
        ctx.quadraticCurveTo(px + 12, py - 6, px + 12, py - 14);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }
  put(ctx, table(), x - 52, y - 50);
  const hot = mood !== "sad" && k > 0.5 ? 1 : 0;
  put(ctx, dish(hot), x - 34, y - 56);
  put(ctx, dish(hot), x + 8, y - 56);
  if (hot && !motion.low && !motion.calm) {
    ctx.strokeStyle = "rgba(255,250,230,.4)";
    ctx.lineWidth = 2;
    for (const dx of [-21, 21]) {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) ctx.lineTo(x + dx + Math.sin(t * 3 + i * 0.9 + dx) * 3, y - 60 - i * 5);
      ctx.stroke();
    }
  }
  void look;
}

// ---------- the owl ----------
const owlBody = () =>
  bake.get("owl", 72, 92, (g) => {
    const tone = "#8c6b48";
    g.fillStyle = darken(tone, 0.3);
    g.beginPath();
    g.moveTo(24, 78);
    g.lineTo(36, 91);
    g.lineTo(48, 78);
    g.fill();
    ball(g, 36, 54, 25, 31, tone);
    ball(g, 36, 60, 17, 23, "#dcc79a");
    g.fillStyle = alpha(darken(tone, 0.2), 0.75);
    for (let r = 0; r < 4; r++)
      for (let i = -2; i < 3; i++) {
        g.beginPath();
        g.ellipse(36 + i * 7 + (r % 2) * 3, 46 + r * 9, 2.4, 3.4, 0, 0, TAU);
        g.fill();
      }
    ball(g, 36, 25, 25, 19, tone);
    g.fillStyle = tone;
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(36 + s * 10, 11);
      g.lineTo(36 + s * 25, 1);
      g.lineTo(36 + s * 24, 20);
      g.fill();
    }
    for (const s of [-1, 1]) ball(g, 36 + s * 11, 27, 11.5, 11.5, "#efe2bd");
    g.fillStyle = "#d98a2f";
    g.beginPath();
    g.moveTo(32, 32);
    g.lineTo(40, 32);
    g.lineTo(36, 41);
    g.fill();
    for (const x of [28, 44]) {
      g.strokeStyle = "#d98a2f";
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(x, 82);
      g.lineTo(x, 88);
      g.stroke();
    }
  });
/** k: 0 far away, 1 on the bough. */
export function owl(ctx, x, y, k, t, look, s = 1) {
  if (k < 0.02) return;
  const calm = motion.calm;
  const fly = 1 - k;
  const px = x + fly * 150;
  const py = y - fly * 120;
  ctx.save();
  ctx.translate(px, py);
  ctx.scale(s, s);
  ctx.globalAlpha = Math.min(1, k * 2);
  const beat = calm ? 0.2 : Math.sin(t * 11) * 0.7;
  const spread = Math.min(1, fly * 2.6);
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * 20, -52);
    ctx.scale(side, 1);
    ctx.rotate(spread * (beat - 0.5) + (1 - spread) * 1.25);
    ctx.fillStyle = "#6f5236";
    ctx.beginPath();
    ctx.moveTo(-4, -8);
    ctx.quadraticCurveTo(30, -22, 58 - 16 * (1 - spread), -2);
    ctx.quadraticCurveTo(34, 18, -4, 14);
    ctx.fill();
    ctx.strokeStyle = "rgba(240,220,170,.4)";
    ctx.lineWidth = 2;
    for (const d of [18, 30, 42]) {
      ctx.beginPath();
      ctx.moveTo(d * 0.5, -4);
      ctx.lineTo(d, 8);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.drawImage(owlBody().img, -36, -88, 72, 92);
  const blink = !calm && (t * 0.23) % 1 < 0.03;
  for (const side of [-1, 1]) {
    const a = Math.atan2(look.y - (py - 61), look.x - px);
    ctx.fillStyle = "#f2b84b";
    ctx.beginPath();
    ctx.ellipse(side * 11, -61, 7.6, blink ? 1 : 7.6, 0, 0, TAU);
    ctx.fill();
    if (!blink) {
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(side * 11 + Math.cos(a) * 2, -61 + Math.sin(a) * 2, 4.2, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
}

// ---------- the queen ----------
const queenFace = (mood) =>
  bake.get(
    `queen${mood}`,
    120,
    130,
    (g) => {
      const tone = "#c9a45c";
      if (mood === "up") {
        ball(g, 60, 92, 30, 36, tone);
        g.save();
        g.beginPath();
        g.ellipse(60, 92, 30, 36, 0, 0, TAU);
        g.clip();
        for (const [y, c] of [[84, "#2f8f88"], [98, "#d9734e"], [112, "#2f8f88"]]) {
          g.strokeStyle = c;
          g.lineWidth = 7;
          g.beginPath();
          g.arc(60, y - 26, 34, 0.5, Math.PI - 0.5);
          g.stroke();
        }
        g.restore();
        g.strokeStyle = darken(tone, 0.6);
        g.lineWidth = 4;
        g.lineCap = "round";
        for (const s of [-1, 1]) {
          g.beginPath();
          g.moveTo(60 + s * 24, 82);
          g.quadraticCurveTo(60 + s * 44, 74, 60 + s * 46, 56);
          g.stroke();
          g.beginPath();
          g.moveTo(60 + s * 16, 118);
          g.lineTo(60 + s * 20, 128);
          g.stroke();
        }
      }
      ball(g, 60, 50, 42, 34, lighten(tone, 0.06));
      const [lx, rx, y, r] = [30, 90, 46, 18];
      if (mood === "sleep") {
        ball(g, lx, y, r, r, lighten(tone, 0.2));
        ball(g, rx, y, r, r, lighten(tone, 0.2));
        for (const x of [lx, rx]) {
          g.strokeStyle = "#4a2a14";
          g.lineWidth = 4;
          g.lineCap = "round";
          g.beginPath();
          g.arc(x, y - 2, r * 0.72, 0.3, Math.PI - 0.3);
          g.stroke();
        }
      } else {
        eye(g, lx, y, r);
        eye(g, rx, y, r);
      }
      if (mood === "glare") {
        g.strokeStyle = "#5a3416";
        g.lineWidth = 7;
        g.beginPath();
        g.moveTo(14, 26);
        g.lineTo(46, 38);
        g.moveTo(106, 26);
        g.lineTo(74, 38);
        g.stroke();
      }
      g.strokeStyle = g.fillStyle = "#5a2316";
      g.lineWidth = 3.4;
      g.lineCap = "round";
      g.beginPath();
      if (mood === "up") {
        g.arc(60, 62, 10, 0.05, Math.PI - 0.05);
        g.closePath();
        g.fill();
      } else if (mood === "glare") {
        g.arc(60, 78, 9, Math.PI + 0.4, TAU - 0.4);
        g.stroke();
      } else {
        g.ellipse(60, 70, 4, 3.4, 0, 0, TAU);
        g.stroke();
      }
      // A small crown of gold leaves.
      for (let i = -2; i < 3; i++) {
        g.save();
        g.translate(60 + i * 10, 19 + Math.abs(i) * 2.4);
        g.rotate(i * 0.25);
        const v = g.createLinearGradient(0, -18, 0, 4);
        v.addColorStop(0, "#fff0b6");
        v.addColorStop(1, "#c98a1f");
        g.fillStyle = v;
        g.beginPath();
        g.moveTo(-5, 3);
        g.quadraticCurveTo(-5, -10, 0, i % 2 ? -13 : -18);
        g.quadraticCurveTo(5, -10, 5, 3);
        g.fill();
        g.restore();
      }
    },
    1.2,
  );
const blanket = () =>
  bake.get("blanket", 110, 50, (g) =>
    paint(g, "cloth", (c) => (c.beginPath(), c.moveTo(4, 14), c.quadraticCurveTo(55, -8, 106, 14), c.quadraticCurveTo(104, 48, 55, 49), c.quadraticCurveTo(6, 48, 4, 14), c.closePath()), 4, 2, 102, 47, { tone: "#d9734e", fold: 20 }),
  );
/** Asleep in the middle of her nest, or glaring out of a gaping one. */
export function queenIn(ctx, x, y, r, t, mood) {
  const k = (r / 46) * 1.02;
  const breath = motion.calm || mood !== "sleep" ? 0 : Math.sin(t * 1.4) * 0.03;
  const s = queenFace(mood);
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r * 1.02, 0, TAU);
  ctx.fillStyle = "#2a160e";
  ctx.fill();
  ctx.clip();
  if (!motion.low) glow(ctx, x, y, r * 1.5, "rgba(255,190,96,.7)", 0.8);
  ctx.translate(x, y);
  ctx.scale(k, k * (1 + breath));
  ctx.drawImage(s.img, -60, -52, 120, 130);
  ctx.drawImage(blanket().img, -55, 16 - breath * 60, 110, 50);
  ctx.restore();
}
/** Out at last: up through every gap, and the wings unfold over the whole hill. */
export function queenUp(ctx, x, y0, y1, k, t, s) {
  if (k <= 0.01) return;
  const calm = motion.calm;
  const rise = Math.min(1, k * 1.6);
  const e = 1 - (1 - rise) ** 3;
  const open = Math.max(0, Math.min(1, (k - 0.42) / 0.5));
  const o = open < 1 && !calm ? 1 + 0.12 * Math.sin(open * Math.PI) : 1;
  const y = y0 + (y1 - y0) * e - (calm ? 0 : Math.sin(t * 2.1) * 4 * open);
  const size = s * (0.45 + 0.55 * e);
  if (!motion.low) glow(ctx, x, y - 6, 190 * s * (0.4 + 0.6 * open), "rgba(255,226,150,.7)", 0.65 * rise);
  const w = wing();
  const beat = calm ? 0 : Math.sin(t * 5) * 0.05 * open;
  for (const side of [-1, 1])
    for (const [rot, len, high] of [[0.42, 1.55, 1.7], [-0.32, 2.15, 1.9]]) {
      ctx.save();
      ctx.translate(x + side * 16 * size, y + 8 * size);
      ctx.scale(side * size * len * (0.12 + 0.88 * open * o), size * high * (0.4 + 0.6 * open));
      ctx.rotate(rot * open + beat - 0.12);
      ctx.globalAlpha = 0.92;
      ctx.drawImage(w.img, 0, -28, w.w, w.h);
      ctx.restore();
    }
  ctx.globalAlpha = 1;
  const f = queenFace("up");
  ctx.drawImage(f.img, x - 60 * size, y - 58 * size, 120 * size, 130 * size);
}

// ---------- frost ----------
export const crystals = (k) =>
  bake.get(`frost${k}`, 150, 150, (g) => {
    const r = dice(12 + k * 5);
    g.lineCap = "round";
    const branch = (x, y, a, len, w, d) => {
      const [qx, qy] = [x + Math.cos(a) * len, y + Math.sin(a) * len];
      g.strokeStyle = d ? "rgba(222,244,236,.8)" : "rgba(246,254,248,.95)";
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(qx, qy);
      g.stroke();
      if (d > 2) return;
      const n = 4 - d;
      for (let i = 1; i <= n; i++) {
        const u = i / (n + 0.4);
        for (const s of [-1, 1]) branch(x + (qx - x) * u, y + (qy - y) * u, a + s * 1.02, len * (0.42 - u * 0.16) * (0.8 + r() * 0.4), w * 0.62, d + 1);
      }
    };
    for (let i = 0; i < 6; i++) branch(75, 75, (i / 6) * TAU + r() * 0.12, 64 + r() * 8, 2.6, 0);
  });

/** The toad's face for the caption. */
export const FACE = `<circle cx="24" cy="24" r="23" fill="#17342f"/><ellipse cx="24" cy="30" rx="19" ry="14" fill="#7d8f4e"/><circle cx="13" cy="17" r="8" fill="#7d8f4e"/><circle cx="35" cy="17" r="8" fill="#7d8f4e"/><circle cx="13" cy="17" r="5.4" fill="#f7f0d2"/><circle cx="35" cy="17" r="5.4" fill="#f7f0d2"/><ellipse cx="14" cy="17.6" rx="3" ry="2.2" fill="#14231f"/><ellipse cx="34" cy="17.6" rx="3" ry="2.2" fill="#14231f"/><path d="M12 31q12 8 24 0" stroke="#3c4722" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M14 40l10 7 10-7q-10 4-20 0z" fill="#f4ecd8"/>`;
