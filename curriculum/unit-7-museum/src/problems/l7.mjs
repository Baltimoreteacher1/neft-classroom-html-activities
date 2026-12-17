// 7-7 Represent Polygons on the Coordinate Plane.
import { abs, add, cmp, mul, q, sub } from "../math/rational.mjs";
import { A, dot, lessonSet, m, plane, pt, ptTraps, same, samePt, traps, val } from "./kit.mjs";

const LET = ["A", "B", "C", "D", "E", "F"];
const corners = (list, kind = "given") => list.map((p, i) => dot(p, kind, m(`pt.${LET[i]}`)));

/** A grid rectangle that crosses at least one axis. Level 3 uses half units, as the lesson's launch does. */
export function rectangle(r, level = 2) {
  const half = level === 3;
  for (;;) {
    const x1 = -r.int(1, 5), y1 = -r.int(1, 5);
    const w = r.int(2, 9), h = r.int(2, 9);
    const x2 = x1 + w, y2 = y1 + h;
    if (w === h || x2 > 5 || y2 > 5 || x2 === 0 || y2 === 0) continue;
    const ax = half ? q(2 * x1 - 1, 2) : q(x1);
    const W = half ? add(q(w), q(1, 2)) : q(w);
    return { x1: ax, x2: half ? add(ax, W) : q(x2), y1: q(y1), y2: q(y2), w: W, h: q(h) };
  }
}
const pts = (R) => [[R.x1, R.y2], [R.x2, R.y2], [R.x2, R.y1], [R.x1, R.y1]];
const list = (P) => ({ a: pt(P[0]), b: pt(P[1]), c: pt(P[2]), d: pt(P[3]) });
const perimeter = (R) => mul(q(2), add(R.w, R.h));
const area = (R) => mul(R.w, R.h);
const fig = (P, kind = "shape") => plane(6, { points: corners(P), polys: [{ pts: P, kind }] });
const W = (R) => `Abs(${A(R.x2)} - ${A(R.x1)})`;
const H = (R) => `Abs(${A(R.y2)} - ${A(R.y1)})`;

export default lessonSet("7-7", {
  vertex(r) {
    const R = rectangle(r, 1);
    const P = pts(R);
    const given = plane(6, { points: corners(P.slice(0, 3)) });
    const D = P[3];
    return {
      type: "plot", prompt: m("l7.vertex", list(P)), help: m("l7.vertex.help"), answer: D, traps: ptTraps(D, [[[D[1], D[0]], "xy-swap"], [[P[2][0], P[0][1]], "rect-align"]]), fallback: "rect-align",
      why: m("l7.vertex.why", { a: pt(P[0]), c: pt(P[2]), d: pt(D) }), show: given, reveal: fig(P, "answer"), verify: samePt(A(P[0][0]), A(P[2][1]), D),
    };
  },
  side(r, level) {
    const R = rectangle(r, level);
    const P = pts(R);
    const horizontal = r.chance(0.5);
    const [u, v] = horizontal ? [P[0], P[1]] : [P[1], P[2]];
    const len = horizontal ? R.w : R.h;
    const [s, t] = horizontal ? [R.x1, R.x2] : [R.y2, R.y1];
    return {
      type: "number", prompt: m("l7.side", { n: m(horizontal ? "side.AB" : "side.BC"), p: pt(u), q: pt(v) }), help: m("l7.side.help"), answer: len,
      traps: traps(len, [[q(Math.abs(Math.abs(s[0]) * t[1] - Math.abs(t[0]) * s[1]), s[1] * t[1]), "same-side"], [add(len, q(1)), "count-points"], ...(cmp(add(abs(s), abs(t)), len) === 0 ? [] : [[add(abs(s), abs(t)), "added-same-side"]])]),
      why: m("l7.side.why", { a: val(s), b: val(t), d: val(len) }), show: fig(P), reveal: plane(6, { ...fig(P), segs: [{ a: u, b: v, kind: "path" }] }), verify: [same(horizontal ? W(R) : H(R), len)],
    };
  },
  perimeter(r, level) {
    const R = rectangle(r, level);
    const P = pts(R);
    const ans = perimeter(R);
    return {
      type: "number", prompt: m("l7.perimeter", list(P)), help: m("l7.perimeter.help"), answer: ans, traps: traps(ans, [[area(R), "perimeter-area"], [add(R.w, R.h), "half-perimeter"]]),
      why: m("l7.perimeter.why", { w: val(R.w), h: val(R.h), d: val(ans) }), show: fig(P), reveal: fig(P, "answer"), verify: [same(`2*(${W(R)} + ${H(R)})`, ans)],
    };
  },
  area(r, level) {
    const R = rectangle(r, level === 3 ? 3 : 2);
    const P = pts(R);
    const ans = area(R);
    return {
      type: "number", prompt: m("l7.area", list(P)), help: m("l7.area.help"), answer: ans, traps: traps(ans, [[perimeter(R), "perimeter-area"], [add(R.w, R.h), "half-perimeter"]]),
      why: m("l7.area.why", { w: val(R.w), h: val(R.h), d: val(ans) }), show: fig(P), reveal: fig(P, "answer"), verify: [same(`${W(R)} * ${H(R)}`, ans)],
    };
  },
  composite(r) {
    let R;
    do R = rectangle(r, 2);
    while (R.w[0] < 4 || R.h[0] < 4);
    const cw = r.int(1, R.w[0] - 2), ch = r.int(1, R.h[0] - 2);
    const mx = sub(R.x2, q(cw)), my = sub(R.y2, q(ch));
    const P = [[R.x1, R.y2], [mx, R.y2], [mx, my], [R.x2, my], [R.x2, R.y1], [R.x1, R.y1]];
    const full = area(R);
    const ans = sub(full, q(cw * ch));
    return {
      type: "number", prompt: m("l7.composite"), help: m("l7.composite.help"), answer: ans, traps: traps(ans, [[full, "full-box"], [perimeter(R), "perimeter-area"], [q(cw * ch), "missing-part"]]), fallback: "split-shape",
      why: m("l7.composite.why", { a: val(full), b: val(q(cw * ch)), d: val(ans) }), show: fig(P), reveal: fig(P, "answer"),
      verify: [same(`${A(sub(mx, R.x1))}*${A(R.h)} + ${cw}*${A(sub(my, R.y1))}`, ans)],
    };
  },
  scale(r) {
    const R = rectangle(r, 2);
    const s = r.int(2, 5);
    const P = pts(R);
    const ans = mul(perimeter(R), q(s));
    return {
      type: "number", prompt: m("l7.scale", { s }), help: m("l7.scale.help"), answer: ans, traps: traps(ans, [[perimeter(R), "no-scale"], [area(R), "perimeter-area"], [mul(area(R), q(s)), "perimeter-area"]]),
      why: m("l7.scale.why", { p: val(perimeter(R)), s, d: val(ans) }), show: fig(P), reveal: fig(P, "answer"), verify: [same(`${s}*2*(${W(R)} + ${H(R)})`, ans)],
    };
  },
  error(r) {
    let R;
    do R = rectangle(r, 2);
    while (area(R)[0] === perimeter(R)[0]);
    const P = pts(R);
    const ans = area(R);
    return {
      type: "number", nil: true, prompt: m("l7.error", { n: val(perimeter(R)) }), help: m("l7.area.help"), answer: ans, traps: traps(ans, [[perimeter(R), "perimeter-area"], [add(R.w, R.h), "half-perimeter"]]),
      why: m("l7.area.why", { w: val(R.w), h: val(R.h), d: val(ans) }), show: fig(P), reveal: fig(P, "answer"), verify: [same(`${W(R)} * ${H(R)}`, ans)],
    };
  },
});

/** The Build the Wing plan: an area a student can reach inside the named quadrant of a 6 by 6 grid. */
export function wingPlan(r, level) {
  const [w, h] = r.pick(level === 1 ? [[2, 4], [3, 4], [2, 5]] : [[3, 4], [4, 5], [3, 5], [2, 5]]);
  const quadrant = r.pick([2, 3, 4]);
  const area2 = w * h;
  const sx = quadrant === 4 ? 1 : -1;
  const sy = quadrant === 2 ? 1 : -1;
  const p = (x, y) => [q(sx * x), q(sy * y)];
  const sample = [p(1, 1), p(1 + w, 1), p(1 + w, 1 + h), p(1, 1 + h)];
  return {
    lesson: "7-7", gen: "design", level, type: "design", spec: { area: area2, quadrant }, prompt: m("l7.design", { a: area2, quad: m(`quad.${quadrant}`) }), help: m("l7.design.help"), fallback: "wrong-area",
    sample, answer: sample, show: plane(6), reveal: null, why: m("l7.design.why", { a: area2 }), verify: [same(`${w}*${h}`, q(area2))],
  };
}
