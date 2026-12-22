// Skywritten — the twelve levels as numbers. No DOM.
//
// A scene is one stretch of the viaduct with one thing to work out. `make(r)`
// returns its numbers from a seeded generator r() in [0, 1); `first` is the
// authored set a student meets the first time. Everything is plain JSON.
//
//   W, top     how many posts and how high the sky is; wl, hl the steps of the two scales
//   kites      { heron | swift | long: { a, b, lead } }  lead: "nela", another kite, or "" (untied)
//   masts      [{ w, h, mw, mh, bells: [{ up, who, need }] }]  mw / mh: the student moves it that way;
//              a bell hangs `up` above the mast's own h
//   tie        who can hold a cord, in the order they are shown; ribbon: which kites the student writes for

import { rand } from "../../runtime/sim.js";
import { exact, hits, of, same, val } from "./math.js";

const pick = (r, list) => list[Math.floor(r() * list.length)];
const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const half = (x) => Math.abs(x * 2 - Math.round(x * 2)) < 1e-9;
const R = (a, b = 0) => ({ a: of(a), b: of(b) });
const kite = (a, lead = "", b = 0) => ({ ...R(a, b), lead });
const bell = (who = "any", up = 0, need = true) => ({ up, who, need });
const mast = (w, h, move, bells = [bell()]) => ({ w, h, mw: move.includes("w"), mh: move.includes("h"), bells });

/** Draw until the numbers pass; every generator below accepts well over one draw in fifty. */
function until(r, draw, ok) {
  for (let i = 0; i < 5000; i++) {
    const d = draw(r);
    if (ok(d)) return d;
  }
  throw new Error("skywritten: no numbers found");
}
/** Draw a list of numbers that passes, and build the scene from it. */
const drawn = (r, build, draw, ok) => build(...until(r, draw, ok));

const RATES = [1.5, 2, 2.5, 3, 4];

// ---------- 9-1 ----------
const free = (a, w) => ({
  k: "free", W: 7, top: 18, wl: 1, hl: 2, kites: { heron: kite(a, "nela") }, masts: [mast(w, a * w, "")], d: { a },
});
const findPost = (a, w, tie) => ({
  k: "post", W: 12, top: Math.max(20, a * w + 6), wl: 1, hl: 2,
  kites: { heron: kite(a, tie ? "" : "nela") }, masts: [mast(1, a * w, "w")], tie, d: { a, w, h: a * w },
});
const findKnot = (a, w, tie) => ({
  k: "knot", W: 12, top: Math.max(20, a * w + 6), wl: 1, hl: 2,
  kites: { heron: kite(a, tie ? "" : "nela") }, masts: [mast(w, 1, "h")], tie, d: { a, w, h: a * w },
});
// No draw where adding the rate, swapping the pair or turning the rule over also works.
const fair = (a, w) => a * w !== w + a && w !== a * w - a && a * a * w !== w && half(a * w) && a !== w && a * w !== w / a;
const rateAndPost = (r) => [pick(r, RATES), int(r, 3, 9)];
const drawPost = (r) => drawn(r, findPost, rateAndPost, ([a, w]) => fair(a, w) && a * w <= 24 && Number.isInteger(a * w));
const drawKnot = (r, tie) => drawn(r, (a, w) => findKnot(a, w, tie), rateAndPost, ([a, w]) => fair(a, w) && a * w <= 24 && a * w >= 6);

const twoBells = (a1, a2, w) => ({
  k: "chain", W: 6, top: a1 * a2 * w + 12, wl: 1, hl: 2,
  kites: { heron: kite(a1), swift: kite(a2) },
  masts: [mast(1, 0, "w", [bell("heron", a1 * w), bell("swift", a1 * a2 * w)])],
  tie: ["nela", "swift", "heron"], d: { a1, a2, w, h1: a1 * w, h2: a1 * a2 * w },
});
const topBell = (a1, a2, w) => ({
  k: "top", W: 6, top: a1 * a2 * w + 12, wl: 1, hl: 2,
  kites: { heron: kite(a1), swift: kite(a2) },
  masts: [mast(1, 0, "w", [bell("any", a1 * a2 * w), bell("heron", a1 * w, false), bell("swift", a2 * w, false)])],
  tie: ["nela", "heron", "swift"], d: { a1, a2, w, h2: a1 * a2 * w },
});
/** Whole or half heights inside the sky; for the top bell, out of reach of either kite alone. */
const chainFits = (a, b, w, high) =>
  w >= 2 && w <= 5 && a !== b && a * b * w <= 36 && a * b * w >= 12 && half(a * w) && half(b * w) && half(a * b * w) && a + b !== a * b &&
  (!high || Math.max(a, b) * 6 < a * b * w);
// The bell must have a second place it can move to with the same two kites.
const drawChain = (r, build, high) =>
  drawn(
    r,
    build,
    () => [pick(r, [1.5, 2, 2.5, 3]), pick(r, [1.5, 2, 2.5, 3, 4]), int(r, 2, 5)],
    ([a, b, w]) => chainFits(a, b, w, high) && [2, 3, 4, 5].some((v) => v !== w && chainFits(a, b, v, high)),
  );

const calling = (a, w, who, back, W) => ({
  k: "call", W, top: a * w + 7, wl: 1, hl: 2,
  kites: { [who]: kite(a) }, masts: [mast(2, a * w, "w")], vane: a * w,
  tie: [who, "nela", "vane"], start: back ? [[who, "nela"]] : [], d: { a, w, h: a * w },
});
const drawCall = (r, who, back) =>
  drawn(
    r,
    (a, w) => calling(a, w, who, back, who === "swift" ? 15 : 12),
    () => [pick(r, who === "swift" ? [3, 4, 5] : [1.5, 2, 2.5]), int(r, 3, 8)],
    ([a, w]) => fair(a, w) && a * w <= 24 && Number.isInteger(a * w),
  );

// ---------- 9-2 ----------
const cloud = (a, seen = 2) => ({
  k: "cloud", W: 9, top: 9 * a + 3, wl: 1, hl: 9 * a > 30 ? 5 : 2, cloud: [seen + 1, 8], show: { heron: seen },
  kites: { heron: kite(a, "nela") }, masts: [mast(4, 1, "wh"), mast(7, 1, "wh")], d: { a, seen, h1: a, h2: 2 * a },
});
const bar = (a1, a2, w) => ({
  k: "bar", W: 8, top: a1 * 8 + 10, wl: 2, hl: 10, snapW: 1, snapH: 5, cloud: [4.4, 8.4], show: { heron: 4, swift: 4 },
  kites: { heron: kite(a1, "nela"), swift: kite(a2, "nela") },
  masts: [mast(w === 7 ? 8 : 7, 10, "wh", [bell("heron", (a1 - a2) * w), bell("swift", 0)])],
  d: { a1, a2, w, gap: (a1 - a2) * w, h1: a1 * w, h2: a2 * w },
});
const drawBar = (r) =>
  drawn(
    r,
    bar,
    () => [...pick(r, [[15, 10], [10, 5], [20, 5], [20, 10], [15, 5]]), int(r, 5, 8)],
    ([a, b, w]) => a * w <= 120 && a - b !== w,
  );
const list = (a, w1, w2) => ({
  k: "list", W: 12, top: Math.min(40, Math.max(w1, w2) * a * a + 2), wl: 1, hl: 2,
  kites: { heron: kite(a, "nela") }, masts: [mast(1, 1, "wh"), mast(11, 1, "wh")], asks: [{ w: w1 }, { h: a * w2 }],
  d: { a, w1, h1: a * w1, w2, h2: a * w2 },
});
const drawList = (r) =>
  drawn(
    r,
    list,
    () => [pick(r, [2, 3, 4]), int(r, 2, 6), int(r, 2, 6)],
    ([a, w, v]) => w !== v && a * w <= 12 && a * v <= 12 && a * v !== w && a * w !== v && fair(a, w) && fair(a, v),
  );

// ---------- 9-3 ----------
const log = (a, ws, last) => ({
  k: "log", W: Math.max(8, last + 1), top: a * last + 6, wl: 1, hl: a * last > 24 ? 5 : 2,
  kites: { heron: kite(0) }, write: ["heron"], letters: ["w"],
  masts: [...ws, last].map((w) => mast(w, a * w, "")), log: ws.map((w) => [w, a * w]), d: { a, ws, last },
});
const drawLog = (r) => {
  const a = pick(r, [1.5, 2, 2.5, 3, 4]);
  const ws = pick(r, [[1, 2, 4], [2, 3, 5], [1, 3, 4], [2, 4, 5], [1, 2, 3]]);
  return log(a, ws, Math.min(8, ws[2] + int(r, 2, 3)));
};
const four = (a, b, [w1, w2, w3, w4]) => ({
  k: "four", W: 10, top: Math.max(a * w2, b * w4) + 6, wl: 1, hl: 2,
  kites: { heron: kite(0), swift: kite(0) }, write: ["heron", "swift"], letters: ["w"],
  masts: [[w1, a], [w2, a], [w3, b], [w4, b]].sort((p, q) => p[0] - q[0]).map(([w, x]) => mast(w, x * w, "")),
  d: { a, b, pts: [[w1, a * w1], [w2, a * w2], [w3, b * w3], [w4, b * w4]] },
});
/** The two bells that look closest together must not share a kite. */
export function nearestPairMisleads(sc) {
  const p = sc.masts;
  let best = 1e9;
  let pair = null;
  for (let i = 0; i < p.length; i++)
    for (let j = i + 1; j < p.length; j++) {
      const d = Math.hypot((p[i].w - p[j].w) / sc.W, (p[i].h - p[j].h) / sc.top);
      if (d < best) {
        best = d;
        pair = [p[i], p[j]];
      }
    }
  return pair[0].h * pair[1].w !== pair[1].h * pair[0].w;
}
const drawFour = (r) =>
  until(
    r,
    () => four(pick(r, [1, 1.5, 2, 2.5]), pick(r, [1.5, 2, 2.5, 3]), [int(r, 1, 9), int(r, 1, 9), int(r, 1, 9), int(r, 1, 9)]),
    (sc) => {
      const { a, b, pts } = sc.d;
      const ws = pts.map((p) => p[0]);
      return (
        a < b && new Set(ws).size === 4 && ws[0] < ws[1] && ws[2] < ws[3] && b * ws[3] <= 24 && a !== 1 &&
        ws[1] - ws[0] >= 2 && ws[3] - ws[2] >= 2 && nearestPairMisleads(sc) &&
        // no "w plus something" goes through two bells of one kite, or any two that would look like success
        Math.abs(ws[1] - ws[2]) > 0
      );
    },
  );
const pair = (a, w1, w2) => ({
  k: "pair", W: w2 + 1, top: a * w2 + 5, wl: 1, hl: a * w2 > 24 ? 5 : 2,
  kites: { heron: kite(0), swift: kite(0) }, write: ["heron", "swift"], letters: ["w", "h", "s"], some: true,
  masts: [mast(w1, a * w1, ""), mast(w2, a * w2, "")], d: { a, w1, w2, h1: a * w1, h2: a * w2 },
});
const tempt = (a, ws) => ({
  k: "tempt", W: ws[2] + 2, top: a * ws[2] + 5, wl: 1, hl: 2,
  kites: { heron: kite(0) }, write: ["heron"], letters: ["w"], masts: ws.map((w) => mast(w, a * w, "")),
  d: { a, ws, k: a * ws[0] - ws[0] },
});
const drawTempt = (r) => {
  const a = pick(r, [1.5, 2, 2.5, 3]);
  const w = a % 1 ? 2 : pick(r, a === 3 ? [1, 2] : [2, 3]);
  const m = w + int(r, 2, 3);
  return tempt(a, [w, m, Math.min(9, m + int(r, 2, 3))]);
};

// ---------- 9-4 ----------
const solve = (a, w) => ({
  k: "solve", W: 12, top: a * w + 8, wl: 1, hl: 5, hs: 1,
  kites: { heron: kite(0) }, write: ["heron"], letters: ["w"], masts: [mast(1, a * w, "w")], d: { a, w, h: a * w },
});
const drawSolve = (r) =>
  drawn(r, solve, () => [pick(r, [1.5, 2, 2.5, 3, 4, 5]), int(r, 6, 22) / 2], ([a, w]) => fair(a, w) && Number.isInteger(a * w) && a * w <= 40 && a * w >= 12);
const shelf = (a1, b, a2, h, w = 0) => ({
  k: w ? "rope" : "shelf", W: 31, top: h + 14, wl: h > 0 ? 5 : 1, hl: 10, snapW: 1, shelf: h, rope: w,
  kites: { heron: kite(a1, "nela", b), swift: kite(a2, "nela") }, choose: true,
  masts: [{ w: 3, h: 0, mw: true, mh: false, peg: "any", bells: [] }], d: { a1, b, a2, h, w },
});
const far = (a, b, h) => (h - b) / a;
const shelfFits = (a, b, c, h, longer) => {
  const p = far(a, b, h);
  const q = far(c, 0, h);
  return (
    a < c && h > b + 5 && Number.isInteger(p) && Number.isInteger(q) && Math.min(p, q) >= 5 && Math.max(p, q) <= 30 &&
    (longer === "heron" ? p > q : q > p) && far(a, 0, h) !== q
  );
};
const CLOUDS = Array.from({ length: 12 }, (_, i) => 5 * (i + 4));
// The cloud must have a second height it can move to with the same two kites.
const drawShelf = (r, longer) =>
  drawn(
    r,
    shelf,
    () => [pick(r, [1.5, 2, 2.5]), pick(r, [5, 10, 15]), pick(r, [2.5, 3, 4, 5]), pick(r, CLOUDS)],
    ([a, b, c, h]) => shelfFits(a, b, c, h, longer) && CLOUDS.some((o) => o !== h && shelfFits(a, b, c, o, longer)),
  );
/** The rope hangs past the end of one kite's reach and inside the other's. */
const drawRope = (r) => {
  const { a1, b, a2, h } = drawShelf(r, r() < 0.5 ? "heron" : "swift").d;
  const p = far(a1, b, h);
  const q = far(a2, 0, h);
  return shelf(a1, b, a2, h, int(r, Math.min(p, q) + 1, Math.max(p, q)));
};
const lanterns = (a1, n1, a2, n2) => {
  const p = Math.ceil(n1 / a1);
  const q = Math.ceil(n2 / a2);
  return {
    k: "lantern", W: 9, top: Math.max(a1 * 9, a2 * 9) > 96 ? 96 : Math.max(a1, a2) * 9, wl: 1, hl: 10, snapW: 1, silk: p + q,
    kites: { heron: kite(a1, "nela"), swift: kite(a2, "nela") },
    masts: [
      { w: 1, h: 0, mw: true, mh: false, peg: "heron", reach: n1, bells: [] },
      { w: 2, h: 0, mw: true, mh: false, peg: "swift", reach: n2, bells: [] },
    ],
    d: { a1, n1, a2, n2, p, q },
  };
};
const drawLanterns = (r) =>
  drawn(
    r,
    lanterns,
    () => [pick(r, [10, 12, 15]), 5 * int(r, 7, 14), pick(r, [10, 12, 15]), 5 * int(r, 7, 14)],
    ([a, n, b, m]) => a !== b && n !== m && n % a && m % b && Math.ceil(n / a) !== Math.ceil(m / b) && Math.ceil(n / a) <= 8 && Math.ceil(m / b) <= 8 && Math.ceil(n / a) >= 3 && Math.ceil(m / b) >= 3,
  );
const great = (a, b, n) => ({
  k: "great", W: 11, top: Math.min(130, a * b * 11 + 4), wl: 1, hl: 10, snapW: 1,
  kites: { heron: kite(a, "nela"), swift: kite(b, "heron"), long: kite(0) }, write: ["long"], letters: ["w"],
  masts: [{ w: 2, h: 0, mw: true, mh: false, peg: "long", reach: n, bells: [] }], d: { a, b, n, r: a * b, w: Math.ceil(n / (a * b)) },
});
const drawGreat = (r) =>
  drawn(
    r,
    great,
    () => [pick(r, [1.5, 2, 2.5, 3]), pick(r, [2, 3, 4, 5]), 5 * int(r, 8, 21)],
    ([a, b, n]) => {
      const m = a * b;
      const w = Math.ceil(n / m);
      return Number.isInteger(m) && m >= 6 && m <= 12 && a + b !== m && n % m && w >= 6 && w <= 10;
    },
  );

// ---------- the twelve ----------
const TIE2 = ["nela", "heron"];
export const LEVELS = [
  { id: "9-1-meet", light: 0, scenes: [
    { first: () => free(2, 3), make: (r) => free(pick(r, [1.5, 2, 2.5]), pick(r, [2, 4])) },
    { first: () => findPost(2, 4), make: drawPost },
    { first: () => findKnot(2, 6, TIE2), make: (r) => drawKnot(r, TIE2) },
  ] },
  { id: "9-1-stretch", light: 0.08, scenes: [
    { first: () => twoBells(2, 3, 3), make: (r) => drawChain(r, twoBells) },
    { first: () => topBell(2, 3, 4), make: (r) => drawChain(r, topBell, true) },
  ] },
  { id: "9-1-catch", light: 0.16, scenes: [
    { first: () => calling(3, 5, "swift", false, 15), make: (r) => drawCall(r, "swift", false) },
    { first: () => calling(2.5, 4, "heron", true, 12), make: (r) => drawCall(r, "heron", true) },
  ] },
  { id: "9-2-meet", light: 0.25, scenes: [
    { first: () => cloud(3), make: (r) => cloud(pick(r, [2, 3, 4, 5]), int(r, 2, 3)) },
    { first: () => cloud(2.5), make: (r) => cloud(pick(r, [1.5, 2.5, 3.5, 4.5]), int(r, 2, 3)) },
  ] },
  { id: "9-2-stretch", light: 0.33, scenes: [
    { first: () => bar(15, 10, 6), make: drawBar },
    { first: () => bar(20, 10, 5), make: drawBar },
  ] },
  { id: "9-2-catch", light: 0.42, scenes: [
    { first: () => list(3, 4, 3), make: drawList },
    { first: () => list(2, 5, 3), make: drawList },
  ] },
  { id: "9-3-meet", light: 0.5, scenes: [
    { first: () => log(2.5, [1, 2, 4], 6), make: drawLog },
    { first: () => log(1.5, [2, 4, 5], 8), make: drawLog },
  ] },
  { id: "9-3-stretch", light: 0.58, scenes: [
    { first: () => four(1.5, 2.5, [4, 8, 2, 6]), make: drawFour },
    { first: () => pair(6, 2, 4), make: (r) => pair(pick(r, [4, 6, 8, 9, 10]), ...pick(r, [[2, 4], [1, 3], [2, 3], [1, 4]])) },
  ] },
  { id: "9-3-catch", light: 0.66, scenes: [
    { first: () => tempt(2, [2, 5, 8]), make: drawTempt },
    { first: () => tempt(1.5, [2, 6, 9]), make: drawTempt },
  ] },
  { id: "9-4-meet", light: 0.75, scenes: [
    { first: () => solve(2.5, 8), make: drawSolve },
    { first: () => solve(4, 4.5), make: drawSolve },
  ] },
  { id: "9-4-stretch", light: 0.86, scenes: [
    { first: () => shelf(2, 10, 2.5, 30), make: (r) => drawShelf(r, "swift") },
    { first: () => shelf(2, 10, 2.5, 60), make: (r) => drawShelf(r, "heron") },
    { first: () => shelf(1.5, 15, 2.5, 45, 19), make: drawRope },
  ] },
  { id: "9-4-catch", light: 1, scenes: [
    { first: () => findKnot(2.5, 8), make: (r) => drawKnot(r) },
    { first: () => lanterns(12, 50, 10, 55), make: drawLanterns },
    { first: () => great(2.5, 4, 85), make: drawGreat },
  ] },
];

/** What the student has set so far on this stretch. */
export function freshSet(sc) {
  const lead = {};
  for (const id in sc.kites) lead[id] = sc.kites[id].lead;
  lead.nela = "";
  for (const [from, to] of sc.start || []) lead[to] = from;
  return { lead, rules: {}, text: {}, pick: "", masts: sc.masts.map((m) => ({ w: m.w, h: m.h })) };
}

/** Would a student who did nothing already have it? (Starts are never answers.) */
export function startsSolved(sc) {
  if (sc.k === "free") return false;
  const moving = sc.masts.filter((m) => m.mw || m.mh);
  if (!moving.length) return false;
  return moving.every((m) =>
    m.bells.length ? m.bells.every((b) => Object.values(sc.kites).some((k) => val(k.a) && hits(k, m.w, m.h + b.up))) : false,
  );
}

/** Put scene `i` of the level into the world: the authored numbers, or new ones. */
export function setScene(w, i, fresh) {
  const spec = LEVELS[w.level].scenes[i];
  w.si = i;
  w.sc = fresh ? spec.make(() => rand(w)) : spec.first();
  resetStretch(w);
}
export function resetStretch(w) {
  w.set = freshSet(w.sc);
  w.phase = w.sc.k === "free" ? "fly" : "set";
  w.fly = null;
  w.silks = [];
  w.grab = -1;
}
/** One more bell notch with the same kites: the old gap no longer says how far to move. */
export function newNotch(w) {
  const spec = LEVELS[w.level].scenes[w.si];
  // "The same kite" is its rate, whether the kite carries it or the student's ribbon will.
  const key = (sc) => JSON.stringify([sc.k === "solve" ? sc.d.a : 0, ...Object.values(sc.kites).map((k) => [k.a, k.b])]);
  const old = w.sc;
  for (let i = 0; i < 400; i++) {
    const sc = spec.make(() => rand(w));
    if (key(sc) === key(old) && JSON.stringify(sc.d) !== JSON.stringify(old.d) && (!old.d.w || sc.d.w !== old.d.w)) return sc;
  }
  return spec.make(() => rand(w));
}

export function createWorld(level, seed) {
  const w = {
    rng: seed >>> 0, tick: 0, prevMask: 0, level, si: 0, sc: null, set: null, phase: "set", fly: null, silks: [], grab: -1,
    misses: 0, all: 0, rung: [], end: 0, hold: 0, auto: null, fresh: 0, sky: [],
    p: { w: LEVELS[level].scenes[0].first().k === "free" ? 0.2 : -0.9, v: 0, face: 1, x: 0, y: 0, vx: 0, side: 1, ground: 1 },
  };
  setScene(w, 0, false);
  return w;
}
export { exact, same };
