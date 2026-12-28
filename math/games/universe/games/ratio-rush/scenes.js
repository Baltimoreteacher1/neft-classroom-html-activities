// Ratio Rush — one scene per kind of signal. Each draws what the signal states
// (nothing that answers it) and, once the student has written their values,
// exactly what those values do. Reads the world, never writes it.
//
// A scene stands to the right of its signal: x 60..430 is in view beside an open
// console; what a run travels to lies `span` miles on.

import { label, PAL } from "../../runtime/art.js";
import { glow } from "../../runtime/light.js";
import { paint, put, rr, Baker } from "../../runtime/materials.js";
import { motion } from "../../runtime/cast.js";
import { branchTime, F, GRID, money } from "./acts.js";
import { amountText, timeFor } from "./math.js";
import { LOWER, MI, RAIL, UPPER } from "./levels.js";
import { minutesAt } from "./rules.js";
import { SAMPLE, sampleBox } from "./place.js";
import { car, engine, hand, track } from "./render.js";

const bake = new Baker();
const num = (f) => f.n / f.d;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/** What a signal is showing: its run in motion, the run that cleared it, or nothing yet. */
export function stateOf(w, s) {
  const r = w.run?.stop === s.id ? w.run : null;
  if (r) {
    const el = w.tick - r.t0;
    return { v: r.v, form: r.form, p: clamp(el / r.dur), m: minutesAt(r, el), out: r.out, live: true };
  }
  if (s.done && s.last) return { v: s.last.v, form: s.last.form, p: 1, m: 999, out: 1, live: false };
  return null;
}

// ---------- the writing layer ----------
// No sign or number is ever covered: scenes only queue their writing, and it is
// painted after the whole world (trains, crews, confetti included). Only the
// signal being worked writes anything, so two signals' signs never pile up.

/** Queued writing and judged badges, with the world box each one takes. */
export const ink = [];
let writing = true;
export function startInk() {
  ink.length = 0;
}
export function setWriting(on) {
  writing = on;
}
export function flush(ctx) {
  for (const item of ink) item.paint?.(ctx);
}

/**
 * Something countable that writing must stay off. With a picture it is also
 * painted over the world, so the engine never stands on the student's work.
 */
function thing(ctx, x, y, w, h, name, paint) {
  // Painted over the world even while its signal is being left, so the engine
  // passes behind it; only the worked signal's pictures shape the framing.
  ink.push({ x, y, w, h, thing: true, quiet: !writing, name, paint });
}

/** A line of text on its own dark chip. */
function text(ctx, str, x, y, size = 16, color = PAL.cream, tick = false, stay = false) {
  if (!writing) return;
  ctx.save();
  ctx.font = `700 ${size}px "Atkinson Hyperlegible", system-ui, sans-serif`;
  const w = ctx.measureText(str).width + 6;
  ctx.restore();
  const h = size + 2;
  ink.push({
    x: x - w / 2,
    y: y - h / 2,
    w,
    h,
    name: str,
    tick,
    stay,
    paint(c) {
      c.fillStyle = "rgba(6,27,39,0.82)";
      rr(c, x - w / 2, y - h / 2, w, h, 4);
      c.fill();
      label(c, str, x, y, size, color);
    },
  });
}

/** A sign board: enamel on posts, with lines of text centred on it. */
function board(ctx, x, y, w, h, lines, o = {}) {
  if (o.legs) {
    ctx.fillStyle = "#6d4a30";
    for (const lx of [w * 0.18, w * 0.82]) ctx.fillRect(x - w / 2 + lx, y + h - 2, 8, o.legs);
  }
  if (!writing) return;
  const s = bake.get(`board:${w}x${h}:${o.tone || ""}`, w + 12, h + 12, (g) => {
    paint(g, "brass", (c) => rr(c, 2, 2, w, h, 10), 2, 2, w, h, { drop: 3 });
    paint(g, "enamel", (c) => rr(c, 7, 7, w - 10, h - 10, 7), 7, 7, w - 10, h - 10, { tone: o.tone || "#123a4a" });
  });
  const size = o.size || 18;
  const step = size + 7;
  ink.push({
    x: x - w / 2,
    y,
    w,
    h,
    name: lines.join(" / "),
    paint(c) {
      put(c, s, x - w / 2 - 2, y - 2);
      lines.forEach((line, i) =>
        label(c, line, x, y + h / 2 + (i - (lines.length - 1) / 2) * step, size, i && o.second ? o.second : o.color || PAL.cream),
      );
    },
  });
}

/** A tick or cross badge for one judged thing. */
/** `pinned`: it marks one spot in a picture, and stays on that spot. */
function mark(ctx, x, y, ok, pinned = false) {
  if (!writing) return;
  ink.push({ x: x - 15, y: y - 15, w: 30, h: 30, name: ok ? "tick" : "cross", tick: pinned, paint: (c) => badge(c, x, y, ok) });
}

function badge(ctx, x, y, ok) {
  ctx.fillStyle = ok ? "#2f8f6a" : "#c2562f";
  ctx.beginPath();
  ctx.arc(x, y, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PAL.cream;
  ctx.lineWidth = 4;
  ctx.beginPath();
  if (ok) {
    ctx.moveTo(x - 7, y);
    ctx.lineTo(x - 2, y + 6);
    ctx.lineTo(x + 8, y - 6);
  } else {
    ctx.moveTo(x - 6, y - 6);
    ctx.lineTo(x + 6, y + 6);
    ctx.moveTo(x + 6, y - 6);
    ctx.lineTo(x - 6, y + 6);
  }
  ctx.stroke();
}

/** Mile posts along the line, numbered from the signal. */
function miles(ctx, ox, span, y, words) {
  for (let m = 1; m <= span; m++) {
    const x = ox + m * MI;
    ctx.fillStyle = "#e9dfc4";
    ctx.fillRect(x - 2.5, y + 42, 5, 10);
    text(ctx, m === span ? `${m} ${words.mi}` : String(m), x, y + 64, 16, PAL.cream, true);
  }
}

/** Minutes gone by in a run: it counts up, never down. */
function clock(ctx, st, x, y, words) {
  if (st?.live && st.out === undefined) text(ctx, `${Math.floor(st.m)} ${words.min}`, x, y, 22, PAL.tealGlow);
}

function crane(ctx, x, drop, lit) {
  const s = bake.get("crane", 150, 300, (g) => {
    for (const lx of [8, 126])
      paint(g, "metal", (c) => c.rect(lx, 20, 14, 278), lx, 20, 14, 278, { tone: "#c9932f", round: "x" });
    paint(g, "metal", (c) => rr(c, 2, 8, 146, 20, 5), 2, 8, 146, 20, { tone: "#c9932f", drop: 3 });
    g.strokeStyle = "rgba(20,40,48,.55)";
    g.lineWidth = 2;
    for (let px = 14; px < 130; px += 24) {
      g.beginPath();
      g.moveTo(px, 10);
      g.lineTo(px + 24, 26);
      g.stroke();
    }
  });
  put(ctx, s, x - 75, RAIL - 290);
  ctx.strokeStyle = "#22343c";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, RAIL - 266);
  ctx.lineTo(x, RAIL - 266 + drop);
  ctx.stroke();
  ctx.fillStyle = lit ? PAL.ok : "#d9734e";
  rr(ctx, x - 22, RAIL - 266 + drop, 44, 16, 5);
  ctx.fill();
}

const ratio = (a, at, b, bt) => `${a} ${at} : ${b} ${bt}`;

// ---------- couple ----------
function couple(ctx, { s, st, ox, t, view }) {
  const { words } = view;
  const f = st?.form || s.form;
  const end = ox + s.span * MI;
  track(ctx, ox - 300, end + 100, UPPER);
  const them = st ? Math.min(s.span, (st.m * f.partner.d) / f.partner.t) : 0;
  engine(ctx, ox + them * MI - 20 * (1 - clamp(them)), UPPER, { t, tone: "#b9572f", trim: "#f4ecd8", scale: 0.7 });
  board(ctx, ox + 170, UPPER - 150, 280, 74, [view.name(s.id), ratio(f.partner.d, words.mi, f.partner.t, words.min)], { second: PAL.gold, legs: 0 });
  if (st) board(ctx, ox + 170, RAIL + 80, 250, 44, [`${words.you}: ${ratio(num(st.v.d), words.mi, num(st.v.t), words.min)}`], { tone: "#0f4f4c" });
  miles(ctx, ox, s.span, RAIL, words);
  clock(ctx, st, ox + 500, UPPER - 118, words);
  crane(ctx, end + 40, st?.out !== undefined ? (st.out ? 180 : 40) : 30, st?.out === 1 || (s.done && !st));
  hand(ctx, s.i, end + 160, RAIL, t, st?.out === 1 ? "glad" : st?.out === 0 ? "sad" : "wait");
}

// ---------- junction ----------
function junction(ctx, { s, st, ox, t, view }) {
  const { words } = view;
  const f = st?.form || s.form;
  const end = ox + s.span * MI;
  for (const [side, y] of [["upper", UPPER], ["lower", LOWER]]) {
    const b = f[side];
    track(ctx, ox + 40, end + 30, y);
    // Each branch has its own length: its posts divide it, they are not to the line's scale.
    board(
      ctx,
      ox + 220,
      side === "upper" ? y - 152 : y + 24,
      300,
      62,
      [`${words[side]}: ${b.len} ${words.mi}`, `${words.limit} ${ratio(b.rate.d, words.mi, b.rate.t, words.min)}`],
      { second: PAL.gold, size: 18 },
    );
    const posted = st?.v[side];
    const minutes = num(branchTime(b));
    const arrived = !!st && st.m >= minutes - 1e-9;
    const opened = !!posted && st.m >= num(posted) - 1e-9;
    const right = !!posted && posted.n * branchTime(b).d === posted.d * branchTime(b).n;
    // The gate swings at the minute posted for it; it stands open only if that was true.
    const up = opened && (right || st.m - num(posted) < 0.5);
    ctx.save();
    ctx.translate(end - 4, y - 52);
    paint(ctx, "metal", (c) => c.rect(-5, -8, 10, 62), -5, -8, 10, 62, { tone: "#4a6670" });
    ctx.rotate(up ? 1.25 : 0);
    ctx.fillStyle = arrived ? (right ? PAL.ok : "#e0603a") : "#f2b84b";
    rr(ctx, -62, -5, 62, 10, 4);
    ctx.fill();
    ctx.restore();
    board(ctx, end + 92, y - 66, 150, 40, [`${words.opensAt} ${posted ? amountText(posted) : "?"} ${words.min}`], { size: 16 });
    const mineSide = st ? st.v.lever === side : false;
    if (st && !mineSide) {
      const k = clamp(st.m / minutes);
      engine(ctx, ox + k * s.span * MI, y, { t, tone: "#24506b", trim: "#d9734e", scale: 0.62 });
    }
  }
  if (!st) engine(ctx, ox + 190, LOWER, { t, tone: "#24506b", trim: "#d9734e", scale: 0.62 });
  clock(ctx, st, ox + 450, UPPER - 120, words);
  const house = bake.get("station", 190, 200, (g) => {
    paint(g, "plaster", (c) => c.rect(20, 70, 150, 128), 20, 70, 150, 128, { tone: "#e3d3b0" });
    paint(g, "enamel", (c) => {
      c.moveTo(4, 76);
      c.lineTo(95, 16);
      c.lineTo(186, 76);
      c.closePath();
    }, 4, 16, 182, 60, { tone: "#a84f31", drop: 3 });
    paint(g, "wood", (c) => rr(c, 74, 122, 42, 76, 16), 74, 122, 42, 76, { tone: "#6d4a30" });
    for (const x of [34, 134]) paint(g, "glass", (c) => rr(c, x, 104, 24, 32, 6), x, 104, 24, 32, { tone: "#ffd98a" });
  });
  put(ctx, house, end + 130, RAIL - 198);
  board(ctx, end + 225, RAIL - 234, 130, 34, [words.station], { size: 17 });
  hand(ctx, s.i + 1, end + 120, RAIL, t, st?.out === 1 ? "glad" : st?.out === 0 ? "sad" : "wait");
}

// ---------- depot ----------
function depot(ctx, { s, st, ox, t, view }) {
  const { words } = view;
  const f = st?.form || s.form;
  const end = ox + s.span * MI;
  // The charger stands `span` miles off; the drawing fits that distance into the stage.
  for (const [i, id] of ["A", "B"].entries()) {
    const chosen = st?.v.motor === id;
    const m = f[id];
    board(
      ctx,
      ox + 130 + i * 205,
      RAIL - 300,
      190,
      74,
      [`${words.motor} ${id}`, `${m.d} ${words.mi} : ${view.count(m.t, "cell")}`],
      { tone: chosen ? "#0f4f4c" : "#123a4a", second: PAL.gold, size: 18 },
    );
    if (chosen) glow(ctx, ox + 130 + i * 205, RAIL - 225, 30, PAL.tealGlow, 0.7);
  }
  // The rack: every cell the depot has, lit ones loaded.
  const loaded = st ? st.v.cells.n : 0;
  thing(ctx, ox + 70, RAIL - 200, 12 * 30, Math.ceil(f.rack / 12) * 44, "rack", (c) => {
    for (let i = 0; i < f.rack; i++) {
      const x = ox + 70 + (i % 12) * 30;
      const y = RAIL - 196 + Math.floor(i / 12) * 44;
      paint(c, "metal", (p) => rr(p, x, y, 22, 36, 5), x, y, 22, 36, { tone: i < loaded ? "#2fb8b0" : "#3a545e", seed: 3 });
      c.fillStyle = i < loaded ? "#d8fff8" : "#8ea4a6";
      c.fillRect(x + 6, y - 4, 10, 5);
    }
  });
  text(ctx, `${words.rack}: ${view.count(f.rack, "cell")}`, ox + 230, RAIL - 214, 16, PAL.cream);
  text(ctx, `${words.charger}: ${f.span} ${words.mi}`, ox + 230, RAIL + 52, 19, PAL.gold);
  const tower = bake.get("charger", 70, 220, (g) => {
    paint(g, "metal", (c) => rr(c, 20, 40, 30, 178, 8), 20, 40, 30, 178, { tone: "#35606e", round: "x" });
    paint(g, "brass", (c) => rr(c, 4, 6, 62, 40, 14), 4, 6, 62, 40, { drop: 3 });
  });
  put(ctx, tower, end - 35, RAIL - 216);
  if (st?.out === 1 || (s.done && !st)) glow(ctx, end, RAIL - 190, 70, PAL.ok, 0.8);
  text(ctx, words.charger, end, RAIL - 232, 17, PAL.cream);
  hand(ctx, s.i + 2, ox + 440, RAIL, t, st?.out === 1 ? "glad" : st?.out === 0 ? "gasp" : "wait");
}

// ---------- freight yard ----------
/** The sample train's cars in the order they stand. */
export function sampleCars(f) {
  const kinds = [...Array(f.a * f.k).fill("timber"), ...Array(f.b * f.k).fill("grain")];
  const mixed = kinds.map((_, i) => kinds[(i * (f.a + 1)) % kinds.length]);
  return mixed.filter((k) => k === "timber").length === f.a * f.k ? mixed : kinds;
}
function yard(ctx, { s, st, ox, t, view }) {
  const { words } = view;
  const f = st?.form || s.form;
  const [X, Y] = f.variant === 1 ? ["tank", "flat"] : ["timber", "grain"];
  const x0 = ox + 46;
  if (f.variant === 2) {
    // The sample train: read it. Nothing about it is written down.
    const fair = sampleCars(f);
    const box = sampleBox(fair.length);
    thing(ctx, ox + box.x, RAIL + box.y, box.w, box.h, "sample train", (c) => {
      const { per, scale, step, row, rail } = SAMPLE;
      track(c, x0 - 6, x0 + box.w + 8, RAIL - rail);
      c.save();
      c.translate(x0, RAIL - rail);
      c.scale(scale, scale);
      fair.forEach((k, i) => car(c, (i % per) * step, -Math.floor(i / per) * row, k));
      c.restore();
    });
    board(ctx, ox + 235, RAIL + box.y - 46, 200, 36, [words.sample], { size: 16 });
  } else {
    board(
      ctx,
      ox + 240,
      RAIL - 300,
      360,
      76,
      f.variant === 0
        ? [words.order, view.tr("recipePair", { a: f.a, b: f.b })]
        : [words.order, view.tr("recipePart", { ...view.yardWords(f), w: f.a + f.b })],
      { second: PAL.gold, size: 17 },
    );
  }
  if (st) {
    const x = st.v.x.n;
    const y = st.v.y.n;
    const built = [...Array(x).fill(X), ...Array(y).fill(Y)];
    // The gantry lifts one group of the order at a time; cars with no group are left over.
    const groups = Math.min(Math.floor(x / f.a), Math.floor(y / f.b));
    const done = Math.floor(clamp(st.p * 1.4) * groups + 1e-9);
    const k0 = f.variant === 2 ? 0.56 : 0.66;
    const per = f.variant === 2 ? 11 : 10;
    const lift = RAIL - (f.variant === 2 ? 66 : 80);
    const rows = Math.ceil(built.length / per);
    const tall = ((Math.max(1, rows) - 1) * 68 + 66) * k0;
    thing(ctx, x0, lift - tall, Math.min(built.length, per) * 58 * k0, tall, "cars", (c) => {
      let ux = 0;
      let uy = 0;
      c.save();
      c.translate(x0, lift);
      c.scale(k0, k0);
      built.forEach((k, i) => {
        const cx = (i % per) * 58;
        const cy = Math.floor(i / per) * -68;
        car(c, cx, cy, k);
        const nth = k === X ? ux++ : uy++;
        const g = Math.floor(nth / (k === X ? f.a : f.b));
        if (g < done) {
          c.fillStyle = g % 2 ? "rgba(111,227,216,0.95)" : "rgba(255,209,102,0.95)";
          c.fillRect(cx + 4, cy + 4, 46, 7);
        } else if (st.p >= 0.9 && !st.out) badge(c, cx + 28, cy - 54, false);
      });
      c.restore();
    });
    text(ctx, `${view.count(x, X)} · ${view.count(y, Y)}`, ox + 230, RAIL + 52, 19, PAL.gold);
    if (st.p >= 0.9) text(ctx, view.tr("groupsMade", { n: done }), ox + 230, RAIL + 78, 19, PAL.cream);
  }
  crane(ctx, ox + 500, st && st.p < 0.9 && !motion.calm ? 30 + Math.abs(Math.sin(st.p * 18)) * 150 : 40, st?.out === 1);
  hand(ctx, s.i + 3, ox + 590, RAIL, t, st?.out === 1 ? "glad" : st?.out === 0 ? "gasp" : "wait");
}

// ---------- the docks ----------
function barrel(ctx, x, y, sack) {
  const s = bake.get(sack ? "sack" : "barrel", 30, 36, (g) => {
    if (sack) {
      paint(g, "cloth", (c) => {
        c.moveTo(10, 8);
        c.quadraticCurveTo(-2, 34, 15, 34);
        c.quadraticCurveTo(32, 34, 20, 8);
        c.closePath();
      }, 2, 8, 26, 26, { tone: "#5c6a70" });
      g.strokeStyle = "#f2b84b";
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(9, 9);
      g.lineTo(21, 9);
      g.stroke();
    } else {
      paint(g, "wood", (c) => rr(c, 4, 3, 22, 31, 8), 4, 3, 22, 31, { tone: "#9a6a3e", round: "x" });
      g.fillStyle = "#35505a";
      g.fillRect(4, 9, 22, 3);
      g.fillRect(4, 25, 22, 3);
    }
  });
  put(ctx, s, x - 15, y - 34);
}

function stalls(ctx, { s, st, ox, t, view }, sack) {
  const { words } = view;
  const f = st?.form || s.form;
  ["A", "B"].forEach((id, i) => {
    const x = ox + 140 + i * 215;
    const chosen = st?.v.pick === id;
    const stall = bake.get(`stall:${i}`, 210, 190, (g) => {
      for (const px of [16, 186]) paint(g, "wood", (c) => c.rect(px, 34, 9, 154), px, 34, 9, 154, { tone: "#8a5a34" });
      paint(g, "cloth", (c) => {
        c.moveTo(2, 40);
        c.lineTo(24, 4);
        c.lineTo(188, 4);
        c.lineTo(208, 40);
        c.closePath();
      }, 2, 4, 206, 36, { tone: i ? "#1f8a86" : "#c7643f", drop: 3 });
      paint(g, "wood", (c) => rr(c, 8, 138, 194, 50, 6), 8, 138, 194, 50, { tone: "#a06a3c", plank: 16 });
    });
    put(ctx, stall, x - 105, RAIL - 186);
    hand(ctx, i + 1, x + 48, RAIL - 48, t, st?.out !== undefined && chosen ? (st.out ? "glad" : "sad") : "wait", 0.85);
    const q = f[id].q;
    for (let n = 0; n < q; n++) barrel(ctx, x - 82 + (n % 4) * 27, RAIL - 52 - Math.floor(n / 4) * 30, sack);
    board(
      ctx,
      x,
      RAIL - 268,
      196,
      70,
      [`${words.seller} ${id}`, view.tr(sack ? "dealSack" : "dealBarrel", { n: view.count(q, sack ? "sack" : "barrel"), c: f[id].c })],
      { tone: chosen ? "#0f4f4c" : "#123a4a", second: PAL.gold, size: 17 },
    );
  });
}

function market(ctx, o) {
  const { st, ox } = o;
  stalls(ctx, o, false);
  if (!st) return;
  const f = st.form;
  // The student's own price, taken at its word: what that many barrels would cost.
  ["A", "B"].forEach((id, i) => {
    const v = st.v[id === "A" ? "ua" : "ub"];
    const total = F(v.n * f[id].q, v.d);
    const right = total.n === f[id].c * total.d;
    const x = ox + 140 + i * 215;
    board(ctx, x, RAIL + 30, 196, 48, [`${f[id].q} × $${money(v)} = $${money(total)}`], { tone: right ? "#1d5a45" : "#7a3420", size: 17 });
    if (st.p > 0.35) mark(ctx, x, RAIL + 98, right);
  });
}

function coal(ctx, o) {
  const { st, ox, view } = o;
  stalls(ctx, o, true);
  if (!st) return;
  const f = st.form;
  const unit = f[st.v.pick].u;
  const got = Math.floor((num(st.v.cost) * unit.d) / unit.n + 1e-9);
  const shown = Math.floor(clamp(st.p * 1.3) * Math.min(got, 30) + 1e-9);
  const sacks = Math.max(f.need, shown);
  thing(ctx, ox + 58, RAIL + 62, 16 * 24, Math.ceil(sacks / 16) * 32, "sacks", (c) => {
  for (let i = 0; i < sacks; i++) {
      const x = ox + 70 + (i % 16) * 24;
      const y = RAIL + 92 + Math.floor(i / 16) * 32;
      if (i < f.need) {
        c.strokeStyle = "rgba(244,236,216,.8)";
        c.lineWidth = 1.5;
        rr(c, x - 10, y - 28, 20, 28, 5);
        c.stroke();
      }
      if (i < shown) barrel(c, x, y, true);
    }
  });
  // Only so many fit in the picture: the rest are counted, never left out.
  if (got > 30 && st.p > 0.77) text(ctx, `+${got - 30}`, ox + 70 + 30 * 24, RAIL + 110, 19, PAL.gold);
  text(ctx, `$${money(st.v.cost)} · ${view.tr("tender", { n: view.count(f.need, "sack") })}`, ox + 250, RAIL + 42, 19, PAL.gold);
}

// ---------- the drawbridge ----------
function bridge(ctx, { s, st, ox, t, view }) {
  const { words } = view;
  const f = st?.form || s.form;
  const end = ox + s.span * MI;
  clock(ctx, st, ox + 480, RAIL - 262, words);
  // The stretch to the bridge, one lamp for every mile of this trip.
  const mile = (s.span * MI - 40) / f.len;
  board(ctx, ox + 230, RAIL - 300, 360, 76, [`${words.pace}: ${ratio(f.rate.d, words.mi, f.rate.t, words.min)}`, `${words.bridge}: ${f.len} ${words.mi}`], {
    second: PAL.gold,
    size: 18,
  });
  for (let i = 1; i <= f.len; i++) {
    const x = ox + i * mile;
    const at = st ? i * num(st.v.per) : Infinity;
    const lit = st && st.m >= at - 1e-9;
    ctx.fillStyle = "#22404a";
    ctx.fillRect(x - 2, RAIL - 44, 4, 44);
    ctx.fillStyle = lit ? "#ffd166" : "#4a6670";
    ctx.beginPath();
    ctx.arc(x, RAIL - 48, 7, 0, Math.PI * 2);
    ctx.fill();
    if (lit && !motion.low) glow(ctx, x, RAIL - 48, 18, "#ffd166", 0.7);
    text(ctx, String(i), x, RAIL + 48, 15, PAL.cream, true);
  }
  const total = st?.v.total;
  const trip = (f.len * f.rate.t) / f.rate.d;
  const down = !!total && st.m >= num(total) - 1e-9;
  const good = !!total && total.n * f.rate.d === f.len * f.rate.t * total.d;
  const held = down && (good || st.m - num(total) < 0.6);
  ctx.save();
  ctx.translate(end + 130, RAIL - 2);
  ctx.rotate(held ? 0 : 1.1);
  paint(ctx, "metal", (c) => rr(c, -168, -8, 168, 16, 4), -168, -8, 168, 16, { tone: "#c9932f", seed: 9 });
  ctx.restore();
  paint(ctx, "stone", (c) => c.rect(end + 122, RAIL - 130, 34, 250), end + 122, RAIL - 130, 34, 250, { tone: "#5d7672", seed: 4 });
  board(ctx, end + 140, RAIL - 196, 170, 44, [`${words.dropsAt} ${total ? amountText(total) : "?"} ${words.min}`], { size: 16 });
  if (st && st.m >= trip) mark(ctx, end + 40, RAIL - 160, good);
  hand(ctx, s.i + 1, ox + 560, RAIL, t, st?.out === 1 ? "glad" : st?.out === 0 ? "gasp" : "wait");
}

// ---------- the plotting board ----------
const PLOT = { x: 110, y: 96, w: 300, h: 260 };
function graph(ctx, { s, st, ox, t, view }) {
  const { words } = view;
  const f = st?.form || s.form;
  const { d, t: mins } = f.rate;
  const gx = ox + PLOT.x;
  const gy = PLOT.y;
  const cx = PLOT.w / GRID;
  const cy = PLOT.h / GRID;
  const back = bake.get("plot", PLOT.w + 70, PLOT.h + 100, (g) => {
    for (const lx of [40, PLOT.w]) paint(g, "wood", (c) => c.rect(lx, PLOT.h + 48, 10, 50), lx, PLOT.h + 48, 10, 50, { tone: "#6d4a30" });
    paint(g, "brass", (c) => rr(c, 2, 2, PLOT.w + 64, PLOT.h + 64, 12), 2, 2, PLOT.w + 64, PLOT.h + 64, { drop: 4 });
    paint(g, "enamel", (c) => rr(c, 8, 8, PLOT.w + 52, PLOT.h + 52, 8), 8, 8, PLOT.w + 52, PLOT.h + 52, { tone: "#0e2f3b" });
  });
  const at = (x, y) => [gx + x * cx, gy + PLOT.h - y * cy];
  const dot = (c, x, y, color) => {
    c.fillStyle = color;
    c.beginPath();
    c.arc(...at(x, y), 7, 0, Math.PI * 2);
    c.fill();
  };
  const pts = st ? [1, 2, 3].map((i) => [num(st.v[`x${i}`]), num(st.v[`y${i}`])]) : null;
  // The board with the student's own points and path on it.
  thing(ctx, gx - 44, gy - 20, PLOT.w + 68, PLOT.h + 68, "plot", (c) => {
    put(c, back, gx - 44, gy - 20);
    c.strokeStyle = "rgba(169,194,205,0.35)";
    c.lineWidth = 1;
    c.beginPath();
    for (let i = 0; i <= GRID; i++) {
      c.moveTo(gx + i * cx, gy);
      c.lineTo(gx + i * cx, gy + PLOT.h);
      c.moveTo(gx, gy + i * cy);
      c.lineTo(gx + PLOT.w, gy + i * cy);
    }
    c.stroke();
    c.strokeStyle = PAL.cream;
    c.lineWidth = 2.5;
    c.beginPath();
    c.moveTo(gx, gy);
    c.lineTo(gx, gy + PLOT.h);
    c.lineTo(gx + PLOT.w, gy + PLOT.h);
    c.stroke();
    if (f.variant === 1) dot(c, f.seen * mins, f.seen * d, "#ef8a62");
    if (!pts) return;
    const line = [[0, 0], ...[...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1])];
    const reach = clamp(st.p * 1.2) * GRID;
    c.strokeStyle = PAL.tealGlow;
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(...at(0, 0));
    let last = line[0];
    for (const p of line.slice(1)) {
      if (p[0] <= reach) c.lineTo(...at(...p));
      else if (p[0] > last[0]) {
        const k = clamp((reach - last[0]) / (p[0] - last[0]));
        c.lineTo(...at(last[0] + (p[0] - last[0]) * k, last[1] + (p[1] - last[1]) * k));
        break;
      }
      last = p;
    }
    c.stroke();
    for (const [x, y] of pts) dot(c, x, y, PAL.tealGlow);
    // The ratio's own line appears only when the run is over.
    if (st.p > 0.85 && st.out) {
      const top = Math.min(GRID, (GRID * d) / mins);
      c.strokeStyle = PAL.ok;
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(...at(0, 0));
      c.lineTo(...at((top * mins) / d, top));
      c.stroke();
    }
  });
  for (let i = 0; i <= GRID; i += 2) {
    text(ctx, String(i), gx + i * cx, gy + PLOT.h + 13, 14, PAL.cream, true);
    if (i) text(ctx, String(i), gx - 14, gy + PLOT.h - i * cy, 14, PAL.cream, true);
  }
  text(ctx, `x: ${words.min}`, gx + PLOT.w - 34, gy + PLOT.h + 64, 14, PAL.gold, false, true);
  text(ctx, `y: ${words.mi}`, gx + 30, gy - 38, 14, PAL.gold, false, true);
  // The table (or the one point) the signal gives.
  if (f.variant !== 1) {
    const flip = f.variant === 2;
    const head = flip ? [words.mi, words.min] : [words.min, words.mi];
    const rows = f.ks.map((k, i) => {
      const m = f.hide[i] === "minutes" ? "?" : k * mins;
      const mi = f.hide[i] === "miles" ? "?" : k * d;
      return flip ? [mi, m] : [m, mi];
    });
    board(ctx, ox + 540, RAIL - 290, 150, 150, [head.join("  |  "), ...rows.map((r) => r.join("   |   "))], { size: 18, legs: 120 });
  } else {
    board(ctx, ox + 540, RAIL - 290, 170, 74, [words.onLine, `(${f.seen * mins}, ${f.seen * d})`], { size: 18, second: PAL.gold, legs: 190 });
  }
  if (pts && st.p > 0.85)
    pts.forEach(([x, y], i) => {
      const good = f.variant === 1 ? y * mins === x * d : x === f.ks[i] * mins && y === f.ks[i] * d;
      const [px, py] = at(x, y);
      if (!good) mark(ctx, px, py - 20, false, true);
    });
  hand(ctx, s.i + 2, ox + 640, RAIL, t, st?.out === 1 ? "glad" : st?.out === 0 ? "sad" : "wait");
}

// ---------- sorting yard ----------
function check(ctx, { s, st, ox, t, view }) {
  const { words } = view;
  const f = st?.form || s.form;
  board(ctx, ox + 240, RAIL - 336, 290, 48, [`${words.lineRatio}: ${f.line[0]} : ${f.line[1]}`], { tone: "#0f4f4c", size: 20 });
  f.trains.forEach(([d, mins], i) => {
    const y = RAIL - 190 + i * 95;
    track(ctx, ox + 60, ox + 640, y);
    const k = st ? st.v[`k${i + 1}`] : null;
    const good = k && f.line[0] * k.n === d * k.d && (k.n === 0 ? d * f.line[1] !== mins * f.line[0] : f.line[1] * k.n === mins * k.d);
    const go = k && k.n > 0 ? clamp(st.p * 1.2) * (good ? 190 : 90) : 0;
    engine(ctx, ox + 250 + go, y, { t, tone: ["#1f8a86", "#b9572f", "#5f8368"][i], scale: 0.5 });
    board(ctx, ox + 362 + go, y - 62, 150, 40, [`${i + 1}:  ${d} : ${mins}`], { size: 19 });
    if (st && st.p > 0.55) mark(ctx, ox + 470 + go, y - 42, good);
  });
  hand(ctx, s.i, ox + 700, RAIL, t, st?.out === 1 ? "glad" : st?.out === 0 ? "gasp" : "wait");
}

function missing(ctx, { s, st, ox, t, view }) {
  const { words } = view;
  const f = st?.form || s.form;
  const row = (y, a, b, tone) => {
    board(ctx, ox + 160, y, 120, 62, [String(a)], { size: 30, tone });
    text(ctx, ":", ox + 240, y + 30, 34, PAL.cream);
    board(ctx, ox + 320, y, 120, 62, [String(b)], { size: 30, tone });
  };
  text(ctx, words.gearA, ox + 240, RAIL - 312, 18, PAL.cream);
  row(RAIL - 296, f.from[0], f.from[1], "#123a4a");
  row(RAIL - 156, f.to, st ? amountText(st.v.term) : "?", st?.out !== undefined ? (st.out ? "#1d5a45" : "#7a3420") : "#123a4a");
  const step = st ? `${st.v.op === "mul" ? "×" : "÷"} ${amountText(st.v.k)}` : "?";
  for (const x of [160, 320]) {
    text(ctx, `▼ ${step}`, ox + x + 16, RAIL - 196, 20, PAL.gold);
  }
  engine(ctx, ox + 560, RAIL, { t, tone: "#b9572f", scale: 0.6 });
  hand(ctx, s.i + 1, ox + 660, RAIL, t, st?.out === 1 ? "glad" : st?.out === 0 ? "sad" : "wait");
}

function pairs(ctx, { s, st, ox, t, view }) {
  const { words } = view;
  const f = st?.form || s.form;
  const [p, q] = f.line;
  board(ctx, ox + 240, RAIL - 320, 290, 50, [`${words.lineRatio}: ${p} : ${q}`], { tone: "#0f4f4c", size: 21 });
  [
    [words.bigger, "a", "b", RAIL - 230],
    [words.smaller, "c", "d", RAIL - 122],
  ].forEach(([name, ka, kb, y]) => {
    const a = st ? amountText(st.v[ka]) : "?";
    const b = st ? amountText(st.v[kb]) : "?";
    const good = st && st.v[ka].n * q === st.v[kb].n * p;
    board(ctx, ox + 240, y, 290, 78, [name, `${a} : ${b}`], { size: 20, second: PAL.gold, tone: st && st.p > 0.5 ? (good ? "#1d5a45" : "#7a3420") : "#123a4a" });
    if (st && st.p > 0.5) mark(ctx, ox + 408, y + 39, good);
  });
  crane(ctx, ox + 520, st?.out === 1 ? 180 : 40, st?.out === 1);
  hand(ctx, s.i + 2, ox + 620, RAIL, t, st?.out === 1 ? "glad" : st?.out === 0 ? "sad" : "wait");
}

export const SCENES = {
  couple,
  junction,
  depot,
  yard,
  market,
  coal,
  bridge,
  graph,
  check,
  missing,
  pairs,
  /** Where the student's engine is, in world units, while a run plays. */
  trainX(w, r, still) {
    const s = w.stops.find((x) => x.id === r.stop);
    const ox = s.x * MI;
    const el = w.tick - r.t0;
    const m = minutesAt(r, el);
    if (r.kind === "couple") return ox + Math.min(s.span, (m * num(r.v.d)) / num(r.v.t)) * MI;
    if (r.kind === "junction") return ox + clamp(m / num(branchTime(r.form[r.v.lever]))) * s.span * MI;
    if (r.kind === "depot") {
      const mo = r.form[r.v.motor];
      const reach = (r.v.cells.n * mo.d) / mo.t;
      // to scale against the charger, which is `span` of this trip's miles away
      return ox + Math.min(1.12, reach / r.form.span) * clamp(el / r.dur) * s.span * MI;
    }
    if (r.kind === "bridge") return ox + clamp(m / num(timeFor(r.form.rate, r.form.len))) * (s.span * MI - 40);
    return still;
  },
  trainY(r) {
    if (r.kind !== "junction") return RAIL;
    return r.v.lever === "upper" ? UPPER : LOWER;
  },
  /** A notch in each rail where each train was at minute m. */
  minuteMarks(ctx, w, r, m) {
    const s = w.stops.find((x) => x.id === r.stop);
    for (const [speed, y, color] of [
      [num(r.v.d) / num(r.v.t), RAIL, PAL.tealGlow],
      [r.form.partner.d / r.form.partner.t, UPPER, "#ef8a62"],
    ]) {
      const at = m * speed;
      if (at > s.span) continue;
      // Number only as often as the numbers can stand apart.
      const every = [1, 2, 5, 10, 20, 30].find((n) => n * speed * MI >= 34) || 60;
      ctx.fillStyle = color;
      ctx.fillRect(s.x * MI + at * MI - 3, y + 6, 6, 20);
      if (m % every === 0) text(ctx, String(m), s.x * MI + at * MI, y + 36, 14, color, true);
    }
  },
};
