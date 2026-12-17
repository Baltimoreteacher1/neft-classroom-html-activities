// 7-1 Explore Integers and Their Opposites.
import { neg, q } from "../math/rational.mjs";
import { A, CTX, choices, claim, claimCards, claimVerify, fails, holds, lessonSet, line, m, mark, same, traps, val } from "./kit.mjs";

const situation = (kind, n, s) => m(`ctx.${kind}.${s < 0 ? "neg" : "pos"}`, { n });
const wall = (marks = []) => line(-10, 10, q(1), { label: 2, marks });

function draw(r, level) {
  const n = level === 1 ? r.int(2, 9) : r.int(11, 60);
  const s = r.pick([-1, -1, 1]);
  return { n, s, kind: r.pick(CTX), a: q(s * n) };
}

export default lessonSet("7-1", {
  context(r, level) {
    const { n, s, kind, a } = draw(r, level);
    return {
      type: "number", prompt: m("l1.context", { s: situation(kind, n, s) }), help: m("l1.context.help"),
      answer: a, traps: traps(a, [[neg(a), "sign-flip"]]), why: m(`l1.context.why.${s < 0 ? "neg" : "pos"}`, { a: val(a) }),
      verify: [same(s < 0 ? `-(${n})` : `${n}`, a), s < 0 ? holds(A(a), "<", "0") : holds(A(a), ">", "0")],
    };
  },
  place(r) {
    const { n, s, kind, a } = draw(r, 1);
    return {
      type: "place", prompt: m("l1.place", { s: situation(kind, n, s) }), help: m("l1.place.help"),
      answer: a, traps: traps(a, [[neg(a), "sign-flip"]]), why: m(`l1.context.why.${s < 0 ? "neg" : "pos"}`, { a: val(a) }),
      show: wall(), reveal: wall([mark(a, "answer")]), verify: [same(s < 0 ? `-(${n})` : `${n}`, a)],
    };
  },
  opposite(r) {
    const a = q(r.pick([-1, 1]) * r.int(1, 9));
    const b = neg(a);
    return {
      type: "place", prompt: m("l1.opposite", { a: val(a) }), help: m("l1.opposite.help"),
      answer: b, traps: traps(b, [[a, "same-number"], [q(0), "zero-opposite"]]), why: m("l1.opposite.why", { a: val(a), b: val(b), n: val(q(Math.abs(a[0]))) }),
      show: wall([mark(a)]), reveal: wall([mark(a), mark(b, "twin")]), verify: [same(`-(${a[0]})`, b), holds(`${a[0]} + ${A(b)}`, "==", "0")],
    };
  },
  chain(r, level) {
    const a = q(r.pick([-1, 1]) * r.int(2, level === 1 ? 9 : 30));
    const depth = level === 3 ? 3 : 2;
    const b = depth === 3 ? neg(a) : a;
    const inner = a[0] < 0 ? m("expr.num", { a: val(a) }) : m("expr.num", { a: val(a) });
    return {
      type: "number", prompt: m(depth === 3 ? "l1.chain3" : "l1.chain", { a: inner }), help: m("l1.chain.help"),
      answer: b, traps: traps(b, [[neg(b), "opposite-chain"]]), why: m(depth === 3 ? "l1.chain3.why" : "l1.chain.why", { a: val(a), o: val(neg(a)), b: val(b) }),
      verify: [same(depth === 3 ? `-(-(-(${a[0]})))` : `-(-(${a[0]}))`, b)],
    };
  },
  zero(r) {
    const kind = r.pick(CTX);
    const o = (id, code) => ({ key: id, text: m(`l1.zero.${kind}.${id}`), code });
    return {
      type: "choice", prompt: m(`l1.zero.${kind}`), help: m("l1.zero.help"),
      ...choices(r, o("a"), [o("b", "zero-nothing"), o("c", "zero-least"), o("d", "zero-side")]),
      why: m("l1.zero.why"), authored: true, verify: [],
    };
  },
  claims(r) {
    const a = r.int(2, 12), b = r.int(13, 20);
    const cards = claimCards(r, [
      claim(m("l1.c.opp", { a: val(q(-a)), b: val(q(a)) }), true, "same-number", holds(`-(-${a})`, "==", `${a}`)),
      claim(m("l1.c.opp", { a: val(q(b)), b: val(q(b)) }), false, "same-number", fails(`-(${b})`, "==", `${b}`)),
      claim(m("l1.c.zero"), true, "zero-opposite", holds("-(0)", "==", "0")),
      claim(m("l1.c.int", { a: val(q(-b)) }), true, "integer-meaning"),
      claim(m("l1.c.int", { a: val(q(2 * a + 1, 2)) }), false, "integer-meaning"),
      claim(m("l1.c.left", { a: val(q(-a)) }), true, "sign-flip", holds(`-${a}`, "<", "0")),
      claim(m("l1.c.oppopp", { a: val(q(-b)) }), false, "opposite-chain", fails(`-(-(-${b}))`, "==", `${b}`)),
    ]);
    return { type: "sort", prompt: m("claims.prompt"), help: m("l1.claims.help"), cards, why: m("l1.claims.why"), verify: claimVerify(cards) };
  },
  error(r) {
    const n = r.int(3, 15);
    const kind = r.pick(["opp", "ctx"]);
    if (kind === "opp") {
      const b = q(n);
      return {
        type: "number", nil: true, prompt: m("l1.error.opp", { a: val(q(-n)) }), help: m("l1.opposite.help"),
        answer: b, traps: traps(b, [[neg(b), "same-number"]]), why: m("l1.opposite.why", { a: val(q(-n)), b: val(b), n: val(b) }),
        verify: [same(`-(-${n})`, b)],
      };
    }
    const b = q(-n);
    return {
      type: "number", nil: true, prompt: m("l1.error.ctx", { n, a: val(q(n)) }), help: m("l1.context.help"),
      answer: b, traps: traps(b, [[neg(b), "sign-flip"]]), why: m("l1.context.why.neg", { a: val(b) }), verify: [same(`-(${n})`, b)],
    };
  },
});
