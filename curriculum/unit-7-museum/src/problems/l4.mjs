// 7-4 Compare and Order Integers and Rational Numbers.
import { abs, cmp, eq, q } from "../math/rational.mjs";
import { A, byValue, choices, claim, claimCards, claimVerify, distinct, fails, holds, lessonSet, line, m, mark, signed, styleFor, val } from "./kit.mjs";

const draw = (r, level, s) => (level === 1 ? q((s ?? r.pick([-1, -1, 1])) * r.int(1, 9)) : signed(r, [1, 2, 4, 5, 10], 0, 5, s ?? r.pick([-1, -1, 1])));
const tower = (marks) => ({ ...line(-10, 10, q(1), { label: 2, marks, snap: q(1) }) });
const styled = (r, a) => val(a, styleFor(r, a));

/** Two negatives, the first one colder: -8 then -3. */
function negatives(r, level) {
  const [a, b] = distinct(() => draw(r, level, -1), 2).sort(byValue);
  return [a, b];
}
const chain = (list) => list.slice(1).map((v, i) => holds(A(list[i]), cmp(list[i], v) < 0 ? "<" : ">", A(v)));

export default lessonSet("7-4", {
  symbol(r, level) {
    let a = draw(r, level, r.chance(0.7) ? -1 : undefined);
    let b = draw(r, level, r.chance(0.7) ? -1 : undefined);
    let as = [styleFor(r, a), styleFor(r, b)];
    if (level > 1 && r.chance(0.18)) {
      a = q(r.pick([-3, -5, -7, -9]), r.pick([2, 4]));
      b = a;
      as = r.shuffle(["dec", "mix"]);
    }
    const c = cmp(a, b);
    const bothNeg = a[0] < 0 && b[0] < 0;
    const code = c === 0 ? "equal-forms" : bothNeg ? "order-magnitude" : "sign-side";
    const o = (k, rank) => ({ key: k, rank, text: m(`sym.${k}`), code });
    const all = [o("lt", 0), o("eq", 1), o("gt", 2)];
    const ok = c < 0 ? "lt" : c > 0 ? "gt" : "eq";
    return {
      type: "choice", layout: "symbol", prompt: m("l4.symbol"), pair: [val(a, as[0]), val(b, as[1])], help: m("l4.symbol.help"),
      ...choices(r, { ...all.find((x) => x.key === ok), code: null }, all.filter((x) => x.key !== ok), { fixed: true }),
      why: m(c < 0 ? "l4.symbol.why.lt" : c > 0 ? "l4.symbol.why.gt" : "l4.symbol.why.eq", { a: val(a, as[0]), b: val(b, as[1]) }),
      reveal: tower([mark(a, "answer"), mark(b, "twin")]), verify: [holds(A(a), c < 0 ? "<" : c > 0 ? ">" : "==", A(b))],
    };
  },
  order(r, level) {
    const n = level === 1 ? 3 : level === 2 ? 4 : 5;
    const values = distinct((i) => draw(r, level, i < 2 ? -1 : undefined), n);
    const up = r.chance(0.65);
    const answer = [...values].sort((a, b) => (up ? cmp(a, b) : cmp(b, a)));
    let cards = r.shuffle(values);
    if (cards.every((v, i) => eq(v, answer[i]))) cards = [...cards].reverse();
    return {
      type: "order", prompt: m(up ? "l4.order.up" : "l4.order.down"), up, help: m("l4.order.help"), cards: cards.map((v) => styled(r, v)), answer,
      why: m("l4.order.why"), reveal: tower(answer.map((v) => mark(v, "answer"))), verify: chain(answer),
    };
  },
  context(r, level) {
    const [a, b] = negatives(r, level);
    const kind = r.pick(["temp", "elev", "money"]);
    const o = (k, x, y, code) => ({ key: `${k}${x}${y}`, text: m(`cmp.${k}`, { a: val(x, "dec"), b: val(y, "dec") }), code });
    const p = { a: val(a, "dec"), b: val(b, "dec") };
    return {
      type: "choice", prompt: m(`l4.context.${kind}`, p), help: m("l4.context.help"),
      ...choices(r, o("lt", a, b), [o("gt", a, b, "order-magnitude"), o("lt", b, a, "order-magnitude"), o("abslt", a, b, "abs-mix")]),
      why: m(`l4.context.${kind}.why`, p), reveal: tower([mark(a, "answer"), mark(b, "twin")]),
      verify: [holds(A(a), "<", A(b)), fails(`Abs${A(a)}`, "<", `Abs${A(b)}`)],
    };
  },
  extreme(r, level) {
    const list = distinct((i) => draw(r, level === 3 ? 2 : 1, i < 3 ? -1 : undefined), 4, (a, b) => !eq(a, b) && !eq(abs(a), abs(b)));
    const least = r.chance(0.5);
    const sorted = [...list].sort(byValue);
    const right = least ? sorted[0] : sorted.at(-1);
    const o = (v) => ({ key: `${v}`, text: m("opt.deg", { a: val(v, "dec") }), code: eq(v, right) ? null : "order-magnitude" });
    return {
      type: "choice", prompt: m(least ? "l4.coldest" : "l4.warmest"), help: m("l4.symbol.help"), ...choices(r, o(right), list.filter((v) => !eq(v, right)).map(o)),
      why: m(least ? "l4.coldest.why" : "l4.warmest.why", { a: val(right, "dec") }), reveal: tower(list.map((v) => mark(v, eq(v, right) ? "answer" : "given"))),
      verify: list.filter((v) => !eq(v, right)).map((v) => holds(A(right), least ? "<" : ">", A(v))),
    };
  },
  claims(r) {
    const [a, b] = [r.int(6, 15), r.int(1, 5)];
    const cards = claimCards(r, [
      claim(m("cmp.lt", { a: val(q(-a)), b: val(q(-b)) }), true, "order-magnitude", holds(`-${a}`, "<", `-${b}`)),
      claim(m("cmp.gt", { a: val(q(-a)), b: val(q(b)) }), false, "sign-side", fails(`-${a}`, ">", `${b}`)),
      claim(m("cmp.gt", { a: val(q(-b)), b: val(q(-2 * b - 1, 2)) }), true, "order-magnitude", holds(`-${b}`, ">", `-(${2 * b + 1}/2)`)),
      claim(m("cmp.lt", { a: val(q(0)), b: val(q(-a)) }), false, "sign-side", fails("0", "<", `-${a}`)),
      claim(m("l4.c.left"), true, "sign-side"),
      claim(m("l4.c.big"), false, "order-magnitude"),
    ]);
    return { type: "sort", prompt: m("claims.prompt"), help: m("l4.symbol.help"), cards, why: m("l4.claims.why"), verify: claimVerify(cards) };
  },
  error(r, level) {
    const answer = distinct(() => draw(r, level === 1 ? 1 : 2, -1), 3).sort(byValue);
    const cards = [...answer].reverse().map((v) => val(v));
    return {
      type: "order", nil: true, up: true, prompt: m("l4.error", { a: cards[0], b: cards[1], c: cards[2] }), help: m("l4.order.help"), cards, answer,
      why: m("l4.order.why"), reveal: tower(answer.map((v) => mark(v, "answer"))), verify: chain(answer),
    };
  },
});
