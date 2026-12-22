// The Final Reality — small drawing tools shared by the eight machines.
//
// One light (upper left), one ink outline, one gold knob for everything that can be dragged.

import { clamp01 } from "../../runtime/feel.js";
import { Baker, paint, rr } from "../../runtime/materials.js";

export const INK = "#16324a";
export const PAPER = "#fff3d8";
export const C = { gold: "#efb245", goldLt: "#ffe09a", goldDk: "#a8691c", teal: "#1fa6a2", tealLt: "#7fe0d6", tealDk: "#0f6f6c", terra: "#d9734e", terraLt: "#f2a583", terraDk: "#a04a2d", sage: "#8fb590", sageLt: "#c4dcb9", sageDk: "#557a5c", cream: "#fbeccb", wood: "#9a6438", woodLt: "#c98f57", woodDk: "#5f3a1d", glass: "rgba(214,244,240,.42)", water: "#3fb7c4", waterLt: "#a6e6e6", bad: "#c4452a", ok: "#2f8f5b" };
export const FONT = '"Atkinson Hyperlegible",system-ui,sans-serif';
export const bake = new Baker();

/** A filled shape with a lit top, an ink edge. */
export function solid(ctx, x, y, w, h, r, fill, light = "rgba(255,250,232,.45)", line = 2.2) {
  rr(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (light && h > 7) {
    ctx.fillStyle = light;
    rr(ctx, x + 2.5, y + 2, w - 5, Math.min(5, h * 0.24), 2);
    ctx.fill();
  }
  if (line) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = line;
    rr(ctx, x, y, w, h, r);
    ctx.stroke();
  }
}
export function disc(ctx, x, y, r, fill, line = 2.2) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 7);
  ctx.fillStyle = fill;
  ctx.fill();
  if (line) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = line;
    ctx.stroke();
  }
}
export function line(ctx, x1, y1, x2, y2, color = INK, width = 3) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}
/** Words straight on the picture, with a soft light halo so they read on anything. */
export function words(ctx, text, x, y, size = 22, color = INK, align = "center", halo = "rgba(255,246,222,.92)") {
  ctx.font = `800 ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  if (halo) {
    ctx.strokeStyle = halo;
    ctx.lineWidth = size * 0.26;
    ctx.lineJoin = "round";
    ctx.strokeText(text, x, y);
  }
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}
/** An enamel sign with ink letters, hung where the thing is. */
export function sign(ctx, text, x, y, size = 22, fill = PAPER, color = INK) {
  ctx.font = `800 ${size}px ${FONT}`;
  const w = ctx.measureText(text).width + size * 0.95;
  const h = size * 1.5;
  solid(ctx, x - w / 2, y - h / 2, w, h, 8, fill, null, 2.2);
  words(ctx, text, x, y + 1, size, color, "center", null);
  return w;
}
/** The knob: the only thing that says "drag me", the same on every machine. dir: "x", "y" or "xy". */
export function knob(ctx, x, y, dir, p, i = 0) {
  if (!p.set) return;
  const r = 19 + (p.grab === i ? 3 : p.calm ? 0 : Math.sin(p.now * 3.2 + i) * 1.1);
  ctx.fillStyle = "rgba(255,226,150,.4)";
  ctx.beginPath();
  ctx.arc(x, y, r + 7, 0, 7);
  ctx.fill();
  disc(ctx, x, y, r, C.gold, 2.6);
  ctx.fillStyle = "rgba(255,250,226,.75)";
  ctx.beginPath();
  ctx.ellipse(x - 5, y - 8, 7, 4, -0.6, 0, 7);
  ctx.fill();
  ctx.fillStyle = INK;
  const tip = (dx, dy) => {
    ctx.beginPath();
    ctx.moveTo(x + dx * 14, y + dy * 14);
    ctx.lineTo(x + dx * 6 + dy * 6, y + dy * 6 + dx * 6);
    ctx.lineTo(x + dx * 6 - dy * 6, y + dy * 6 - dx * 6);
    ctx.closePath();
    ctx.fill();
  };
  if (dir !== "y") {
    tip(1, 0);
    tip(-1, 0);
  }
  if (dir !== "x") {
    tip(0, 1);
    tip(0, -1);
  }
}
/** Dashes round an empty place. */
export function hollow(ctx, x, y, w, h, color = C.bad) {
  ctx.setLineDash(DASH);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.4;
  rr(ctx, x, y, w, h, 4);
  ctx.stroke();
  ctx.setLineDash(NONE);
}
export const DASH = [6, 5];
export const NONE = [];

/** A gear, teeth and all. `m` is the pitch radius for one tooth. */
export function gear(ctx, x, y, n, m, turn, fill, light, dark) {
  const r = n * m;
  const step = (Math.PI * 2) / n;
  const tall = m * 0.95;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const a = i * step;
    ctx.lineTo(Math.cos(a - step * 0.3) * (r - tall), Math.sin(a - step * 0.3) * (r - tall));
    ctx.lineTo(Math.cos(a - step * 0.17) * (r + tall), Math.sin(a - step * 0.17) * (r + tall));
    ctx.lineTo(Math.cos(a + step * 0.17) * (r + tall), Math.sin(a + step * 0.17) * (r + tall));
    ctx.lineTo(Math.cos(a + step * 0.3) * (r - tall), Math.sin(a + step * 0.3) * (r - tall));
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = m > 3.4 ? 2.4 : 1.6;
  ctx.lineJoin = "round";
  ctx.stroke();
  if (r > 20) {
    ctx.strokeStyle = dark;
    ctx.lineWidth = r * 0.1;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.7, 0, 7);
    ctx.stroke();
    ctx.strokeStyle = light;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.76, 0, 7);
    ctx.stroke();
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.arc(r * 0.7, 0, r * 0.07 + 1, 0, 7);
    ctx.fill();
  }
  ctx.restore();
}

/** A baked block of a material, drawn many times. */
export const block = (kind, tone, w, h, seed = 3) =>
  bake.get(`b${kind}${tone}${w}x${h}`, w + 4, h + 4, (g) => {
    paint(g, kind, (c) => rr(c, 2, 2, w, h, 4), 2, 2, w, h, { tone, seed });
    g.strokeStyle = INK;
    g.lineWidth = 2;
    rr(g, 2, 2, w, h, 4);
    g.stroke();
  });

/** 0 to 1 between two moments after the lever, eased; calm motion shows the end at once. */
export const part = (p, a, b) => {
  if (p.set) return 0;
  if (p.calm) return 1;
  const u = clamp01((p.t - a) / (b - a));
  return u * u * (3 - 2 * u);
};
export { clamp01, rr };
