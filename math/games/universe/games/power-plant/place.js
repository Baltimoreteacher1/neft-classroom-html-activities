// Power Plant — where everything stands, for every screen shape. No DOM, no drawing.
//
// The same numbers serve the picture and the finger. Light runs along an axis: to the
// right on a wide screen, upward on a phone held upright. "u" goes along it, "v" across.

import { TOWN } from "./levels.js";
import { kindOf } from "./math.js";
import { round } from "./rules.js";

const L = {
  W: 0, H: 0, mode: "", key: "", wide: true, up: 0, deck: 0, horizon: 0, cx: 0,
  lamp: { x: 0, y: 0 }, u0: 0, u1: 0, S: 0,
  town: { x: 0, y: 0, w: 0, h: 0, cols: 0, rows: 0, cw: 0, ch: 0, n: 0 },
  sign: { x: 0, y: 0 },
  rail: { y: 0, up: 0, down: 0, s: 0, q: 1, x: [], w: [], x0: 0, x1: 0 },
  shelf: [], plate: { x: 0, y: 0 }, keeper: { x: 0, y: 0, s: 1 },
};
export const isRail = (k) => k.k !== "build" && k.k !== "write";
/** Everything that lies on the shelf for this round. */
export const shelfOf = (k) => (k.k === "order" ? [...k.sup, "+", "−", "×", "÷"] : k.k === "build" || k.k === "fill" ? k.sup : []);

function townOf(l, n) {
  const t = l.town;
  t.n = n;
  if (l.wide) {
    t.w = 290;
    t.x = l.W - t.w - 18;
    t.cols = n <= 20 ? 5 : 10;
    t.rows = Math.ceil(n / t.cols);
    t.ch = Math.min(n <= 10 ? 104 : 72, (334 - l.up) / t.rows);
    t.h = t.ch * t.rows;
    t.y = 416 - l.up - t.h;
  } else {
    t.w = 456;
    t.x = (l.W - t.w) / 2;
    t.cols = n <= 10 ? 5 : n <= 50 ? 10 : 20;
    t.rows = Math.ceil(n / t.cols);
    t.ch = Math.min(80, 168 / t.rows);
    t.h = t.ch * t.rows;
    t.y = 272 - t.h;
  }
  t.cw = t.w / t.cols;
}

/** `cover`: the picture behind the title, with the whole town. @param {{W: number, H: number, mode: string}} view @param {any} w */
export function place(view, w, cover = false) {
  const k = round(w);
  const key = `${cover}.${w.level}.${w.at}.${k.t}.${k.cells?.length}`;
  if (L.W === view.W && L.H === view.H && L.mode === view.mode && L.key === key) return L;
  Object.assign(L, { W: view.W, H: view.H, mode: view.mode, key, wide: view.mode !== "stack" });
  const { W, H, wide } = L;
  const rail = !cover && isRail(k);
  // Phone on its side: the controls take more of the picture, so the foot of it moves up.
  L.up = view.mode === "side" ? 18 : 0;
  townOf(L, cover || k.k === "guess" ? TOWN : k.t);
  L.horizon = wide ? 262 : 236;
  L.deck = wide ? 392 : H - (rail ? 146 : 84);
  L.lamp.x = wide ? 118 : W / 2;
  L.lamp.y = wide ? 238 : rail ? H - 132 : H - 66;
  L.u0 = wide ? 206 : rail ? 44 : 56;
  L.u1 = wide ? L.town.x - 62 : L.lamp.y - 322;
  L.S = wide ? 174 : 230;
  L.cx = wide ? (178 + L.town.x) / 2 : W / 2;
  L.sign.x = L.town.x + L.town.w / 2;
  L.sign.y = wide ? 438 - L.up : 292;
  L.keeper = wide ? { x: 40, y: 420, s: 1.3 } : { x: 44, y: L.deck + 22, s: 1.15 };
  L.plate.x = wide ? L.cx : W - 92;
  L.plate.y = wide ? 410 - L.up : H - 62;
  // The rail and its tiles.
  const r = L.rail;
  const cells = k.cells || [];
  const span = wide ? L.town.x - 190 : W - 70;
  const wide1 = (c) => (c !== null && kindOf(c) === "e" ? 0.62 : c !== null && kindOf(c) === "o" ? 0.72 : 1);
  const sum = cells.reduce((a, c) => a + wide1(c), 0) || 1;
  const gap = 9;
  r.s = Math.min(wide ? (cells.length === 1 ? 130 : 108) : cells.length === 1 ? 104 : 74, (span - gap * (cells.length - 1)) / sum);
  // After a run the rail lies lower and smaller, clear of the light above it.
  r.q = Math.min(1, (wide ? 56 : 52) / r.s);
  r.up = wide ? 244 : H - 196;
  r.down = wide ? 424 - L.up : H - 46;
  let x = L.cx - (sum * r.s + gap * (cells.length - 1)) / 2;
  r.x0 = x;
  cells.forEach((c, i) => {
    r.w[i] = wide1(c) * r.s;
    r.x[i] = x;
    x += r.w[i] + gap;
  });
  r.x1 = x - gap;
  r.x.length = r.w.length = cells.length;
  // The shelf.
  const shelf = shelfOf(k);
  const m = shelf.length;
  L.shelf = shelf.map((v, i) => {
    if (k.k === "build") {
      if (wide) return { v, x: L.cx + (i - (m - 1) / 2) * 104 - 34, y: 398 - L.up * 1.7, w: 68, h: 72 };
      return { v, x: W - 86, y: H - 98 - (m - i) * 60 + 4, w: 74, h: 56 };
    }
    const s = Math.min(wide ? 62 : 58, (wide ? 480 : W - 16) / m - 8);
    return { v, x: L.cx + (i - (m - 1) / 2) * (s + 8) - s / 2, y: wide ? 434 - L.up - s / 2 : H - 52 - s / 2, w: s, h: s };
  });
  return L;
}

/** Middle of window i. Window 0 is at the bottom left; rows fill upward. */
export const winX = (l, i) => l.town.x + ((i % l.town.cols) + 0.5) * l.town.cw;
export const winY = (l, i) => l.town.y + l.town.h - (Math.floor(i / l.town.cols) + 0.4) * l.town.ch;
/** How many windows are open when a finger rests at (x, y): counted row by row to that window. */
export function countAt(l, x, y) {
  const t = l.town;
  const row = Math.floor((t.y + t.h - y) / t.ch);
  if (row < 0) return 0;
  const col = Math.max(-1, Math.min(t.cols - 1, Math.floor((x - t.x) / t.cw)));
  return Math.max(0, Math.min(t.n, Math.min(row, t.rows - 1) * t.cols + col + 1));
}

/** Distance along the axis of part j of m (part 0 is the lamp itself). */
export const along = (l, m, j) => (j === 0 ? (l.wide ? 40 : 18) : l.u0 + ((l.u1 - l.u0) * (j - 1)) / Math.max(l.wide ? 3 : 2, m - 1) - (l.wide ? l.lamp.x : 0));
export const spread = (l, m, j) => l.S * (0.24 + (0.76 * Math.max(0, j - 1)) / Math.max(3, m - 1));
export const axisX = (l, u, v) => (l.wide ? l.lamp.x + u : l.lamp.x - v);
export const axisY = (l, u, v) => (l.wide ? l.lamp.y + v : l.lamp.y - u);
export const pitch = (l, m) => along(l, m, 2) - along(l, m, 1);

const pool = [];
const list = [];
/** What a finger can take hold of now. The same array every time. */
export function targets(w, l) {
  const k = round(w);
  list.length = 0;
  const add = (id, x, y, ww, h, drag = true) => {
    const o = (pool[list.length] ||= { id: "", x: 0, y: 0, w: 0, h: 0, drag: true });
    o.id = id;
    o.x = x;
    o.y = y;
    o.w = ww;
    o.h = h;
    o.drag = drag;
    list.push(o);
  };
  if (w.phase === "run" || (w.phase === "judged" && w.ok)) return list;
  if (k.k === "guess") add("town", l.town.x - 14, l.town.y - 10, l.town.w + 28, l.town.h + 22);
  if (k.k === "write") {
    add("b", l.plate.x - 74, l.plate.y - 34, 84, 74);
    add("e", l.plate.x + 14, l.plate.y - 46, 60, 60);
  }
  if (k.k === "build")
    w.row.forEach((_, i) => {
      const u = along(l, k.room, i + 1);
      const half = Math.max(17, pitch(l, k.room) / 2 - 2);
      if (l.wide) add(`row${i}`, l.lamp.x + u - half, l.lamp.y - 100, half * 2, 200);
      else add(`row${i}`, l.lamp.x - 120, l.lamp.y - u - half, 240, half * 2);
    });
  const r = l.rail;
  const low = w.phase === "judged";
  const y = low ? r.down : r.up;
  const q = low ? r.q : 1;
  const sx = (x) => l.cx + (x - l.cx) * q;
  if (k.k === "fill" || k.k === "order") k.cells.forEach((c, i) => c === null && w.cells[i] !== null && add(`cell${i}`, sx(r.x[i]), y - (r.s * q) / 2, r.w[i] * q, r.s * q));
  if (k.k === "ring" || k.k === "order") {
    const [a, b] = w.ring || [0, w.cells.length - 1];
    add("open", sx(r.x[a]) - 24 * q, y - r.s * q * 0.72, 26 * q, r.s * q * 1.44);
    add("close", sx(r.x[b] + r.w[b]) - 2, y - r.s * q * 0.72, 26 * q, r.s * q * 1.44);
  }
  if (w.phase === "set" || k.k === "build") l.shelf.forEach((s, i) => add(`part${i}`, s.x, s.y, s.w, s.h));
  return list;
}
/** The gap a part would drop into at (x, y): the nearest that takes its kind, or -1. */
export function gapAt(w, l, x, y, op) {
  const k = round(w);
  if (Math.abs(y - l.rail.up) > l.rail.s * 1.15) return -1;
  let best = -1;
  let least = l.rail.s * 1.3;
  k.cells.forEach((c, i) => {
    if (c !== null || (k.k === "order" && (i % 2 === 1) !== op)) return;
    const d = Math.abs(x - l.rail.x[i] - l.rail.w[i] / 2);
    if (d < least) [least, best] = [d, i];
  });
  return best;
}
/** The rail cell nearest to x, for an end of the ring. */
export function cellAt(l, x) {
  let best = 0;
  for (let i = 1; i < l.rail.x.length; i++) if (Math.abs(x - l.rail.x[i] - l.rail.w[i] / 2) < Math.abs(x - l.rail.x[best] - l.rail.w[best] / 2)) best = i;
  return best;
}
