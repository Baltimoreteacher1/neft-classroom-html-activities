// Long Legs, Low Tide — the twelve levels as numbers. No DOM.
//
// An act is one creature and one crossing. `make(r)` draws its numbers from a seeded
// generator r() in [0, 1); `first` is the authored set a student meets the first time.
// New numbers after a miss are of the same difficulty (the unit test holds them to it).
//
//   legs     N cm of cane, n front legs (n = 0: the student decides); depth, branch in cm
//   strides  C mm of soft mud, S mm in one stride; only: the cord is cut already; room: most pins that fit;
//            pick: the student decides the stride (up to hi mm, with at most max boards)
//   spine    way "join" (parts), "saw" (pole, need), "choose" (spar or mast, need) in cm; trays: fetch by size;
//            from: the student picks two of these parts, for a spine of lo to hi
//   mat      a x b in mm (given), or A mm2 between rocks ga x gb (the student decides),
//            or one of the frames, for a mat of lo to hi mm2

import { digits, places } from "./math.js";

const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const pick = (r, list) => list[Math.floor(r() * list.length)];
function until(r, draw, ok) {
  for (let i = 0; i < 20000; i++) {
    const d = draw(r);
    if (ok(d)) return d;
  }
  throw new Error("long-legs: no numbers found");
}
const span = (lo, hi) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
const digitsOf = (n) => String(n).split("").map(Number);

// ---------- 2-6 legs ----------
export const SIZES = [1000, 100, 10, 1];
const legs = (N, n, o = {}) => {
  const parts = digitsOf(N);
  return { k: "legs", N, n, sizes: SIZES.slice(4 - parts.length), start: parts, load: 0, rack: 500, ...o };
};
/** What is left at every tray when each deal is as large as it can be. */
export function longWay(N, n) {
  let left = 0;
  return digitsOf(N).map((d) => {
    const have = left * 10 + d;
    const each = Math.floor(have / n);
    left = have - each * n;
    return { have, each, left };
  });
}
const noZero = (q) => !String(q).includes("0");
/** The first creature: any number of legs that keeps the hull dry will do, and two is the easy way. */
const first = (N, depth) => legs(N, 0, { depth });
const firstOk = (a) => {
  const ns = fits(a);
  return ns.length >= 2 && ns.length <= 4 && ns.every((n) => noZero(Math.floor(a.N / n)) && Math.floor(a.N / n) - a.depth >= 3) && new Set(digitsOf(a.N)).size > 1;
};
const firstLegs = (r) => first(200 * int(r, 2, 4) + 20 * int(r, 1, 4) + 2 * int(r, 1, 4), 10 * int(r, 12, 17));
const shared = (r) => {
  const n = int(r, 3, 6);
  return legs(n * int(r, 124, 299), n);
};
const sharedOk = (a) => {
  const w = longWay(a.N, a.n);
  return a.N < 1000 && noZero(a.N / a.n) && w[0].left > 0 && w[1].left > 0;
};
const tooFew = (r) => {
  const n = int(r, 5, 9);
  return legs(n * int(r, 131, 389), n);
};
const tooFewOk = (a) => a.N >= 1000 && a.N < 3000 && noZero(a.N / a.n) && longWay(a.N, a.n)[0].each === 0;
const wide = (r) => {
  const n = int(r, 11, 16);
  return legs(n * int(r, 121, 196), n, { load: 1, rack: 250 });
};
const wideOk = (a) => noZero(a.N / a.n) && a.N < 3200;
/** How many front legs keep the hull dry and the drum wet. */
export const fits = (a) => span(2, 30).filter((n) => Math.floor(a.N / n) > a.depth && (!a.branch || Math.floor(a.N / n) < a.branch));
const suit = (r) => {
  // Aim at a number of legs first, so that no number of legs suits most creatures.
  const depth = 10 * int(r, 11, 16);
  const branch = depth + 10 * int(r, 2, 3);
  return legs(int(r, 9, 25) * int(r, depth + 3, branch - 3) + int(r, 0, 8), 0, { load: 1, rack: 250, depth, branch });
};
const suitOk = (a) => {
  const ns = fits(a);
  return (
    ns.length >= 2 && ns.length <= 3 && ns[0] >= 9 && ns.at(-1) <= 25 && a.N >= 1100 &&
    ns.some((n) => a.N % n === 0) && ns.every((n) => noZero(Math.floor(a.N / n)) && Math.floor(a.N / n) - a.depth >= 3 && a.branch - Math.floor(a.N / n) >= 2)
  );
};
/** A quotient with a zero in the middle, or at the end. */
const gap = (r, lo, hi, end, load) => {
  const n = int(r, lo, hi);
  const [x, y] = [int(r, 2, 4), int(r, 1, 9)];
  return legs(n * (end ? x * 100 + y * 10 : x * 100 + y), n, { load: load ? 1 : 0 });
};

// ---------- 2-7 strides ----------
const strides = (C, S, o = {}) => ({ k: "strides", C, S, only: 0, room: 0, calf: 0, ...o });
export const need = (a) => a.C / a.S;
const run = (r, sizes, lo, hi, o) => {
  const S = pick(r, sizes);
  return strides(S * int(r, lo, hi), S, o);
};
const T1 = span(3, 9).map((x) => x * 100); // 0.3 .. 0.9
const H2 = [12, 14, 15, 16, 18, 24, 25, 32, 35, 36, 45].map((x) => x * 10);
/** The cords on the rack: how far apart their teeth are, in mm. */
export const coils = (a) => (a.only ? [] : a.room ? [30, 40, 50] : [100, 10]);
/** The cords that measure the stride with a whole number of pins the drum has room for. */
export const measures = (a) => coils(a).filter((e) => a.S % e === 0 && a.S / e >= (a.room ? 3 : 1) && a.S / e <= (a.room || 900));
/** Boards and strides that fit a channel when the student decides the stride: [stride in mm, boards]. The bench cuts to a tenth of a millimetre. */
export const treads = (a) => span(1, a.max).map((q) => [a.C / q, q]).filter(([s, q]) => (a.C * 10) % q === 0 && s <= a.hi);
const tread = (C, hi, max) => strides(C, 0, { only: 1, pick: 1, hi, max });
/** Strides in hundredths that go evenly into whole metres. */
const WHOLE = [12, 15, 16, 24, 25, 35, 36, 45, 55, 65, 75, 85, 95].map((x) => x * 10);
const ROOMY = [24, 25, 28, 32, 35, 36, 42, 44, 45, 48, 52, 54, 55, 56, 63, 64, 65, 72, 75].map((x) => x * 10);

// ---------- 2-11 spine ----------
const spine = (o) => ({ k: "spine", trays: 0, ...o });
const join = (parts, trays) => spine({ way: "join", parts, need: parts.reduce((s, x) => s + x, 0), trays });
const among = (from, lo, hi) => spine({ way: "join", from, lo, hi, parts: [], need: 0, trays: 1 });
const PAIRS = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]];
/** The pairs of parts that make a spine the coat can take. */
export const duos = (a) => PAIRS.filter(([i, j]) => a.from[i] + a.from[j] >= a.lo && a.from[i] + a.from[j] <= a.hi);
const amongOk = (a) => {
  const ok = duos(a);
  const sums = PAIRS.map(([i, j]) => a.from[i] + a.from[j]);
  return ok.length === 2 && ok.every(([i, j]) => i < 2 && j > 1 && joinBig(join([a.from[i], a.from[j]], 1))) && sums.every((s) => (s >= a.lo && s <= a.hi) || s < a.lo - 15 || s > a.hi + 15) && new Set(a.from).size === 4;
};
/** By eye, the longest part with the shortest one is right about half of the time, as is any other fair guess. */
const ends = (a) => {
  const o = [...a.from].sort((x, y) => x - y);
  return o[0] + o[3] >= a.lo && o[0] + o[3] <= a.hi;
};
const amongs = (r) => {
  const outer = r() < 0.56;
  return until(r, amongR, (a) => amongOk(a) && ends(a) === outer);
};
const amongR = (r) => {
  const lo = 50 * int(r, 14, 20);
  return among([int(r, 32, 79) * 10, int(r, 32, 79) * 10, int(r, 131, 479), int(r, 131, 479)], lo, lo + 100);
};
const saw = (pole, need) => spine({ way: "saw", pole, need, x: pole - need });
const either = (need, spar, mast) => spine({ way: "choose", need, spar, mast });
export const digitsAt = (cm, p) => Math.floor(cm / p) % 10;

// ---------- 2-12 mat ----------
const mat = (a, b, o = {}) => ({ k: "mat", a, b, calf: 0, ...o });
const suited = (A, ga, gb) => ({ k: "mat", a: 0, b: 0, A, ga, gb, calf: 0 });
const offer = (frames, lo, hi) => ({ k: "mat", a: 0, b: 0, frames, lo, hi, calf: 0 });
/** The frames on offer that make a mat the creature can use. */
export const suits = (a) => a.frames.filter(([x, y]) => x * y >= a.lo && x * y <= a.hi);
const offers = (r) => {
  const lo = int(r, 5, 11) * 5e4;
  return offer(span(1, 4).map(() => [int(r, 11, 23) * 100, int(r, 2, 6) * 100]), lo, lo + 15e4);
};
const offersOk = (a) => {
  const ps = a.frames.map(([x, y]) => x * y);
  return suits(a).length === 2 && new Set(ps).size === 4 && ps.every((p) => p !== a.lo && p !== a.hi) && a.frames.every(([x, y]) => x % 1000 && (x * y) % 1e5 && x * y <= 99e4);
};
/** The two that suit are the smaller two or the larger two, as often one as the other: only the area tells. */
const framesR = (r) => {
  const large = r() < 0.5;
  return until(r, offers, (a) => offersOk(a) && a.frames.filter(([x, y]) => (large ? x * y < a.lo : x * y > a.hi)).length === 2);
};
/** Exact sides in whole centimetres that pass between the rocks. */
export function sides(a) {
  const out = [];
  for (let x = 10; x <= a.ga; x += 10) {
    const y = a.A / x;
    if (y % 10 === 0 && y <= a.gb) out.push([x, y]);
  }
  return out;
}
const rocks = (r) => {
  const [x, y] = [int(r, 12, 27) * 100, int(r, 8, 19) * 100];
  return suited(x * y, x + 100 * int(r, 0, 3), y + 100 * int(r, 0, 3));
};
const rocksOk = (a) => {
  const s = sides(a);
  return s.length >= 2 && s.every(([x, y]) => x % 1000 && y % 1000) && a.ga >= a.gb && a.A >= 1.2e6 && a.A <= 4.2e6 && a.ga <= 2800 && a.gb % 1000 !== 0;
};
export const patches = (a) => digits(a.a) * digits(a.b);

export const LEVELS = [
  // 2-6 First Legs
  [
    { first: first(846, 150), make: (r) => until(r, firstLegs, firstOk) },
    { first: legs(936, 4), make: (r) => until(r, shared, sharedOk) },
    { first: legs(1375, 5), make: (r) => until(r, tooFew, tooFewOk) },
  ],
  // 2-6 Legs to Suit
  [
    { first: legs(1848, 12, { load: 1, rack: 250 }), make: (r) => until(r, wide, wideOk) },
    { first: legs(2184, 0, { load: 1, rack: 250, depth: 140, branch: 170 }), make: (r) => until(r, suit, suitOk) },
  ],
  // 2-6 The Short Side
  [
    { first: legs(1224, 4), make: (r) => gap(r, 4, 9, false) },
    { first: legs(1440, 6), make: (r) => gap(r, 4, 9, true) },
    { first: legs(4896, 12, { load: 1 }), make: (r) => gap(r, 11, 15, false, true) },
  ],
  // 2-7 One Board, One Stride
  [
    { first: tread(8400, 1300, 9), make: (r) => until(r, () => tread(100 * int(r, 41, 113), 100 * int(r, 10, 13), int(r, 7, 9)), (a) => a.C % 1000 && treads(a).filter(([s]) => s % 1000 && s % 10 === 0).length >= 2) },
    { first: strides(7200, 600), make: (r) => until(r, () => run(r, T1, 8, 19), (a) => a.C % 1000 && a.C >= 4000 && a.C <= 10800) },
    { first: strides(3250, 250), make: (r) => until(r, () => run(r, H2, 11, 26), (a) => places(a.C) === 2 && a.C >= 2800 && a.C <= 7000 && a.C >= 10 * a.S) },
  ],
  // 2-7 The Drum and the Calf
  [
    {
      first: strides(7200, 450, { room: 20 }),
      make: (r) => until(r, () => run(r, ROOMY, 11, 28, { room: 20 }), (a) => places(a.C) >= 1 && a.C <= 10800 && measures(a).length >= 1 && measures(a).length <= 2 && a.S / 10 > 20 && need(a) !== a.S / 10),
    },
    {
      first: strides(1440, 45, { calf: 1, only: 1, pC: 7200, pS: 450 }),
      make: (r) => until(r, () => calf(r), (a) => a.C >= 500 && a.C <= 2200 && need(a) >= 11 && need(a) <= 48),
    },
  ],
  // 2-7 One Foot in the Air
  [
    { first: strides(6000, 400), make: (r) => until(r, () => run(r, [200, 400, 500, 600, 800, 1200, 1500], 5, 45), (a) => a.C % 1000 === 0 && need(a) % 10 !== 0 && a.C >= 3000 && a.C <= 12000) },
    { first: strides(3600, 150), make: (r) => until(r, () => run(r, H2, 12, 32), (a) => places(a.C) === 1 && a.C >= 2400 && a.C <= 7000) },
    { first: strides(3000, 120), make: (r) => until(r, () => run(r, WHOLE, 8, 40), (a) => a.C % 1000 === 0 && a.C >= 3000 && a.C <= 9000) },
  ],
  // 2-11 Neck and Back
  [
    { first: among([640, 460, 275, 487], 900, 1000), make: amongs },
    { first: saw(1260, 835), make: (r) => until(r, () => saw(int(r, 91, 139) * 10, int(r, 611, 949)), sawOk) },
  ],
  // 2-11 Same Spine, Two Ways
  [
    { first: either(982, 607, 1430), make: (r) => until(r, () => either(int(r, 811, 1190), int(r, 402, 709), int(r, 121, 145) * 10), eitherOk) },
    { first: join([460, 85, 307], 0), make: (r) => until(r, () => join([int(r, 31, 59) * 10, int(r, 61, 98), int(r, 201, 409)], 0), threeOk) },
  ],
  // 2-11 Fingers for Arms
  [
    { first: join([830, 245], 1), make: (r) => until(r, () => join([int(r, 41, 89) * 10, int(r, 121, 369)], 1), joinCalm) },
    { first: join([385, 600], 0), make: (r) => until(r, () => join([int(r, 214, 589), int(r, 4, 7) * 100], 0), (a) => a.parts[0] % 10 && digitsAt(a.parts[0], 10) && a.need <= 1200) },
    { first: saw(1200, 854), make: (r) => until(r, () => saw(int(r, 10, 14) * 100, int(r, 611, 968)), (a) => a.need % 10 && digitsAt(a.need, 10) && a.x >= 150 && a.x <= 600) },
  ],
  // 2-12 Count the Patches
  [
    { first: offer([[1300, 200], [1200, 300], [1400, 200], [1400, 300]], 3e5, 45e4), make: framesR },
    { first: mat(1300, 250), make: (r) => until(r, () => mat(int(r, 11, 19) * 100, int(r, 12, 46) * 10), (a) => a.b % 100 && patches(a) >= 200 && patches(a) <= 640) },
  ],
  // 2-12 A Mat to Suit
  [
    { first: suited(3600000, 2500, 1600), make: (r) => until(r, () => rocks(r), rocksOk) },
    { first: suited(2160000, 1900, 1400), make: (r) => until(r, () => rocks(r), rocksOk) },
  ],
  // 2-12 A Mat for the Calf
  [
    { first: mat(4000, 600), make: (r) => until(r, () => mat(int(r, 2, 4) * 1000, int(r, 3, 9) * 100), (a) => patches(a) % 10 !== 0) },
    { first: mat(400, 60, { calf: 1, pa: 4000, pb: 600 }), make: (r) => until(r, () => young(r), (a) => patches(a) % 10 !== 0 && patches(a) >= 12) },
  ],
];
function sawOk(a) {
  return a.pole % 100 !== 0 && a.need % 10 !== 0 && digitsAt(a.pole, 10) > digitsAt(a.need, 10) && digitsAt(a.need, 10) > 0 && a.x >= 150 && a.x <= 600;
}
function eitherOk(a) {
  return (
    a.need % 10 !== 0 && a.spar % 10 !== 0 && a.need - a.spar >= 200 && a.mast - a.need >= 200 && digitsAt(a.mast, 10) > 0 &&
    digitsAt(a.mast, 10) < digitsAt(a.need, 10) && digitsAt(a.need - a.spar, 10) > 0 && digitsAt(a.need, 10) > 0 && a.need % 10 !== a.spar % 10 &&
    a.mast - a.need !== a.spar && a.need - a.spar !== a.mast - a.need
  );
}
function threeOk(a) {
  return a.need % 10 !== 0 && digitsAt(a.parts[0], 10) > 0 && a.need >= 700 && a.need <= 1100 && digitsAt(a.need, 10) > 0;
}
/** Ten or more of the middle size: something to bind. */
function joinBig(a) {
  const [p, q] = a.parts;
  return p % 100 !== 0 && q % 10 !== 0 && digitsAt(p, 10) + digitsAt(q, 10) >= 10 && digitsAt(a.need, 10) > 0 && digitsAt(q, 10) > 0 && a.need >= 700 && a.need <= 1200;
}
function joinCalm(a) {
  const [p, q] = a.parts;
  return p % 100 !== 0 && q % 10 !== 0 && digitsAt(q, 10) > 0 && digitsAt(p, 10) + digitsAt(q, 10) < 10 && digitsAt(p, 10) !== q % 10 && a.need >= 700 && a.need <= 1200;
}
/** The calf's stride is a tenth of its parent's. Its creek is some tenths of the parent's channel, not always one. */
function calf(r) {
  const S = pick(r, ROOMY);
  const Q = int(r, 5, 28);
  const m = pick(r, [1, 2, 2, 3, 3, 4, 5]);
  if ((S * Q) % 100) return strides(1, 1);
  return strides((S * Q * m) / 10, S / 10, { calf: 1, only: 1, pC: S * Q, pS: S });
}
function young(r) {
  const [pa, pb] = [int(r, 2, 9) * 1000, int(r, 3, 9) * 100];
  return mat(pa / 10, pb / 10, { calf: 1, pa, pb });
}

/** The act with the student's own choice in it: the stride, the two parts or the frame. */
export function settled(a, set) {
  if (a.pick && set.S) return { ...a, S: set.S / 1000 };
  if (a.from && set.parts?.length === 2) {
    const parts = set.parts.map((i) => a.from[i]);
    return { ...a, parts, need: parts[0] + parts[1] };
  }
  const f = a.frames?.[set.f];
  return f ? { ...a, a: f[0], b: f[1] } : a;
}

/** One act in words that never repeat: used to keep numbers a student has watched from coming back. */
export const sign = (a) => (a.pick ? [a.k, a.C, a.hi, a.max] : a.from ? [a.k, a.from.join("/"), a.lo] : a.frames ? [a.k, a.frames.join("/"), a.lo] : [a.k, a.N, a.n, a.depth, a.C, a.S, (a.parts || []).join("+"), a.pole, a.need, a.spar, a.mast, a.a, a.b, a.A]).filter((x) => x !== undefined).join(":");
