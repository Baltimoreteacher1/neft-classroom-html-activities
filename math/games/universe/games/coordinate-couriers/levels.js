// Coordinate Couriers — the four levels and the numbers they deal. No DOM.
//
// Every job is dealt from the world's own generator, so a miss brings new numbers
// of the same kind and a replay deals the same ones.
//
//   drop     fly the courier to an address and drop the parcel            (7-8, 7-5)
//   read     a lantern is lit: write its address on the tag               (7-8, 7-5)
//   wind     wind a cable car's drum to the distance between two towers   (7-6)
//   far      a cable of a given length: set the far tower in place        (7-6)
//   choose   one spool: hook it between the two towers it fits            (7-6)
//   mirror   stand where the raised mirror will send you to the customer  (7-9)
//   predict  the mirrors are raised: mark where you will land             (7-9)
//   pad      pick a launch pad and the mirrors that reach the customer    (7-9)
//   rect     two corners of a park are staked: stake the other two        (7-7)
//   shape    stake the listed vertices in order                           (7-7)
//   build    a fence of a given length: stake the last corner             (7-7)
//   sod      cut an L-shaped park into rectangles, then order its sod     (7-7)

import { rand, randInt } from "../../runtime/sim.js";
import { gridDistance, measures, reflectAll, same } from "./math.js";

/** `lesson` files the evidence; `extra` levels never count against a finished grade. */
export const LEVELS = [
  { id: "four-quadrants", lesson: "7-8", jobs: [["drop", "q2"], ["drop", "q4"], ["read", "q1"], ["drop", "q3h"], ["drop", "axis"], ["read", "h"]] },
  { id: "cable-cars", lesson: "7-6", jobs: [["wind", "cross"], ["wind", "same"], ["far", ""], ["wind", "half"], ["choose", ""]] },
  { id: "mirror-district", lesson: "7-9", jobs: [["mirror", "x"], ["mirror", "y"], ["predict", "one"], ["predict", "xy"], ["pad", ""]] },
  { id: "park-plots", lesson: "7-7", jobs: [["rect", ""], ["shape", ""], ["build", ""], ["sod", ""]] },
];

/** The board each kind of job is played on: half-width in units, streets drawn, cursor step, axis labels. */
export const BOARD = {
  drop: { R: 6, grid: true, step: 0.5, every: 1 },
  read: { R: 6, grid: true, step: 0.5, every: 1 },
  wind: { R: 20, grid: false, step: 0.5, every: 5 },
  far: { R: 20, grid: false, step: 0.5, every: 5 },
  choose: { R: 20, grid: false, step: 1, every: 5 },
  mirror: { R: 6, grid: true, step: 0.5, every: 1 },
  predict: { R: 6, grid: true, step: 0.5, every: 1 },
  pad: { R: 6, grid: true, step: 0.5, every: 1 },
  rect: { R: 8, grid: true, step: 1, every: 1 },
  shape: { R: 8, grid: true, step: 1, every: 1 },
  build: { R: 15, grid: false, step: 1, every: 5 },
  sod: { R: 15, grid: false, step: 1, every: 5 },
};

const P = (x, y) => ({ x, y });
const sign = (w) => (rand(w) < 0.5 ? -1 : 1);
const int = (w, lo, hi) => randInt(w, lo, hi);
/** A half: 0.5, 1.5, ... up to `top` − 0.5. */
const half = (w, top) => int(w, 0, top - 1) + 0.5;
const pick = (w, list) => list[int(w, 0, list.length - 1)];
function shuffle(w, list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = int(w, 0, i);
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/** A point of a class, never (0, 0) and never with |x| = |y| (so a swap always shows). */
function point(w, cls, rat) {
  for (;;) {
    let p;
    if (cls === "axis") {
      const v = sign(w) * (rat ? half(w, 6) : int(w, 1, 6));
      p = rand(w) < 0.5 ? P(v, 0) : P(0, v);
    } else {
      const sx = cls === "q2" || cls === "q3h" ? -1 : cls === "h" ? sign(w) : 1;
      const sy = cls === "q4" || cls === "q3h" ? -1 : cls === "h" ? sign(w) : 1;
      const halves = rat || cls === "q3h" || cls === "h";
      p = P(sx * (halves ? half(w, 6) : int(w, 1, 6)), sy * (halves && (rat || rand(w) < 0.5) ? half(w, 6) : int(w, 1, 6)));
    }
    if (Math.abs(p.x) !== Math.abs(p.y)) return p;
  }
}

/** Two towers on one street; `cross` puts them on opposite sides of an axis. */
function towers(w, cls) {
  const h = cls === "half" ? 0.5 : 0;
  const vertical = rand(w) < 0.5;
  const line = sign(w) * int(w, 3, 14);
  const s = sign(w);
  const m = int(w, 3, 15) + h;
  let n = int(w, 3, 15) + h;
  while (Math.abs(m - n) < 2) n = int(w, 3, 15) + h;
  const u = s * m;
  const v = cls === "same" ? s * n : -s * n;
  return vertical ? [P(line, u), P(line, v)] : [P(u, line), P(v, line)];
}

/** Six towers with exactly one pair `L` apart along one street. */
function spool(w) {
  for (;;) {
    const [a, b] = towers(w, "cross");
    const L = gridDistance(a, b);
    const list = [a, b];
    for (let tries = 0; list.length < 6 && tries < 200; tries++) {
      // Each extra tower shares a street with one already standing, so there are decoys to weigh.
      const from = list[int(w, 0, list.length - 1)];
      const d = int(w, 4, 30) * sign(w);
      const t = rand(w) < 0.5 ? P(from.x, from.y + d) : P(from.x + d, from.y);
      if (Math.abs(t.x) > 17 || Math.abs(t.y) > 17 || !t.x || !t.y) continue;
      if (list.some((q) => Math.abs(q.x - t.x) + Math.abs(q.y - t.y) < 7)) continue;
      if (list.some((q) => gridDistance(q, t) === L)) continue;
      list.push(t);
    }
    if (list.length === 6) return { L, towers: shuffle(w, list) };
  }
}

/** An L-shaped park: a rectangle with one corner cut out, straddling both axes. */
function lShape(w, R, size) {
  const x = [-int(w, 2, size), 0, 0];
  const y = [-int(w, 2, size), 0, 0];
  x[2] = int(w, 2, Math.min(size, R - 1));
  y[2] = int(w, 2, Math.min(size, R - 1));
  x[1] = int(w, x[0] + 2, x[2] - 2);
  y[1] = int(w, y[0] + 2, y[2] - 2);
  const cut = int(w, 0, 3);
  // Six corners counter-clockwise from the lower left, with the cut corner stepped in.
  const corners = [P(x[0], y[0]), P(x[2], y[0]), P(x[2], y[2]), P(x[0], y[2])];
  const v = [];
  corners.forEach((c, i) => {
    if (i !== cut) return v.push(c);
    const inner = P(x[1], y[1]);
    const before = i % 2 ? P(x[1], c.y) : P(c.x, y[1]);
    const after = i % 2 ? P(c.x, y[1]) : P(x[1], c.y);
    v.push(before, inner, after);
  });
  return { v, xs: x, ys: y, cut: [cut === 1 || cut === 2 ? 1 : 0, cut >= 2 ? 1 : 0] };
}

function make(w, kind, cls) {
  const rat = !!w.rat;
  switch (kind) {
    case "drop":
    case "read":
      return { p: point(w, cls, rat) };
    case "wind": {
      const [a, b] = towers(w, cls);
      return { a, b };
    }
    case "far": {
      const [a, b] = towers(w, "cross");
      return { a, L: gridDistance(a, b), goal: b, lock: a.x === b.x ? "x" : "y" };
    }
    case "choose":
      return spool(w);
    case "mirror": {
      const q = point(w, pick(w, ["q1", "q2", "q4", "q3h"]), false);
      return { q, axes: cls };
    }
    case "predict": {
      const from = point(w, pick(w, ["q1", "q2", "q4", "q3h"]), false);
      return { from, axes: cls === "xy" ? "xy" : pick(w, ["x", "y"]) };
    }
    case "pad": {
      for (;;) {
        const q = point(w, pick(w, ["q1", "q2", "q4", "q3h"]), false);
        const axes = pick(w, ["x", "y", "xy"]);
        const right = reflectAll(q, axes);
        // Decoys: the other reflections of the house, nudged, so each pad looks plausible.
        const others = [q, reflectAll(q, "x"), reflectAll(q, "y"), reflectAll(q, "xy"), P(q.y, q.x), P(-q.y, -q.x)];
        const pads = [right];
        for (const o of shuffle(w, others)) {
          if (pads.length === 3) break;
          const t = same(o, right) ? o : P(o.x, o.y);
          if (Math.abs(t.x) > 6 || Math.abs(t.y) > 6 || pads.some((p) => same(p, t)) || same(t, q)) continue;
          pads.push(t);
        }
        const hits = [];
        for (const p of pads) for (const m of ["x", "y", "xy"]) if (same(reflectAll(p, m), q)) hits.push([p, m]);
        // Exactly one pad is one of these a reflection away, plus at most its decoys' own ways.
        if (pads.length === 3 && hits.length <= 3) return { q, pads: shuffle(w, pads) };
      }
    }
    case "rect": {
      const x0 = -int(w, 2, 7);
      const x1 = int(w, 2, 7);
      const y0 = -int(w, 2, 7);
      const y1 = int(w, 2, 7);
      const all = [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)];
      const k = int(w, 0, 1);
      return { given: [all[k], all[k + 2]], goal: [all[1 - k], all[3 - k]] };
    }
    case "shape":
      return { v: lShape(w, 8, 7).v };
    case "build": {
      const x0 = -int(w, 2, 12);
      const x1 = int(w, 2, 12);
      const up = sign(w);
      const h = int(w, 4, 14);
      const y = -up * int(w, 1, Math.min(h - 1, 10));
      const a = P(x0, y);
      const b = P(x1, y);
      const goal = P(x1, y + up * h);
      return { a, b, goal, up, F: 2 * (x1 - x0 + h), lock: "x" };
    }
    case "sod": {
      const s = lShape(w, 15, 11);
      return { ...s, area: measures(s.v).area };
    }
  }
  throw new Error(`unknown job ${kind}`);
}

/** Deal the job at world.i, never the same numbers twice running. */
export function deal(w) {
  const [kind, cls] = LEVELS[w.level].jobs[w.i];
  let job;
  do job = { kind, cls, ...make(w, kind, cls) };
  while (w.job && JSON.stringify(job) === JSON.stringify(w.job));
  w.job = job;
  const at = job.kind === "far" ? job.a : job.kind === "build" ? job.b : { x: 0, y: 0 };
  w.cur = { x: at.x, y: at.y };
  w.n = 0;
  w.nx = 0;
  w.ny = 0;
  w.mir = "";
  w.sel = [];
  w.stakes = [];
  w.tiles = [];
  w.tap = null;
}
