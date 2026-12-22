// Long Legs, Low Tide — what a finished set-up amounts to, and what is said about it. No DOM.
//
// judge(a, set) is pure: the numbers of the act and what the student set. Every line after
// a miss carries its own claim, and a line is only used when its claim holds.

import { patches, settled } from "./acts.js";
import { digits, MICRO, metres, places, show, tens } from "./math.js";

const ADDED = "op-added-instead-of-multiplied";
const PLACE = "decimal-place-value";

// ---------- legs ----------
/** Length in cm of a front leg after the deals so far. */
export const built = (a, set) => set.deals.reduce((s, d, i) => s + d.each * a.sizes[i], 0);
const noZeros = (v) => Number(String(v).replaceAll("0", ""));
/** Exactly one zero in the leg, and it is there because that size gave no canes. */
function oneGap(a, set, leg) {
  const s = String(leg);
  const i = s.indexOf("0");
  return i > 0 && i === s.lastIndexOf("0") && set.deals[a.sizes.length - s.length + i]?.each === 0;
}
function legs(a, set) {
  const n = set.n;
  const last = set.deals.at(-1);
  const i = set.deals.length - 1;
  if (last && last.each * n > last.have) return { key: "whyDry", vars: { each: last.each, n, size: a.sizes[i] } };
  if (last?.load !== undefined && last.load < last.each * n) return { key: "whyLoadLow", vars: { load: last.load, n, each: last.each } };
  if (last?.load !== undefined && last.load > last.each * n) return { key: "whyLoadHigh", vars: { load: last.load, n, each: last.each } };
  const leg = built(a, set);
  const over = last.have - last.each * n;
  if (over >= n) return { key: "whyMore", vars: { n } };
  if (set.card !== leg) {
    if (oneGap(a, set, leg) && set.card === noZeros(leg)) return { key: "whyZero", vars: { card: set.card }, tag: "division-quotient-missing-zero" };
    return { key: set.card < leg ? "whyCardShort" : "whyCardLong", vars: { card: set.card } };
  }
  if (a.branch && set.rest !== over) return { key: "whyRest", vars: { rest: set.rest } };
  if (a.depth && leg <= a.depth) return { key: "whyFlood", vars: { leg, depth: a.depth } };
  if (a.branch && leg >= a.branch) return { key: "whyDryDrum", vars: { leg, branch: a.branch } };
  return null;
}

// ---------- strides ----------
/** Strides the cord can drive, as [teeth, pins] in millionths: one turn of the drum is one stride. */
export const driven = (a, set) => (a.only ? need(a) : set.T / set.P);
const need = (a) => a.C / a.S;
const near = (x, y) => Math.abs(x - y) < 1e-9 * Math.max(1, Math.abs(y));
/** Where the creature stops, in strides from the near bank, and why. */
export function stop(a, set) {
  const n = need(a);
  const r = driven(a, set);
  const q = set.Q / MICRO;
  // One turn of the drum is one step, as long as its pins reach: any other length misses the board.
  if (!a.only && set.P * set.e !== a.S * MICRO) return { at: 0.5, why: "drum" };
  const cord = near(r, n) ? n : r;
  if (cord < n && cord <= q) return { at: cord, why: "cord" };
  if (q < n) return { at: q, why: "board" };
  if (cord > n) return { at: n, why: "long" };
  if (q > n) return { at: n, why: "spare" };
  return { at: n, why: "" };
}
function strides(a, set) {
  const n = need(a);
  const s = stop(a, set);
  const vars = { Q: show(set.Q), P: set.P ? show(set.P) : "", T: set.T ? show(set.T) : "", n: Math.floor(s.at + 1e-9) };
  if (!s.why) return null;
  if (s.why === "drum") {
    const [round, long] = [set.P * set.e, set.T * set.e];
    if (round === a.C * MICRO && long === a.S * MICRO) return { key: "whyOrder", vars, tag: "op-reversed-division" };
    return { key: "whyDrum", vars: { ...vars, e: metres(set.e), d: show(round / 1000), S: metres(a.S) }, tag: tens(round, a.S * MICRO) !== null ? PLACE : undefined };
  }
  if (s.why === "cord" || s.why === "long") {
    const tag = tens(driven(a, set), n) !== null ? PLACE : undefined;
    if (s.why === "long") return { key: "whyCordLong", vars, tag };
    return { key: s.at < 1 ? "whyNoStep" : "whyCordShort", vars, tag };
  }
  const q = set.Q / MICRO;
  if (near(q * n, 1)) return { key: "whyOrderOne", vars, tag: "op-reversed-division" };
  const tag = tens(q, n) !== null ? PLACE : undefined;
  if (s.why === "spare") return { key: "whyBoardsMany", vars, tag };
  return { key: q < 1 ? "whyNoBoard" : "whyBoardsFew", vars, tag };
}

// ---------- spine ----------
const TRAY = [100, 10, 1];
/** Real length of the spine in millionths of a metre. */
export function spineOf(a, set) {
  const m = MICRO / 100;
  if (a.way === "join") return a.trays ? set.c.reduce((s, c, i) => s + c * TRAY[i] * m, 0) : a.need * m;
  const from = a.way === "saw" || set.way === "mast" ? a.pole || a.mast : a.spar;
  return a.way === "choose" && set.way === "spar" ? from * m + set.x : from * m - set.x;
}
const printed = (cm) => Number(show(cm * 10000).replace(".", ""));
/** The total of two numbers written with their right ends together, as cm; null when they line up anyway. */
export function rightEnds(p, q) {
  const [a, b] = [places(p * 10), places(q * 10)];
  return a === b ? null : (printed(p) + printed(q)) * 10 ** (2 - Math.max(a, b));
}
/** Totals with one digit after the point laid one tray too small or too large. */
export const slips = (a) =>
  a.parts.flatMap((p) => {
    const t = Math.floor(p / 10) % 10;
    const h = p % 10;
    return [[t * 9, t], [t * 9 - h * 9, t]].filter(([x, d]) => d && x).map(([x]) => ({ total: a.need - x, d: t, part: p }));
  });
function spine(a, set) {
  const m = MICRO / 100;
  const want = a.need * m;
  const real = spineOf(a, set);
  if (real !== want) {
    if (a.way === "join") {
      const s = slips(a).find((x) => x.total * m === real);
      if (s) return { key: "whyTray", vars: { d: s.d, num: metres(s.part * 10) }, tag: PLACE };
      return { key: real < want ? "whyFetchLess" : "whyFetchMore", vars: {} };
    }
    const x = show(set.x);
    if (a.way === "choose" && set.way === "spar") return { key: real < want ? "whyAddLess" : "whyAddMore", vars: { x } };
    const pole = a.pole || a.mast;
    if (a.need * m === set.x) return { key: "whySawWhole", vars: { x } };
    if (borrow(pole, a.need) * m === set.x) return { key: "whyBorrow", vars: { x, pole: metres(pole * 10) }, tag: "op-reversed-subtraction" };
    return { key: real > want ? "whySawLess" : "whySawMore", vars: { x } };
  }
  if (a.way === "join" && set.K !== want) {
    const vars = { K: show(set.K) };
    const [p, q] = a.parts;
    if (a.parts.length === 2 && rightEnds(p, q) !== null && set.K === rightEnds(p, q) * m) return { key: "whyRightEnds", vars, tag: PLACE };
    const tag = tens(set.K, want) !== null ? PLACE : undefined;
    return { key: set.K < want ? "whyCableShort" : "whyCableLong", vars, tag };
  }
  if (a.from && a.need < a.lo) return { key: "whySpineShort", vars: { R: show(want), lo: metres(a.lo * 10) } };
  if (a.from && a.need > a.hi) return { key: "whySpineLong", vars: { R: show(want), hi: metres(a.hi * 10) } };
  return null;
}
/** Every column taken larger minus smaller: what comes out when nothing is snapped. */
export function borrow(pole, needed) {
  let out = 0;
  for (const p of [100, 10, 1]) {
    const [x, y] = p === 100 ? [Math.floor(pole / 100), Math.floor(needed / 100)] : [Math.floor(pole / p) % 10, Math.floor(needed / p) % 10];
    out += Math.abs(x - y) * p;
  }
  return out;
}

// ---------- mat ----------
/** The two sides in millionths of a metre, given or chosen. */
export const frame = (a, set) => (a.A ? [set.a, set.b] : [a.a * 1000, a.b * 1000]);
/** Area of the frame in millionths of a square metre (exact: sides are at most a few metres). */
export const area = (a, set) => {
  const [x, y] = frame(a, set);
  return (x * y) / MICRO;
};
function mat(a, set) {
  if (a.A) {
    const [x, y] = [set.a, set.b];
    const vars = { a: show(x), b: show(y), ga: metres(a.ga), gb: metres(a.gb), A: show(a.A) };
    if (x > a.ga * 1000) return { key: "whyLong", vars };
    if (y > a.gb * 1000) return { key: "whyWide", vars };
    if (x * y === a.A * MICRO) return null;
    const sum = x + y === a.A || 2 * (x + y) === a.A;
    return { key: x * y < a.A * MICRO ? "whySink" : "whyHigh", vars, tag: sum ? ADDED : undefined };
  }
  const p = patches(a);
  const real = (a.a * a.b);
  const vars = { p: set.p, A: show(set.A) };
  if (set.p !== p) {
    if (set.p === digits(a.a) + digits(a.b)) return { key: "whyAdded", vars, tag: ADDED };
    return { key: set.p < p ? "whyFewPatches" : "whyManyPatches", vars };
  }
  if (set.A === real) {
    if (a.frames && real < a.lo) return { key: "whyMatSmall", vars: { A: show(real), lo: show(a.lo) } };
    if (a.frames && real > a.hi) return { key: "whyMatLarge", vars: { A: show(real), hi: show(a.hi) } };
    return null;
  }
  const tag = tens(set.A, real) !== null ? PLACE : undefined;
  return { key: set.A < real ? "whyReedLess" : "whyReedMore", vars, tag };
}

/** @returns {{ ok: boolean, key: string, vars: any, tag?: string }} */
export function judge(act, set) {
  const a = settled(act, set);
  const miss = { legs, strides, spine, mat }[a.k](a, set);
  if (miss) return { ok: false, vars: {}, ...miss };
  return { ok: true, key: a.calf ? (a.k === "mat" ? "okCalfMat" : "okCalf") : `ok${a.k[0].toUpperCase()}${a.k.slice(1)}`, vars: {} };
}
export { need, noZeros };
