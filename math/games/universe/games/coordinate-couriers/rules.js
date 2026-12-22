// Coordinate Couriers — simulation rules. No DOM. Deterministic.
//
// Player action -> mathematics -> state change -> visible result:
//   fly to the point you read as (−3, 4) and drop -> the parcel lands exactly
//   there -> the customer catches it, or it lands where nobody ordered one.
//   wind 6 units on the drum between (−3, 2) and (−3, −4) -> the car runs exactly
//   6 units -> it docks, stops short, or runs past the tower.
//   raise the y-mirror at (4, −3) -> you arrive at (−4, −3).
//   stake (x, y) -> the fence runs through that very point.

import { IN, q } from "../../runtime/sim.js";
import { BOARD, deal, LEVELS } from "./levels.js";
import { absDifference, gridDistance, measures, pointText, reflectAll, same, slipOf } from "./math.js";

/** Ticks an attempt takes to play out before the world moves on. */
export const SHOW = 108;
const REPEAT_AFTER = 20;
const REPEAT_EVERY = 6;

export function createWorld(level, seed, rat = false) {
  const w = { v: 2, rng: seed >>> 0 || 1, tick: 0, level, rat: rat ? 1 : 0, i: 0, job: null, anim: null, misses: 0, done: 0, hold: 0 };
  deal(w);
  return w;
}

export const boardOf = (w) => BOARD[w.job.kind];

/** A point the cursor may stand on: on the step, on the map, and on the job's line if it has one. */
export function snap(w, x, y) {
  const b = boardOf(w);
  const fit = (v) => Math.max(-b.R, Math.min(b.R, Math.round(v / b.step) * b.step)) + 0;
  const p = { x: fit(x), y: fit(y) };
  const { lock, a, b: other } = w.job;
  if (lock === "x") p.x = w.job.kind === "build" ? other.x : a.x;
  if (lock === "y") p.y = a.y;
  return p;
}

/** The tower under the cursor in a "choose" job, or -1. */
export const towerAt = (w, p) => w.job.towers.findIndex((t) => same(t, p));
export const padAt = (w, p) => w.job.pads.findIndex((t) => same(t, p));

/** The vertex lines a sod rectangle may start and end on. */
export function nearestCorner(job, p) {
  const near = (list, v) => list.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a));
  return { x: near(job.xs, p.x), y: near(job.ys, p.y) };
}

/** The four cells of an L-shaped park, by column and row; the cut one is not grass. */
export function cellsOf(job, a, b) {
  const out = [];
  for (let i = 0; i < 2; i++)
    for (let j = 0; j < 2; j++) {
      const x = (job.xs[i] + job.xs[i + 1]) / 2;
      const y = (job.ys[j] + job.ys[j + 1]) / 2;
      if (x > Math.min(a.x, b.x) && x < Math.max(a.x, b.x) && y > Math.min(a.y, b.y) && y < Math.max(a.y, b.y))
        out.push(i * 2 + j);
    }
  return out;
}
const grass = (job) => [0, 1, 2, 3].filter((c) => c !== job.cut[0] * 2 + job.cut[1]);
export function covered(w) {
  const have = w.tiles.flatMap((t) => cellsOf(w.job, t.a, t.b));
  return grass(w.job).every((c) => have.includes(c));
}

/** How many stakes a job takes. */
export const stakesFor = (job) => (job.kind === "rect" ? 2 : job.kind === "shape" ? job.v.length : 0);

/** Is everything placed, so the job can be tried? */
export function ready(w) {
  const k = w.job.kind;
  if (k === "choose") return w.sel.length === 2;
  if (k === "rect" || k === "shape") return w.stakes.length === stakesFor(w.job);
  if (k === "sod") return covered(w) && w.n > 0;
  if (k === "wind") return w.n > 0;
  if (k === "mirror" || k === "pad") return k === "mirror" || (w.mir !== "" && padAt(w, w.cur) >= 0);
  if (k === "far") return !same(w.cur, w.job.a);
  if (k === "build") return !same(w.cur, w.job.b);
  return true;
}

/** Does this job have pieces to place (with "act") before it can be tried (with "go")? */
export function placing(w) {
  const k = w.job.kind;
  if (k === "choose") return w.sel.length < 2;
  if (k === "rect" || k === "shape") return w.stakes.length < stakesFor(w.job);
  return k === "sod" && !covered(w);
}

/** What a finished attempt means. `vars` never names the right answer. */
export function judge(w) {
  const j = w.job;
  const res = (ok, key, vars = {}, tag, at) => ({ ok, key, vars, tag: tag || undefined, at });
  switch (j.kind) {
    case "drop": {
      const ok = same(w.cur, j.p);
      const tag = ok ? null : slipOf(j.p, w.cur);
      return res(ok, ok ? "okDrop" : tag === "sign-dropped" ? "missSign" : "missDrop", { p: pointText(j.p) }, tag, { ...w.cur });
    }
    case "read": {
      const at = { x: w.nx, y: w.ny };
      const ok = same(at, j.p);
      const tag = ok ? null : slipOf(j.p, at);
      return res(ok, ok ? "okRead" : tag === "sign-dropped" ? "missReadSign" : "missRead", { p: pointText(at) }, tag, at);
    }
    case "wind": {
      const d = gridDistance(j.a, j.b);
      const ok = w.n === d;
      const across = (j.a.x === j.b.x ? j.a.y * j.b.y : j.a.x * j.b.x) < 0;
      // The other slip: adding when both towers are on the same side.
      const tag = !ok && (w.n === absDifference(j.a, j.b) && across ? "sign-dropped" : null);
      return res(ok, ok ? "okCable" : w.n < d ? "missShort" : "missLong", { n: w.n }, tag);
    }
    case "far": {
      const ok = same(w.cur, j.goal);
      const d = gridDistance(j.a, w.cur);
      return res(ok, ok ? "okCable" : d < j.L ? "missFarNear" : d > j.L ? "missFarPast" : "missFarSide", { n: j.L }, null, { ...w.cur });
    }
    case "choose": {
      const [a, b] = w.sel.map((i) => j.towers[i]);
      const d = gridDistance(a, b);
      const ok = d === j.L;
      return res(ok, ok ? "okCable" : d === null ? "missStreet" : d > j.L ? "missShort" : "missLong", { n: j.L });
    }
    case "mirror":
    case "pad": {
      const axes = j.kind === "mirror" ? j.axes : w.mir;
      const to = reflectAll(w.cur, axes);
      const ok = same(to, j.q);
      return res(ok, ok ? "okMirror" : "missMirror", {}, ok ? null : slipOf(j.q, to), to);
    }
    case "predict": {
      const to = reflectAll(j.from, j.axes);
      const ok = same(w.cur, to);
      return res(ok, ok ? "okMirror" : "missPredict", {}, ok ? null : slipOf(to, w.cur), to);
    }
    case "rect": {
      const ok = j.goal.every((g) => w.stakes.some((s) => same(s, g)));
      return res(ok, ok ? "okFence" : "missRect");
    }
    case "shape": {
      const ok = j.v.every((v, i) => same(v, w.stakes[i]));
      const swapped = !ok && j.v.every((v, i) => w.stakes[i].x === v.y && w.stakes[i].y === v.x);
      return res(ok, ok ? "okFence" : "missShape", {}, swapped ? "coord-xy-swapped" : null);
    }
    case "build": {
      const need = measures([j.a, j.b, w.cur, { x: j.a.x, y: w.cur.y }]).perimeter;
      const ok = same(w.cur, j.goal);
      return res(ok, ok ? "okFence" : need > j.F ? "missFenceOut" : need < j.F ? "missFenceLeft" : "missFenceSide", { n: j.F });
    }
    case "sod": {
      const ok = w.n === j.area;
      const tag = !ok && w.n === measures(j.v).perimeter ? "measure-area-perimeter-swap" : null;
      return res(ok, ok ? "okSod" : w.n < j.area ? "missSodShort" : "missSodOver", { n: w.n }, tag);
    }
  }
}

const MECHANIC = { drop: "ordered-pairs", read: "ordered-pairs", wind: "grid-distance", far: "grid-distance", choose: "grid-distance", mirror: "reflection", predict: "reflection", pad: "reflection", rect: "polygon", shape: "polygon", build: "polygon", sod: "polygon" };
export const mechanicOf = (w) => MECHANIC[w.job.kind];

/** Which lesson an ordered-pairs answer is evidence for: halves are 7-5, integers 7-8. */
function lessonOf(w) {
  const { kind, p } = w.job;
  if (kind === "drop" || kind === "read") return w.rat || !Number.isInteger(p.x) || !Number.isInteger(p.y) ? "7-5" : "7-8";
  return LEVELS[w.level].lesson;
}

function move(w, x, y, ev) {
  const p = snap(w, x, y);
  if (same(p, w.cur)) return;
  w.cur = p;
  ev.push({ type: "moved" });
}

const DIALS = { n: [0, 999], nx: [-6, 6], ny: [-6, 6] };
function dial(w, f, d, ev) {
  const [lo, hi] = DIALS[f];
  const v = Math.max(lo, Math.min(hi, q(w[f] + d)));
  if (v === w[f]) return;
  w[f] = v;
  ev.push({ type: "dial" });
}

/** Place or take up one piece where the cursor stands. */
function act(w, ev) {
  const j = w.job;
  const p = w.cur;
  if (j.kind === "choose") {
    const i = towerAt(w, p);
    if (i < 0) return ev.push({ type: "refuse", key: "refuseTower" });
    if (w.sel.includes(i)) w.sel = w.sel.filter((s) => s !== i);
    else if (w.sel.length < 2) w.sel.push(i);
    else return;
  } else if (j.kind === "rect" || j.kind === "shape") {
    const i = w.stakes.findIndex((s) => same(s, p));
    if (i >= 0) w.stakes.splice(i, 1);
    else if (w.stakes.length >= stakesFor(j)) return;
    else if (j.kind === "rect" && j.given.some((g) => same(g, p))) return ev.push({ type: "refuse", key: "refuseStake" });
    else w.stakes.push({ ...p });
  } else if (j.kind === "sod") {
    const c = nearestCorner(j, p);
    if (!w.tap) w.tap = c;
    else if (same(w.tap, c)) w.tap = null;
    else {
      const cells = cellsOf(j, w.tap, c);
      const have = w.tiles.flatMap((t) => cellsOf(j, t.a, t.b));
      const a = w.tap;
      w.tap = null;
      // Sod only goes down as a rectangle of bare grass: never on the street, never twice.
      if (!cells.length) return ev.push({ type: "refuse", key: "refuseFlat" });
      if (cells.some((k) => !grass(j).includes(k))) return ev.push({ type: "refuse", key: "refuseSpill" });
      if (cells.some((k) => have.includes(k))) return ev.push({ type: "refuse", key: "refuseTwice" });
      w.tiles.push({ a, b: c });
    }
  } else return;
  ev.push({ type: "placed" });
}

function undo(w, ev) {
  if (w.tap) w.tap = null;
  else if (w.job.kind === "sod") {
    w.tiles.pop();
    w.n = 0;
  } else if (w.job.kind === "choose") w.sel.pop();
  else w.stakes.pop();
  ev.push({ type: "placed" });
}

function go(w, ev) {
  if (!ready(w)) return;
  const r = judge(w);
  const j = w.job;
  w.anim = { t: 0, ok: r.ok, at: r.at || null };
  ev.push({
    type: "outcome",
    ok: r.ok,
    key: r.key,
    vars: r.vars,
    mechanic: mechanicOf(w),
    lesson: lessonOf(w),
    misconception: r.tag,
    detail: { job: JSON.parse(JSON.stringify(j)), at: { ...w.cur }, n: w.n },
  });
}

/** The attempt has played out: the next job, or new numbers for this one. */
function settle(w, ev) {
  const { ok } = w.anim;
  w.anim = null;
  if (!ok) {
    w.misses++;
    deal(w);
    return ev.push({ type: "fresh", misses: w.misses });
  }
  w.misses = 0;
  if (w.i + 1 >= LEVELS[w.level].jobs.length) {
    w.done = 1;
    return ev.push({ type: "complete" });
  }
  w.i++;
  deal(w);
  ev.push({ type: "checkpoint", id: `j${w.i}` });
  ev.push({ type: "fresh", misses: 0 });
}

/** One arrow press: the cursor or walking marker, or the drum's dial where the job has neither. */
function arrow(w, bit, ev) {
  const dx = bit === IN.LEFT ? -1 : bit === IN.RIGHT ? 1 : 0;
  const dy = bit === IN.DOWN ? -1 : bit === IN.UP ? 1 : 0;
  const k = w.job.kind;
  if (k === "read") {
    // A marker walked from (0, 0): each step is told and so is arriving, never the address.
    const had = ev.length;
    move(w, w.cur.x + dx * 0.5, w.cur.y + dy * 0.5, ev);
    if (ev.length > had) Object.assign(ev[had], { step: dx < 0 ? "Left" : dx > 0 ? "Right" : dy > 0 ? "Up" : "Down", here: same(w.cur, w.job.p) });
    return;
  }
  if (k === "wind" || (k === "sod" && covered(w))) return dial(w, "n", dx ? dx * (k === "wind" ? 0.5 : 1) : dy * 10, ev);
  const s = boardOf(w).step;
  move(w, w.cur.x + dx * s, w.cur.y + dy * s, ev);
}

function step(w, mask, prevMask, ev) {
  if (w.anim) {
    if (++w.anim.t >= SHOW) settle(w, ev);
    return;
  }
  if (w.done) return;
  const held = mask & (IN.LEFT | IN.RIGHT | IN.UP | IN.DOWN);
  if (!held) w.hold = 0;
  else {
    const fresh = held & ~prevMask;
    w.hold = fresh ? 0 : w.hold + 1;
    const again = w.hold >= REPEAT_AFTER && (w.hold - REPEAT_AFTER) % REPEAT_EVERY === 0;
    for (const bit of [IN.LEFT, IN.RIGHT, IN.UP, IN.DOWN]) if (fresh & bit || (again && held & bit)) arrow(w, bit, ev);
  }
}

function apply(w, a, ev) {
  if (a.type === "renumber") {
    w.rng = (w.rng ^ Math.imul(a.salt + 1, 0x9e3779b1)) >>> 0 || 1;
    w.anim = null;
    deal(w);
    return;
  }
  if (w.anim || w.done) return;
  if (a.type === "at") move(w, a.x, a.y, ev);
  else if (a.type === "dial") dial(w, a.f, a.d, ev);
  else if (a.type === "mirror") {
    const set = new Set(w.mir);
    if (!set.delete(a.axis)) set.add(a.axis);
    w.mir = [...set].sort().join("");
    ev.push({ type: "placed" });
  } else if (a.type === "act") act(w, ev);
  else if (a.type === "undo") undo(w, ev);
  else if (a.type === "go") go(w, ev);
}

export const rules = { step, apply };
