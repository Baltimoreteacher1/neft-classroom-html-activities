// Skywritten — the place: a viaduct across a deep gorge between two halves of a
// village, snow peaks behind, one low sun from the upper left. Everything still is
// painted once per level (the light moves on from gold to dusk over the four
// lessons); a frame only copies it.

import { Baker, dice, paint, rr } from "../../runtime/materials.js";
import { defocus, haze } from "../../runtime/light.js";
import { alpha, darken, lighten, mix, safe } from "../../runtime/palette.js";

export const bake = new Baker();
const TAU = Math.PI * 2;

/** The light of one level: L runs from 0 (late gold) to 1 (blue-teal dusk). */
export function tones(L) {
  const m = (a, b, c) => safe(L < 0.5 ? mix(a, b, L * 2) : mix(b, c, L * 2 - 1));
  return {
    L,
    top: m("#3b8b93", "#2a7280", "#0c2f40"),
    mid: m("#9dc0a8", "#7fae9c", "#1c5f68"),
    low: m("#f3d79a", "#f0c07c", "#5f9a8c"),
    sun: m("#fff0c0", "#ffdb94", "#f6b868"),
    lit: m("#fbe7b8", "#f6cf94", "#a9c0a0"),
    shade: m("#4f8d92", "#3d7a82", "#17495a"),
    haze: m("#e8d3a0", "#dcb57c", "#4f8f88"),
    stone: m("#d8c39a", "#cbb084", "#5f8080"),
    stoneDark: m("#7f8468", "#6f7763", "#1f4a56"),
    sage: m("#8fae84", "#7a9c78", "#2a5f5c"),
    house: m("#f0dfb8", "#e6c999", "#76948a"),
    roof: m("#c9683f", "#b85a38", "#6b4a3c"),
    near: m("#1d4a42", "#183f3c", "#06202b"),
    ink: "#0c2632",
  };
}

/** A jagged line of peaks: lit on the left, teal on the right, snow on top. */
function range(g, W, base, peaks, r, lit, shade, snow, fade) {
  for (const [px, h, half] of peaks) {
    const x = px * W;
    const top = base - h;
    const edge = (side, k, wob) => [x + side * half * k + (r() - 0.5) * wob, top + h * k];
    const L = [];
    const R = [];
    const M = [];
    for (let k = 0; k <= 1.001; k += 0.125) {
      L.push(edge(-1, k ** 1.12, half * 0.08 * (k > 0 ? 1 : 0)));
      R.push(edge(1, k ** 1.05, half * 0.08 * (k > 0 ? 1 : 0)));
      M.push([x + (r() - 0.35) * half * 0.2 * k * 2, top + h * k]);
    }
    const fill = (a, b, tone) => {
      g.beginPath();
      a.forEach(([u, v], i) => (i ? g.lineTo(u, v) : g.moveTo(u, v)));
      for (let i = b.length - 1; i >= 0; i--) g.lineTo(b[i][0], b[i][1]);
      const c = g.createLinearGradient(0, top, 0, base);
      c.addColorStop(0, tone);
      c.addColorStop(1, fade);
      g.fillStyle = c;
      g.fill();
    };
    fill(L, M, lit);
    fill(M, R, shade);
    // Ribs of rock catch the light down each face.
    g.lineWidth = 1.6;
    for (let i = 0; i < 9; i++) {
      const k = 0.36 + r() * 0.4;
      const side = r() < 0.5 ? -1 : 1;
      const u = r() * 0.8;
      const sx = x + side * half * k * u;
      g.strokeStyle = alpha(side < 0 ? snow || lit : mix(shade, "#0c2632", 0.3), 0.3);
      g.beginPath();
      g.moveTo(sx, top + h * k);
      g.lineTo(sx + side * half * 0.07, top + h * (k + 0.07));
      g.lineTo(sx + side * half * 0.06, top + h * (k + 0.16));
      g.stroke();
    }
    if (!snow) continue;
    // Snow holds on the high faces and runs down the gullies.
    for (const [A, B, tone] of [[L, M, snow], [M, R, mix(snow, shade, 0.5)]]) {
      g.beginPath();
      g.moveTo(x, top);
      g.lineTo(A[1][0], A[1][1]);
      g.lineTo(A[3][0], A[3][1]);
      for (let i = 0; i <= 9; i++) {
        const k = i / 9;
        const y = top + h * (0.33 + (i % 2 ? 0.05 + r() * 0.16 : -0.05 + r() * 0.06));
        g.lineTo(A[3][0] + (B[3][0] - A[3][0]) * k, y);
      }
      g.lineTo(B[1][0], B[1][1]);
      g.closePath();
      g.fillStyle = tone;
      g.fill();
    }
  }
}

function puff(g, x, y, w, h, light, dark, r, n = 15) {
  for (let i = 0; i < n; i++) {
    const u = (r() - 0.5) * w;
    const s = (1 - (2 * u / w) ** 2 * 0.75) * h * (1 + r() * 0.7);
    const v = -r() * h * 0.5;
    const c = g.createRadialGradient(x + u, y + v - s * 0.2, s * 0.1, x + u, y + v, s * 2.4);
    c.addColorStop(0, alpha(light, 0.3));
    c.addColorStop(0.35, alpha(mix(light, dark, 0.5), 0.16));
    c.addColorStop(1, alpha(dark, 0));
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(x + u, y + v, s * 2.6, s * 0.95, 0, 0, TAU);
    g.fill();
  }
}

/** Sky, sun, clouds and the snow peaks: one opaque picture. */
export function farLayer(W, H, D, c) {
  return bake.get(`far${W}x${H}x${D}x${c.L}`, W, H, (g) => {
    const r = dice(311);
    const v = g.createLinearGradient(0, 0, 0, D);
    v.addColorStop(0, c.top);
    v.addColorStop(0.42, mix(c.top, c.mid, 0.7));
    v.addColorStop(0.68, mix(c.mid, c.low, 0.45));
    v.addColorStop(0.92, c.low);
    g.fillStyle = v;
    g.fillRect(0, 0, W, H);
    const sx = W * 0.2;
    const sy = D * (0.5 + 0.16 * c.L);
    const s = g.createRadialGradient(sx, sy, 4, sx, sy, W * 0.62);
    s.addColorStop(0, alpha(c.sun, 0.95));
    s.addColorStop(0.07, alpha(c.sun, 0.62));
    s.addColorStop(0.3, alpha(c.sun, 0.2));
    s.addColorStop(1, alpha(c.sun, 0));
    g.fillStyle = s;
    g.fillRect(0, 0, W, D + 60);
    // Long wind-drawn clouds, lit from under by the low sun.
    for (let i = 0; i < 8; i++) {
      const x = r() * W;
      const y = D * (0.1 + r() * 0.42);
      puff(g, x, y, 120 + r() * 190, 6 + r() * 7, lighten(c.lit, 0.35), mix(c.mid, c.lit, 0.35), r, 34);
    }
    g.fillStyle = alpha(c.sun, 0.95);
    g.beginPath();
    g.arc(sx, sy, 17, 0, TAU);
    g.fill();
    const far = [[0.05, 150, 120], [0.36, 175, 130], [0.24, 128, 110], [0.58, 215, 165], [0.48, 138, 100], [0.8, 180, 150], [0.95, 140, 120], [0.7, 128, 100]];
    const k = Math.min(1.25, D / 380);
    range(g, W, D + 20, far.map(([x, h, w]) => [x, h * k, w * (W / 960) ** 0.6]), r, mix(mix(c.stone, c.shade, 0.42), c.haze, 0.2), mix(c.shade, c.haze, 0.22), lighten(c.lit, 0.5), c.haze);
    g.save();
    const f = g.createLinearGradient(0, D - 130, 0, D + 40);
    f.addColorStop(0, alpha(c.haze, 0));
    f.addColorStop(1, alpha(c.haze, 0.85));
    g.fillStyle = f;
    g.fillRect(0, D - 130, W, H - D + 130);
    g.restore();
  });
}

/** One house of the village: a cream cube with a tiled roof, lit on the left. */
function house(g, x, y, w, h, c, r, panes) {
  const wall = g.createLinearGradient(x, 0, x + w, 0);
  wall.addColorStop(0, lighten(c.house, 0.18));
  wall.addColorStop(0.62, c.house);
  wall.addColorStop(0.64, mix(c.house, c.shade, 0.5));
  wall.addColorStop(1, mix(c.house, c.shade, 0.62));
  g.fillStyle = wall;
  g.fillRect(x, y - h, w, h);
  g.fillStyle = c.roof;
  g.beginPath();
  g.moveTo(x - 2, y - h + 1);
  g.lineTo(x + w * 0.3, y - h - w * 0.3);
  g.lineTo(x + w * 0.8, y - h - w * 0.3);
  g.lineTo(x + w + 2, y - h + 1);
  g.fill();
  g.fillStyle = lighten(c.roof, 0.35);
  g.beginPath();
  g.moveTo(x - 2, y - h + 1);
  g.lineTo(x + w * 0.3, y - h - w * 0.3);
  g.lineTo(x + w * 0.42, y - h - w * 0.3);
  g.lineTo(x + w * 0.2, y - h + 1);
  g.fill();
  for (let i = 0; i < 2; i++) {
    const px = x + w * (0.16 + i * 0.26);
    const py = y - h * 0.62;
    g.fillStyle = mix(c.shade, c.ink, 0.45);
    g.fillRect(px, py, w * 0.13, h * 0.26);
    if (r() < 0.8) panes.push({ x: px, y: py, w: w * 0.13, h: h * 0.26 });
  }
}

/** The two halves of the village on their cliffs, and the old line of arches far behind. */
export function midLayer(W, H, D, c) {
  const panes = [];
  const s = bake.get(`mid${W}x${H}x${D}x${c.L}`, W + 40, H, (g) => {
    const r = dice(77);
    const w = W + 40;
    // The river, a long way down.
    const wet = g.createLinearGradient(0, D + 60, 0, H);
    wet.addColorStop(0, alpha(c.haze, 0.9));
    wet.addColorStop(0.4, mix(c.shade, c.mid, 0.4));
    wet.addColorStop(1, mix(c.shade, c.ink, 0.35));
    g.fillStyle = wet;
    g.fillRect(0, D + 30, w, H - D);
    g.fillStyle = alpha(c.lit, 0.55);
    for (let i = 0; i < 26; i++) {
      const y = D + 90 + r() * (H - D - 90);
      g.fillRect(w * 0.3 + r() * w * 0.42, y, 14 + r() * 46, 1.4);
    }
    // The far bridge: the same arches, small and hazy.
    const by = D - 52;
    g.fillStyle = mix(c.stone, c.haze, 0.55);
    g.beginPath();
    g.rect(w * 0.2, by, w * 0.62, 7);
    for (let x = w * 0.2; x < w * 0.82; x += 34) {
      g.moveTo(x, by + 5);
      g.lineTo(x + 34, by + 5);
      g.lineTo(x + 34, by + 90);
      g.lineTo(x + 29, by + 90);
      g.lineTo(x + 29, by + 26);
      g.arc(x + 17, by + 26, 12, 0, Math.PI, true);
      g.lineTo(x + 5, by + 90);
      g.lineTo(x, by + 90);
      g.closePath();
    }
    g.fill();
    g.fillStyle = alpha(lighten(c.lit, 0.4), 0.7);
    g.fillRect(w * 0.2, by, w * 0.62, 1.6);
    // Cliffs: stepped terraces with a lit lip, and houses standing on them.
    for (const side of [0, 1]) {
      const far = side ? 0.3 : 0.27;
      const X = (u) => (side ? w - u * w : u * w);
      for (let i = 0; i < 6; i++) {
        const y0 = D - 118 + i * 31;
        const reach = far * (0.42 + i * 0.13);
        const face = g.createLinearGradient(0, y0, 0, y0 + 64);
        const tone = mix(i % 2 ? c.sage : mix(c.stone, c.sage, 0.45), c.haze, 0.42 - i * 0.07);
        face.addColorStop(0, side ? tone : mix(tone, c.shade, 0.2));
        face.addColorStop(1, mix(tone, c.shade, 0.62));
        g.fillStyle = face;
        g.beginPath();
        g.moveTo(X(-0.02), y0 + 4);
        for (let u = 0; u <= 1.001; u += 0.1) g.lineTo(X(reach * u), y0 + Math.sin(u * 5 + i * 2) * 2.4 + u * 7);
        g.lineTo(X(reach + 0.012 + r() * 0.01), y0 + 34);
        g.lineTo(X(reach + 0.02), y0 + 80);
        g.lineTo(X(reach + 0.05), H);
        g.lineTo(X(-0.02), H);
        g.fill();
        g.strokeStyle = alpha(lighten(c.lit, 0.3), 0.6);
        g.lineWidth = 1.5;
        g.beginPath();
        for (let u = 0; u <= 1.001; u += 0.1) g.lineTo(X(reach * u), y0 + Math.sin(u * 5 + i * 2) * 2.4 + u * 7);
        g.stroke();
        // Rows of terrace crops.
        g.fillStyle = alpha(mix(c.sage, c.ink, 0.35), 0.5);
        for (let u = 0.04; u < 0.95; u += 0.05) g.fillRect(X(reach * u), y0 + 11 + u * 7, 6, 2.4);
        if (i < 5) {
          let u = 0.02 + r() * 0.05;
          while (u < 0.82) {
            const hw = 17 + r() * 13;
            const x = side ? X(reach * u) - hw : X(reach * u);
            if (r() < 0.7) house(g, x, y0 + 5 + u * 7, hw, 15 + r() * 13, c, r, panes);
            u += (hw + 7 + r() * 22) / (reach * w);
          }
        }
      }
    }
    haze(g, w, H, c.haze, 0, 0.18);
  });
  if (panes.length) s.panes = panes;
  return s;
}

/** The viaduct itself: parapet, road, kerb and the tops of its arches. `foot`: how far below the parapet cap she walks. */
export function bridgeLayer(W, H, D, foot, c) {
  const h = H - D + 14;
  return bake.get(`way${W}x${H}x${D}x${c.L}`, W, h, (g) => {
    const r = dice(1207);
    const y0 = 8;
    const road = y0 + 36;
    const kerb = y0 + foot + 9;
    const band = kerb + 30;
    // Arches: a deep face with a lit ring of stones and a dark underside.
    g.fillStyle = c.stoneDark;
    g.save();
    g.beginPath();
    g.rect(0, kerb, W, h - kerb);
    const span = 172;
    const first = -span * 0.3;
    for (let x = first; x < W + span; x += span) {
      g.moveTo(x + span - 17, h + 2);
      g.lineTo(x + span - 17, band + 78);
      g.arc(x + span / 2, band + 78, span / 2 - 17, 0, Math.PI, true);
      g.lineTo(x + 17, h + 2);
      g.closePath();
    }
    g.clip("evenodd");
    paint(g, "stone", (q) => {
      q.beginPath();
      q.rect(-6, kerb, W + 12, h - kerb + 6);
    }, 0, kerb, W, h - kerb, { tone: mix(c.stone, c.stoneDark, 0.42), seed: 9, rim: 0.4 });
    g.strokeStyle = alpha(c.ink, 0.22);
    g.lineWidth = 1.2;
    for (let y = kerb + 34, i = 0; y < h; y += 13, i++) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(W, y);
      for (let x = (i % 2) * 15; x < W; x += 30) {
        g.moveTo(x, y);
        g.lineTo(x, y + 13);
      }
      g.stroke();
    }
    g.restore();
    for (let x = first; x < W + span; x += span) {
      const cx = x + span / 2;
      g.lineWidth = 11;
      g.strokeStyle = mix(c.stone, c.lit, 0.25);
      g.beginPath();
      g.arc(cx, band + 78, span / 2 - 14, Math.PI * 1.02, Math.PI * 1.98);
      g.stroke();
      g.lineWidth = 1;
      g.strokeStyle = alpha(c.ink, 0.4);
      for (let a = Math.PI * 1.04; a < Math.PI * 1.98; a += 0.13) {
        g.beginPath();
        g.moveTo(cx + Math.cos(a) * (span / 2 - 19), band + 78 + Math.sin(a) * (span / 2 - 19));
        g.lineTo(cx + Math.cos(a) * (span / 2 - 9), band + 78 + Math.sin(a) * (span / 2 - 9));
        g.stroke();
      }
      g.lineWidth = 6;
      g.strokeStyle = alpha(c.ink, 0.34);
      g.beginPath();
      g.arc(cx, band + 78, span / 2 - 22, Math.PI * 1.02, Math.PI * 1.98);
      g.stroke();
    }
    // The parapet wall she walks beside.
    paint(g, "stone", (q) => {
      q.beginPath();
      q.rect(-6, y0 + 4, W + 12, 36);
    }, 0, y0 + 4, W, 36, { tone: mix(c.stone, c.stoneDark, 0.2), seed: 3, rim: 0.3 });
    g.lineWidth = 1.2;
    for (let i = 0; i < 3; i++) {
      const y = y0 + 9 + i * 10;
      for (let x = -20 + (i % 2) * 22; x < W; x += 44 + r() * 8) {
        g.strokeStyle = alpha(c.ink, 0.28);
        g.strokeRect(x, y, 44, 10);
        if (r() < 0.3) {
          g.fillStyle = alpha(r() < 0.5 ? c.lit : c.sage, 0.22);
          g.fillRect(x + 1, y + 1, 42, 8);
        }
      }
    }
    // Road flags, worn pale down the middle, with the parapet's shadow at the back.
    const v = g.createLinearGradient(0, road, 0, kerb);
    v.addColorStop(0, mix(c.stone, c.stoneDark, 0.7));
    v.addColorStop(0.3, mix(c.stone, c.stoneDark, 0.24));
    v.addColorStop(1, lighten(c.stone, 0.16));
    g.fillStyle = v;
    g.fillRect(0, road, W, kerb - road);
    g.strokeStyle = alpha(c.ink, 0.2);
    for (let y = road + 7, i = 0; y < kerb; y += 9 + i * 2, i++) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(W, y);
      for (let x = r() * 30; x < W; x += 34 + r() * 22) {
        g.moveTo(x, y);
        g.lineTo(x - 5, y + 10 + i * 2);
      }
      g.stroke();
    }
    for (let i = 0; i < 90; i++) {
      g.fillStyle = alpha(r() < 0.5 ? c.sage : "#fff6e0", 0.16 + r() * 0.2);
      g.beginPath();
      g.ellipse(r() * W, road + r() * (kerb - road), 2 + r() * 6, 1 + r() * 1.4, 0, 0, TAU);
      g.fill();
    }
    // Cap stones: the zero line of the whole sky.
    paint(g, "stone", (q) => {
      q.beginPath();
      q.rect(-6, y0 - 2, W + 12, 9);
    }, 0, y0 - 2, W, 9, { tone: lighten(c.stone, 0.16), seed: 21 });
    g.fillStyle = alpha(lighten(c.lit, 0.5), 0.85);
    g.fillRect(0, y0 - 2, W, 1.8);
    // The kerb: a smooth course that carries the post numbers.
    paint(g, "stone", (q) => rr(q, -8, kerb, W + 16, 27, 3), 0, kerb, W, 27, { tone: mix(c.stoneDark, c.ink, 0.45), seed: 33, rim: 0.7 });
  });
}

/** Dark pine tips out of focus, the plane nearest to us. */
export function nearLayer(W, c, side) {
  return bake.get(`near${side}${c.L}`, 170, 210, (g, w, h) =>
    defocus(g, w, h, 3, (q) => {
      const r = dice(side ? 41 : 19);
      q.fillStyle = c.near;
      for (const [x, y, s] of side ? [[150, 20, 1.25], [104, 84, 0.9], [66, 138, 0.62]] : [[14, 34, 1.2], [58, 104, 0.86], [96, 150, 0.6]]) {
        q.beginPath();
        q.moveTo(x, y);
        for (let i = 1; i < 9; i++) {
          q.lineTo(x + i * 6.4 * s + r() * 5, y + i * 23 * s);
          q.lineTo(x + i * 3.4 * s, y + i * 21 * s);
        }
        q.lineTo(x, h + 20);
        for (let i = 8; i > 0; i--) {
          q.lineTo(x - i * 3.4 * s, y + i * 21 * s);
          q.lineTo(x - i * 6.4 * s - r() * 5, y + i * 23 * s);
        }
        q.fill();
      }
    }),
  );
}

/** A loose cloud that drifts across the far sky. */
export function driftCloud(c, i) {
  return bake.get(`drift${i}x${c.L}`, 260, 74, (g) => puff(g, 130, 50, 170, 15, lighten(c.lit, 0.45), mix(c.lit, c.mid, 0.5), dice(9 + i * 5), 40));
}
/** The gorge cloud: a tower of cumulus. Lit crowns, teal undersides, a lumpy edge. */
export function bankCloud(w, h, c) {
  return bake.get(`bank${Math.round(w)}x${Math.round(h)}x${c.L}`, w, h, (g) => {
    const r = dice(63);
    const light = mix("#fffaf0", c.lit, 0.16 + c.L * 0.4);
    const dark = mix(light, c.shade, 0.46);
    const lump = (x, y, s) => {
      const q = g.createRadialGradient(x - s * 0.3, y - s * 0.4, s * 0.05, x, y, s);
      q.addColorStop(0, light);
      q.addColorStop(0.45, alpha(mix(light, dark, 0.1), 0.96));
      q.addColorStop(0.8, alpha(mix(light, dark, 0.36), 0.62));
      q.addColorStop(1, alpha(mix(light, dark, 0.5), 0));
      g.fillStyle = q;
      g.beginPath();
      g.arc(x, y, s, 0, TAU);
      g.fill();
    };
    // From the back and top to the front and bottom, so crowns overlap undersides.
    g.fillStyle = mix(light, dark, 0.3);
    rr(g, 34, 34, w - 68, h, 30);
    g.fill();
    const rows = Math.ceil(h / 34);
    for (let i = 0; i <= rows; i++) {
      const y = 40 + (i / rows) * (h - 30);
      const n = Math.max(3, Math.round(w / 46));
      for (let k = 0; k <= n; k++) {
        const s = 30 + r() * 24;
        const x = 40 + (k / n) * (w - 80) + (r() - 0.5) * 26;
        lump(x, y + (r() - 0.5) * 18 + (i === 0 ? Math.abs(k / n - 0.45) * 30 : 0), Math.min(s, x - 1, w - x - 1));
      }
    }
    const v = g.createLinearGradient(0, h * 0.5, 0, h);
    v.addColorStop(0, alpha(c.haze, 0));
    v.addColorStop(1, alpha(c.haze, 0.5));
    g.globalCompositeOperation = "source-atop";
    g.fillStyle = v;
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = "source-over";
  });
}
/** The cloud shelf: flat underneath, exactly at its height, and white above. */
export function shelfCloud(w, h, c) {
  return bake.get(`shelf${Math.round(w)}x${Math.round(h)}x${c.L}`, w, h, (g) => {
    const r = dice(8);
    const light = mix("#fffaf0", c.lit, 0.12);
    const dark = mix(light, c.shade, 0.26);
    const v = g.createLinearGradient(0, 0, 0, h);
    v.addColorStop(0, alpha(light, 0));
    v.addColorStop(0.55, alpha(light, 0.72));
    v.addColorStop(1, alpha(dark, 0.95));
    g.fillStyle = v;
    g.fillRect(0, 0, w, h);
    g.save();
    g.beginPath();
    g.rect(0, 0, w, h);
    g.clip();
    for (let i = 0; i < w / 9; i++) {
      const x = r() * w;
      const s = 14 + r() * 22;
      const y = h - s * (0.3 + r() * 1.3);
      const q = g.createRadialGradient(x - s * 0.4, y - s * 0.4, 1, x, y, s);
      q.addColorStop(0, alpha(light, 0.7));
      q.addColorStop(1, alpha(light, 0));
      g.fillStyle = q;
      g.beginPath();
      g.arc(x, y, s, 0, TAU);
      g.fill();
    }
    g.restore();
    g.fillStyle = alpha(darken(dark, 0.2), 0.8);
    g.fillRect(0, h - 2, w, 2);
  });
}
