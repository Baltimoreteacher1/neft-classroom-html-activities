// Power Plant — the harbor at golden hour, painted once and copied every frame.

import { defocus } from "../../runtime/light.js";
import { dice, mix, paint, rivet, rr } from "../../runtime/materials.js";

const TAU = Math.PI * 2;

function cloud(g, x, y, w, r) {
  for (let i = 0; i < 9; i++) {
    const k = i / 8;
    g.beginPath();
    g.ellipse(x + w * k, y - Math.sin(k * Math.PI) * w * 0.07 + r() * 5, w * (0.1 + r() * 0.07), w * (0.03 + 0.05 * Math.sin(k * Math.PI)), 0, 0, TAU);
    g.fill();
  }
}
function ridge(g, w, base, top, seed, tone, foot) {
  const r = dice(seed);
  const a = r() * 6;
  g.fillStyle = tone;
  g.beginPath();
  g.moveTo(0, foot);
  for (let x = 0; x <= w; x += 8) g.lineTo(x, base - (top * (Math.sin(x / 97 + a) + Math.sin(x / 41 + a * 2) * 0.35 + 1.3)) / 2.6);
  g.lineTo(w, foot);
  g.fill();
}
function bush(g, x, y, s, tone, r) {
  for (let i = 0; i < 6; i++) {
    g.fillStyle = mix(tone, i < 3 ? "#1d3b2f" : "#f3d487", i < 3 ? 0.35 : 0.1 + r() * 0.2);
    g.beginPath();
    g.arc(x + (r() - 0.5) * s * 1.6, y - r() * s * 0.7, s * (0.35 + r() * 0.25), 0, TAU);
    g.fill();
  }
}
function cypress(g, x, y, h) {
  const c = g.createLinearGradient(x - h * 0.12, 0, x + h * 0.12, 0);
  c.addColorStop(0, "#6f9560");
  c.addColorStop(1, "#24483a");
  g.fillStyle = c;
  g.beginPath();
  g.moveTo(x, y - h);
  g.quadraticCurveTo(x + h * 0.2, y - h * 0.3, x + h * 0.08, y);
  g.lineTo(x - h * 0.08, y);
  g.quadraticCurveTo(x - h * 0.2, y - h * 0.3, x, y - h);
  g.fill();
}

/** Sky, sea, hill, lighthouse and terrace: everything that never moves. */
export function backdrop(g, l) {
  const { W, H, wide, horizon: hz } = l;
  const r = dice(11);
  const sky = g.createLinearGradient(0, 0, 0, hz);
  for (const [k, c] of [[0, "#2f7f8c"], [0.4, "#74ad9f"], [0.72, "#f0cf8e"], [1, "#ffbf6b"]]) sky.addColorStop(k, c);
  g.fillStyle = sky;
  g.fillRect(0, 0, W, hz + 2);
  const sx = wide ? 505 : W * 0.24;
  const sy = hz - 20;
  const sun = g.createRadialGradient(sx, sy, 4, sx, sy, wide ? 260 : 200);
  sun.addColorStop(0, "rgba(255,246,206,1)");
  sun.addColorStop(0.1, "rgba(255,226,150,.85)");
  sun.addColorStop(1, "rgba(255,200,110,0)");
  g.fillStyle = sun;
  g.fillRect(0, 0, W, hz);
  g.fillStyle = "#fff6d2";
  g.beginPath();
  g.arc(sx, sy, 25, 0, TAU);
  g.fill();
  defocus(g, W, hz, 2.5, (c) => {
    for (const [x, y, w, tone] of [[180, 98, 190, "rgba(255,236,196,.8)"], [430, 66, 150, "rgba(255,232,190,.6)"], [330, 172, 170, "rgba(255,214,150,.75)"], [600, 128, 210, "rgba(255,226,170,.7)"], [20, 150, 130, "rgba(255,226,170,.6)"]]) {
      c.fillStyle = tone;
      cloud(c, (x * W) / 960, y, w, r);
    }
  });
  ridge(g, W, hz, 54, 3, "#b7b184", hz + 2);
  ridge(g, W, hz, 30, 8, "#7f9f84", hz + 2);
  const sea = g.createLinearGradient(0, hz, 0, l.deck + 30);
  for (const [k, c] of [[0, "#f2c987"], [0.12, "#a9b993"], [0.45, "#4b979a"], [1, "#1f6b78"]]) sea.addColorStop(k, c);
  g.fillStyle = sea;
  g.fillRect(0, hz, W, H - hz);
  for (let i = 0; i < 230; i++) {
    const k = r() ** 1.5;
    const y = hz + 3 + k * (l.deck - hz);
    const near = r() < 0.55;
    const x = near ? sx + (r() - 0.5) * (50 + k * 240) : r() * W;
    g.fillStyle = near ? `rgba(255,232,170,${0.65 - k * 0.35})` : "rgba(255,246,214,.16)";
    g.fillRect(x, y, 8 + k * 34 * r(), 1 + k * 1.6);
  }
  hill(g, l, r);
  if (wide) headland(g, l, r);
  terrace(g, l, r);
  if (!wide) lantern(g, l.lamp.x, l.lamp.y);
}

function hill(g, l, r) {
  const t = l.town;
  const { W, wide } = l;
  const foot = wide ? 440 : 286;
  const top = wide ? 74 : 72;
  const x0 = wide ? t.x - 74 : -20;
  const x1 = W + 20;
  g.save();
  g.beginPath();
  g.moveTo(x0, foot);
  g.bezierCurveTo(x0 + 40, foot - 60, x0 + (wide ? 34 : 10), top + 70, x0 + (wide ? 120 : 90), top + 24);
  g.bezierCurveTo(x0 + 190, top - 22, x1 - 120, top - 14, x1, top + 34);
  g.lineTo(x1, foot);
  g.closePath();
  const c = g.createLinearGradient(x0, top, x1, foot);
  c.addColorStop(0, "#c2bd7c");
  c.addColorStop(0.4, "#7fa06b");
  c.addColorStop(1, "#46765c");
  g.fillStyle = c;
  g.fill();
  g.clip();
  // Terraces with low walls, and what grows on them.
  for (let y = top + 30; y < foot; y += 34) {
    g.fillStyle = "rgba(255,240,196,.28)";
    g.fillRect(x0, y, x1 - x0, 3);
    g.fillStyle = "rgba(24,58,46,.22)";
    g.fillRect(x0, y + 3, x1 - x0, 5);
    for (let x = x0 + 10; x < x1; x += 26 + r() * 40) r() < 0.3 ? cypress(g, x, y + 2, 26 + r() * 16) : bush(g, x, y + 1, 9 + r() * 8, "#6d9458", r);
  }
  g.restore();
  // The quay.
  const q = wide ? 418 - l.up : 274;
  paint(g, "stone", (c2) => rr(c2, x0 - 6, q, x1 - x0 + 12, wide ? 26 : 18, 4), x0 - 6, q, x1 - x0 + 12, wide ? 26 : 18, { tone: "#d2b583", drop: 3 });
}

function headland(g, l, r) {
  const { x, y } = l.lamp;
  const d = l.deck;
  g.fillStyle = "#5d6f58";
  g.beginPath();
  g.moveTo(-10, d + 20);
  g.lineTo(-10, 318);
  g.quadraticCurveTo(50, 306, 92, 330);
  g.quadraticCurveTo(170, 336, 196, d + 20);
  g.fill();
  const c = g.createLinearGradient(0, 312, 0, d);
  c.addColorStop(0, "#b9b872");
  c.addColorStop(0.3, "#7f9a62");
  c.addColorStop(1, "#5c5a44");
  g.fillStyle = c;
  g.fill();
  for (let i = 0; i < 9; i++) bush(g, 4 + i * 20, 336 + r() * 34, 10 + r() * 7, "#6d9458", r);
  // The tower, lit from the left like everything else.
  const tone = (k) => (k % 2 ? "#d9734e" : "#fbf0d6");
  const y0 = y + 34;
  const n = 5;
  const h = (d + 4 - y0) / n;
  for (let i = 0; i < n; i++) {
    const a = 25 + i * 3.4;
    const b = 25 + (i + 1) * 3.4;
    paint(g, "plaster", (q) => {
      q.beginPath();
      q.moveTo(x - a, y0 + i * h);
      q.lineTo(x + a, y0 + i * h);
      q.lineTo(x + b, y0 + (i + 1) * h + 1);
      q.lineTo(x - b, y0 + (i + 1) * h + 1);
      q.closePath();
    }, x - b, y0 + i * h, b * 2, h, { tone: tone(i), rim: 0.3 });
  }
  const shade = g.createLinearGradient(x - 40, 0, x + 40, 0);
  shade.addColorStop(0, "rgba(255,236,190,.35)");
  shade.addColorStop(0.45, "rgba(255,236,190,0)");
  shade.addColorStop(1, "rgba(14,48,58,.42)");
  g.fillStyle = shade;
  g.beginPath();
  g.moveTo(x - 25, y0);
  g.lineTo(x + 25, y0);
  g.lineTo(x + 42, d + 4);
  g.lineTo(x - 42, d + 4);
  g.fill();
  for (const [wx, wy] of [[x - 3, y0 + 28], [x + 4, y0 + 78]]) {
    paint(g, "glass", (q) => rr(q, wx - 6, wy, 12, 18, 6), wx - 6, wy, 12, 18, { tone: "#1f4e5c" });
    g.fillStyle = "#1c4654";
    rr(g, wx - 5, wy + 1, 10, 16, 5);
    g.fill();
  }
  lantern(g, x, y);
}
/** The lamp room: gallery, glass and dome. The beam leaves through its right side. */
function lantern(g, x, y) {
  paint(g, "brass", (q) => rr(q, x - 38, y + 26, 76, 10, 4), x - 38, y + 26, 76, 10, { tone: "#d5a14a", drop: 3 });
  g.strokeStyle = "#7a5526";
  g.lineWidth = 2;
  for (let i = -3; i <= 3; i++) {
    g.beginPath();
    g.moveTo(x + i * 11.500, y + 26);
    g.lineTo(x + i * 11.500, y + 12);
    g.stroke();
  }
  g.fillStyle = "rgba(255,236,176,.75)";
  rr(g, x - 23, y - 26, 46, 52, 4);
  g.fill();
  paint(g, "glass", (q) => rr(q, x - 23, y - 26, 46, 52, 4), x - 23, y - 26, 46, 52, { tone: "#8fd0c8" });
  g.strokeStyle = "#8a5f28";
  g.lineWidth = 3;
  for (const d of [-23, -8, 8, 23]) {
    g.beginPath();
    g.moveTo(x + d, y - 26);
    g.lineTo(x + d, y + 26);
    g.stroke();
  }
  paint(g, "copper", (q) => {
    q.beginPath();
    q.moveTo(x - 31, y - 25);
    q.quadraticCurveTo(x - 24, y - 54, x, y - 58);
    q.quadraticCurveTo(x + 24, y - 54, x + 31, y - 25);
    q.closePath();
  }, x - 31, y - 58, 62, 33, { tone: "#2d8f8c", drop: 2 });
  g.fillStyle = "#f2c76a";
  g.beginPath();
  g.arc(x, y - 62, 5, 0, TAU);
  g.fill();
}

function terrace(g, l, r) {
  const { W, H, deck: d } = l;
  paint(g, "stone", (q) => {
    q.beginPath();
    q.rect(-6, d, W + 12, H - d + 10);
  }, -6, d, W + 12, H - d + 10, { tone: "#c79f6c", rim: 0.2 });
  // Courses of warm stone.
  for (let y = d + 16, row = 0; y < H; y += 27, row++)
    for (let x = -40 + (row % 2) * 34; x < W; x += 68) {
      g.fillStyle = mix("#d3ac77", r() < 0.5 ? "#a87a4c" : "#ecd09c", r() * 0.45);
      rr(g, x + 1.5, y + 1.5, 65, 24, 4);
      g.fill();
      g.fillStyle = "rgba(255,244,210,.3)";
      g.fillRect(x + 5, y + 2.5, 56, 1.5);
      g.fillStyle = "rgba(70,40,18,.28)";
      g.fillRect(x + 4, y + 23, 60, 2);
    }
  paint(g, "stone", (q) => rr(q, -8, d - 6, W + 16, 20, 5), -8, d - 6, W + 16, 20, { tone: "#ecd2a0", drop: 5 });
  const s = g.createLinearGradient(0, d, 0, H);
  s.addColorStop(0, "rgba(60,32,14,0)");
  s.addColorStop(1, "rgba(60,32,14,.4)");
  g.fillStyle = s;
  g.fillRect(0, d + 14, W, H - d);
}

// ---------- the town ----------
const WALLS = ["#fbeccb", "#f0b77c", "#f6d58e", "#e08f68", "#cfe0c0", "#fdf3dc", "#8fc2b5", "#f3c49a"];
const ROOFS = ["#c9603d", "#b9512f", "#d9784c"];
/** Half of a window's opening: all of the town's drawings and hit tests agree on it. */
export const pane = (t) => ({ w: Math.min(t.cw * 0.58, t.ch * 0.62, 38), h: Math.min(t.ch * 0.56, t.cw * 0.95, 50) });

/** state 0: shutters closed, 1: open and dark, 2: lit. Margin of 20 all round. */
export function townLayer(g, t, state) {
  const r = dice(t.n * 3 + 5);
  const per = 5;
  const p = pane(t);
  g.translate(20, 20);
  // Small windows share a house: up to three floors under one roof.
  const tall = t.ch > 40 ? 1 : 3;
  if (state < 2)
    for (let low = Math.floor((t.rows - 1) / tall) * tall; low >= 0; low -= tall)
      for (let c = 0; c < t.cols; c += per) {
        let floors = 0;
        let many = 0;
        for (let f = 0; f < tall; f++) {
          const m = Math.min(per, t.n - (low + f) * t.cols - c);
          if (m > 0) floors++;
          many = Math.max(many, m);
        }
        if (!floors) continue;
        const x = c * t.cw + 1.5;
        const w = many * t.cw - 3;
        const h = floors * t.ch;
        const y = t.h - low * t.ch - h;
        const roof = Math.max(7, t.ch * 0.2);
        const jut = r() * 3;
        const no = low / tall + c / per;
        paint(g, "plaster", (q) => rr(q, x, y + roof * 0.7 - jut, w, h - roof * 0.7 + jut, 2), x, y + roof * 0.7, w, h - roof * 0.7, { tone: WALLS[(no * 3 + (c / per) * 2 + t.n) % WALLS.length], rim: 0.35 });
        paint(g, "copper", (q) => {
          q.beginPath();
          q.moveTo(x - 3, y + roof - jut);
          q.lineTo(x + roof * 0.7, y - jut);
          q.lineTo(x + w - roof * 0.7, y - jut);
          q.lineTo(x + w + 3, y + roof - jut);
          q.closePath();
        }, x - 3, y - jut, w + 6, roof, { tone: ROOFS[no % 3], rim: 0.6, drop: 1.5 });
      }
  for (let i = 0; i < t.n; i++) {
    const x = ((i % t.cols) + 0.5) * t.cw;
    const y = t.h - (Math.floor(i / t.cols) + 0.4) * t.ch;
    casement(g, x, y, p.w, p.h, state);
  }
}
function casement(g, x, y, w, h, state) {
  const top = (k) => {
    g.beginPath();
    g.moveTo(x - w / 2 - k, y + h / 2 + k);
    g.lineTo(x - w / 2 - k, y - h * 0.2);
    g.quadraticCurveTo(x - w / 2 - k, y - h / 2 - k, x, y - h / 2 - k);
    g.quadraticCurveTo(x + w / 2 + k, y - h / 2 - k, x + w / 2 + k, y - h * 0.2);
    g.lineTo(x + w / 2 + k, y + h / 2 + k);
    g.closePath();
  };
  if (state === 2) {
    const R = Math.max(w, h) * 1.05;
    const c = g.createRadialGradient(x, y, 1, x, y, R);
    c.addColorStop(0, "rgba(255,214,110,.75)");
    c.addColorStop(1, "rgba(255,190,80,0)");
    g.fillStyle = c;
    g.fillRect(x - R, y - R, R * 2, R * 2);
  }
  g.fillStyle = state === 2 ? "#fff3cf" : "#fff8e6";
  top(Math.max(1, w * 0.09));
  g.fill();
  const c = g.createLinearGradient(x, y - h / 2, x, y + h / 2);
  c.addColorStop(0, state === 2 ? "#fff6c4" : state ? "#0c303d" : "#d79a55");
  c.addColorStop(1, state === 2 ? "#ffb93f" : state ? "#174b5a" : "#a4652f");
  g.fillStyle = c;
  top(0);
  g.fill();
  g.strokeStyle = state === 2 ? "rgba(150,84,18,.55)" : state ? "rgba(180,220,214,.4)" : "rgba(84,42,14,.6)";
  g.lineWidth = Math.max(0.8, w * 0.05);
  g.beginPath();
  g.moveTo(x, y - h / 2);
  g.lineTo(x, y + h / 2);
  if (state) {
    g.moveTo(x - w / 2, y);
    g.lineTo(x + w / 2, y);
  } else
    for (let k = 1; k < 4; k++) {
      g.moveTo(x - w / 2, y - h * 0.3 + (h * 0.8 * k) / 4);
      g.lineTo(x + w / 2, y - h * 0.3 + (h * 0.8 * k) / 4);
    }
  g.stroke();
}

// ---------- small things ----------
export function boat(g, lit) {
  g.translate(30, 44);
  paint(g, "wood", (q) => {
    q.beginPath();
    q.moveTo(-24, -4);
    q.quadraticCurveTo(0, 2, 25, -7);
    q.quadraticCurveTo(18, 10, 0, 10);
    q.quadraticCurveTo(-18, 10, -24, -4);
  }, -24, -7, 49, 17, { tone: lit ? "#d9734e" : "#a87446" });
  g.strokeStyle = "#5a3a20";
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(0, -40);
  g.stroke();
  paint(g, "cloth", (q) => {
    q.beginPath();
    q.moveTo(2, -39);
    q.quadraticCurveTo(24, -20, 21, -8);
    q.lineTo(2, -5);
    q.closePath();
  }, 2, -39, 22, 34, { tone: lit ? "#fff0c8" : "#eadcb4" });
  if (!lit) return;
  const c = g.createRadialGradient(-8, -14, 1, -8, -14, 18);
  c.addColorStop(0, "rgba(255,226,140,1)");
  c.addColorStop(1, "rgba(255,200,90,0)");
  g.fillStyle = c;
  g.fillRect(-28, -34, 40, 40);
}
export function brassTrack(g, w, h) {
  paint(g, "brass", (q) => rr(q, 2, 2, w - 4, h - 4, 5), 2, 2, w - 4, h - 4, { tone: "#d5a14a", drop: 3 });
  for (let x = 12; x < w - 6; x += 44) rivet(g, x, h / 2, 2.4, "#ffe2a0");
}
