// Fathom — Teo, the ship's diver: patched terracotta suit, copper helmet with a round
// window, eyes and eyebrows that do the acting, and a teacup that goes everywhere.
// Drawing only.

const TAU = Math.PI * 2;
function oval(g, x, y, rx, ry, fill) {
  g.fillStyle = fill;
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, TAU);
  g.fill();
}
function limb(g, ax, ay, bx, by, cx, cy, w, tone) {
  g.strokeStyle = "#10282f";
  g.lineCap = "round";
  g.lineJoin = "round";
  g.lineWidth = w + 3;
  g.beginPath();
  g.moveTo(ax, ay);
  g.quadraticCurveTo(bx, by, cx, cy);
  g.stroke();
  g.strokeStyle = tone;
  g.lineWidth = w;
  g.stroke();
}

/** Teo's face in a round window of radius r. mood: calm | glad | worry | gasp */
export function face(g, x, y, r, mood, t, lx = 0, ly = 0) {
  oval(g, x, y, r, r, "#08303a");
  g.save();
  g.beginPath();
  g.arc(x, y, r - 1, 0, TAU);
  g.clip();
  oval(g, x, y + r * 0.22, r * 0.86, r * 0.95, "#b97a4f");
  oval(g, x, y - r * 0.82, r * 0.9, r * 0.42, "#2b1710");
  const blink = t % 3.7 < 0.13 ? 0.12 : 1;
  for (const d of [-1, 1]) {
    oval(g, x + d * r * 0.36, y, r * 0.22, r * 0.26 * blink, "#fff6e4");
    oval(g, x + d * r * 0.36 + lx * r * 0.1, y + ly * r * 0.1, r * 0.11, r * 0.13 * blink, "#1d100b");
    const lift = mood === "gasp" ? -0.2 : mood === "glad" ? -0.1 : 0;
    const tilt = mood === "worry" ? -d * 0.16 : mood === "glad" ? d * 0.05 : 0;
    g.strokeStyle = "#2b1710";
    g.lineWidth = r * 0.11;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(x + d * r * 0.56, y - r * (0.36 - lift) - tilt * r);
    g.lineTo(x + d * r * 0.16, y - r * (0.36 - lift) + tilt * r);
    g.stroke();
  }
  g.strokeStyle = "#3a1c10";
  g.lineWidth = r * 0.1;
  g.beginPath();
  if (mood === "gasp") g.arc(x, y + r * 0.56, r * 0.15, 0, TAU);
  else if (mood === "worry") g.arc(x, y + r * 0.72, r * 0.24, Math.PI * 1.2, Math.PI * 1.8);
  else g.arc(x, y + r * 0.34, r * (mood === "glad" ? 0.32 : 0.24), Math.PI * 0.2, Math.PI * 0.8);
  g.stroke();
  g.restore();
  g.strokeStyle = "rgba(220,250,245,.55)";
  g.lineWidth = r * 0.1;
  g.beginPath();
  g.arc(x, y, r * 0.72, Math.PI * 1.08, Math.PI * 1.4);
  g.stroke();
}

export function teacup(g, x, y, t, calm) {
  g.fillStyle = "#f4ecd8";
  g.strokeStyle = "#10282f";
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(x - 7, y - 6);
  g.lineTo(x + 7, y - 6);
  g.quadraticCurveTo(x + 6, y + 6, x, y + 6);
  g.quadraticCurveTo(x - 6, y + 6, x - 7, y - 6);
  g.fill();
  g.stroke();
  g.beginPath();
  g.arc(x + 8, y - 1, 3.4, -1.4, 1.6);
  g.stroke();
  g.fillStyle = "#c98a1f";
  g.fillRect(x - 5.5, y - 3, 11, 2);
  if (calm) return;
  g.strokeStyle = "rgba(255,250,235,.55)";
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(x - 2, y - 9);
  g.quadraticCurveTo(x - 6 + Math.sin(t * 2) * 3, y - 15, x - 1, y - 20);
  g.stroke();
}

/**
 * Teo standing on (x, y), about 100 units tall at scale 1.
 * @param {{ t: number, mood?: string, face?: number, walk?: number, calm?: boolean, look?: number[], cup?: boolean }} o
 */
export function drawTeo(g, x, y, scale, o) {
  const { t, mood = "calm", calm = false, walk = 0, cup = true } = o;
  const dir = o.face < 0 ? -1 : 1;
  const step = walk && !calm ? Math.sin(t * 11) : 0;
  const breathe = calm ? 0 : Math.sin(t * 2.1) * 1.1;
  g.save();
  g.translate(x, y);
  g.scale(scale, scale);
  oval(g, 0, 0, 30, 6, "rgba(2,16,20,.35)");
  for (const d of [-1, 1]) {
    const lift = Math.max(0, step * d) * 7;
    limb(g, d * 9, -34, d * 11 + step * d * 4, -20, d * 12 + step * d * 8, -6 - lift, 11, d < 0 ? "#a84f31" : "#c9643f");
    oval(g, d * 13 + step * d * 8 + dir * 3, -4 - lift, 10, 6, "#3b2a20");
  }
  // Barrel body, patched, with a copper collar and a lead belt.
  const by = -52 + breathe * 0.6;
  oval(g, 0, by, 22, 25, "#10282f");
  oval(g, 0, by, 20.5, 23.5, "#cd6a43");
  oval(g, 5, by + 4, 13, 17, "#b65a38");
  g.fillStyle = "#f2b84b";
  g.save();
  g.translate(-10, by - 2);
  g.rotate(-0.18);
  g.fillRect(-6, -5, 11, 10);
  g.strokeStyle = "#7a3c22";
  g.setLineDash([2, 2]);
  g.lineWidth = 1;
  g.strokeRect(-4.5, -3.5, 8, 7);
  g.setLineDash([]);
  g.restore();
  g.fillStyle = "#33424a";
  g.fillRect(-19, by + 12, 38, 7);
  g.fillStyle = "#e6b455";
  g.fillRect(-4, by + 11, 8, 9);
  const up = mood === "glad" ? 1 : 0;
  // Far arm, then the near arm with the cup.
  limb(g, -dir * 17, by - 8, -dir * 33, by + (up ? -22 : 4) + step * 3, -dir * (25 + up * 6), by + (up ? -36 : 17), 9, "#a84f31");
  oval(g, -dir * (25 + up * 6), by + (up ? -36 : 17), 5.5, 5.5, "#e4c49a");
  const hx = dir * 27;
  const hy = by + (cup ? 2 : 16) + (mood === "gasp" ? 8 : 0);
  limb(g, dir * 17, by - 8, dir * 32, by + 8, hx, hy, 9, "#cd6a43");
  oval(g, hx, hy, 5.5, 5.5, "#e4c49a");
  if (cup) teacup(g, hx + dir * 3, hy - 7, t, calm);
  // The helmet.
  const hy2 = by - 40 + breathe;
  oval(g, 0, by - 19, 18, 7, "#7d4b25");
  oval(g, 0, by - 20, 16, 5.5, "#d0894a");
  oval(g, 0, hy2, 25, 24, "#10282f");
  oval(g, 0, hy2, 23.5, 22.5, "#b8713a");
  oval(g, -5, hy2 - 6, 16, 14, "#d99452");
  oval(g, -10, hy2 - 12, 5, 3.5, "#f6d29a");
  oval(g, dir * 3, hy2 + 1, 17, 17, "#7d4b25");
  face(g, dir * 3, hy2 + 1, 14.5, mood, t, o.look?.[0] ?? dir * 0.7, o.look?.[1] ?? 0);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.3;
    oval(g, dir * 3 + Math.cos(a) * 16, hy2 + 1 + Math.sin(a) * 16, 1.5, 1.5, "#f6d29a");
  }
  oval(g, -dir * 20, hy2 + 2, 6, 8, "#8a552b");
  g.restore();
}
