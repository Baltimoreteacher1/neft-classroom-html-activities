// Expression Factory — the orders. No DOM.
//
// Every order is made from (seed, level, place, deal). A deal walks a list of
// every number choice the order family allows, so the next deal always differs.
//
//   words     (6-5) an order in words: stamp the expression
//   evaluate  (6-5) an expression and a value: stamp it with the number in, then its value
//   build     (6-5) an order in symbols: set the machines (predict one crate first)
//   identify  (6-5) a line is already built: stamp the expression it makes
//   match     (6-5) an order in words: set the machines
//   twin      (6-6, 6-8) an old line runs: build a different line equal for every x
//   streamline (6-14, 6-15) a long old line: two machines equal to it

import { evaluate, write } from "./math.js";

export const LEVELS = [
  {
    id: "word-crates",
    lesson: "6-5",
    orders: ["more", "times", "fewer", "quotient", "moreProduct", "lessQuotient", "evalPlus", "evalMinus", "evalDivide"],
  },
  {
    id: "assembly-line",
    lesson: "6-5",
    orders: ["buildPlus", "readTimes", "matchLess", "buildTwo", "readTwo", "matchTwo"],
  },
  { id: "twin-lines", lessons: ["6-6", "6-8"], lesson: "6-6", orders: ["spread", "gather", "spreadLess", "gatherLess"] },
  { id: "streamline", lessons: ["6-14", "6-15"], lesson: "6-14", orders: ["like", "spreadMore", "tidy", "takeAway"] },
];

/** The lesson a level is evidence for: the one the student came from when the level serves it. */
export const lessonOf = (level, launched) => (level.lessons?.includes(launched) ? launched : level.lesson);

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const combos = (...lists) => lists.reduce((all, list) => all.flatMap((c) => list.map((v) => [...c, v])), [[]]);
const M = (op, k) => (k === undefined ? { op } : { op, k });
const L = ["y", "m", "n", "p", "t", "k"];

/** kind -> { pick: every number choice, make(choice) -> order } */
export const FAMILIES = {
  more: {
    pick: combos(range(2, 9), L),
    make: ([a, l]) => words(l, `${a} more than ${l}`, `${a} más que ${l}`, `${l} + ${a}`, range(2, 9)),
  },
  times: {
    pick: combos(range(3, 9), L),
    make: ([a, l]) => words(l, `The product of ${a} and ${l}`, `El producto de ${a} y ${l}`, `${a}${l}`, range(2, 9)),
  },
  fewer: {
    // Half the time the letter is what is taken away: the words still say which.
    pick: combos(range(10, 16), L, [0, 1]),
    make: ([a, l, flip]) =>
      flip
        ? words(l, `${l} fewer than ${a}`, `${l} menos que ${a}`, `${a} - ${l}`, range(2, 9))
        : words(l, `${a - 8} fewer than ${l}`, `${a - 8} menos que ${l}`, `${l} - ${a - 8}`, range(9, 15)),
  },
  quotient: {
    pick: combos(range(2, 6), L),
    make: ([a, l]) =>
      words(l, `The quotient of ${l} and ${a}`, `El cociente de ${l} y ${a}`, `${l} / ${a}`, range(2, 8).map((v) => v * a)),
  },
  moreProduct: {
    pick: combos(range(2, 6), range(2, 9), L).filter(([a, b]) => a !== b),
    make: ([a, b, l]) =>
      words(l, `${b} more than the product of ${a} and ${l}`, `${b} más que el producto de ${a} y ${l}`, `${a}${l} + ${b}`, range(2, 9)),
  },
  lessQuotient: {
    pick: combos(range(2, 5), range(2, 7), L).filter(([a, b]) => a !== b),
    make: ([a, b, l]) =>
      words(
        l,
        `${b} less than the quotient of ${l} and ${a}`,
        `${b} menos que el cociente de ${l} y ${a}`,
        `${l} / ${a} - ${b}`,
        range(8, 14).map((v) => v * a),
      ),
  },
  evalPlus: {
    pick: combos(range(3, 6), range(2, 7), range(3, 9), ["n", "x"]).filter(([a, n]) => a !== n),
    make: ([a, n, b, l]) => evaluation(l, n, `${a}${l} + ${b}`, `${a} × ${n} + ${b}`, a * n + b, [a, n, b], a * (n + b)),
  },
  evalMinus: {
    pick: combos(range(4, 7), range(3, 8), range(2, 9), ["m", "y"]).filter(([a, n]) => a !== n),
    make: ([a, n, b, l]) => evaluation(l, n, `${a}${l} − ${b}`, `${a} × ${n} - ${b}`, a * n - b, [a, n, b], a * (n - b)),
  },
  evalDivide: {
    pick: combos(range(2, 5), range(3, 8), range(2, 9), ["t", "d"]).filter(([a, q]) => a !== q),
    make: ([a, q, b, l]) =>
      evaluation(l, a * q, `${b} + ${l} ÷ ${a}`, `${b} + ${a * q} / ${a}`, b + q, [b, a * q, a], (b + a * q) / a),
  },

  buildPlus: {
    pick: range(3, 9),
    make: (a) => machines("build", [M("+", a)], [1, 2, 4], { predict: a === 5 ? 6 : 5 }),
  },
  readTimes: {
    pick: range(3, 9),
    make: (a) => ({ ...machines("identify", [M("*", a)], [2, 3, 5]), ans: `${a}x` }),
  },
  matchLess: {
    pick: range(2, 7),
    make: (a) => machines("match", [M("-", a)], [8, 10, 13], { phrase: { en: `${a} less than x`, es: `${a} menos que x` } }),
  },
  buildTwo: {
    pick: combos(range(2, 5), range(2, 9)).filter(([a, b]) => a !== b),
    make: ([a, b]) => machines("build", [M("*", a), M("+", b)], [1, 2, 4], { predict: a === 3 ? 5 : 3 }),
  },
  readTwo: {
    pick: combos(range(2, 6), range(1, 9)).filter(([a, b]) => a !== b),
    make: ([a, b]) => ({ ...machines("identify", [M("*", a), M("-", b)], [6, 7, 9]), ans: `${a}x - ${b}` }),
  },
  matchTwo: {
    pick: combos(range(3, 6), range(2, 9)).filter(([a, b]) => a !== b),
    make: ([a, b]) =>
      machines("match", [M("*", a), M("-", b)], [3, 4, 6], {
        phrase: { en: `${b} less than the product of ${a} and x`, es: `${b} menos que el producto de ${a} y x` },
      }),
  },

  spread: {
    pick: combos(range(2, 5), range(2, 9)),
    make: ([k, a]) => machines("twin", [M("+", a), M("*", k)], [1, 2, 4], { alt: [M("*", k), M("+", k * a)] }),
  },
  gather: {
    pick: combos(range(2, 5), range(2, 7)),
    make: ([k, a]) => machines("twin", [M("*", k), M("+", k * a)], [1, 3, 5], { alt: [M("+", a), M("*", k)] }),
  },
  spreadLess: {
    pick: combos(range(2, 6), range(1, 6)),
    make: ([k, a]) => machines("twin", [M("-", a), M("*", k)], [7, 8, 10], { alt: [M("*", k), M("-", k * a)] }),
  },
  gatherLess: {
    pick: combos(range(2, 5), range(2, 6)),
    make: ([k, a]) => machines("twin", [M("*", k), M("-", k * a)], [7, 9, 11], { alt: [M("-", a), M("*", k)] }),
  },

  // x, then + x twice: the crate ends with three x's.
  like: {
    pick: combos(range(2, 8), range(2, 8)),
    make: ([a, b]) =>
      machines("streamline", [M("+x"), M("+", a), M("+x"), M("+", b)], [1, 3, 4], { slots: 2, alt: [M("*", 3), M("+", a + b)] }),
  },
  spreadMore: {
    pick: combos(range(2, 5), range(2, 7)),
    make: ([k, a]) =>
      machines("streamline", [M("+", a), M("*", k), M("+x")], [1, 2, 5], { slots: 2, alt: [M("*", k + 1), M("+", k * a)] }),
  },
  tidy: {
    pick: combos(range(2, 5), range(6, 12), range(2, 5)),
    make: ([k, a, b]) =>
      machines("streamline", [M("*", k), M("+", a), M("+x"), M("-", b)], [2, 3, 6], {
        slots: 2,
        alt: [M("*", k + 1), M("+", a - b)],
      }),
  },
  takeAway: {
    pick: combos(range(3, 6), range(2, 7)),
    make: ([k, a]) =>
      machines("streamline", [M("+", a), M("*", k), M("-x")], [1, 2, 4], { slots: 2, alt: [M("*", k - 1), M("+", k * a)] }),
  },
};

function words(letter, en, es, ans, values) {
  const n = values.length;
  return { kind: "words", letter, phrase: { en, es }, ans, xs: [values[0], values[Math.floor(n / 2)], values[n - 1]] };
}

function evaluation(letter, n, show, sub, value, parts, slip) {
  return { kind: "evaluate", letter, show, n, ans: sub, value, parts, slip, xs: [n] };
}

function machines(kind, target, xs, extra = {}) {
  const slots = extra.slots ?? target.length;
  return { kind, letter: "x", target, slots, xs, show: write(target), alt: target, ...extra };
}

function mix(...n) {
  let h = 0x811c9dc5;
  for (const v of n) h = Math.imul(h ^ (v | 0), 0x01000193) >>> 0;
  return (h ^ (h >>> 13)) >>> 0;
}

export function makeOrder(level, at, seed, deal) {
  const key = LEVELS[level].orders[at];
  const f = FAMILIES[key];
  const n = f.pick.length;
  const stride = n % 31 ? 31 : 37;
  const index = (mix(seed, level, at) + deal * stride) % n;
  const order = { key, deal, ...f.make(f.pick[index]) };
  if (order.predict !== undefined) order.predicted = evaluate(order.target, order.predict).n;
  return order;
}

/**
 * The plates an order offers, left to right: machines to set (or machines already
 * built, `fixed`), and plates to stamp a number or an expression on.
 */
export function platesOf(o) {
  if (o.kind === "words") return [{ id: "expr", type: "expr" }];
  if (o.kind === "evaluate") return [{ id: "sub", type: "expr" }, { id: "value", type: "number" }];
  if (o.kind === "identify")
    return [...o.target.map((_, i) => ({ id: `m${i}`, type: "fixed", slot: i })), { id: "expr", type: "expr" }];
  const list = Array.from({ length: o.slots }, (_, i) => ({ id: `m${i}`, type: "machine", slot: i }));
  if (o.predict !== undefined) list.push({ id: "predict", type: "number" });
  return list;
}

export function createWorld(level, seed, { at = 0, deal = 0, launched = "" } = {}) {
  return {
    v: 2,
    rng: seed >>> 0 || 1,
    seed: seed >>> 0,
    tick: 0,
    level,
    lesson: lessonOf(LEVELS[level], launched),
    at,
    total: LEVELS[level].orders.length,
    order: makeOrder(level, at, seed, deal),
    phase: "set", // set | run | judged | done
    t: 0,
    miss: 0,
    ok: false,
    text: [],
    line: [],
    rows: [],
    p: { x: 0, y: 0, w: 0, h: 0, face: 1 },
  };
}
