// Borrowed Wind — Bruma, a round bird who cannot fly, and the birds who can. Everyone is
// drawn in feet: (0, 0) is between the feet, y up is negative, so they are always to scale.

const TAU = Math.PI * 2;
const DEEP = "#0e2b3a";
const CREAM = "#fbf1d9";
const CORAL = "#e2744a";
/** Bruma first, then kin: [light, mid, dark, scarf, scarf stitching]. */
const COATS = [["#5c95a0", "#2f6474", DEEP, "#c9522f", "#f0a27c"], ["#b9a07a", "#8a6a48", "#4a3324", "#1f8f8c", "#a8dccf"], ["#93b0a4", "#5c7f76", "#294640", "#e0a53a", "#fbe3a8"], ["#8fa3a8", "#566f78", "#24363e", "#d9734e", "#fbd9c2"]];
const grads = new WeakMap();
function coats(ctx, kin) {
  if (!grads.has(ctx)) grads.set(ctx, []);
  const all = grads.get(ctx);
  let c = all[kin];
  if (c) return c;
  const [light, mid, dark, scarf, stitch] = COATS[kin];
  const back = ctx.createRadialGradient(-0.6, -2.5, 0.2, 0, -1.8, 2.1);
  back.addColorStop(0, light);
  back.addColorStop(0.35, mid);
  back.addColorStop(1, dark);
  const belly = ctx.createRadialGradient(-0.35, -1.9, 0.1, 0, -1.5, 1.3);
  belly.addColorStop(0, "#fffaf0");
  belly.addColorStop(0.7, "#f6e4c0");
  belly.addColorStop(1, "#d8b98a");
  c = all[kin] = { back, belly, mid, dark, scarf, stitch };
  return c;
}
const oval = (g, x, y, a, b, r = 0) => {
  g.beginPath();
  g.ellipse(x, y, a, b, r, 0, TAU);
};

/**
 * @param {{pose: string, t: number, tilt?: number, calm?: boolean, look?: number, mood?: string, wet?: number, kin?: number, plumes?: number, lines?: number[][]}} o
 *   pose: stand | hang | fly | cheer | sulk ; lines: where the rigging ends, in feet
 */
export function bruma(g, u, o) {
  const t = o.calm ? 0 : o.t;
  const air = o.pose === "hang" || o.pose === "fly";
  const breathe = Math.sin(t * 2.4) * 0.025;
  const hop = o.pose === "cheer" && !o.calm ? Math.abs(Math.sin(t * 7)) * 0.5 : 0;
  g.save();
  g.scale(u, u);
  const c = coats(g, o.kin || 0);
  g.translate(0, -hop);
  if (air) {
    g.translate(0, -2.6);
    g.rotate((o.tilt || 0) + Math.sin(t * 1.9) * 0.05);
    g.translate(0, 2.6);
  }
  const wet = o.wet || 0;
  const fat = 1 + wet * 0.17 + (o.pose === "sulk" ? 0.05 : 0);
  // Legs: they paddle in the air.
  g.lineCap = "round";
  for (const s of [-1, 1]) {
    const k = air ? Math.sin(t * 6 + s) * 0.22 : 0;
    const [x, y] = air ? [s * 0.5 + k, 0.16 + Math.abs(k) * 0.3] : [s * 0.55, 0 + hop];
    g.strokeStyle = "#b4522d";
    g.lineWidth = 0.2;
    g.beginPath();
    g.moveTo(s * 0.45, -0.7);
    g.lineTo(x, y - 0.1);
    g.stroke();
    g.fillStyle = CORAL;
    oval(g, x + 0.14, y - 0.07, 0.4, 0.13, air ? 0.4 : 0);
    g.fill();
  }
  // Tail tuft.
  g.fillStyle = c.dark;
  g.beginPath();
  g.moveTo(-1.2, -1.1);
  g.quadraticCurveTo(-2.1, -1.2, -2, -1.9);
  g.quadraticCurveTo(-1.6, -1.6, -1.2, -1.9);
  g.fill();
  // The body: nearly a ball.
  g.fillStyle = c.back;
  oval(g, 0, -1.82, 1.52 * fat, 1.62 + breathe);
  g.fill();
  if (wet > 0.05) {
    g.strokeStyle = c.mid;
    g.lineWidth = 0.12;
    for (let i = 0; i < 15; i++) {
      const a = (i / 15) * TAU;
      g.beginPath();
      g.moveTo(Math.cos(a) * 1.45 * fat, -1.82 + Math.sin(a) * 1.55);
      g.lineTo(Math.cos(a + 0.12) * (1.45 * fat + 0.34 * wet), -1.82 + Math.sin(a + 0.12) * (1.55 + 0.34 * wet));
      g.stroke();
    }
  }
  g.fillStyle = c.belly;
  oval(g, 0.28, -1.5, 1.06 * fat, 1.14 + breathe);
  g.fill();
  // The face patch, eyes, beak.
  g.fillStyle = CREAM;
  oval(g, 0.02, -2.5, 0.56, 0.52);
  g.fill();
  oval(g, 0.86, -2.5, 0.5, 0.5);
  g.fill();
  const look = o.look ?? 0.06;
  const up = air || o.pose === "cheer" ? -0.07 : 0.02;
  const blink = !o.calm && t % 3.7 < 0.12;
  for (const x of [0.12, 0.86]) {
    if (blink || o.mood === "worried" || o.mood === "glad") {
      g.strokeStyle = "#0d2330";
      g.lineWidth = 0.11;
      g.beginPath();
      if (o.mood === "glad") g.arc(x, -2.46, 0.17, Math.PI, 0);
      else {
        g.moveTo(x - 0.17, -2.5 + (x < 0.5 ? 0.06 : -0.06));
        g.lineTo(x + 0.17, -2.5 + (x < 0.5 ? -0.06 : 0.06));
      }
      g.stroke();
    } else {
      g.fillStyle = "#0d2330";
      oval(g, x + look, -2.5 + up, 0.175, 0.21);
      g.fill();
      g.fillStyle = "#fff";
      oval(g, x + look - 0.06, -2.57 + up, 0.065, 0.07);
      g.fill();
    }
  }
  g.fillStyle = CORAL;
  g.beginPath();
  g.moveTo(0.32, -2.34);
  g.quadraticCurveTo(0.7, -2.5, 1.16, -2.18);
  g.quadraticCurveTo(0.8, -1.98, 0.36, -2.08);
  g.fill();
  g.strokeStyle = "#7d3018";
  g.lineWidth = 0.05;
  g.beginPath();
  g.moveTo(0.36, -2.2);
  g.quadraticCurveTo(0.7, -2.24, 1.12, -2.18);
  g.stroke();
  // A crest that never lies flat.
  g.strokeStyle = c.dark;
  g.lineWidth = 0.13;
  for (let i = 0; i < 3; i++) {
    const a = -0.5 + i * 0.35 + Math.sin(t * 3 + i) * 0.06 + (air ? -0.25 : 0);
    g.beginPath();
    g.moveTo(-0.1, -3.36);
    g.quadraticCurveTo(-0.1 + a * 0.3, -3.66, -0.1 + a, -3.78 - (i === 1 ? 0.16 : 0));
    g.stroke();
  }
  // The scarf, with every feather Bruma has caught tucked in it.
  g.strokeStyle = c.scarf;
  g.lineWidth = 0.34;
  g.beginPath();
  g.moveTo(-1.2, -2.16);
  g.quadraticCurveTo(0, -1.5, 1.22, -1.94);
  g.stroke();
  const flap = Math.sin(t * (air ? 8 : 2.5)) * 0.14;
  g.lineWidth = 0.3;
  g.beginPath();
  g.moveTo(-1.18, -2.1);
  g.quadraticCurveTo(-1.8, -2.1 + flap, air ? -2.6 : -1.75, air ? -2.2 - flap : -1.3 + flap * 0.4);
  g.stroke();
  g.strokeStyle = c.stitch;
  g.lineWidth = 0.05;
  g.setLineDash([0.14, 0.12]);
  g.beginPath();
  g.moveTo(-1.2, -2.16);
  g.quadraticCurveTo(0, -1.5, 1.22, -1.94);
  g.stroke();
  g.setLineDash([]);
  const n = Math.min(6, Math.ceil((o.plumes || 0) / 4));
  for (let i = 0; i < n; i++) {
    g.save();
    g.translate(-0.95 + i * 0.36, -1.94 + Math.sin(((i + 0.5) / 6) * Math.PI) * 0.18);
    g.rotate(-0.5 + i * 0.14);
    g.scale(0.4, 0.4);
    plume(g, i);
    g.restore();
  }
  // Wings: small, and very busy.
  for (const s of [-1, 1]) {
    const flapW = air ? Math.sin(t * (o.pose === "fly" ? 5 : 9) + s * 0.4) * 0.16 : 0;
    const a = air ? 2.45 + flapW : o.pose === "cheer" ? 2.3 + Math.sin(t * 14) * 0.3 : o.pose === "sulk" ? 0.1 : 0.32 + Math.sin(t * 2.4) * 0.04;
    g.save();
    g.translate(s * 1.28 * fat, -2.02);
    g.rotate(-s * a);
    g.fillStyle = s < 0 ? c.mid : c.dark;
    g.beginPath();
    g.moveTo(-0.3, -0.1);
    g.quadraticCurveTo(-0.44, 0.9, 0, 1.45);
    g.quadraticCurveTo(0.44, 0.9, 0.3, -0.1);
    g.fill();
    g.strokeStyle = "rgba(251,241,217,.45)";
    g.lineWidth = 0.05;
    g.beginPath();
    g.moveTo(-0.1, 0.5);
    g.lineTo(0, 1.15);
    g.moveTo(0.13, 0.45);
    g.lineTo(0.08, 1.05);
    g.stroke();
    g.restore();
  }
  // Sun on the left shoulder.
  g.strokeStyle = "rgba(255,236,190,.8)";
  g.lineWidth = 0.09;
  g.beginPath();
  g.arc(0, -1.82, 1.5 * fat, Math.PI * 1.04, Math.PI * 1.42);
  g.stroke();
  // Drops while wet.
  if (wet > 0.1 && !o.calm)
    for (let i = 0; i < 6; i++) {
      const k = (t * 1.3 + i * 0.37) % 1;
      g.fillStyle = `rgba(190,232,230,${0.9 - k * 0.6})`;
      oval(g, -1.4 + i * 0.56, -1 + k * k * 1.1, 0.07, 0.13);
      g.fill();
    }
  g.restore();
}

/** A feather, about two feet long before scaling. */
export function plume(g, k = 0) {
  g.fillStyle = ["#fbf1d9", "#f0c268", "#8fc7b6", "#f0a27c", "#e9f0df", "#e2744a"][k % 6];
  g.beginPath();
  g.moveTo(0, 0.9);
  g.quadraticCurveTo(-0.55, 0.1, -0.1, -1);
  g.quadraticCurveTo(0.6, -0.4, 0, 0.9);
  g.fill();
  g.strokeStyle = "rgba(70,40,20,.65)";
  g.lineWidth = 0.08;
  g.beginPath();
  g.moveTo(0, 1.15);
  g.quadraticCurveTo(-0.05, 0, 0, -0.85);
  g.stroke();
}

/** Tib and the other gulls. `fly`: wings out. */
export function gull(g, u, o) {
  const t = o.calm ? 0 : o.t;
  g.save();
  g.scale(u * (o.k || 1), u * (o.k || 1));
  if (o.fly) {
    const w = Math.sin(t * 5 + (o.seed || 0)) * 0.5;
    g.strokeStyle = "#cfdcd3";
    g.lineWidth = 0.34;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(-1.9, -0.9 - w);
    g.quadraticCurveTo(-0.9, -1.5 - w * 0.4, 0, -0.8);
    g.quadraticCurveTo(0.8, -1.5 - w * 0.4, 1.8, -1 - w);
    g.stroke();
    g.fillStyle = "#17394a";
    for (const [x, y] of [[-1.95, -0.88 - w], [1.85, -0.98 - w]]) {
      oval(g, x, y, 0.22, 0.14);
      g.fill();
    }
  } else {
    g.strokeStyle = "#d98a35";
    g.lineWidth = 0.09;
    g.beginPath();
    g.moveTo(-0.1, 0);
    g.lineTo(-0.1, -0.5);
    g.moveTo(0.16, 0);
    g.lineTo(0.16, -0.5);
    g.stroke();
  }
  const y = o.fly ? -0.7 : -0.85;
  g.fillStyle = "#fffaf0";
  oval(g, 0, y, 0.75, 0.44, o.fly ? 0 : -0.16);
  g.fill();
  if (!o.fly) {
    g.fillStyle = "#93aeae";
    g.beginPath();
    g.moveTo(0.35, y - 0.24);
    g.quadraticCurveTo(-0.4, y - 0.36, -1.15, y + 0.2);
    g.quadraticCurveTo(-0.2, y + 0.42, 0.35, y - 0.24);
    g.fill();
  }
  g.fillStyle = "#fffaf0";
  oval(g, 0.62, y - 0.42, 0.32, 0.3);
  g.fill();
  g.fillStyle = "#eda03c";
  g.beginPath();
  g.moveTo(0.88, y - 0.5);
  g.lineTo(1.36, y - 0.34);
  g.lineTo(0.88, y - 0.28);
  g.fill();
  g.fillStyle = "#0d2330";
  oval(g, 0.7, y - 0.47, 0.06, 0.07);
  g.fill();
  if (o.tib) {
    // Tib's spectacles and cap.
    g.strokeStyle = "#8a5316";
    g.lineWidth = 0.05;
    oval(g, 0.7, y - 0.47, 0.13, 0.13);
    g.stroke();
    g.fillStyle = "#1f7f7b";
    g.beginPath();
    g.arc(0.58, y - 0.62, 0.27, Math.PI, 0);
    g.fill();
    g.fillRect(0.5, y - 0.66, 0.54, 0.08);
  }
  g.restore();
}

export const FACE = `<circle cx="24" cy="24" r="23" fill="#f3cf85"/><path d="M5 34C3 16 12 7 24 7s21 9 19 27c-5 9-33 9-38 0z" fill="#255566"/><path d="M12 38c0-9 6-13 14-13s14 4 13 13c-6 6-20 6-27 0z" fill="#fbf1d9"/><circle cx="20" cy="22" r="6.6" fill="#fbf1d9"/><circle cx="32" cy="22" r="6.2" fill="#fbf1d9"/><circle cx="21" cy="22" r="2.6" fill="#0d2330"/><circle cx="32" cy="22" r="2.6" fill="#0d2330"/><circle cx="20.2" cy="21" r=".9" fill="#fff"/><circle cx="31.2" cy="21" r=".9" fill="#fff"/><path d="M23 27q6-3 11 1-4 4-10 3z" fill="#e2744a"/><path d="M7 36q17 9 34 0" stroke="#c9522f" stroke-width="4.5" fill="none"/><path d="M22 8l-3-6M24 7l1-6M26 8l4-4" stroke="#255566" stroke-width="2" stroke-linecap="round"/>`;
export const TIB = `<circle cx="24" cy="24" r="23" fill="#2c6f78"/><path d="M8 47Q9 27 22 24l10 6q2 9-1 17z" fill="#fffaf0"/><circle cx="24" cy="21" r="11.5" fill="#fffaf0"/><path d="M33 19l12 5-12 4z" fill="#eda03c"/><circle cx="27" cy="20" r="2" fill="#0d2330"/><circle cx="27" cy="20" r="4.4" fill="none" stroke="#8a5316" stroke-width="1.6"/><path d="M13 15q3-10 12-9 8 1 9 8z" fill="#1f9a95"/><path d="M27 14h12" stroke="#1f7f7b" stroke-width="3" stroke-linecap="round"/>`;
