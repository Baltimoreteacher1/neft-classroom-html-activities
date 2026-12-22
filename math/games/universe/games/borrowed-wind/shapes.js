// Borrowed Wind — the geometry of every sail, in feet. Pure arithmetic, no DOM: the
// picture, the finger and the tests all read the same corners.
//
// A sail stands on y = 0 with x = 0 above the bird. `parts` are the pieces of cloth
// (`hole: true` is cut away), `edges` are the straight edges a tape can read, `drop` is
// where a plumb line may fall, `hang` where the lines to the bird are tied, and `grips`
// say what a hand can pull.

import { fieldsOf, linksOf } from "./acts.js";
import { apothem, ONE, panel, para, trap, tri } from "./math.js";

const T = (v) => v / 10;
const poly = (p, part = 0, more) => ({ p, part, ...more });
/** Extent of a list of polygons. */
function box(parts) {
  let [x0, x1, y0, y1] = [1e9, -1e9, 1e9, -1e9];
  for (const { p } of parts)
    for (const [x, y] of p) {
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
  return { x0, x1, y0, y1 };
}
const say = (t) => String(Math.round(t * 10) / 10);
/** An edge with its length on it. `f`: the field it belongs to; `q`: not written, needs the tape. */
const edge = (a, b, len, side, more) => ({ a, b, text: say(len), side, ...more });
const slantOf = (h, s) => Math.sqrt(Math.max(0, s * s - h * h));

function parallelogram(b, h, lean, o = {}) {
  const x = -b / 2;
  const p = [[x, 0], [x + b, 0], [x + b + lean, h], [x + lean, h]];
  const s = { parts: [poly(p)], hang: [x, x + b], edges: [edge(p[0], p[1], b, -1, { f: o.fb, k: "base" })], drop: { y: h, x0: x + lean, x1: x + b + lean, f: o.fh } };
  if (o.s) s.edges.push(edge(p[1], p[2], o.s, -1, { k: "slant" }));
  return s;
}
function triangle(b, h, top, o = {}) {
  const x = -b / 2;
  const p = [[x, 0], [x + b, 0], [x + top, h]];
  const s = { parts: [poly(p)], hang: [x, x + b], edges: [edge(p[0], p[1], b, -1, { f: o.fb, k: "base" })], drop: { y: h, x0: x + top, x1: x + top, f: o.fh } };
  if (o.s) s.edges.push(edge(p[1], p[2], o.s, -1, { k: "slant" }));
  return s;
}
/** Bottom p, top q; `off`: how far the top starts to the right of the bottom's left end. */
function trapezoid(p, q, h, off, o = {}) {
  const x = -p / 2;
  const c = [[x, 0], [x + p, 0], [x + off + q, h], [x + off, h]];
  const s = { parts: [poly(c)], hang: [x, x + p], edges: [edge(c[0], c[1], p, -1, { f: o.fp, k: "base" }), edge(c[3], c[2], q, 1, { f: o.fq, k: "top" })], drop: { y: h, x0: x + off, x1: x + off + q, f: o.fh } };
  if (o.s) s.edges.push(edge(c[0], c[3], o.s, 1, { k: "slant" }));
  return s;
}
/** Corners of a regular n-gon with a flat side of length s on the ground. */
function ngon(n, s, cx = 0, cy = apothem(n, s)) {
  const R = s / (2 * Math.sin(Math.PI / n));
  return Array.from({ length: n }, (_, i) => {
    const t = -Math.PI / 2 - Math.PI / n + (i * 2 * Math.PI) / n;
    return [cx + R * Math.cos(t), cy + R * Math.sin(t)];
  });
}
/** `open` of the n triangles carry cloth; the rest are rolled to their spokes. */
function wheel(n, s, a, open, cx = 0, part = 0) {
  const c = ngon(n, s, cx);
  const mid = [cx, apothem(n, s)];
  const parts = [];
  for (let i = 0; i < n; i++) parts.push(poly([c[i], c[(i + 1) % n], mid], part, { off: i >= open, panel: 1 }));
  return { parts, hang: [cx - s / 2, cx + s / 2], edges: [edge(c[0], c[1], s, -1, { k: "side" })], spoke: { a: mid, b: [cx, 0], text: say(a), about: 1 }, wheel: { x: cx, y: mid[1], n } };
}

/**
 * The sails of an act as they stand now: usually one, two for the boats.
 * @param {any} act @param {any} set field values (tenths, links or counts) plus `lean` in tenths
 */
export function sails(act, set) {
  const v = (id) => T(set[id] ?? 0);
  const lean = T(set.lean || 0);
  let s;
  switch (act.key) {
    case "riseH":
      s = parallelogram(act.b, v("h"), lean, { fh: "h" });
      s.grips = [{ f: "h", x: lean, y: v("h"), ax: "y", k: 1, lean: 1 }];
      break;
    case "routes":
      s = parallelogram(v("b"), v("h"), lean, { fb: "b", fh: "h" });
      s.grips = [{ f: "h", x: lean, y: v("h"), ax: "y", k: 1, lean: 1 }, { f: "b", x: v("b") / 2 + lean / 2, y: v("h") / 2, ax: "x", k: 2 }];
      break;
    case "rhombus": {
      const h = v("h");
      s = parallelogram(act.s, h, slantOf(h, act.s), { s: act.s, fh: "h" });
      s.grips = [{ f: "h", x: slantOf(h, act.s), y: h, ax: "y", k: 1 }];
      break;
    }
    case "slant":
    case "pole":
      s = parallelogram(act.b, act.h, slantOf(act.h, act.s), { s: act.s });
      break;
    case "boats": {
      const gap = act.b / 2 + 1.6;
      const one = parallelogram(act.b, act.h, 0);
      const two = parallelogram(act.b, act.h, slantOf(act.h, act.s), { s: act.s });
      one.at = -gap;
      two.at = gap;
      one.f = "n";
      two.f = "m";
      return finish(act, set, [one, two]);
    }
    case "torn": {
      const x = -act.b / 2;
      const off = act.h * 0.55;
      s = triangle(act.b, act.h, act.b + off);
      // The other half has blown over the rail: its outline is still on the floor.
      s.ghost = [[x, 0], [x + act.b + off, act.h], [x + off, act.h]];
      break;
    }
    case "triRise":
      s = triangle(act.b, v("h"), act.b / 2 + lean, { fh: "h" });
      s.grips = [{ f: "h", x: lean, y: v("h"), ax: "y", k: 1, lean: 1 }];
      break;
    case "triRoutes":
      s = triangle(v("b"), v("h"), v("b") / 2 + lean, { fb: "b", fh: "h" });
      s.grips = [{ f: "h", x: lean, y: v("h"), ax: "y", k: 1, lean: 1 }, { f: "b", x: v("b") / 2, y: 0, ax: "x", k: 2 }];
      break;
    case "triFurl": {
      const h = v("h");
      const c = Math.min(v("c"), act.b);
      const x = -act.b / 2;
      const top = [lean, h];
      s = triangle(act.b, h, act.b / 2 + lean, { fh: "h" });
      s.parts = [poly([[x, 0], [x + c, 0], top], 0), poly([[x + c, 0], [x + act.b, 0], top], 1)];
      s.seam = [[x + c, 0], top];
      s.edges.push(edge([x, 0], [x + c, 0], c, 1, { f: "c", k: "piece" }));
      s.grips = [{ f: "h", x: lean, y: h, ax: "y", k: 1, lean: 1 }, { f: "c", x: x + c, y: 0, ax: "x", k: 1 }];
      break;
    }
    case "triPole": {
      const foot = slantOf(act.h, act.s);
      s = triangle(act.b, act.h, act.b - foot, { s: act.s });
      break;
    }
    case "triBase":
      s = triangle(v("b"), act.h, v("b") / 2 + lean, { fb: "b" });
      s.grips = [{ f: "b", x: v("b") / 2, y: 0, ax: "x", k: 2, lean: 0 }];
      break;
    case "linked": {
      const w = act.p + act.q;
      const x = -w / 2;
      const off = 0.8;
      const a = [[x, 0], [x + act.p, 0], [x + off + act.q, act.h], [x + off, act.h]];
      const b = [[x + act.p, 0], [x + w, 0], [x + w + off, act.h], [x + off + act.q, act.h]];
      s = { parts: [poly(a, 0), poly(b, 1)], hang: [x, x + w], join: 1, edges: [edge(a[0], a[1], act.p, -1, { k: "base" }), edge(b[0], b[1], act.q, -1, { k: "base" })], drop: { y: act.h, x0: x + off, x1: x + w + off } };
      break;
    }
    case "parted":
      s = trapezoid(act.p, act.q, act.h, 0.8);
      break;
    case "trapCross":
      s = trapezoid(act.p, act.q, act.h, (act.p - act.q) * 0.75);
      break;
    case "trapPole":
      s = trapezoid(act.p, act.q, act.h, slantOf(act.h, act.s), { s: act.s });
      break;
    case "trapOther":
    case "trapLong":
      s = trapezoid(act.p, v("q"), act.h, (act.p - v("q")) / 2, { fq: "q" });
      s.grips = [{ f: "q", x: v("q") / 2, y: act.h, ax: "x", k: 2 }];
      break;
    case "trapRoutes":
    case "trapFurl": {
      const [p, q] = [v("p"), v("q")];
      s = trapezoid(p, q, act.h, (p - q) / 2, { fp: "p", fq: "q" });
      s.grips = [{ f: "p", x: p / 2, y: 0, ax: "x", k: 2 }, { f: "q", x: q / 2, y: act.h, ax: "x", k: 2 }];
      if (act.key === "trapFurl") {
        const c = s.parts[0].p;
        // The seam runs from the bottom's right corner to the top's left corner.
        s.parts = [poly([c[0], c[1], c[3]], 0), poly([c[1], c[2], c[3]], 1)];
        s.seam = [c[1], c[3]];
      }
      break;
    }
    case "house": {
      const { w, r, t } = act;
      const x = -w / 2;
      s = { parts: [poly([[x, 0], [x + w, 0], [x + w, r], [x, r]], 0), poly([[x, r], [x + w, r], [0, r + t]], 0)], hang: [x, x + w], edges: [edge([x, 0], [x + w, 0], w, -1, { k: "base" }), edge([x + w, 0], [x + w, r], r, -1, { k: "tall" })], plumb: [{ a: [0, r + t], b: [0, r], text: say(t) }], cut: [[[x, r], [x + w, r]]] };
      break;
    }
    case "ell": {
      const { w, r, v: top, u } = act;
      const x = -w / 2;
      const p = [[x, 0], [x + w, 0], [x + w, r], [x + top, r], [x + top, r + u], [x, r + u]];
      s = { parts: [poly(p)], hang: [x, x + w], edges: [edge(p[0], p[1], w, -1), edge(p[1], p[2], r, -1), edge(p[3], p[4], u, -1), edge(p[5], p[4], top, 1)], cut: [[[x, r], [x + top, r]], [[x + top, 0], [x + top, r]]] };
      break;
    }
    case "window": {
      const { W, H, pw, ph } = act;
      const x = -W / 2;
      const [w, h] = [v("w"), v("h")];
      const hole = set.tri ? [[-w / 2, H / 2 - h / 2], [w / 2, H / 2 - h / 2], [0, H / 2 + h / 2]] : [[-w / 2, H / 2 - h / 2], [w / 2, H / 2 - h / 2], [w / 2, H / 2 + h / 2], [-w / 2, H / 2 + h / 2]];
      s = { parts: [poly([[x, 0], [x + W, 0], [x + W, H], [x, H]]), poly(hole, 0, { hole: true })], hang: [x, x + W], edges: [edge([x, 0], [x + W, 0], W, -1), edge([x + W, 0], [x + W, H], H, -1), edge(hole[0], hole[1], w, -1, { f: "w", k: "in" })], frame: [-pw / 2, H / 2 - ph / 2, pw, ph], drop: null, plumb: [{ a: [set.tri ? 0 : -w / 2, H / 2 + h / 2], b: [set.tri ? 0 : -w / 2, H / 2 - h / 2], text: say(h), f: "h" }] };
      s.grips = [{ f: "w", x: w / 2, y: set.tri ? H / 2 - h / 2 : H / 2, ax: "x", k: 2 }, { f: "h", x: 0, y: H / 2 + h / 2, ax: "y", k: 2 }];
      break;
    }
    case "houseFurl": {
      const w = act.w;
      const [r, t] = [v("r"), v("t")];
      const x = -w / 2;
      s = { parts: [poly([[x, 0], [x + w, 0], [x + w, r], [x, r]], 0), poly([[x, r], [x + w, r], [0, r + t]], 1)], seam: [[x, r], [x + w, r]], hang: [x, x + w], edges: [edge([x, 0], [x + w, 0], w, -1), edge([x + w, 0], [x + w, r], r, -1, { f: "r" })], plumb: [{ a: [0, r + t], b: [0, r], text: say(t), f: "t" }] };
      s.grips = [{ f: "t", x: 0, y: r + t, ax: "y", k: 1 }, { f: "r", x: x, y: r, ax: "y", k: 1 }];
      break;
    }
    case "bite": {
      const { W, H, v: w, u } = act;
      const x = -W / 2;
      const p = [[x, 0], [x + W, 0], [x + W, H - u], [x + W - w, H - u], [x + W - w, H], [x, H]];
      s = { parts: [poly(p)], hang: [x, x + W], edges: [edge(p[0], p[1], W, -1), edge(p[0], p[5], H, 1), edge(p[3], p[2], w, -1, { k: "in" }), edge(p[3], p[4], u, 1, { k: "in" })], bite: [p[2], p[3], p[4]] };
      break;
    }
    case "patch": {
      const { W, H, t, v: w, u } = act;
      const x = -W / 2;
      const y = H * 0.42;
      const cx = -W * 0.16;
      const hole = [[cx - w / 2, y - u / 2], [cx + w / 2, y - u / 2], [cx + w / 2, y + u / 2], [cx - w / 2, y + u / 2]];
      s = { parts: [poly([[x, 0], [x + W, 0], [x + W, H], [x, H]]), poly([[x, H], [x + W, H], [W * 0.12, H + t]]), poly(hole, 0, { hole: true })], hang: [x, x + W], cut: [[[x, H], [x + W, H]]], edges: [edge([x, 0], [x + W, 0], W, -1), edge([x + W, 0], [x + W, H], H, -1), edge(hole[0], hole[1], w, -1, { k: "in" }), edge(hole[1], hole[2], u, -1, { k: "in" })], plumb: [{ a: [W * 0.12, H + t], b: [W * 0.12, H], text: say(t) }] };
      break;
    }
    case "wheelFirst":
    case "wheel":
    case "wheelLast":
      s = wheel(act.n, act.s, act.a, act.open);
      break;
    case "panels":
      s = wheel(act.n, act.s, act.a, set.stage ? set.m : set.k);
      s.grips = [];
      break;
    case "twoWheels": {
      const one = wheel(act.n, act.s, act.a, set.k, 0, 0);
      const two = wheel(act.n2, act.s2, act.a2, set.m, 0, 1);
      const [a, b] = [box(one.parts), box(two.parts)];
      const width = a.x1 - a.x0 + 1.6 + b.x1 - b.x0;
      const [da, db] = [-width / 2 - a.x0, width / 2 - b.x1];
      const move = (q, d) => q.map(([x, y]) => [x + d, y]);
      for (const [o, d] of [[one, da], [two, db]]) {
        for (const p of o.parts) p.p = move(p.p, d);
        for (const e of o.edges) [e.a, e.b] = move([e.a, e.b], d);
        [o.spoke.a, o.spoke.b] = move([o.spoke.a, o.spoke.b], d);
        o.wheel.x += d;
      }
      s = { parts: [...one.parts, ...two.parts], hang: [da, db], edges: [...one.edges, ...two.edges], spokes: [one.spoke, two.spoke], wheels: [one.wheel, two.wheel], yard: 1 };
      break;
    }
    case "star": {
      const w = wheel(act.n, act.s, act.a, act.n);
      const c = ngon(act.n, act.s);
      const mid = w.wheel.y;
      const low = act.t;
      const up = (q) => [q[0], q[1] + low];
      const parts = w.parts.map((p) => ({ ...p, p: p.p.map(up) }));
      const plumb = [];
      for (let i = 0; i < act.n; i++) {
        const [a, b] = [c[i], c[(i + 1) % act.n]];
        const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        const d = Math.hypot(m[0], m[1] - mid) || 1;
        const tip = [m[0] + (m[0] / d) * act.t, m[1] + ((m[1] - mid) / d) * act.t];
        parts.push(poly([up(a), up(b), up(tip)], 1, { panel: 1 }));
        if (i === 1) plumb.push({ a: up(tip), b: up(m), text: say(act.t) });
      }
      s = { parts, hang: [-0.6, 0.6], edges: [{ ...w.edges[0], a: up(w.edges[0].a), b: up(w.edges[0].b) }], spoke: { ...w.spoke, a: up(w.spoke.a), b: up(w.spoke.b) }, plumb, wheel: { x: 0, y: mid + low, n: act.n } };
      break;
    }
  }
  return finish(act, set, [s]);
}
function finish(act, set, list) {
  for (const s of list) {
    s.at ||= 0;
    s.grips ||= [];
    s.box = box(s.parts);
  }
  return list;
}

/**
 * How many links each part of a climbing sail lifts, exactly where that is possible.
 * Returns { unit, whole, parts } with areas in 200ths of a square foot, or `about` for wheels.
 */
export function lifts(act, set) {
  const v = set;
  const F = (n) => n * 10;
  switch (act.key) {
    case "riseH":
      return { whole: para(F(act.b), v.h) };
    case "routes":
      return { whole: para(v.b, v.h) };
    case "rhombus":
      return { whole: para(F(act.s), v.h) };
    case "triRise":
      return { whole: tri(F(act.b), v.h) };
    case "triRoutes":
      return { whole: tri(v.b, v.h) };
    case "triBase":
      return { whole: tri(v.b, F(act.h)) };
    case "triFurl":
      return { whole: tri(F(act.b), v.h), parts: [tri(v.c, v.h), tri(F(act.b) - v.c, v.h)] };
    case "trapOther":
    case "trapLong":
      return { whole: trap(F(act.p), v.q, F(act.h)) };
    case "trapRoutes":
      return { whole: trap(v.p, v.q, F(act.h)) };
    case "trapFurl":
      return { whole: trap(v.p, v.q, F(act.h)), parts: [tri(v.p, F(act.h)), tri(v.q, F(act.h))] };
    case "window":
      return { whole: para(F(act.W), F(act.H)) - (v.tri ? tri(v.w, v.h) : para(v.w, v.h)) };
    case "houseFurl":
      return { whole: para(F(act.w), v.r) + tri(F(act.w), v.t), parts: [para(F(act.w), v.r), tri(F(act.w), v.t)] };
    case "panels":
      return { whole: ONE * v.k * panel(act.n, act.s), then: ONE * v.m * panel(act.n, act.s), about: 1 };
    case "twoWheels":
      return { whole: ONE * (v.k * panel(act.n, act.s) + v.m * panel(act.n2, act.s2)), about: 1 };
    default: {
      // Crossings: whole feet throughout; wheels and the star at their true size.
      const one = act.open ? act.open * panel(act.n, act.s) : act.key === "star" ? act.n * (panel(act.n, act.s) + (act.s * act.t) / 2) : linksOf(act);
      return { whole: ONE * one, about: act.open || act.key === "star" ? 1 : 0 };
    }
  }
}
export { box, fieldsOf };
