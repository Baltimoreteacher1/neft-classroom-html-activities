// Borrowed Wind — the place: slate sea stacks in morning haze, a sailmaker's loft on a
// quay, boats a long way down, one low sun from the upper left. Everything still is painted
// once per light (first light in 5-1, late gold in 5-9); a frame only copies it.

import { defocus, haze } from "../../runtime/light.js";
import { Baker, dice, paint, put, rr } from "../../runtime/materials.js";
import { alpha, darken, lighten, mix, safe } from "../../runtime/palette.js";

export const bake = new Baker();
const TAU = Math.PI * 2;
export const INK = "#12303d";

/** The light of one level: L runs from 0 (first light) to 1 (late gold). */
export function tones(L) {
  const m = (a, b, c) => safe(L < 0.5 ? mix(a, b, L * 2) : mix(b, c, L * 2 - 1));
  return {
    L,
    top: m("#4f9ba3", "#4a9aa6", "#4d8f98"),
    mid: m("#a9d0c0", "#a5d2c6", "#cfd0b4"),
    low: m("#f3e3bd", "#f6edcf", "#fbcfa0"),
    sun: m("#ffeec4", "#fff8df", "#ffd9a0"),
    haze: m("#dfe4c6", "#e3ebd4", "#f0d6b4"),
    sea: m("#5fa3a0", "#58a3a3", "#74a69c"),
    seaDeep: m("#2c6f78", "#2a7079", "#2f6f74"),
    slate: "#3c5f6a",
    slateDark: "#17394a",
    slateLit: m("#a9bfae", "#bccdb8", "#e4bf86"),
    grass: m("#86a878", "#8cb07a", "#a6a35f"),
    glint: m("#fff3d2", "#ffffff", "#ffdf9c"),
  };
}

/* ---------- sky and sea ---------- */
function puff(g, x, y, w, h, light, dark, r, n) {
  for (let i = 0; i < n; i++) {
    const u = (r() - 0.5) * w;
    const s = (1 - ((2 * u) / w) ** 2 * 0.8) * h * (0.8 + r() * 0.6);
    const c = g.createRadialGradient(x + u - s * 0.3, y - s * 0.5, s * 0.1, x + u, y - s * 0.2, s * 1.5);
    c.addColorStop(0, alpha(light, 0.34));
    c.addColorStop(0.5, alpha(mix(light, dark, 0.5), 0.15));
    c.addColorStop(1, alpha(dark, 0));
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(x + u, y - s * 0.2, s * 1.7, s, 0, 0, TAU);
    g.fill();
  }
}
export const sky = (W, H, c) =>
  bake.get(`sky${W}x${H}x${c.L}`, W, H, (g) => {
    const v = g.createLinearGradient(0, 0, 0, H * 0.8);
    v.addColorStop(0, c.top);
    v.addColorStop(0.45, mix(c.top, c.mid, 0.75));
    v.addColorStop(0.78, mix(c.mid, c.low, 0.65));
    v.addColorStop(1, c.low);
    g.fillStyle = v;
    g.fillRect(0, 0, W, H);
    const [sx, sy] = [W * 0.17, H * (0.3 - 0.06 * c.L)];
    const s = g.createRadialGradient(sx, sy, 6, sx, sy, Math.max(W, H) * 0.7);
    s.addColorStop(0, alpha(c.sun, 1));
    s.addColorStop(0.06, alpha(c.sun, 0.66));
    s.addColorStop(0.25, alpha(c.sun, 0.27));
    s.addColorStop(1, alpha(c.sun, 0));
    g.fillStyle = s;
    g.fillRect(0, 0, W, H);
    // Rays through the haze.
    for (let i = 0; i < 9; i++) {
      const a = 0.12 + i * 0.17;
      const far = Math.max(W, H) * 1.3;
      const q = g.createRadialGradient(sx, sy, 10, sx, sy, far);
      q.addColorStop(0, alpha(c.sun, 0.15));
      q.addColorStop(1, alpha(c.sun, 0));
      g.fillStyle = q;
      g.beginPath();
      g.moveTo(sx, sy);
      g.lineTo(sx + Math.cos(a) * far, sy + Math.sin(a) * far);
      g.lineTo(sx + Math.cos(a + 0.05) * far, sy + Math.sin(a + 0.05) * far);
      g.fill();
    }
    const r = dice(41);
    for (let i = 0; i < 9; i++) puff(g, r() * W, H * (0.08 + r() * 0.5), 130 + r() * 200, 8 + r() * 10, lighten(c.sun, 0.6), c.mid, r, 26);
  });

/** The sea, from the horizon down. Drawn lower as the camera climbs. */
export const sea = (W, H, c) =>
  bake.get(`sea${W}x${H}x${c.L}`, W, H, (g) => {
    const v = g.createLinearGradient(0, 0, 0, H);
    v.addColorStop(0, mix(c.sea, c.haze, 0.75));
    v.addColorStop(0.14, mix(c.sea, c.haze, 0.3));
    v.addColorStop(0.5, c.sea);
    v.addColorStop(1, c.seaDeep);
    g.fillStyle = v;
    g.fillRect(0, 0, W, H);
    const r = dice(9);
    for (let i = 0; i < 420; i++) {
      const y = H * r() ** 1.5;
      const near = y / H;
      const x = r() * W;
      const sun = Math.max(0, 1 - Math.abs(x - W * 0.2) / (W * (0.12 + near * 0.3)));
      g.fillStyle = r() < 0.55 + sun * 0.4 ? alpha(c.glint, 0.1 + sun * 0.55 * r()) : alpha(c.seaDeep, 0.22);
      g.fillRect(x, y, 6 + near * 40 * r(), 0.7 + near * 1.8);
    }
  });

/** One sea stack: a jagged pillar, lit on the left, grassed on top. */
function stack(g, x, base, w, h, c, r, k, o = {}) {
  const top = base - h;
  const L = [];
  const R = [];
  for (let i = 0; i <= 9; i++) {
    const q = i / 9;
    L.push([x - w * (0.36 + q * 0.16) + (r() - 0.5) * w * 0.09, top + h * q]);
    R.push([x + w * (0.36 + q * 0.2) + (r() - 0.5) * w * 0.09, top + h * q]);
  }
  g.beginPath();
  L.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
  for (let i = 9; i >= 0; i--) g.lineTo(R[i][0], R[i][1]);
  g.closePath();
  const f = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
  f.addColorStop(0, mix(c.slateLit, c.haze, k));
  f.addColorStop(0.28, mix(mix(c.slate, c.slateLit, 0.35), c.haze, k));
  f.addColorStop(0.5, mix(c.slate, c.haze, k));
  f.addColorStop(1, mix(c.slateDark, c.haze, k));
  g.fillStyle = f;
  g.fill();
  g.save();
  g.clip();
  g.lineWidth = 1.2;
  for (let i = 0; i < 26; i++) {
    const y = top + h * r();
    const xx = x + (r() - 0.6) * w;
    g.strokeStyle = r() < 0.5 ? alpha(c.slateLit, 0.35 * (1 - k)) : alpha(c.slateDark, 0.4 * (1 - k));
    g.beginPath();
    g.moveTo(xx, y);
    g.lineTo(xx + (r() - 0.5) * 9, y + 8 + r() * 26);
    g.lineTo(xx + (r() - 0.3) * 14, y + 30 + r() * 30);
    g.stroke();
  }
  g.restore();
  g.fillStyle = mix(c.grass, c.haze, k * 0.9);
  g.beginPath();
  g.moveTo(L[0][0] - 3, top + 5);
  g.quadraticCurveTo(x - w * 0.2, top - 6 - h * 0.02, x, top - 5);
  g.quadraticCurveTo(x + w * 0.3, top - 7, R[0][0] + 3, top + 5);
  g.lineTo(R[0][0] - 2, top + 9);
  for (let i = 6; i >= 0; i--) g.lineTo(L[0][0] + ((R[0][0] - L[0][0]) * i) / 6, top + (i % 2 ? 7 : 12));
  g.fill();
  g.strokeStyle = alpha(lighten(c.sun, 0.4), 0.7 * (1 - k * 0.6));
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(L[0][0] - 2, top + 3);
  g.quadraticCurveTo(x - w * 0.2, top - 7 - h * 0.02, x, top - 6);
  g.stroke();
  if (!o.dry) {
    const f = g.createLinearGradient(0, base - 26, 0, base);
    f.addColorStop(0, alpha(c.sea, 0));
    f.addColorStop(1, alpha(mix(c.sea, c.haze, k), 0.95));
    g.save();
    g.globalCompositeOperation = "source-atop";
    g.fillStyle = f;
    g.fillRect(x - w, base - 26, w * 2, 26);
    g.restore();
    g.strokeStyle = alpha(c.glint, 0.75);
    g.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.ellipse(x + (i - 1.5) * w * 0.3, base - 3 - (i % 2) * 2, w * 0.17, 2.4, 0, 0, Math.PI);
      g.stroke();
    }
  }
  if (o.arch) {
    g.globalCompositeOperation = "destination-out";
    g.beginPath();
    g.ellipse(x + w * 0.05, base, w * 0.2, h * 0.42, 0, Math.PI, 0);
    g.fill();
    g.globalCompositeOperation = "source-over";
  }
}
function hut(g, x, y, w, c, k, r) {
  const h = w * (0.7 + r() * 0.35);
  const f = g.createLinearGradient(x, 0, x + w, 0);
  f.addColorStop(0, mix("#f8efd8", c.haze, k));
  f.addColorStop(0.6, mix("#e6d5b0", c.haze, k));
  f.addColorStop(0.62, mix("#9fae9d", c.haze, k));
  f.addColorStop(1, mix("#7f978f", c.haze, k));
  g.fillStyle = f;
  g.fillRect(x, y - h, w, h);
  g.fillStyle = mix("#b8573a", c.haze, k);
  g.beginPath();
  g.moveTo(x - 2, y - h + 1);
  g.lineTo(x + w * 0.45, y - h - w * 0.42);
  g.lineTo(x + w + 2, y - h + 1);
  g.fill();
  g.fillStyle = mix("#1d4657", c.haze, k);
  g.fillRect(x + w * 0.16, y - h * 0.64, w * 0.16, h * 0.28);
  g.fillRect(x + w * 0.72, y - h * 0.5, w * 0.16, h * 0.5);
}
export const TILE = 1240;
/** Two depths of stacks, each a tile that repeats sideways. `home`: birds that came back. */
export const stacks = (deep, c, home) =>
  bake.get(`st${deep}x${c.L}x${home}`, TILE, 330, (g) => {
    const r = dice(deep ? 23 : 57);
    const list = deep
      ? [[60, 60, 120], [170, 44, 86], [330, 88, 168], [420, 40, 70], [560, 64, 132], [700, 104, 206, 1], [820, 46, 96], [960, 70, 150], [1080, 52, 100], [1180, 78, 140]]
      : [[110, 130, 176], [430, 96, 130], [640, 150, 246, 1], [930, 170, 200], [1130, 90, 128]];
    const k = deep ? 0.7 : 0.4;
    for (const [x, w, h, arch] of list) stack(g, x, 330, w, h, c, r, k, { arch });
    if (deep) return haze(g, TILE, 330, c.haze, 0, 0.75);
    // The village: huts on the broad stacks, washing between them, birds that have come home.
    const spots = [];
    for (const [x, w, h] of list) {
      if (w < 100) continue;
      const n = Math.floor(w / 34);
      for (let i = 0; i < n; i++) {
        const hx = x - w * 0.34 + ((w * 0.62) / n) * i;
        if (i % 3 !== 2) hut(g, hx, 330 - h + 1, 17 + r() * 7, c, 0.26, r);
        else spots.push([hx + 6, 330 - h - 3]);
        spots.push([hx + 20, 330 - h - 3 - (i % 3 ? 0 : 22)]);
      }
    }
    g.strokeStyle = alpha(c.slateDark, 0.6);
    g.lineWidth = 1;
    for (const [x0, y0, x1, y1] of [[170, 150, 392, 194], [692, 82, 868, 124], [990, 128, 1096, 196]]) {
      g.beginPath();
      g.moveTo(x0, y0);
      g.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + 24, x1, y1);
      g.stroke();
      const n = Math.floor((x1 - x0) / 20);
      for (let i = 1; i < n; i++) {
        const q = i / n;
        const y = (1 - q) ** 2 * y0 + 2 * q * (1 - q) * (Math.max(y0, y1) + 24) + q * q * y1;
        g.fillStyle = mix(["#fbf1d9", "#d9734e", "#7fb0a4", "#f0c268"][i % 4], c.haze, 0.3);
        g.beginPath();
        g.moveTo(x0 + (x1 - x0) * q - 6, y);
        g.lineTo(x0 + (x1 - x0) * q + 6, y + 1);
        g.lineTo(x0 + (x1 - x0) * q + 7, y + 13);
        g.lineTo(x0 + (x1 - x0) * q - 3, y + 15);
        g.fill();
      }
    }
    for (let i = 0; i < Math.min(home, spots.length); i++) {
      const [x, y] = spots[(i * 5) % spots.length];
      g.fillStyle = "#17394a";
      g.beginPath();
      g.ellipse(x, y - 3, 4, 4.6, 0, 0, TAU);
      g.fill();
      g.fillStyle = "#fbf1d9";
      g.beginPath();
      g.ellipse(x + 1.3, y - 2, 2.2, 3, 0, 0, TAU);
      g.fill();
    }
    haze(g, TILE, 330, c.haze, 0, 0.62);
  });

/* ---------- rock that matters: the perch, the chimney, the quay ---------- */
const patterns = new WeakMap();
/** A repeating slab of wet slate, as a fill. */
export function rockFill(ctx, c) {
  const s = bake.get(`rock${c.L}`, 256, 256, (g) => {
    g.fillStyle = c.slate;
    g.fillRect(0, 0, 256, 256);
    const r = dice(5);
    for (let i = 0; i < 150; i++) {
      const [x, y, w, h] = [r() * 256, r() * 256, 20 + r() * 46, 14 + r() * 30];
      const lit = r();
      for (const [dx, dy] of [[0, 0], [-256, 0], [0, -256], [-256, -256]]) {
        g.fillStyle = lit < 0.42 ? alpha(c.slateLit, 0.16) : alpha(c.slateDark, 0.26);
        g.beginPath();
        g.moveTo(x + dx, y + dy);
        g.lineTo(x + dx + w, y + dy + h * 0.2);
        g.lineTo(x + dx + w * 0.8, y + dy + h);
        g.lineTo(x + dx + w * 0.1, y + dy + h * 0.8);
        g.fill();
      }
    }
    g.lineWidth = 1.3;
    for (let i = 0; i < 46; i++) {
      const [x, y] = [r() * 256, r() * 256];
      g.strokeStyle = r() < 0.5 ? alpha(c.slateLit, 0.5) : "rgba(6,26,36,.55)";
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + 7 + r() * 14, y + 3 + r() * 6);
      g.lineTo(x + 9 + r() * 8, y + 18 + r() * 16);
      g.stroke();
    }
  });
  let p = patterns.get(s.img);
  if (!p) {
    p = ctx.createPattern(s.img, "repeat");
    p.scale = s.img.width / 256;
    patterns.set(s.img, p);
  }
  return p;
}
const M = typeof DOMMatrix === "undefined" ? null : new DOMMatrix();
/** Fill the current path with rock that stays fixed to the world at (x, y). */
export function fillRock(ctx, c, x, y) {
  const p = rockFill(ctx, c);
  if (M) {
    M.a = M.d = 1 / p.scale;
    M.e = x;
    M.f = y;
    p.setTransform(M);
  }
  ctx.fillStyle = p;
  ctx.fill();
}

/** The perch stack, `w` x `h` units, painted once per act. (0, 0) is its top left corner. */
export const perchRock = (w, h, c) =>
  bake.get(`perch${Math.round(w)}x${Math.round(h)}x${c.L}`, w + 60, h + 50, (g) => {
    g.translate(30, 30);
    const r = dice(77);
    const n = Math.ceil(h / 34);
    const L = [];
    const R = [];
    for (let i = 0; i <= n; i++) {
      L.push([(i ? 3 + r() * 9 : 0) + 4 * Math.sin(i), (h * i) / n]);
      R.push([w - 6 + r() * 12 + (i / n) * 14, (h * i) / n]);
    }
    const body = () => {
      g.beginPath();
      L.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
      for (let i = n; i >= 0; i--) g.lineTo(R[i][0], R[i][1]);
      g.closePath();
    };
    body();
    fillRock(g, c, 0, 0);
    g.save();
    body();
    g.clip();
    const f = g.createLinearGradient(0, 0, w, 0);
    f.addColorStop(0, alpha(c.slateLit, 0.75));
    f.addColorStop(0.16, alpha(c.slateLit, 0.22));
    f.addColorStop(0.45, "rgba(6,28,38,0)");
    f.addColorStop(1, "rgba(6,28,38,.62)");
    g.fillStyle = f;
    g.fillRect(-10, 0, w + 40, h);
    // Ledges: a lit lip and a shadow under it.
    for (let y = 60 + r() * 40; y < h; y += 46 + r() * 70) {
      const x = r() * w * 0.5 - 6;
      const lw = 24 + r() * w * 0.5;
      g.fillStyle = "rgba(5,24,33,.5)";
      g.fillRect(x, y + 3, lw, 8);
      g.fillStyle = alpha(c.slateLit, 0.85);
      g.fillRect(x, y, lw, 3);
      if (r() < 0.6) tuft(g, x + lw * 0.4, y + 1, c, r, 7);
    }
    g.restore();
    // Turf on the summit, hanging over the edge.
    g.fillStyle = darken(c.grass, 0.25);
    g.beginPath();
    g.moveTo(-9, 6);
    for (let i = 0; i <= 12; i++) g.lineTo(-9 + ((w + 18) * i) / 12, i % 2 ? 19 + r() * 8 : 11);
    g.lineTo(w + 9, 0);
    g.lineTo(-9, 0);
    g.fill();
    g.fillStyle = c.grass;
    rr(g, -10, -5, w + 20, 14, 7);
    g.fill();
    g.fillStyle = alpha(lighten(c.sun, 0.3), 0.75);
    rr(g, -8, -5, w + 16, 4, 2);
    g.fill();
    for (let i = 0; i < 7; i++) tuft(g, 4 + (w * i) / 7 + r() * 8, -3, c, r, 8 + r() * 5);
  });
/** Thrift: a cushion of leaves and small terracotta heads. */
export function tuft(g, x, y, c, r, s) {
  g.strokeStyle = darken(c.grass, 0.35);
  g.lineWidth = 1.1;
  for (let i = 0; i < 6; i++) {
    const a = -0.9 + i * 0.36;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.sin(a) * s * 0.4, y - s * 0.7, x + Math.sin(a) * s, y - s * (0.8 + r() * 0.4));
    g.stroke();
  }
  for (let i = 0; i < 3; i++) {
    g.fillStyle = i % 2 ? "#e58a63" : "#f3b48c";
    g.beginPath();
    g.arc(x + (i - 1) * s * 0.6, y - s * (1 + r() * 0.3), s * 0.2, 0, TAU);
    g.fill();
  }
}

/** The quay we leave from: laid stone, a bollard, and the drop to the water on the right. */
export const quay = (W, h, edge, c) =>
  bake.get(`quay${W}x${h}x${edge}x${c.L}`, edge > W ? W + 1 : W + 40, h + 40, (g) => {
    g.translate(0, 20);
    const r = dice(19);
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(edge, 0);
    g.lineTo(edge + 5, 14);
    g.lineTo(edge - 4, 40);
    g.lineTo(edge + 9, 74);
    g.lineTo(edge + 2, h + 20);
    g.lineTo(0, h + 20);
    g.closePath();
    g.save();
    g.clip();
    const f = g.createLinearGradient(0, 0, 0, h);
    f.addColorStop(0, mix(c.slate, c.slateLit, 0.45));
    f.addColorStop(0.3, c.slate);
    f.addColorStop(1, c.slateDark);
    g.fillStyle = f;
    g.fillRect(0, 0, W + 40, h + 20);
    for (let y = 0, k = 0; y < h + 20; y += k ? 27 : 13, k++)
      for (let x = -((k * 37) % 60); x < edge; ) {
        const bw = 44 + r() * 46;
        const bh = k ? 27 : 13;
        g.fillStyle = r() < 0.5 ? alpha(c.slateLit, 0.05 + r() * 0.12) : `rgba(6,28,38,${0.05 + r() * 0.2})`;
        rr(g, x + 1, y + 1, bw - 2, bh - 2, 3);
        g.fill();
        g.fillStyle = alpha(c.slateLit, k ? 0.35 : 0.85);
        g.fillRect(x + 2, y + 1, bw - 4, k ? 1.2 : 2.4);
        g.fillStyle = "rgba(4,20,28,.5)";
        g.fillRect(x + bw - 1, y + 1, 1.4, bh);
        g.fillRect(x, y + bh - 1, bw, 1.4);
        x += bw;
      }
    g.restore();
    for (let i = 0; i < W / 90; i++) if (i * 90 + 20 < edge) tuft(g, i * 90 + 14 + r() * 50, 2, c, r, 7 + r() * 4);
    if (edge > W) return;
    const bx = edge - 26;
    paint(g, "metal", (q) => rr(q, bx - 9, -17, 18, 19, 4), bx - 9, -17, 18, 19, { tone: "#2b5563", round: "x" });
    paint(g, "metal", (q) => rr(q, bx - 13, -20, 26, 8, 4), bx - 13, -20, 26, 8, { tone: "#3c6b78" });
  });

/** The sailmaker's loft: open doors, a bench of cloth, a lamp, mended sails on a line. */
export const loft = (c) =>
  bake.get(`loft${c.L}`, 236, 300, (g) => {
    const y = 296;
    paint(g, "stone", (q) => rr(q, 0, 96, 176, 204, 3), 0, 96, 176, 204, { tone: "#8ea095" });
    for (let i = 0; i < 6; i++)
      for (let x = -((i * 23) % 40); x < 176; x += 40) {
        g.strokeStyle = "rgba(9,34,44,.28)";
        g.lineWidth = 1.2;
        rr(g, x, 100 + i * 34, 40, 34, 4);
        g.stroke();
      }
    // Roof of slate tiles.
    g.save();
    g.beginPath();
    g.moveTo(-10, 102);
    g.lineTo(70, 30);
    g.lineTo(204, 102);
    g.closePath();
    g.clip();
    const f = g.createLinearGradient(0, 30, 190, 102);
    f.addColorStop(0, lighten("#c9683f", 0.25));
    f.addColorStop(0.4, "#b85a38");
    f.addColorStop(1, darken("#a84f31", 0.35));
    g.fillStyle = f;
    g.fillRect(-10, 20, 220, 90);
    for (let j = 0; j < 7; j++)
      for (let x = -10; x < 210; x += 15) {
        g.strokeStyle = "rgba(60,20,8,.4)";
        g.beginPath();
        g.arc(x + (j % 2) * 7, 36 + j * 11, 8, 0.15, Math.PI - 0.15);
        g.stroke();
      }
    g.restore();
    paint(g, "wood", (q) => rr(q, -10, 98, 216, 9, 3), -10, 98, 216, 9, { tone: "#7a5234" });
    // Inside: warm dark, cloth on shelves, a lamp.
    const d = g.createRadialGradient(92, 176, 8, 92, 200, 120);
    d.addColorStop(0, "#f4bd6a");
    d.addColorStop(0.25, "#a4623a");
    d.addColorStop(1, "#1a3540");
    g.fillStyle = d;
    g.fillRect(48, 140, 96, 160);
    for (let i = 0; i < 3; i++) {
      g.fillStyle = "#523522";
      g.fillRect(52, 196 + i * 32, 88, 4);
      for (let k = 0; k < 5; k++) {
        g.fillStyle = ["#f0dfba", "#cf6f4c", "#8fb5a4", "#e6b45c", "#f8efd8"][(i + k) % 5];
        rr(g, 55 + k * 17, 180 + i * 32 + (k % 2) * 3, 14, 16 - (k % 2) * 3, 4);
        g.fill();
      }
    }
    g.fillStyle = "#ffe6a8";
    g.beginPath();
    g.arc(92, 160, 6, 0, TAU);
    g.fill();
    for (const x of [28, 144]) paint(g, "wood", (q) => rr(q, x, 138, 22, 162, 2), x, 138, 22, 162, { tone: "#1f7f7b", plank: 54 });
    // Mended sails over the door.
    g.strokeStyle = "#4d3a28";
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(172, 112);
    g.quadraticCurveTo(206, 150, 234, 128);
    g.stroke();
    for (const [x, sy, t] of [[184, 126, "#f6ead0"], [206, 137, "#d9734e"]]) {
      g.fillStyle = t;
      g.beginPath();
      g.moveTo(x - 8, sy);
      g.lineTo(x + 9, sy + 1);
      g.lineTo(x + 2, sy + 30);
      g.fill();
      g.strokeStyle = "rgba(90,40,20,.5)";
      g.setLineDash([2.5, 2.5]);
      g.stroke();
      g.setLineDash([]);
    }
    paint(g, "wood", (q) => rr(q, 150, y - 34, 34, 34, 3), 150, y - 34, 34, 34, { tone: "#9a6c42", plank: 11, drop: 3 });
  });

/** The dark plane nearest to us: rock and grass out of focus. */
export const near = (c) =>
  bake.get(`near${c.L}`, 320, 170, (g, w, h) =>
    defocus(g, w, h, 4, (q) => {
      q.fillStyle = "#0b2a36";
      q.beginPath();
      q.moveTo(0, 60);
      q.quadraticCurveTo(70, 40, 120, 90);
      q.quadraticCurveTo(190, 120, 300, 170);
      q.lineTo(0, 170);
      q.fill();
      q.strokeStyle = "#0f3a3a";
      q.lineWidth = 5;
      for (let i = 0; i < 13; i++) {
        q.beginPath();
        q.moveTo(8 + i * 15, 88 + i * 4);
        q.quadraticCurveTo(4 + i * 17, 50 + i * 4, 18 + i * 19, 16 + (i % 4) * 12 + i * 4);
        q.stroke();
      }
    }),
  );
/** The far shore: a green cliff with a landing stage. (0, 0) is where the feet come down. */
export const shore = (W, H, c) =>
  bake.get(`shore${W}x${H}x${c.L}`, W, H + 60, (g) => {
    g.translate(0, 60);
    const r = dice(61);
    g.beginPath();
    g.moveTo(26, 0);
    g.lineTo(W, 0);
    g.lineTo(W, H);
    g.lineTo(70, H);
    for (const [x, y] of [[54, H * 0.75], [30, H * 0.5], [44, H * 0.3], [12, 34], [26, 0]]) g.lineTo(x, y);
    fillRock(g, c, 0, 0);
    const f = g.createLinearGradient(10, 0, W * 0.8, 0);
    f.addColorStop(0, alpha(c.slateLit, 0.7));
    f.addColorStop(0.2, alpha(c.slateLit, 0.1));
    f.addColorStop(1, "rgba(6,28,38,.55)");
    g.fillStyle = f;
    g.fill();
    g.fillStyle = darken(c.grass, 0.25);
    g.beginPath();
    g.moveTo(4, 4);
    for (let i = 0; i <= 30; i++) g.lineTo(4 + ((W - 4) * i) / 30, i % 2 ? 20 + r() * 8 : 11);
    g.lineTo(W, -4);
    g.lineTo(4, -4);
    g.fill();
    g.fillStyle = c.grass;
    rr(g, 0, -7, W + 20, 15, 7);
    g.fill();
    g.fillStyle = alpha(lighten(c.sun, 0.3), 0.7);
    g.fillRect(6, -7, W, 3.4);
    for (let i = 0; i < W / 26; i++) tuft(g, 12 + i * 26 + r() * 14, -4, c, r, 8 + r() * 6);
    hut(g, 190, -4, 58, c, 0, r);
    hut(g, 268, -4, 44, c, 0, r);
  });
export { alpha, darken, dice, lighten, mix, put, rr };
