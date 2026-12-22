// Skywritten — the things: kites, bells, masts, pegs, slates, lanterns, the goat.
// Painted once each; the renderer copies them where the mathematics says.

import { paint, rr } from "../../runtime/materials.js";
import { alpha, darken, lighten, mix } from "../../runtime/palette.js";
import { bake } from "./scenery.js";

const TAU = Math.PI * 2;
export const DYE = { heron: "#cf5a35", swift: "#f0b03a", long: "#1fa6a2", any: "#1f8f8c", raw: "#e9dfc6" };
export const FONT = '"Atkinson Hyperlegible", system-ui, sans-serif';

/** Silk stretched on split bamboo, lit from behind: the panel glows and the frame is dark. */
function panel(g, pts, tone, seam) {
  const trace = (q) => {
    q.beginPath();
    pts.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y)));
    q.closePath();
  };
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  paint(g, "cloth", trace, x, y, Math.max(...xs) - x, Math.max(...ys) - y, { tone, fold: 15, edge: 2 });
  g.save();
  trace(g);
  g.clip();
  const c = g.createRadialGradient(x + 14, y + 12, 2, x + 14, y + 12, 58);
  c.addColorStop(0, "rgba(255,240,190,.62)");
  c.addColorStop(1, "rgba(255,240,190,0)");
  g.fillStyle = c;
  g.fillRect(x, y, 120, 120);
  g.restore();
  trace(g);
  g.strokeStyle = seam || darken(tone, 0.5);
  g.lineWidth = 1.6;
  g.stroke();
}
const bone = (g, a, b, w = 3) => {
  g.lineCap = "round";
  g.strokeStyle = "#4a2d14";
  g.lineWidth = w;
  g.beginPath();
  g.moveTo(...a);
  g.lineTo(...b);
  g.stroke();
  g.strokeStyle = "#e0b56c";
  g.lineWidth = w * 0.42;
  g.beginPath();
  g.moveTo(a[0] - 0.5, a[1] - 0.6);
  g.lineTo(b[0] - 0.5, b[1] - 0.6);
  g.stroke();
};
const eyeDot = (g, x, y, r) => {
  g.fillStyle = "#fff8e6";
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
  g.fillStyle = "#14232c";
  g.beginPath();
  g.arc(x + r * 0.1, y + r * 0.34, r * 0.56, 0, TAU);
  g.fill();
  g.fillStyle = "#fff";
  g.beginPath();
  g.arc(x - r * 0.12, y + r * 0.06, r * 0.2, 0, TAU);
  g.fill();
};
/** The ring on the kite's chest is the exact point the silk leaves from: the sprite's centre. */
const ring = (g, x, y) => {
  g.lineWidth = 4.4;
  g.strokeStyle = "#3a2410";
  g.beginPath();
  g.arc(x, y, 5.6, 0, TAU);
  g.stroke();
  g.lineWidth = 2.4;
  g.strokeStyle = "#ffdf8c";
  g.stroke();
};

/** Heron: a long neck, two broad patched wings, looking down at her. */
export const heron = () =>
  bake.get("heron", 132, 132, (g) => {
    const t = DYE.heron;
    panel(g, [[66, 56], [22, 40], [3, 60], [30, 76], [66, 80]], t);
    panel(g, [[66, 56], [110, 40], [129, 60], [102, 76], [66, 80]], darken(t, 0.2));
    panel(g, [[24, 41], [40, 47], [36, 72], [12, 66]], "#f0d9a4");
    panel(g, [[94, 46], [109, 41], [120, 66], [98, 72]], mix("#e2c48c", t, 0.2));
    panel(g, [[66, 50], [79, 64], [66, 106], [53, 64]], lighten(t, 0.16));
    panel(g, [[59, 104], [73, 104], [80, 124], [66, 118], [52, 124]], "#f0d9a4");
    bone(g, [5, 60], [127, 60]);
    bone(g, [66, 22], [66, 114]);
    // Neck and head, curved over to look down.
    g.lineCap = "round";
    for (const [w, tone] of [[12, "#4a2d14"], [9, lighten(t, 0.12)], [3, "rgba(255,240,200,.6)"]]) {
      g.strokeStyle = tone;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(66, 54);
      g.bezierCurveTo(56, 40, 62, 26, 74, 18);
      g.stroke();
    }
    panel(g, [[68, 8], [84, 11], [90, 22], [78, 28], [67, 21]], "#f0d9a4");
    panel(g, [[86, 19], [103, 42], [80, 27]], "#e8a63a");
    panel(g, [[70, 9], [54, 1], [66, 15]], t);
    eyeDot(g, 80, 18, 4.6);
    ring(g, 66, 66);
  }, 1.2);

/** Swift: small, quick, forked tail, pleased with itself. */
export const swift = () =>
  bake.get("swift", 100, 80, (g) => {
    const t = DYE.swift;
    panel(g, [[50, 34], [22, 22], [2, 30], [26, 44], [50, 48]], t);
    panel(g, [[50, 34], [78, 22], [98, 30], [74, 44], [50, 48]], darken(t, 0.18));
    panel(g, [[50, 22], [61, 38], [50, 62], [39, 38]], lighten(t, 0.3));
    panel(g, [[48, 58], [40, 78], [50, 68], [60, 78], [52, 58]], darken(t, 0.3));
    g.fillStyle = darken(t, 0.45);
    for (const [x, y] of [[16, 30], [28, 34], [38, 40], [84, 30], [72, 34], [62, 40]]) {
      g.beginPath();
      g.arc(x, y, 2.4, 0, TAU);
      g.fill();
    }
    bone(g, [4, 30], [96, 30], 2.4);
    panel(g, [[41, 12], [59, 12], [62, 23], [50, 30], [38, 23]], lighten(t, 0.35));
    panel(g, [[46, 25], [54, 25], [50, 33]], DYE.heron);
    eyeDot(g, 45, 19, 3.6);
    eyeDot(g, 55, 19, 3.6);
    ring(g, 50, 40);
  }, 1.2);

/** The paper lantern of the last ribbon. */
export const lantern = (tone = "#f6c060") =>
  bake.get(`lantern${tone}`, 60, 76, (g) => {
    const c = g.createRadialGradient(30, 40, 2, 30, 40, 30);
    c.addColorStop(0, "#fffbe6");
    c.addColorStop(0.4, "#ffe39c");
    c.addColorStop(1, tone);
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(30, 38, 24, 27, 0, 0, TAU);
    g.fill();
    g.strokeStyle = alpha("#8a4a1c", 0.55);
    g.lineWidth = 1.3;
    for (let i = -2; i <= 2; i++) {
      g.beginPath();
      g.ellipse(30, 38 + i * 9, Math.sqrt(1 - (i * 9 / 27) ** 2) * 24, 3.4, 0, 0, Math.PI);
      g.stroke();
    }
    for (const y of [9, 63]) paint(g, "wood", (q) => rr(q, 18, y, 24, 6, 2), 18, y, 24, 6, { tone: "#7b4a26" });
  }, 1.2);

/** A bronze bell with a green edge and a band in its kite's dye. Its centre is the point that must be met. */
export const bell = (who) =>
  bake.get(`bell${who}`, 52, 56, (g) => {
    const shape = (q) => {
      q.beginPath();
      q.moveTo(20, 12);
      q.bezierCurveTo(12, 14, 13, 30, 6, 41);
      q.quadraticCurveTo(26, 48, 46, 41);
      q.bezierCurveTo(39, 30, 40, 14, 32, 12);
      q.quadraticCurveTo(26, 9, 20, 12);
      q.closePath();
    };
    g.strokeStyle = "#3a2410";
    g.lineWidth = 5;
    g.beginPath();
    g.arc(26, 8, 5, 0, TAU);
    g.stroke();
    g.strokeStyle = "#e0a83e";
    g.lineWidth = 2.4;
    g.stroke();
    paint(g, "brass", shape, 6, 9, 40, 38, { tone: "#b5792a", round: "x", drop: 2 });
    g.save();
    shape(g);
    g.clip();
    g.fillStyle = "rgba(45,140,120,.55)";
    g.fillRect(4, 39, 46, 9);
    g.fillStyle = DYE[who] || DYE.heron;
    g.fillRect(4, 25, 46, 8.5);
    if (who === "both") {
      g.fillStyle = DYE.swift;
      g.fillRect(26, 25, 24, 8.5);
    }
    g.fillStyle = "rgba(255,250,230,.4)";
    g.fillRect(4, 25, 46, 1.6);
    if (who === "swift" || who === "both") {
      g.fillStyle = "#4a2d14";
      for (let x = who === "both" ? 29 : 11; x < 46; x += 6) {
        g.beginPath();
        g.arc(x, 29.4, 1.6, 0, TAU);
        g.fill();
      }
    }
    g.restore();
    shape(g);
    g.strokeStyle = "#3a2410";
    g.lineWidth = 1.8;
    g.stroke();
  }, 1.2);

/** A mast is a pole of any height: one tall sprite, cut to length by the renderer. */
export const pole = () =>
  bake.get("pole", 18, 420, (g) => {
    paint(g, "wood", (q) => rr(q, 5, 0, 8, 420, 3), 5, 0, 8, 420, { tone: "#8a5a30", seed: 4 });
    for (let y = 16; y < 420; y += 46) {
      g.fillStyle = "#e6d3a2";
      g.fillRect(4, y, 10, 3);
      g.fillStyle = "rgba(60,34,12,.6)";
      g.fillRect(4, y + 3, 10, 1.5);
    }
  });
export const foot = (moves) =>
  bake.get(`foot${moves}`, 46, 34, (g) => {
    paint(g, "wood", (q) => rr(q, 5, 8, 36, 14, 3), 5, 8, 36, 14, { tone: moves ? "#a4652f" : "#6c7a72", drop: 2, seed: 6 });
    paint(g, moves ? "brass" : "metal", (q) => rr(q, 16, 0, 14, 24, 3), 16, 0, 14, 24, { tone: moves ? "#d39a35" : "#7f938f" });
    for (const x of [12, 34]) {
      g.fillStyle = "#2a2118";
      g.beginPath();
      g.arc(x, 24, 6, 0, TAU);
      g.fill();
      g.fillStyle = moves ? "#d9a441" : "#8aa09a";
      g.beginPath();
      g.arc(x - 0.8, 23.2, 3, 0, TAU);
      g.fill();
    }
    if (!moves) {
      // Iron wedges: this one stays where it is.
      g.fillStyle = "#3f524f";
      g.fillRect(2, 24, 42, 5);
    }
  });
export const stake = (tone) =>
  bake.get(`stake${tone}`, 60, 92, (g) => {
    paint(g, "wood", (q) => {
      q.beginPath();
      q.moveTo(17, 6);
      q.lineTo(26, 6);
      q.lineTo(26, 82);
      q.lineTo(21.500, 91);
      q.lineTo(17, 82);
      q.closePath();
    }, 17, 6, 9, 85, { tone: "#94602f", seed: 14 });
    paint(g, "cloth", (q) => {
      q.beginPath();
      q.moveTo(26, 9);
      q.quadraticCurveTo(42, 5, 57, 12);
      q.lineTo(48, 20);
      q.lineTo(56, 30);
      q.quadraticCurveTo(40, 25, 26, 31);
      q.closePath();
    }, 26, 6, 32, 26, { tone, fold: 12 });
    g.strokeStyle = "#f0dfb4";
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(16, 40);
    g.lineTo(27, 44);
    g.moveTo(16, 46);
    g.lineTo(27, 50);
    g.stroke();
  }, 1.1);

export const vane = () =>
  bake.get("vane", 74, 60, (g) => {
    paint(g, "metal", (q) => {
      q.beginPath();
      q.moveTo(4, 26);
      q.lineTo(20, 26);
      q.quadraticCurveTo(24, 8, 40, 14);
      q.lineTo(52, 6);
      q.lineTo(50, 18);
      q.lineTo(70, 22);
      q.lineTo(52, 32);
      q.quadraticCurveTo(38, 40, 24, 32);
      q.lineTo(4, 38);
      q.lineTo(12, 32);
      q.closePath();
    }, 4, 6, 66, 32, { tone: "#7f9a98", drop: 2 });
    paint(g, "brass", (q) => {
      q.beginPath();
      q.arc(37, 46, 7, 0, TAU);
    }, 30, 39, 14, 14, { tone: "#d39a35" });
  }, 1.1);

/** The gatehouse roof some kites start from: its ridge is exactly b up. */
export const gate = (h, stone, roof) =>
  bake.get(`gate${Math.round(h)}${stone}`, 84, h + 34, (g) => {
    const y = 30;
    paint(g, "stone", (q) => {
      q.beginPath();
      q.rect(12, y, 58, h + 6);
    }, 12, y, 58, h + 6, { tone: stone, seed: 5 });
    g.fillStyle = "#14313c";
    rr(g, 31, y + h - Math.min(34, h * 0.7), 20, 60, 10);
    g.fill();
    paint(g, "wood", (q) => {
      q.beginPath();
      q.moveTo(2, y + 9);
      q.lineTo(18, y - 1);
      q.lineTo(64, y - 1);
      q.lineTo(82, y + 9);
      q.closePath();
    }, 2, y - 1, 80, 11, { tone: roof, plank: 4 });
  });

/** A sign-board: a plank for rules, or paper pinned on one for a log or a list. */
export const board = (w, h, paper) =>
  bake.get(`board${Math.round(w)}x${Math.round(h)}${paper ? "p" : ""}`, w + 12, h + 16, (g) => {
    g.strokeStyle = "#5b3a1f";
    g.lineWidth = 2.4;
    paint(g, "wood", (q) => rr(q, 4, 6, w, h, 6), 4, 6, w, h, { tone: "#6d4323", plank: 22, drop: 4, seed: 12 });
    if (paper) {
      g.save();
      g.translate(4 + w / 2, 6 + h / 2);
      g.rotate(-0.008);
      g.fillStyle = "#f2e6c8";
      g.shadowColor = "rgba(20,10,0,.5)";
      g.shadowBlur = 5;
      rr(g, -w / 2 + 8, -h / 2 + 7, w - 16, h - 14, 3);
      g.fill();
      g.shadowBlur = 0;
      const c = g.createLinearGradient(-w / 2, 0, w / 2, 0);
      c.addColorStop(0, "rgba(255,255,240,.4)");
      c.addColorStop(1, "rgba(140,100,40,.18)");
      g.fillStyle = c;
      g.fill();
      g.restore();
    }
    for (const x of [13, w - 5]) {
      g.fillStyle = "#e3b04a";
      g.beginPath();
      g.arc(x, 13, 3, 0, TAU);
      g.fill();
    }
  });

/** The parapet goat. Body and head apart, so it can chew and look. */
export const goatBody = () =>
  bake.get("goat", 78, 62, (g) => {
    const wool = "#efe3c6";
    g.fillStyle = "#4c4338";
    for (const x of [20, 28, 48, 55]) g.fillRect(x, 40, 5, 20);
    g.fillStyle = "#2b241c";
    for (const x of [20, 28, 48, 55]) g.fillRect(x, 56, 6, 5);
    paint(g, "cloth", (q) => {
      q.beginPath();
      q.moveTo(12, 24);
      q.quadraticCurveTo(16, 12, 36, 14);
      q.quadraticCurveTo(60, 11, 66, 22);
      q.quadraticCurveTo(68, 40, 58, 46);
      q.quadraticCurveTo(38, 52, 18, 46);
      q.quadraticCurveTo(9, 38, 12, 24);
    }, 10, 12, 58, 38, { tone: wool, fold: 60, edge: 2.6 });
    g.fillStyle = wool;
    g.beginPath();
    g.ellipse(67, 20, 8, 3.4, -0.8, 0, TAU);
    g.fill();
  }, 1.1);
export const goatHead = () =>
  bake.get("goathead", 48, 52, (g) => {
    const wool = "#f4ead0";
    g.lineCap = "round";
    g.strokeStyle = "#8d7a58";
    g.lineWidth = 4;
    for (const d of [0, 7]) {
      g.beginPath();
      g.moveTo(24 + d, 15);
      g.quadraticCurveTo(28 + d, 2, 39 + d * 0.6, 4);
      g.stroke();
    }
    paint(g, "cloth", (q) => {
      q.beginPath();
      q.moveTo(31, 13);
      q.quadraticCurveTo(40, 22, 32, 30);
      q.quadraticCurveTo(20, 38, 9, 36);
      q.quadraticCurveTo(3, 31, 9, 25);
      q.quadraticCurveTo(18, 11, 31, 13);
    }, 4, 11, 36, 26, { tone: wool, fold: 60, edge: 2 });
    g.fillStyle = "#d9c79e";
    g.beginPath();
    g.ellipse(39, 20, 9, 3.6, 0.3, 0, TAU);
    g.fill();
    g.fillStyle = "#e6d8b4";
    g.beginPath();
    g.moveTo(10, 35);
    g.quadraticCurveTo(12, 48, 17, 48);
    g.quadraticCurveTo(18, 40, 19, 35);
    g.fill();
    g.fillStyle = "#1c1a16";
    g.beginPath();
    g.ellipse(21, 21, 2.8, 3, 0, 0, TAU);
    g.ellipse(6.500, 29, 1.300, 1.6, 0, 0, TAU);
    g.fill();
    g.fillStyle = "#fff";
    g.beginPath();
    g.arc(20.200, 20, 0.9, 0, TAU);
    g.fill();
  }, 1.1);

/** Rolls of silk in the basket: how many posts are still in it can be counted, not read. */
export const basket = () =>
  bake.get("basket", 96, 40, (g) => {
    paint(g, "wood", (q) => {
      q.beginPath();
      q.moveTo(4, 10);
      q.lineTo(92, 10);
      q.lineTo(84, 38);
      q.lineTo(12, 38);
      q.closePath();
    }, 4, 10, 88, 28, { tone: "#a97a3c", plank: 7, drop: 2 });
  });
export const roll = () =>
  bake.get("roll", 18, 26, (g) => {
    paint(g, "cloth", (q) => rr(q, 2, 2, 13, 22, 5), 2, 2, 13, 22, { tone: "#f0e4c4", fold: 13 });
    g.fillStyle = "#b99a5c";
    g.beginPath();
    g.ellipse(8.5, 5, 3, 2, 0, 0, TAU);
    g.fill();
  });

/** A word painted once and copied: axis numbers, tags, slates. */
export function word(ctx, text, x, y, size, color, align = 0.5, weight = 700, halo = "") {
  const s = bake.get(`w${size}${color}${weight}${halo}${text}`, wide(ctx, text, size, weight) + 6, size * 1.5, (g, w, h) => {
    g.font = `${weight} ${size}px ${FONT}`;
    g.textBaseline = "middle";
    if (halo) {
      g.strokeStyle = halo;
      g.lineWidth = 4;
      g.lineJoin = "round";
      g.strokeText(text, 3, h / 2 + size * 0.04);
    }
    g.fillStyle = color;
    g.fillText(text, 3, h / 2 + size * 0.04);
  });
  ctx.drawImage(s.img, x - s.w * align, y - s.h / 2, s.w, s.h);
  return s.w;
}
const widths = new Map();
export function wide(ctx, text, size, weight = 700) {
  const k = `${size}|${weight}|${text}`;
  let w = widths.get(k);
  if (w === undefined) {
    ctx.save();
    ctx.font = `${weight} ${size}px ${FONT}`;
    w = ctx.measureText(text).width;
    ctx.restore();
    if (widths.size > 900) widths.clear();
    widths.set(k, w);
  }
  return w;
}
/** A small enamel tag with a word on it. */
export function tag(ctx, text, x, y, size, edge, align = 0) {
  const w = wide(ctx, text, size) + 18;
  const s = bake.get(`t${size}${edge}${text}`, w + 8, size + 20, (g, sw, sh) => {
    g.fillStyle = "rgba(2,13,18,.35)";
    rr(g, 5, 6, w, sh - 9, 8);
    g.fill();
    g.fillStyle = "#0c2b39";
    rr(g, 3, 3, w, sh - 9, 8);
    g.fill();
    g.strokeStyle = edge;
    g.lineWidth = 2;
    g.stroke();
    g.font = `700 ${size}px ${FONT}`;
    g.textBaseline = "middle";
    g.textAlign = "center";
    g.fillStyle = "#fff4d6";
    g.fillText(text, 3 + w / 2, 3 + (sh - 9) / 2 + size * 0.05);
  });
  ctx.drawImage(s.img, x - s.w * align, y - s.h / 2, s.w, s.h);
  return s.w;
}
