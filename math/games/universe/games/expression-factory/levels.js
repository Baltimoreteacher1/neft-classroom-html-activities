// Expression Factory — the orders of every level. No DOM.
//
//   pack   words -> pack a crate and write its label          (6-5)
//   eval   a packed crate and a value of x -> how many come out (6-5)
//   weigh  two loads -> always equal, or an x that tilts them  (6-6)
//   twin   a load -> the same load under a different label     (6-8)
//   fill   trays k(ax + b) -> the loose stock that fills them  (6-14)
//   share  a pile ax + b -> equal trays                        (6-14)
//   sort   a jumbled belt -> like with like, the shortest label (6-15)
//
// The first visit deals the authored orders. "New numbers" deals fresh ones from `make`,
// a pure function of the seed; every order it can deal is proven by the test.

import { CATALOG } from "./catalog.js";
import { at, gcd, parse, write, writeTrays } from "./math.js";

// ---------- one maker per kind of order ----------
const pack = (words, v, want, xs) => ({ kind: "pack", words, v, want, xs });
/** Words and the expression they ask for, kept side by side. */
export const ORDERS = {
  plain: (a, b) => pack("plain", { a, b }, write(a, b), [2, 5, 3]),
  oneMore: (b) => pack("oneMore", { b }, write(1, b), [3, 6, 2]),
  twice: (b) => pack("twice", { b }, write(2, b), [3, 5, 2]),
  more: (b, a) => pack("more", { a, b }, write(a, b), [2, 4, 3]),
  fewer: (c, a) => pack("fewer", { a, c }, write(a, -c), [3, 5, 4]),
  taste: (b, a) => pack("taste", { a, b }, write(a, b), [2, 4, 3]),
  friends: (k, b) => pack("friends", { k, b }, writeTrays(k, 1, b), [2, 4, 3]),
  party: (k, a, b) => pack("party", { k, a, b }, write(k * a, b), [2, 4, 3]),
};
const evaluate = (load, x) => ({ kind: "eval", load, x });
/** `start` puts x somewhere before the student does: the lucky value, in the third level. */
const weigh = (left, right, start = null) => ({ kind: "weigh", left, right, start });
/** form: first (the singles first) | one (x once) | trays (n equal trays) | flat (no parentheses) */
const twin = (left, form, n = 0) => ({ kind: "twin", left, form, n, xs: [3, 1, 5] });
const fill = (k, a, b, turned = false) => ({ kind: "fill", k, a, b, sign: turned ? `${k}(${b} + ${write(a, 0)})` : writeTrays(k, a, b) });
/** n: that many trays; 0: as many equal trays as the pile allows. */
const share = (a, b, n = 0) => ({ kind: "share", a, b, n, sign: write(a, b) });
const sort = (load) => ({ kind: "sort", load, xs: [2, 4, 3] });

// ---------- the authored orders ----------
const AUTHORED = {
  "word-crates": [ORDERS.plain(2, 3), ORDERS.oneMore(5), ORDERS.twice(4), ORDERS.fewer(2, 3)],
  "assembly-line": [evaluate("3x + 2", 4), evaluate("4x − 3", 5), evaluate("2(x + 3)", 6), evaluate("5 + 2x", 7)],
  "order-traps": [ORDERS.taste(5, 3), ORDERS.friends(3, 2), ORDERS.fewer(6, 4), ORDERS.party(3, 2, 4)],
  "twin-lines": [weigh("x + x + 3", "2x + 3"), weigh("2x + 4", "4x + 2"), weigh("5 + 3x", "2x + 5 + x")],
  "tray-trucks": [weigh("2(x + 3)", "2x + 6"), weigh("3(x + 2)", "3x + 2"), weigh("2(2x + 1)", "3x + 2 + x")],
  "lucky-x": [weigh("x + 6", "4x", 2), weigh("2x + 3x", "5x", 4), weigh("3x + 4", "5x", 2), weigh("2(x + 4)", "3x + 5", 3)],
  "same-load": [twin("x + 4", "first"), twin("x + x + x + 2", "one"), twin("2x + 5 + x", "one"), twin("4 + x + 3 + x", "first")],
  "tray-labels": [twin("3(x + 2)", "flat"), twin("2x + 8", "trays", 2), twin("2(3x + 1)", "flat"), twin("6x + 9", "trays", 3)],
  "swap-trap": [twin("3x + 5", "first"), twin("2(x + 4)", "first"), twin("4x + 2 + x", "first")],
  streamline: [fill(2, 1, 3), fill(3, 1, 2), fill(4, 2, 1)],
  "share-trays": [share(3, 6, 3), share(4, 10, 2), share(6, 9)],
  "last-tray": [fill(5, 1, 1), fill(3, 2, 4, true), share(4, 4), share(8, 12)],
  "jumbled-belt": [sort("x + 3 + x + 2"), sort("2x + 5 + 3x − 2"), sort("4x + 6 − x + 1")],
  "pour-and-sort": [sort("2(x + 3) + x"), sort("4 + 3(x + 1)"), sort("2(2x + 1) + x + 3")],
  "never-merge": [sort("4x + 3 + 2x"), sort("x + 6 + x − 4"), sort("5x − x + 2"), sort("3x + 2(x + 2) − 1")],
};

// ---------- fresh numbers ----------
/** @typedef {(lo: number, hi: number, not?: number[]) => number} Draw */
/** @type {Record<string, (n: Draw) => any[]>} */
export const MAKE = {
  "word-crates": (n) => [ORDERS.plain(n(2, 4), n(2, 7)), ORDERS.oneMore(n(3, 9)), n(0, 1) ? ORDERS.twice(n(3, 9)) : ORDERS.more(n(5, 9), n(3, 4)), ORDERS.fewer(n(2, 4), n(2, 4))],
  "assembly-line": (n) => [evaluate(write(n(2, 5), n(2, 9)), n(3, 7)), evaluate(write(n(3, 5), -n(2, 6)), n(3, 7)), evaluate(writeTrays(n(2, 4), 1, n(2, 5)), n(3, 6)), evaluate(`${n(4, 9)} + ${n(2, 4)}x`, n(4, 8))],
  "order-traps": (n) => {
    const a = n(2, 4);
    const k = n(2, 4);
    return [ORDERS.taste(n(5, 8), a), ORDERS.friends(k, n(2, 3)), ORDERS.fewer(n(5, 6), n(3, 4)), ORDERS.party(n(2, 3), 2, n(3, 6))];
  },
  "twin-lines": (n) => {
    const b = n(2, 6);
    const a = n(2, 4);
    const c = n(1, 5, [a]);
    const d = n(2, 7);
    const e = n(1, 2);
    const f = n(1, 2);
    return [weigh(`x + ${b} + x`, `2x + ${b}`), weigh(write(a, c), write(c, a)), weigh(`${d} + ${write(e + f, 0)}`, `${write(e, 0)} + ${d} + ${write(f, 0)}`)];
  },
  "tray-trucks": (n) => {
    const [k, b, q, c] = [n(2, 3), n(2, 4), n(2, 4), n(2, 3)];
    const [r, d] = [n(2, 3), n(1, 2)];
    return [weigh(writeTrays(k, 1, b), write(k, k * b)), weigh(writeTrays(q, 1, c), write(q, c)), weigh(writeTrays(r, 2, d), `${write(2 * r - 1, 0)} + ${r * d} + x`)];
  },
  "lucky-x": (n) => {
    // Equal at x = m only: a·m + b = c·m, so b = (c − a)·m.
    const lucky = (m) => {
      const [a, up] = [n(1, 3), n(1, 2)];
      return weigh(write(a, up * m), write(a + up, 0), m);
    };
    const [p, r, first] = [n(1, 3), n(2, 3), n(2, 4)];
    const [m, b] = [n(2, 3), n(3, 5)];
    return [lucky(first), weigh(`${write(p, 0)} + ${write(r, 0)}`, write(p + r, 0), n(2, 5)), lucky(n(2, 4, [first])), weigh(writeTrays(2, 1, b), write(3, 2 * b - m), m)];
  },
  "same-load": (n) => {
    const [b, c, d, e, f] = [n(3, 9), n(2, 6), n(2, 6), n(1, 4), n(1, 4)];
    return [twin(`x + ${b}`, "first"), twin(`x + x + ${c} + x`, "one"), twin(`${write(n(2, 3), 0)} + ${d} + x`, "one"), twin(`${e} + x + ${f} + x`, "first")];
  },
  "tray-labels": (n) => {
    const [k, b, q, c] = [n(2, 4), n(2, 3), n(2, 4), n(2, 4)];
    const p = n(2, 3);
    return [twin(writeTrays(k, 1, b), "flat"), twin(write(q, q * c), "trays", q), twin(writeTrays(2, n(2, 4), n(1, 5)), "flat"), twin(write(2 * p, 3 * p), "trays", p)];
  },
  "swap-trap": (n) => {
    const a = n(2, 4);
    const b = n(3, 7, [a]);
    const [k, c] = [n(2, 3), n(2, 4)];
    const d = n(2, 6);
    return [twin(write(a, b), "first"), twin(writeTrays(k, 1, c), "first"), twin(`${write(n(2, 5), 0)} + ${d} + x`, "first")];
  },
  streamline: (n) => [fill(2, 1, n(2, 5)), fill(3, 1, n(2, 4)), fill(n(3, 4), 2, n(1, 2))],
  "share-trays": (n) => {
    const [k, b, c] = [n(2, 4), n(2, 4), n(1, 2)];
    const g = n(2, 3);
    return [share(k, k * b, k), share(4, 4 + 4 * c + 2, 2), share(2 * g, 3 * g)];
  },
  "last-tray": (n) => {
    const [k, g, m] = [n(3, 6), n(3, 5), n(2, 3)];
    return [fill(k, 1, 1), fill(n(2, 3), 2, n(3, 5), true), share(g, g), share(2 * 2 * m, 4 * (m === 2 ? n(1, 2) * 2 - 1 : n(1, 2)))];
  },
  "jumbled-belt": (n) => {
    const c = n(4, 7);
    return [sort(`x + ${n(2, 5)} + ${write(n(1, 2), 0)} + ${n(1, 4)}`), sort(`${write(n(2, 3), 0)} + ${c} + ${write(n(1, 3), 0)} − ${n(1, 3)}`), sort(`${write(n(3, 5), 0)} + ${n(3, 6)} − x + ${n(1, 3)}`)];
  },
  "pour-and-sort": (n) => [sort(`${writeTrays(2, 1, n(2, 4))} + ${write(n(1, 3), 0)}`), sort(`${n(2, 5)} + ${writeTrays(3, 1, n(1, 2))}`), sort(`${writeTrays(2, 2, n(1, 2))} + x + ${n(2, 5)}`)],
  "never-merge": (n) => [
    sort(`${write(n(2, 4), 0)} + ${n(3, 6)} + ${write(n(2, 3), 0)}`),
    sort(`x + ${n(5, 8)} + x − ${n(2, 4)}`),
    sort(`${write(n(3, 5), 0)} − x + ${n(2, 5)}`),
    sort(`${write(n(1, 3), 0)} + ${writeTrays(2, 1, n(2, 3))} − ${n(1, 3)}`),
  ],
};

export const LEVELS = CATALOG.map(({ id, lesson }) => ({ id, lesson, rounds: AUTHORED[id] }));

/** A small seeded generator (mulberry32) that never touches the world's own. */
function dealer(seed) {
  let s = seed >>> 0;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return (lo, hi, not = []) => {
    let v;
    do v = lo + Math.floor(next() * (hi - lo + 1));
    while (not.includes(v));
    return v;
  };
}

/** The orders of a level: run 0 is authored, every other run is dealt from the seed. */
export function roundsOf(index, seed, run = 0) {
  const L = LEVELS[index];
  if (!run) return structuredClone(L.rounds);
  return MAKE[L.id](dealer(seed * 31 + run * 7919 + index * 101));
}

/** Which things stand on the shelf. The same ones for a whole level, so the shelf gives nothing away. */
const SHELF = {
  "word-crates": ["box", "one", "cup"],
  "order-traps": ["box", "one", "cup", "tray"],
  "same-load": ["box", "one", "tray"],
  "tray-labels": ["box", "one", "tray"],
  "swap-trap": ["box", "one", "tray"],
  streamline: ["box", "one"],
  "share-trays": ["box", "one", "tray"],
  "last-tray": ["box", "one", "tray"],
};
export const shelfOf = (w) => SHELF[LEVELS[w.level].id] || NONE;
const NONE = [];

/** The loads on a belt or a truck as they are written: one group per term. */
export const groupsOf = (text) => parse(text).terms.map((p) => (p.br ? { k: p.br.k, a: p.br.a, b: p.br.b } : { k: 1, a: p.a, b: p.b }));

export function createWorld(index, seed, run = 0) {
  const w = {
    rng: seed >>> 0 || 1,
    tick: 0,
    level: index,
    rounds: roundsOf(index, seed, run),
    at: 0,
    solved: 0,
    over: 0,
  };
  enter(w);
  return w;
}

/** Set the room for the round `w.at`. */
export function enter(w) {
  const r = w.rounds[w.at];
  w.phase = "set"; // set | show | judged
  w.cart = { k: 1, a: 0, b: 0, c: 0 };
  w.groups = r.kind === "sort" ? groupsOf(r.load) : [];
  w.x = r.kind === "weigh" ? r.start : null;
  w.n = null;
  w.sel = 0;
  w.hold = 0;
  w.misses = 0;
  w.label = "";
  w.res = null;
  w.t = 0;
}

/** Everything a load can be asked: its value, and the greatest number of equal trays. */
export { at, gcd, parse };
