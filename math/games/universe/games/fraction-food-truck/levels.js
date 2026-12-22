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

const RACK = [F(1, 6), F(1, 4), F(1, 3), F(1, 2), F(2, 3), F(3, 4)];

const LINES = {
  "soup-station": ["soup", "count", "count", "share", "count"],
  "ladle-rack": ["soup", "ladle", "ladleLeast", "ladleMost"],
  "half-served": ["soup", "more", "more", "more"],
  "pizza-line": ["pizza", "pizza", "pizza", "pizzaShare", "pizza"],
  "party-platter": ["pizza", "mix", "mixSame", "mixBig"],
  "flipped-card": ["pizza", "note", "note", "note"],
  "first-cup": ["lemon", "one", "one", "one"],
  "fill-the-cooler": ["lemon", "wholeUnit", "whole", "whole"],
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
  each(wholes(1, 6), fourOf(RACK), (total, rack) => {
    const all = answers({ kind: "ladle", total, rack }).map((a) => a.count.n);
    if (all.length < 2 || all.length > 3 || Math.max(...all) > 12) return null;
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
  count: () => counts(wholes(1, 9), amounts([2, 3, 4, 5, 6], 0.2, 0.9), 3, 12),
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
  wholeUnit: () => each(wholes(2, 6), amounts([3, 4, 5, 6], 0.1, 0.4), (total, portion) => portion.n === 1 && total.n * portion.d <= 24 && { kind: "whole", total, portion }),
  whole: () => each(wholes(2, 15), amounts([3, 4, 5, 6], 0.4, 0.9), (total, portion) => portion.n > 1 && fits(total, portion, 3, 24) && { kind: "whole", total, portion }),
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
  for (const lang of ["en", "es"]) {
    const lines = [...ticket(o, food, lang), ...(cookNote(o, food, lang) || []), hint(o, 1, food, lang), hint(o, 2, food, lang)];
    if (o.kind === "ladle") lines.push(...o.rack.map((x) => text(x)));
    if (lines.some((l) => numbers(l).some((x) => hidden.some((h) => eq(h, x))))) return false;
    if (whole(hint(o, 2, food, lang)).some((n) => hidden.some((h) => h.d === 1 && h.n === n))) return false;
  }
  return !isZero(inVessel(o));
}

const made = new Map();
/** Every fresh order for a slot, grouped by its answer so that no answer is the usual one. */
export function pool(name, food) {
  let groups = made.get(name);
  if (!groups) {
    const by = new Map();
    for (const o of POOLS[name]()) {
      if (!givesNothingAway(o, food)) continue;
      const a = answers(o);
      const key = Object.values(a[a.length - 1]).map((x) => text(x)).join();
      // Several ladles are right for one pot, so there the pot is what must not repeat.
      const last = o.kind === "ladle" ? text(o.total) : o.kind === "mix" ? key : key.split(",").at(-1);
      if (!by.has(last)) by.set(last, []);
      by.get(last).push(o);
    }
    groups = [...by.values()];
    made.set(name, groups);
  }
  return groups;
}

/** The numbers of an order, whatever else it asks: what a student would recognise. */
export const same = (o) => [o.total, o.portion || o.plates, o.small, ...(o.rack || [])].filter(Boolean).map((x) => (x.d ? `${x.n}/${x.d}` : x)).join(" ");

/**
 * With 1/4 of something in each serving, "the total times 4" is right without a thought
 * for the top number. The lessons need such orders, but only one in six is one.
 */
const UNIT = 1 / 6;
const isUnit = (o) => ["count", "note", "setup"].includes(o.kind) && o.portion.n === 1;
/** Small numbers to start with. */
const gentle = (o) => {
  const last = Object.values(answers(o)[0]).at(-1);
  return val(o.total) <= 6 && last.n <= 12 && [o.total, o.portion, o.small].every((x) => !x || x.d <= 5);
};

/** One new order for slot i of level `index`, from the world's own dice. */
export function fresh(w, index, i, easy) {
  const L = LEVELS[index];
  // A level saved before orders were remembered starts to remember now.
  w.used ||= w.orders.map(same);
  const groups = pool(L.slots[i], L.food);
  const left = (ok) => groups.map((g) => g.filter(ok)).filter((g) => g.length);
  const unused = (o) => !w.used.includes(same(o));
  let from = left(unused);
  if (!from.length) {
    // Every order there is has been here today: still not the latest one, nor one in the line.
    w.used = w.orders.slice(i).map(same);
    from = left(unused);
  }
  const want = rand(w) < UNIT;
  const kind = from.map((g) => g.filter((o) => isUnit(o) === want)).filter((g) => g.length);
  if (kind.length) from = kind;
  if (easy) {
    const soft = from.flat().filter(gentle);
    // Enough of them that neighbours do not all start with the same one; each as likely.
    if (soft.length > (index ? 5 : 3)) from = soft.map((o) => [o]);
  }
  const g = from[Math.floor(rand(w) * from.length)];
  const o = g[Math.floor(rand(w) * g.length)];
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
