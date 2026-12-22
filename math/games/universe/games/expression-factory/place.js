// Expression Factory — where everything stands, for every screen shape. No DOM, no drawing.
// The same numbers serve the picture and the finger, so a thing is touched where it is seen.

import { shelfOf } from "./levels.js";
import { cartPoly, groupsOf, MAX, round } from "./rules.js";

/** Width of the desk (the controls) on a wide screen, in stage units. */
export const DESK = 272;
/** Width of a truck's cab; the goods stand on the bed beside it. */
export const cabOf = (w) => Math.min(56, w * 0.19);

const box = () => ({ x: 0, y: 0, w: 0, h: 0 });
const set = (o, x, y, w, h) => {
  o.x = x;
  o.y = y;
  o.w = w;
  o.h = h;
};
const L = {
  key: "",
  W: 0,
  H: 0,
  full: 0, // the whole picture, under the desk too
  S: 0,
  wide: true,
  kind: "",
  shelf: box(),
  crate: box(), // what the student packs, or the packed crate, or the belt
  given: box(), // the trays to fill, the pile, or the first truck
  rack: box(), // the customer's table: ten chocolates to a row
  bubble: box(),
  who: { x: 0, y: 0, s: 1 },
  slider: { x0: 0, x1: 0, y: 0 },
  xsign: { x: 0, y: 0 },
  floor: 0,
};

/** @param {{W: number, H: number, mode: string, sceneW?: number, sceneH?: number}} view @param {any} w */
export function place(view, w) {
  const { kind } = round(w);
  const key = `${view.W}|${view.H}|${view.mode}|${view.sceneW || 0}|${view.sceneH || 0}|${kind}`;
  if (L.key === key) return L;
  L.key = key;
  L.W = view.W;
  L.H = view.sceneH || view.H;
  L.full = view.H;
  L.kind = kind;
  L.wide = view.mode !== "stack";
  const S = (L.S = view.sceneW || (L.wide ? view.W - DESK - 8 : view.W));
  const H = L.H;
  const two = kind === "weigh" || kind === "twin";
  if (L.wide) {
    L.floor = H - 46;
    set(L.shelf, 12, 122, 88, H - 138);
    L.who.x = S - 92;
    L.who.y = 268;
    L.who.s = 1.62;
    set(L.bubble, 236, 74, S - 236 - 172, 104);
    set(L.rack, S - 290, 306, 278, 172);
    const left = kind === "sort" || kind === "eval" ? 16 : 112;
    set(L.crate, left, 226, S - 306 - left, H - 226 - 52);
    if (two) {
      const from = kind === "twin" ? 112 : 16;
      const half = (S - 14 - from - 14) / 2;
      const y = kind === "twin" ? 128 : 100;
      const h = kind === "twin" ? 320 : 290;
      set(L.given, from, y, half, h);
      set(L.crate, from + half + 14, y, half, h);
      L.slider.x0 = 70;
      L.slider.x1 = S - 60;
      L.slider.y = H - 48;
    } else if (kind === "fill" || kind === "share") {
      set(L.crate, 112, 156, (S - 126) * 0.47, H - 156 - 52);
      set(L.given, 112 + (S - 126) * 0.47 + 16, 72, (S - 126) * 0.53 - 6, H - 72 - 44);
    }
  } else {
    const foot = 96;
    L.floor = H - foot - 4;
    set(L.shelf, 8, H - foot, S - 16, foot - 8);
    L.who.x = S - 74;
    L.who.y = H > 580 ? 146 : 124;
    L.who.s = 1.2;
    set(L.bubble, 10, H > 580 ? 14 : 6, S - 162, H > 580 ? 104 : 92);
    set(L.rack, S - 304, L.who.y + 24, 284, H > 580 ? 150 : 126);
    const noShelf = kind === "eval" || kind === "sort";
    const top = L.rack.y + L.rack.h + 18;
    set(L.crate, 14, top, S - 28, (noShelf ? H - 12 : H - foot - 8) - top);
    if (two) {
      const half = (S - 30) / 2;
      set(L.given, 10, 30, half, H - 30 - foot - 66);
      set(L.crate, 20 + half, 30, half, H - 30 - foot - 66);
      L.slider.x0 = 42;
      L.slider.x1 = S - 42;
      L.slider.y = H - 44;
    } else if (kind === "fill" || kind === "share") {
      set(L.given, 10, 10, S - 20, H * 0.45);
      set(L.crate, 14, H * 0.45 + 22, S - 28, H - foot - 8 - H * 0.45 - 22);
    }
  }
  L.xsign.x = L.wide ? L.rack.x + 52 : 134;
  L.xsign.y = L.wide ? L.rack.y - 26 : L.rack.y + 26;
  return L;
}

/** The shelf's places, in order: a column on a wide screen, a row on a phone. */
export function shelfSpot(l, n, i) {
  const s = l.shelf;
  if (l.wide) {
    const h = Math.min(104, s.h / n);
    return { x: s.x, y: s.y + s.h - h * (n - i), w: s.w, h };
  }
  return { x: s.x + (s.w / n) * i, y: s.y, w: s.w / n, h: s.h };
}

export const sliderX = (l, v) => l.slider.x0 + ((l.slider.x1 - l.slider.x0) * v) / MAX.x;
export const slideAt = (l, x) => Math.max(0, Math.min(MAX.x, Math.round(((x - l.slider.x0) / (l.slider.x1 - l.slider.x0)) * MAX.x)));

/** Rack cells: ten to a row, six rows at most. */
export const cell = (l) => l.rack.w / 10;
export const cellY = (l) => Math.min(l.rack.w / 10, l.rack.h / 6);
export const roomAt = (l, x, y) => {
  const col = Math.ceil((x - l.rack.x) / cell(l));
  const row = Math.floor((y - l.rack.y) / cellY(l));
  if (row < 0) return 0;
  return Math.max(0, Math.min(MAX.room, Math.min(5, row) * 10 + Math.max(0, Math.min(10, col))));
};

/** The student's crate as groups: one open crate, or k equal trays. */
export function cartGroups(w) {
  const { k, a, b, c } = w.cart;
  return [{ k, a, b, c }];
}
/** What stands in the crate's place. */
export function crateLoad(w) {
  const r = round(w);
  if (r.kind === "eval") return groupsOf(r.load);
  if (r.kind === "sort") return w.groups;
  if (r.kind === "weigh") return groupsOf(r.right);
  return cartGroups(w);
}
export function givenLoad(w) {
  const r = round(w);
  if (r.kind === "weigh" || r.kind === "twin") return groupsOf(r.left);
  if (r.kind === "fill") return [{ k: r.k, a: r.a, b: r.b }];
  if (r.kind === "share") return [{ k: 1, a: r.a, b: r.b }];
  return [];
}

/**
 * Fit a load into a rectangle: every term is a group, every tray a group of its own.
 * Returns { u, items: [{t, x, y, g}], groups: [{x, y, w, h, of, tray}] }. u is the unit:
 * a box is 2u wide, a chocolate u. Items stand on (x, y) as their centre.
 */
export function arrange(load, R, big = 34) {
  const cells = [];
  load.forEach((g, of) => {
    for (let i = 0; i < g.k; i++) cells.push({ a: Math.abs(g.a), b: Math.abs(g.b), c: g.c || 0, na: g.a < 0, nb: g.b < 0, of, tray: g.k > 1 });
  });
  for (let u = big; ; u -= 1) {
    // Compact groups first; long low ones when the place is wide and shallow.
    for (const long of [1.7, 4, 9, 30]) {
      const out = flow(cells, R, u, long);
      if (out) return out;
    }
    if (u <= 7) return flow(cells, { ...R, h: 1e9 }, 7, 1.7);
  }
}
function shape(c, u, wide, long) {
  // Boxes in rows, then loose chocolates under them; the row length keeps the group compact.
  const n = c.b + c.c;
  const area = c.a * 2.3 * 2.1 + n * 1.1;
  const len = Math.max(c.a ? 2.3 : 0, n ? Math.min(n, 2) * 1.08 : 0, Math.min(wide / u - (c.tray ? 0.7 : 0), Math.ceil(Math.sqrt(area * long))));
  const across = c.a ? Math.max(1, Math.min(c.a, Math.floor(len / 2.3))) : 0;
  const per = n ? Math.max(1, Math.min(n, Math.floor(Math.max(len, across * 2.3) / 1.08))) : 0;
  const rowsA = c.a ? Math.ceil(c.a / across) : 0;
  const rowsB = n ? Math.ceil(n / per) : 0;
  const pad = c.tray ? 0.42 : 0.12;
  return {
    across,
    per,
    rowsA,
    w: (Math.max(across * 2.3, per * 1.08) + pad * 2) * u,
    h: (rowsA * 2.12 + rowsB * 1.08 + pad * 2 + (c.tray ? 0.25 : 0)) * u,
    pad: pad * u,
  };
}
function flow(cells, R, u, long) {
  const gap = u * 0.5;
  const shapes = cells.map((c) => shape(c, u, R.w, long));
  const rows = [];
  let row = null;
  shapes.forEach((s, i) => {
    if (!row || row.w + gap + s.w > R.w) rows.push((row = { w: -gap, h: 0, list: [] }));
    row.w += gap + s.w;
    row.h = Math.max(row.h, s.h);
    row.list.push(i);
  });
  const tall = rows.reduce((h, r) => h + r.h, 0) + gap * (rows.length - 1);
  if (tall > R.h || rows.some((r) => r.w > R.w)) return null;
  const items = [];
  const groups = [];
  // Loads stand on the ground: the last row touches the bottom.
  let y = R.y + (R.h - tall) * 0.62;
  for (const r of rows) {
    let x = R.x + (R.w - r.w) / 2;
    for (const i of r.list) {
      const c = cells[i];
      const s = shapes[i];
      const top = y + r.h - s.h;
      const g = groups.length;
      groups.push({ x, y: top, w: s.w, h: s.h, of: c.of, tray: c.tray });
      const mid = x + s.w / 2;
      for (let j = 0; j < c.a; j++) {
        const line = Math.floor(j / s.across);
        const n = Math.min(s.across, c.a - line * s.across);
        items.push({ t: c.na ? "nobox" : "box", x: mid + ((j % s.across) - (n - 1) / 2) * 2.3 * u, y: top + s.pad + (line * 2.12 + 1.06) * u, g });
      }
      const from = top + s.pad + s.rowsA * 2.12 * u;
      for (let j = 0; j < c.b + c.c; j++) {
        const line = Math.floor(j / s.per);
        const n = Math.min(s.per, c.b + c.c - line * s.per);
        items.push({ t: j >= c.b || c.nb ? "cup" : "one", x: mid + ((j % s.per) - (n - 1) / 2) * 1.08 * u, y: from + (line + 0.5) * 1.08 * u, g });
      }
      x += s.w + gap;
    }
    y += r.h + gap;
  }
  return { u, items, groups };
}

/** The part of a place where goods may stand: under its sign, inside its walls. */
const inner = { x: 0, y: 0, w: 0, h: 0 };
export function room4(R, kind, which) {
  const truck = kind === "weigh" || kind === "twin";
  const sort = kind === "sort";
  const cab = truck ? cabOf(R.w) : 0;
  const head = truck ? 14 : sort ? 6 : which === "given" ? 48 : 10;
  const foot = truck ? 74 : sort ? 28 : which === "given" && kind === "fill" ? 12 : 52;
  const side = sort ? 4 : 14;
  inner.x = R.x + side + (which === "given" ? cab : 0);
  inner.y = R.y + head;
  inner.w = R.w - side * 2 - cab;
  inner.h = R.h - head - foot;
  return inner;
}

const keep = { crate: { key: "", v: null }, given: { key: "", v: null } };
/** The arranged load in `crate` or `given`, worked out again only when it changes. */
export function spread(l, w, which) {
  const load = which === "crate" ? crateLoad(w) : givenLoad(w);
  let key = `${l.key}|`;
  for (const g of load) key += `${g.k},${g.a},${g.b},${g.c || 0};`;
  const c = keep[which];
  if (c.key !== key) {
    c.key = key;
    c.v = arrange(load, room4(l[which], l.kind, which), l.kind === "sort" ? 32 : l.wide ? 40 : 34);
  }
  return c.v;
}

/** Everything a finger can take hold of, topmost last. The list is reused. */
const list = [];
const add = (id, x, y, w, h, drag) => list.push({ id, x, y, w, h, drag });
export function targets(l, w) {
  list.length = 0;
  if (w.over || w.phase === "show" || (w.phase === "judged" && w.res.ok)) return list;
  const { kind } = l;
  if (kind === "eval") add("room", l.rack.x - 6, l.rack.y - 6, l.rack.w + 12, l.rack.h + 12, true);
  else if (kind === "weigh") add("slide", l.slider.x0 - 30, l.slider.y - 34, l.slider.x1 - l.slider.x0 + 60, 72, true);
  else if (kind === "sort") {
    const s = spread(l, w, "crate");
    for (const g of s.groups) add(`g${g.of}`, g.x, g.y, g.w, g.h, true);
  } else {
    const tools = shelfOf(w);
    tools.forEach((t, i) => {
      const p = shelfSpot(l, tools.length, i);
      add(`s:${t}`, p.x, p.y, p.w, p.h, true);
    });
    const s = spread(l, w, "crate");
    const r = s.u;
    for (const p of s.items) {
      const h = p.t === "box" ? r : r / 2;
      add(`c:${p.t}`, p.x - h, p.y - h, h * 2, h * 2, true);
    }
  }
  return list;
}
export const inside = (R, x, y) => x >= R.x && x <= R.x + R.w && y >= R.y && y <= R.y + R.h;
export { cartPoly };
