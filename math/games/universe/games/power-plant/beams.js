// Power Plant — light and the parts it goes through.

import { darken, lighten, paint, rr } from "../../runtime/materials.js";
import { along, axisX, axisY, spread, winX, winY } from "./place.js";

const FONT = '"Atkinson Hyperlegible", system-ui, sans-serif';
const RAISED = "⁰¹²³⁴⁵⁶⁷⁸⁹";
/** More beams than this are too thin to tell apart; the drawing stops there, the count does not. */
const DRAWN = 240;

/** Width of a line of mathematics, raised numbers included. */
export function measure(g, s, size, weight = 800) {
  let w = 0;
  for (const ch of s) {
    const up = RAISED.indexOf(ch);
    g.font = `${weight} ${up < 0 ? size : size * 0.66}px ${FONT}`;
    w += g.measureText(up < 0 ? ch : String(up)).width;
  }
  return w;
}
/** One line of mathematics with real raised numbers. x is its middle, or its left end. */
export function line(g, s, x, y, size, color, o = {}) {
  let at = o.left ? x : x - measure(g, s, size) / 2;
  g.textAlign = "left";
  g.textBaseline = "middle";
  g.lineJoin = "round";
  for (const ch of s) {
    const up = RAISED.indexOf(ch);
    const text = up < 0 ? ch : String(up);
    g.font = `800 ${up < 0 ? size : size * 0.66}px ${FONT}`;
    const dy = up < 0 ? 0 : -size * 0.36;
    if (o.halo) {
      g.strokeStyle = o.halo;
      g.lineWidth = size * 0.2;
      g.strokeText(text, at, y + dy);
    }
    g.fillStyle = up >= 0 && o.raised ? o.raised : color;
    g.fillText(text, at, y + dy);
    at += g.measureText(text).width;
  }
  return at;
}

export const TONE = ["#4bb8ae", "#4bb8ae", "#36b3ab", "#f0b13e", "#e2744a", "#8fb765", "#3f95ad", "#e59a3c", "#cf5f3c", "#5fa87f", "#d8b25a"];
const OPS = { lamp: ["", "#f0b13e"], split: ["", ""], copy: ["×", "#2f8f9a"], join: ["+", "#f0b13e"], shade: ["−", "#5c6b58"], share: ["÷", "#cf6a43"] };
export const signOf = (op, n) => `${OPS[op][0]}${n}`;

/**
 * One part of the optics, standing upright: a body `len` tall that light crosses from left to right.
 * The sprite is `th + 28` wide and `len + 20` tall, with the body in its middle.
 */
export function part(g, op, n, th, len) {
  const w = th + 28;
  const x = w / 2;
  const tone = op === "split" ? TONE[n % TONE.length] : OPS[op][1];
  const y0 = 10;
  if (op === "split") {
    // As many teeth on the far side as the prism makes beams.
    const teeth = Math.min(n, 12);
    const body = (q) => {
      q.beginPath();
      q.moveTo(x - th / 2, y0 + 8);
      q.lineTo(x + th * 0.16, y0);
      for (let i = 0; i < teeth; i++) {
        const a = y0 + (len * i) / teeth;
        q.lineTo(x + th / 2, a + (len / teeth) * 0.5);
        q.lineTo(x + th * 0.16, a + len / teeth);
      }
      q.lineTo(x - th / 2, y0 + len - 8);
      q.closePath();
    };
    g.save();
    g.shadowColor = "rgba(20,40,40,.45)";
    g.shadowBlur = 8;
    g.shadowOffsetY = 4;
    body(g);
    const c = g.createLinearGradient(x - th / 2, y0, x + th / 2, y0 + len);
    c.addColorStop(0, lighten(tone, 0.55));
    c.addColorStop(0.35, tone);
    c.addColorStop(1, darken(tone, 0.3));
    g.fillStyle = c;
    g.fill();
    g.restore();
    g.save();
    body(g);
    g.clip();
    g.fillStyle = "rgba(255,255,255,.4)";
    g.fillRect(x - th / 2, y0, th * 0.2, len);
    g.fillStyle = "rgba(255,255,255,.16)";
    for (let i = 0; i < teeth; i++) {
      const a = y0 + (len * i) / teeth;
      g.beginPath();
      g.moveTo(x - th * 0.3, a + len / teeth / 2);
      g.lineTo(x + th * 0.16, a);
      g.lineTo(x + th / 2, a + len / teeth / 2);
      g.fill();
    }
    g.restore();
    body(g);
    g.strokeStyle = "rgba(255,252,236,.95)";
    g.lineWidth = 2;
    g.stroke();
  } else {
    const kind = op === "shade" ? "wood" : op === "share" ? "copper" : "brass";
    const b = Math.min(th, 26);
    paint(g, kind, (q) => rr(q, x - b / 2, y0, b, len, 6), x - b / 2, y0, b, len, { tone, drop: 3, plank: 9 });
    const m = Math.min(n, 24);
    if (op === "join" || op === "lamp")
      for (let i = 0; i < m; i++) {
        g.fillStyle = "#fff8d8";
        g.beginPath();
        g.arc(x, y0 + (len * (i + 0.5)) / m, Math.min(5, (len / m) * 0.36), 0, 7);
        g.fill();
      }
    else {
      g.strokeStyle = "rgba(255,248,224,.75)";
      g.lineWidth = 2;
      for (let y = y0 + 9; y < y0 + len - 4; y += 11) {
        g.beginPath();
        g.moveTo(x - b * 0.3, y + (op === "copy" ? 4 : 0));
        g.lineTo(x + b * 0.3, y);
        g.stroke();
      }
    }
  }
}
export function medal(g, x, y, text, r) {
  paint(g, "brass", (q) => {
    q.beginPath();
    q.arc(x, y, r, 0, 7);
  }, x - r, y - r, r * 2, r * 2, { tone: "#e0ac50", drop: 2 });
  g.fillStyle = "#fff3cf";
  g.beginPath();
  g.arc(x, y, r - 4, 0, 7);
  g.fill();
  line(g, text, x, y + 1, text.length > 2 ? r * 0.92 : r * 1.16, "#3a2108");
}

// ---------- the fan ----------
const dice = (k) => {
  const s = Math.sin(k * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};
/** Cross position of beam k of c in a sheaf `s` wide. Beam 0 is lowest, or leftmost. */
const at = (k, c, s) => (0.5 - (k + 0.5) / c) * s;

/**
 * The beams between part j and the next one, `frac` of the way.
 * Each is followed from the beam it came from, so the tree is the real one.
 */
function sheaf(ctx, l, m, chain, j, frac, home, want) {
  const now = chain[j];
  const c = Math.min(now.c, DRAWN);
  const before = j ? Math.min(chain[j - 1].c, DRAWN) : c;
  const u0 = along(l, m, j);
  const s0 = j ? spread(l, m, j) : now.n > 1 ? l.S * 0.5 : 2;
  const u1 = along(l, m, j + 1);
  const s1 = spread(l, m, j + 1);
  ctx.beginPath();
  for (let k = 0; k < c; k++) {
    let from = k;
    if (now.op === "split" || now.op === "share") from = Math.floor(((k + 0.5) * before) / c);
    else if (now.op === "copy") from = k % before;
    const v0 = now.op === "join" && k >= before ? -s0 / 2 - 8 - (k - before) * 2 : at(Math.min(from, before - 1), before, s0);
    const x0 = axisX(l, u0, v0);
    const y0 = axisY(l, u0, v0);
    let x1;
    let y1;
    if (!home) {
      const v1 = at(k, c, s1);
      x1 = axisX(l, u1, v1);
      y1 = axisY(l, u1, v1);
    } else if (k < want) {
      x1 = winX(l, k);
      y1 = winY(l, k);
    } else {
      x1 = l.town.x - 90 + dice(k) * (l.town.w + 90);
      y1 = -30;
    }
    ctx.moveTo(x0, y0);
    ctx.lineTo(x0 + (x1 - x0) * frac, y0 + (y1 - y0) * frac);
  }
  const thick = c > 90 ? 1.1 : c > 40 ? 1.5 : c > 14 ? 2 : 3;
  ctx.lineCap = "round";
  ctx.strokeStyle = home && c > 40 ? "rgba(255,196,84,.22)" : "rgba(255,190,70,.4)";
  ctx.lineWidth = thick * 3.2;
  ctx.stroke();
  ctx.strokeStyle = home && c > 40 ? "rgba(255,246,206,.72)" : "#fff9e2";
  ctx.lineWidth = thick;
  ctx.stroke();
}
/** Light through the first `shown` parts; the last stretch is `frac` long and may go home to the town. */
export function fan(ctx, l, m, chain, shown, frac, home, want) {
  for (let j = 0; j < shown; j++) sheaf(ctx, l, m, chain, j, j === shown - 1 ? frac : 1, home && j === shown - 1, want);
}
