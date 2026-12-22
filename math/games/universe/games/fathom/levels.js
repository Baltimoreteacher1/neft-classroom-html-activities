// Fathom — the nine levels as numbers. No DOM.
//
// A level is a few dives. A dive is a list of fittings that all have to be set before
// the lever will move. Salt 0 is the authored set of numbers; every later salt takes
// the next entry of a shuffled list, so a new deal never repeats the one just seen.

import { hashString } from "../../runtime/sim.js";
import { cmp, div, mul, of, PLATES, target, val } from "./math.js";

const range = (lo, hi, step = 1) => Array.from({ length: Math.floor((hi - lo) / step) + 1 }, (_, i) => lo + i * step);
const tag = (v, u) => ({ v: of(v), u });

const drum = (v, from, unit) => ({ id: "drum", kind: "drum", tag: tag(v, from), unit, joint: false });
const value = (id, kind, v, from, unit) => ({ id, kind, tag: tag(v, from), unit, joint: false });
/** A fitting between the two systems closes with a pin or a spring. */
const sprung = (f) => ({ ...f, joint: true });
const rack = (need, slots) => ({ id: "rack", kind: "rack", tag: tag(need, "qt"), need, slots });
const chain = (to, plates) => ({ id: "chain", kind: "chain", to, plates });

export const BLOCK_KG = 5;
export const BLOCKS = 3;
export const HOOKS = 4;
export const DISC_MAX = 35;
const trim = (kg) => ({ id: "trim", kind: "trim", tag: tag(kg, "kg"), unit: "lb", joint: true });

/** Every way to load `need` quarts into a rack of `slots`: [gallons, quarts]. */
export function rackWays(need, slots) {
  const out = [];
  for (let g = 0; g * 4 <= need; g++) if (g + need - 4 * g <= slots) out.push([g, need - 4 * g]);
  return out;
}
/** Block counts that leave a disc stack one hook can hold, for `kg` to port. */
export function trimWays(kg) {
  return range(0, BLOCKS).filter((b) => {
    const rest = kg - b * BLOCK_KG;
    return rest > 0 && val(target(rest, "kg", "lb").hi) <= DISC_MAX;
  });
}

// Needs that will not go in as quarts alone (more than the rack) or as gallons alone.
const NEEDS8 = range(14, 29).filter((n) => n % 4 && rackWays(n, 8).length);
const NEEDS11 = range(14, 34).filter((n) => n % 4 && n > 11 && rackWays(n, 11).length > 1);

/** A between-system amount is only dealt if the lesson's mistakes all fall outside it. */
export function fair(v, from, to) {
  const t = target(v, from, to);
  const p = PLATES[`${from}-${to}`];
  if (!p) return true;
  if ((val(t.hi) - val(t.lo)) / val(t.lo) > 0.05) return false;
  const [op, k] = p.plate;
  const x = of(v);
  const other = op === "*" ? div(x, of(k)) : mul(x, of(k));
  return [x, other].every((m) => cmp(m, t.lo) < 0 || cmp(m, t.hi) > 0);
}
const fairList = (list, from, to) => list.filter((v) => fair(v, from, to));

const DEEP_FT = fairList(range(40, 200, 10), "ft", "m");
const PORT_KG = fairList(range(8, 45), "kg", "lb");
const PORT_LB = fairList(range(30, 95, 5), "lb", "kg");
const AIR_QT = fairList(range(8, 40), "qt", "L");
const CHEST_LB = fairList(range(30, 90, 5), "lb", "kg");
const CHEST_KG = fairList(range(12, 45), "kg", "lb");
const LENS_LB = fairList(range(30, 90, 2), "lb", "kg");
const TRIM_KG = range(17, 24).filter((t) => trimWays(t).length > 1);

/** What the raft should bring up: the heaviest pair it can carry. */
export function raftBest(f) {
  const floating = PAIRS.filter((p) => pounds(f.chests[p[0]]) + pounds(f.chests[p[1]]) <= f.cap);
  const load = (p) => pounds(f.chests[p[0]]) + pounds(f.chests[p[1]]);
  return floating.sort((a, b) => load(b) - load(a))[0];
}
/** Which sort of pair: both kg, both lb, or a mixed one by which of each unit reads the larger number. */
function sortOfPair(chests, [a, b]) {
  if ((a + b) % 2 === 0) return a % 2;
  const [kg, lb] = a % 2 ? [b, a] : [a, b];
  const larger = (i) => Number(val(chests[i].v) > val(chests[(i + 2) % 4].v));
  return 2 + 2 * larger(kg) + larger(lb);
}
function raft(r) {
  // What sort of pair is the best load is drawn first, so no sort is the one to take.
  const sort = Math.floor(r() * 6);
  for (let i = 0; i < 20000; i++) {
    const cap = 90 + 5 * Math.floor(r() * 7);
    const kg = [12 + Math.floor(r() * 30), 12 + Math.floor(r() * 30)];
    const lb = [15 + Math.floor(r() * 60), 15 + Math.floor(r() * 60)];
    if (kg[0] === kg[1] || lb[0] === lb[1]) continue;
    const chests = [tag(kg[0], "kg"), tag(lb[0], "lb"), tag(kg[1], "kg"), tag(lb[1], "lb")];
    const f = { id: "raft", kind: "raft", cap, chests };
    if (!raftFair(f)) continue;
    const best = raftBest(f);
    if (sortOfPair(chests, best) !== sort) continue;
    // The two smallest numbers come out best a little too often: thin those deals.
    const [low, next] = [0, 1, 2, 3].sort((x, y) => val(chests[x].v) - val(chests[y].v));
    if (best.includes(low) && best.includes(next) && r() < 0.35) continue;
    return f;
  }
  return AUTHORED_RAFT;
}
const AUTHORED_RAFT = { id: "raft", kind: "raft", lift: 18, cap: 110, chests: [tag(25, "kg"), tag(40, "lb"), tag(30, "kg"), tag(75, "lb")] };
/** The raft, and one more chest (none of the four) to raise with a counterweight. */
function raftAndLift(r) {
  const f = raft(r);
  let lift;
  do lift = CHEST_KG[Math.floor(r() * CHEST_KG.length)];
  while (f.chests.some((c) => c.u === "kg" && val(c.v) === lift));
  return { ...f, lift };
}
export const PAIRS = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]];
/** A chest's weight in pounds: by the true weight, or by the plate. */
export const pounds = (c, plate) => (c.u === "lb" ? val(c.v) : val(c.v) * (plate ? 2.2 : 2.204623));
/**
 * At least two pairs float and one of them is clearly the heaviest, by either
 * weighing; and going by the bare numbers would send some pair to the bottom.
 */
export function raftFair(f) {
  const loads = PAIRS.map((p) => [p.reduce((s, i) => s + pounds(f.chests[i]), 0), p.reduce((s, i) => s + pounds(f.chests[i], true), 0), p.reduce((s, i) => s + val(f.chests[i].v), 0)]);
  if (loads.some(([a, b]) => a <= f.cap !== b <= f.cap || Math.abs(a - f.cap) < 3)) return false;
  const floats = loads.filter(([a]) => a <= f.cap).sort((x, y) => y[0] - x[0]);
  if (floats.length < 2 || floats[0][0] - floats[1][0] < 3 || floats[0][1] - Math.max(...floats.slice(1).map((x) => x[1])) < 3) return false;
  return loads.some(([a, , bare]) => bare <= f.cap && a > f.cap);
}

// ---------- reels ----------
const INCHES = { in: 1, ft: 12, yd: 36, m: 100 / 2.54 };
/**
 * Three reels for a depth of `n` in `from`, each marked in one of `units`: one falls short,
 * one reaches, one is far longer than needed. Which mark goes where turns with the number.
 */
export function reel(n, from, units) {
  const need = n * INCHES[from];
  const h = hashString(`reel/${n}/${from}`);
  const r = seeded(h);
  const marked = (factorOf, u) => {
    const step = u === "yd" || u === "m" ? 0.5 : 1;
    const x = (need * factorOf) / INCHES[u] / step;
    return { v: of((factorOf < 1 ? Math.floor(x) : Math.ceil(x)) * step), u };
  };
  const order = units.length > 2 ? [...units] : [...units, units[Math.floor(r() * units.length)]];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const reels = [marked(0.9, order[0]), marked(1.05, order[1]), marked(1.45, order[2])];
  for (let i = reels.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [reels[i], reels[j]] = [reels[j], reels[i]];
  }
  return { id: "reel", kind: "reel", tag: tag(n, from), reels };
}

// ---------- the links of 3-10 ----------
const FT_IN = ["ft", "in"];
const YD_FT = ["yd", "ft"];
const FATHOM = ["fathom", "ft"];
const YD_IN = ["yd", "in"];
const IN_CM = ["in", "cm"];
const M_CM = ["m", "cm"];
const LB_OZ = ["lb", "oz"];

// ---------- the dives ----------
// make(v) builds the fittings; `first` is the authored set, `from` the list new sets come from.
const dive = (scene, first, from, make, key) => ({ scene, first, from, make, key });
const one = (scene, first, from, make) => dive(scene, first, from, make);

export const LEVELS = [
  { id: "3-6-meet", dives: [
    one("steps", 10, range(3, 25), (n) => ({ fits: [drum(n, "ft", "in")] })),
    one("window", 96, range(48, 300, 12), (n) => ({ fits: [reel(n, "in", ["in", "ft", "yd"]), drum(n, "in", "ft")] })),
  ] },
  { id: "3-6-stretch", dives: [
    dive("gate", [14, 144, 26], null, ([a, b, c]) => ({ fits: [drum(a, "yd", "ft"), value("hook", "hook", b, "oz", "lb"), rack(c, 8)] }),
      (r) => [pick(r, range(4, 33)), 16 * pick(r, range(3, 12)), pick(r, NEEDS8)]),
    dive("frame", [6, 26], null, ([a, c]) => ({ fits: [drum(a, "ft", "in"), rack(c, 11)] }), (r) => [pick(r, range(4, 25)), pick(r, NEEDS11)]),
  ] },
  { id: "3-6-catch", dives: [
    dive("coil", [180, 10, 2500], null, ([a, b, c]) => ({ fits: [drum(a, "in", "ft"), value("hook", "hook", b, "lb", "oz"), value("flask", "flask", c, "mL", "L")] }),
      (r) => [12 * pick(r, range(6, 25)), pick(r, range(3, 20)), 100 * pick(r, range(12, 95))]),
  ] },
  { id: "3-7-meet", dives: [
    one("buoy", 100, DEEP_FT, (n) => ({ fits: [reel(n, "ft", ["m", "ft"]), sprung(drum(n, "ft", "m"))] })),
    one("statue", 10, PORT_KG, (n) => ({ fits: [{ ...sprung(value("hook", "hook", n, "kg", "lb")), side: "star" }] })),
    one("bench", 40, PORT_LB, (n) => ({ fits: [{ ...sprung(value("hook", "hook", n, "lb", "kg")), side: "port" }] })),
  ] },
  { id: "3-7-stretch", dives: [
    dive("porthole", [8, 12], null, ([a, b]) => ({ fits: [sprung({ ...drum(a, "in", "cm"), id: "glass", kind: "glass" }), sprung(value("flask", "flask", b, "qt", "L"))] }),
      (r) => [pick(r, range(4, 30)), pick(r, AIR_QT)]),
    one("keel", 20, TRIM_KG, (n) => ({ fits: [trim(n)] })),
  ] },
  { id: "3-7-catch", dives: [
    one("chest", 55, CHEST_LB, (n) => ({ fits: [{ ...sprung(value("hook", "hook", n, "lb", "kg")), side: "lift" }] })),
    dive("raft", null, null, ({ lift, ...f }) => ({ fits: [sprung({ ...value("flask", "hook", lift, "kg", "lb"), id: "lift", side: "lift" }), f] }), raftAndLift),
  ] },
  { id: "3-10-meet", dives: [
    one("cellar", 25, range(4, 25), (n) => ({ fits: [chain("drum", [YD_FT, FT_IN]), drum(n, "ft", "in")] })),
    one("well", 180, range(72, 396, 36), (n) => ({ fits: [chain("drum", [FT_IN, YD_FT]), drum(n, "in", "yd")] })),
  ] },
  { id: "3-10-stretch", dives: [
    one("sunken", 14, range(6, 80, 2), (n) => ({ fits: [chain("drum", [YD_IN, FATHOM, YD_FT, FT_IN]), drum(n, "yd", "fathom")] })),
    one("glasshouse", 10, range(4, 25), (n) => ({ fits: [chain("drum", [IN_CM, YD_FT, FT_IN]), sprung(drum(n, "ft", "cm"))] })),
  ] },
  { id: "3-10-catch", dives: [
    one("shaft", 32, range(12, 44), (n) => ({ fits: [chain("drum", [FT_IN, YD_FT]), drum(n, "yd", "ft")] })),
    one("cradle", 80, range(48, 192, 16), (n) => ({ fits: [chain("hook", [LB_OZ]), value("hook", "hook", n, "oz", "lb")] })),
    dive("dome", [20, 26, 44], null, ([a, b, c]) => ({ fits: [
      chain("drum", [M_CM, YD_FT, IN_CM, FT_IN]), sprung(drum(a, "yd", "m")), rack(b, 8), { ...sprung(value("hook", "hook", c, "lb", "kg")), side: "lens" },
    ] }), (r) => [pick(r, range(8, 40)), pick(r, NEEDS8), pick(r, LENS_LB)]),
  ] },
];

export function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function pick(r, list) {
  return list[Math.floor(r() * list.length)];
}

/** What a fitting has to come to, as a key: two deals with the same key would repeat an answer. */
export function answers(spec) {
  return spec.fits.map((f) => (f.kind === "chain" || f.kind === "reel" ? "" : f.kind === "raft" ? JSON.stringify([f.cap, f.chests]) : f.kind === "trim" || f.kind === "rack" ? String(f.tag.v) : String(target(f.tag.v, f.tag.u, f.unit).need)));
}

/** The numbers of one dive for one salt. Pure: the same salt always deals the same dive. */
export function deal(level, index, salt, seed = 0) {
  const d = LEVELS[level].dives[index];
  const out = (v) => ({ scene: d.scene, ...structuredClone(d.make(v)) });
  if (!salt) return out(d.first ?? AUTHORED_RAFT);
  const h = hashString(`${LEVELS[level].id}/${index}/${seed}`);
  const before = answers(deal(level, index, salt - 1, seed));
  const authored = answers(out(d.first ?? AUTHORED_RAFT));
  for (let k = 0; k < 40; k++) {
    let v;
    if (d.from) {
      const r = seeded(h);
      const list = [...d.from];
      for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(r() * (i + 1));
        [list[i], list[j]] = [list[j], list[i]];
      }
      v = list[(salt + k) % list.length];
    } else v = d.key(seeded(h + salt * 7919 + k * 104729));
    const spec = out(v);
    // No single amount may be the same as the one just shown.
    if (answers(spec).every((a, i) => !a || (a !== before[i] && a !== authored[i]))) return spec;
  }
  throw new Error(`no fresh numbers for ${LEVELS[level].id}/${index}/${salt}`);
}
