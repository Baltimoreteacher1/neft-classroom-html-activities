// 7-2 Represent Rational Numbers and Their Opposites on the Number Line.
import { abs, neg, q } from "../math/rational.mjs";
import { A, choices, holds, lessonSet, line, m, mark, same, signed, styleFor, traps, val } from "./kit.mjs";

const DENS = { 1: [2, 10], 2: [2, 3, 4, 5, 10], 3: [3, 4, 5, 10] };

/** Tenths get a two-unit window so every tick stays a finger-width apart. Other denominators show -3 to 3. */
export function windowFor(a, marks = []) {
  const d = a[1];
  if (d !== 10) return line(-3, 3, q(1, d === 1 ? 2 : d), { marks });
  const lo = Math.floor(a[0] / d);
  const start = Math.max(-3, Math.min(1, a[0] < 0 ? lo - 1 : lo));
  return line(start, start + 2, q(1, 10), { marks });
}
const draw = (r, level, s) => signed(r, DENS[level], 0, 2, s);
const deeper = (r, level) => signed(r, DENS[level], 1, 2, -1);

/** The spot a student reaches by counting the fraction part back toward zero: -1 3/4 marked at -1 + 3/4. */
export function towardZero(a) {
  const whole = Math.trunc(a[0] / a[1]);
  return q(2 * whole * a[1] - a[0], a[1]);
}
const spotTraps = (a) => traps(a, [[neg(a), "sign-flip"], [towardZero(a), "toward-zero"], [q(a[0] + 1, a[1]), "tick-count"], [q(a[0] - 1, a[1]), "tick-count"]]);
const parts = (a) => ({ a: val(a, "mix"), d: a[1], lo: val(q(Math.floor(a[0] / a[1]))), hi: val(q(Math.ceil(a[0] / a[1]))) });

export default lessonSet("7-2", {
  place(r, level) {
    const a = draw(r, level);
    return {
      type: "place", prompt: m("l2.place", { a: val(a, styleFor(r, a)) }), help: m("l2.place.help"), answer: a, traps: spotTraps(a),
      why: m("l2.place.why", parts(a)), show: windowFor(a), reveal: windowFor(a, [mark(a, "answer")]),
      verify: [holds(A(a), ">", A(parts(a).lo.q)), holds(A(a), "<", A(parts(a).hi.q))],
    };
  },
  read(r, level) {
    const a = draw(r, level);
    const ticks = Math.abs(a[0]);
    return {
      type: "number", prompt: m("l2.read"), help: m("l2.read.help"), answer: a, traps: spotTraps(a), why: m("l2.place.why", parts(a)),
      show: windowFor(a, [mark(a, "target")]), reveal: windowFor(a, [mark(a, "answer")]), verify: [same(`${a[0] < 0 ? "-" : ""}${ticks}*(1/${a[1]})`, a)],
    };
  },
  between(r, level) {
    const a = deeper(r, level);
    const lo = Math.floor(a[0] / a[1]);
    const o = (x, code) => ({ key: x, text: m("opt.between", { a: val(q(x)), b: val(q(x + 1)) }), code });
    return {
      type: "choice", prompt: m("l2.between", { a: val(a, styleFor(r, a)) }), help: m("l2.between.help"),
      ...choices(r, o(lo), [o(lo + 1, "toward-zero"), o(-lo - 1, "sign-flip"), o(lo - 1, "tick-count")]),
      why: m("l2.between.why", parts(a)), reveal: windowFor(a, [mark(a, "answer")]), verify: [holds(`${lo}`, "<", A(a)), holds(A(a), "<", `${lo + 1}`)],
    };
  },
  equal(r, level) {
    const d = r.pick(level === 1 ? [2, 10] : [2, 4, 5, 10]);
    const k = r.pick([1, 3, 7, 9].filter((x) => x < d || d < 4).filter((x) => x % d).slice(0, d === 2 ? 2 : 4));
    const a = q(-k, d);
    const places = 10 ** String(d).length;
    const digits = q(-(k * places + d), places);
    const squash = q(-Number(`${k}${d}`), 10 ** `${k}${d}`.length);
    const o = (v, code) => ({ key: `${v}`, text: m("expr.num", { a: val(v, "dec") }), code });
    return {
      type: "choice", prompt: m("l2.equal", { a: val(a, "frac") }), help: m("l2.equal.help"),
      ...choices(r, o(a), [o(neg(a), "sign-flip"), o(digits, "fraction-digits"), o(squash, "fraction-digits")]),
      why: m("l2.equal.why", { a: val(a, "frac"), b: val(a, "dec"), n: val(q(k)), d, m: val(abs(a), "dec") }), reveal: windowFor(a, [mark(a, "answer")]), verify: [same(`-(${k}/${d})`, a)],
    };
  },
  opposite(r, level) {
    const a = draw(r, level);
    const b = neg(a);
    const span = a[1] === 10 ? line(-1, 1, q(1, 10)) : line(-3, 3, q(1, a[1]));
    const given = a[1] === 10 ? q(a[0] % 10 || 5, 10) : a;
    const ans = a[1] === 10 ? neg(given) : b;
    const tick = a[1] === 10 ? { ...span, tick: q(1, 10), snap: q(1, 10) } : span;
    return {
      type: "place", prompt: m("l2.opposite", { a: val(given, styleFor(r, given)) }), help: m("l1.opposite.help"), answer: ans,
      traps: traps(ans, [[given, "same-number"], [q(0), "zero-opposite"], [towardZero(ans), "toward-zero"]]),
      why: m("l1.opposite.why", { a: val(given), b: val(ans), n: val(abs(given)) }),
      show: { ...tick, marks: [mark(given)] }, reveal: { ...tick, marks: [mark(given), mark(ans, "twin")] }, verify: [same(`-${A(given)}`, ans)],
    };
  },
  error(r, level) {
    const a = deeper(r, level === 1 ? 1 : 2);
    const nil = towardZero(a);
    return {
      type: "place", nil: true, prompt: m("l2.error", { a: val(a, "mix") }), help: m("l2.error.help"), answer: a,
      traps: traps(a, [[nil, "toward-zero"], [neg(a), "sign-flip"], [q(a[0] + 1, a[1]), "tick-count"], [q(a[0] - 1, a[1]), "tick-count"]]),
      why: m("l2.place.why", parts(a)),
      show: line(-3, 3, q(1, a[1]), { marks: [mark(nil, "ghost", m("nil.mark"))] }), reveal: line(-3, 3, q(1, a[1]), { marks: [mark(nil, "ghost", m("nil.mark")), mark(a, "answer")] }),
      verify: [holds(A(a), "<", `${Math.ceil(a[0] / a[1])}`)],
    };
  },
});
