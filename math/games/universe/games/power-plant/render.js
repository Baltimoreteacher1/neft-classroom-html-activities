// Power Plant — the picture, back to front.

import { motion, Person } from "../../runtime/cast.js";
import { inOut, lerp, outBack, span } from "../../runtime/feel.js";
import { glow } from "../../runtime/light.js";
import { Baker, paint, put, rr, setLevelView, slab } from "../../runtime/materials.js";
import { fan, line, measure, medal, part, signOf } from "./beams.js";
import { TOWN } from "./levels.js";
import { face, kindOf, runRow, show } from "./math.js";
import { along, axisX, axisY, gapAt, isRail, pitch, shelfOf, spread } from "./place.js";
import { FLY, holes, PART, plan, round, waiting } from "./rules.js";
import { backdrop, boat, brassTrack, townLayer } from "./scenery.js";

const scene = new Baker();
const bits = new Baker();
const light = new Baker();
const INK = "#3a2108";
const COVER = runRow([3, 3, 3, 3]).steps[0].chain;
const NONE = [{ op: "lamp", n: 1, c: 1 }];

/** What the drawing remembers between frames. The world never depends on it. */
export class Stage {
  constructor() {
    this.marisol = new Person({ skin: "#b97a50", coat: "#d9734e", hair: "scarf", hairTone: "#f2b84b", habit: "sway", build: 1, seed: 3 });
    this.key = "";
    this.res = null;
    this.flat = [];
    this.m = 3;
    this.reset(0);
  }
  reset(t = 0) {
    this.popAt = -9;
    this.popI = -1;
    this.leverAt = -9;
    this.endAt = -9;
    this.backAt = t;
    this.mood = "wait";
  }
  placed(e, t) {
    this.popAt = t;
    this.popI = e.i;
  }
  lever(t) {
    this.leverAt = t;
    this.mood = "wait";
  }
  judged(e, _w, t) {
    this.endAt = t;
    this.mood = e.ok ? "glad" : e.key === "many" || e.key === "openFew" ? "gasp" : "sad";
  }
  /** The run of the parts as they stand, worked out once. */
  planOf(w) {
    const key = `${w.level}.${w.at}|${w.row}|${w.cells}|${w.ring}|${w.b}^${w.e}`;
    if (key === this.key) return this.res;
    this.key = key;
    this.res = plan(w);
    this.flat = this.res.steps.flatMap((s, si) => s.chain.slice(s.chain.length - s.fresh).map((p, i) => ({ op: p.op, n: p.n, si, at: s.chain.length - s.fresh + i })));
    const k = round(w);
    this.m = k.k === "build" ? k.room : Math.max(3, ...this.res.steps.map((s) => s.chain.length - 1));
    return this.res;
  }
  partAt(w, i) {
    this.planOf(w);
    return this.flat[i];
  }
}

export function drawScene(ctx, w, t, l, v) {
  const s = v.stage;
  const k = round(w);
  const cover = v.mode === "title";
  const run = !cover && (w.phase === "run" || w.phase === "judged");
  const still = v.reduced || motion.calm;
  setLevelView(true);
  slab(ctx, scene.get(`back${l.wide}${l.up}${l.W}x${l.H}.${l.deck}.${l.lamp.y}.${l.town.w}`, l.W, l.H, (g) => backdrop(g, l)), 0, 0);
  if (!v.contrast) shimmer(ctx, l, t, still, v.lowfx);
  boats(ctx, l, t, still, cover ? 8 : v.boats);
  // Night comes a little closer while the light travels.
  const res = cover || (!run && k.k !== "build") ? null : s.planOf(w);
  const dim = cover ? 0.25 : run ? (w.phase === "run" ? span(w.t, 0, 24) : w.ok ? 0.75 : 1) * 0.42 : 0;
  // The town.
  const t0 = l.town;
  const guess = k.k === "guess";
  const open = cover ? TOWN : guess ? (v.n >= 0 ? v.n : w.n) : t0.n;
  if (open < t0.n) windows(ctx, l, 0, t0.n);
  windows(ctx, l, 1, open);
  if (dim) {
    ctx.fillStyle = `rgba(10,46,58,${dim})`;
    ctx.fillRect(0, 0, l.W, l.H);
  }
  const want = cover ? TOWN : waiting(w);
  const fine = res && !res.err;
  const flown = cover ? 1 : !run ? 0 : w.phase === "judged" ? 1 : span(w.t, w.end - FLY * 0.42, w.end - 4);
  // A wrong guess: windows light only when there were beams for all of them and more.
  const lit = cover ? 81 : w.hid ? (w.light > w.n ? Math.round(w.n * flown) : 0) : fine ? Math.round(Math.min(w.light, want) * flown) : 0;
  if (lit) windows(ctx, l, 2, lit);
  if (run && w.hid && w.light < w.n) fog(ctx, l, t, still, span(w.t, 0, 40));
  gulls(ctx, l, t, still, !cover && s.mood === "gasp" ? t - s.endAt : -1);
  lanterns(ctx, l, w, cover);
  if (cover) {
    optics(ctx, l, 4, COVER, 5, 1, true, TOWN, false, "cover");
    keeper(ctx, l, t, s, w, v, true);
    return setLevelView(false);
  }
  if (!isRail(k) && l.wide) stands(ctx, l, k.k === "build" ? k.room : k.row ? s.m : Math.max(3, s.m));
  if (run) running(ctx, l, w, k, t, s, res, v, still);
  else {
    lampGlow(ctx, l, t, still);
    if (k.k === "build") {
      const chain = w.row.length ? res.steps[0].chain : NONE;
      // No light before the lever: only the lamp and the prisms standing.
      optics(ctx, l, s.m, chain, w.row.length ? 1 : chain.length, 1, false, 0, true, `set${s.key}`);
      row(ctx, l, s.m, chain, t, s, v);
    } else if (k.k === "write" && k.row) {
      ctx.globalAlpha = 0.8;
      k.row.forEach((n, i) => glass(ctx, l, Math.max(3, k.row.length), i + 1, "split", n, 1));
      ctx.globalAlpha = 1;
    }
    if (k.k === "write") plate(ctx, l, w, v);
    if (isRail(k)) rail(ctx, l, w, k, l.rail.up, v, s, t);
    shelf(ctx, l, w, k, v);
  }
  if (run && k.k === "write") plate(ctx, l, w, v);
  sign(ctx, l, w, k, run, flown, fine && !w.hid, v.n);
  keeper(ctx, l, t, s, w, v, false);
  if (v.held) carried(ctx, l, w, k, v);
  setLevelView(false);
}

// ---------- the town ----------
/** The first n windows of one state: whole rows, then the row in progress. */
function windows(ctx, l, state, n) {
  const t = l.town;
  if (!n) return;
  const s = scene.get(`town${state}.${t.n}.${t.cols}.${t.ch | 0}.${l.W}`, t.w + 40, t.h + 40, (g) => townLayer(g, t, state));
  const q = s.img.width / s.w;
  const full = Math.floor(n / t.cols);
  const rest = n % t.cols;
  const copy = (x, y, w, h) => ctx.drawImage(s.img, x * q, y * q, w * q, h * q, t.x - 20 + x, t.y - 20 + y, w, h);
  if (n >= t.n) return copy(0, 0, s.w, s.h);
  const y = 20 + t.h - full * t.ch;
  if (full) copy(0, y, s.w, s.h - y);
  if (rest) copy(0, y - t.ch, 20 + rest * t.cw, t.ch);
}

// ---------- things that move by themselves ----------
function shimmer(ctx, l, t, still, low) {
  if (low) return;
  ctx.fillStyle = "rgba(255,240,196,.5)";
  const sx = l.wide ? 505 : l.W * 0.24;
  for (let i = 0; i < 16; i++) {
    const p = still ? 0.5 : 0.5 + 0.5 * Math.sin(t * 1.4 + i * 2.1);
    const y = l.horizon + 8 + ((i * 37) % 100) * 0.9;
    ctx.fillRect(sx - 50 + ((i * 61) % 100), y, 24 * p, 1.6);
  }
}
function boats(ctx, l, t, still, lit) {
  for (let i = 0; i < 8; i++) {
    const s = bits.get(`boat${i < lit}`, 64, 62, (g) => boat(g, i < lit), 1.2);
    const k = 0.62 + (i % 3) * 0.17;
    const x = l.wide ? 226 + i * 44 : 14 + i * 60;
    const y = (l.wide ? 292 : 312) + (i % 3) * (l.wide ? 26 : 40) + (still ? 0 : Math.sin(t * 1.1 + i * 1.7) * 1.8);
    ctx.drawImage(s.img, x - 30 * k, y - 44 * k, 64 * k, 62 * k);
  }
}
/** Gulls sit about, and leave in a hurry when beams come at them. `since`: seconds after a scare. */
function gulls(ctx, l, t, still, since) {
  ctx.lineCap = "round";
  const n = since >= 0 ? 11 : 4;
  for (let i = 0; i < n; i++) {
    const up = since >= 0 ? (still ? 0.8 : Math.min(3, since)) : 0;
    const a = i * 2.4;
    const x = l.town.x + l.town.w * ((i * 0.37 + 0.12) % 1) + (since >= 0 ? Math.cos(a) * 70 * up - 40 * up : still ? 0 : Math.sin(t * 0.25 + a) * 60 - 160);
    const y = (since >= 0 ? l.town.y + 20 - up * (46 + (i % 4) * 16) : (l.wide ? 104 : 96) + i * 13 + (still ? 0 : Math.sin(t * 0.6 + a) * 8));
    if (y < -20) continue;
    const z = since >= 0 ? 17 : 10;
    const f = still ? 0.4 : Math.sin(t * (since >= 0 ? 15 : 4) + a);
    ctx.beginPath();
    ctx.moveTo(x - z, y - f * z * 0.5);
    ctx.quadraticCurveTo(x - z * 0.4, y - z * 0.4, x, y);
    ctx.quadraticCurveTo(x + z * 0.4, y - z * 0.4, x + z, y - f * z * 0.5);
    ctx.strokeStyle = "rgba(24,60,70,.55)";
    ctx.lineWidth = z * 0.34;
    ctx.stroke();
    ctx.strokeStyle = "#fffdf3";
    ctx.lineWidth = z * 0.22;
    ctx.stroke();
  }
}
/** Sea fog over the town: some windows stayed dark, and it does not say how many. */
function fog(ctx, l, t, still, k) {
  const t0 = l.town;
  ctx.fillStyle = `rgba(214,232,232,${0.34 * k})`;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.ellipse(t0.x + t0.w * ((i * 0.37 + 0.08) % 1) + (still ? 0 : Math.sin(t * 0.4 + i) * 12), t0.y + t0.h * ((i * 0.23 + 0.2) % 1), t0.w * 0.24, t0.h * 0.2 + 12, 0, 0, 7);
    ctx.fill();
  }
}
/** One lantern on the terrace wall for every town of this level. */
function lanterns(ctx, l, w, cover) {
  const n = cover ? 5 : w.rounds.length;
  for (let i = 0; i < n; i++) {
    const on = cover || i < w.solved;
    const x = (l.wide ? 104 : 100) + i * 27;
    const y = l.deck + 32;
    const s = bits.get(`lan${on}`, 24, 34, (g) => {
      paint(g, "brass", (q) => rr(q, 5, 4, 14, 24, 5), 5, 4, 14, 24, { tone: "#8d6430", drop: 2 });
      g.fillStyle = on ? "#fff2b8" : "#26505a";
      rr(g, 8, 9, 8, 14, 3);
      g.fill();
    });
    if (on) glow(ctx, x, y + 2, 26, "#ffcf66", 0.7);
    put(ctx, s, x - 12, y - 16);
  }
}
function keeper(ctx, l, t, s, w, v, cover) {
  const k = l.keeper;
  const run = w.phase !== "set";
  // A long rail needs the whole width of a phone; her face is in the caption then.
  if (!cover && !l.wide && !run && l.rail.x.length && l.rail.x0 < 92) return;
  s.marisol.draw(ctx, { x: k.x, y: k.y, t, scale: k.s, mood: cover ? "glad" : s.mood, look: v.held || (run ? l.sign : null) });
}
function lampGlow(ctx, l, t, still) {
  glow(ctx, l.lamp.x, l.lamp.y, 62 + (still ? 0 : Math.sin(t * 3) * 3), "#ffe08a", 0.9);
}

// ---------- the optics ----------
const thick = (l, m) => Math.min(l.wide ? 46 : 36, pitch(l, m) * 0.66);
/** Part j of m, `k` of its size. */
function glass(ctx, l, m, j, op, n, k) {
  const th = thick(l, m);
  const len = spread(l, m, j) + 26;
  const s = bits.get(`${op}${n}.${th | 0}.${len | 0}`, th + 28, len + 20, (g) => part(g, op, n, th, len));
  const u = along(l, m, j);
  const x = axisX(l, u, 0);
  const y = axisY(l, u, 0);
  ctx.save();
  ctx.translate(x, y);
  if (!l.wide) ctx.rotate(-Math.PI / 2);
  ctx.scale(k, k);
  ctx.drawImage(s.img, -s.w / 2, -s.h / 2, s.w, s.h);
  ctx.restore();
  const v = len / 2 + 17;
  // On a tall screen the numbers stand to the right of their parts.
  badge(ctx, signOf(op, n), l.wide ? x : x + v, l.wide ? y + v : y, l.wide ? 19 : 15, k);
}
function badge(ctx, text, x, y, r, k = 1) {
  const s = bits.get(`md${text}.${r | 0}`, r * 2 + 8, r * 2 + 8, (g) => medal(g, r + 4, r + 4, text, r));
  ctx.drawImage(s.img, x - (s.w * k) / 2, y - (s.h * k) / 2, s.w * k, s.h * k);
}
/** Light that has come to rest is painted once and kept until it changes. */
function optics(ctx, l, m, chain, shown, frac, home, want, soft, key) {
  if (frac < 1) return fan(ctx, l, m, chain, shown, frac, home, want);
  const id = `${key}.${shown}.${home}.${want}.${l.W}x${l.H}`;
  if (!light.map.has(id) && light.map.size > 2) light.clear();
  const s = light.get(id, l.W, l.H, (g) => fan(g, l, m, chain, shown, 1, home, want));
  if (soft) ctx.globalAlpha = 0.9;
  ctx.drawImage(s.img, 0, 0, s.w, s.h);
  ctx.globalAlpha = 1;
}
function row(ctx, l, m, chain, t, s, v) {
  for (let j = 1; j < chain.length; j++) {
    if (v.held?.from === j - 1 && v.held.id.startsWith("row") && v.held.far) continue;
    const k = j - 1 === s.popI && !v.reduced ? outBack(span(t, s.popAt, s.popAt + 0.28)) : 1;
    glass(ctx, l, m, j, chain[j].op, chain[j].n, 0.6 + 0.4 * k);
  }
}
/** Empty places where a prism can stand. */
function stands(ctx, l, m) {
  const u0 = along(l, m, 1);
  const u1 = along(l, m, m);
  const y = l.lamp.y + 118;
  const len = u1 - u0 + 44;
  put(ctx, bits.get(`track${len | 0}`, len, 16, (g) => brassTrack(g, len, 14)), l.lamp.x + u0 - 22, y);
}

function running(ctx, l, w, k, t, s, res, v, still) {
  const { marks } = w;
  let p = marks.length;
  if (w.phase === "run") while (p > 0 && marks[p - 1] > w.t) p--;
  const last = p === marks.length;
  const now = s.flat[Math.max(0, p - 1)];
  const step = res.steps[now?.si ?? 0];
  lampGlow(ctx, l, t, still);
  if (w.hid) return void board(ctx, l, show(k.cells, k.ring), w.phase === "judged" ? l.rail.down : l.rail.up);
  if (p && step) {
    const { chain } = step;
    const shown = now.at + 1;
    const since = w.phase === "judged" ? 999 : w.t - marks[p - 1];
    if (last && !res.err) {
      const frac = still ? 1 : inOut(span(since, 6, FLY * 0.62));
      if (shown > 1) optics(ctx, l, s.m, chain, shown - 1, 1, false, 0, false, `run${s.key}${now.si}`);
      if (frac > 0) optics(ctx, l, s.m, chain, shown, frac, true, waiting(w), false, `run${s.key}${now.si}`);
    } else {
      const frac = still ? 1 : span(since, 0, PART * 0.7);
      if (res.err && last) ctx.globalAlpha = still ? 0.5 : 0.45 + 0.3 * Math.sin(t * 23);
      optics(ctx, l, s.m, chain, shown, frac, false, 0, false, `run${s.key}${now.si}`);
      ctx.globalAlpha = 1;
    }
    for (let j = 0; j <= now.at; j++) {
      const c = chain[j];
      if (j || c.n > 1) {
        if (j) glass(ctx, l, s.m, j, c.op, c.n, j === now.at && !still ? 0.7 + 0.3 * outBack(span(since, 0, 14)) : 1);
        else badge(ctx, String(c.n), l.lamp.x, l.lamp.y, 19);
      }
      if (j) count(ctx, l, s.m, j, c.c);
    }
  }
  if (!isRail(k)) return;
  // The rail says what is being worked out now.
  const y = lerp(l.rail.up, l.rail.down, w.phase === "judged" ? 1 : inOut(span(w.t, 0, 18)));
  if (w.phase === "judged" && !w.ok) {
    ctx.save();
    ctx.translate(l.cx, y);
    ctx.scale(l.rail.q, l.rail.q);
    ctx.translate(-l.cx, -y);
    rail(ctx, l, w, k, y, v, s, t);
    return ctx.restore();
  }
  const next = s.flat[p];
  const cur = w.phase === "judged" || last ? null : res.steps[next.si];
  const text = cur ? cur.before : res.steps.at(-1).after || res.steps.at(-1).before;
  const b = board(ctx, l, text || String(w.light), y);
  if (cur?.hot) {
    const at = Math.max(0, text.indexOf(cur.hot, cur.pos));
    const sz = b.size;
    const x = b.x + width(text.slice(0, at), sz);
    ctx.strokeStyle = "#137f86";
    ctx.lineWidth = 4;
    rr(ctx, x - 7, y - sz * 0.72, width(cur.hot, sz) + 14, sz * 1.42, 12);
    ctx.stroke();
  }
}
const wide = new Map();
/** Measured once per text and size. */
function width(s, size) {
  const key = `${size}|${s}`;
  let w = wide.get(key);
  if (w === undefined) {
    if (wide.size > 300) wide.clear();
    w = measure(ruler(), s, size);
    wide.set(key, w);
  }
  return w;
}
let pen = null;
const ruler = () => (pen ||= document.createElement("canvas").getContext("2d"));
const B = { x: 0, size: 0 };
function board(ctx, l, text, y) {
  let size = l.wide ? 40 : 34;
  const max = l.wide ? 420 : l.W - 80;
  while (size > 18 && width(text, size) > max) size -= 2;
  const w = width(text, size) + 56;
  const h = size * 1.75;
  const s = bits.get(`bd${text}.${size}`, w + 8, h + 8, (g) => {
    paint(g, "brass", (q) => rr(q, 3, 2, w, h, 14), 3, 2, w, h, { tone: "#d5a14a", drop: 4 });
    g.fillStyle = "#fff5d9";
    rr(g, 10, 9, w - 14, h - 14, 9);
    g.fill();
    line(g, text, 3 + w / 2, 3 + h / 2, size, INK, { raised: "#a63e14" });
  });
  put(ctx, s, l.cx - w / 2 - 3, y - h / 2 - 2);
  B.x = l.cx - (w - 56) / 2;
  B.size = size;
  return B;
}
/** How many beams leave part j. */
function count(ctx, l, m, j, c) {
  const v = spread(l, m, j) / 2 + 32;
  const u = along(l, m, j);
  const text = String(c);
  const size = l.wide ? 25 : 20;
  const s = bits.get(`ct${text}${size}`, 64, 40, (g) => line(g, text, 32, 21, size, "#fff6cf", { halo: "#123f4b" }));
  put(ctx, s, (l.wide ? axisX(l, u, 0) : l.lamp.x - v - 4) - 32, (l.wide ? l.lamp.y - v : l.lamp.y - u) - 20);
}

// ---------- the rail and its parts ----------
const FACE = { n: "#fff3d0", p: "#fff3d0", e: "#ffd9b8", o: "#bfe6dd" };
function tile(ctx, v, x, y, w, h) {
  const s = bits.get(`tl${v}.${w | 0}`, w + 8, h + 10, (g) => {
    const kind = kindOf(v);
    paint(g, "brass", (q) => rr(q, 4, 2, w, h, 12), 4, 2, w, h, { tone: kind === "o" ? "#2f8f9a" : "#d5a14a", drop: 4 });
    g.fillStyle = FACE[kind];
    rr(g, 9, 7, w - 10, h - 11, 8);
    g.fill();
    const text = face(v);
    let size = h * 0.56;
    while (size > 12 && measure(g, text, size) > w - 14) size -= 1;
    line(g, text, 4 + w / 2, 3 + h / 2, size, INK, { raised: "#a63e14" });
  });
  put(ctx, s, x - 4, y - h / 2 - 2);
}
function rail(ctx, l, w, k, y, v, s, t) {
  const r = l.rail;
  const last = w.cells.length - 1;
  const bw = r.x1 - r.x0 + 36;
  put(ctx, bits.get(`rl${bw | 0}.${r.s | 0}`, bw + 8, r.s * 1.3 + 8, (g) => {
    paint(g, "wood", (q) => rr(q, 3, 2, bw, r.s * 1.3, 16), 3, 2, bw, r.s * 1.3, { tone: "#8a5a34", drop: 5, plank: 40 });
    g.fillStyle = "rgba(40,20,8,.35)";
    rr(g, 12, 10, bw - 18, r.s * 1.3 - 18, 11);
    g.fill();
  }), r.x0 - 21, y - r.s * 0.65 - 2);
  const h = v.held;
  const ring = h?.ring !== undefined ? h.ring : w.ring;
  if (ring) {
    ctx.fillStyle = "rgba(70,205,196,.42)";
    rr(ctx, r.x[ring[0]] - 5, y - r.s * 0.6, r.x[ring[1]] + r.w[ring[1]] - r.x[ring[0]] + 10, r.s * 1.2, 14);
    ctx.fill();
  }
  const spot = h?.v !== null && h?.v !== undefined && h.far ? gapAt(w, l, h.x, h.y, kindOf(h.v) === "o") : -1;
  const hole = holes(w)[w.sel];
  for (let i = 0; i <= last; i++) {
    const c = w.cells[i];
    const up = k.cells[i] !== null;
    const lift = i === s.popI && !v.reduced ? 1 - span(t, s.popAt, s.popAt + 0.2) : 0;
    if (!up) {
      ctx.fillStyle = "rgba(24,12,4,.55)";
      rr(ctx, r.x[i], y - r.s / 2, r.w[i], r.s, 12);
      ctx.fill();
      ctx.strokeStyle = i === spot ? "#fff7c8" : i === hole ? "#6fe3d8" : "#ffd98a";
      ctx.lineWidth = i === spot ? 5 : i === hole ? 3.5 : 2;
      ctx.setLineDash(c === null && i !== spot ? DASH : SOLID);
      ctx.stroke();
      ctx.setLineDash(SOLID);
    }
    if (c === null || (h?.from === i && h.far)) continue;
    tile(ctx, c, r.x[i], y - lift * 12, r.w[i], r.s);
  }
  if (k.k !== "ring" && k.k !== "order") return;
  const [a, b] = ring || [0, last];
  for (let e = 0; e < 2; e++) {
    const x = e ? r.x[b] + r.w[b] + 10 : r.x[a] - 10;
    const on = h?.id === (e ? "close" : "open");
    const hh = r.s * 1.5;
    const sp = bits.get(`rg${e}.${hh | 0}.${!!ring}`, 44, hh + 12, (g) => {
      const bow = (q) => {
        q.beginPath();
        q.moveTo(e ? 14 : 30, 8);
        q.quadraticCurveTo(e ? 36 : 8, 6 + hh / 2, e ? 14 : 30, hh + 4);
      };
      g.lineCap = "round";
      for (const [c, lw] of [["#0c4148", 15], [ring ? "#35b8ae" : "#c98f3a", 10], ["rgba(255,255,240,.6)", 3]]) {
        g.strokeStyle = c;
        g.lineWidth = lw;
        bow(g);
        g.stroke();
      }
    });
    put(ctx, sp, x - 22, y - hh / 2 - 6 - (on ? 4 : 0));
  }
}
const DASH = [7, 6];
const SOLID = [];
function shelf(ctx, l, w, k, v) {
  const list = shelfOf(k);
  if (!list.length) return;
  const f = l.shelf[0];
  const e = l.shelf.at(-1);
  const bx = f.x - 14;
  const by = f.y - (k.k === "build" ? 14 : 8);
  const bw = e.x + e.w - f.x + 28;
  const bh = e.y + e.h - f.y + (k.k === "build" ? 28 : 16);
  put(ctx, bits.get(`sh${bw | 0}x${bh | 0}`, bw + 8, bh + 8, (g) => {
    paint(g, "wood", (q) => rr(q, 3, 2, bw, bh, 12), 3, 2, bw, bh, { tone: "#7a4e2c", drop: 5, plank: 26 });
    g.fillStyle = "rgba(30,16,6,.4)";
    rr(g, 9, 8, bw - 12, bh - 12, 9);
    g.fill();
  }), bx - 3, by - 2);
  l.shelf.forEach((p, i) => {
    const used = k.k === "order" && kindOf(p.v) !== "o" && w.cells.includes(p.v);
    if (used || (v.held?.id === `part${i}` && v.held.far && k.k === "order" && kindOf(p.v) !== "o")) return;
    if (k.k !== "build") return tile(ctx, p.v, p.x, p.y + p.h / 2, p.w, p.h);
    small(ctx, p.v, p.x + p.w / 2, p.y + p.h / 2, l.wide ? 1 : 0.8);
    if (w.sel === i) {
      ctx.strokeStyle = "#ffe9a8";
      ctx.lineWidth = 2.5;
      rr(ctx, p.x, p.y, p.w, p.h, 10);
      ctx.stroke();
    }
  });
}
function small(ctx, n, x, y, k) {
  const s = bits.get(`sm${n}`, 60, 76, (g) => {
    g.translate(0, -4);
    part(g, "split", n, 32, 52);
    medal(g, 30, 58, String(n), 16);
  }, 1.3);
  ctx.drawImage(s.img, x - 30 * k, y - 36 * k, 60 * k, 76 * k);
}
function carried(ctx, l, w, k, v) {
  const h = v.held;
  if (!h.far || h.v === null || h.v === undefined) return;
  if (k.k === "build") {
    if (h.from < 0) {
      // Where it would go: the next free place in the row.
      const j = Math.min(w.row.length + 1, k.room);
      ctx.globalAlpha = 0.35;
      glass(ctx, l, v.stage.m, j, "split", h.v, 1);
      ctx.globalAlpha = 1;
    }
    small(ctx, h.v, h.x, h.y - 16, 1.35);
  } else tile(ctx, h.v, h.x - l.rail.s / 2, h.y - 14, l.rail.s * (kindOf(h.v) === "o" ? 0.8 : 1), l.rail.s);
}

// ---------- brass signs ----------
function plate(ctx, l, w, v) {
  const { x, y } = l.plate;
  const b = v.be ? v.be.b : w.b;
  const e = v.be ? v.be.e : w.e;
  put(ctx, bits.get("plate", 176, 112, (g) => {
    paint(g, "brass", (q) => rr(q, 4, 2, 166, 102, 14), 4, 2, 166, 102, { tone: "#d5a14a", drop: 5 });
    g.fillStyle = "#fff5d9";
    rr(g, 14, 32, 82, 62, 9);
    g.fill();
    rr(g, 104, 12, 54, 50, 9);
    g.fill();
  }), x - 86, y - 56);
  const on = w.phase === "set" ? (v.held ? (v.held.id === "e" ? 1 : 0) : w.sel) : -1;
  if (on >= 0) {
    ctx.strokeStyle = "#137f86";
    ctx.lineWidth = 3.5;
    if (on) rr(ctx, x + 18, y - 44, 54, 50, 9);
    else rr(ctx, x - 72, y - 24, 82, 62, 9);
    ctx.stroke();
  }
  num(ctx, b ? String(b) : "", x - 31, y + 8, 46, INK);
  num(ctx, e ? String(e) : "", x + 45, y - 18, 34, "#a63e14");
}
function num(ctx, text, x, y, size, color) {
  const s = bits.get(`nm${text}.${size}.${color}`, 90, 60, (g) => {
    if (text) return line(g, text, 45, 31, size, color);
    g.fillStyle = "rgba(90,56,20,.4)";
    rr(g, 31, 40, 28, 4, 2);
    g.fill();
  });
  put(ctx, s, x - 45, y - 30);
}
/** The quay's sign: a window and how many wait; after the run, a lamp and how many lights came. */
function sign(ctx, l, w, k, run, flown, fine, held) {
  const guess = k.k === "guess";
  const n = guess ? (held >= 0 ? held : w.n) || -1 : k.plate ? (run ? k.t : -1) : k.t;
  const left = String(n < 0 ? "" : n);
  const right = run && flown > 0.95 && fine ? String(w.light) : "";
  if (!left && !right) return;
  const w0 = right ? 214 : 116;
  const s = bits.get(`sg${left}|${right}`, w0 + 8, 58, (g) => {
    paint(g, "wood", (q) => rr(q, 3, 2, w0, 48, 11), 3, 2, w0, 48, { tone: "#1f7f86", drop: 4, plank: 24 });
    g.strokeStyle = "#fff3cf";
    g.lineWidth = 2.5;
    rr(g, 8, 7, w0 - 10, 38, 8);
    g.stroke();
    g.lineWidth = 3;
    rr(g, 20, 14, 18, 24, 6);
    g.stroke();
    g.beginPath();
    g.moveTo(29, 14);
    g.lineTo(29, 38);
    g.moveTo(20, 26);
    g.lineTo(38, 26);
    g.stroke();
    line(g, left, 76, 27, 31, "#fffaf0");
    if (!right) return;
    g.fillStyle = "#ffd85e";
    g.beginPath();
    g.arc(130, 26, 9, 0, 7);
    g.fill();
    g.strokeStyle = "#ffd85e";
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      g.beginPath();
      g.moveTo(130 + Math.cos(a) * 12, 26 + Math.sin(a) * 12);
      g.lineTo(130 + Math.cos(a) * 17, 26 + Math.sin(a) * 17);
      g.stroke();
    }
    line(g, right, 178, 27, 31, "#ffe58c");
  });
  put(ctx, s, l.sign.x - w0 / 2 - 3, l.sign.y - 26);
}
