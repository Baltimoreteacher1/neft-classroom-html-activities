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

/** A target drawn evenly first, then the rest around it: no one answer comes up often enough to guess. */
function evenly(r, targets, draw, ok, build) {
  for (let i = 0; i < 200; i++) {
    const t = pick(r, targets);
    for (let j = 0; j < 60; j++) {
      const d = draw(t);
      if (ok(d)) return build(...d);
    }
  }
  throw new Error("skywritten: no numbers found");
}
/** The same for short lists of sets: every one that fits, sorted by what it answers, once. */
function byAnswer(sets, build) {
  const groups = {};
  for (const d of sets) (groups[answer(build(...d))] ||= []).push(d);
  const all = Object.values(groups);
  return (r) => build(...pick(r, pick(r, all)));
}
/** Every way to take one value from each list. */
const mix = (...lists) => lists.reduce((all, l) => all.flatMap((a) => l.map((x) => [...a, x])), [[]]);
const span = (lo, hi, step = 1) => Array.from({ length: Math.round((hi - lo) / step) + 1 }, (_, i) => lo + i * step);
/** Thirteen rates, so the usual guesses (2, 2.5, 3) are right about one time in thirteen each. */
const WIDE = span(1.5, 7.5, 0.5);
/** The height scale's numbered step, and the small marks between. */
const marks = (top) => (top > 120 ? { hl: 20, hs: 5 } : top > 80 ? { hl: 10, hs: 5 } : top > 30 ? { hl: 5, hs: 1 } : { hl: 2 });

/** Sky enough that a bell at height h hangs clear of the board of rates, one line of it or two. */
const roof = (h, lines = 1) => Math.ceil(h * (lines > 1 ? 1.36 : 1.24)) + 1;

// ---------- 9-1 ----------
const free = (a, w) => ({
  k: "free", W: 7, top: 18, wl: 1, hl: 2, kites: { heron: kite(a, "nela") }, masts: [mast(w, a * w, "")], d: { a },
});
const findPost = (a, w, W = 12) => {
  const top = Math.max(20, roof(a * w));
  return {
    k: "post", W, top, wl: 1, ...marks(top), kites: { heron: kite(a, "nela") }, masts: [mast(1, a * w, "w")], d: { a, w, h: a * w },
  };
};
const TIE2 = ["nela", "heron"];
const findKnot = (a, w, tie) => {
  const top = Math.max(20, roof(a * w));
  return {
    k: "knot", W: 12, top, wl: 1, ...marks(top), snapH: 1, kites: { heron: kite(a, tie ? "" : "nela") }, masts: [mast(w, 1, "h")], tie, d: { a, w, h: a * w },
  };
};
// New numbers after a miss are never bigger than the first ones: no rate, post or height
// above the first set's, and no half post or decimal it did not have. So the first numbers
// sit at the top of what can be dealt there (the unit test holds every stretch to it).
// No draw where adding the rate, swapping the pair or turning the rule over also works.
const fair = (a, w) => a * w !== w + a && w !== a * w - a && a * a * w !== w && half(a * w) && a !== w && a * w !== w / a;
const whole = (a, w, most) => fair(a, w) && a * w <= most && Number.isInteger(a * w);
const drawPost = (r) => evenly(r, span(3, 15), (w) => [int(r, 2, 3), w, 16], ([a, w]) => whole(a, w, 45), findPost);
const KNOTS = mix([2, 3, 4], span(3, 9)).filter(([a, w]) => whole(a, w, 36));
const HALVES = mix([1.5, 2, 2.5], span(3, 12)).filter(([a, w]) => whole(a, w, 30));
const drawKnot = byAnswer(KNOTS, (a, w) => findKnot(a, w, TIE2));
const drawLast = byAnswer(HALVES, (a, w) => findKnot(a, w));

/** Two kites in a chain: a1 is the rate of the kite that answers Nela, a2 of the one flown from it. */
const pairOf = (a1, a2, first) => (first === "heron" ? { heron: kite(a1), swift: kite(a2) } : { heron: kite(a2), swift: kite(a1) });
const twoBells = (a1, a2, w, first = "heron", W = 6) => {
  const top = Math.max(a1 * a2 * w + 12, roof(a1 * a2 * w, 2));
  return {
    k: "chain", W, top, wl: 1, ...marks(top), kites: pairOf(a1, a2, first),
    masts: [mast(1, 0, "w", [bell(first, a1 * w), bell(first === "heron" ? "swift" : "heron", a1 * a2 * w)])],
    tie: ["nela", "swift", "heron"], d: { a1, a2, w, h1: a1 * w, h2: a1 * a2 * w, first },
  };
};
const topBell = (a1, a2, w, W = 6) => {
  const top = Math.max(a1 * a2 * w + 12, roof(a1 * a2 * w, 2));
  return {
    k: "top", W, top, wl: 1, ...marks(top), kites: pairOf(a1, a2, "heron"),
    masts: [mast(1, 0, "w", [bell("any", a1 * a2 * w), bell("heron", a1 * w, false), bell("swift", a2 * w, false)])],
    tie: ["nela", "heron", "swift"], d: { a1, a2, w, h2: a1 * a2 * w, first: "heron" },
  };
};
const chainFits = (a, b, w, most) => a !== b && a * b * w <= most && half(a * w) && half(b * w) && half(a * b * w) && a + b !== a * b;
const drawChain = (r) =>
  evenly(
    r,
    span(2, 8),
    (w) => [int(r, 2, 3), int(r, 2, 3), w, pick(r, ["heron", "swift"]), 10],
    ([a, b, w]) => chainFits(a, b, w, 48),
    twoBells,
  );
// Past the middle of the bridge neither kite could reach the top bell alone.
const drawTop = (r) =>
  evenly(r, span(7, 18), (w) => [int(r, 2, 4), int(r, 2, 4), w, 20], ([a, b, w]) => chainFits(a, b, w, 144) && Math.min(a, b) * w > 20, topBell);

const calling = (a, w, who, back, W) => {
  const top = Math.max(a * w + 7, roof(a * w));
  return {
    k: "call", W, top, wl: 1, ...marks(top), kites: { [who]: kite(a) }, masts: [mast(2, a * w, "w")], vane: a * w,
    tie: [who, "nela", "vane"], start: back ? [[who, "nela"]] : [], d: { a, w, h: a * w },
  };
};
const drawCall = (r, who, back) =>
  who === "swift"
    ? evenly(r, span(3, 14), (w) => [int(r, 2, 3), w, who, back, 16], ([a, w]) => whole(a, w, 42), calling)
    : evenly(r, [...span(3, 12), 14, 16], (w) => [pick(r, [1.5, 2, 2.5]), w, who, back, 18], ([a, w]) => whole(a, w, 40), calling);

// ---------- 9-2 ----------
const cloud = (a, seen = 2) => ({
  k: "cloud", W: 9, top: 9 * a + 3, wl: 1, ...marks(9 * a + 3), cloud: [seen + 1, 8], show: { heron: seen },
  kites: { heron: kite(a, "nela") }, masts: [mast(4, 1, "wh"), mast(7, 1, "wh")], d: { a, seen, h1: a, h2: 2 * a },
});
const drawCloud = (r) => cloud(pick(r, [...span(2, 12), 15]), int(r, 2, 3));
const drawCloud2 = (r) => cloud(pick(r, WIDE), int(r, 2, 3));
const bar = (a1, a2, w, W = 8) => ({
  k: "bar", W, top: a1 * W + 10, wl: 2, hl: a1 * W > 120 ? 20 : 10, snapW: 1, snapH: 5, cloud: [4.4, W + 0.4], show: { heron: 4, swift: 4 },
  kites: { heron: kite(a1, "nela"), swift: kite(a2, "nela") },
  masts: [mast(w === W - 1 ? W : W - 1, 10, "wh", [bell("heron", (a1 - a2) * w), bell("swift", 0)])],
  d: { a1, a2, w, gap: (a1 - a2) * w, h1: a1 * w, h2: a2 * w },
});
/** Bars no longer, farther or higher than the first one. */
const barsTo = (gap, w0) =>
  byAnswer(
    mix([10, 15, 20], [5, 10, 15], span(5, w0), [10]).filter(([a, b, w]) => a > b && a - b !== w && (a - b) * w <= gap && a * w <= 20 * w0),
    bar,
  );
const list = (a, w1, w2) => ({
  k: "list", W: 16, top: Math.min(40, Math.max(w1, w2) * a * a + 2), wl: 1, hl: 2,
  kites: { heron: kite(a, "nela") }, masts: [mast(1, 1, "wh"), mast(15, 1, "wh")], asks: [{ w: w1 }, { h: a * w2 }],
  d: { a, w1, h1: a * w1, w2, h2: a * w2 },
});
const listsTo = (a, far, most) =>
    byAnswer(
      mix([a], span(2, far), span(2, far)).filter(
        ([, w, v]) => w !== v && a * w <= most && a * v <= most && a * v !== w && a * w !== v && fair(a, w) && fair(a, v),
      ),
      list,
    );
const LISTS = [{ 2: listsTo(2, 10, 20) }, { 2: listsTo(2, 8, 24), 3: listsTo(3, 8, 24) }];
/** `was`: the numbers just flown. The same kite again, so the old silk is a graph to read new pairs from. */
const drawList = (i) => (r, was) => LISTS[i][was?.a || pick(r, i ? [2, 3] : [2])](r);

// ---------- 9-3 ----------
const log = (a, ws, last) => ({
  k: "log", W: Math.max(8, last + 1), top: a * last + 6, wl: 1, ...marks(a * last + 6),
  kites: { heron: kite(0) }, write: ["heron"], letters: ["w"],
  masts: [...ws, last].map((w) => mast(w, a * w, "")), log: ws.map((w) => [w, a * w]), d: { a, ws, last },
});
// No row for post 1: there the rate would be printed.
const drawLog = (rates) => (r) => log(pick(r, rates), pick(r, [[2, 3, 5], [2, 4, 5], [3, 4, 6], [2, 5, 6], [3, 5, 6]]), 8);
const four = (a, b, [w1, w2, w3, w4]) => {
  const top = Math.max(a * w2, b * w4) + 6;
  return {
    k: "four", W: 10, top, wl: 1, ...marks(top),
    kites: { heron: kite(0), swift: kite(0) }, write: ["heron", "swift"], letters: ["w"],
    masts: [[w1, a], [w2, a], [w3, b], [w4, b]].sort((p, q) => p[0] - q[0]).map(([w, x]) => mast(w, x * w, "")),
    d: { a, b, pts: [[w1, a * w1], [w2, a * w2], [w3, b * w3], [w4, b * w4]] },
  };
};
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
/** Both rates first, each pair as often as any other. */
const PAIRS = mix([1.5, 2, 2.5, 3], [2, 2.5, 3, 3.5, 4]).filter(([a, b]) => a < b);
const drawFour = (r) => {
  const [a, b] = pick(r, PAIRS);
  return until(
    r,
    () => four(a, b, [int(r, 2, 9), int(r, 2, 9), int(r, 2, 9), int(r, 2, 9)]),
    (sc) => {
      const ws = sc.d.pts.map((p) => p[0]);
      return new Set(ws).size === 4 && ws[1] - ws[0] >= 2 && ws[3] - ws[2] >= 2 && b * ws[3] <= 28 && nearestPairMisleads(sc);
    },
  );
};
const pair = (a, w1, w2) => ({
  k: "pair", W: w2 + 1, top: a * w2 + 5, wl: 1, ...marks(a * w2 + 5),
  kites: { heron: kite(0), swift: kite(0) }, write: ["heron", "swift"], letters: ["w", "h", "s"], some: true,
  masts: [mast(w1, a * w1, ""), mast(w2, a * w2, "")], d: { a, w1, w2, h1: a * w1, h2: a * w2 },
});
const drawPair = (r) => pair(int(r, 3, 14), ...pick(r, [[2, 4], [2, 3], [3, 4]]));
/**
 * One bell, two rules: one kite multiplies and one adds, both go through the first bell,
 * and after it each has a bell of its own. `plus` is the kite that adds.
 */
const meet = (a, [w1, w2, w3], plus) => {
  const c = a * w1 - w1;
  const times = plus === "swift" ? "heron" : "swift";
  const top = Math.max(a * w2, w3 + c) + 6;
  return {
    k: "meet", W: Math.max(w2, w3) + 2, top, wl: 1, ...marks(top),
    kites: { heron: kite(0), swift: kite(0) }, write: ["heron", "swift"], letters: ["w"],
    masts: [mast(w1, a * w1, "", [bell("both")]), mast(w2, a * w2, "", [bell(times)]), mast(w3, w3 + c, "", [bell(plus)])].sort((p, q) => p.w - q.w),
    d: { a, c, ws: [w1, w2, w3], plus, times },
  };
};
const drawMeet = (a0, far, most) => (r) =>
  until(
    r,
    () => {
      const w = int(r, 2, 3);
      const m = w + int(r, 2, 3);
      const e = m + int(r, 1, 3);
      return meet(pick(r, WIDE.filter((a) => a > 1.5 && a <= a0)), r() < 0.5 ? [w, m, e] : [w, e, m], pick(r, ["heron", "swift"]));
    },
    (sc) => sc.masts.every((m) => m.w <= far && m.h <= most),
  );

// ---------- 9-4 ----------
const solve = (a, w, W = 12) => ({
  k: "solve", W, top: a * w + 8, wl: 1, hl: 5, hs: 1,
  kites: { heron: kite(0) }, write: ["heron"], letters: ["w"], masts: [mast(1, a * w, "w")], d: { a, w, h: a * w },
});
const drawSolve = (r) =>
  evenly(r, span(3, 14), (w) => [pick(r, [1.5, 2, 2.5]), w, 16], ([a, w]) => whole(a, w, 35), solve);
const drawSolve2 = (r) =>
  evenly(r, span(3, 10.5, 0.5), (w) => [pick(r, [1.5, 2, 2.5, 3, 4]), w], ([a, w]) => whole(a, w, 42), solve);
const sky2 = (a1, b, a2, h) => ({
  W: 31, top: h + 14, wl: 5, hl: 10, shelf: h, kites: { heron: kite(a1, "nela", b), swift: kite(a2, "nela") }, choose: true,
});
const shelf = (a1, b, a2, h) => ({
  k: "shelf", ...sky2(a1, b, a2, h), snapW: 1,
  masts: [{ w: 3, h: 0, mw: true, mh: false, peg: "any", bells: [] }], d: { a1, b, a2, h },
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
const drawSky = (r) => [pick(r, [1, 1.5]), pick(r, [5, 10, 15, 20]), pick(r, [2, 2.5, 3, 4]), pick(r, span(20, 70, 5))];
/** Either kite may be the one that gets farthest. */
const shelvesTo = (a, b, c, h, post) =>
  byAnswer(
    mix([1, 1.5, 2, 2.5], [5, 10, 15, 20], [2, 2.5, 3, 4, 5], span(20, h, 5)).filter(
      (d) => d[0] <= a && d[1] <= b && d[2] <= c && Math.max(far(d[0], d[1], d[3]), far(d[2], 0, d[3])) <= post && ["heron", "swift"].some((id) => shelfFits(...d, id)),
    ),
    shelf,
  );
/** The same white cloud over one bell: at its post one kite is still below, the other already lost. */
const under = (a1, b, a2, h, w) => {
  const pick = a1 * w + b <= h ? "heron" : "swift";
  return {
    k: "under", ...sky2(a1, b, a2, h), snapH: 1, masts: [mast(w, 4, "h")],
    d: { a1, b, a2, h, w, pick, up: pick === "heron" ? a1 * w + b : a2 * w },
  };
};
const drawUnder = (r) =>
  drawn(
    r,
    under,
    () => [...drawSky(r), int(r, 8, 24)],
    ([a, b, c, h, w]) => {
      const p = a * w + b;
      const q = c * w;
      return Number.isInteger(p) && Number.isInteger(q) && p <= h !== q <= h && Math.min(p, q) >= 12 && Math.min(p, q) <= 56 && Math.max(p, q) <= 96 && Math.min(p, q) !== h;
    },
  );
const lanterns = (a1, n1, a2, n2) => {
  const p = Math.ceil(n1 / a1);
  const q = Math.ceil(n2 / a2);
  return {
    k: "lantern", W: 9, top: Math.min(96, Math.max(a1, a2) * 9), wl: 1, hl: 10, snapW: 1,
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
    () => [pick(r, [8, 10, 12, 15]), 5 * int(r, 6, 14), pick(r, [8, 10, 12, 15]), 5 * int(r, 6, 14)],
    ([a, n, b, m]) => {
      const p = Math.ceil(n / a);
      const q = Math.ceil(m / b);
      return a !== b && n !== m && n % a && m % b && p !== q && Math.max(p, q) <= 8 && Math.min(p, q) >= 3;
    },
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
    () => [pick(r, [1.5, 2, 2.5]), pick(r, [2, 3, 4]), 5 * int(r, 6, 19)],
    ([a, b, n]) => {
      const m = a * b;
      const w = Math.ceil(n / m);
      return m >= 6 && m <= 12 && a + b !== m && n % m && w >= 5 && w <= 10;
    },
  );

// ---------- the twelve ----------
export const LEVELS = [
  { id: "9-1-meet", light: 0, scenes: [
    { first: () => free(2, 3), make: (r) => free(pick(r, [1.5, 2, 2.5]), pick(r, [2, 4])) },
    { first: () => findPost(3, 15, 16), make: drawPost },
    { first: () => findKnot(4, 9, TIE2), make: drawKnot },
  ] },
  { id: "9-1-stretch", light: 0.08, scenes: [
    { first: () => twoBells(2, 3, 8, "heron", 10), make: drawChain },
    { first: () => topBell(2, 4, 18, 20), make: drawTop },
  ] },
  { id: "9-1-catch", light: 0.16, scenes: [
    { first: () => calling(3, 14, "swift", false, 16), make: (r) => drawCall(r, "swift", false) },
    { first: () => calling(2.5, 16, "heron", true, 18), make: (r) => drawCall(r, "heron", true) },
  ] },
  { id: "9-2-meet", light: 0.25, scenes: [
    { first: () => cloud(15), make: drawCloud },
    { first: () => cloud(7.5), make: drawCloud2 },
  ] },
  { id: "9-2-stretch", light: 0.33, scenes: [
    { first: () => bar(20, 10, 10, 10), make: barsTo(100, 10) },
    { first: () => bar(20, 5, 9, 10), make: barsTo(135, 9) },
  ] },
  { id: "9-2-catch", light: 0.42, scenes: [
    { first: () => list(2, 7, 10), make: drawList(0) },
    { first: () => list(3, 8, 7), make: drawList(1) },
  ] },
  { id: "9-3-meet", light: 0.5, scenes: [
    { first: () => log(7.5, [2, 4, 5], 8), make: drawLog(WIDE) },
    { first: () => log(8.5, [2, 4, 6], 8), make: drawLog(span(2, 8.5, 0.5)) },
  ] },
  { id: "9-3-stretch", light: 0.58, scenes: [
    { first: () => four(2.5, 4, [4, 9, 2, 7]), make: drawFour },
    { first: () => pair(14, 2, 4), make: drawPair },
  ] },
  { id: "9-3-catch", light: 0.66, scenes: [
    { first: () => meet(6.5, [2, 6, 8], "swift"), make: drawMeet(6.5, 8, 39) },
    { first: () => meet(4.5, [3, 7, 6], "heron"), make: drawMeet(4.5, 7, 31.5) },
  ] },
  { id: "9-4-meet", light: 0.75, scenes: [
    { first: () => solve(2.5, 14, 16), make: drawSolve },
    { first: () => solve(4, 10.5), make: drawSolve2 },
  ] },
  { id: "9-4-stretch", light: 0.86, scenes: [
    { first: () => shelf(2.5, 15, 3, 60), make: shelvesTo(2.5, 15, 3, 60, 20) },
    { first: () => shelf(2.5, 15, 5, 80), make: shelvesTo(2.5, 15, 5, 80, 26) },
    { first: () => under(1.5, 20, 4, 70, 24), make: drawUnder },
  ] },
  { id: "9-4-catch", light: 1, scenes: [
    { first: () => findKnot(2.5, 12), make: drawLast },
    { first: () => lanterns(15, 70, 8, 60), make: drawLanterns },
    { first: () => great(2.5, 4, 95), make: drawGreat },
  ] },
];

/** What the student has set so far on this stretch. */
export function freshSet(sc) {
  const lead = {};
  for (const id in sc.kites) lead[id] = sc.kites[id].lead;
  lead.nela = "";
  for (const [from, to] of sc.start || []) lead[to] = from;
  return { lead, rules: {}, text: {}, draft: {}, pick: "", masts: sc.masts.map((m) => ({ w: m.w, h: m.h })) };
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

/** The set-up that wins, as one string: what a student who has seen a flight could copy. */
export function answer(sc) {
  const { d } = sc;
  switch (sc.k) {
    case "knot":
      return `${d.h}`;
    case "chain":
      return `${d.first} ${d.w}`;
    case "bar":
      return `${d.w} ${d.h2}`;
    case "list":
      // Either bell may take either pair, so the order says nothing.
      return `${d.a} ${[d.w1, d.w2].sort((p, q) => p - q).join(" ")}`;
    case "cloud":
    case "log":
    case "pair":
      return `${d.a}`;
    case "four":
      return `${d.a} ${d.b}`;
    case "meet":
      return `${d.plus} ${d.a} ${d.c}`;
    case "shelf": {
      const p = far(d.a1, d.b, d.h);
      const q = far(d.a2, 0, d.h);
      return p > q ? `heron ${p}` : `swift ${q}`;
    }
    case "under":
      return `${d.pick} ${d.up}`;
    case "lantern":
      return `${d.p} ${d.q}`;
    case "great":
      return `${d.r} ${d.w}`;
  }
  return `${d.w ?? d.a}`;
}

/**
 * Put scene `i` of the level into the world: the authored numbers, or new ones.
 * Numbers whose answer was just seen (w.old, written at every launch) never come straight back.
 */
export function setScene(w, i, fresh, was) {
  const spec = LEVELS[w.level].scenes[i];
  const old = w.old[i] || [];
  w.si = i;
  if (fresh || old.length) {
    for (let n = 0; n < 60; n++) {
      w.sc = spec.make(() => rand(w), was);
      if (!old.includes(answer(w.sc))) break;
    }
  } else w.sc = spec.first();
  resetStretch(w);
}
/** The two newest answers a student has watched on this stretch. */
export const remember = (old, sc) => [answer(sc), ...(old || []).filter((x) => x !== answer(sc))].slice(0, 2);
export function resetStretch(w) {
  w.set = freshSet(w.sc);
  w.phase = w.sc.k === "free" ? "fly" : "set";
  w.fly = null;
  w.silks = [];
  w.grab = -1;
}

export function createWorld(level, seed) {
  const w = {
    rng: seed >>> 0, tick: 0, prevMask: 0, level, si: 0, sc: null, set: null, phase: "set", fly: null, silks: [], grab: -1,
    misses: 0, all: 0, flights: 0, old: {}, rung: [], end: 0, hold: 0, auto: null, fresh: 0, sky: [],
    p: { w: LEVELS[level].scenes[0].first().k === "free" ? 0.2 : -0.9, v: 0, face: 1, x: 0, y: 0, vx: 0, side: 1, ground: 1 },
  };
  setScene(w, 0, false);
  return w;
}
export { exact, same };
