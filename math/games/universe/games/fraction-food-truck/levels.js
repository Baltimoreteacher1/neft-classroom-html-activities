// Fraction Food Truck — the kitchens, their orders, and fresh numbers for all of them. No DOM.
//
// Each level is a line of three or four customers. A slot says what kind of order comes
// next; `first` is the one written by hand, and pool() lists every other one that is
// solvable, on grade and gives nothing away. A missed order is lost: the next customer
// in that slot has new numbers, and then two right orders in a row close the slot. So
// "too many, too few" is worth nothing, and working it out costs one more order at most.

import { makeBody } from "../../runtime/physics.js";
import { rand } from "../../runtime/sim.js";
import { CATALOG } from "./catalog.js";
import { add, cmp, div, eq, F, floor, isZero, lcm, mul, portions, sub, text, val } from "./math.js";
import { answers, inVessel, secrets } from "./orders.js";
import { cookNote, hint, numbers, ticket } from "./words.js";

export const FLOOR = 520;
export const STATIONS = { pantry: 360, serve: 640 };

const half = F(1, 2);
const third = F(1, 3);
const quarter = F(1, 4);
const RACK = [F(1, 6), quarter, third, half, F(2, 3), F(3, 4)];

const LINES = {
  "soup-station": ["soup", [
    ["count", { kind: "count", total: F(3), portion: F(3, 4) }],
    ["count", { kind: "count", total: F(2), portion: third }],
    ["share", { kind: "share", total: F(3, 4), plates: 3 }],
    ["count", { kind: "count", total: F(6), portion: F(3, 4) }],
  ]],
  "ladle-rack": ["soup", [
    ["ladle", { kind: "ladle", total: F(3), rack: [F(1, 6), quarter, F(2, 3), F(3, 4)] }],
    ["ladleLeast", { kind: "ladle", total: F(2), rack: [quarter, third, half, F(3, 4)], wish: "least", k: 5 }],
    ["ladleMost", { kind: "ladle", total: F(4), rack: [third, half, F(2, 3), F(3, 4)], wish: "most", k: 7 }],
  ]],
  "half-served": ["soup", [
    ["more", { kind: "more", total: F(3), portion: quarter, had: 1 }],
    ["more", { kind: "more", total: F(2), portion: F(1, 5), had: 1 }],
    ["more", { kind: "more", total: F(4), portion: third, had: 1 }],
  ]],
  "pizza-line": ["pizza", [
    ["pizza", { kind: "count", total: F(9, 4), portion: F(3, 4) }],
    ["pizza", { kind: "count", total: F(7, 2), portion: half }],
    ["pizzaShare", { kind: "share", total: F(3, 2), plates: 3 }],
    ["pizza", { kind: "count", total: F(10, 3), portion: F(5, 6) }],
  ]],
  "party-platter": ["pizza", [
    ["mix", { kind: "mix", total: F(9, 4), portion: half, small: quarter }],
    ["mixSame", { kind: "mix", total: F(5, 2), portion: half, small: F(1, 8), wish: "same" }],
    ["mixBig", { kind: "mix", total: F(3), portion: F(3, 4), small: F(3, 8), wish: "big", k: 2 }],
  ]],
  "flipped-card": ["pizza", [
    ["note", { kind: "note", total: F(3, 4), portion: F(1, 8) }],
    ["note", { kind: "note", total: F(3, 2), portion: F(3, 8) }],
    ["note", { kind: "note", total: F(5, 3), portion: F(5, 6) }],
  ]],
  "first-cup": ["lemon", [
    ["one", { kind: "one", total: F(3), portion: F(3, 4) }],
    ["one", { kind: "one", total: F(4), portion: F(2, 3) }],
    ["one", { kind: "one", total: F(6), portion: F(3, 5) }],
  ]],
  "fill-the-cooler": ["lemon", [
    ["wholeUnit", { kind: "whole", total: F(2), portion: third }],
    ["whole", { kind: "whole", total: F(6), portion: F(3, 4) }],
    ["whole", { kind: "whole", total: F(4), portion: F(2, 5) }],
  ]],
  "cook-counts": ["lemon", [
    ["checkWrong", { kind: "check", total: F(6), portion: F(3, 4), cook: 4 }],
    ["check", { kind: "check", total: F(4), portion: F(2, 3), cook: 6, right: 1 }],
    ["checkWrong", { kind: "check", total: F(8), portion: F(4, 5), cook: 6 }],
  ]],
  "small-scoop": ["sauce", [
    ["scoops", { kind: "scoops", total: F(9, 4), portion: F(3, 4), scoop: quarter }],
    ["scoops", { kind: "scoops", total: F(5, 2), portion: F(5, 4), scoop: quarter }],
    ["scoops", { kind: "scoops", total: F(8, 3), portion: F(2, 3), scoop: third }],
  ]],
  "drawn-order": ["sauce", [
    ["model", { kind: "model", total: F(5, 2), plates: 5 }],
    ["model", { kind: "model", total: F(9, 4), plates: 3 }],
    ["model", { kind: "model", total: F(10, 3), plates: 4 }],
  ]],
  "too-many-jars": ["sauce", [
    ["rescue", { kind: "rescue", total: F(9, 2), portion: F(3, 2), cook: 5 }],
    ["rescue", { kind: "rescue", total: F(20, 3), portion: F(4, 3), cook: 8 }],
    ["rescue", { kind: "rescue", total: F(16, 3), portion: F(4, 3), cook: 6 }],
  ]],
  catering: ["cake", [
    ["full", { kind: "full", total: F(5), portion: F(2, 3) }],
    ["full", { kind: "full", total: F(7, 2), portion: F(3, 4) }],
    ["cakeShare", { kind: "share", total: F(5, 2), plates: 5 }],
  ]],
  "one-more-tin": ["cake", [
    ["top", { kind: "top", total: F(5, 2), portion: F(3, 4) }],
    ["top", { kind: "top", total: F(4), portion: F(3, 5) }],
    ["top", { kind: "top", total: F(11, 4), portion: half }],
  ]],
  "which-comes-first": ["cake", [
    ["setup", { kind: "setup", total: F(3, 4), portion: F(1, 8) }],
    ["setup", { kind: "setup", total: F(5, 2), portion: F(5, 6), flip: 1 }],
    ["setup", { kind: "setup", total: F(2, 3), portion: F(1, 6) }],
  ]],
};

export const LEVELS = CATALOG.map(({ id, lesson, extra }) => {
  const [food, slots] = LINES[id];
  return { id, lesson, extra, food, slots: slots.map(([pool, first]) => ({ pool, first })) };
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
  count: () => counts(wholes(1, 6), amounts([2, 3, 4, 5], 0.2, 0.8), 3, 12),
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
    each(amounts([2, 3, 4, 5], 0.5, 2.9), PART(), (total, portion) => !eq(div(F(1), total), portion) && total.d !== portion.d && fits(total, portion, 2, 12) && { kind: "note", total, portion }),
  one: () => each(wholes(2, 8), amounts([3, 4, 5], 0.4, 0.9), (total, portion) => portion.n > 1 && fits(total, portion, 3, 12) && { kind: "one", total, portion }),
  wholeUnit: () => each(wholes(2, 6), amounts([3, 4, 5, 6], 0.1, 0.4), (total, portion) => portion.n === 1 && total.n * portion.d <= 24 && { kind: "whole", total, portion }),
  whole: () => each(wholes(2, 15), amounts([3, 4, 5, 6], 0.4, 0.9), (total, portion) => portion.n > 1 && fits(total, portion, 3, 24) && { kind: "whole", total, portion }),
  checkWrong: () =>
    each(wholes(2, 12), amounts([3, 4, 5, 6], 0.4, 0.9), (total, portion) => {
      const cook = floor(mul(total, portion));
      return portion.n > 1 && fits(total, portion, 3, 16) && cook > 0 && { kind: "check", total, portion, cook };
    }),
  check: () => {
    const sound = each(wholes(2, 9), amounts([3, 4, 5], 0.4, 0.9), (total, portion) => portion.n > 1 && fits(total, portion, 3, 12) && { kind: "check", total, portion, cook: div(total, portion).n, right: 1 });
    return [...sound, ...POOLS.checkWrong()];
  },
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
    each([...amounts([2, 3, 4, 5], 0.4, 0.9), ...MIXED([2, 3, 4], 3)], PART(), (total, portion) =>
      total.d !== portion.d && fits(total, portion, 2, 12) ? [{ kind: "setup", total, portion }, { kind: "setup", total, portion, flip: 1 }] : null,
    ),
};

/** No ticket, cook's card or hint for this order says, or happens to equal, what must be worked out. */
export function givesNothingAway(o, food) {
  const hidden = secrets(o);
  for (const lang of ["en", "es"]) {
    const lines = [...ticket(o, food, lang), ...(o.kind === "check" && o.right ? [] : cookNote(o, food, lang) || []), hint(o, 1, food, lang), hint(o, 2, food, lang)];
    if (o.kind === "ladle") lines.push(...o.rack.map((x) => text(x)));
    if (lines.some((l) => numbers(l).some((x) => hidden.some((h) => eq(h, x))))) return false;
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

const same = (a, b) => a && b && a.kind === b.kind && cmp(a.total, b.total) === 0 && a.plates === b.plates && (!a.portion || eq(a.portion, b.portion)) && String(a.rack?.map(text)) === String(b.rack?.map(text));

/** One fresh order for slot i of level `index`, from the world's own dice; never one of `not`. */
export function fresh(w, index, i, not = []) {
  const L = LEVELS[index];
  const groups = pool(L.slots[i].pool, L.food);
  let o = null;
  for (let tries = 0; tries < 40; tries++) {
    const g = groups[Math.floor(rand(w) * groups.length)];
    o = g[Math.floor(rand(w) * g.length)];
    if (!not.some((x) => same(x, o))) break;
  }
  return JSON.parse(JSON.stringify(o));
}

/** `run` 0 is the hand-written line of customers; any other number seeds fresh ones. */
export function createWorld(index, seed, run = 0) {
  const L = LEVELS[index];
  const w = {
    rng: seed >>> 0 || 1,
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
    orders: L.slots.map((s) => JSON.parse(JSON.stringify(s.first))),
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
  if (run) {
    w.rng = (Math.imul(run, 2654435761) ^ (index * 7919 + 17)) >>> 0 || 1;
    const out = [];
    for (let i = 0; i < L.slots.length; i++) out.push(fresh(w, index, i, out));
    w.orders = out;
  }
  return w;
}
