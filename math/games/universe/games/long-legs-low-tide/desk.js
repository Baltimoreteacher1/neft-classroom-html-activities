// Long Legs, Low Tide — the bench seen close, beside the open console. It shows what is
// there and what the student typed, piece by piece. It never prints a count or a total.

import { motion } from "../../runtime/cast.js";
import { clamp01, inOut } from "../../runtime/feel.js";
import { alpha } from "../../runtime/palette.js";
import { bake } from "./scenery.js";
import { canes, CANE, DYES, Head } from "./creature.js";
import { settled } from "./acts.js";
import { digits, metres, places } from "./math.js";

const TAU = Math.PI * 2;
const friend = new Head();
/** The creature watches the work from the corner of the bench, where there is room for it. */
function watch(ctx, b, t, look) {
  const k = Math.min(1.5, b.w / 260);
  friend.draw(ctx, b.x + b.w - 92 * k, b.y + b.h + 22, k, { t, mood: look ? "glad" : "calm", lookX: 0.8, lookY: look ? -0.7 : -0.2, seed: 5 });
}
const INK = "#fff4d6";

function words(ctx, text, x, y, o = {}) {
  ctx.font = `${o.w || 700} ${o.s || 15}px system-ui, sans-serif`;
  ctx.textAlign = o.a || "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = o.c || INK;
  ctx.fillText(text, x, y, o.max);
}

/** The part of the stage the console leaves free. */
export function room(view, cover) {
  const wide = view.mode === "wide";
  return { x: 12, y: wide ? 78 : view.mode === "stack" ? 8 : 8, r: view.W - cover.r - 10, b: view.H - cover.b - 8 };
}

export function drawDesk(ctx, w, view, cover, t, draft, say) {
  const q = room(view, cover);
  const [W, H] = [q.r - q.x, q.b - q.y];
  if (W < 120 || H < 80) return;
  const s = bake.get(`desk${Math.round(W)}x${Math.round(H)}`, W, H, (g) => {
    g.beginPath();
    g.roundRect(0, 0, W, H, 14);
    g.clip();
    const v = g.createLinearGradient(0, 0, W * 0.5, H);
    v.addColorStop(0, "#28656a");
    v.addColorStop(1, "#123d47");
    g.fillStyle = v;
    g.fillRect(0, 0, W, H);
    g.strokeStyle = "rgba(255,240,200,.06)";
    g.lineWidth = 1;
    for (let i = -H; i < W; i += 9) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i + H, H);
      g.moveTo(i + H, 0);
      g.lineTo(i, H);
      g.stroke();
    }
    g.strokeStyle = "#c98d47";
    g.lineWidth = 8;
    g.beginPath();
    g.roundRect(2, 2, W - 4, H - 4, 13);
    g.stroke();
    g.strokeStyle = "rgba(255,236,186,.55)";
    g.lineWidth = 1.6;
    g.stroke();
  });
  ctx.drawImage(s.img, q.x, q.y, s.w, s.h);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(q.x, q.y, W, H, 14);
  ctx.clip();
  const box = { x: q.x + 16, y: q.y + 14, w: W - 32, h: H - 28 };
  ({ legs: legsDesk, strides: stridesDesk, spine: spineDesk, mat: matDesk })[w.act.k](ctx, settled(w.act, draft || {}), w.set, box, t, draft || {}, say);
  ctx.restore();
}

/** Canes of one size in a tray: tens are bound with a red cord, the rest lie loose. */
function pile(ctx, x, y, w, h, count, tier) {
  const rafts = Math.floor(count / 10);
  const ones = count % 10;
  const items = rafts + (ones ? Math.ceil(ones / 5) : 0);
  if (!items) return;
  const cols = Math.max(1, Math.min(items, Math.ceil(Math.sqrt((items * w) / (h * 1.35)))));
  const rows = Math.ceil(items / cols);
  const cw = Math.min(w / cols, 120);
  const ch = Math.min(h / rows, 104);
  const len = Math.min(ch * 0.82, [90, 80, 62, 40][tier]);
  const thin = Math.max(1.6, Math.min(7, (cw * 0.8) / 14));
  const ox = x + (w - cw * cols) / 2;
  const oy = y + (h - ch * rows) / 2;
  const segs = [];
  const cords = [];
  for (let i = 0; i < items; i++) {
    const cx = ox + ((i % cols) + 0.5) * cw;
    const cy = oy + (Math.floor(i / cols) + 0.5) * ch;
    const raft = i < rafts;
    const n = raft ? 10 : Math.min(5, ones - (i - rafts) * 5);
    const gap = raft ? (cw * 0.8) / 10 : (cw * 0.8) / 5.4;
    for (let k = 0; k < n; k++) {
      const px = cx + (k - (raft ? 4.5 : 2)) * gap;
      segs.push(px, cy - len / 2, px, cy + len / 2);
    }
    if (raft) cords.push(cx - cw * 0.41, cy - len * 0.2, cx + cw * 0.41, cy - len * 0.2, cx - cw * 0.41, cy + len * 0.2, cx + cw * 0.41, cy + len * 0.2);
  }
  canes(ctx, segs, thin);
  ctx.strokeStyle = "#a8492e";
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < cords.length; i += 4) {
    ctx.moveTo(cords[i], cords[i + 1]);
    ctx.lineTo(cords[i + 2], cords[i + 3]);
  }
  ctx.stroke();
}
function tray(ctx, x, y, w, h, on) {
  ctx.fillStyle = on ? "#7c5530" : "rgba(90,62,36,.75)";
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.fillStyle = on ? "#4d3520" : "rgba(50,36,24,.85)";
  ctx.beginPath();
  ctx.roundRect(x + 5, y + 5, w - 10, h - 10, 7);
  ctx.fill();
  if (on) {
    ctx.strokeStyle = "#f2c15b";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 10);
    ctx.stroke();
  }
}
const TIER = { 1000: 0, 100: 1, 10: 2, 1: 3 };

function legsDesk(ctx, a, set, b, t, draft) {
  const i = set.deals.length;
  const T = a.sizes.length;
  const side = b.w > b.h * 1.15;
  const tw = side ? b.w * 0.56 : b.w;
  const th = side ? b.h : b.h * 0.56;
  // Trays: the open one is large; those still to come wait small on the right.
  const later = T - 1 - i;
  const sw = later > 0 ? Math.min(74, tw * 0.17) : 0;
  const mainW = tw - (later > 0 ? later * (sw + 6) : 0);
  if (i < T) {
    const nTall = 24;
    tray(ctx, b.x, b.y + nTall, mainW, th - nTall, true);
    words(ctx, `${a.sizes[i]} cm`, b.x + mainW / 2, b.y + 10);
    pile(ctx, b.x + 12, b.y + nTall + 10, mainW - 24, th - nTall - 20, set.have[i], TIER[a.sizes[i]]);
    for (let j = i + 1; j < T; j++) {
      const x = b.x + mainW + 6 + (j - i - 1) * (sw + 6);
      words(ctx, `${a.sizes[j]}`, x + sw / 2, b.y + 10, { s: 14 });
      tray(ctx, x, b.y + nTall, sw, Math.min(th - nTall, 120), false);
      pile(ctx, x + 8, b.y + nTall + 8, sw - 16, Math.min(th - nTall, 120) - 16, a.start[j], TIER[a.sizes[j]]);
    }
  } else {
    // The last tray, with whatever stayed in it.
    const last = set.deals[T - 1];
    tray(ctx, b.x, b.y + 24, tw, th - 24, false);
    words(ctx, "1 cm", b.x + tw / 2, b.y + 10);
    pile(ctx, b.x + 12, b.y + 34, tw - 24, th - 44, last.have - last.each * set.n, 3);
  }
  rack(ctx, a, set, side ? { x: b.x + tw + 12, y: b.y, w: b.w - tw - 12, h: b.h } : { x: b.x, y: b.y + th + 8, w: b.w, h: b.h - th - 8 }, side, draft, t);
}
/** The front legs being built, one lashed piece on the next, all at one scale. */
function rack(ctx, a, set, b, tall, draft, t) {
  // The canes of the last deal slide in, leg after leg.
  const m = set.deals.length;
  if (m !== rack.n) rack.at = t;
  rack.n = m;
  const slide = (i) => (motion.calm ? 0 : (1 - inOut(clamp01((t - rack.at) * 3.4 - (i / Math.max(1, set.n)) * 1.2))) * 130);
  const n = set.n || Math.min(30, Math.max(0, draft.n || 0));
  ctx.fillStyle = "rgba(6,26,34,.45)";
  ctx.beginPath();
  ctx.roundRect(b.x, b.y, b.w, b.h, 9);
  ctx.fill();
  if (!n) return;
  const long = (tall ? b.h : b.w) - 18;
  const wide = (tall ? b.w : b.h) - 14;
  const k = long / a.rack;
  const gap = Math.min(wide / n, 40);
  const off = (wide - gap * n) / 2 + gap / 2;
  const th = Math.max(2, Math.min(7, gap * 0.5));
  const at = (i, d) => (tall ? [b.x + 7 + off + i * gap, b.y + 9 + d] : [b.x + 9 + d, b.y + 7 + off + i * gap]);
  // Holes for the legs, so it is clear how many there are.
  ctx.fillStyle = "rgba(255,244,214,.75)";
  for (let i = 0; i < n; i++) {
    const [x, y] = at(i, 0);
    ctx.beginPath();
    ctx.arc(x, y, Math.min(4, gap * 0.3), 0, TAU);
    ctx.fill();
  }
  const segs = [];
  const knots = [];
  for (let i = 0; i < n; i++) {
    let d = 0;
    set.deals.forEach((x, j) => {
      for (let p = 0; p < x.each && d * k < long * 1.2; p++) {
        const z = j === m - 1 ? slide(i) : 0;
        const [x0, y0] = at(i, d * k + z);
        d += a.sizes[j];
        const [x1, y1] = at(i, d * k + z);
        segs.push(x0, y0, x1, y1);
        if (a.sizes[j] > 1) knots.push(x1, y1);
      }
    });
  }
  if (segs.length) canes(ctx, segs, th);
  ctx.fillStyle = "#1f7f7a";
  for (let i = 0; i < knots.length; i += 2) ctx.fillRect(knots[i] - (tall ? th * 0.75 : 1.4), knots[i + 1] - (tall ? 1.4 : th * 0.75), tall ? th * 1.5 : 2.8, tall ? 2.8 : th * 1.5);
}

function stridesDesk(ctx, a, _set, b, t, draft) {
  const P = draft.P;
  const T = draft.T;
  const Q = draft.Q;
  const low = b.h < 150;
  if (!a.only) {
    const r = Math.min(b.w * 0.2, b.h * (low ? 0.34 : 0.24));
    const [cx, cy] = [b.x + r + 14, b.y + r + 12];
    ctx.fillStyle = "#8d6238";
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#d9a548";
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.82, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#123d47";
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.16, 0, TAU);
    ctx.fill();
    const p = Math.min(180, Math.ceil(P || 0));
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(1, Math.min(5, (r * 3) / (p || 1)));
    ctx.beginPath();
    for (let i = 0; i < p; i++) {
      const u = (i / P) * TAU - Math.PI / 2;
      ctx.moveTo(cx + Math.cos(u) * r * 0.9, cy + Math.sin(u) * r * 0.9);
      ctx.lineTo(cx + Math.cos(u) * r * 1.13, cy + Math.sin(u) * r * 1.13);
    }
    ctx.stroke();
    // The cord with as many teeth as were asked for, folded back and forth.
    const x0 = cx + r * 1.25 + 14;
    const wide = b.x + b.w - x0;
    const teeth = Math.min(900, Math.ceil(T || 0));
    const rows = Math.max(1, Math.min(9, Math.ceil(teeth / 60)));
    const per = Math.ceil(teeth / rows) || 1;
    const rh = Math.min(26, (r * 2) / rows);
    ctx.strokeStyle = "#f0dcae";
    for (let j = 0; j < rows && teeth; j++) {
      const n = Math.min(per, teeth - j * per);
      const y = cy - r + (j + 0.6) * rh;
      const step = Math.min(12, wide / per);
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.lineTo(x0 + n * step, y);
      ctx.stroke();
      ctx.lineWidth = Math.min(2.4, step * 0.5);
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        ctx.moveTo(x0 + (i + 0.5) * step, y);
        ctx.lineTo(x0 + (i + 0.5) * step, y + Math.min(8, rh * 0.4));
      }
      ctx.stroke();
    }
    b = { ...b, y: b.y + r * 2 + 26, h: b.h - r * 2 - 26 };
  }
  if (b.h > 150) watch(ctx, b, t, Q > 0);
  // Boards in a stack, ten to a row.
  const q = Math.min(200, Q || 0);
  const rows = Math.ceil(q / 10);
  const bw = Math.min(44, (b.w - 18) / 10);
  const bh = Math.max(4, Math.min(18, (b.h - 8) / Math.max(rows, 3) - 3));
  ctx.fillStyle = "#e2b56c";
  ctx.strokeStyle = CANE.ink;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let i = 0; i < q; i++) {
    const part = Math.min(1, q - i);
    ctx.rect(b.x + (i % 10) * bw + (i % 10 > 4 ? 12 : 0), b.y + Math.floor(i / 10) * (bh + 3), (bw - 4) * part, bh);
  }
  ctx.fill();
  ctx.stroke();
}

function spineDesk(ctx, a, _set, b, t, draft) {
  if (!a.trays && b.h > 200) watch(ctx, b, t, draft.x > 0 || draft.K > 0);
  // The poles at one true scale; under them what the student fetched, or where the saw stands.
  const list = a.way === "join" ? (a.parts.length ? a.parts : a.from) : a.way === "saw" ? [a.pole] : [a.spar, a.mast];
  const most = a.parts?.length ? a.parts.reduce((s, x) => s + x, 0) : Math.max(...list);
  const k = (b.w - 8) / most;
  const top = Math.min(34, b.h * 0.16);
  list.forEach((p, i) => {
    const y = b.y + 24 + i * (top + 12);
    const x = b.x + 4;
    canes(ctx, [x, y, x + p * k, y], Math.min(13, top * 0.4));
    ctx.fillStyle = "#1f7f7a";
    for (let m = 100; m < p; m += 100) ctx.fillRect(x + m * k - 1.5, y - 7, 3, 14);
    words(ctx, `${metres(p * 10)} m`, x + Math.max(30, (p * k) / 2), y - 15, { s: 14 });
    const saws = a.way === "saw" || (a.way === "choose" && draft.way === "mast" && i === 1);
    if (saws && draft.x > 0) {
      const cut = x + (p - Math.min(p, draft.x / 1e4)) * k;
      ctx.fillStyle = "rgba(9,32,44,.62)";
      ctx.fillRect(cut, y - 9, x + p * k - cut, 18);
      ctx.fillStyle = "#e9efe9";
      ctx.beginPath();
      ctx.moveTo(cut - 3, y - 13);
      ctx.lineTo(cut + 3, y - 13);
      ctx.lineTo(cut + 3, y + 26);
      ctx.lineTo(cut - 3, y + 20);
      ctx.fill();
      ctx.fillStyle = DYES[0];
      ctx.fillRect(cut - 7, y + 20, 14, 10);
    }
    if (a.way === "choose" && draft.way === "spar" && i === 0 && draft.x > 0) canes(ctx, [x + p * k + 3, y, x + (p + draft.x / 1e4) * k, y], Math.min(11, top * 0.34), true);
  });
  if (!a.trays || !a.parts.length) return;
  const y = b.y + 24 + list.length * (top + 12);
  const h = b.b === undefined ? b.h - (y - b.y) : 0;
  if (h < 46) return;
  const c = draft.c || [0, 0, 0];
  const w = (b.w - 16) / 3;
  [100, 10, 1].forEach((size, i) => {
    const x = b.x + i * (w + 8);
    words(ctx, size === 100 ? "1 m" : `${size} cm`, x + w / 2, y + 2, { s: 14 });
    tray(ctx, x, y + 14, w, h - 14, true);
    pile(ctx, x + 8, y + 22, w - 16, h - 30, Math.min(99, c[i] || 0), i + 1);
  });
}

/** What one square meter shows: its side on the screen and one patch at true size in it. No lines to count. */
export function meter(a, s) {
  return { s, w: s / 10 ** places(a.a), h: s / 10 ** places(a.b) };
}
export function matDesk(ctx, a, _set, b, t, draft, say) {
  if (a.frames && !a.a) {
    // The frames on offer, all at one scale.
    const rows = a.frames.length;
    const long = Math.max(...a.frames.map((f) => f[0]));
    const deep = a.frames.reduce((s, f) => s + f[1], 0);
    const k = Math.min((b.w - 12) / long, Math.max(20, b.h - rows * 32) / deep, 0.3);
    let y = b.y + 4;
    for (const [x, d] of a.frames) {
      words(ctx, say("frame", { a: metres(x), b: metres(d) }), b.x + 5, y + 8, { a: "left" });
      y += 22;
      ctx.fillStyle = "#0b2c36";
      ctx.fillRect(b.x + 5, y, x * k, d * k);
      ctx.strokeStyle = CANE.tone;
      ctx.lineWidth = 4;
      ctx.strokeRect(b.x + 5, y, x * k, d * k);
      y += d * k + 10;
    }
    return;
  }
  if (a.A) {
    // Typed sides beside the opening between the rocks, at one scale.
    const k = Math.min((b.w - 12) / 3000, (b.h - 34) / 2100);
    const [x, y] = [b.x + 6, b.y + 26];
    ctx.setLineDash([7, 6]);
    ctx.strokeStyle = "#f2c15b";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(x, y, a.ga * k, a.gb * k);
    ctx.setLineDash([]);
    words(ctx, say("gap", { ga: metres(a.ga), gb: metres(a.gb) }), x, b.y + 9, { a: "left", max: b.w - 8 });
    const [p, q] = [Math.min(9000, (draft.a || 0) / 1000), Math.min(9000, (draft.b || 0) / 1000)];
    if (p && q) weave(ctx, x, y, p * k, q * k, 100 * k);
    return;
  }
  if (b.h > 260) watch(ctx, b, t, draft.p > 0);
  // The frame with its cut marks, next to one square meter.
  const u = a.calf ? 0.1 : 1;
  const [m, n] = [digits(a.a), digits(a.b)];
  const k = Math.min((b.w - 70) / Math.max(a.a, 1), (b.h - 40) / Math.max(a.b, 260 * u));
  const [fw, fh] = [a.a * k, a.b * k];
  const x = b.x + 56;
  const y = b.y + 26;
  ctx.fillStyle = "#0b2c36";
  ctx.fillRect(x, y, fw, fh);
  ctx.strokeStyle = CANE.ink;
  ctx.lineWidth = 9;
  ctx.strokeRect(x, y, fw, fh);
  ctx.strokeStyle = CANE.tone;
  ctx.lineWidth = 5.5;
  ctx.strokeRect(x, y, fw, fh);
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.min(2, (fw / m) * 0.4);
  ctx.beginPath();
  for (let i = 0; i <= m; i++) {
    ctx.moveTo(x + (i / m) * fw, y - 3);
    ctx.lineTo(x + (i / m) * fw, y + (i % 10 ? 7 : 12));
  }
  for (let i = 0; i <= n; i++) {
    ctx.moveTo(x - 3, y + (i / n) * fh);
    ctx.lineTo(x + (i % 10 ? 7 : 12), y + (i / n) * fh);
  }
  ctx.stroke();
  // One patch, tied in the corner.
  ctx.fillStyle = "#d8b062";
  ctx.fillRect(x + 1, y + 1, Math.max(2, fw / m - 1), Math.max(2, fh / n - 1));
  words(ctx, `${metres(a.a)} m`, x + fw / 2, b.y + 8);
  words(ctx, `${metres(a.b)} m`, b.x + 24, y + fh / 2, { s: 14, max: 48 });
  // What a square meter is, at a scale of its own.
  const left = b.y + b.h - (y + fh) - 34;
  if (left > 56) {
    const s = Math.min(left, 150, b.w * 0.4);
    const sy = b.y + b.h - s - 2;
    ctx.fillStyle = alpha("#d8b062", 0.28);
    ctx.fillRect(x, sy, s, s);
    ctx.strokeStyle = "#f2c15b";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(x - 1.5, sy - 1.5, s + 3, s + 3); // around the square, not over its edge
    words(ctx, "1 m²", x + s / 2, sy - 12);
    // One patch at its true size, alone: how many of them there are is the student's to say.
    const one = meter(a, s);
    ctx.fillStyle = "#fff4d6";
    ctx.fillRect(x, sy, one.w, one.h);
  }
}
function weave(ctx, x, y, w, h, s) {
  ctx.fillStyle = "rgba(216,176,98,.86)";
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "rgba(90,58,20,.45)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = s; i < w; i += s) {
    ctx.moveTo(x + i, y);
    ctx.lineTo(x + i, y + h);
  }
  for (let i = s; i < h; i += s) {
    ctx.moveTo(x, y + i);
    ctx.lineTo(x + w, y + i);
  }
  ctx.stroke();
  ctx.strokeStyle = CANE.ink;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
}
