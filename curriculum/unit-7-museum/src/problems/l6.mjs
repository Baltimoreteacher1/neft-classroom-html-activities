// 7-6 Determine Distance on the Coordinate Plane.
import { abs, add, cmp, neg, q, sub } from "../math/rational.mjs";
import { A, choices, dot, holds, lessonSet, m, plane, pt, ptTraps, same, samePt, traps, val } from "./kit.mjs";

const LET = ["A", "B", "C"];
const at = (axis, shared, v) => (axis === "x" ? [v, shared] : [shared, v]);
const named = (points, kind = "given") => points.map((p, i) => dot(p, kind, m(`pt.${LET[i]}`)));
const seg = (a, b, kind = "path") => ({ a, b, kind });

/** Two points that share a coordinate: `across` puts them on opposite sides of an axis. */
export function draw(r, level, across) {
  const axis = r.pick(["x", "y"]);
  const half = level === 3 || (level === 2 && r.chance(0.35));
  const part = (lo, hi) => (half ? q(2 * r.int(lo, hi - 1) + 1, 2) : q(r.int(lo, hi)));
  let u = part(1, 6);
  let v = part(1, 6);
  while (cmp(u, v) === 0) v = part(1, 6);
  const s = r.pick([-1, 1]);
  const a = s < 0 ? neg(u) : u;
  const b = across === (s < 0) ? v : neg(v);
  const shared = q(r.pick([-1, 1]) * r.int(1, 5));
  return { axis, a, b, shared, P: at(axis, shared, a), Q: at(axis, shared, b), half };
}
const distance = (d) => abs(sub(d.b, d.a));
const dTraps = (d, dist, across) => traps(dist, [
  across ? [abs(sub(abs(d.a), abs(d.b))), "same-side"] : [add(abs(d.a), abs(d.b)), "added-same-side"],
  ...(d.half ? [] : [[add(dist, q(1)), "count-points"]]), [abs(d.shared), "shared-coordinate"], [neg(dist), "negative-distance"],
]);
const whyParams = (d, dist) => ({ a: val(d.a), b: val(d.b), x: val(abs(d.a)), y: val(abs(d.b)), d: val(dist), big: val(cmp(abs(d.a), abs(d.b)) > 0 ? abs(d.a) : abs(d.b)), small: val(cmp(abs(d.a), abs(d.b)) > 0 ? abs(d.b) : abs(d.a)) });

function distanceItem(r, level, across) {
  const d = draw(r, level, across);
  const dist = distance(d);
  const pts = named([d.P, d.Q]);
  const show = level === 1 || r.chance(0.5) ? plane(6, { points: pts }) : null;
  return {
    type: "number", prompt: m("l6.dist", { p: pt(d.P), q: pt(d.Q) }), help: m(across ? "l6.across.help" : "l6.same.help"), answer: dist, traps: dTraps(d, dist, across),
    why: m(across ? "l6.across.why" : "l6.same.why", whyParams(d, dist)), show, reveal: plane(6, { points: pts, segs: [seg(d.P, d.Q)] }), verify: [same(`Abs(${A(d.a)} - ${A(d.b)})`, dist)],
  };
}

export default lessonSet("7-6", {
  across: (r, level) => distanceItem(r, level, true),
  same: (r, level) => distanceItem(r, level, false),
  expression(r) {
    const across = r.chance(0.6);
    let d = draw(r, 1, across);
    // The shared-coordinate distractor must never be the true distance or a copy of another option.
    while (cmp(add(abs(d.shared), abs(d.b)), distance(d)) === 0 || cmp(abs(d.shared), abs(d.a)) === 0) d = draw(r, 1, across);
    const dist = distance(d);
    const [hi, lo] = cmp(abs(d.a), abs(d.b)) > 0 ? [d.a, d.b] : [d.b, d.a];
    const o = (k, x, y, code) => ({ key: k, text: m(`opt.abs${k}`, { a: val(x), b: val(y) }), code });
    const sum = o("sum", d.a, d.b, "added-same-side"), diff = o("diff", hi, lo, "same-side");
    return {
      type: "choice", prompt: m("l6.expression", { p: pt(d.P), q: pt(d.Q) }), help: m("l6.expression.help"),
      ...choices(r, across ? { ...sum, code: null } : { ...diff, code: null }, [across ? diff : sum, o("raw", ...(cmp(d.a, d.b) <= 0 ? [d.a, d.b] : [d.b, d.a]), "negative-distance"), o("sum2", d.shared, d.b, "shared-coordinate")]),
      why: m(across ? "l6.across.why" : "l6.same.why", whyParams(d, dist)), reveal: plane(6, { points: named([d.P, d.Q]), segs: [seg(d.P, d.Q)] }),
      verify: [same(across ? `Abs${A(d.a)} + Abs${A(d.b)}` : `Abs${A(hi)} - Abs${A(lo)}`, dist), same(`Abs(${A(d.a)} - ${A(d.b)})`, dist)],
    };
  },
  find(r) {
    const d = draw(r, 1, true);
    const dist = distance(d);
    const positive = cmp(d.b, d.a) > 0;
    const dir = d.axis === "x" ? (positive ? "right" : "left") : positive ? "up" : "down";
    const wrongWay = at(d.axis, d.shared, sub(d.a, sub(d.b, d.a)));
    const turned = d.axis === "x" ? [d.P[0], add(d.P[1], sub(d.b, d.a))] : [add(d.P[0], sub(d.b, d.a)), d.P[1]];
    const pts = named([d.P]);
    const step = sub(d.b, d.a);
    return {
      type: "plot", prompt: m("l6.find", { p: pt(d.P), n: val(dist), dir: m(`dir.${dir}`) }), help: m("l6.find.help"), answer: d.Q,
      traps: ptTraps(d.Q, [[wrongWay, "wrong-direction"], [turned, "wrong-axis-move"], [at(d.axis, d.shared, sub(d.b, q(positive ? 1 : -1))), "count-points"]]),
      why: m("l6.find.why", { p: pt(d.P), q: pt(d.Q), n: val(dist) }), show: plane(6, { points: pts }), reveal: plane(6, { points: named([d.P, d.Q]), segs: [seg(d.P, d.Q)] }),
      verify: d.axis === "x" ? samePt(`${A(d.a)} + ${A(step)}`, A(d.shared), d.Q) : samePt(A(d.shared), `${A(d.a)} + ${A(step)}`, d.Q),
    };
  },
  route(r) {
    const d = draw(r, 1, true);
    const one = distance(d);
    const turn = r.chance(0.5) ? neg(d.shared) : q(Math.sign(d.shared[0]) * (Math.abs(d.shared[0]) === 1 ? 5 : 1));
    const C = at(d.axis, turn, d.b);
    const two = abs(sub(turn, d.shared));
    const total = add(one, two);
    const pts = named([d.P, d.Q, C]);
    return {
      type: "number", prompt: m("l6.route", { p: pt(d.P), q: pt(d.Q), c: pt(C) }), help: m("l6.route.help"), answer: total, traps: traps(total, [[one, "missed-leg"], [two, "missed-leg"], [add(total, q(1)), "count-points"], [add(total, q(2)), "count-points"]]),
      why: m("l6.route.why", { a: val(one), b: val(two), d: val(total) }), show: plane(6, { points: pts }), reveal: plane(6, { points: pts, segs: [seg(d.P, d.Q), seg(d.Q, C)] }),
      verify: [same(`Abs(${A(d.a)} - ${A(d.b)}) + Abs(${A(d.shared)} - ${A(turn)})`, total)],
    };
  },
  compare(r) {
    let d, e;
    do {
      d = draw(r, 1, true);
      e = draw(r, 1, false);
    } while (cmp(distance(d), distance(e)) === 0);
    const first = r.chance(0.5);
    const [x, y] = first ? [d, e] : [e, d];
    const firstFarther = cmp(distance(x), distance(y)) > 0;
    const o = (k, code) => ({ key: k, rank: k, text: m(`opt.pair${k}`), code });
    return {
      type: "choice", prompt: m("l6.compare", { a: pt(x.P), b: pt(x.Q), c: pt(y.P), d: pt(y.Q) }), help: m("l6.compare.help"),
      ...choices(r, o(firstFarther ? 1 : 2), [o(firstFarther ? 2 : 1, "compare-each"), o(3, "compare-each")], { fixed: true }),
      why: m("l6.compare.why", { a: val(distance(x)), b: val(distance(y)) }), reveal: plane(6, { segs: [seg(x.P, x.Q), seg(y.P, y.Q, "path2")], points: [dot(x.P), dot(x.Q), dot(y.P, "target"), dot(y.Q, "target")] }),
      verify: [holds(`Abs(${A(x.a)} - ${A(x.b)})`, firstFarther ? ">" : "<", `Abs(${A(y.a)} - ${A(y.b)})`)],
    };
  },
  error(r) {
    const d = draw(r, 1, true);
    const dist = distance(d);
    const nil = add(dist, q(1));
    const pts = named([d.P, d.Q]);
    return {
      type: "number", nil: true, prompt: m("l6.error", { p: pt(d.P), q: pt(d.Q), n: val(nil) }), help: m("l6.error.help"), answer: dist, traps: traps(dist, [[nil, "count-points"], [abs(sub(abs(d.a), abs(d.b))), "same-side"]]),
      why: m("l6.across.why", whyParams(d, dist)), show: plane(6, { points: pts }), reveal: plane(6, { points: pts, segs: [seg(d.P, d.Q)] }), verify: [same(`Abs(${A(d.a)} - ${A(d.b)})`, dist)],
    };
  },
});
