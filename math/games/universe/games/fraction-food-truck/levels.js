// Fraction Food Truck — the kitchens, their orders, and fresh numbers for all of them. No DOM.
//
// Each level is a line of three or four customers. A slot names the kind of order that
// comes next, and pool() lists every order of that kind that is solvable, on grade and
// gives nothing away. Numbers come from the student's own device, the first order of a
// level is a gentle one, and no order comes twice in a level while the pool has others.
// A missed order is lost: the next customer in that slot has new numbers, and then two
// right orders in a row close the slot. So "too many, too few" is worth nothing, and
// working it out costs one more order at most.

import { makeBody } from "../../runtime/physics.js";
import { rand } from "../../runtime/sim.js";
import { CATALOG } from "./catalog.js";
import { add, div, eq, F, floor, isZero, lcm, mul, portions, sub, text, val } from "./math.js";
import { answers, inVessel, secrets } from "./orders.js";
import { cookNote, hint, numbers, ticket } from "./words.js";

export const FLOOR = 520;
export const STATIONS = { pantry: 360, serve: 640 };

// From the smallest ladle up. A 1/n ladle empties any whole pot, so most racks have none.
const RACK = [F(1, 6), F(1, 4), F(1, 3), F(2, 5), F(1, 2), F(3, 5), F(2, 3), F(3, 4), F(4, 5), F(5, 6)];

const LINES = {
  "soup-station": ["soup", "count", "count", "share", "count"],
  "ladle-rack": ["soup", "ladle", "ladleLeast", "ladleMost"],
  "half-served": ["soup", "more", "more", "more"],
  "pizza-line": ["pizza", "pizza", "pizza", "pizzaShare", "pizza"],
  "party-platter": ["pizza", "mix", "mixSame", "mixBig"],
  "flipped-card": ["pizza", "note", "note", "note"],
  "first-cup": ["lemon", "one", "one", "one"],
  "fill-the-cooler": ["lemon", "whole", "whole", "whole"],
  "cook-counts": ["lemon", "checkWrong", "checkBoth", "checkBoth"],
  "small-scoop": ["sauce", "scoops", "scoops", "scoops"],
  "drawn-order": ["sauce", "model", "model", "model"],
  "too-many-jars": ["sauce", "rescue", "rescue", "rescue"],
  catering: ["cake", "full", "full", "cakeShare"],
  "one-more-tin": ["cake", "top", "top", "top"],
  "which-comes-first": ["cake", "setup", "setup", "setup"],
};

export const LEVELS = CATALOG.map(({ id, lesson, extra }) => {
  const [food, ...slots] = LINES[id];
  return { id, lesson, extra, food, slots };
});

/* ---------- every order there is ---------- */
/** Reduced fractions from lo to hi with these denominators. */
function amounts(dens, lo, hi) {
  const out = [];
  for (const d of dens) for (let n = 1; n / d <= hi; n++) if (n / d >= lo && F(n, d).d === d) out.push(F(n, d));
  return out;
}
const wholes = (lo, hi) => amounts([1], lo, hi);
const PART = () => amounts([2, 3, 4, 5, 6, 8], 0.1, 0.9);
const MIXED = (dens, hi) => amounts(dens, 1.1, hi);
const each = (xs, ys, make) => xs.flatMap((x) => ys.flatMap((y) => make(x, y) || []));
const fits = (t, p, lo, hi) => {
  const q = div(t, p);
  return q.d === 1 && q.n >= lo && q.n <= hi ? q.n : 0;
};
const fourOf = (xs) => {
  const out = [];
  for (let m = 0; m < 1 << xs.length; m++) {
    const s = xs.filter((_, i) => m & (1 << i));
    if (s.length === 4) out.push(s);
  }
  return out;
};
const counts = (ts, ps, lo, hi) => each(ts, ps, (total, portion) => fits(total, portion, lo, hi) && { kind: "count", total, portion });
const shares = (ts, ns) =>
  each(ts, ns, (total, plates) => {
    const e = div(total, F(plates));
    return e.d <= 12 && val(e) >= 0.12 && { kind: "share", total, plates };
  });
const unevens = (kind, dens, hi) =>
  each([...wholes(2, hi), ...MIXED(dens, hi)], amounts([2, 3, 4, 5, 6], 0.3, 0.9), (total, portion) => {
    const { whole, left } = portions(total, portion);
    return whole >= 2 && whole <= 9 && !isZero(left) && lcm(total.d, portion.d) <= 12 && { kind, total, portion };
  });
const ladles = (wish) =>
  each(wholes(1, 12), fourOf(RACK), (total, rack) => {
    const all = answers({ kind: "ladle", total, rack }).map((a) => a.count.n);
    if (all.length < 2 || all.length > 3 || all.length === 4) return null;
    if (!wish) return { kind: "ladle", total, rack };
    // The wish rules out at least one ladle that would empty the pot, and leaves one or more.
    return [4, 5, 7, 9, 10]
      .filter((k) => {
        const ok = all.filter((c) => (wish === "least" ? c >= k : c <= k)).length;
        return ok > 0 && ok < all.length && !all.includes(k);
      })
      .map((k) => ({ kind: "ladle", total, rack, wish, k }));
  });
const mixes = (wish) =>
  each([...wholes(2, 4), ...MIXED([2, 3, 4, 8], 4)], amounts([2, 3, 4], 0.3, 0.8), (total, portion) =>
    amounts([4, 6, 8], 0.12, 0.4).flatMap((small) => {
      if (lcm(portion.d, small.d) > 8 || val(small) > val(portion) * 0.6 || lcm(total.d, lcm(portion.d, small.d)) > 8) return [];
      const o = { kind: "mix", total, portion, small };
      const all = answers(o);
      if (all.some((a) => a.big.n + a.small.n > 14)) return [];
      if (!wish) return all.length >= 2 && all.length <= 4 ? o : [];
      if (all.length < 2) return [];
      if (wish === "same") return all.some((a) => eq(a.big, a.small)) ? { ...o, wish } : [];
      return all.map((a) => ({ ...o, wish, k: a.big.n })).filter((x) => x.k > 1);
    }),
  );

const POOLS = {
  count: () => counts(wholes(1, 12), amounts([2, 3, 4, 5, 6, 7], 0.2, 0.9), 3, 16),
  share: () => shares(amounts([2, 3, 4, 5], 0.4, 0.9), [2, 3, 4, 5, 6]),
  ladle: () => ladles(),
  ladleLeast: () => ladles("least"),
  ladleMost: () => ladles("most"),
  more: () =>
    each(wholes(2, 5), [3, 4, 5, 6, 7, 8], (total, d) => {
      const had = Math.max(1, floor(F(total.n, d)));
      return total.n * d <= 16 && total.n % d && { kind: "more", total, portion: F(1, d), had };
    }),
  pizza: () => counts(MIXED([2, 3, 4], 4), PART(), 2, 12),
  pizzaShare: () => shares(MIXED([2, 3, 4], 4), [2, 3, 4, 5, 6]),
  mix: () => mixes(),
  mixSame: () => mixes("same"),
  mixBig: () => mixes("big"),
  note: () =>
    each(amounts([2, 3, 4, 5, 6], 0.5, 5), PART(), (total, portion) => !eq(div(F(1), total), portion) && total.d !== portion.d && fits(total, portion, 2, 12) && { kind: "note", total, portion }),
  one: () => each(wholes(2, 10), amounts([3, 4, 5, 6, 7], 0.2, 0.9), (total, portion) => portion.n > 1 && fits(total, portion, 3, 16) && { kind: "one", total, portion }),
  whole: () => each(wholes(2, 15), amounts([3, 4, 5, 6], 0.1, 0.9), (total, portion) => fits(total, portion, 3, 24) && { kind: "whole", total, portion }),
  checkWrong: () =>
    each(wholes(2, 12), amounts([3, 4, 5, 6], 0.4, 0.9), (total, portion) => {
      const cook = floor(mul(total, portion));
      return portion.n > 1 && fits(total, portion, 3, 16) && cook > 0 && { kind: "check", total, portion, cook };
    }),
  // Two ways to go wrong: multiplied by the serving, or only by its bottom number.
  checkBoth: () => [
    ...POOLS.checkWrong(),
    ...each([...wholes(2, 6), ...MIXED([2, 3, 4, 5], 5)], amounts([3, 4, 5, 6, 8], 0.3, 0.9), (total, portion) => {
      const cook = mul(total, F(portion.d));
      return portion.n > 1 && cook.d === 1 && cook.n <= 16 && fits(total, portion, 2, 12) && { kind: "check", total, portion, cook: cook.n, way: "bottom" };
    }),
  ],
  scoops: () =>
    each(MIXED([2, 3, 4, 5, 6], 5), amounts([2, 3, 4, 5, 6], 0.3, 2.6), (total, portion) => {
      const d = lcm(total.d, portion.d);
      return d <= 6 && total.n * (d / total.d) <= 16 && fits(total, portion, 2, 8) && { kind: "scoops", total, portion, scoop: F(1, d) };
    }),
  model: () =>
    each(MIXED([2, 3, 4], 5), [2, 3, 4, 5, 6], (total, plates) => {
      const e = div(total, F(plates));
      return e.d <= 8 && val(e) >= 0.3 && val(e) < 2 && { kind: "model", total, plates };
    }),
  rescue: () =>
    each(MIXED([2, 3, 4, 5, 6, 8], 13), MIXED([2, 3, 4, 5, 6, 8], 6), (total, portion) => {
      const [a, b] = [floor(total), floor(portion)];
      const x = sub(total, F(a));
      const y = sub(portion, F(b));
      if (isZero(x) || isZero(y) || !fits(total, portion, 2, 8)) return null;
      const sum = add(F(a, b), div(x, y));
      const cook = floor(sum);
      return sum.d === 1 && cook > div(total, portion).n && cook <= 12 && div(total, F(cook)).d <= 10 && { kind: "rescue", total, portion, cook };
    }),
  full: () => unevens("full", [2, 3, 4], 6),
  cakeShare: () => shares(MIXED([2, 3, 4], 5), [2, 3, 4, 5, 6]),
  top: () => unevens("top", [2, 3, 4], 5),
  setup: () =>
    each([...amounts([2, 3, 4, 5, 6], 0.4, 0.9), ...MIXED([2, 3, 4, 5, 6], 4.5)], PART(), (total, portion) =>
      total.d !== portion.d && !eq(mul(total, total), portion) && fits(total, portion, 2, 12) ? [{ kind: "setup", total, portion }, { kind: "setup", total, portion, flip: 1 }] : null,
    ),
};

const whole = (s) => (s.match(/\d+/g) || []).map(Number);
/**
 * No ticket, cook's card or hint for this order says, or happens to equal, what must be
 * worked out. The second hint is held to more: no number in it, not even the top or the
 * bottom of a fraction, is a count the student has to find.
 */
export function givesNothingAway(o, food) {
  const hidden = secrets(o);
  // Two sizes, no wish: the hint puts one big slice down, so what then finishes it is hidden.
  const mixed = o.kind === "mix" ? answers(o).filter((a) => o.wish || a.big.n === 1).map((a) => a.small) : [];
  const counts = [...hidden, ...mixed].filter((x) => x.d === 1).map((x) => x.n);
  for (const lang of ["en", "es"]) {
    const lines = [...ticket(o, food, lang), ...(cookNote(o, food, lang) || []), hint(o, 1, food, lang), hint(o, 2, food, lang)];
    if (o.kind === "ladle") lines.push(...o.rack.map((x) => text(x)));
    if (lines.some((l) => numbers(l).some((x) => hidden.some((h) => eq(h, x))))) return false;
    if (whole(hint(o, 2, food, lang)).some((n) => counts.includes(n))) return false;
  }
  return !isZero(inVessel(o));
}

const made = new Map();
/** Every fresh order for a slot. */
export function pool(name, food) {
  let all = made.get(name);
  if (!all) made.set(name, (all = POOLS[name]().filter((o) => givesNothingAway(o, food))));
  return all;
}

/** What two orders can have in common that a guess could live on: the answer, and how it is made. */
function traits(o) {
  const a = answers(o);
  if (o.kind === "ladle") return a.map((x) => `${text(x.ladle)} ${x.count.n}`).concat(`t${text(o.total)}`);
  const last = Object.values(a.at(-1));
  const out = [`a${text(last.at(-1))}`];
  if (o.kind === "mix") out[0] = `a${last.map((x) => text(x))}`;
  // "Double the bottom number" is right whenever the total is twice the top number.
  if (["count", "whole", "note", "setup"].includes(o.kind)) out.push(`k${text(div(last.at(-1), F(o.portion.d)))}`);
  return out;
}
/** The numbers of an order, whatever else it asks: what a student would recognise. */
export const same = (o) => [o.total, o.portion || o.plates, o.small, ...(o.rack || [])].filter(Boolean).map((x) => (x.d ? `${x.n}/${x.d}` : x)).join(" ");

/**
 * With 1/4 of something in each serving, "the total times 4" is right without a thought
 * for the top number. The lessons need such orders, but only one in six is one.
 */
const UNIT = 1 / 6;
const isUnit = (o) => (o.kind === "ladle" ? o.rack.some((x) => x.n === 1) : ["count", "note", "setup", "whole"].includes(o.kind) && o.portion.n === 1);
/** Small numbers to start with. */
const gentle = (o) => {
  const last = Object.values(answers(o)[0]).at(-1);
  const most = o.kind === "whole" ? [15, 24] : [9, 15];
  return val(o.total) <= most[0] && last.n <= most[1] && [o.total, o.portion, o.small].every((x) => !x || x.d <= 5);
};

const chances = new Map();
/** Chances that make every trait about as likely as the next, so none of them is a good guess. */
function weigh(list) {
  const w = list.map(() => 1);
  const kinds = list.map(traits);
  for (let round = 0; round < 40; round++) {
    const mass = {};
    kinds.forEach((ks, i) => {
      for (const k of ks) mass[k] = (mass[k] || 0) + w[i];
    });
    kinds.forEach((ks, i) => {
      w[i] = Math.min(6, Math.max(0.1, w[i] / Math.max(...ks.map((k) => mass[k])) ** 0.4));
    });
    const mean = w.reduce((x, y) => x + y, 0) / w.length;
    for (let i = 0; i < w.length; i++) w[i] /= mean;
  }
  list.forEach((o, i) => {
    chances.set(o, w[i]);
  });
}

/** One new order for slot i of level `index`, from the world's own dice. */
export function fresh(w, index, i, easy) {
  const L = LEVELS[index];
  // A level saved before orders were remembered starts to remember now.
  w.used ||= w.orders.map(same);
  const all = pool(L.slots[i], L.food);
  const unused = (o) => !w.used.includes(same(o));
  let from = all.filter(unused);
  if (!from.length) {
    // Every order there is has been here today: still not the latest one, nor one in the line.
    w.used = w.orders.slice(i).map(same);
    from = all.filter(unused);
  }
  const want = rand(w) < UNIT;
  const kind = from.filter((o) => isUnit(o) === want);
  if (kind.length) from = kind;
  if (easy) {
    const soft = from.filter(gentle);
    // Enough of them that neighbours do not all start with the same one.
    if (soft.length > 5) from = soft;
  }
  if (!chances.has(all[0])) for (const unit of [true, false]) weigh(all.filter((o) => isUnit(o) === unit));
  const chance = from.map((o) => chances.get(o));
  let x = rand(w) * chance.reduce((a, b) => a + b, 0);
  const o = from[Math.max(0, chance.findIndex((c) => (x -= c) < 0))];
  w.used.push(same(o));
  return JSON.parse(JSON.stringify(o));
}

/** `run` seeds the line of customers: the same run is always the same line. */
export function createWorld(index, _seed, run = 1) {
  const L = LEVELS[index];
  const w = {
    rng: (Math.imul(run, 2654435761) ^ (index * 7919 + 17)) >>> 0 || 1,
    tick: 0,
    level: index,
    run,
    food: L.food,
    w: 1200,
    h: 620,
    p: makeBody(470, FLOOR - 40),
    solids: [
      { x: 0, y: FLOOR, w: 1200, h: 200, kind: "floor" },
      { x: 0, y: 0, w: 20, h: FLOOR, kind: "wall" },
      { x: 1180, y: 0, w: 20, h: FLOOR, kind: "wall" },
    ],
    orders: [],
    /** Every order that has been on a ticket in this level: none comes back. */
    used: [],
    current: 0,
    /** Right orders in a row that close this slot: 1, or 2 after a miss. */
    need: 1,
    /** Misses since this slot was last closed: they open the help. */
    misses: 0,
    /** The order on the ticket has been missed: the next customer brings another. */
    lost: 0,
    /** Goes up with every new ticket, so the picture can drop it in. */
    slip: 0,
    serving: null,
    last: null,
    /** Ticks since the last order was served; the level ends when the street has had its cheer. */
    bow: 0,
    done: 0,
  };
  for (let i = 0; i < L.slots.length; i++) w.orders.push(fresh(w, index, i, i === 0));
  return w;
}
