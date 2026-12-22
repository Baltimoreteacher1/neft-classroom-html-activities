// The Final Reality — the machine that keeps the year: eight great wheels, the sun lamp,
// the sky and the sea of clouds. Painted once, copied every frame.

import { glow } from "../../runtime/light.js";
import { dice, paint, put, slab } from "../../runtime/materials.js";
import { bake, C, clamp01, disc, INK, rr } from "./kit.js";

const TAU = Math.PI * 2;
/** One look for each unit: material, tone, teeth. */
const LOOK = [
  { mat: "stone", tone: "#d9734e", teeth: 14, cut: "block" },
  { mat: "brass", tone: "#e3a63a", teeth: 24, cut: "gear" },
  { mat: "enamel", tone: "#3fb3bf", teeth: 12, cut: "scallop" },
  { mat: "stone", tone: "#7fb893", teeth: 10, cut: "block" },
  { mat: "enamel", tone: "#ec8a6c", teeth: 18, cut: "point" },
  { mat: "enamel", tone: "#2b6f8c", teeth: 32, cut: "bead" },
  { mat: "copper", tone: "#c4703f", teeth: 16, cut: "gear" },
  { mat: "wood", tone: "#b9824a", teeth: 20, cut: "saw" },
];

function outline(g, R, { teeth, cut }) {
  const s = TAU / teeth;
  const r = R * 0.9;
  g.beginPath();
  if (cut === "bead") return g.arc(0, 0, R * 0.98, 0, TAU);
  for (let i = 0; i < teeth; i++) {
    const a = i * s;
    if (cut === "scallop") g.arc(Math.cos(a) * r, Math.sin(a) * r, R * 0.2, a - 1.3, a + 1.3);
    else {
      const [i0, o0, o1, i1] = cut === "gear" ? [0.32, 0.17, 0.17, 0.32] : cut === "block" ? [0.27, 0.27, 0.27, 0.27] : cut === "point" ? [0.5, 0, 0, 0.5] : [0.5, -0.32, 0.45, 0.5];
      for (const [q, rad] of [[-i0, r], [-o0, R], [o1, R], [i1, r]]) g.lineTo(Math.cos(a + q * s) * rad, Math.sin(a + q * s) * rad);
    }
  }
  g.closePath();
}
/** The thing each wheel carries, so no two look alike even in grey. */
const MOTIF = [
  (g, R) => {
    for (let i = 0; i < 6; i++) {
      const h = [3, 5, 2, 4, 3, 5][i];
      g.save();
      g.rotate((i * TAU) / 6);
      for (let r = 0; r < h; r++) box(g, -R * 0.09, -R * (0.36 + r * 0.095), R * 0.18, R * 0.085, r % 2 ? "#f3c06b" : "#fbe3b4");
      g.restore();
    }
  },
  (g, R) => ringOf(g, 5, R * 0.52, (i) => small(g, R * 0.15, i % 2 ? C.teal : C.cream)),
  (g, R) =>
    ringOf(g, 8, R * 0.55, (i) => {
      disc(g, 0, 0, R * 0.13, "#dff6f2", 2);
      g.beginPath();
      g.arc(0, 0, R * 0.105, 0.2 - i * 0.18, Math.PI - 0.2 + i * 0.18);
      g.fillStyle = "#1f7f95";
      g.fill();
    }),
  (g, R) => ringOf(g, 6, R * 0.54, () => cube(g, R * 0.13)),
  (g, R) =>
    ringOf(g, 9, R * 0.54, (i) => {
      g.beginPath();
      g.moveTo(0, -R * 0.19);
      g.lineTo(R * 0.1, R * 0.12);
      g.lineTo(-R * 0.1, R * 0.12);
      g.closePath();
      g.fillStyle = i % 3 ? "#ffe3bf" : "#46b3a6";
      g.fill();
      ink(g);
    }),
  (g, R) => {
    const r = dice(77);
    for (let i = 0; i < 46; i++) {
      const [a, q] = [r() * TAU, R * (0.3 + r() * 0.5)];
      disc(g, Math.cos(a) * q, Math.sin(a) * q, R * (0.008 + r() * 0.02), "#ffe9a8", 0);
    }
    g.strokeStyle = "#ffe09a";
    g.lineWidth = R * 0.03;
    g.beginPath();
    for (let i = 0; i < 4; i++) {
      g.moveTo(Math.cos((i * TAU) / 4) * R * 0.26, Math.sin((i * TAU) / 4) * R * 0.26);
      g.lineTo(Math.cos((i * TAU) / 4) * R * 0.84, Math.sin((i * TAU) / 4) * R * 0.84);
    }
    g.stroke();
  },
  (g, R) =>
    ringOf(g, 6, R * 0.5, () => {
      g.strokeStyle = INK;
      g.lineWidth = R * 0.022;
      g.beginPath();
      g.moveTo(-R * 0.13, 0);
      g.lineTo(0, -R * 0.17);
      g.lineTo(R * 0.13, 0);
      g.stroke();
      g.beginPath();
      g.arc(0, 0, R * 0.14, 0, Math.PI);
      g.closePath();
      g.fillStyle = "#ffe09a";
      g.fill();
      ink(g);
    }),
  (g, R) =>
    ringOf(g, 5, 0, () => {
      g.strokeStyle = "#fff0c8";
      g.lineWidth = R * 0.055;
      g.beginPath();
      g.moveTo(0, -R * 0.27);
      g.quadraticCurveTo(R * 0.28, -R * 0.5, R * 0.12, -R * 0.82);
      g.stroke();
      for (let i = 1; i < 4; i++) disc(g, R * (0.09 + 0.05 * i - 0.018 * i * i), -R * (0.27 + i * 0.13), R * 0.045, "#46b3a6", 2);
    }),
];
function ink(g) {
  g.strokeStyle = INK;
  g.lineWidth = 2;
  g.lineJoin = "round";
  g.stroke();
}
function box(g, x, y, w, h, fill) {
  rr(g, x, y, w, h, 2);
  g.fillStyle = fill;
  g.fill();
  ink(g);
}
function ringOf(g, n, r, draw) {
  for (let i = 0; i < n; i++) {
    g.save();
    g.rotate((i * TAU) / n);
    g.translate(0, -r);
    draw(i);
    g.restore();
  }
}
function small(g, r, fill) {
  outline(g, r, { teeth: 9, cut: "gear" });
  g.fillStyle = fill;
  g.fill();
  ink(g);
  disc(g, 0, 0, r * 0.3, INK, 0);
}
function cube(g, r) {
  const f = (pts, fill) => {
    g.beginPath();
    for (const [x, y] of pts) g.lineTo(x * r, y * r);
    g.closePath();
    g.fillStyle = fill;
    g.fill();
    ink(g);
  };
  f([[0, 0], [0.87, -0.5], [0.87, 0.5], [0, 1]], "#4f8d74");
  f([[0, 0], [-0.87, -0.5], [-0.87, 0.5], [0, 1]], "#a9dfc4");
  f([[0, 0], [0.87, -0.5], [0, -1], [-0.87, -0.5]], "#eafbe8");
}

/** A great wheel at radius R, painted once. */
export function wheelSprite(i, R) {
  const size = R * 2.24;
  return bake.get(`w${i}:${Math.round(R)}`, size, size, (g) => {
    const look = LOOK[i];
    g.translate(size / 2, size / 2);
    paint(g, look.mat, (c) => outline(c, R, look), -R, -R, 2 * R, 2 * R, { tone: look.tone, seed: 11 + i, wear: 0, drop: R > 150 ? 0 : 5, edge: 4 });
    outline(g, R, look);
    g.strokeStyle = INK;
    g.lineWidth = Math.max(2.4, R * 0.018);
    g.lineJoin = "round";
    g.stroke();
    g.fillStyle = "rgba(10,40,56,.2)";
    g.beginPath();
    g.arc(0, 0, R * 0.76, 0, TAU);
    g.fill();
    g.strokeStyle = "rgba(255,246,214,.75)";
    g.lineWidth = R * 0.025;
    g.beginPath();
    g.arc(0, 0, R * 0.78, 0, TAU);
    g.stroke();
    MOTIF[i](g, R);
    disc(g, 0, 0, R * 0.24, C.gold, 2.4);
    disc(g, 0, 0, R * 0.17, C.goldLt, 0);
  });
}

// ---------- the sky ----------
function puffs(g, w, base, seed, size, light, body, shade) {
  const r = dice(seed);
  const list = [];
  for (let x = -size; x < w + size; x += size * 0.62) list.push([x + r() * size * 0.4, base + r() * size * 0.5, size * (0.55 + r() * 0.6)]);
  for (const [tone, dy, k] of [[shade, 10, 1.04], [body, 0, 1], [light, -size * 0.1, 0.78]]) {
    g.fillStyle = tone;
    g.beginPath();
    for (const [x, y, q] of list) {
      g.moveTo(x + q * k, y + dy);
      g.arc(x - (k < 1 ? q * 0.14 : 0), y + dy, q * k, 0, TAU);
    }
    g.fill();
  }
}
const sky = (W, H, name, stops, extra) =>
  bake.get(`sky${name}${W}x${H}`, W, H, (g) => {
    const c = g.createLinearGradient(0, 0, 0, H);
    stops.forEach(([at, tone]) => c.addColorStop(at, tone));
    g.fillStyle = c;
    g.fillRect(0, 0, W, H);
    extra?.(g);
  });
function dawnSky(W, H) {
  return sky(W, H, "dawn", [[0, "#5fa9ae"], [0.34, "#b9d3ae"], [0.62, "#ffdc9a"], [0.82, "#ffb877"], [1, "#f79a68"]], (g) => {
    const c = g.createRadialGradient(W * 0.5, H * 0.86, 10, W * 0.5, H * 0.86, W * 0.62);
    c.addColorStop(0, "rgba(255,246,206,.95)");
    c.addColorStop(0.25, "rgba(255,226,150,.5)");
    c.addColorStop(1, "rgba(255,210,130,0)");
    g.fillStyle = c;
    g.fillRect(0, 0, W, H);
    wisps(g, W, H, "rgba(255,240,212,.5)");
  });
}
function wisps(g, W, H, tone) {
  const r = dice(5);
  g.fillStyle = tone;
  for (let i = 0; i < 9; i++) {
    const [x, y, w] = [r() * W, H * (0.1 + r() * 0.42), 60 + r() * 130];
    g.beginPath();
    g.ellipse(x, y, w, 4 + r() * 6, 0, 0, TAU);
    g.ellipse(x + w * 0.3, y - 6, w * 0.5, 7, 0, 0, TAU);
    g.fill();
  }
}
const daySky = (W, H) => sky(W, H, "day", [[0, "#3fa9bd"], [0.45, "#9adbd6"], [0.75, "#e2f3d8"], [1, "#fff0c4"]], (g) => wisps(g, W, H, "rgba(255,255,250,.75)"));
const nightSky = (W, H) =>
  sky(W, H, "night", [[0, "#0b3a48"], [0.5, "#176a6e"], [0.85, "#4d9f8c"], [1, "#e0b56c"]], (g) => {
    const r = dice(9);
    for (let i = 0; i < 150; i++) disc(g, r() * W, r() * H * 0.75, 0.6 + r() * 1.7, r() < 0.3 ? "#ffe09a" : "#f6fbe8", 0);
  });

/**
 * @param {number} day 0 sunrise to 1 full day  @param {number} night 0 to 1
 */
export function drawSky(ctx, W, H, day, night) {
  // A full layer hides what is under it, so at most two are ever copied.
  if (day < 1 && night < 1) slab(ctx, dawnSky(W, H), 0, 0);
  if (day > 0 && night < 1) {
    ctx.globalAlpha = Math.min(1, day);
    slab(ctx, daySky(W, H), 0, 0);
  }
  if (night > 0) {
    ctx.globalAlpha = Math.min(1, night);
    slab(ctx, nightSky(W, H), 0, 0);
  }
  ctx.globalAlpha = 1;
}
/** The sea of clouds: a far bank and a near one, sliding past each other. */
export function drawClouds(ctx, W, H, t, near, low) {
  const w = W + 240;
  if (!near) {
    const far = bake.get(`cf${W}`, w, 150, (g) => puffs(g, w, 84, 21, 52, "#fff6de", "#ffe2b8", "#e9b98f"));
    put(ctx, far, -120 + Math.sin(t * 0.05) * 110, H - 158);
  } else {
    const n = bake.get(`cn${W}`, w, 130, (g) => puffs(g, w, 88, 4, 66, "#fffaf0", "#ffeed0", "#f0c79c"));
    put(ctx, n, -120 + Math.sin(t * 0.07 + 2) * 100, H - (low ? 58 : 104));
  }
}

/** Arms, column and gallery: everything of the machine that never moves. */
export function frameSprite(l) {
  return bake.get(`frame${l.W}x${l.H}`, l.W, l.H, (g) => {
    const { sun } = l;
    g.lineCap = "round";
    const base = l.H - 40;
    for (const q of [[18, INK], [12, C.goldDk], [4, C.goldLt]]) {
      g.strokeStyle = q[1];
      g.lineWidth = q[0];
      g.beginPath();
      for (const h of l.wheels) {
        g.moveTo(sun.x + (h.x < sun.x ? -8 : 8), base);
        g.quadraticCurveTo(h.x, Math.max(h.y + h.r * 0.9, sun.y + 40), h.x, h.y);
      }
      g.stroke();
    }
    paint(g, "brass", (c) => rr(c, sun.x - 17, sun.y, 34, base - sun.y + 40, 6), sun.x - 17, sun.y, 34, base - sun.y + 40, { round: "x" });
    g.strokeStyle = INK;
    g.lineWidth = 2.6;
    rr(g, sun.x - 17, sun.y, 34, base - sun.y + 40, 6);
    g.stroke();
    const top = l.person.y;
    paint(g, "stone", (c) => rr(c, sun.x - 150, top, 300, 60, 10), sun.x - 150, top, 300, 60, { tone: "#d9b98a" });
    g.strokeStyle = INK;
    rr(g, sun.x - 150, top, 300, 60, 10);
    g.stroke();
  });
}

/** The lamp in the middle: `lit` 0 to 1. */
export function drawSun(ctx, { x, y, r }, lit, t, calm) {
  const beat = calm ? 0 : Math.sin(t * 2) * 0.05;
  glow(ctx, x, y, r * (2 + 2.4 * lit), "rgba(255,226,140,.95)", 0.35 + 0.6 * lit);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(calm ? 0 : t * 0.1);
  ctx.fillStyle = lit > 0.5 ? "#ffd669" : "#f2b95b";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.lineJoin = "round";
  ctx.beginPath();
  for (let i = 0; i < 32; i++) {
    const q = i % 2 ? r * 0.8 : r * (1.02 + (i % 4 ? 0.16 * lit : 0.3 * lit) + beat);
    ctx.lineTo(Math.cos((i * TAU) / 32) * q, Math.sin((i * TAU) / 32) * q);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  disc(ctx, x, y, r * 0.72, lit > 0.5 ? "#fff3bd" : "#ffdf94", 2.4);
  // A sleepy face that opens its eyes as the wheels start.
  const open = clamp01(lit * 1.6);
  ctx.strokeStyle = INK;
  ctx.fillStyle = INK;
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  for (const s of [-1, 1]) {
    ctx.beginPath();
    if (open < 0.3) ctx.arc(x + s * r * 0.26, y - r * 0.08, r * 0.11, 0.3, Math.PI - 0.3);
    else ctx.ellipse(x + s * r * 0.26, y - r * 0.08, r * 0.065, r * 0.1 * open, 0, 0, TAU);
    if (open < 0.3) ctx.stroke();
    else ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y + r * 0.1, r * (0.16 + 0.12 * lit), 0.35, Math.PI - 0.35);
  ctx.stroke();
  ctx.fillStyle = "rgba(236,138,108,.5)";
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(x + s * r * 0.43, y + r * 0.14, r * 0.1, 0, TAU);
    ctx.fill();
  }
}
/** One small world for each unit, carried round the sun when its wheel runs. */
export const PLANETS = LOOK.map((o) => o.tone);
export function planet(i, r) {
  const s = r * 2.6;
  return bake.get(`p${i}:${r}`, s, s, (g) => {
    g.translate(s / 2, s / 2);
    paint(g, "enamel", (c) => (c.beginPath(), c.arc(0, 0, r, 0, TAU)), -r, -r, 2 * r, 2 * r, { tone: LOOK[i].tone, wear: 0 });
    g.save();
    g.beginPath();
    g.arc(0, 0, r, 0, TAU);
    g.clip();
    g.globalAlpha = 0.55;
    g.fillStyle = "#fff1cc";
    if (i % 3 === 0) for (let y = -r; y < r; y += r * 0.6) g.fillRect(-r, y, 2 * r, r * 0.2);
    else if (i % 3 === 1) for (let q = 0; q < 5; q++) disc(g, Math.cos(q * 2.3) * r * 0.55, Math.sin(q * 2.3) * r * 0.55, r * 0.2, "#fff1cc", 0);
    g.restore();
    disc(g, 0, 0, r, "rgba(0,0,0,0)", 2.4);
    if (i % 2) {
      g.strokeStyle = C.goldLt;
      g.lineWidth = 3;
      g.beginPath();
      g.ellipse(0, 0, r * 1.25, r * 0.36, -0.3, -0.2, Math.PI + 0.2);
      g.stroke();
    }
  });
}
