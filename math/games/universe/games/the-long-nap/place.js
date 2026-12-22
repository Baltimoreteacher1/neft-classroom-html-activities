// The Long Nap — where everything stands, for every screen shape. No DOM, no drawing.
//
// The same function serves the picture and the finger, so a thing is always touched
// where it is seen.

import { sleepsOf, task } from "./rules.js";

/** Units of drag, and of rim, for one year. */
export const YEAR = 56;
/** The tray's width on a wide screen, in stage units. */
export const TRAY = 296;

const L = { W: 0, H: 0, mode: "", cls: "", wide: true, scene: 0, sceneW: 0, x0: 0, x1: 0, bough: 0, ground: 0, burrow: 0, half: 0, rim: 0, R: 0, mid: 0, trunk: 0, core: 0 };

/** Which of three cuts through the hill a task needs: a long bough, a big nest, or room for a tree. */
export const cutOf = (w) => (w.trees.length ? "tree" : task(w).shells || task(w).kind === "short" ? "nest" : "bough");

/** @param {{W: number, H: number, mode: string}} view @param {any} w */
export function place(view, w) {
  const cls = cutOf(w);
  if (L.W === view.W && L.H === view.H && L.mode === view.mode && L.cls === cls && L.sceneW === (view.sceneW || 0)) return L;
  L.mode = view.mode;
  L.sceneW = view.sceneW || 0;
  L.cls = cls;
  L.W = view.W;
  L.H = view.H;
  L.wide = view.mode !== "stack";
  L.scene = view.sceneW || (L.wide ? L.W - TRAY - 4 : L.W);
  L.mid = L.scene / 2;
  const cut = (bough, nest, tree) => (cls === "tree" ? tree : cls === "nest" ? nest : bough);
  if (L.wide) {
    L.trunk = 78;
    L.x0 = 158;
    L.x1 = L.scene - 46;
    L.bough = cut(136, 122, 96);
    L.ground = cut(288, 252, 318);
    L.rim = L.H - 72;
    L.R = 620;
    L.core = cut(25, 30, 19);
  } else {
    L.trunk = 36;
    L.x0 = 84;
    L.x1 = L.W - 50;
    L.bough = L.H * cut(0.29, 0.25, 0.222);
    L.ground = L.H * cut(0.52, 0.46, 0.57);
    L.rim = L.H - 90;
    L.R = 470;
    L.core = cut(28, 32, 22);
  }
  L.burrow = (L.ground + L.rim) / 2 + 7;
  L.half = (L.rim - L.ground) / 2 - 11;
  return L;
}

/** The years shown on the bough: a little past the last one that matters. */
export function boughYears(w) {
  const k = task(w);
  if (k.kind === "sleeps") return k.years.at(-1) * 1.06;
  if (k.kind === "partner") return k.duet * 1.06;
  // Never the meeting year: the length of the bough must not tell who will be caught.
  if (k.kind === "hide") return k.through * 1.03;
  if (w.end) return Math.max(w.end * 1.06, 6);
  return 24;
}
export const yearX = (l, w, y) => l.x0 + ((l.x1 - l.x0) * y) / boughYears(w);
/** The bough sags a little toward its tip. */
export const boughY = (l, x) => {
  const u = (x - l.x0) / (l.x1 - l.x0);
  return l.bough + 7 * Math.sin(u * 2.6) - 5 * u;
};

/** How many rooms are dug under the oak for this task. */
export const rooms = (w) => (task(w).kind === "short" ? task(w).want.length : task(w).kind === "queen" ? 1 : w.nests.length || Math.max(1, sleepsOf(w).length || w.v.length));
export function roomX(l, n, i) {
  const gap = n > 2 ? l.scene / 3 : l.scene / 2;
  return l.mid + (i - (n - 1) / 2) * gap * (n > 1 ? (l.wide ? 0.92 : 1) : 0);
}
export const roomHalf = (l, n) => Math.min(l.wide ? 112 : 104, (l.scene / Math.max(2, n)) * 0.47);

// ---------- factor trees ----------
/** Fills out[tree][node] = {x, y, d, leaf}. Leaves stand in reading order, so a tree keeps the shape it was split in. */
export function treeSpots(w, l, out) {
  const m = w.trees.length;
  out.length = m;
  for (let t = 0; t < m; t++) {
    const tree = w.trees[t];
    const spot = (out[t] ||= []);
    spot.length = tree.length;
    let deep = 0;
    let n = 0;
    const walk = (i, d) => {
      deep = Math.max(deep, d);
      const p = tree[i];
      const s = (spot[i] ||= { x: 0, y: 0, d: 0, leaf: false });
      s.d = d;
      s.leaf = !p.kids;
      if (!p.kids) s.x = n++;
      else {
        walk(p.kids[0], d + 1);
        walk(p.kids[1], d + 1);
        s.x = (spot[p.kids[0]].x + spot[p.kids[1]].x) / 2;
      }
    };
    walk(0, 0);
    const left = l.wide ? 128 : 14;
    const span = (l.scene - left - 20) / m;
    const x0 = left + span * t + span / 2;
    const step = Math.min(l.wide ? 78 : 92, (span - 20) / n);
    const y0 = l.bough + (l.wide ? 34 : 40);
    const dy = Math.min(48, (l.ground - (w.nests.length > 1 ? 44 : 24) - y0) / Math.max(1, deep));
    for (const s of spot) {
      s.x = x0 + (s.x - (n - 1) / 2) * step;
      s.y = y0 + s.d * dy;
    }
  }
  return out;
}
export const POD = 19;

// ---------- the nest ----------
export const coreR = (l) => l.core;
export const nestR = (l) => Math.min(l.half, 104);
/** Mid radius of shell i of n, index 0 outside. */
export const shellR = (l, n, i) => {
  const [a, b] = [coreR(l), nestR(l)];
  const th = shellT(l, n);
  return Math.min(b, a + th * n) - th * (i + 0.5);
};
export const shellT = (l, n) => Math.min(l.cls === "nest" ? 27 : 19, (nestR(l) - coreR(l)) / Math.max(1, n));
export function nestAt(w, l, x, y) {
  const n = w.nests.length;
  for (let i = 0; i < n; i++) if (Math.hypot(x - roomX(l, n, i), y - l.burrow) < Math.max(nestR(l) + 14, roomHalf(l, n) * 0.8)) return i;
  return -1;
}
/** Which shell of nest i is under (x, y), or -1. */
export function shellAt(w, l, i, x, y) {
  const n = w.nests[i].length;
  const d = Math.hypot(x - roomX(l, w.nests.length, i), y - l.burrow);
  for (let j = 0; j < n; j++) if (Math.abs(d - shellR(l, n, j)) <= shellT(l, n) / 2 + 1) return j;
  return -1;
}
