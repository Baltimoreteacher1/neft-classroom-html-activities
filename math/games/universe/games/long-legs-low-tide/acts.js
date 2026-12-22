// Long Legs, Low Tide — the twelve levels as numbers. No DOM.
//
// An act is one creature and one crossing. `make(r)` draws its numbers from a seeded
// generator r() in [0, 1); `first` is the authored set a student meets the first time.
// New numbers after a miss are of the same difficulty (the unit test holds them to it).
//
//   legs     N cm of cane, n front legs (n = 0: the student decides); depth, branch in cm
//   strides  C mm of soft mud, S mm in one stride; only: the cord is cut already; room: most pins that fit
//   spine    way "join" (parts), "saw" (pole, need), "choose" (spar or mast, need) in cm; trays: fetch by size
//   mat      a x b in mm (given), or A mm2 between rocks ga x gb (the student decides)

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
const even = (r) => {
  const n = int(r, 2, 3);
  const top = n === 2 ? 4 : 3;
  return legs(n * (int(r, 1, top) * 100 + int(r, 1, top) * 10 + int(r, 1, top)), n);
};
const evenOk = (a) => new Set(digitsOf(a.N / a.n)).size > 1;
const noZero = (q) => !String(q).includes("0");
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
export const fits = (a) => span(2, 30).filter((n) => Math.floor(a.N / n) > a.depth && Math.floor(a.N / n) < a.branch);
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
/** Pins a drum of this room can take for a stride: every whole number of pins with a whole number of teeth. */
export function pairs(a) {
  return span(3, a.room || 20).filter((p) => Number.isInteger((need(a) * p)) && (a.S / p) % 1 === 0);
}
/** Strides in hundredths that go evenly into whole metres. */
const WHOLE = [12, 15, 16, 24, 25, 35, 36, 45, 55, 65, 75, 85, 95].map((x) => x * 10);
const ROOMY = [24, 25, 28, 32, 35, 36, 42, 44, 45, 48, 52, 54, 55, 56, 63, 64, 65, 72, 75].map((x) => x * 10);

// ---------- 2-11 spine ----------
const spine = (o) => ({ k: "spine", trays: 0, ...o });
const join = (parts, trays) => spine({ way: "join", parts, need: parts.reduce((s, x) => s + x, 0), trays });
const saw = (pole, need) => spine({ way: "saw", pole, need, x: pole - need });
const either = (need, spar, mast) => spine({ way: "choose", need, spar, mast });
export const digitsAt = (cm, p) => Math.floor(cm / p) % 10;

// ---------- 2-12 mat ----------
const mat = (a, b, o = {}) => ({ k: "mat", a, b, calf: 0, ...o });
const suited = (A, ga, gb) => ({ k: "mat", a: 0, b: 0, A, ga, gb, calf: 0 });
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
    { first: legs(846, 2), make: (r) => until(r, even, evenOk) },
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
    { first: strides(8400, 2100, { only: 1 }), make: (r) => until(r, () => run(r, span(5, 17).map((x) => x * 100), 7, 18, { only: 1 }), (a) => a.C <= 11900 && a.C >= 4000 && a.S % 1000 && a.C % 1000 && need(a) !== a.S / 100) },
    { first: strides(7200, 600), make: (r) => until(r, () => run(r, T1, 8, 19), (a) => a.C % 1000 && a.C >= 4000 && a.C <= 10800) },
    { first: strides(3250, 250), make: (r) => until(r, () => run(r, H2, 11, 26), (a) => places(a.C) === 2 && a.C >= 2800 && a.C <= 7000 && a.C >= 10 * a.S) },
  ],
  // 2-7 The Drum and the Calf
  [
    {
      first: strides(7200, 450, { room: 20 }),
      make: (r) => until(r, () => run(r, ROOMY, 11, 28, { room: 20 }), (a) => places(a.C) >= 1 && a.C <= 10800 && pairs(a).length >= 2 && a.S / 10 > 20 && need(a) !== a.S / 10),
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
    { first: join([640, 275], 1), make: (r) => until(r, () => join([int(r, 32, 79) * 10, int(r, 131, 479)], 1), joinBig) },
    { first: saw(1260, 835), make: (r) => until(r, () => saw(int(r, 91, 139) * 10, int(r, 611, 949)), sawOk) },
  ],
  // 2-11 Same Spine, Two Ways
  [
    { first: either(982, 607, 1530), make: (r) => until(r, () => either(int(r, 811, 1190), int(r, 402, 709), int(r, 131, 179) * 10), eitherOk) },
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
    { first: mat(1200, 300), make: (r) => until(r, () => mat(int(r, 11, 19) * 100, int(r, 2, 8) * 100), (a) => patches(a) >= 24 && patches(a) <= 99 && patches(a) % 10) },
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

/** One act in words that never repeat: used to keep numbers a student has watched from coming back. */
export const sign = (a) => [a.k, a.N, a.n, a.depth, a.C, a.S, (a.parts || []).join("+"), a.pole, a.need, a.spar, a.mast, a.a, a.b, a.A].filter((x) => x !== undefined).join(":");
