// 7-5 Represent Rational Numbers on the Coordinate Plane.
import { abs, add, cmp, eq, neg, q, sign } from "../math/rational.mjs";
import { A, choices, claim, claimCards, claimVerify, dot, fails, holds, lessonSet, m, plane, pt, ptTraps, samePt, val } from "./kit.mjs";

const spec = (level, opts = {}) => (level === 3 ? plane(3, { snap: q(1, 4), ...opts }) : plane(5, { snap: q(1, 2), ...opts }));

/** A point with two different distances from the axes, so swapping x and y always lands somewhere else. */
export function rationalPoint(r, level) {
  for (;;) {
    const part = () => (level === 3 ? q(r.pick([-1, 1]) * r.int(1, 11), 4) : q(r.pick([-1, 1]) * r.int(1, 9), 2));
    const p = [part(), part()];
    const whole = p.filter((v) => v[1] === 1).length;
    if (cmp(abs(p[0]), abs(p[1])) !== 0 && whole <= (level === 1 ? 2 : 1)) return p;
  }
}
export const pointTraps = (p) => ptTraps(p, [
  [[p[1], p[0]], "xy-swap"], [[neg(p[0]), p[1]], "x-sign"], [[p[0], neg(p[1])], "y-sign"], [[neg(p[0]), neg(p[1])], "both-signs"],
]);
export const quadrantOf = ([x, y]) => (sign(x) * sign(y) === 0 ? 0 : sign(x) > 0 ? (sign(y) > 0 ? 1 : 4) : sign(y) > 0 ? 2 : 3);
export const moves = (p) => ({ a: val(abs(p[0])), h: m(sign(p[0]) < 0 ? "dir.left" : "dir.right"), b: val(abs(p[1])), v: m(sign(p[1]) < 0 ? "dir.down" : "dir.up") });

export function quadrantChoice(p) {
  const right = quadrantOf(p);
  const codeFor = (k) => {
    const sx = k === 1 || k === 4 ? 1 : -1;
    const sy = k === 1 || k === 2 ? 1 : -1;
    const wx = sx !== sign(p[0]);
    const wy = sy !== sign(p[1]);
    return wx && wy ? "both-signs" : wx ? "x-sign" : "y-sign";
  };
  const options = [1, 2, 3, 4].map((k) => ({ id: `q${k}`, text: m(`quad.${k}`), code: k === right ? null : codeFor(k) }));
  return { options, answer: `q${right}`, verify: [holds(A(p[0]), sign(p[0]) < 0 ? "<" : ">", "0"), holds(A(p[1]), sign(p[1]) < 0 ? "<" : ">", "0")] };
}

export default lessonSet("7-5", {
  plot(r, level) {
    const p = rationalPoint(r, level);
    return {
      type: "plot", prompt: m("l5.plot", { p: pt(p) }), help: m("l5.plot.help"), answer: p, traps: pointTraps(p), why: m("l5.plot.why", { p: pt(p), ...moves(p) }),
      show: spec(level), reveal: spec(level, { points: [dot(p, "answer")], path: p }), verify: samePt(A(p[0]), A(p[1]), p),
    };
  },
  name(r, level) {
    const p = rationalPoint(r, level);
    return {
      type: "pair", prompt: m("l5.name"), help: m("l5.name.help"), answer: p, traps: pointTraps(p), why: m("l5.plot.why", { p: pt(p), ...moves(p) }),
      show: spec(level, { points: [dot(p, "target", m("pt.P"))] }), reveal: spec(level, { points: [dot(p, "answer", m("pt.P"))], path: p }), verify: samePt(A(p[0]), A(p[1]), p),
    };
  },
  quadrant(r, level) {
    const p = rationalPoint(r, Math.max(level, 2));
    return {
      type: "choice", prompt: m("l5.quadrant", { p: pt(p) }), help: m("l5.quadrant.help"), ...quadrantChoice(p), why: m("l5.quadrant.why", { p: pt(p), quad: m(`quad.${quadrantOf(p)}`), ...moves(p) }),
      reveal: spec(level, { points: [dot(p, "answer")], path: p }),
    };
  },
  walk(r, level) {
    const p = rationalPoint(r, level);
    const s = p.map(sign);
    return {
      type: "pair", prompt: m("l5.walk", moves(p)), help: m("l5.walk.help"), answer: p, traps: pointTraps(p), why: m("l5.plot.why", { p: pt(p), ...moves(p) }),
      reveal: spec(level, { points: [dot(p, "answer")], path: p }), verify: samePt(`${s[0]}*${A(abs(p[0]))}`, `${s[1]}*${A(abs(p[1]))}`, p),
    };
  },
  claims(r) {
    const p = rationalPoint(r, 2);
    const [x, y] = p;
    const cards = claimCards(r, [
      claim(m("l5.c.origin"), true, "axis-mix"),
      claim(m("l5.c.first"), false, "xy-swap"),
      claim(m("l5.c.left", { p: pt(p) }), sign(x) < 0, "x-sign", { a: A(x), op: "<", b: "0" }),
      claim(m("l5.c.above", { p: pt(p) }), sign(y) > 0, "y-sign", { a: A(y), op: ">", b: "0" }),
      claim(m("l5.c.same", { p: pt(p), o: pt([y, x]) }), false, "xy-swap", fails(A(x), "==", A(y))),
      // "Between" needs a number that is not itself an integer.
      ...(x[1] === 1 ? [] : [claim(m("l5.c.between", { a: val(x), b: val(q(Math.floor(x[0] / x[1]))), c: val(q(Math.floor(x[0] / x[1]) + 1)) }), true, "x-sign", { a: A(x), op: "<", b: `${Math.floor(x[0] / x[1]) + 1}` })]),
    ]);
    return { type: "sort", prompt: m("claims.prompt"), help: m("l5.plot.help"), cards, why: m("l5.claims.why"), verify: claimVerify(cards) };
  },
  error(r, level) {
    const p = rationalPoint(r, Math.min(level, 2));
    const nil = [p[1], p[0]];
    const ghost = dot(nil, "ghost", m("nil.mark"));
    return {
      type: "plot", nil: true, prompt: m("l5.error", { p: pt(p) }), help: m("l5.plot.help"), answer: p, traps: pointTraps(p), why: m("l5.plot.why", { p: pt(p), ...moves(p) }),
      show: spec(2, { points: [ghost] }), reveal: spec(2, { points: [ghost, dot(p, "answer")], path: p }), verify: samePt(A(p[0]), A(p[1]), p),
    };
  },
});
export const shift = (p, dx, dy) => [add(p[0], dx), add(p[1], dy)];
export const distinctCoords = (p) => !eq(p[0], p[1]);
