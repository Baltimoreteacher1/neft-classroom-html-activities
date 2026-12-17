// 7-3 Understand Absolute Value of Rational Numbers.
import { abs, add, cmp, neg, q, sub } from "../math/rational.mjs";
import { A, NAMES, choices, claim, claimCards, claimVerify, distinct, fails, holds, lessonSet, line, m, mark, same, signed, styleFor, traps, val } from "./kit.mjs";

const amount = (r, level, s = 1) => (level === 1 ? q(s * r.int(2, 9)) : signed(r, level === 2 ? [1, 2, 4, 10] : [3, 4, 5, 10], 1, 9, s));
const vault = (marks, beams = []) => ({ ...line(-10, 10, q(1), { label: 2, marks, snap: q(1) }), beams });
const onLine = (v) => [1, 2].includes(v[1]);

/** A pair where the smaller number sits farther from zero, so order and distance disagree. */
function clash(r, level) {
  for (;;) {
    const far = amount(r, level, -1);
    const near = r.chance(0.5) ? amount(r, level, -1) : amount(r, level, 1);
    if (cmp(abs(far), abs(near)) > 0) return [far, near];
  }
}

export default lessonSet("7-3", {
  value(r, level) {
    const a = amount(r, level, r.pick([-1, -1, 1]));
    const b = abs(a);
    return {
      type: "number", prompt: m("l3.value", { a: val(a, styleFor(r, a)) }), help: m("l3.value.help"), answer: b,
      traps: traps(b, [[neg(b), "abs-negative"], [add(b, b), "abs-double"], [q(0), "abs-zero"]]), why: m("l3.value.why", { a: val(a), b: val(b) }),
      reveal: onLine(a) ? vault([mark(a, "answer")], [a]) : null, verify: [same(`Abs${A(a)}`, b)],
    };
  },
  both(r, level) {
    const a = amount(r, level);
    const n = neg(a);
    const o = (k, p, code) => ({ key: k, text: m(`opt.${k}`, p), code });
    return {
      type: "choice", prompt: m("l3.both", { a: val(a) }), help: m("l3.both.help"),
      ...choices(r, o("two", { a: val(n), b: val(a) }), [o("only", { a: val(a) }, "abs-one-side"), o("onlyneg", { a: val(n) }, "abs-one-side"), o("none", {}, "abs-negative")]),
      why: m("l3.both.why", { a: val(a), b: val(n) }), verify: [same(`Abs${A(n)}`, a), same(`Abs${A(a)}`, a)],
    };
  },
  farther(r, level) {
    const [far, near] = clash(r, level);
    const o = (v, code) => ({ key: `${v}`, text: m("expr.num", { a: val(v) }), code });
    return {
      type: "choice", prompt: m("l3.farther", { a: val(far), b: val(near) }), help: m("l3.value.help"),
      ...choices(r, o(far), [o(near, "order-magnitude"), { key: "same", text: m("opt.same"), code: "order-magnitude" }]),
      why: m("l3.farther.why", { a: val(far), b: val(near), x: val(abs(far)), y: val(abs(near)) }), verify: [holds(`Abs${A(far)}`, ">", `Abs${A(near)}`)],
    };
  },
  debt(r) {
    const [x, y] = distinct(() => q(-5 * r.int(1, 12)), 2).sort(cmp);
    const [n1, n2] = r.pick(NAMES);
    const owes = r.chance(0.5);
    const swap = r.chance(0.5);
    const who = (name) => ({ key: name, text: m("opt.name", { name }), code: "order-magnitude" });
    const p = swap ? { n1: n2, a: val(y), n2: n1, b: val(x) } : { n1, a: val(x), n2, b: val(y) };
    return {
      type: "choice", prompt: m(owes ? "l3.debt.owes" : "l3.debt.has", p), help: m("l3.debt.help"),
      ...choices(r, { ...who(owes ? n1 : n2), code: null }, [who(owes ? n2 : n1), { key: "same", text: m("opt.same"), code: "order-magnitude" }]),
      why: m(owes ? "l3.debt.owes.why" : "l3.debt.has.why", { a: val(x), b: val(y), x: val(abs(x)), y: val(abs(y)) }),
      verify: owes ? [holds(`Abs${A(x)}`, ">", `Abs${A(y)}`)] : [holds(A(y), ">", A(x))],
    };
  },
  place(r) {
    const n = r.int(2, 9);
    const s = r.pick([-1, -1, 1]);
    const a = q(s * n);
    return {
      type: "place", prompt: m(s < 0 ? "l3.place.neg" : "l3.place.pos", { n }), help: m("l3.place.help"), answer: a, traps: traps(a, [[neg(a), "sign-flip"]]),
      why: m("l3.value.why", { a: val(a), b: val(q(n)) }), show: vault([]), reveal: vault([mark(a, "answer")], [a]), verify: [same(`Abs${A(a)}`, q(n)), holds(A(a), s < 0 ? "<" : ">", "0")],
    };
  },
  total(r, level) {
    const up = amount(r, level === 1 ? 1 : 2);
    let down = amount(r, level === 1 ? 1 : 2);
    if (cmp(up, down) === 0) down = add(down, q(1));
    const s = add(up, down);
    return {
      type: "number", prompt: m("l3.total", { a: val(up, "dec"), b: val(neg(down), "dec") }), help: m("l3.total.help"), answer: s, traps: traps(s, [[abs(sub(up, down)), "same-side"], [sub(up, down), "same-side"]]),
      why: m("l3.total.why", { x: val(up, "dec"), y: val(down, "dec"), s: val(s, "dec") }), verify: [same(`Abs${A(up)} + Abs${A(neg(down))}`, s)],
    };
  },
  claims(r) {
    const big = r.int(20, 60), small = r.int(2, 15);
    const cards = claimCards(r, [
      claim(m("cmp.lt", { a: val(q(-big)), b: val(q(-small)) }), true, "order-magnitude", holds(`-${big}`, "<", `-${small}`)),
      claim(m("cmp.gt", { a: val(q(-big)), b: val(q(-small)) }), false, "order-magnitude", fails(`-${big}`, ">", `-${small}`)),
      claim(m("cmp.absgt", { a: val(q(-big)), b: val(q(-small)) }), true, "order-magnitude", holds(`Abs(-${big})`, ">", `Abs(-${small})`)),
      claim(m("cmp.abslt", { a: val(q(-big)), b: val(q(small)) }), false, "order-magnitude", fails(`Abs(-${big})`, "<", `Abs(${small})`)),
      claim(m("cmp.abseq", { a: val(q(-small)), b: val(q(-small)) }), false, "abs-negative", fails(`Abs(-${small})`, "==", `-${small}`)),
      claim(m("cmp.abseq", { a: val(q(-big)), b: val(q(big)) }), true, "abs-negative", holds(`Abs(-${big})`, "==", `${big}`)),
    ]);
    return { type: "sort", prompt: m("claims.prompt"), help: m("l3.claims.help"), cards, why: m("l3.claims.why"), verify: claimVerify(cards) };
  },
  error(r, level) {
    const a = amount(r, level, -1);
    const b = abs(a);
    return {
      type: "number", nil: true, prompt: m("l3.error", { a: val(a) }), help: m("l3.value.help"), answer: b, traps: traps(b, [[a, "abs-negative"], [add(b, b), "abs-double"]]),
      why: m("l3.value.why", { a: val(a), b: val(b) }), reveal: onLine(a) ? vault([mark(a, "answer")], [a]) : null, verify: [same(`Abs${A(a)}`, b)],
    };
  },
});
