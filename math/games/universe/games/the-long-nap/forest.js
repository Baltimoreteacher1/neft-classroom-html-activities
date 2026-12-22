// The Long Nap — the place: sky, wood, oak, soil and the wheel. Painted once, copied every frame.
//
// One hollow oak on a small rise, cut open. The moon lights everything above the ground
// cream and teal; below it the only light is what the sleepers give off.

import { defocus, haze } from "../../runtime/light.js";
import { alpha, Baker, darken, dice, lighten, mix, paint, rr } from "../../runtime/materials.js";
import { boughY, roomHalf, roomX, YEAR } from "./place.js";

const TAU = Math.PI * 2;
const BARK = "#5d4a35";
const CREAM = "#f6edd2";

/** A crown of leaves: many small lit clusters on dark ones, thicker below. */
function crown(g, r, x, y, w, h, tones, n) {
  for (let pass = 0; pass < 3; pass++)
    for (let i = 0; i < n; i++) {
      const a = r() * TAU;
      const d = Math.sqrt(r());
      const px = x + Math.cos(a) * d * w * (1 - pass * 0.13);
      const py = y + Math.sin(a) * d * h * (1 - pass * 0.13) - pass * h * 0.12;
      const s = (7 + r() * 11) * (1 - pass * 0.18);
      g.fillStyle = tones[pass];
      g.beginPath();
      g.ellipse(px, py, s, s * 0.78, r() * 3, 0, TAU);
      g.fill();
    }
}
/** Single leaves on the lit side, so a crown does not read as foam. */
function sprigs(g, r, x, y, w, h, tone, n) {
  g.fillStyle = tone;
  for (let i = 0; i < n; i++) {
    const a = Math.PI + r() * Math.PI * 1.2;
    const d = 0.45 + r() * 0.6;
    g.save();
    g.translate(x + Math.cos(a) * d * w, y + Math.sin(a) * d * h * 0.9);
    g.rotate(r() * TAU);
    g.beginPath();
    g.moveTo(-5, 0);
    g.quadraticCurveTo(0, -3.4, 5, 0);
    g.quadraticCurveTo(0, 3.4, -5, 0);
    g.fill();
    g.restore();
  }
}

/** A wood on the horizon: round crowns and pointed ones, each with a trunk. */
function wood(g, w, base, r, o) {
  let x = -30;
  while (x < w + 40) {
    const tall = o.min + r() * (o.max - o.min);
    const wide = tall * (0.3 + r() * 0.16);
    g.fillStyle = o.tone;
    g.fillRect(x + wide * 0.46, base - tall * 0.5, Math.max(2, wide * 0.09), tall * 0.55);
    if (r() < 0.36) {
      g.beginPath();
      const steps = 7;
      g.moveTo(x + wide / 2, base - tall);
      for (let i = 1; i <= steps; i++) {
        const yy = base - tall + (tall * 0.92 * i) / steps;
        const half = (wide * 0.44 * i) / steps;
        g.lineTo(x + wide / 2 + half, yy);
        g.lineTo(x + wide / 2 + half * 0.62, yy - 1);
      }
      for (let i = steps; i > 0; i--) {
        const yy = base - tall + (tall * 0.92 * i) / steps;
        const half = (wide * 0.44 * i) / steps;
        g.lineTo(x + wide / 2 - half * 0.62, yy - 1);
        g.lineTo(x + wide / 2 - half, yy);
      }
      g.fill();
    } else {
      for (let i = 0; i < 26; i++) {
        const a = r() * TAU;
        const d = Math.sqrt(r());
        g.beginPath();
        g.ellipse(x + wide / 2 + Math.cos(a) * d * wide * 0.5, base - tall * 0.66 + Math.sin(a) * d * tall * 0.32, tall * 0.1, tall * 0.08, 0, 0, TAU);
        g.fill();
      }
      g.fillStyle = o.lit;
      for (let i = 0; i < 9; i++) {
        const a = Math.PI * (1.05 + r() * 0.55);
        g.beginPath();
        g.ellipse(x + wide / 2 + Math.cos(a) * wide * 0.4, base - tall * 0.68 + Math.sin(a) * tall * 0.27, tall * 0.055, tall * 0.03, -0.5, 0, TAU);
        g.fill();
      }
    }
    x += wide * (0.5 + r() * 0.45);
  }
}

function sky(g, l, moon) {
  const v = g.createLinearGradient(0, 0, 0, l.ground);
  v.addColorStop(0, "#0c3039");
  v.addColorStop(0.42, "#1d5a5f");
  v.addColorStop(0.8, "#5c9a8c");
  v.addColorStop(1, "#a9c4a2");
  g.fillStyle = v;
  g.fillRect(0, 0, l.W, l.ground + 40);
  const r = dice(41);
  for (let i = 0; i < 90; i++) {
    const y = r() * l.ground * 0.62;
    g.fillStyle = alpha(CREAM, (0.25 + r() * 0.6) * (1 - y / l.ground));
    g.beginPath();
    g.arc(r() * l.W, y, 0.5 + r() * 0.9, 0, TAU);
    g.fill();
  }
  const halo = g.createRadialGradient(moon.x, moon.y, moon.r * 0.8, moon.x, moon.y, moon.r * 6.4);
  halo.addColorStop(0, "rgba(244,240,208,.62)");
  halo.addColorStop(0.25, "rgba(214,232,200,.24)");
  halo.addColorStop(1, "rgba(160,210,190,0)");
  g.fillStyle = halo;
  g.fillRect(0, 0, l.W, l.ground);
  const face = g.createRadialGradient(moon.x - moon.r * 0.3, moon.y - moon.r * 0.35, 2, moon.x, moon.y, moon.r);
  face.addColorStop(0, "#fffbe8");
  face.addColorStop(0.75, "#f4ecd0");
  face.addColorStop(1, "#d5dcbc");
  g.fillStyle = face;
  g.beginPath();
  g.arc(moon.x, moon.y, moon.r, 0, TAU);
  g.fill();
  g.fillStyle = "rgba(150,176,150,.32)";
  for (const [a, d, s] of [[2.4, 0.35, 0.24], [0.4, 0.5, 0.17], [4.4, 0.45, 0.13], [1.4, 0.62, 0.11]]) {
    g.beginPath();
    g.ellipse(moon.x + Math.cos(a) * d * moon.r, moon.y + Math.sin(a) * d * moon.r, s * moon.r, s * moon.r * 0.8, 0, 0, TAU);
    g.fill();
  }
  // Two thin clouds across the light.
  g.fillStyle = "rgba(226,236,208,.2)";
  for (const [dx, dy, w, h] of [[-90, 26, 130, 5], [-30, 33, 150, 4], [60, -16, 110, 4]]) {
    g.beginPath();
    g.ellipse(moon.x + dx, moon.y + dy, w, h, -0.03, 0, TAU);
    g.fill();
  }
}

/** A limb with bark: dark edge, colour, moonlight on top, furrows. */
function limb(g, pts, w0, w1, seed) {
  const n = pts.length - 1;
  const wide = (i) => w0 + (w1 - w0) * (i / n) ** 0.8;
  const side = (i) => {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(n, i + 1)];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [-(b[1] - a[1]) / len, (b[0] - a[0]) / len];
  };
  const trace = (k) => {
    g.beginPath();
    for (let i = 0; i <= n; i++) {
      const [nx, ny] = side(i);
      g.lineTo(pts[i][0] - nx * wide(i) * 0.5 * k, pts[i][1] - ny * wide(i) * 0.5 * k);
    }
    for (let i = n; i >= 0; i--) {
      const [nx, ny] = side(i);
      g.lineTo(pts[i][0] + nx * wide(i) * 0.5 * k, pts[i][1] + ny * wide(i) * 0.5 * k);
    }
    g.closePath();
  };
  trace(1.12);
  g.fillStyle = "#1c211c";
  g.fill();
  trace(1);
  g.fillStyle = BARK;
  g.fill();
  g.save();
  trace(1);
  g.clip();
  const r = dice(seed);
  g.lineCap = "round";
  for (let k = 0; k < 9; k++) {
    const off = -0.42 + (k / 8) * 0.9;
    g.strokeStyle = off < -0.2 ? "rgba(236,232,196,.5)" : k % 2 ? "rgba(24,26,20,.45)" : "rgba(150,122,84,.32)";
    g.lineWidth = off < -0.2 ? 2.2 : 1.6;
    g.beginPath();
    for (let i = 0; i <= n; i++) {
      const [nx, ny] = side(i);
      const d = off * wide(i) + (r() - 0.5) * 2.4;
      g.lineTo(pts[i][0] + nx * d, pts[i][1] + ny * d);
    }
    g.stroke();
  }
  g.restore();
}

function oak(g, l) {
  const x = l.trunk;
  const base = l.ground + 6;
  const k = l.wide ? 1 : 0.72;
  const w = 104 * k;
  // Limbs that leave the frame, then the long bough the years hang on.
  limb(g, [[x + 4, base - 120 * k], [x - 26 * k, l.bough + 4], [x - 70 * k, l.bough - 60]], 50 * k, 26 * k, 5);
  limb(g, [[x + 4, l.bough + 20], [x + 12, l.bough - 44], [x + 50 * k, l.bough - 130]], 54 * k, 22 * k, 6);
  const long = [];
  for (let i = 0; i <= 26; i++) {
    const u = i / 26;
    const px = x + 8 + (l.x1 + 26 - x - 8) * u;
    long.push([px, i < 5 ? boughY(l, l.x0) + (1 - i / 5) ** 2 * 26 + 8 : boughY(l, px) + 7]);
  }
  limb(g, long, 40 * k, 2.5, 8);
  for (const [u, up, len] of [[0.52, -1, 34], [0.8, -1, 26], [0.97, -1, 24]]) {
    const px = l.x0 + (l.x1 - l.x0) * u;
    const py = boughY(l, px) + 2;
    limb(g, [[px, py], [px + len * 0.45, py + up * len * 0.55], [px + len * 1.05, py + up * len * 0.7]], 7, 2, 11 + len);
  }
  // The trunk, with roots that grip the rise.
  const trace = (c) => {
    c.beginPath();
    c.moveTo(x - w * 0.42, l.bough - 26);
    c.bezierCurveTo(x - w * 0.36, base - 90 * k, x - w * 0.44, base - 34 * k, x - w * 0.95, base + 8);
    c.quadraticCurveTo(x - w * 0.42, base - 6, x - w * 0.24, base + 10);
    c.quadraticCurveTo(x + w * 0.04, base - 8, x + w * 0.3, base + 11);
    c.quadraticCurveTo(x + w * 0.5, base - 6, x + w * 1.06, base + 8);
    c.bezierCurveTo(x + w * 0.52, base - 30 * k, x + w * 0.4, base - 88 * k, x + w * 0.46, l.bough + 26);
    c.quadraticCurveTo(x + w * 0.36, l.bough - 20, x + w * 0.2, l.bough - 40);
    c.closePath();
  };
  trace(g);
  g.fillStyle = "#1c211c";
  g.lineWidth = 5;
  g.strokeStyle = "#1c211c";
  g.stroke();
  const v = g.createLinearGradient(x - w * 0.5, 0, x + w * 0.5, 0);
  v.addColorStop(0, "#a49a74");
  v.addColorStop(0.25, "#76634a");
  v.addColorStop(0.7, "#4c3b2b");
  v.addColorStop(1, "#33291f");
  g.fillStyle = v;
  g.fill();
  g.save();
  trace(g);
  g.clip();
  const r = dice(23);
  for (let i = 0; i < 46; i++) {
    const a = r();
    const px = x - w * 0.6 + a * w * 1.2;
    let yy = l.bough - 40 + r() * (base - l.bough);
    g.strokeStyle = r() < 0.5 ? "rgba(20,24,18,.42)" : "rgba(226,216,176,.2)";
    g.lineWidth = 1 + r() * 2.2;
    g.beginPath();
    g.moveTo(px, yy);
    for (let j = 0; j < 4; j++) g.lineTo(px + (a - 0.5) * 5 * j + r() * 4 - 2, (yy += 9 + r() * 9));
    g.stroke();
  }
  g.restore();
  // The hollow: dark, with a warm breath from inside.
  const hy = (l.bough + base) / 2 + 16 * k;
  g.fillStyle = "#c9a56a";
  g.beginPath();
  g.ellipse(x + 2, hy, 25 * k, 36 * k, 0.05, 0, TAU);
  g.fill();
  const h = g.createRadialGradient(x + 2, hy + 14 * k, 3, x + 2, hy, 36 * k);
  h.addColorStop(0, "#c67a34");
  h.addColorStop(0.4, "#5b3219");
  h.addColorStop(1, "#160f0b");
  g.fillStyle = h;
  g.beginPath();
  g.ellipse(x + 3, hy + 1, 21 * k, 32 * k, 0.05, 0, TAU);
  g.fill();
}

/** A burrow room: scooped out, warm at the floor, with a lit lip where the sleepers glow on it. */
function room(g, x, y, hw, hh, seed) {
  const r = dice(seed);
  const pts = [];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * TAU;
    const k = 1 + (r() - 0.5) * 0.07;
    // A soft box, wider than it is tall.
    const c = Math.cos(a);
    const s = Math.sin(a);
    const p = (Math.abs(c) ** 3 + Math.abs(s) ** 3) ** (-1 / 3);
    pts.push([x + c * p * hw * k, y + s * p * hh * k]);
  }
  const trace = () => {
    g.beginPath();
    g.moveTo((pts[25][0] + pts[0][0]) / 2, (pts[25][1] + pts[0][1]) / 2);
    for (let i = 0; i < 26; i++) {
      const q = pts[(i + 1) % 26];
      g.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + q[0]) / 2, (pts[i][1] + q[1]) / 2);
    }
    g.closePath();
  };
  trace();
  g.lineWidth = 9;
  g.strokeStyle = "rgba(34,16,10,.55)";
  g.stroke();
  const v = g.createRadialGradient(x, y + hh * 0.35, 4, x, y, Math.max(hw, hh) * 1.05);
  v.addColorStop(0, "#8a5426");
  v.addColorStop(0.45, "#4c2a18");
  v.addColorStop(1, "#1d100c");
  g.fillStyle = v;
  g.fill();
  // The warm light of a bed, painted once: drawing it live cost a full glow for every room.
  const warm = g.createRadialGradient(x, y - 8, 4, x, y - 8, Math.max(hw, hh));
  warm.addColorStop(0, "rgba(255,176,84,.34)");
  warm.addColorStop(0.5, "rgba(255,176,84,.15)");
  warm.addColorStop(1, "rgba(255,176,84,0)");
  g.fillStyle = warm;
  g.fill();
  const e = g.createLinearGradient(0, y - hh, 0, y + hh);
  e.addColorStop(0, "rgba(20,8,6,.8)");
  e.addColorStop(0.55, "rgba(232,168,92,.25)");
  e.addColorStop(1, "rgba(255,206,130,.95)");
  g.strokeStyle = e;
  g.lineWidth = 2.6;
  g.stroke();
  // Moss on the floor.
  g.save();
  trace();
  g.clip();
  for (let i = 0; i < hw * 0.55; i++) {
    g.fillStyle = r() < 0.5 ? "#566b34" : "#7f8c42";
    g.beginPath();
    g.ellipse(x + (r() - 0.5) * hw * 2, y + hh * (0.96 - r() * 0.07), 4 + r() * 5, 2 + r() * 2.6, 0, 0, TAU);
    g.fill();
  }
  g.restore();
}

function soil(g, l, n) {
  const r = dice(77);
  const top = l.ground;
  const v = g.createLinearGradient(0, top, 0, l.H);
  v.addColorStop(0, "#4e2f1d");
  v.addColorStop(0.14, "#8a4a2c");
  v.addColorStop(0.5, "#743a24");
  v.addColorStop(0.8, "#4d271b");
  v.addColorStop(1, "#2e1913");
  g.fillStyle = v;
  g.fillRect(0, top, l.W, l.H - top);
  // Layers, each with a lit upper edge.
  for (const [at, tone, amp] of [[0.2, "rgba(217,120,74,.32)", 5], [0.46, "rgba(150,72,42,.4)", 7], [0.74, "rgba(58,28,20,.5)", 6]]) {
    const y = top + (l.H - top) * at;
    g.beginPath();
    g.moveTo(0, l.H);
    for (let x = 0; x <= l.W + 20; x += 20) g.lineTo(x, y + Math.sin(x * 0.013 + at * 9) * amp + Math.sin(x * 0.05) * 2);
    g.lineTo(l.W + 20, l.H);
    g.closePath();
    g.fillStyle = tone;
    g.fill();
    g.strokeStyle = "rgba(255,206,150,.16)";
    g.lineWidth = 1.6;
    g.stroke();
  }
  for (let i = 0; i < 420; i++) {
    g.fillStyle = r() < 0.5 ? "rgba(255,210,160,.12)" : "rgba(24,10,6,.24)";
    g.beginPath();
    g.ellipse(r() * l.W, top + 8 + r() * (l.H - top), 0.8 + r() * 2.4, 0.6 + r() * 1.3, 0, 0, TAU);
    g.fill();
  }
  for (let i = 0; i < 22; i++) {
    const s = 5 + r() * 12;
    const x = r() * l.W;
    const y = top + 26 + r() * (l.H - top - 40);
    paint(g, "stone", (c) => (c.beginPath(), c.ellipse(x, y, s, s * 0.7, r() * 0.3, 0, TAU)), x - s, y - s, s * 2, s * 2, { tone: r() < 0.5 ? "#8b7a63" : "#7d6a5c", drop: 2 });
  }
  // A curled shell left by an old sea.
  const [fx, fy] = [l.wide ? l.scene + 96 : l.W * 0.9, top + (l.H - top) * 0.36];
  g.strokeStyle = "rgba(244,214,168,.42)";
  g.lineWidth = 2.6;
  g.beginPath();
  for (let i = 0; i < 60; i++) {
    const a = i * 0.24;
    g.lineTo(fx + Math.cos(a) * (2 + i * 0.32), fy + Math.sin(a) * (2 + i * 0.32));
  }
  g.stroke();
  // Roots of the oak, reaching between the rooms.
  const k = l.wide ? 1 : 0.72;
  const root = (x0, dx, dy, w, seed) => {
    const pts = [];
    for (let i = 0; i <= 9; i++) {
      const u = i / 9;
      pts.push([x0 + dx * u + Math.sin(u * 7 + seed) * 7 * u, top + 2 + dy * u ** 1.25]);
    }
    limb(g, pts, w, 2, seed);
  };
  root(l.trunk - 34 * k, -34, (l.H - top) * 0.8, 16 * k, 3);
  root(l.trunk + 30 * k, 26, (l.H - top) * 0.55, 13 * k, 9);
  root(l.trunk + 60 * k, 150 * k, 20, 11 * k, 14);
  for (let i = 0; i < n; i++) room(g, roomX(l, n, i), l.burrow, roomHalf(l, n), l.half, 30 + i * 7);
  // Turf: a dark fold, then grass that catches the moon.
  g.fillStyle = "#1f3324";
  g.beginPath();
  g.moveTo(0, top + 14);
  for (let x = 0; x <= l.W + 12; x += 12) g.lineTo(x, top + 10 + Math.sin(x * 0.09) * 3 + r() * 4);
  g.lineTo(l.W + 12, top - 5);
  g.lineTo(0, top - 5);
  g.closePath();
  g.fill();
  for (let pass = 0; pass < 2; pass++)
    for (let x = -4; x < l.W + 6; x += 3.1) {
      const h = 6 + r() * 11;
      g.strokeStyle = pass ? ["#9cb87a", "#7da06a", "#b9c98c"][Math.floor(r() * 3)] : "#3c5f45";
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(x, top + 4 + pass * 2);
      g.quadraticCurveTo(x + 1, top - h * 0.5, x + (r() - 0.35) * 8, top - h * (pass ? 0.7 : 1));
      g.stroke();
    }
}

/** The trees this student has grown by splitting, standing in the wood for good. */
function grown(g, l, trees) {
  const n = Math.min(trees.length, l.wide ? 7 : 4);
  for (let i = 0; i < n; i++) {
    const tree = trees[trees.length - 1 - i];
    const x = l.wide ? l.scene + 26 + ((i * 97) % 270) : l.W * (0.36 + ((i * 0.23) % 0.6));
    const base = l.ground - 4;
    const tall = (l.wide ? 118 : 96) - i * 6;
    // Written as [left, right] pairs with numbers at the tips, root first.
    const grow = (t, px, py, a, len, w) => {
      const qx = px + Math.cos(a) * len;
      const qy = py + Math.sin(a) * len;
      g.strokeStyle = "#3f4b38";
      g.lineCap = "round";
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(px, py);
      g.quadraticCurveTo(px + Math.cos(a + 0.2) * len * 0.5, py + Math.sin(a + 0.2) * len * 0.5, qx, qy);
      g.stroke();
      if (Array.isArray(t)) {
        grow(t[0], qx, qy, a - 0.42, len * 0.76, w * 0.68);
        grow(t[1], qx, qy, a + 0.42, len * 0.76, w * 0.68);
      } else {
        const r = dice(Math.round(qx * 7 + qy));
        crown(g, r, qx, qy, 13, 11, ["#33573f", "#5f8757", "#a9bd7a"], 7);
        g.fillStyle = "#ffe2a0";
        g.beginPath();
        g.arc(qx, qy, 2.4, 0, TAU);
        g.fill();
      }
    };
    grow(tree, x, base, -Math.PI / 2, tall * 0.36, 7);
  }
}

export class Forest {
  constructor() {
    this.set = new Baker();
    this.bits = new Baker();
    this.key = "";
    this.moon = { x: 0, y: 0, r: 0 };
  }

  /** Everything that never moves, as one picture. Only the present cut is kept. */
  scene(l, n, trees) {
    const key = `${l.cls}${n}.${l.W}x${l.H}.${trees.length}`;
    if (key !== this.key) {
      this.set.clear();
      this.key = key;
    }
    const m = this.moon;
    m.r = l.wide ? 31 : 34;
    m.x = l.wide ? l.scene - 6 : l.W * 0.72;
    m.y = l.wide ? 58 : l.H * 0.1;
    return this.set.get("scene", l.W, l.H, (g) => {
      sky(g, l, m);
      const r = dice(19);
      wood(g, l.W, l.ground - 12, r, { tone: "#6ba191", lit: "#9cc4a8", min: 54, max: 92 });
      haze(g, l.W, l.ground, "#bcd2ae", 0, 0.3);
      wood(g, l.W, l.ground - 5, r, { tone: "#33685f", lit: "#7fb09a", min: 74, max: 132 });
      const mist = g.createLinearGradient(0, l.ground - 86, 0, l.ground);
      mist.addColorStop(0, "rgba(206,224,190,0)");
      mist.addColorStop(1, "rgba(206,224,190,.5)");
      g.fillStyle = mist;
      g.fillRect(0, l.ground - 86, l.W, 90);
      grown(g, l, trees);
      soil(g, l, n);
      this.hub(g, l);
      oak(g, l);
    });
  }

  /** The still part of the wheel: a stone disc sunk in the deep soil. */
  hub(g, l) {
    const cy = l.rim + l.R;
    g.fillStyle = "rgba(18,8,6,.6)";
    g.beginPath();
    g.arc(l.mid, cy, l.R + 7, 0, TAU);
    g.fill();
    const v = g.createLinearGradient(0, l.rim, 0, l.H);
    v.addColorStop(0, "#8c8069");
    v.addColorStop(0.5, "#5b5345");
    v.addColorStop(1, "#332f29");
    g.fillStyle = v;
    g.beginPath();
    g.arc(l.mid, cy, l.R, 0, TAU);
    g.fill();
  }

  /** One year of the rim: summer, autumn, winter, spring, and a brass notch where it begins. */
  year(l) {
    const h = l.H - l.rim + 14;
    return this.bits.get(`year${l.wide}`, YEAR + 3, h, (g) => {
      const w = YEAR / 4;
      const tones = ["#c9a63f", "#b9572f", "#d6e2d2", "#7fa05a"];
      for (let i = 0; i < 4; i++) {
        const x = 1.5 + i * w;
        paint(g, "enamel", (c) => rr(c, x + 0.6, 6, w - 1.2, 27, 3), x, 6, w, 27, { tone: tones[i], wear: 1, seed: 5 + i });
        g.save();
        g.translate(x + w / 2, 20);
        g.strokeStyle = g.fillStyle = i === 2 ? "#4b7f86" : "rgba(30,20,10,.72)";
        g.lineWidth = 1.3;
        g.beginPath();
        if (i === 0) {
          g.arc(0, 0, 2.6, 0, TAU);
          for (let k = 0; k < 8; k++) {
            g.moveTo(Math.cos(k * 0.785) * 3.9, Math.sin(k * 0.785) * 3.9);
            g.lineTo(Math.cos(k * 0.785) * 5.4, Math.sin(k * 0.785) * 5.4);
          }
        } else if (i === 2) {
          for (let k = 0; k < 3; k++) {
            g.moveTo(Math.cos(k * 1.047) * 5, Math.sin(k * 1.047) * 5);
            g.lineTo(-Math.cos(k * 1.047) * 5, -Math.sin(k * 1.047) * 5);
          }
        } else {
          g.moveTo(-4, 4);
          g.quadraticCurveTo(-3, -4, 4, -5);
          g.quadraticCurveTo(4, 3, -4, 4);
          g.lineTo(3, -3);
        }
        g.stroke();
        g.restore();
      }
      // Carved stone under the band.
      g.fillStyle = "rgba(255,240,205,.16)";
      g.fillRect(0, 36, YEAR + 3, 1.6);
      g.fillStyle = "rgba(20,14,8,.4)";
      g.fillRect(0, 38, YEAR + 3, 1.6);
      g.fillStyle = "#3a2509";
      rr(g, -4, 0, 9, 40, 3);
      g.fill();
      g.fillStyle = "#f0c566";
      rr(g, -3, 1, 6, 37, 2.4);
      g.fill();
      g.fillStyle = "#3a2509";
      rr(g, YEAR - 1.5, 0, 9, 40, 3);
      g.fill();
      g.fillStyle = "#f0c566";
      rr(g, YEAR, 1, 6, 37, 2.4);
      g.fill();
      void h;
    });
  }

  /** The oak's crown for one season: 0 summer, 1 autumn, 2 spring. In winter there is none. */
  crown(l, s) {
    const tones = [
      ["#1f4635", "#3f7350", "#86a868"],
      ["#6d3a20", "#b4602f", "#e2a34a"],
      ["#4d6e4f", "#a9b98c", "#f0dcc0"],
    ][s];
    const h = l.bough + 34;
    return this.bits.get(`crown${s}.${l.cls}.${l.W}`, l.x1 + 60, h, (g) => {
      const r = dice(60);
      const k = l.wide ? 1 : 0.76;
      const spots = [[l.trunk - 60 * k, l.bough - 58, 74, 54], [l.trunk + 26 * k, l.bough - 92, 100, 62], [l.trunk + 112 * k, l.bough - 66, 62, 36]];
      for (const u of [0.36, 0.6, 0.88]) spots.push([l.x0 + (l.x1 - l.x0) * u + 18, boughY(l, l.x0 + (l.x1 - l.x0) * u) - 25, 27, 10]);
      for (const [x, y, w, hh] of spots) {
        crown(g, r, x, y, w * k, hh * k, tones, Math.round(w * 0.42));
        sprigs(g, r, x, y, w * k, hh * k, lighten(tones[2], 0.25), Math.round(w * 0.5));
      }
    });
  }

  /** The plane nearest to us: fronds and roots, dark and out of focus. */
  near(l) {
    return this.bits.get(`near${l.W}`, l.wide ? 230 : 130, l.wide ? 250 : 170, (g, w, h) =>
      defocus(g, w, h, 4, (c) => {
        const r = dice(8);
        c.lineCap = "round";
        for (let i = 0; i < 9; i++) {
          const a = -0.15 - i * 0.19;
          const len = h * (0.66 + r() * 0.42);
          c.strokeStyle = i % 2 ? "#0b2622" : "#0e302a";
          c.lineWidth = 4;
          c.beginPath();
          const [x0, y0] = [-6, h + 6];
          const [x1, y1] = [x0 + Math.cos(a) * len * 0.62, y0 + Math.sin(a) * len];
          c.moveTo(x0, y0);
          c.quadraticCurveTo(x0 + Math.cos(a - 0.4) * len * 0.4, y0 + Math.sin(a - 0.4) * len * 0.6, x1, y1);
          c.stroke();
          for (let j = 2; j < 11; j++) {
            const u = j / 11;
            const px = x0 + (x1 - x0) * u;
            const py = y0 + (y1 - y0) * u ** 0.85;
            c.fillStyle = c.strokeStyle;
            for (const s of [-1, 1]) {
              c.beginPath();
              c.ellipse(px + s * 9 * (1 - u * 0.6), py - 2, 11 * (1.1 - u * 0.7), 3.2, a + s * 0.8, 0, TAU);
              c.fill();
            }
          }
        }
      }),
    );
  }

  /** A thin line of snow over the grass and the bough. */
  snow(l) {
    return this.bits.get(`snow${l.cls}.${l.W}`, l.W, l.ground + 8, (g) => {
      const r = dice(90);
      g.fillStyle = "#eef4e6";
      g.beginPath();
      g.moveTo(0, l.ground + 7);
      for (let x = 0; x <= l.W + 14; x += 14) g.lineTo(x, l.ground - 7 - r() * 6);
      g.lineTo(l.W + 14, l.ground + 7);
      g.closePath();
      g.fill();
      for (let x = l.x0 - (l.wide ? 30 : 12); x < l.x1 + 14; x += 7) {
        g.beginPath();
        g.ellipse(x, boughY(l, x) - 2 - 12 * Math.max(0, (l.x0 - x) / 60), 7, 2.6 + r() * 1.6, 0.02, 0, TAU);
        g.fill();
      }
    });
  }
  leaf(tone) {
    return this.bits.get(`leaf${tone}`, 14, 10, (g) => {
      g.fillStyle = tone;
      g.beginPath();
      g.moveTo(1, 5);
      g.quadraticCurveTo(6, -1, 13, 5);
      g.quadraticCurveTo(6, 11, 1, 5);
      g.fill();
      g.strokeStyle = darken(tone, 0.4);
      g.lineWidth = 0.8;
      g.beginPath();
      g.moveTo(1, 5);
      g.lineTo(12, 5);
      g.stroke();
    });
  }
}
export { mix };
