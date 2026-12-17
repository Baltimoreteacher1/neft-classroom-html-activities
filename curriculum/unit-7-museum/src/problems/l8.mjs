// 7-8 Ordered Pairs in All Four Quadrants.
import { abs, neg, q, sign } from "../math/rational.mjs";
import { A, choices, dot, holds, lessonSet, m, plane, pt, ptTraps, samePt, val } from "./kit.mjs";
import { moves, pointTraps, quadrantChoice, quadrantOf } from "./l5.mjs";

const dig = (opts) => plane(6, opts);
/** Whole-number points off the axes, with |x| and |y| different. */
export function gridPoint(r, quadrant) {
  const x = r.int(1, 6);
  let y = r.int(1, 6);
  while (y === x) y = r.int(1, 6);
  const k = quadrant ?? r.int(1, 4);
  return [q(k === 1 || k === 4 ? x : -x), q(k <= 2 ? y : -y)];
}
const onAxis = (r) => {
  const v = q(r.pick([-1, 1]) * r.int(1, 6));
  return r.chance(0.5) ? [v, q(0)] : [q(0), v];
};

export default lessonSet("7-8", {
  plot(r, level) {
    const p = level === 3 || r.chance(0.2) ? onAxis(r) : gridPoint(r);
    const axis = sign(p[0]) === 0 ? "y" : sign(p[1]) === 0 ? "x" : null;
    return {
      type: "plot", prompt: m("l8.plot", { p: pt(p) }), help: m("l5.plot.help"), answer: p, traps: axis ? ptTraps(p, [[[p[1], p[0]], "axis-mix"], [[neg(p[0]), neg(p[1])], axis === "y" ? "x-sign" : "y-sign"]]) : pointTraps(p),
      why: axis ? m(`l8.axis.why.${axis}`, { p: pt(p) }) : m("l5.plot.why", { p: pt(p), ...moves(p) }), show: dig(), reveal: dig({ points: [dot(p, "answer")], path: p }), verify: samePt(A(p[0]), A(p[1]), p),
    };
  },
  name(r) {
    const p = gridPoint(r);
    const points = [dot(p, "target", m("pt.P"))];
    return {
      type: "pair", prompt: m("l8.name"), help: m("l5.name.help"), answer: p, traps: pointTraps(p), why: m("l5.plot.why", { p: pt(p), ...moves(p) }), show: dig({ points }), reveal: dig({ points: [dot(p, "answer", m("pt.P"))], path: p }),
      verify: samePt(A(p[0]), A(p[1]), p),
    };
  },
  quadrant(r) {
    const p = gridPoint(r);
    return { type: "choice", prompt: m("l5.quadrant", { p: pt(p) }), help: m("l5.quadrant.help"), ...quadrantChoice(p), why: m("l5.quadrant.why", { p: pt(p), quad: m(`quad.${quadrantOf(p)}`), ...moves(p) }), reveal: dig({ points: [dot(p, "answer")], path: p }) };
  },
  axis(r) {
    const p = onAxis(r);
    const on = sign(p[0]) === 0 ? "y" : "x";
    const off = on === "y" ? "x" : "y";
    const o = (k, code) => ({ key: k, text: m(`opt.on.${k}`), code });
    const nearQuad = on === "y" ? (sign(p[1]) > 0 ? 1 : 3) : sign(p[0]) > 0 ? 4 : 2;
    return {
      type: "choice", prompt: m("l8.axis", { p: pt(p) }), help: m("l8.axis.help"), ...choices(r, o(on), [o(off, "axis-mix"), { key: "quad", text: m(`quad.${nearQuad}`), code: "axis-quadrant" }, o("origin", "axis-quadrant")]),
      why: m(`l8.axis.why.${on}`, { p: pt(p) }), reveal: dig({ points: [dot(p, "answer")] }), verify: [holds(A(on === "y" ? p[0] : p[1]), "==", "0")],
    };
  },
  clue(r) {
    const p = gridPoint(r);
    const s = p.map(sign);
    return {
      type: "plot", prompt: m("l8.clue", { a: val(abs(p[0])), h: m(s[0] < 0 ? "side.left" : "side.right"), b: val(abs(p[1])), v: m(s[1] < 0 ? "side.below" : "side.above") }), help: m("l8.clue.help"), answer: p, traps: pointTraps(p),
      why: m("l5.plot.why", { p: pt(p), ...moves(p) }), show: dig(), reveal: dig({ points: [dot(p, "answer")], path: p }), verify: samePt(`${s[0]}*${A(abs(p[0]))}`, `${s[1]}*${A(abs(p[1]))}`, p),
    };
  },
  signs(r) {
    const k = r.int(1, 4);
    const base = gridPoint(r, 1);
    const all = [1, 2, 3, 4].map((n) => {
      const p = [q((n === 1 || n === 4 ? 1 : -1) * base[0][0]), q((n <= 2 ? 1 : -1) * base[1][0])];
      const wx = (n === 1 || n === 4) !== (k === 1 || k === 4);
      const wy = n <= 2 !== k <= 2;
      return { key: `${n}`, n, p, text: m("expr.pt", { p: pt(p) }), code: wx && wy ? "both-signs" : wx ? "x-sign" : "y-sign" };
    });
    const good = all.find((o) => o.n === k);
    return {
      type: "choice", prompt: m("l8.signs", { quad: m(`quad.${k}`) }), help: m("l5.quadrant.help"), ...choices(r, { ...good, code: null }, all.filter((o) => o !== good)),
      why: m("l5.quadrant.why", { p: pt(good.p), quad: m(`quad.${k}`), ...moves(good.p) }), reveal: dig({ points: [dot(good.p, "answer")], path: good.p }),
      verify: [holds(A(good.p[0]), good.p[0][0] < 0 ? "<" : ">", "0"), holds(A(good.p[1]), good.p[1][0] < 0 ? "<" : ">", "0")],
    };
  },
  error(r) {
    const p = gridPoint(r);
    const nil = r.chance(0.5) ? [p[1], p[0]] : [neg(p[0]), p[1]];
    const ghost = dot(nil, "ghost", m("nil.mark"));
    return {
      type: "plot", nil: true, prompt: m("l8.error", { p: pt(p) }), help: m("l5.plot.help"), answer: p, traps: pointTraps(p), why: m("l5.plot.why", { p: pt(p), ...moves(p) }),
      show: dig({ points: [ghost] }), reveal: dig({ points: [ghost, dot(p, "answer")], path: p }), verify: samePt(A(p[0]), A(p[1]), p),
    };
  },
});
