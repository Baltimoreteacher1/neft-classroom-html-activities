// The Opposite of Falling — the tent: patched canvas, a ring of sawdust, chairs that
// fill as acts succeed, and every prop. Painted once at the screen's own scale; a
// frame only copies. World units (geo.js); the still layers are in stage units.

import { dice } from "../../runtime/materials.js";
import { alpha, Baker, contact, darken, lighten, paint, put, putAt, rivet, rr } from "../../runtime/materials.js";
import { geo } from "./geo.js";

const bake = new Baker();
const TAU = Math.PI * 2;
const TERRA = "#b9552f";
const CREAM = "#efe0c0";
const GOLD = "#d99a2e";

/** The still picture behind everything, W x H stage units. */
export function back(W, H, floor) {
  return bake.get(`back${W}x${H}x${floor}`, W, H, (g) => {
    const mid = W / 2;
    const wall = floor - 74;
    // Canvas wall: panels of deep teal that lean in toward the king pole.
    const n = W > 700 ? 14 : 8;
    for (let i = 0; i < n; i++) {
      const x0 = (i / n) * W;
      const x1 = ((i + 1) / n) * W;
      const lean = (x) => mid + (x - mid) * 0.5;
      const c = g.createLinearGradient(0, 0, 0, wall);
      const tone = i % 2 ? "#17505a" : "#103f4b";
      c.addColorStop(0, darken(tone, 0.55));
      c.addColorStop(0.7, tone);
      c.addColorStop(1, darken(tone, 0.25));
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(lean(x0), -4);
      g.quadraticCurveTo(x0 + (lean(x0) - x0) * 0.3, wall * 0.5, x0, wall + 6);
      g.lineTo(x1 + 1, wall + 6);
      g.quadraticCurveTo(x1 + (lean(x1) - x1) * 0.3, wall * 0.5, lean(x1) + 1, -4);
      g.fill();
      // Seam and fold.
      g.strokeStyle = "rgba(4,20,28,.5)";
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(lean(x0), -4);
      g.quadraticCurveTo(x0 + (lean(x0) - x0) * 0.3, wall * 0.5, x0, wall + 6);
      g.stroke();
      g.strokeStyle = "rgba(255,246,224,.09)";
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(lean(x0) + 4, -4);
      g.quadraticCurveTo(x0 + 5 + (lean(x0) - x0) * 0.3, wall * 0.5, x0 + 5, wall + 6);
      g.stroke();
    }
    // Patches with real stitches: the tent has been mended for years.
    const r = dice(41);
    for (const [px, py, tone, a] of [[0.13, 0.5, "#2b6b67", 0.08], [0.83, 0.38, "#8d4a2f", -0.12], [0.69, 0.62, "#1f5d68", 0.1], [0.32, 0.33, "#6c5a36", 0.05]]) {
      const w = 34 + r() * 16;
      g.save();
      g.translate(px * W, py * wall);
      g.rotate(a);
      paint(g, "cloth", (q) => rr(q, -w / 2, -w / 2.6, w, w / 1.3, 3), -w / 2, -w / 2.6, w, w / 1.3, { tone, fold: 26, rim: 0.4 });
      g.strokeStyle = "rgba(244,236,216,.55)";
      g.lineWidth = 1.3;
      g.setLineDash([4, 4]);
      rr(g, -w / 2 - 2, -w / 2.6 - 2, w + 4, w / 1.3 + 4, 4);
      g.stroke();
      g.restore();
    }
    // Doorway: terracotta curtains, and the dusk meadow with a caravan between them.
    const dw = 62;
    const dh = 128;
    const dy = wall + 10;
    g.save();
    g.beginPath();
    g.moveTo(mid - dw, dy);
    g.lineTo(mid - dw, dy - dh * 0.6);
    g.quadraticCurveTo(mid, dy - dh * 1.35, mid + dw, dy - dh * 0.6);
    g.lineTo(mid + dw, dy);
    g.clip();
    const dusk = g.createLinearGradient(0, dy - dh, 0, dy);
    dusk.addColorStop(0, "#1b5a68");
    dusk.addColorStop(0.6, "#d9945a");
    dusk.addColorStop(1, "#f0c27a");
    g.fillStyle = dusk;
    g.fillRect(mid - dw, dy - dh * 1.2, dw * 2, dh * 1.3);
    g.fillStyle = "#24524a";
    g.beginPath();
    g.ellipse(mid + 20, dy + 14, 90, 28, 0, 0, TAU);
    g.fill();
    paint(g, "wood", (q) => rr(q, mid - 17, dy - 46, 34, 26, 8), mid - 17, dy - 46, 34, 26, { tone: "#2f8a7f", plank: 6 });
    g.fillStyle = "#f7d98c";
    rr(g, mid - 5, dy - 40, 10, 10, 2);
    g.fill();
    g.fillStyle = "#3a2417";
    for (const wx of [-9, 9]) {
      g.beginPath();
      g.arc(mid + wx, dy - 18, 6, 0, TAU);
      g.fill();
    }
    g.restore();
    for (const s of [-1, 1]) {
      const trace = (q) => {
        q.beginPath();
        q.moveTo(mid + s * (dw + 12), dy + 2);
        q.lineTo(mid + s * (dw + 12), dy - dh * 0.72);
        q.quadraticCurveTo(mid + s * dw * 0.5, dy - dh * 1.12, mid, dy - dh * 1.06);
        q.quadraticCurveTo(mid + s * 16, dy - dh * 0.56, mid + s * 52, dy - dh * 0.4);
        q.quadraticCurveTo(mid + s * 36, dy - dh * 0.2, mid + s * 34, dy + 2);
        q.closePath();
      };
      paint(g, "cloth", trace, mid + (s < 0 ? -dw - 12 : 0), dy - dh * 1.1, dw + 12, dh * 1.12, { tone: "#a5482a", fold: 15, seed: 5 });
      g.strokeStyle = GOLD;
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(mid + s * 52, dy - dh * 0.4);
      g.lineTo(mid + s * (dw + 10), dy - dh * 0.46);
      g.stroke();
    }
    // Tiers of the stands behind the ring.
    for (let k = 0; k < 2; k++) {
      const y = wall - 26 + k * 24;
      for (const s of [-1, 1]) {
        const x0 = s < 0 ? -10 : mid + dw + 16;
        const w = mid - dw - 6;
        paint(g, "wood", (q) => rr(q, x0, y, w, 26, 4), x0, y, w, 26, { tone: k ? "#6e4326" : "#583420", plank: 13, rim: 0.7 });
      }
    }
    // The sawdust floor, running to the bottom of the stage.
    const f = g.createLinearGradient(0, wall + 14, 0, H);
    f.addColorStop(0, "#80552f");
    f.addColorStop(0.24, "#b98a55");
    f.addColorStop(0.5, "#a9794a");
    f.addColorStop(1, "#56371f");
    g.fillStyle = f;
    g.fillRect(0, wall + 20, W, H - wall);
    for (let i = 0; i < W * 2.2; i++) {
      const y = wall + 24 + r() * (H - wall - 24);
      const z = (y - wall) / (H - wall);
      g.fillStyle = r() < 0.5 ? "rgba(255,232,180,.2)" : "rgba(60,30,12,.2)";
      g.beginPath();
      g.ellipse(r() * W, y, 0.8 + z * 2.4 * r(), 0.5 + z * r(), r() * 3, 0, TAU);
      g.fill();
    }
    // The ring curb: terracotta and cream blocks on a wide curve.
    const blocks = W > 700 ? 34 : 18;
    for (let i = 0; i < blocks; i++) {
      const a = (i / blocks) * 2 - 1;
      const b = ((i + 1) / blocks) * 2 - 1;
      const X = (v) => mid + v * (W * 0.56);
      const Y = (v) => wall + 42 - Math.sqrt(Math.max(0, 1 - v * v * 0.8)) * 20;
      const tone = i % 2 ? CREAM : TERRA;
      const trace = (q) => {
        q.beginPath();
        q.moveTo(X(a), Y(a));
        q.lineTo(X(b), Y(b));
        q.lineTo(X(b), Y(b) + 17);
        q.lineTo(X(a), Y(a) + 17);
        q.closePath();
      };
      paint(g, "wood", trace, X(a), Y(a), X(b) - X(a), 17, { tone, rim: 0.6 });
    }
    // The chalk line lies on a dark board across the front of the ring.
    paint(g, "wood", (q) => rr(q, 6, floor - 4, W - 12, 60, 7), 6, floor - 4, W - 12, 60, { tone: "#24434a", plank: 30, seed: 12, drop: 3 });
    const e = g.createLinearGradient(0, 0, W, 0);
    e.addColorStop(0, "rgba(2,16,22,.5)");
    e.addColorStop(0.2, "rgba(2,16,22,0)");
    e.addColorStop(0.8, "rgba(2,16,22,0)");
    e.addColorStop(1, "rgba(2,16,22,.55)");
    g.fillStyle = e;
    g.fillRect(0, 0, W, H);
  });
}

/** The scalloped valance and its bulbs, across the top. */
export function valance(W) {
  return bake.get(`valance${W}`, W, 44, (g) => {
    const n = Math.round(W / 48);
    const w = W / n;
    for (let i = 0; i < n; i++) {
      const x = i * w;
      const trace = (q) => {
        q.beginPath();
        q.moveTo(x, -6);
        q.lineTo(x + w + 0.6, -6);
        q.lineTo(x + w + 0.6, 16);
        q.quadraticCurveTo(x + w / 2, 42, x, 16);
        q.closePath();
      };
      paint(g, "cloth", trace, x, -6, w, 40, { tone: i % 2 ? CREAM : TERRA, fold: w });
      g.strokeStyle = GOLD;
      g.lineWidth = 2.4;
      g.beginPath();
      g.moveTo(x, 16);
      g.quadraticCurveTo(x + w / 2, 42, x + w, 16);
      g.stroke();
    }
  });
}

/* ---------- the audience ---------- */
const FOLK = [
  { fur: "#8f7a5c", ears: "long" }, { fur: "#6d5a48", ears: "round" }, { fur: "#a88f6a", ears: "none" }, { fur: "#54707a", ears: "small" },
  { fur: "#9a6a48", ears: "point" }, { fur: "#7f8f74", ears: "none" }, { fur: "#b7a582", ears: "long" }, { fur: "#5f5348", ears: "round" },
];
const COAT = ["#2c6f6c", "#a4552f", "#c3913b", "#6c8a66", "#1f4e5f", "#8a5a34"];
function folk(i, dark) {
  const f = FOLK[i % FOLK.length];
  return bake.get(`folk${i % 24}|${dark}`, 46, 66, (g) => {
    const dim = (c) => darken(c, 0.16);
    const fur = dim(f.fur);
    // Bentwood chair back, then the coat, then the head.
    g.strokeStyle = "#4a2b18";
    g.lineWidth = 3.4;
    g.beginPath();
    g.moveTo(8, 64);
    g.quadraticCurveTo(6, 30, 23, 30);
    g.quadraticCurveTo(40, 30, 38, 64);
    g.stroke();
    paint(g, "cloth", (q) => { q.beginPath(); q.moveTo(7, 66); q.quadraticCurveTo(8, 38, 23, 37); q.quadraticCurveTo(38, 38, 39, 66); q.closePath(); }, 7, 37, 32, 29, { tone: dim(COAT[(i * 5) % COAT.length]), rim: 0.7 });
    g.fillStyle = fur;
    const ear = (x, w, h, y, a) => {
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.fillStyle = fur;
      g.beginPath();
      g.ellipse(0, -h / 2, w, h / 2, 0, 0, TAU);
      g.fill();
      g.fillStyle = "rgba(60,26,14,.4)";
      g.beginPath();
      g.ellipse(0, -h / 2, w * 0.5, h * 0.34, 0, 0, TAU);
      g.fill();
      g.restore();
    };
    if (f.ears === "long") [-1, 1].forEach((s) => ear(23 + s * 6, 3.6, 20, 18, s * 0.16));
    if (f.ears === "round") [-1, 1].forEach((s) => ear(23 + s * 10, 5, 10, 20, s * 0.3));
    if (f.ears === "small") [-1, 1].forEach((s) => ear(23 + s * 9, 3.4, 7, 19, s * 0.4));
    if (f.ears === "point") [-1, 1].forEach((s) => ear(23 + s * 8, 4, 13, 20, s * 0.34));
    paint(g, "plaster", (q) => { q.beginPath(); q.ellipse(23, 27, 13.4, 12.4, 0, 0, TAU); q.closePath(); }, 9, 14, 28, 26, { tone: fur, rim: 0.7 });
    g.fillStyle = lighten(fur, 0.4);
    g.beginPath();
    g.ellipse(23, 32, 6.4, 4.6, 0, 0, TAU);
    g.fill();
    g.fillStyle = "#12222b";
    for (const s of [-1, 1]) {
      g.beginPath();
      g.arc(23 + s * 5.4, 25.4, 1.7, 0, TAU);
      g.fill();
    }
    g.beginPath();
    g.ellipse(23, 30, 2, 1.4, 0, 0, TAU);
    g.fill();
    if (!dark) return;
    g.globalCompositeOperation = "source-atop";
    g.fillStyle = `rgba(3,20,28,${dark})`;
    g.fillRect(0, 0, 46, 66);
  });
}
/** Seats in the order they fill: from the aisle outwards, both sides in turn. */
export function crowd(ctx, n, t, cheer, calm, dark = 0) {
  const { W, half } = geo;
  const y = -74 - 60;
  const step = 45;
  for (let i = n - 1; i >= 0; i--) {
    const row = i % 4 > 1 ? 1 : 0;
    const side = i % 2 ? 1 : -1;
    const k = Math.floor(i / 4);
    const x = side * (92 + k * step + row * 20);
    if (Math.abs(x) > W / 2 + 10 || Math.abs(x) > half + 60) continue;
    const hop = calm ? 0 : Math.abs(Math.sin(t * 7 + i * 1.9)) * 9 * cheer + Math.sin(t * 1.2 + i * 2.3) * 0.7;
    put(ctx, folk(i * 7 + 3, dark), x - 23, y + 24 * row - 22 - hop);
  }
}

/* ---------- props ---------- */
/** A ladder on wheels under a bar: platform at height y (negative), standing on the floor. */
export function ladder(ctx, x, y) {
  const s = bake.get("ladder", 70, 330, (g) => {
    for (const lx of [10, 53]) paint(g, "wood", (q) => rr(q, lx, 10, 7, 316, 3), lx, 10, 7, 316, { tone: "#a26b3a", seed: lx });
    for (let ry = 32; ry < 320; ry += 21) paint(g, "wood", (q) => rr(q, 12, ry, 46, 5, 2), 12, ry, 46, 5, { tone: "#c08a4e", seed: ry });
    paint(g, "wood", (q) => rr(q, 1, 3, 68, 10, 3), 1, 3, 68, 10, { tone: TERRA });
    for (const rx of [6, 64]) rivet(g, rx, 8, 1.8, "#f0cf86");
  });
  const h = Math.max(16, Math.min(320, -y - 5));
  const k = s.img.height / 330;
  contact(ctx, x, 0, 44, 0.5);
  ctx.drawImage(s.img, 0, 0, s.img.width, (h + 3) * k, x - 35, y - 3, 70, h + 3);
  ctx.fillStyle = "#2a1a10";
  ctx.beginPath();
  ctx.arc(x - 22, -4.5, 5, 0, TAU);
  ctx.arc(x + 22, -4.5, 5, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#d9a441";
  ctx.beginPath();
  ctx.arc(x - 22, -4.5, 2, 0, TAU);
  ctx.arc(x + 22, -4.5, 2, 0, TAU);
  ctx.fill();
}
/** A twisted rope between two points, from a sprite: a swing of eight ropes stays cheap. */
function twine(ctx, x0, y0, x1, y1, dim) {
  // What hangs above the stage is not drawn.
  const top = -geo.floor - 4;
  if (y1 <= top) return;
  if (y0 < top) {
    x0 += ((x1 - x0) * (top - y0)) / (y1 - y0);
    y0 = top;
  }
  const len = Math.hypot(x1 - x0, y1 - y0);
  const b = bake.get(dim ? "twine-dim" : "twine", 6, 560, (g) => {
    g.lineWidth = 3.4;
    g.strokeStyle = dim ? "#5b4a2b" : "#6e4d1f";
    g.beginPath();
    g.moveTo(3, 0);
    g.lineTo(3, 560);
    g.stroke();
    g.lineWidth = 1.7;
    g.strokeStyle = dim ? "#a8894c" : "#f0cf86";
    g.setLineDash(TWIST);
    g.stroke();
  });
  const k = b.img.height / 560;
  const part = Math.min(560, len);
  ctx.save();
  ctx.transform((y1 - y0) / len, -(x1 - x0) / len, (x1 - x0) / len, (y1 - y0) / len, x0, y0);
  ctx.drawImage(b.img, 0, (560 - part) * k, b.img.width, part * k, -3, 0, 6, len);
  ctx.restore();
}
/** Two ropes from the ridge to the bar, with a little slack while a hand holds it back. */
export function rope(ctx, b, slack, dim) {
  const { L, rest } = geo;
  const c = Math.cos(b.a);
  const n = Math.sin(b.a);
  for (const s of [-1, 1]) {
    const ax = s * 21;
    const bx = b.x + s * 21 * c;
    const by = b.y - s * 21 * n * 0.4;
    const mx = (ax + bx) / 2 + slack * 14 * Math.sign(b.x || 1);
    const my = (rest - L + by) / 2;
    if (slack) {
      const qx = (ax + bx) / 4 + mx / 2;
      const qy = (rest - L + by) / 4 + my / 2;
      twine(ctx, ax, rest - L, qx, qy, dim);
      twine(ctx, qx, qy, bx, by, dim);
    } else twine(ctx, ax, rest - L, bx, by, dim);
  }
  const s = bake.get("bar", 60, 14, (g) => {
    paint(g, "wood", (q) => rr(q, 3, 3, 54, 7, 3.5), 3, 3, 54, 7, { tone: "#e9a93c", drop: 1.4 });
    for (const x of [3, 49]) paint(g, "brass", (q) => rr(q, x, 1.6, 8, 10, 3), x, 1.6, 8, 10, { round: "y" });
  }, 1.5);
  putAt(ctx, s, b.x, b.y, 1, 1, b.a * 0.4);
}
const TWIST = [5, 3];

/** The safety net, sagging under whoever is in it. At rest it is one picture. */
export function net(ctx, y, at, deep, wide) {
  if (deep) return knot(ctx, y, at, deep, wide);
  const b = bake.get(`net${Math.round(wide)}`, wide * 2 + 16, 60, (g) => {
    g.translate(wide + 8, 46);
    knot(g, y, 0, 0, wide);
  });
  ctx.drawImage(b.img, -wide - 8, -46, b.w, b.h);
}
function knot(ctx, y, at, deep, wide) {
  const x0 = -wide;
  const w = wide * 2;
  for (const s of [-1, 1]) {
    ctx.fillStyle = "#6e4326";
    ctx.fillRect(s * wide - 3, y - 6, 6, -y + 4);
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.arc(s * wide, y - 7, 4.4, 0, TAU);
    ctx.fill();
  }
  const dip = (x) => {
    const k = (x - at) / (wide * 0.62);
    return y + deep * Math.exp(-k * k * 2.2) + 5 * (1 - ((x / wide) ** 2));
  };
  ctx.strokeStyle = "rgba(240,224,188,.42)";
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  const n = Math.round(w / 20);
  for (let i = 0; i <= n; i++) {
    const x = x0 + (i / n) * w;
    ctx.moveTo(x, dip(x));
    ctx.lineTo(Math.min(wide, x + 14), dip(Math.min(wide, x + 14)) + 13);
    ctx.moveTo(x, dip(x));
    ctx.lineTo(Math.max(-wide, x - 14), dip(Math.max(-wide, x - 14)) + 13);
  }
  ctx.stroke();
  ctx.strokeStyle = "#f3dfb4";
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  for (let i = 0; i <= n; i++) ctx.lineTo(x0 + (i / n) * w, dip(x0 + (i / n) * w));
  ctx.stroke();
}

/** A paper hoop on a stand, whole or burst (k: 0 whole, then the paper flying open). */
export function hoop(ctx, x, y, k, r = 40) {
  ctx.fillStyle = "#6e4326";
  ctx.fillRect(x - 3, y + r, 6, -y - r);
  ctx.fillRect(x - 20, -7, 40, 6);
  if (k < 1) {
    const s = bake.get("paper", 90, 90, (g) => {
      const c = g.createRadialGradient(36, 30, 4, 45, 45, 42);
      c.addColorStop(0, "#fff6e0");
      c.addColorStop(1, "#dcc391");
      g.fillStyle = c;
      g.beginPath();
      g.arc(45, 45, 40, 0, TAU);
      g.fill();
      g.fillStyle = "rgba(201,86,47,.9)";
      star(g, 45, 45, 20);
    });
    if (k <= 0) putAt(ctx, s, x, y, (r / 40) * 0.42, r / 40);
    else
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU + 0.4;
        ctx.save();
        ctx.globalAlpha *= 1 - k;
        ctx.beginPath();
        ctx.translate(x + Math.cos(a) * k * 50, y + Math.sin(a) * k * 40 + k * k * 40);
        ctx.rotate(k * 5 + i);
        ctx.fillStyle = "#f6e7c4";
        ctx.moveTo(0, -10);
        ctx.lineTo(9, 7);
        ctx.lineTo(-8, 6);
        ctx.fill();
        ctx.restore();
      }
  }
  ctx.lineWidth = 6;
  ctx.strokeStyle = "#8f3b20";
  ctx.beginPath();
  ctx.ellipse(x, y, r * 0.42, r, 0, 0, TAU);
  ctx.stroke();
  ctx.lineWidth = 3.4;
  ctx.strokeStyle = "#e08a4d";
  ctx.stroke();
}
function star(g, x, y, r) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    g.lineTo(x + Math.cos(a) * (i % 2 ? r * 0.45 : r), y + Math.sin(a) * (i % 2 ? r * 0.45 : r));
  }
  g.closePath();
  g.fill();
}
export { star };

/** A trapdoor in the ring floor; open: 0..1. */
export function trapdoor(ctx, x, open) {
  const s = bake.get("trap", 48, 20, (g) => {
    paint(g, "wood", (q) => rr(q, 2, 3, 44, 13, 2), 2, 3, 44, 13, { tone: "#8a4a28", plank: 6.5 });
    g.strokeStyle = "#e9c67a";
    g.lineWidth = 2;
    rr(g, 2, 3, 44, 13, 2);
    g.stroke();
    rivet(g, 40, 9.5, 2.4, "#f0cf86");
  });
  if (open < 1) putAt(ctx, s, x, -4);
  if (open > 0) {
    ctx.fillStyle = "#07161c";
    ctx.beginPath();
    ctx.ellipse(x, -4, 22 * open, 7 * open, 0, 0, TAU);
    ctx.fill();
    putAt(ctx, s, x - 25, -20, 0.95, 0.9, -1.4 * open);
  }
}

export function bell(ctx, x, y, ring, t, stand = true) {
  const s = bake.get("bell", 44, 46, (g) => {
    paint(g, "brass", (q) => { q.beginPath(); q.moveTo(4, 36); q.quadraticCurveTo(10, 28, 11, 18); q.quadraticCurveTo(13, 5, 22, 5); q.quadraticCurveTo(31, 5, 33, 18); q.quadraticCurveTo(34, 28, 40, 36); q.closePath(); }, 4, 5, 36, 31, { round: "x", drop: 1.5 });
    paint(g, "brass", (q) => rr(q, 2, 34, 40, 6, 3), 2, 34, 40, 6, {});
    g.fillStyle = "#5a3a0c";
    g.beginPath();
    g.arc(22, 42, 3.6, 0, TAU);
    g.fill();
  }, 1.4);
  if (stand) {
    ctx.strokeStyle = "#6e4326";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x - 17, -2);
    ctx.lineTo(x - 17, y - 32);
    ctx.lineTo(x + 4, y - 32);
    ctx.stroke();
  }
  putAt(ctx, s, x, y - 6, 1, 1, ring > 0 ? Math.sin(t * 24) * 0.42 * ring : 0);
}

export function lamp(ctx, x, on, want, h = 62) {
  const s = bake.get(on ? "lampOn" : "lampOff", 46, 60, (g) => {
    paint(g, "brass", (q) => rr(q, 15, 40, 16, 13, 3), 15, 40, 16, 13, { round: "x" });
    const c = g.createRadialGradient(18, 18, 2, 23, 22, 19);
    c.addColorStop(0, on ? "#fffdf0" : "#8fb0ae");
    c.addColorStop(0.5, on ? "#ffe39a" : "#3f6a70");
    c.addColorStop(1, on ? "#f0a93a" : "#1f444e");
    g.fillStyle = c;
    g.beginPath();
    g.arc(23, 23, 18, 0, TAU);
    g.fill();
    g.strokeStyle = on ? "#fff3cc" : "#7da3a3";
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(17, 38);
    g.lineTo(19, 22);
    g.lineTo(23, 28);
    g.lineTo(27, 22);
    g.lineTo(29, 38);
    g.stroke();
  }, 1.3);
  ctx.fillStyle = "#8a6224";
  ctx.fillRect(x - 2.5, -h + 18, 5, h - 18);
  ctx.beginPath();
  ctx.ellipse(x, -3, 13, 4, 0, 0, TAU);
  ctx.fill();
  if (want) {
    ctx.strokeStyle = "#f2b84b";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(x, -h, 23, 0, TAU);
    ctx.stroke();
  }
  putAt(ctx, s, x, -h + 7);
}

/** Lion on a cushion: asleep, or up on two feet with arms wide (awake 0..1). */
export function lion(ctx, x, awake, t) {
  const s = bake.get("lion", 96, 70, (g) => {
    paint(g, "cloth", (q) => { q.beginPath(); q.ellipse(48, 58, 45, 11, 0, 0, TAU); q.closePath(); }, 3, 47, 90, 22, { tone: "#1f8f8c" });
    paint(g, "plaster", (q) => { q.beginPath(); q.ellipse(58, 44, 32, 15, 0, 0, TAU); q.closePath(); }, 26, 29, 64, 30, { tone: "#d99c4a" });
    g.strokeStyle = "#c98a3c";
    g.lineWidth = 5;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(86, 46);
    g.quadraticCurveTo(98, 58, 74, 60);
    g.stroke();
    for (let i = 0; i < 13; i++) {
      const a = (i / 13) * TAU;
      g.fillStyle = i % 2 ? "#a5582c" : "#8b4522";
      g.beginPath();
      g.ellipse(27 + Math.cos(a) * 14, 40 + Math.sin(a) * 13, 9, 8, a, 0, TAU);
      g.fill();
    }
  }, 1.4);
  const face = bake.get("lionface", 40, 36, (g) => {
    paint(g, "plaster", (q) => { q.beginPath(); q.ellipse(20, 18, 15, 13.5, 0, 0, TAU); q.closePath(); }, 5, 4, 30, 28, { tone: "#e6b05e" });
    g.fillStyle = "#fbeed3";
    g.beginPath();
    g.ellipse(20, 24, 8, 5.6, 0, 0, TAU);
    g.fill();
    g.fillStyle = "#4a2217";
    g.beginPath();
    g.ellipse(20, 20.4, 3.4, 2.3, 0, 0, TAU);
    g.fill();
  }, 1.4);
  const breath = Math.sin(t * 1.4) * 0.02;
  putAt(ctx, s, x + 8, -33, 1, 1 + breath);
  const hy = -30 - awake * 13;
  putAt(ctx, face, x - 13, hy, 1 + awake * 0.1, 1 + awake * 0.1, Math.sin(t * 6) * 0.05 * awake);
  ctx.strokeStyle = "#3a1c10";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  for (const e of [-6, 6]) {
    if (awake > 0.4) {
      ctx.moveTo(x - 13 + e + 2, hy - 4);
      ctx.arc(x - 13 + e, hy - 4, 2, 0, TAU);
    } else {
      ctx.moveTo(x - 13 + e - 3, hy - 3);
      ctx.quadraticCurveTo(x - 13 + e, hy, x - 13 + e + 3, hy - 3);
    }
  }
  ctx.stroke();
  if (awake > 0.4) {
    ctx.fillStyle = "#5a1f16";
    ctx.beginPath();
    ctx.ellipse(x - 13, hy + 9, 4 * awake, 3 * awake, 0, 0, TAU);
    ctx.fill();
  }
}

/** A tower of glasses that tips into its own basket. */
export function glasses(ctx, x, fall) {
  paintBasket(ctx, x);
  const s = bake.get("glass", 20, 24, (g) => {
    paint(g, "glass", (q) => { q.beginPath(); q.moveTo(3, 2); q.lineTo(17, 2); q.lineTo(14, 22); q.lineTo(6, 22); q.closePath(); }, 3, 2, 14, 20, { tone: "#bfe8e2" });
  }, 1.5);
  let i = 0;
  for (let row = 0; row < 3; row++)
    for (let c = 0; c < 3 - row; c++, i++) {
      const gx = x + (c - (2 - row) / 2) * 17;
      const gy = -40 - row * 21;
      const f = Math.max(0, Math.min(1, fall * 1.6 - (2 - row) * 0.2));
      putAt(ctx, s, gx + f * (18 + i * 3), gy + f * f * (row * 21 + 18), 1, 1, f * (2 + i));
    }
}
function paintBasket(ctx, x) {
  const s = bake.get("basket", 84, 32, (g) => {
    paint(g, "cloth", (q) => { q.beginPath(); q.moveTo(3, 4); q.lineTo(81, 4); q.lineTo(73, 30); q.lineTo(11, 30); q.closePath(); }, 3, 4, 78, 26, { tone: "#b98546", fold: 12 });
  });
  putAt(ctx, s, x + 8, -15);
}

/** The rope drum: turn is an angle; a thicker coil means more rope still on it. */
export function drum(ctx, x, y, turn, coil, r = 30) {
  ctx.fillStyle = "#4f2f1a";
  ctx.beginPath();
  ctx.moveTo(x - r * 0.9, y + r + 10);
  ctx.lineTo(x, y);
  ctx.lineTo(x + r * 0.9, y + r + 10);
  ctx.lineWidth = 7;
  ctx.strokeStyle = "#6e4326";
  ctx.stroke();
  const s = bake.get("drum", 80, 80, (g) => {
    paint(g, "wood", (q) => { q.beginPath(); q.arc(40, 40, 37, 0, TAU); q.closePath(); }, 3, 3, 74, 74, { tone: TERRA, plank: 12, drop: 2 });
    g.fillStyle = "#e9c67a";
    for (let i = 0; i < 6; i++) rivet(g, 40 + Math.cos(i * 1.047) * 30, 40 + Math.sin(i * 1.047) * 30, 2.6, "#f0cf86");
  }, 1.3);
  putAt(ctx, s, x, y, r / 37, r / 37, turn);
  ctx.strokeStyle = "#caa15a";
  ctx.lineWidth = 2.6;
  for (let i = 0; i < 4; i++) {
    const q = r * (0.3 + 0.13 * i);
    if (q > r * (0.32 + coil * 0.45)) break;
    ctx.beginPath();
    ctx.arc(x, y, q, 0, TAU);
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.fillStyle = "#f2b84b";
  ctx.fillRect(-3, -r - 9, 6, 14);
  ctx.beginPath();
  ctx.arc(0, -r - 11, 5.4, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, TAU);
  ctx.fill();
  ctx.restore();
}

/** A painted tub that lifts whoever stands at the back. h: how high. */
export function tub(ctx, x, h) {
  const b = bake.get("tub", 64, 60, (g) => {
    paint(g, "wood", (q) => { q.beginPath(); q.moveTo(9, 6); q.lineTo(55, 6); q.lineTo(61, 56); q.lineTo(3, 56); q.closePath(); }, 3, 6, 58, 50, { tone: "#a5482a", plank: 10 });
    paint(g, "wood", (q) => rr(q, 5, 2, 54, 9, 4), 5, 2, 54, 9, { tone: CREAM, rim: 0.6 });
    g.fillStyle = GOLD;
    star(g, 32, 34, 12);
  });
  ctx.drawImage(b.img, x - 32, -h - 3, b.w, h + 5);
}

export const sceneryClear = () => bake.clear();

/** A lamp's beam, narrow at the top: three cones inside each other for a soft edge. */
export function beam() {
  return bake.get("beam", 120, 200, (g) => {
    const c = g.createLinearGradient(0, 0, 0, 200);
    c.addColorStop(0, "rgba(255,206,130,.142)");
    c.addColorStop(0.7, "rgba(255,196,110,.084)");
    c.addColorStop(1, "rgba(255,214,140,0)");
    g.fillStyle = c;
    for (let i = 0; i < 6; i++) {
      const q = 60 * (1 - i * 0.11);
      g.globalAlpha = 0.5;
      g.beginPath();
      g.moveTo(54, 0);
      g.lineTo(66, 0);
      g.lineTo(60 + q, 200);
      g.lineTo(60 - q, 200);
      g.fill();
    }
  });
}
