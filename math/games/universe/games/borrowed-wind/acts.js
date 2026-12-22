// Borrowed Wind — every act: what is given, what the student supplies, and where new
// numbers come from. Pure data and arithmetic, no DOM.
//
// climb  a perch `at` links up (and maybe a second one, `at2`); the student sets the sail
// cross  the sail is sewn; the student hauls exactly as many links as it lifts
//
// Lengths inside an act are in feet. What the student sets is in tenths of a foot, whole
// links or whole triangles (see `fieldsOf`).

import { PLAN } from "./catalog.js";
import { apothem, panel } from "./math.js";
// The judge is only called later, so the two files may know each other.
import { clean, judge } from "./rules.js";
import { rand } from "../../runtime/sim.js";

const FT = (id, max = 200, start = 20) => ({ id, kind: "ft", min: 5, max, start });
const LINKS = (id = "n") => ({ id, kind: "links", min: 0, max: 400, start: 0 });
const COUNT = (id, max) => ({ id, kind: "count", min: 0, max, start: 0 });

/** What the student supplies in each act. */
export function fieldsOf(a) {
  switch (a.key) {
    case "riseH":
    case "triRise":
      return [FT("h")];
    case "routes":
      return [FT("b", 140, 30), FT("h", 140, 20)];
    case "triRoutes":
      return [FT("b", 160, 40), FT("h", 160, 20)];
    case "rhombus":
      return [FT("h", a.s * 10, 20)];
    case "triFurl":
      return [FT("h"), FT("c", a.b * 10 - 5, 10)];
    case "triBase":
      return [FT("b", 240, 20)];
    case "trapOther":
    case "trapLong":
      return [FT("q", 200, 20)];
    case "trapRoutes":
    case "trapFurl":
      return [FT("p", 160, 30), FT("q", 160, 20)];
    case "window":
      return [FT("w", a.pw * 10, 10), FT("h", a.ph * 10, 10)];
    case "houseFurl":
      return [FT("r", 160, 20), FT("t", 160, 20)];
    case "panels":
      return [COUNT("k", a.n), COUNT("m", a.n)];
    case "twoWheels":
      return [COUNT("k", a.n), COUNT("m", a.n2)];
    case "poleRoof":
      return [FT("b", a.beam * 10, 20), FT("h", a.s * 10, 20)];
    case "pairCut":
      return [FT("p", a.w * 10 - 5, 10), FT("q", a.cap * 10, 10)];
    case "sewOn":
      return [FT("v", a.pw * 10, 10), FT("u", a.ph * 10, 10)];
    case "roofHole":
      return [FT("t", 100, 10), { ...FT("w", a.W * 10 - 20, 10), min: 10 }];
    case "skirt":
      return [COUNT("k", a.n), FT("d", 80, 10)];
    case "star":
      return [COUNT("m", a.n), FT("t", 80, 10)];
    default:
      return [LINKS("n")];
  }
}
const CLIMBS = new Set(["riseH", "routes", "rhombus", "triRise", "triRoutes", "triFurl", "triBase", "trapOther", "trapRoutes", "trapFurl", "trapLong", "window", "houseFurl", "panels", "twoWheels", "poleRoof", "pairCut", "sewOn", "roofHole", "skirt"]);
export const isClimb = (a) => CLIMBS.has(a.key);
/** The student may slide the top of the sail sideways: it changes nothing that is asked. */
export const canLean = (a) => ["riseH", "routes", "triRise", "triRoutes", "triFurl", "triBase"].includes(a.key);
/** The piece may be a rectangle or a triangle. */
export const hasShape = (a) => a.key === "window" || a.key === "sewOn";
/** The student builds the sail; otherwise it is sewn and the chain is hauled. */
export const isBuilt = (a) => isClimb(a) || a.key === "star";
/** Rock over the perch that a sail has to fit. */
export const isRocky = (a) => !!(a.wide || a.cap && a.key === "trapRoutes" || a.key === "poleRoof");
/** The height is not written on the sail: it takes the plumb line. */
export const needsPlumb = (a) => ["pole", "triPole", "trapPole"].includes(a.key);
/** The floor grid is for the first level of a lesson that counts squares. */
export const hasGrid = (a) => ["riseH", "slant", "torn", "triRise", "linked", "parted", "pairCut"].includes(a.key);

/** The acts as designed. */
const FIRST = {
  riseH: { b: 6, at: 24 },
  slant: { b: 9, h: 4, s: 5 },
  routes: { at: 48, wide: 7, tall: 5 },
  rhombus: { s: 10, at: 80 },
  pole: { b: 16, h: 9, s: 11 },
  poleRoof: { s: 9, at: 48, beam: 12, tall: 6 },
  torn: { b: 10, h: 6 },
  triRise: { b: 8, at: 28 },
  triRoutes: { at: 40, wide: 8, tall: 5 },
  triFurl: { b: 12, at: 48, at2: 20 },
  triPole: { b: 16, h: 9, s: 15 },
  triBase: { h: 6, at: 54 },
  linked: { p: 10, q: 6, h: 4 },
  parted: { p: 10, q: 6, h: 4 },
  pairCut: { w: 14, h: 6, at: 48, cap: 5 },
  trapOther: { p: 12, h: 6, at: 54 },
  trapRoutes: { h: 5, at: 40, cap: 5 },
  trapFurl: { h: 6, at: 48, at2: 36 },
  trapPole: { p: 14, q: 8, h: 8, s: 10 },
  trapLong: { p: 9, h: 5, at: 60 },
  house: { w: 7, r: 5, t: 4 },
  sewOn: { w: 9, r: 5, at: 60, pw: 7, ph: 6 },
  window: { W: 12, H: 8, at: 84, pw: 5, ph: 6 },
  houseFurl: { w: 10, at: 85, at2: 60 },
  bite: { W: 10, H: 8, v: 3, u: 2 },
  roofHole: { W: 10, H: 6, u: 3, at: 71 },
  wheelFirst: { n: 6, s: 4, a: 3.5, open: 6 },
  skirt: { n: 6, s: 4, a: 3.5, at: 48 },
  panels: { n: 8, s: 5, a: 6, at: 45, at2: 120 },
  twoWheels: { n: 8, s: 5, a: 6, n2: 4, s2: 10, a2: 5, at: 90 },
  wheelLast: { n: 5, s: 8, a: 5.5, open: 5 },
  star: { n: 6, s: 4, a: 3.5, at: 90 },
};
const make = (key, o) => ({ key, ...o });
export const firstAct = (key) => make(key, FIRST[key]);

/** The whole number of links a crossing sail is meant to lift (for a wheel, with its rounded height). */
export function linksOf(a) {
  switch (a.key) {
    case "slant":
    case "pole":
      return a.b * a.h;
    case "torn":
    case "triPole":
      return (a.b * a.h) / 2;
    case "linked":
      return (a.p + a.q) * a.h;
    case "parted":
    case "trapPole":
      return ((a.p + a.q) * a.h) / 2;
    case "house":
      return a.w * a.r + (a.w * a.t) / 2;
    case "bite":
      return a.W * a.H - a.v * a.u;
    case "wheelFirst":
    case "wheelLast":
      return Math.round(a.open * a.s * a.a * 5) / 10;
    case "star":
      return a.at;
  }
  return 0;
}

/* ---------- pools of numbers ---------- */
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const whole = (x) => Math.abs(x - Math.round(x)) < 1e-9;
/** Wheels whose rounded triangles give whole links within half a link of the truth. */
const WHEELS = [];
for (const n of [4, 5, 6, 7, 8])
  for (const s of range(2, 10)) WHEELS.push({ n, s, a: Math.round(apothem(n, s) * 10) / 10 });
const close = (n, s, a, k) => whole((k * s * a) / 2) && Math.abs(k * panel(n, s) - (k * s * a) / 2) < 0.85;

/** A wheel whose printed height is good for any number of its triangles. */
const trusty = (w) => Math.abs(w.n * panel(w.n, w.s) - (w.n * w.s * w.a) / 2) < 0.85;
const once = (l) => [...new Map(l.map((a) => [JSON.stringify(a), a])).values()];

/** Known wrong ideas must land at least this many links away from the truth. */
const APART = 4;
const apart = (right, ...wrong) => wrong.every((w) => Math.abs(w - right) >= APART);

/** At most `n` sets of numbers with one answer, spread over the list, so no answer comes up often. */
function thin(list, by, n) {
  const groups = new Map();
  for (const a of list) groups.set(by(a), [...(groups.get(by(a)) || []), a]);
  return [...groups.values()].flatMap((g) => g.filter((_, i) => g.length <= n || Math.floor((i * n) / g.length) !== Math.floor(((i - 1) * n) / g.length)));
}

const POOLS = {
  riseH: () => range(3, 8).flatMap((b) => range(3, 12).map((h) => ({ b, at: b * h }))).filter((a) => a.at <= 36 && a.at >= 15 && a.at / a.b !== a.b),
  slant: () => range(5, 9).flatMap((b) => range(3, 6).flatMap((h) => [1, 2].map((d) => ({ b, h, s: h + d })))).filter((a) => a.b !== a.s && a.b * a.h <= 45 && a.b * a.h >= 18 && apart(a.b * a.h, a.b * a.s, (a.b * a.h) / 2, 2 * (a.b + a.s), a.b + a.h)),
  routes: () => [30, 32, 35, 36, 40, 42, 45, 48, 54, 56, 60].flatMap((at) => [5, 6, 7].flatMap((wide) => [3, 4, 5].map((tall) => ({ at, wide, tall })))).filter((a) => a.at <= 60 && a.wide * a.tall < a.at - 3 && range(3, a.wide).some((b) => whole(a.at / b) && a.at / b <= 12) && range(3, a.tall).some((h) => whole(a.at / h) && a.at / h <= 14)),
  rhombus: () => range(5, 13).flatMap((s) => range(3, 11).map((h) => ({ s, at: s * h }))).filter((a) => a.at / a.s < a.s && a.at / a.s >= a.s * 0.4 && a.at <= 99),
  pole: () => range(11, 16).flatMap((b) => range(5, 9).flatMap((h) => [1, 2, 3].map((d) => ({ b, h, s: h + d })))).filter((a) => a.b * a.h <= 144 && a.b * a.h >= 60 && a.b !== a.s && apart(a.b * a.h, a.b * a.s, (a.b * a.h) / 2, 2 * (a.b + a.s), a.b + a.h, a.b + a.s)),
  // A long low sail under the roof: the pole is never the height, and at least two sails fit.
  poleRoof: () => [25, 27, 28, 30, 32, 35, 36, 40, 42, 44, 45, 48, 50, 54, 55, 56, 60].flatMap((at) => [9, 10, 12].flatMap((beam) => [5, 6].flatMap((tall) => [tall + 2, tall + 3].map((s) => ({ s, at, beam, tall }))))).filter((a) => a.beam * a.tall < a.at * 1.7 && range(1, a.tall * 2).filter((h) => whole((4 * a.at) / h) && (2 * a.at) / h <= a.beam).length >= 2),
  torn: () => range(6, 10).flatMap((b) => range(3, 8).map((h) => ({ b, h }))).filter((a) => a.b * a.h <= 60 && a.b * a.h >= 24 && a.b !== a.h && whole((a.b * a.h) / 2) && apart((a.b * a.h) / 2, a.b * a.h, a.b + a.h)),
  triRise: () => range(4, 10).flatMap((b) => range(4, 13).map((h) => ({ b, at: (b * h) / 2 }))).filter((a) => whole(a.at) && a.at >= 12 && a.at <= 36 && (2 * a.at) / a.b !== a.b),
  triRoutes: () => thin([22, 24, 25, 27, 28, 30, 32, 33, 35, 36, 40, 42, 44, 45].flatMap((at) => [6, 7, 8, 9].flatMap((wide) => [4, 5].map((tall) => ({ at, wide, tall })))).filter((a) => a.wide * a.tall < 2 * a.at - 3 && range(4, a.wide).some((b) => whole((2 * a.at) / b) && (2 * a.at) / b <= 14) && range(3, a.tall).some((h) => whole((2 * a.at) / h) && (2 * a.at) / h <= 16)), (a) => a.at, 4),
  triFurl: () => range(7, 12).flatMap((b) => range(4, 10).flatMap((h) => range(2, b - 2).map((c) => ({ b, at: (b * h) / 2, at2: (c * h) / 2 })))).filter((a) => whole(a.at) && whole(a.at2) && a.at <= 48 && a.at >= 20 && a.at2 >= 8 && a.at2 * 2 !== a.at && a.at - a.at2 >= 6),
  triPole: () => range(10, 16).flatMap((b) => range(5, 9).flatMap((h) => range(1, 7).map((d) => ({ b, h, s: h + d })))).filter((a) => a.b * a.h <= 144 && a.b * a.h >= 60 && whole((a.b * a.h) / 2) && a.b !== a.s && Math.sqrt(a.s ** 2 - a.h ** 2) < a.b - 1.5 && apart((a.b * a.h) / 2, a.b * a.h, a.b * a.s, (a.b * a.s) / 2, a.b + a.h, a.b + a.s)),
  triBase: () => range(3, 8).flatMap((h) => range(8, 18).map((b) => ({ h, at: (b * h) / 2 }))).filter((a) => whole(a.at) && a.at <= 54 && a.at >= 20),
  linked: () => range(6, 11).flatMap((p) => range(3, 8).flatMap((q) => range(3, 6).map((h) => ({ p, q, h })))).filter((a) => a.p - a.q >= 2 && (a.p + a.q) * a.h <= 78 && (a.p + a.q) * a.h >= 30 && fair(a) && whole(((a.p + a.q) * a.h) / 2) && a.p + a.q >= 10 && apart((a.p + a.q) * a.h, ((a.p + a.q) * a.h) / 2, a.p * a.h, a.q * a.h, a.p * a.q, a.p + a.q + a.h)),
  parted: () => POOLS.linked(),
  pairCut: () => range(10, 15).flatMap((w) => range(7, 18).flatMap((sum) => range(4, 7).flatMap((h) => [4, 5].map((cap) => ({ w, h, at: (sum * h) / 2, cap, sum }))))).filter((a) => whole(a.at) && a.at <= 56 && a.at >= 18 && a.sum !== a.w && a.sum > a.cap + 3 && a.sum <= a.w + a.cap - 3).map(({ sum, ...a }) => a),
  trapOther: () => range(6, 13).flatMap((p) => range(3, 13).flatMap((q) => range(4, 6).map((h) => ({ p, h, at: ((p + q) * h) / 2, q })))).filter((a) => a.q !== a.p && whole(a.at) && a.at <= 54 && a.at >= 24).map(({ q, ...a }) => a),
  trapRoutes: () => range(10, 20).flatMap((sum) => range(4, 6).flatMap((h) => [4, 5].map((cap) => ({ h, at: (sum * h) / 2, cap, sum })))).filter((a) => whole(a.at) && a.at <= 54 && a.sum > 2 * a.cap + 1).map(({ sum, ...a }) => a),
  trapFurl: () => range(7, 12).flatMap((p) => range(3, 7).flatMap((q) => range(4, 8).map((h) => ({ h, at: ((p + q) * h) / 2, at2: (p * h) / 2, d: p - q })))).filter((a) => whole(a.at) && whole(a.at2) && a.d >= 2 && a.at <= 48).map(({ d, ...a }) => a),
  trapPole: () => range(9, 14).flatMap((p) => range(4, 9).flatMap((q) => range(5, 8).flatMap((h) => [1, 2].map((d) => ({ p, q, h, s: h + d }))))).filter((a) => (a.p + a.q) * a.h <= 176 && (a.p + a.q) * a.h >= 80 && whole(((a.p + a.q) * a.h) / 2) && Math.sqrt(a.s ** 2 - a.h ** 2) <= a.p - a.q + 0.01 && fair(a) && apart(((a.p + a.q) * a.h) / 2, (a.p + a.q) * a.s, ((a.p + a.q) * a.s) / 2)),
  trapLong: () => range(4, 9).flatMap((p) => range(8, 17).flatMap((q) => range(4, 6).map((h) => ({ p, h, at: ((p + q) * h) / 2, d: q - p })))).filter((a) => whole(a.at) && a.d >= 3 && a.at <= 60 && a.at >= 28).map(({ d, ...a }) => a),
  house: () => range(5, 8).flatMap((w) => range(3, 6).flatMap((r) => range(2, 5).map((t) => ({ w, r, t })))).filter((a) => whole((a.w * a.t) / 2) && a.w * a.r + (a.w * a.t) / 2 <= 54 && a.r !== a.t && apart(a.w * a.r + (a.w * a.t) / 2, a.w * (a.r + a.t), a.w * a.r, a.w + a.r + a.t)),
  sewOn: () => range(6, 9).flatMap((w) => range(3, 6).flatMap((r) => [8, 9, 10, 12, 14, 15, 16, 18, 20].flatMap((more) => [[6, 5], [7, 6], [5, 6]].map(([pw, ph]) => ({ w, r, at: w * r + more, pw, ph }))))).filter((a) => a.at <= 64 && a.at >= 30 && a.pw <= a.w && a.pw * a.ph > a.at - a.w * a.r + 4 && a.r * a.w > a.at / 2),
  window: () => [[10, 8], [12, 7], [11, 8], [12, 8], [9, 8], [10, 7], [11, 7]].flatMap(([W, H]) => [5, 6, 7, 8, 9, 10, 12, 14, 15, 16, 18].flatMap((cut) => [[5, 6], [6, 5]].map(([pw, ph]) => ({ W, H, at: W * H - cut, pw, ph })))),
  houseFurl: () => range(6, 10).flatMap((w) => range(3, 7).flatMap((r) => range(3, 6).map((t) => ({ w, at: w * r + (w * t) / 2, at2: w * r })))).filter((a) => whole(a.at) && a.at <= 85 && a.at >= 30 && a.at2 * 2 !== a.at),
  bite: () => range(8, 10).flatMap((W) => range(5, 8).flatMap((H) => range(2, 4).flatMap((v) => range(2, 3).map((u) => ({ W, H, v, u }))))).filter((a) => a.W * a.H <= 80 && a.W !== a.H),
  roofHole: () => once(range(7, 10).flatMap((W) => range(5, 7).flatMap((H) => [2, 3].flatMap((u) => range(2, 6).flatMap((t) => range(1, 3).map((w) => ({ W, H, u, at: W * H + (W * t) / 2 - w * u })))))).filter((a) => whole(a.at) && a.at <= 90 && a.at > a.W * a.H + 3)),
  wheelFirst: () => thin(wheels((w, o) => w.s <= 8 && (o * w.s * w.a) / 2 <= 57 && o >= 3 && w.n > 4), (a) => a.open * a.s * a.a, 1),
  skirt: () => WHEELS.concat({ n: 6, s: 4, a: 3.5 }).filter((w) => w.s >= 4 && w.s <= 8 && trusty(w)).filter((w, i, l) => l.findIndex((x) => x.n === w.n && x.s === w.s) === i).flatMap((w) => range(24, 60).map((at) => ({ ...w, at }))).filter((a) => range(1, a.n).filter((k) => { const d = a.at / a.s - (k * a.a) / 2; return whole(2 * d) && d >= 1 && d <= 8; }).length >= 2),
  wheelLast: () => wheels((w, o) => w.s <= 8 && (o * w.s * w.a) / 2 <= 120 && (o * w.s * w.a) / 2 >= 42 && o >= 3 && w.n > 4),
  panels: () => WHEELS.filter((w) => w.n > 4 && close(w.n, w.s, w.a, 1)).concat([{ n: 5, s: 8, a: 5.5 }, { n: 4, s: 8, a: 4 }, { n: 4, s: 10, a: 5 }, { n: 4, s: 6, a: 3 }]).filter((w, i, l) => l.findIndex((x) => x.n === w.n && x.s === w.s) === i).flatMap((w) => range(1, w.n - 1).flatMap((k) => range(k + 1, w.n).map((m) => ({ ...w, at: (k * w.s * w.a) / 2, at2: (m * w.s * w.a) / 2 })))).filter((a) => a.at2 <= 125 && a.at >= 12 && close(a.n, a.s, a.a, 1) && whole(a.at) && whole(a.at2)),
  twoWheels: () => thin(range(1, 8).flatMap((k) => range(1, 4).map((m) => ({ n: 8, s: 5, a: 6, n2: 4, s2: 10, a2: 5, at: 15 * k + 25 * m }))).concat(range(1, 4).flatMap((k) => range(1, 3).map((m) => ({ n: 4, s: 6, a: 3, n2: 4, s2: 12, a2: 6, at: 9 * k + 36 * m }))), range(1, 4).flatMap((k) => range(1, 4).map((m) => ({ n: 4, s: 4, a: 2, n2: 4, s2: 8, a2: 4, at: 4 * k + 16 * m })))).filter((a) => a.at <= 120 && a.at >= 40 && a.at % ((a.s * a.a) / 2) && a.at % ((a.s2 * a.a2) / 2)), (a) => a.at, 1),
  star: () => WHEELS.filter((w) => w.n > 4 && w.s >= 4 && w.s <= 6 && Math.abs(w.n * panel(w.n, w.s) - (w.n * w.s * w.a) / 2) < 0.85).flatMap((w) => range(8, 60).map((mt) => ({ ...w, at: (w.n * w.s * w.a) / 2 + (mt * w.s) / 2, mt }))).filter((a) => whole(a.at) && a.at <= 122 && range(2, a.n).filter((m) => whole((2 * a.mt) / m) && a.mt / m <= 8 && a.mt / m >= 2).length >= 2).map(({ mt, ...a }) => a),
};
function fair(a) {
  const t = ((a.p + a.q) * a.h) / 2;
  return apart(t, t * 2, a.p * a.h, a.q * a.h, a.p * a.q, a.p + a.q + a.h);
}
function wheels(ok) {
  return WHEELS.flatMap((w) => range(1, w.n).filter((o) => close(w.n, w.s, w.a, o) && ok(w, o)).map((open) => ({ ...w, open }))).filter((a) => apart((a.open * a.s * a.a) / 2, a.open * a.s * a.a, (a.s * a.a) / 2, a.n * a.s, a.open * a.s, (a.s * a.a) / 2 + a.open));
}
const made = {};
export const pool = (key) => (made[key] ||= POOLS[key]().map((o) => make(key, o)));

/** An act by its numbers: two acts with one key ask the same question. */
export const keyOf = (a) => JSON.stringify(Object.entries(a).filter(([k]) => k !== "key"));
/** What the act is worth, for keeping neighbours apart. */
export const worth = (a) => (isClimb(a) ? a.at : linksOf(a));

/** The one value that settles an act, or what stands for it: two acts with one answer share it. */
const ANSWER = {
  riseH: (a) => a.at / a.b,
  rhombus: (a) => a.at / a.s,
  triRise: (a) => (2 * a.at) / a.b,
  triBase: (a) => (2 * a.at) / a.h,
  triFurl: (a) => `${(2 * a.at) / a.b}/${(a.at2 * a.b) / a.at}`,
  trapOther: (a) => (2 * a.at) / a.h - a.p,
  trapRoutes: (a) => (2 * a.at) / a.h,
  pairCut: (a) => (2 * a.at) / a.h,
  trapLong: (a) => (2 * a.at) / a.h - a.p,
  trapFurl: (a) => (2 * a.at2) / a.h,
  window: (a) => a.W * a.H - a.at,
  sewOn: (a) => a.at - a.w * a.r,
};
const answerOf = (a) => (ANSWER[a.key] || worth)(a);

/**
 * New numbers for an act: never any of `avoid`, never the value of its neighbours, and never
 * numbers that something already let go here (`tried`) would solve. Every answer is as likely
 * as every other, so no number is worth guessing.
 */
export function freshAct(w, act, avoid = [], tried = []) {
  const all = pool(act.key);
  const seen = new Set([keyOf(act), ...avoid]);
  const near = act.key === "parted" ? [] : [w.acts?.[w.i - 1], w.acts?.[w.i], w.acts?.[w.i + 1]].filter(Boolean).map(worth);
  const solved = (a) => tried.some((set) => {
    const s = clean(a, set);
    return s && judge(a, s).ok;
  });
  let from = all;
  for (const keep of [(a) => !solved(a), (a) => !seen.has(keyOf(a)), (a) => !near.includes(worth(a))]) {
    const best = from.filter(keep);
    if (best.length) from = best;
  }
  const answers = [...new Set(from.map(answerOf))];
  const pick = answers[Math.floor(rand(w) * answers.length)];
  const list = from.filter((a) => answerOf(a) === pick);
  return structuredClone(list[Math.floor(rand(w) * list.length)]);
}

/**
 * A level. The first visit has the numbers of the design; later visits have new ones.
 * @param {number} go how often anything was let go in this level before
 * @param {string[][]} [seen] keys shown lately, act by act
 * @param {any[][]} [tried] settings let go lately, act by act
 */
export function createWorld(index, seed, go = 0, seen = [], tried = []) {
  const w = { rng: (seed * 2654435761 + go * 40503 + 1) >>> 0, tick: 0, prevMask: 0, level: index, i: 0, phase: "set", run: null, misses: 0, acts: [], salt: go };
  PLAN[index].forEach((key, i) => {
    w.i = i;
    const first = firstAct(key);
    w.acts.push(go || seen[i]?.length ? freshAct(w, first, seen[i] || [], tried[i]) : first);
  });
  w.i = 0;
  if (w.acts[1]?.key === "parted") w.acts[1] = make("parted", { p: w.acts[0].p, q: w.acts[0].q, h: w.acts[0].h });
  return w;
}
