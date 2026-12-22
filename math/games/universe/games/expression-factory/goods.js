// Expression Factory — the goods: sealed and open boxes, chocolates, empty cups, trays,
// crates, trucks and the chocolate animals. Each is painted once at the screen's own scale.

import { Baker, darken, lighten, paint, put, rr } from "../../runtime/materials.js";
import { cabOf } from "./place.js";

const TAU = Math.PI * 2;
export const FONT = '"Atkinson Hyperlegible", system-ui, sans-serif';
export const INK = "#3a1d0e";
export const TEAL = "#17938f";
export const GOLD = "#f2b84b";
export const RED = "#c4452a";
const COCOA = "#7a4222";
const bake = new Baker();
/** Baking follows the font: a sign painted before it loads is painted again. */
const fontKey = () => (typeof document === "undefined" ? "" : document.fonts?.status);

function write(g, text, x, y, size, color) {
  g.font = `800 ${size}px ${FONT}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = color;
  g.fillText(text, x, y + size * 0.04);
}

/** x drawn like handwriting on every box, so it is the same letter everywhere. */
function boxSprite(u, n) {
  const w = u * 2.3;
  const h = u * 2.3;
  return bake.get(`box${u}|${n}|${fontKey()}`, w, h, (g) => {
    const x = u * 0.17;
    const y = u * 0.5;
    const bw = u * 1.96;
    const bh = u * 1.66;
    const open = n !== null;
    g.fillStyle = "rgba(60,24,8,.28)";
    g.beginPath();
    g.ellipse(w / 2 + u * 0.08, y + bh, bw * 0.52, u * 0.13, 0, 0, TAU);
    g.fill();
    if (open) {
      // Lid off: the dark inside, with chocolates looking over the edge.
      g.fillStyle = "#0a4346";
      rr(g, x + u * 0.06, y - u * 0.18, bw - u * 0.12, u * 0.6, u * 0.12);
      g.fill();
      for (let i = 0; i < Math.min(n, 4); i++) dome(g, x + bw * (0.5 + (i - (Math.min(n, 4) - 1) / 2) * 0.22), y + u * 0.02, u * 0.24);
    }
    const c = g.createLinearGradient(x, y, x + bw * 0.7, y + bh);
    c.addColorStop(0, "#3cc2ba");
    c.addColorStop(0.5, TEAL);
    c.addColorStop(1, "#0d6165");
    g.fillStyle = c;
    rr(g, x, y + (open ? u * 0.12 : 0), bw, bh - (open ? u * 0.12 : 0), u * 0.16);
    g.fill();
    g.strokeStyle = "#0a3f44";
    g.lineWidth = Math.max(1.2, u * 0.07);
    g.stroke();
    // Ribbon, lid and bow.
    g.fillStyle = GOLD;
    g.fillRect(w / 2 - u * 0.15, y + (open ? u * 0.16 : 0), u * 0.3, bh - u * (open ? 0.2 : 0.04));
    if (!open) {
      const l = g.createLinearGradient(0, y - u * 0.1, 0, y + u * 0.34);
      l.addColorStop(0, "#6fe0d6");
      l.addColorStop(1, "#1a9c97");
      g.fillStyle = l;
      rr(g, x - u * 0.08, y - u * 0.1, bw + u * 0.16, u * 0.42, u * 0.1);
      g.fill();
      g.stroke();
      g.fillStyle = GOLD;
      g.fillRect(w / 2 - u * 0.15, y - u * 0.08, u * 0.3, u * 0.38);
      g.strokeStyle = "#a86a14";
      g.lineWidth = Math.max(1, u * 0.05);
      for (const d of [-1, 1]) {
        g.beginPath();
        g.moveTo(w / 2, y - u * 0.1);
        g.bezierCurveTo(w / 2 + d * u * 0.2, y - u * 0.55, w / 2 + d * u * 0.66, y - u * 0.42, w / 2 + d * u * 0.5, y - u * 0.14);
        g.closePath();
        g.fillStyle = "#ffd57e";
        g.fill();
        g.stroke();
      }
    }
    g.fillStyle = "#fffaf0";
    g.beginPath();
    g.arc(w / 2, y + u * 0.98, u * 0.55, 0, TAU);
    g.fill();
    g.strokeStyle = "#a86a14";
    g.lineWidth = Math.max(1, u * 0.05);
    g.stroke();
    write(g, open ? String(n) : "x", w / 2, y + u * (open ? 0.98 : 0.93), u * (open ? 0.78 : 1), open ? RED : INK);
  });
}

function dome(g, x, y, r) {
  const c = g.createRadialGradient(x - r * 0.4, y - r * 0.5, r * 0.1, x, y, r * 1.15);
  c.addColorStop(0, "#c98a58");
  c.addColorStop(0.5, COCOA);
  c.addColorStop(1, "#46200f");
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
}

/** One loose chocolate in its gold paper cup. */
export function oneSprite(u) {
  return bake.get(`one${u}`, u * 1.1, u * 1.1, (g) => {
    const x = u * 0.55;
    const r = u * 0.42;
    g.fillStyle = "rgba(60,24,8,.25)";
    g.beginPath();
    g.ellipse(x + u * 0.03, u * 0.97, r * 0.85, u * 0.07, 0, 0, TAU);
    g.fill();
    dome(g, x, u * 0.48, r);
    g.strokeStyle = "#3b1a0b";
    g.lineWidth = Math.max(0.8, u * 0.045);
    g.beginPath();
    g.arc(x, u * 0.48, r, 0, TAU);
    g.stroke();
    paperCup(g, x, u, GOLD, "#a86a14");
    g.strokeStyle = "#fff0d2";
    g.lineWidth = Math.max(1, u * 0.075);
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(x - r * 0.55, u * 0.38);
    g.quadraticCurveTo(x - r * 0.1, u * 0.14, x + r * 0.15, u * 0.34);
    g.quadraticCurveTo(x + r * 0.35, u * 0.48, x + r * 0.6, u * 0.28);
    g.stroke();
  });
}
function paperCup(g, x, u, tone, edge) {
  const top = u * 0.6;
  g.beginPath();
  g.moveTo(x - u * 0.45, top);
  for (let i = 1; i <= 6; i++) g.lineTo(x - u * 0.45 + (u * 0.9 * i) / 6, top + (i % 2 ? u * 0.07 : 0));
  g.lineTo(x + u * 0.32, u * 0.98);
  g.lineTo(x - u * 0.32, u * 0.98);
  g.closePath();
  g.fillStyle = tone;
  g.fill();
  g.strokeStyle = edge;
  g.lineWidth = Math.max(0.8, u * 0.045);
  g.stroke();
}
/** An empty cup: it takes one chocolate away. */
export function cupSprite(u) {
  return bake.get(`cup${u}|${fontKey()}`, u * 1.1, u * 1.1, (g) => {
    const x = u * 0.55;
    g.fillStyle = "#fff6e4";
    g.strokeStyle = RED;
    g.lineWidth = Math.max(1, u * 0.06);
    g.setLineDash([u * 0.12, u * 0.09]);
    g.beginPath();
    g.arc(x, u * 0.46, u * 0.41, 0, TAU);
    g.fill();
    g.stroke();
    g.setLineDash([]);
    paperCup(g, x, u, "#ef9a7c", RED);
    write(g, "−1", x, u * 0.44, u * 0.5, "#8f2a12");
  });
}
/** Boxes to take away, or a place still waiting for a box. */
export function ghostBox(u, minus) {
  return bake.get(`ghost${u}|${minus}|${fontKey()}`, u * 2.3, u * 2.3, (g) => {
    g.fillStyle = minus ? "rgba(255,232,220,.9)" : "rgba(23,147,143,.14)";
    g.strokeStyle = minus ? RED : "#0d6165";
    g.lineWidth = Math.max(1.4, u * 0.08);
    g.setLineDash([u * 0.24, u * 0.15]);
    rr(g, u * 0.17, u * 0.5, u * 1.96, u * 1.66, u * 0.16);
    g.fill();
    g.stroke();
    g.setLineDash([]);
    write(g, minus ? "−x" : "x", u * 1.15, u * 1.33, u * 0.95, minus ? "#8f2a12" : "#0b4d52");
  });
}
export function ghostOne(u, tone = "#a3601f") {
  return bake.get(`hole${u}|${tone}`, u * 1.1, u * 1.1, (g) => {
    g.fillStyle = "rgba(110,55,20,.13)";
    g.strokeStyle = tone;
    g.lineWidth = Math.max(1.2, u * 0.07);
    g.setLineDash([u * 0.16, u * 0.1]);
    g.beginPath();
    g.arc(u * 0.55, u * 0.55, u * 0.4, 0, TAU);
    g.fill();
    g.stroke();
  });
}

/** Draw one item with its centre on (x, y). `n`: the chocolates seen in an open box, or null. */
export function item(ctx, t, x, y, u, n = null, k = 1) {
  const s = t === "box" ? boxSprite(u, n) : t === "nobox" ? ghostBox(u, true) : t === "cup" ? cupSprite(u) : oneSprite(u);
  if (k === 1) put(ctx, s, x - s.w / 2, y - s.h / 2 - (t === "box" || t === "nobox" ? u * 0.18 : 0));
  else ctx.drawImage(s.img, x - (s.w * k) / 2, y - (s.h * k) / 2, s.w * k, s.h * k);
}
export const drop = (ctx, s, x, y, up = 0) => put(ctx, s, x - s.w / 2, y - s.h / 2 - up);

export function tray(ctx, x, y, w, h) {
  const [a, b] = [Math.round(w), Math.round(h)];
  const s = bake.get(`tray${a}x${b}`, a + 8, b + 10, (g) => {
    paint(g, "metal", (c) => rr(c, 4, 4, a, b, 12), 4, 4, a, b, { tone: "#e9d9b4", drop: 3 });
    g.strokeStyle = "#a86a14";
    g.lineWidth = 2.4;
    rr(g, 4, 4, a, b, 12);
    g.stroke();
    g.fillStyle = "rgba(255,252,240,.75)";
    rr(g, 10, 10, a - 12, b - 12, 8);
    g.fill();
  });
  put(ctx, s, x - 4, y - 4);
}

/** An open wooden crate seen from the front, with a paper label on its foot. */
export function crate(ctx, R) {
  const [w, h] = [Math.round(R.w), Math.round(R.h)];
  const s = bake.get(`crate${w}x${h}`, w + 12, h + 16, (g) => {
    paint(g, "wood", (c) => rr(c, 6, 4, w, h, 10), 6, 4, w, h, { tone: "#d29a5a", plank: 34, drop: 5 });
    g.fillStyle = "rgba(255,240,206,.72)";
    rr(g, 18, 14, w - 24, h - 66, 8);
    g.fill();
    g.strokeStyle = "rgba(110,58,20,.5)";
    g.lineWidth = 2;
    g.stroke();
    paint(g, "wood", (c) => rr(c, 2, h - 50, w + 8, 54, 8), 2, h - 50, w + 8, 54, { tone: "#b87a3f", plank: 60 });
    g.strokeStyle = "#5e3214";
    g.lineWidth = 2.4;
    rr(g, 2, h - 50, w + 8, 54, 8);
    g.stroke();
    for (const x of [14, w - 4]) {
      g.fillStyle = "#6d4a24";
      g.beginPath();
      g.arc(x, h - 40, 3, 0, TAU);
      g.arc(x, h - 6, 3, 0, TAU);
      g.fill();
    }
  });
  put(ctx, s, R.x - 6, R.y - 4);
}

/** A delivery truck: an open bed for the goods, the cab on the outer side. */
export function truck(ctx, R, cabRight, tone) {
  const [w, h] = [Math.round(R.w), Math.round(R.h)];
  const s = bake.get(`truck${w}x${h}${cabRight}${tone}`, w + 8, h + 8, (g) => {
    g.save();
    if (cabRight) {
      g.translate(w + 8, 0);
      g.scale(-1, 1);
    }
    g.translate(4, 4);
    const cab = cabOf(w);
    const deck = h - 70;
    // Cab.
    paint(g, "enamel", (c) => {
      c.beginPath();
      c.moveTo(2, h - 22);
      c.lineTo(2, h - 82);
      c.quadraticCurveTo(4, h - 96, 14, h - 128);
      c.quadraticCurveTo(17, h - 136, 26, h - 136);
      c.lineTo(cab - 4, h - 136);
      c.lineTo(cab - 4, h - 22);
      c.closePath();
    }, 0, h - 136, cab, 114, { tone });
    g.strokeStyle = darken(tone, 0.55);
    g.lineWidth = 2.4;
    g.stroke();
    g.fillStyle = "#cdeef0";
    g.beginPath();
    g.moveTo(11, h - 86);
    g.lineTo(21, h - 124);
    g.lineTo(cab - 11, h - 124);
    g.lineTo(cab - 11, h - 86);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = "#ffe08a";
    g.beginPath();
    g.arc(8, h - 48, 5, 0, TAU);
    g.fill();
    g.stroke();
    // Bed: back wall, then the side panel that carries the label.
    paint(g, "wood", (c) => rr(c, cab, 4, w - cab - 4, deck + 6, 8), cab, 4, w - cab - 4, deck, { tone: "#d9a869", plank: 32 });
    g.fillStyle = "rgba(255,243,214,.76)";
    rr(g, cab + 7, 11, w - cab - 18, deck - 8, 6);
    g.fill();
    g.strokeStyle = "#5e3214";
    g.lineWidth = 2.4;
    rr(g, cab, 4, w - cab - 4, deck + 6, 8);
    g.stroke();
    paint(g, "enamel", (c) => rr(c, cab - 6, deck + 2, w - cab + 4, 46, 6), cab - 6, deck + 2, w - cab + 4, 46, { tone });
    g.strokeStyle = darken(tone, 0.55);
    rr(g, cab - 6, deck + 2, w - cab + 4, 46, 6);
    g.stroke();
    for (const x of [cab * 0.55 + 8, w * 0.56, w - 34]) {
      g.fillStyle = "#33231b";
      g.beginPath();
      g.arc(x, h - 17, 16, 0, TAU);
      g.fill();
      g.fillStyle = "#e9d9b4";
      g.beginPath();
      g.arc(x, h - 17, 7, 0, TAU);
      g.fill();
    }
    g.restore();
  });
  put(ctx, s, R.x - 4, R.y - 4);
}

/** A paper sign. Text is the dearest thing to draw: every one is painted once. */
const WIDE = new Map();
export function sign(ctx, text, x, y, size, o = {}) {
  const key = `${text}|${size}|${o.edge || ""}|${o.fill || ""}|${o.min || 0}|${o.max || 0}|${fontKey()}`;
  let m = WIDE.get(key);
  if (!m) {
    if (WIDE.size > 300) WIDE.clear();
    ctx.save();
    ctx.font = `800 ${size}px ${FONT}`;
    const len = ctx.measureText(text).width;
    ctx.restore();
    const k = o.max && len > o.max ? o.max / len : 1;
    m = { k, w: Math.max(o.min || 0, len * k + size * 0.9) };
    WIDE.set(key, m);
  }
  const h = size * 1.5;
  const s = bake.get(`sign${key}`, m.w + 8, h + 10, (g) => {
    g.fillStyle = "rgba(60,24,8,.3)";
    rr(g, 5, 7, m.w, h, h * 0.22);
    g.fill();
    g.fillStyle = o.fill || "#fffaf0";
    rr(g, 3, 3, m.w, h, h * 0.22);
    g.fill();
    g.strokeStyle = o.edge || "#a3601f";
    g.lineWidth = 2.2;
    g.stroke();
    write(g, text, 3 + m.w / 2, 3 + h / 2, size * m.k, o.ink || INK);
  });
  put(ctx, s, x - m.w / 2 - 3, y - h / 2 - 3);
}

/** The customer's words in a speech bubble; the tail points at (tx, ty). */
export function bubble(ctx, R, text, tx, ty, size) {
  const [w, h] = [Math.round(R.w), Math.round(R.h)];
  const s = bake.get(`say${w}x${h}|${size}|${text}|${fontKey()}`, w + 60, h + 50, (g) => {
    g.font = `700 ${size}px ${FONT}`;
    let fs = size;
    let lines = wrap(g, text, w - 26);
    while (lines.length * fs * 1.22 > h - 14 && fs > 13) {
      fs--;
      g.font = `700 ${fs}px ${FONT}`;
      lines = wrap(g, text, w - 26);
    }
    const tall = Math.min(h, lines.length * fs * 1.22 + 24);
    const top = (h - tall) / 2 + 4;
    const dx = tx - R.x;
    const dy = ty - R.y;
    const shape = () => {
      rr(g, 4, top, w, tall, 18);
    };
    g.fillStyle = "rgba(60,24,8,.25)";
    g.save();
    g.translate(3, 5);
    shape();
    g.fill();
    g.restore();
    g.fillStyle = "#fffdf6";
    g.strokeStyle = "#a3601f";
    g.lineWidth = 2.6;
    shape();
    g.fill();
    g.stroke();
    g.beginPath();
    g.moveTo(w - 6, top + tall * 0.42);
    g.lineTo(dx, dy);
    g.lineTo(w - 10, top + tall * 0.72);
    g.fill();
    g.beginPath();
    g.moveTo(w + 3, top + tall * 0.42);
    g.lineTo(dx, dy);
    g.lineTo(w + 3, top + tall * 0.72);
    g.stroke();
    g.fillStyle = INK;
    g.textAlign = "center";
    g.textBaseline = "middle";
    lines.forEach((l, i) => g.fillText(l, 4 + w / 2, top + tall / 2 + (i - (lines.length - 1) / 2) * fs * 1.22));
  });
  put(ctx, s, R.x - 4, R.y - 4);
}
function wrap(g, text, w) {
  const out = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (line && g.measureText(next).width > w) {
      out.push(line);
      line = word;
    } else line = next;
  }
  out.push(line);
  return out;
}

// ---------- the chocolate animals ----------
const BODY = [
  // rabbit
  (g) => {
    g.ellipse(20, 32, 11, 10, 0, 0, TAU);
    g.moveTo(28, 18);
    g.arc(20, 18, 8, 0, TAU);
    g.moveTo(18, 8);
    g.ellipse(16, 7, 3, 8, -0.15, 0, TAU);
    g.moveTo(26, 8);
    g.ellipse(24, 7, 3, 8, 0.15, 0, TAU);
  },
  // fish
  (g) => {
    g.ellipse(18, 26, 14, 10, 0, 0, TAU);
    g.moveTo(29, 26);
    g.lineTo(39, 16);
    g.lineTo(39, 36);
    g.closePath();
    g.moveTo(14, 17);
    g.lineTo(22, 9);
    g.lineTo(25, 18);
    g.closePath();
  },
  // duck
  (g) => {
    g.ellipse(22, 31, 14, 10, 0, 0, TAU);
    g.moveTo(21, 16);
    g.arc(13, 16, 8, 0, TAU);
    g.moveTo(6, 15);
    g.lineTo(0, 18);
    g.lineTo(7, 20);
    g.closePath();
    g.moveTo(33, 26);
    g.lineTo(39, 17);
    g.lineTo(36, 32);
    g.closePath();
  },
  // bear
  (g) => {
    g.ellipse(20, 31, 12, 11, 0, 0, TAU);
    g.moveTo(30, 15);
    g.arc(20, 15, 10, 0, TAU);
    g.moveTo(15, 7);
    g.arc(11, 7, 4, 0, TAU);
    g.moveTo(33, 7);
    g.arc(29, 7, 4, 0, TAU);
  },
  // snail
  (g) => {
    g.arc(24, 23, 12, 0, TAU);
    g.moveTo(38, 41);
    g.lineTo(6, 41);
    g.quadraticCurveTo(2, 34, 5, 20);
    g.lineTo(11, 20);
    g.quadraticCurveTo(12, 32, 38, 33);
    g.closePath();
    g.moveTo(7, 20);
    g.lineTo(3, 10);
    g.lineTo(9, 18);
    g.closePath();
  },
];
const EYE = [[17, 17], [9, 23], [11, 14], [16, 14], [7, 24]];
const FINISH = ["#8b4d28", "#4f2715", "#f3dcae"];
/** Animal `i` of fifteen: five shapes, each in milk, dark and white chocolate. Stands on (x, y). */
export function animal(ctx, i, x, y, k = 1) {
  const kind = Math.floor(i / 3);
  const tone = FINISH[i % 3];
  const s = bake.get(`animal${i}|${k}`, 48 * k, 50 * k, (g) => {
    g.scale(k, k);
    g.translate(4, 4);
    const c = g.createLinearGradient(4, 0, 34, 42);
    c.addColorStop(0, lighten(tone, 0.45));
    c.addColorStop(0.4, tone);
    c.addColorStop(1, darken(tone, 0.4));
    g.beginPath();
    BODY[kind](g);
    g.strokeStyle = darken(tone, 0.6);
    g.lineWidth = 3;
    g.stroke();
    g.fillStyle = c;
    g.fill();
    g.fillStyle = i % 3 === 2 ? "#4f2715" : "#fff6e4";
    g.beginPath();
    g.arc(EYE[kind][0], EYE[kind][1], 1.9, 0, TAU);
    g.fill();
    g.strokeStyle = ["#c4452a", GOLD, TEAL][i % 3];
    g.lineWidth = 3.4;
    if (kind !== 1) {
      const neck = [25, 0, 23, 24, 30][kind];
      g.beginPath();
      g.moveTo(kind === 2 ? 8 : kind === 4 ? 4 : 12, neck);
      g.lineTo(kind === 2 ? 20 : kind === 4 ? 12 : 28, neck);
      g.stroke();
    }
  });
  put(ctx, s, x - s.w / 2, y - s.h + 4 * k);
}

export { bake };
