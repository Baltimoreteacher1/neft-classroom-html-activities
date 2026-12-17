// 7-9 Reflect Points Across Axes.
import { neg, q } from "../math/rational.mjs";
import { A, choices, claim, claimCards, claimVerify, dot, fails, flip, holds, lessonSet, m, plane, pt, ptTraps, samePt } from "./kit.mjs";
import { rationalPoint } from "./l5.mjs";
import { gridPoint } from "./l8.mjs";

const draw = (r, level) => (level === 3 ? rationalPoint(r, 2) : gridPoint(r));
const snapFor = (level) => (level === 3 ? { snap: q(1, 2) } : {});
const axisMsg = (a) => m(`axis.${a}`);
const other = (a) => (a === "x" ? "y" : "x");
const refTraps = (p, axis, ans) => ptTraps(ans, [[flip(p, other(axis)), "wrong-axis"], [[neg(p[0]), neg(p[1])], "both-signs"], [p, "no-move"], [[p[1], p[0]], "xy-swap"], [[ans[1], ans[0]], "xy-swap"]]);
const ex = (p, axis) => (axis === "x" ? [A(p[0]), `-${A(p[1])}`] : [`-${A(p[0])}`, A(p[1])]);
const why = (p, axis, ans) => m(`l9.why.${axis}`, { p: pt(p), q: pt(ans) });
const first = (p) => dot(p, "given", m("pt.P"));

export default lessonSet("7-9", {
  pair(r, level) {
    const p = draw(r, level), axis = r.pick(["x", "y"]);
    const ans = flip(p, axis);
    const show = level === 1 ? plane(6, { points: [first(p)], mirror: axis }) : null;
    return {
      type: "pair", prompt: m("l9.pair", { p: pt(p), axis: axisMsg(axis) }), help: m("l9.pair.help"), answer: ans, traps: refTraps(p, axis, ans), why: why(p, axis, ans), show,
      reveal: plane(6, { points: [first(p), dot(ans, "twin")], mirror: axis }), verify: samePt(...ex(p, axis), ans),
    };
  },
  plot(r, level) {
    const p = draw(r, level), axis = r.pick(["x", "y"]);
    const ans = flip(p, axis);
    return {
      type: "plot", prompt: m("l9.plot", { p: pt(p), axis: axisMsg(axis) }), help: m("l9.plot.help"), answer: ans, traps: refTraps(p, axis, ans), why: why(p, axis, ans),
      show: plane(6, { points: [first(p)], mirror: axis, ...snapFor(level) }), reveal: plane(6, { points: [first(p), dot(ans, "twin")], mirror: axis, ...snapFor(level) }), verify: samePt(...ex(p, axis), ans),
    };
  },
  which(r, level) {
    const p = draw(r, level);
    const kind = r.pick(["x", "y", "x", "y", "both"]);
    const ans = kind === "both" ? [neg(p[0]), neg(p[1])] : flip(p, kind);
    const o = (k, rank) => ({ key: k, rank, text: m(`opt.mirror.${k}`), code: "mirror-count" });
    const all = [o("x", 0), o("y", 1), o("both", 2)];
    return {
      type: "choice", prompt: m("l9.which", { p: pt(p), q: pt(ans) }), help: m("l9.which.help"), ...choices(r, { ...all.find((x) => x.key === kind), code: null }, all.filter((x) => x.key !== kind), { fixed: true }),
      why: kind === "both" ? m("l9.double.why", { p: pt(p), m: pt(flip(p, "x")), q: pt(ans) }) : why(p, kind, ans), reveal: plane(6, { points: [first(p), dot(ans, "twin")], mirror: kind === "both" ? "xy" : kind }),
      verify: kind === "both" ? samePt(`-${A(p[0])}`, `-${A(p[1])}`, ans) : samePt(...ex(p, kind), ans),
    };
  },
  double(r, level) {
    const p = draw(r, level);
    const order = r.shuffle(["x", "y"]);
    const ans = [neg(p[0]), neg(p[1])];
    return {
      type: "pair", prompt: m("l9.double", { p: pt(p), a: axisMsg(order[0]), b: axisMsg(order[1]) }), help: m("l9.double.help"), answer: ans,
      traps: ptTraps(ans, [[flip(p, order[0]), "one-mirror"], [flip(p, order[1]), "one-mirror"], [p, "no-move"], [[ans[1], ans[0]], "xy-swap"]]), why: m("l9.double.why", { p: pt(p), m: pt(flip(p, order[0])), q: pt(ans) }),
      reveal: plane(6, { points: [first(p), dot(flip(p, order[0]), "ghost"), dot(ans, "twin")], mirror: "xy" }), verify: samePt(`-${A(p[0])}`, `-${A(p[1])}`, ans),
    };
  },
  onaxis(r) {
    const v = q(r.pick([-1, 1]) * r.int(1, 6));
    const on = r.pick(["x", "y"]);
    const p = on === "x" ? [v, q(0)] : [q(0), v];
    const axis = r.chance(0.6) ? on : other(on);
    const ans = flip(p, axis);
    return {
      type: "pair", prompt: m("l9.pair", { p: pt(p), axis: axisMsg(axis) }), help: m("l9.onaxis.help"), answer: ans, traps: ptTraps(ans, [[[neg(p[0]), neg(p[1])], "on-mirror"], [p, "no-move"], [[ans[1], ans[0]], "xy-swap"]]),
      why: axis === on ? m("l9.onaxis.why", { p: pt(p), axis: axisMsg(axis) }) : why(p, axis, ans), reveal: plane(6, { points: [first(p), dot(ans, "twin")], mirror: axis }), verify: samePt(...ex(p, axis), ans),
    };
  },
  claims(r) {
    const p = gridPoint(r);
    const fx = flip(p, "x"), fy = flip(p, "y");
    const cards = claimCards(r, [
      claim(m("l9.c.maps", { p: pt(p), q: pt(fx), axis: axisMsg("x") }), true, "wrong-axis", holds(`-${A(p[1])}`, "==", A(fx[1]))),
      claim(m("l9.c.maps", { p: pt(p), q: pt(fx), axis: axisMsg("y") }), false, "wrong-axis", fails(`-${A(p[0])}`, "==", A(fx[0]))),
      claim(m("l9.c.maps", { p: pt(p), q: pt(fy), axis: axisMsg("y") }), true, "wrong-axis", holds(`-${A(p[0])}`, "==", A(fy[0]))),
      claim(m("l9.c.far"), true, "no-move"),
      claim(m("l9.c.swap"), false, "xy-swap"),
      claim(m("l9.c.xsame"), false, "wrong-axis"),
    ]);
    return { type: "sort", prompt: m("claims.prompt"), help: m("l9.pair.help"), cards, why: m("l9.claims.why"), verify: claimVerify(cards) };
  },
  error(r) {
    const p = gridPoint(r), axis = r.pick(["x", "y"]);
    const ans = flip(p, axis), nil = flip(p, other(axis));
    return {
      type: "pair", nil: true, prompt: m("l9.error", { p: pt(p), q: pt(nil), axis: axisMsg(axis) }), help: m("l9.pair.help"), answer: ans, traps: refTraps(p, axis, ans), why: why(p, axis, ans),
      reveal: plane(6, { points: [first(p), dot(nil, "ghost", m("nil.mark")), dot(ans, "twin")], mirror: axis }), verify: samePt(...ex(p, axis), ans),
    };
  },
});
