// Expression Factory — the picture of one round, drawn from the world and never writing it.
//
// Everything that happens after "send" is a function of world.t, so the Time Machine shows
// it again exactly. The Stage only smooths: goods glide to their places, the bridge swings.

import { drawWren, motion, Person } from "../../runtime/cast.js";
import { clamp01, inOut, Spring } from "../../runtime/feel.js";
import { put, rr } from "../../runtime/materials.js";
import { CATALOG } from "./catalog.js";
import { animal, bake, bubble, crate, drop, FONT, ghostBox, ghostOne, INK, item, oneSprite, RED, sign, tray, truck } from "./goods.js";
import { shelfOf } from "./levels.js";
import { at } from "./math.js";
import { cabOf, cell, cellY, shelfSpot, sliderX, spread } from "./place.js";
import { backdrop, ledge } from "./scene.js";
import { cartPoly, DEAL, MAX, OPEN, round, shownX, stageOf, wanted } from "./rules.js";

const CROWD = [
  { skin: "#c68a5e", coat: "#d9583a", hair: "curls", hairTone: "#3a2114", trim: "#ffe2a0", glasses: true, habit: "sway", seed: 2 },
  { skin: "#8a5534", coat: "#2f8f86", hair: "short", hairTone: "#1f1410", trim: "#f2b84b", beard: true, build: 1.12, habit: "tap", seed: 5 },
  { skin: "#f0c6a0", coat: "#e59a2c", hair: "bun", hairTone: "#a5552a", trim: "#fff3da", habit: "peek", seed: 7 },
  { skin: "#6d4228", coat: "#b8453a", hair: "scarf", hairTone: "#f2b84b", trim: "#ffe2a0", habit: "sway", seed: 11 },
  { skin: "#e3b088", coat: "#4f8f4a", hair: "cap", hairTone: "#d9583a", trim: "#fff3da", stripes: true, habit: "tap", seed: 13 },
  { skin: "#a86c44", coat: "#1f7f96", hair: "long", hairTone: "#2a1710", trim: "#f6cfa0", habit: "peek", seed: 17 },
];
const crowd = CROWD.map((c) => new Person(/** @type {any} */ (c)));
const GAZE = { x: 0, y: 0 };
const PERSON = { x: 0, y: 0, t: 0, mood: "wait", look: GAZE, scale: 1 };
const WREN = { x: 0, y: 0, t: 0, scale: 1.25, face: 1, free: true, talk: false, ground: true, vx: 0, vy: 0, id: "factory" };

export class Stage {
  constructor() {
    this.tilt = new Spring(38, 7);
    this.reset();
  }
  reset() {
    this.keep = { crate: { s: null, x: [], y: [] }, given: { s: null, x: [], y: [] } };
    this.t = -1;
    this.start = null;
    this.shook = this.thud = this.bang = -9;
    this.who = -1;
    this.tilt.set(0);
  }
  /** The next new thing of this sort comes from here. */
  from(t, x, y) {
    this.start = { t, x, y };
  }
  shake(t) {
    this.shook = t;
  }
  thump(t) {
    this.thud = t;
  }
  nudge() {
    this.tilt.kick(0.02);
  }
  bounce(i, t) {
    this.who = i;
    this.bang = t;
  }
  sent(t) {
    this.thud = t;
  }
  opened(t) {
    this.thud = t;
  }
  judged(ok, t) {
    if (!ok) this.shook = t;
  }
  /** Where the goods of a load are now: each glides from where the last one like it was. */
  glide(which, s, dt, calm) {
    const k = this.keep[which];
    if (k.s !== s) {
      const old = k.s;
      const [ox, oy] = [k.x, k.y];
      const pools = {};
      if (old) old.items.forEach((p, i) => (pools[p.t] ||= []).push(i));
      k.x = [];
      k.y = [];
      s.items.forEach((p, i) => {
        const j = pools[p.t]?.shift();
        const b = j !== undefined ? null : this.start;
        k.x[i] = j !== undefined ? ox[j] : b ? b.x : p.x;
        k.y[i] = j !== undefined ? oy[j] : b ? b.y : old ? p.y - 40 : p.y;
      });
      k.s = s;
      this.start = null;
    }
    const f = calm ? 1 : 1 - Math.exp(-dt * 16);
    for (let i = 0; i < s.items.length; i++) {
      k.x[i] += (s.items[i].x - k.x[i]) * f;
      k.y[i] += (s.items[i].y - k.y[i]) * f;
    }
    return k;
  }
}

/** Goods of a load. n: chocolates seen in every open box, or null. skip: a group in the hand. */
function goods(ctx, s, k, n, skip = -1, ghost = false) {
  for (const g of s.groups) if (g.tray && g.of !== skip) tray(ctx, g.x, g.y, g.w, g.h);
  for (let i = 0; i < s.items.length; i++) {
    const p = s.items[i];
    if (skip >= 0 && s.groups[p.g].of === skip) continue;
    if (ghost) drop(ctx, p.t === "box" ? ghostBox(s.u, false) : ghostOne(s.u), k.x[i], k.y[i], p.t === "box" ? s.u * 0.18 : 0);
    else item(ctx, p.t, k.x[i], k.y[i], s.u, n);
  }
}

/** How far thing `j` of `n` has come at time f of a show: one after another, all in time. */
const trip = (f, j, n) => inOut(clamp01((f - 0.16 - (j / Math.max(1, n)) * 0.44) / 0.26));
const arc = (f) => Math.sin(Math.PI * f);

function shelf(ctx, w, l, v) {
  const tools = shelfOf(w);
  if (!tools.length) return;
  const s = l.shelf;
  const board = bake.get(`shelf${s.w}x${s.h}|${l.wide}|${tools.length}`, s.w + 8, s.h + 8, (g) => {
    const top = l.wide ? s.h - Math.min(104, s.h / tools.length) * tools.length : 0;
    g.fillStyle = "rgba(60,24,8,.25)";
    rr(g, 5, top + 6, s.w, s.h - top, 12);
    g.fill();
    g.fillStyle = "#fff3da";
    rr(g, 2, top + 2, s.w, s.h - top, 12);
    g.fill();
    g.strokeStyle = "#a5602f";
    g.lineWidth = 4;
    g.stroke();
  });
  put(ctx, board, s.x - 2, s.y - 2);
  tools.forEach((t, i) => {
    const p = shelfSpot(l, tools.length, i);
    if (i === w.sel) {
      ctx.strokeStyle = "#0f6f78";
      ctx.lineWidth = 3;
      rr(ctx, p.x + 5, p.y + 5, p.w - 10, p.h - 10, 9);
      ctx.stroke();
    }
    const x = p.x + p.w / 2;
    const y = p.y + p.h * 0.4;
    if (t === "tray") {
      tray(ctx, x - 29, y - 8, 58, 22);
      tray(ctx, x - 29, y - 19, 58, 22);
    } else item(ctx, t, x, y, t === "box" ? 24 : 38);
    label(ctx, v.t(t), x, p.y + p.h - 17, l.wide ? 15 : 17, p.w - 8);
  });
}
/** A word standing by a thing, painted once. */
function label(ctx, text, x, y, size, max) {
  const s = bake.get(`word${text}|${size}|${max}|${document.fonts?.status}`, max, size * 1.5, (g, gw) => {
    g.fillStyle = INK;
    g.textAlign = "center";
    g.textBaseline = "middle";
    let fs = size;
    do g.font = `700 ${fs}px ${FONT}`;
    while (g.measureText(text).width > max && fs-- > 9);
    g.fillText(text, gw / 2, size * 0.75);
  });
  put(ctx, s, x - s.w / 2, y - s.h / 2);
}

/** The customer's table: places for the order, chocolates arriving, extras in a red ring. */
function rack(ctx, w, l, s, k, x, f) {
  const r = round(w);
  const [cw, ch] = [cell(l), cellY(l)];
  const u = Math.floor(Math.min(cw, ch) * 0.9);
  const cloth = bake.get(`cloth${l.rack.w}x${l.rack.h}`, l.rack.w + 24, l.rack.h + 24, (g) => {
    g.fillStyle = "rgba(60,24,8,.3)";
    rr(g, 5, 8, l.rack.w + 16, l.rack.h + 14, 14);
    g.fill();
    g.fillStyle = "#fffaf0";
    rr(g, 2, 2, l.rack.w + 16, l.rack.h + 14, 14);
    g.fill();
    g.strokeStyle = "#17938f";
    g.lineWidth = 4;
    g.stroke();
    // A checked cloth, one check to a chocolate, so ten to a row can be read at a glance.
    g.fillStyle = "rgba(23,147,143,.09)";
    for (let i = 0; i < 6; i++) if (i % 2 === 0) g.fillRect(10, 10 + i * ch, l.rack.w, ch);
    for (let i = 0; i < 10; i += 2) g.fillRect(10 + i * cw, 10, cw, ch * 6);
    g.strokeStyle = "rgba(23,147,143,.45)";
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(10 + cw * 5, 10);
    g.lineTo(10 + cw * 5, 10 + ch * 6);
    g.stroke();
  });
  put(ctx, cloth, l.rack.x - 10, l.rack.y - 10);
  const showing = w.phase !== "set";
  const evaluating = r.kind === "eval";
  const places = evaluating ? w.n || 0 : showing ? Math.min(MAX.room, at(wanted(r), x)) : 0;
  const out = showing ? Math.min(MAX.room, evaluating ? at(wanted(r), x) : Math.max(0, at(w.res.got, x))) : 0;
  const cx = (j) => l.rack.x + ((j % 10) + 0.5) * cw;
  const cy = (j) => l.rack.y + (Math.floor(j / 10) + 0.5) * ch;
  const settled = w.phase === "judged";
  const hole = ghostOne(u);
  const gap = ghostOne(u, RED);
  for (let j = 0; j < places; j++) drop(ctx, settled && j >= out ? gap : hole, cx(j), cy(j));
  const one = oneSprite(u);
  const boxes = s.items.filter((p) => p.t === "box").length * x;
  const n = s.items.length;
  for (let j = 0; j < out; j++) {
    const q = settled ? 1 : trip(f, j, out);
    if (q <= 0) continue;
    if (q >= 1) {
      drop(ctx, one, cx(j), cy(j));
      if (j >= places) {
        ctx.strokeStyle = RED;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx(j), cy(j), u * 0.54, 0, Math.PI * 2);
        ctx.stroke();
      }
      continue;
    }
    const i = n ? (j < boxes ? Math.floor(j / Math.max(1, x)) % n : j % n) : 0;
    const [sx, sy] = n ? [k.x[i], k.y[i]] : [l.crate.x + l.crate.w / 2, l.crate.y + l.crate.h / 2];
    drop(ctx, one, sx + (cx(j) - sx) * q, sy + (cy(j) - sy) * q - arc(q) * 90);
  }
}

/** Trays being filled (fill) or a pile being shared out (share). */
function deal(ctx, w, l, v, dt, calm) {
  const r = round(w);
  const st = v.stage;
  const G = spread(l, w, "given");
  const C = spread(l, w, "crate");
  const gk = st.glide("given", G, dt, true);
  const ck = st.glide("crate", C, dt, calm);
  const show = w.phase !== "set";
  const f = w.phase === "judged" ? 1 : show ? clamp01(w.t / DEAL) : 0;
  const share = r.kind === "share";
  // The places are the trays on the left (share) or on the right (fill).
  const [from, fk, to, tk] = share ? [G, gk, C, ck] : [C, ck, G, gk];
  if (share) {
    crate(ctx, l.given);
    crate(ctx, l.crate);
    goods(ctx, C, ck, null, -1, true);
  } else {
    crate(ctx, l.crate);
    const pattern = CATALOG[w.level].id === "last-tray" && !show;
    for (const g of G.groups) tray(ctx, g.x, g.y, g.w, g.h);
    for (const p of G.items) if (!pattern || p.g === 0) drop(ctx, p.t === "box" ? ghostBox(G.u, false) : ghostOne(G.u), p.x, p.y, p.t === "box" ? G.u * 0.18 : 0);
  }
  // Boxes go to the box places in order, then singles to the places for singles.
  for (const t of ["box", "one"]) {
    const src = from.items;
    let slot = -1;
    let seen = 0;
    for (let i = 0; i < src.length; i++) {
      if (src[i].t !== t) continue;
      slot = next(to.items, slot, t);
      const q = slot < 0 ? 0 : trip(f, seen++, t === "box" ? 14 : 24);
      if (q <= 0) item(ctx, t, fk.x[i], fk.y[i], from.u);
      else {
        const x = fk.x[i] + (tk.x[slot] - fk.x[i]) * q;
        const y = fk.y[i] + (tk.y[slot] - fk.y[i]) * q - arc(q) * 60;
        item(ctx, t, x, y, q > 0.5 ? to.u : from.u);
      }
      if (slot >= 0) continue;
      slot = 1e6; // no place left: this one and the rest stay behind
      if (w.phase === "judged") ring(ctx, fk.x[i], fk.y[i], from.u * (t === "box" ? 1.15 : 0.55));
    }
    if (w.phase === "judged" && slot !== 1e6)
      for (let s = next(to.items, slot, t); s >= 0; s = next(to.items, s, t)) ring(ctx, to.items[s].x, to.items[s].y, to.u * (t === "box" ? 1.15 : 0.55));
  }
  sign(ctx, r.sign, l.given.x + l.given.w / 2, l.given.y + 24, l.wide ? 30 : 32, { edge: "#17938f" });
}
function next(items, i, t) {
  if (i >= 1e6) return -1;
  for (let j = i + 1; j < items.length; j++) if (items[j].t === t) return j;
  return -1;
}
function ring(ctx, x, y, r) {
  ctx.strokeStyle = RED;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
}

/** Two trucks on one bridge: it leans to the heavier load. */
function bridge(ctx, w, l, v, t, dt, calm) {
  const r = round(w);
  const x = shownX(w);
  const st = v.stage;
  const G = spread(l, w, "given");
  const C = spread(l, w, "crate");
  let lean = 0;
  if (x !== null && (r.kind === "weigh" || w.phase !== "set")) {
    const right = r.kind === "weigh" ? at(parsed(r, "right"), x) : Math.max(0, at(cartPoly(w.cart), x));
    const d = right - at(parsed(r, "left"), x);
    const held = w.phase === "show" && (w.t % OPEN) / OPEN < 0.25;
    if (d && !held) lean = Math.sign(d) * Math.min(0.085, 0.026 + Math.abs(d) * 0.009);
  }
  const a = calm ? lean : st.tilt.step(lean, dt);
  const foot = l.given.y + l.given.h;
  const mid = l.S / 2;
  const post = bake.get(`post${l.wide}`, 120, 60, (g) => {
    g.fillStyle = "#8a4a24";
    g.strokeStyle = "#4a2410";
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(60, 4);
    g.lineTo(104, 54);
    g.lineTo(16, 54);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = "#f2b84b";
    g.beginPath();
    g.arc(60, 18, 8, 0, Math.PI * 2);
    g.fill();
    g.stroke();
  });
  put(ctx, post, mid - 60, foot + 6);
  ctx.save();
  ctx.translate(mid, foot + 8);
  ctx.rotate(a);
  ctx.translate(-mid, -foot - 8);
  const deck = bake.get(`deck${l.S}`, l.S, 22, (g, gw) => {
    g.fillStyle = "#d9583a";
    g.strokeStyle = "#5e1f10";
    g.lineWidth = 3;
    rr(g, 4, 3, gw - 8, 15, 6);
    g.fill();
    g.stroke();
    g.fillStyle = "#ffe2a0";
    for (let i = 18; i < gw - 20; i += 34) g.fillRect(i, 8, 16, 5);
  });
  put(ctx, deck, 0, foot - 2);
  for (const [R, s, which, right] of [[l.given, G, "given", false], [l.crate, C, "crate", true]]) {
    truck(ctx, R, right, right ? "#e59a2c" : "#17938f");
    driver(ctx, w, R, right, t, a);
    goods(ctx, s, st.glide(which, s, dt, calm), x);
    const cab = cabOf(R.w);
    const text = right ? r.right || v.label || "?" : r.left;
    sign(ctx, text, R.x + R.w / 2 + (right ? -cab / 2 : cab / 2), R.y + R.h - 45, l.wide ? 27 : 24, { max: R.w - cab - 34, edge: "#5e3214" });
  }
  ctx.restore();
  if (r.kind === "weigh") slider(ctx, w, l);
  else sign(ctx, x === null ? v.t("xAsk") : v.t("xIs", { x }), mid, l.wide ? foot + 46 : foot + 36, 25, { edge: "#0f6f78", fill: "#dff3ee" });
}
const POLY = new Map();
function parsed(r, side) {
  const key = r[side];
  if (!POLY.has(key)) POLY.set(key, wanted({ kind: "sort", load: key }));
  return POLY.get(key);
}
function driver(ctx, w, R, right, t, a) {
  const cab = cabOf(R.w);
  const x = right ? R.x + R.w - cab : R.x;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 13, R.y + R.h - 122, cab - 26, 36);
  ctx.clip();
  PERSON.x = x + cab / 2;
  PERSON.y = R.y + R.h - 72;
  PERSON.t = t;
  PERSON.scale = 0.52;
  GAZE.x = right ? -200 : 900;
  GAZE.y = PERSON.y - 60;
  PERSON.mood = Math.abs(a) > 0.03 ? "gasp" : w.phase === "judged" && w.res.ok ? "glad" : "wait";
  crowd[(w.at + (right ? 3 : 0) + w.level) % 6].draw(ctx, PERSON);
  ctx.restore();
}

function slider(ctx, w, l) {
  const s = l.slider;
  const wide = s.x1 - s.x0;
  const rail = bake.get(`rail${wide}|${document.fonts?.status}`, wide + 80, 70, (g) => {
    g.fillStyle = "#fffaf0";
    g.strokeStyle = "#a5602f";
    g.lineWidth = 3;
    rr(g, 3, 6, wide + 74, 58, 16);
    g.fill();
    g.stroke();
    g.strokeStyle = "#0f6f78";
    g.lineWidth = 5;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(40, 25);
    g.lineTo(40 + wide, 25);
    g.stroke();
    g.font = `800 19px ${FONT}`;
    g.textAlign = "center";
    g.fillStyle = INK;
    for (let i = 0; i <= MAX.x; i++) {
      const x = 40 + (wide * i) / MAX.x;
      g.fillRect(x - 1.5, 18, 3, 14);
      g.fillText(String(i), x, 56);
    }
    g.fillText("x", 17, 31);
  });
  put(ctx, rail, s.x0 - 40, s.y - 27);
  const x = sliderX(l, shownX(w) ?? 0);
  const knob = bake.get("knob", 40, 40, (g) => {
    g.fillStyle = "#d9583a";
    g.strokeStyle = "#5e1f10";
    g.lineWidth = 3;
    g.beginPath();
    g.arc(20, 20, 16, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.strokeStyle = "#fff3da";
    g.beginPath();
    g.moveTo(16, 13);
    g.lineTo(16, 27);
    g.moveTo(24, 13);
    g.lineTo(24, 27);
    g.stroke();
  });
  drop(ctx, knob, x, s.y - 2);
}

function belt(ctx, l) {
  const R = l.crate;
  const s = bake.get(`belt${R.w}x${R.h}`, R.w + 12, R.h + 16, (g) => {
    g.fillStyle = "rgba(60,24,8,.3)";
    rr(g, 6, 9, R.w, R.h, 26);
    g.fill();
    g.fillStyle = "#b9683f";
    g.strokeStyle = "#5e3214";
    g.lineWidth = 4;
    rr(g, 3, 3, R.w, R.h, 26);
    g.fill();
    g.stroke();
    g.fillStyle = "#fbe2b8";
    rr(g, 13, 12, R.w - 20, R.h - 40, 16);
    g.fill();
    g.strokeStyle = "rgba(185,104,63,.35)";
    g.lineWidth = 3;
    for (let x = 50; x < R.w - 14; x += 38) {
      g.beginPath();
      g.moveTo(x, 14);
      g.lineTo(x, R.h - 30);
      g.stroke();
    }
    g.fillStyle = "#f2b84b";
    for (let x = 28; x < R.w - 10; x += 30) {
      g.beginPath();
      g.arc(x, R.h - 13, 7, 0, Math.PI * 2);
      g.fill();
    }
  });
  put(ctx, s, R.x - 3, R.y - 3);
}

/** pack, eval, sort: a customer, a crate or a belt, and the table where it is counted. */
function counter(ctx, w, l, v, t, dt, calm) {
  const r = round(w);
  const st = v.stage;
  const x = shownX(w);
  const f = w.phase === "judged" ? 1 : w.phase === "show" ? (w.t - stageOf(w) * OPEN) / OPEN : 0;
  PERSON.x = l.who.x;
  PERSON.y = l.who.y + 4;
  PERSON.t = t;
  PERSON.scale = l.who.s;
  const judged = w.phase === "judged";
  PERSON.mood = judged ? (w.res.ok ? "glad" : "gasp") : "wait";
  GAZE.x = w.phase === "set" ? l.crate.x + l.crate.w / 2 : l.rack.x;
  GAZE.y = l.crate.y + 80;
  crowd[(w.at + w.level) % 6].draw(ctx, PERSON);
  if (v.speech) bubble(ctx, l.bubble, v.speech, l.who.x - 34 * l.who.s, l.who.y - 74 * l.who.s, l.wide ? 23 : 21);
  const s = spread(l, w, "crate");
  const k = st.glide("crate", s, dt, calm);
  const open = r.kind === "eval" ? (w.phase === "set" ? null : x) : f > 0.08 ? x : null;
  if (r.kind === "sort") belt(ctx, l);
  else crate(ctx, l.crate);
  const c = v.carry;
  if (st.bang > 0 && t - st.bang < 0.45 && !calm) for (let i = 0; i < s.items.length; i++) if (s.groups[s.items[i].g].of === st.who) k.y[i] -= Math.sin((t - st.bang) * 7) * 5;
  goods(ctx, s, k, open, c?.group ?? -1);
  if (c?.group !== undefined) lift(ctx, s, c);
  // The label: what the student is writing, on the crate itself.
  const shake = calm ? 0 : Math.max(0, 0.4 - (t - st.shook)) * Math.sin(t * 60) * 12;
  const text = r.kind === "eval" ? r.load : w.phase === "set" || !w.label ? v.label : w.label;
  sign(ctx, text || " ", l.crate.x + l.crate.w / 2 + shake, l.crate.y + l.crate.h - (r.kind === "sort" ? 10 : 22), l.wide ? 28 : 27, { min: 120, max: l.crate.w - 40, edge: "#5e3214" });
  rack(ctx, w, l, s, k, x ?? 0, f);
  sign(ctx, x === null ? v.t("xAsk") : v.t("xIs", { x }), l.xsign.x, l.xsign.y, 26, { edge: "#0f6f78", fill: "#dff3ee" });
}
/** A group in the hand. */
function lift(ctx, s, c) {
  ctx.save();
  let [mx, my, m] = [0, 0, 0];
  for (const q of s.groups) {
    if (q.of !== c.group) continue;
    mx += q.x + q.w / 2;
    my += q.y + q.h / 2;
    m++;
  }
  ctx.translate(c.x - mx / m, c.y - my / m - 10);
  for (const q of s.groups) if (q.of === c.group && q.tray) tray(ctx, q.x, q.y, q.w, q.h);
  for (const p of s.items) if (s.groups[p.g].of === c.group) item(ctx, p.t, p.x, p.y, s.u);
  ctx.restore();
}

/** The fifteen animals: one for every finished level. This is what the factory keeps. */
function prizes(ctx, l, w, done) {
  const two = l.kind === "weigh" || l.kind === "twin";
  let [x0, x1, y, k] = [16, l.S - 10, l.H - 4, 0.8];
  if (l.wide && l.kind === "weigh") [x0, x1, y, k] = [310, l.S - 40, l.given.y + 3, 0.66];
  else if (l.wide) {
    ledge(ctx, l, l.H - 40);
    if (shelfOf(w).length) x0 = 106;
  } else if (two || l.kind === "fill" || l.kind === "share") return;
  else [x1, y, k] = [l.W - 150, l.who.y + 6, 0.62];
  const step = (x1 - x0) / 15;
  for (let i = 0; i < 15; i++) if (done.includes(CATALOG[i].id)) animal(ctx, i, x0 + (i + 0.5) * step, y, k);
}

export function drawScene(ctx, w, t, l, v) {
  const st = v.stage;
  const calm = v.reduced || motion.calm;
  const dt = st.t < 0 || t < st.t || t - st.t > 0.6 ? 0 : t - st.t;
  st.t = t;
  backdrop(ctx, l, t, v.lowfx);
  const two = l.kind === "weigh" || l.kind === "twin";
  if (!two && (l.wide || (l.kind !== "fill" && l.kind !== "share"))) {
    WREN.x = l.wide ? l.crate.x + 58 : 48;
    WREN.y = l.wide ? l.crate.y + 34 : l.crate.y + 8;
    WREN.t = t;
    drawWren(ctx, WREN);
  }
  prizes(ctx, l, w, v.done);
  if (two) bridge(ctx, w, l, v, t, dt, calm);
  else if (l.kind === "fill" || l.kind === "share") {
    deal(ctx, w, l, v, dt, calm);
    const shake = calm ? 0 : Math.max(0, 0.4 - (t - st.shook)) * Math.sin(t * 60) * 12;
    sign(ctx, v.label || " ", l.crate.x + l.crate.w / 2 + shake, l.crate.y + l.crate.h - 22, 28, { min: 120, max: l.crate.w - 40, edge: "#5e3214" });
  } else counter(ctx, w, l, v, t, dt, calm);
  shelf(ctx, w, l, v);
  const c = v.carry;
  if (c?.item) {
    if (c.item === "tray") tray(ctx, c.x - 32, c.y - 14, 64, 26);
    else item(ctx, c.item, c.x, c.y - 6, c.item === "box" ? 30 : 40);
  }
}
