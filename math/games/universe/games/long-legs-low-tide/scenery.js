// Long Legs, Low Tide — the place: a tidal flat at low water just after dawn. A pale sky,
// one low sun from the upper left, a mill on stilts across the bay, and wet sand that
// holds the light. Everything still is painted once per act; a frame only copies it.

import { defocus, haze } from "../../runtime/light.js";
import { Baker, dice } from "../../runtime/materials.js";
import { alpha, darken, lighten, mix, safe } from "../../runtime/palette.js";
import { ground } from "./rules.js";

export const bake = new Baker();
const TAU = Math.PI * 2;

/** The light of one level: from 0 (grey-teal dawn) to 1 (full cream morning). */
export function tones(L) {
  const m = (a, b, c) => safe(L < 0.5 ? mix(a, b, L * 2) : mix(b, c, L * 2 - 1));
  return {
    L,
    top: m("#2f6a72", "#4f8f93", "#77b3b0"),
    mid: m("#7fa9a0", "#a9c6b2", "#cfe0c6"),
    low: m("#eec48a", "#f6d9a2", "#fdf0cd"),
    sun: m("#ffdca0", "#ffe9b8", "#fff8df"),
    sea: m("#5f9a98", "#7fb5ad", "#9fcfc4"),
    seaDeep: m("#1f5a62", "#2f7278", "#3f8a8c"),
    sand: m("#b99c70", "#cdb184", "#e0c899"),
    sandLit: m("#e0c08a", "#efd5a0", "#fae7bd"),
    sandDark: m("#6d6a54", "#83795a", "#988a64"),
    deep: m("#22444a", "#2c5254", "#38605e"),
    far: m("#7f9f94", "#9ab5a2", "#b9ccb0"),
    grass: m("#5b7a5e", "#6d8f66", "#83a572"),
    near: m("#0e2b33", "#123640", "#17424a"),
    wood: "#8d6238",
  };
}

const line = (g, pts) => pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));

function sky(g, W, HZ, c) {
  const v = g.createLinearGradient(0, 0, 0, HZ);
  v.addColorStop(0, c.top);
  v.addColorStop(0.45, c.mid);
  v.addColorStop(0.8, mix(c.mid, c.low, 0.7));
  v.addColorStop(1, c.low);
  g.fillStyle = v;
  g.fillRect(0, 0, W, HZ + 2);
  const sx = W * 0.17;
  const sy = HZ - 62 - 60 * c.L;
  const s = g.createRadialGradient(sx, sy, 4, sx, sy, W * 0.6);
  s.addColorStop(0, alpha(c.sun, 1));
  s.addColorStop(0.05, alpha(c.sun, 0.75));
  s.addColorStop(0.22, alpha(c.sun, 0.28));
  s.addColorStop(1, alpha(c.sun, 0));
  g.fillStyle = s;
  g.fillRect(0, 0, W, HZ + 2);
  const r = dice(91);
  // Long flat bars of cloud, lit from below on the side of the sun.
  for (let i = 0; i < 15; i++) {
    const x = r() * W;
    const y = HZ * (0.12 + r() * 0.6);
    const w = 90 + r() * 230;
    const h = 3 + r() * 7;
    for (let k = 0; k < 7; k++) {
      const u = (r() - 0.5) * w;
      g.fillStyle = alpha(k % 2 ? lighten(c.low, 0.4) : c.mid, 0.12);
      g.beginPath();
      g.ellipse(x + u, y + (r() - 0.5) * h, w * (0.18 + r() * 0.26), h * (0.5 + r() * 0.8), 0, 0, TAU);
      g.fill();
    }
  }
  g.fillStyle = c.sun;
  g.beginPath();
  g.arc(sx, sy, 17, 0, TAU);
  g.fill();
  return { sx, sy };
}

function dunes(g, W, HZ, c) {
  const r = dice(17);
  for (const [h, tone, seed] of [[34, mix(c.far, c.low, 0.45), 1], [21, c.far, 4]]) {
    g.beginPath();
    g.moveTo(0, HZ + 2);
    for (let x = 0; x <= W + 8; x += 8) {
      const u = x / 150 + seed;
      const k = Math.sin(u) * 0.5 + Math.sin(u * 2.3 + seed) * 0.28 + Math.sin(u * 0.41) * 0.5;
      g.lineTo(x, HZ - Math.max(0, h * k));
    }
    g.lineTo(W + 8, HZ + 2);
    const v = g.createLinearGradient(0, HZ - h, 0, HZ);
    v.addColorStop(0, lighten(tone, 0.25));
    v.addColorStop(1, tone);
    g.fillStyle = v;
    g.fill();
  }
  g.strokeStyle = alpha(darken(c.grass, 0.1), 0.6);
  g.lineWidth = 1;
  for (let i = 0; i < W / 9; i++) {
    const x = r() * W;
    const y = HZ - Math.max(0, 21 * (Math.sin(x / 150 + 4) * 0.5 + Math.sin((x / 150 + 4) * 2.3 + 4) * 0.28 + Math.sin((x / 150 + 4) * 0.41) * 0.5));
    if (y > HZ - 3) continue;
    g.beginPath();
    g.moveTo(x, y + 1);
    g.lineTo(x + 3, y - 4 - r() * 4);
    g.stroke();
  }
}

/** The mill across the bay: a shingled house on stilts with a water wheel. */
function mill(g, x, HZ, k, c) {
  g.save();
  g.translate(x, HZ + 5);
  g.scale(k, k);
  const dark = mix(c.deep, c.far, 0.25);
  const wall = mix("#a8835a", c.far, 0.35);
  g.strokeStyle = dark;
  g.lineWidth = 3;
  for (const u of [-26, -9, 9, 27]) {
    g.beginPath();
    g.moveTo(u, 0);
    g.lineTo(u * 0.92, -32);
    g.stroke();
  }
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(-26, -4);
  g.lineTo(9, -30);
  g.moveTo(-9, -30);
  g.lineTo(27, -4);
  g.stroke();
  g.fillStyle = wall;
  g.fillRect(-31, -72, 60, 42);
  g.fillStyle = alpha(c.deep, 0.35);
  g.fillRect(4, -72, 25, 42);
  g.fillStyle = mix("#b4603f", c.far, 0.3);
  g.beginPath();
  line(g, [[-37, -70], [-14, -98], [15, -98], [35, -70]]);
  g.fill();
  g.fillStyle = alpha("#ffe6ae", 0.75);
  g.beginPath();
  line(g, [[-37, -70], [-14, -98], [-4, -98], [-22, -70]]);
  g.fill();
  g.fillStyle = "#ffe0a0";
  g.fillRect(-20, -58, 9, 11);
  g.fillRect(-3, -58, 6, 11);
  g.fillStyle = dark;
  g.fillRect(8, -114, 6, 20);
  g.strokeStyle = dark;
  g.lineWidth = 2.6;
  g.beginPath();
  g.arc(41, -21, 20, 0, TAU);
  g.stroke();
  g.lineWidth = 1.6;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    g.beginPath();
    g.moveTo(41, -21);
    g.lineTo(41 + Math.cos(a) * 24, -21 + Math.sin(a) * 24);
    g.stroke();
  }
  g.restore();
}

/** Everything still, in one opaque picture for one act's shot. */
export function backdrop(shot, act, c) {
  const { W, H, G, g: geo } = shot;
  return bake.get(`back${shot.key}x${act.k}x${c.L}`, W, H, (g) => {
    const HZ = Math.round(G - Math.min(150, G * 0.37));
    const { sx } = sky(g, W, HZ, c);
    // The sea, a bright line, then the flat.
    const band = g.createLinearGradient(0, HZ - 6, 0, HZ + 12);
    band.addColorStop(0, c.seaDeep);
    band.addColorStop(1, c.sea);
    dunes(g, W, HZ, c);
    g.fillStyle = band;
    g.fillRect(0, HZ - 3, W, 14);
    mill(g, W * (W > 700 ? 0.86 : 0.8), HZ, W > 700 ? 0.95 : 0.8, c);
    flat(g, W, HZ, G, c, sx);
    creek(g, shot, HZ, c);
    cut(g, shot, act, c);
    if (geo.D === 0) mud(g, shot, c);
    if (geo.u === 1 || act.calf) shells(g, shot, c);
  });
}

function flat(g, W, HZ, G, c, sx) {
  const v = g.createLinearGradient(0, HZ + 8, 0, G);
  v.addColorStop(0, mix(c.low, c.sand, 0.25));
  v.addColorStop(0.35, mix(c.sand, c.low, 0.35));
  v.addColorStop(1, c.sand);
  g.fillStyle = v;
  g.fillRect(0, HZ + 9, W, G - HZ);
  const r = dice(33);
  // Sheets of water left behind hold the sky; they widen toward us.
  for (let i = 0; i < 44; i++) {
    const k = r() ** 1.5;
    const y = HZ + 11 + k * (G - HZ - 16);
    const w = 30 + k * 210 * (0.4 + r());
    const x = r() * W;
    g.fillStyle = alpha(r() < 0.6 ? mix(c.mid, c.low, 0.55) : c.sea, 0.32 + 0.2 * r());
    g.beginPath();
    g.ellipse(x, y, w, 1.2 + k * 5, 0, 0, TAU);
    g.fill();
  }
  // Ripples: short dark arcs with a lit back.
  for (let i = 0; i < 210; i++) {
    const k = r();
    const y = HZ + 14 + k * k * (G - HZ - 16);
    const w = 5 + k * 22;
    const x = r() * W;
    g.lineWidth = 0.6 + k * 1.2;
    g.strokeStyle = alpha(c.sandDark, 0.16 + 0.14 * k);
    g.beginPath();
    g.arc(x, y + w * 1.6, w * 1.8, -Math.PI * 0.62, -Math.PI * 0.38);
    g.stroke();
    g.strokeStyle = alpha(c.sandLit, 0.35);
    g.beginPath();
    g.arc(x, y + w * 1.6 - 1.4 * k - 0.6, w * 1.8, -Math.PI * 0.6, -Math.PI * 0.42);
    g.stroke();
  }
  // The sun's road on the wet sand.
  for (let i = 0; i < 80; i++) {
    const k = r();
    const y = HZ + 8 + k * (G - HZ - 12);
    const w = (8 + 46 * k) * (0.3 + r());
    g.fillStyle = alpha(c.sun, 0.1 + 0.32 * (1 - k) * r());
    g.beginPath();
    g.ellipse(sx + (r() - 0.5) * (40 + 90 * k), y, w, 0.8 + k * 1.8, 0, 0, TAU);
    g.fill();
  }
}

/** The channel winding away to the sea, as wide at the front as it truly is. */
function creek(g, shot, HZ, c) {
  const { G, g: geo } = shot;
  const [a, b] = [shot.X(0), shot.X(geo.C)];
  const vx = shot.W * 0.62;
  g.beginPath();
  g.moveTo(a, G + 1);
  g.bezierCurveTo(a + 34, G - 46, vx - 130, HZ + 44, vx - 9, HZ + 9);
  g.lineTo(vx + 12, HZ + 9);
  g.bezierCurveTo(vx + 10, HZ + 50, b - 20, G - 40, b, G + 1);
  g.closePath();
  const v = g.createLinearGradient(0, HZ, 0, G);
  const tone = geo.D ? c.sea : mix(c.sandDark, c.sea, 0.4);
  v.addColorStop(0, mix(c.low, c.sea, 0.35));
  v.addColorStop(1, geo.D ? mix(tone, c.seaDeep, 0.45) : tone);
  g.fillStyle = v;
  g.fill();
  g.save();
  g.clip();
  const r = dice(5);
  for (let i = 0; i < 60; i++) {
    const k = r();
    g.fillStyle = alpha(r() < 0.6 ? c.low : c.mid, 0.16 + 0.2 * r());
    g.beginPath();
    g.ellipse(vx + ((a + b) / 2 - vx) * k * k + (r() - 0.5) * (b - a) * k, HZ + 10 + k * (G - HZ - 12), 6 + 44 * k * r(), 0.7 + 1.5 * k, 0, 0, TAU);
    g.fill();
  }
  g.restore();
  g.strokeStyle = alpha(c.sandLit, 0.75);
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(a, G);
  g.bezierCurveTo(a + 34, G - 46, vx - 130, HZ + 44, vx - 9, HZ + 9);
  g.stroke();
  g.strokeStyle = alpha(c.sandDark, 0.6);
  g.beginPath();
  g.moveTo(vx + 12, HZ + 9);
  g.bezierCurveTo(vx + 10, HZ + 50, b - 20, G - 40, b, G);
  g.stroke();
}

function profile(shot) {
  const { g: geo, W } = shot;
  const pts = [];
  for (let px = 0; px <= W; px += 3) pts.push([px, shot.Y(ground(geo, (px - shot.ox) / shot.u))]);
  pts.push([W + 2, shot.G]);
  return pts;
}

/** The front face: the flat cut open like a cake, with the channel's true depth in it. */
function cut(g, shot, _act, c) {
  const { W, H, G, g: geo } = shot;
  if (geo.D) {
    const v = g.createLinearGradient(0, G, 0, shot.Y(-geo.D));
    v.addColorStop(0, mix(c.sea, c.low, 0.25));
    v.addColorStop(1, c.seaDeep);
    g.fillStyle = v;
    g.fillRect(shot.X(0), G, geo.C * shot.u, geo.D * shot.u + 2);
  }
  const pts = profile(shot);
  g.beginPath();
  line(g, pts);
  g.lineTo(W + 2, H);
  g.lineTo(0, H);
  g.closePath();
  const v = g.createLinearGradient(0, G, 0, H);
  v.addColorStop(0, mix(c.sand, c.sandDark, 0.25));
  v.addColorStop(0.28, c.sandDark);
  v.addColorStop(1, c.deep);
  g.fillStyle = v;
  g.fill();
  g.save();
  g.clip();
  const r = dice(8);
  for (let i = 1; i < 7; i++) {
    g.strokeStyle = alpha(i % 2 ? c.sandLit : c.deep, 0.2);
    g.lineWidth = 2 + r() * 4;
    g.beginPath();
    for (let x = 0; x <= W; x += 16) g.lineTo(x, G + i * 19 + Math.sin(x / 70 + i * 2) * 5 + Math.sin(x / 23 + i) * 1.4);
    g.stroke();
  }
  for (let i = 0; i < W / 3; i++) {
    g.fillStyle = r() < 0.5 ? alpha(c.sandLit, 0.35) : alpha(c.deep, 0.4);
    g.beginPath();
    g.ellipse(r() * W, G + 5 + r() ** 1.4 * (H - G), 0.7 + r() * 2, 0.6 + r() * 1.2, r() * 3, 0, TAU);
    g.fill();
  }
  g.restore();
  // The wet lip where the light catches.
  g.lineWidth = 5;
  g.strokeStyle = alpha(c.sandDark, 0.55);
  g.beginPath();
  line(g, pts.map(([x, y]) => [x, y + 3]));
  g.stroke();
  g.lineWidth = 2.4;
  g.strokeStyle = c.sandLit;
  g.beginPath();
  line(g, pts);
  g.stroke();
}

/** Soft mud over the whole channel: dark, shining, and level with the banks. */
function mud(g, shot, c) {
  const { G, g: geo } = shot;
  const [a, b] = [shot.X(0), shot.X(geo.C)];
  const d = 34;
  g.beginPath();
  g.moveTo(a, G - 1);
  g.bezierCurveTo(a + 10, G + d, a + 22, G + d, a + 44, G + d + 3);
  g.lineTo(b - 44, G + d + 3);
  g.bezierCurveTo(b - 22, G + d, b - 10, G + d, b, G - 1);
  g.closePath();
  const v = g.createLinearGradient(0, G, 0, G + d);
  v.addColorStop(0, mix("#6a5a42", c.seaDeep, 0.35));
  v.addColorStop(1, mix("#33302a", c.deep, 0.5));
  g.fillStyle = v;
  g.fill();
  const r = dice(21);
  for (let i = 0; i < (b - a) / 7; i++) {
    g.fillStyle = alpha(r() < 0.5 ? c.low : c.sea, 0.5);
    g.beginPath();
    g.ellipse(a + 8 + r() * (b - a - 16), G + 1 + r() * 5, 3 + r() * 12, 0.8 + r(), 0, 0, TAU);
    g.fill();
  }
}

function shells(g, shot, c) {
  const r = dice(52);
  const { W, G } = shot;
  for (let i = 0; i < 16; i++) {
    const x = r() * W;
    if (x > shot.X(-0.2) && x < shot.X(shot.g.C) + 8) continue;
    const y = G - 2 - r() * 26;
    const s = 2.4 + r() * 3.4;
    g.fillStyle = alpha(c.deep, 0.3);
    g.beginPath();
    g.ellipse(x + 2, y + s * 0.7, s * 1.3, s * 0.4, 0, 0, TAU);
    g.fill();
    g.fillStyle = mix("#f6e6c4", r() < 0.5 ? "#d98a62" : "#8fb9a8", r() * 0.6);
    g.beginPath();
    g.arc(x, y + s * 0.5, s, Math.PI, TAU);
    g.fill();
    g.strokeStyle = alpha("#8a5a3a", 0.5);
    g.lineWidth = 0.7;
    for (let k = -1; k <= 1; k++) {
      g.beginPath();
      g.moveTo(x, y + s * 0.5);
      g.lineTo(x + k * s * 0.6, y - s * 0.4);
      g.stroke();
    }
  }
}

/** Dune grass close to us: dark and out of focus. */
export function nearGrass(W, c) {
  return bake.get(`near${W}x${c.L}`, W, 120, (g, w, h) => {
    defocus(g, w, h, 3.4, (x) => {
      const r = dice(71);
      x.lineCap = "round";
      for (const [at, n, high] of [[0.02, 26, 100], [0.97, 30, 112]])
        for (let i = 0; i < n; i++) {
          const bx = at * w + (r() - 0.5) * 120;
          const lean = (r() - 0.35) * 50;
          x.strokeStyle = r() < 0.25 ? mix(c.near, c.sandLit, 0.35) : c.near;
          x.lineWidth = 2 + r() * 3;
          x.beginPath();
          x.moveTo(bx, h + 4);
          x.quadraticCurveTo(bx + lean * 0.2, h - high * 0.5, bx + lean, h - high * (0.5 + r() * 0.45));
          x.stroke();
        }
    });
    haze(g, w, h, c.near, 0, 0.2);
  });
}

/** Glints that run with the ebb: over the flat and down the channel. A few strokes a frame. */
export function shimmer(ctx, shot, c, t) {
  const { G, W, g: geo } = shot;
  ctx.strokeStyle = alphaLow(c);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const k = ((i * 0.6180339) % 1) ** 1.3;
    const y = G - 8 - k * 78;
    const len = 26 - 17 * k;
    const x = ((i * 173.7 - t * (30 - 20 * k)) % (W + 60) + W + 60) % (W + 60) - 30;
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y);
  }
  ctx.stroke();
  if (!geo.D) return;
  const a = shot.X(0) + 6;
  const w = geo.C * shot.u - 12;
  ctx.strokeStyle = "rgba(255,250,228,.6)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 9; i++) {
    const x = a + ((((i * 0.618) % 1) * w - t * 24) % w + w) % w;
    ctx.moveTo(x, G + 2 + (i % 3) * 2.4);
    ctx.lineTo(Math.min(a + w, x + 12 + (i % 4) * 7), G + 2 + (i % 3) * 2.4);
  }
  ctx.stroke();
}
const lows = new Map();
function alphaLow(c) {
  let s = lows.get(c.low);
  if (!s) lows.set(c.low, (s = alpha(lighten(c.low, 0.5), 0.55)));
  return s;
}
/** The water in front of legs and mat: one see-through sheet with the bed's own outline. */
export function water(ctx, shot, c) {
  const { g: geo, G } = shot;
  if (!geo.D) return;
  const s = bake.get(`water${shot.key}x${c.L}`, geo.C * shot.u + 2, geo.D * shot.u + 6, (g, w, h) => {
    g.beginPath();
    g.moveTo(0, 0);
    for (let x = 0; x <= w; x += 3) g.lineTo(x, -ground(geo, x / shot.u) * shot.u);
    g.lineTo(w, 0);
    g.closePath();
    const v = g.createLinearGradient(0, 0, 0, h);
    v.addColorStop(0, alpha(c.sea, 0.42));
    v.addColorStop(1, alpha(c.seaDeep, 0.62));
    g.fillStyle = v;
    g.fill();
    g.fillStyle = "rgba(255,252,236,.6)";
    g.fillRect(0, 0, w, 1.6);
  });
  ctx.drawImage(s.img, shot.X(0), G, s.w, s.h);
}
