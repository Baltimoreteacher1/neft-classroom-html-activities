// Long Legs, Low Tide: the mathematics, checked apart from the game's own judging.
//
// Everything here recomputes the world with exact BigInt numbers. For hundreds of seeds per
// act it asks: is every right answer accepted and every wrong one refused, is each sentence
// after a miss true for that exact attempt, do hints stay clear of the answer, do numbers
// change after a miss, and can a player get through without doing the mathematics?

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const DIR = "../../math/games/universe/games/long-legs-low-tide/";
const {
  coils,
  duos,
  fits,
  LEVELS,
  longWay,
  measures,
  patches,
  settled,
  sides,
  sign,
  suits,
  treads,
} = await import(`${DIR}acts.js`);
const { judge } = await import(`${DIR}judge.js`);
const { hintLines } = await import(`${DIR}hints.js`);
const { parse, show, tens } = await import(`${DIR}math.js`);
const { createWorld, MOST, place, rules, UP } = await import(`${DIR}rules.js`);
const { plural, STRINGS } = await import(`${DIR}strings.js`);
const { CATALOG } = await import(`${DIR}catalog.js`);
const { IN } = await import("../../math/games/universe/runtime/sim.js");

const M = 1e6;
const B = (x) => BigInt(Math.round(x));
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (Math.imul(s ^ (s >>> 15), 2246822507) + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 13), 3266489909);
    t ^= t >>> 16;
    return (t >>> 0) / 4294967296;
  };
}
const ACTS = LEVELS.flatMap((acts, l) =>
  acts.map((spec, i) => ({ l, i, spec, id: `level ${l + 1} act ${i + 1}` })),
);
const draw = (spec, s) => (s ? spec.make(rng(s * 7919 + 13)) : spec.first);

/** The set-up of a student who does everything right (one of the right ways). */
function right(a, r = () => 0) {
  const one = (list) => list[Math.floor(r() * list.length)];
  if (a.pick) {
    const [s, q] = one(treads(a));
    return { S: s * 1000, Q: q * M };
  }
  if (a.from && !a.parts.length) {
    const parts = one(duos(a));
    return { ...right(settled(a, { parts }), r), parts };
  }
  if (a.frames && !a.a) {
    const f = a.frames.indexOf(one(suits(a)));
    return { ...right(settled(a, { f }), r), f };
  }
  const set = { n: a.n || 0, deals: [], card: null, rest: null };
  if (a.k === "legs") {
    const ns = fits(a);
    set.n ||= ns[Math.floor(r() * ns.length)];
    let left = 0;
    for (const d of String(a.N)) {
      const have = left * 10 + Number(d);
      const each = (have - (have % set.n)) / set.n;
      set.deals.push({ each, have, ...(a.load ? { load: each * set.n } : {}) });
      left = have % set.n;
    }
    set.card = (a.N - left) / set.n;
    if (a.branch) set.rest = left;
    return set;
  }
  if (a.k === "strides") {
    set.Q = (a.C / a.S) * M;
    if (!a.only) {
      const e = one(measures(a));
      Object.assign(set, { e, P: (a.S / e) * M, T: (a.C / e) * M });
    }
    return set;
  }
  if (a.k === "spine") {
    if (a.way === "join")
      return {
        ...set,
        K: a.need * 1e4,
        ...(a.trays
          ? { c: [Math.floor(a.need / 100), Math.floor(a.need / 10) % 10, a.need % 10] }
          : {}),
      };
    if (a.way === "saw") return { ...set, x: (a.pole - a.need) * 1e4 };
    return r() < 0.5
      ? { ...set, way: "spar", x: (a.need - a.spar) * 1e4 }
      : { ...set, way: "mast", x: (a.mast - a.need) * 1e4 };
  }
  if (a.A) {
    const s = sides(a);
    const [x, y] = s[Math.floor(r() * s.length)];
    return { ...set, a: x * 1000, b: y * 1000 };
  }
  return { ...set, p: patches(a), A: a.a * a.b };
}

/** Is this set-up right? Written from the task's own words, not from judge.js. */
function truth(act, s) {
  const a = settled(act, s);
  if (a.k === "legs") {
    if (s.deals.length < a.sizes.length || s.card === null) return false;
    let got = 0;
    for (let i = 0; i < s.deals.length; i++) {
      const d = s.deals[i];
      if (d.each * s.n > d.have || (d.load !== undefined && d.load !== d.each * s.n)) return false;
      got += d.each * a.sizes[i];
    }
    const q = Math.floor(a.N / s.n);
    if (got !== q || s.card !== q) return false;
    if (a.depth && q <= a.depth) return false;
    return !a.branch || (q < a.branch && s.rest === a.N % s.n);
  }
  if (act.pick) return !!s.S && B(s.S) * B(s.Q) === B(a.C) * 1000n * B(M);
  if (a.k === "strides")
    return (
      B(s.Q) * B(a.S) === B(a.C) * B(M) &&
      (!!a.only || (B(s.T) * B(s.e) === B(a.C) * B(M) && B(s.P) * B(s.e) === B(a.S) * B(M)))
    );
  if (a.k === "spine") {
    const w = B(a.need) * 10000n;
    if (a.from && (a.need < a.lo || a.need > a.hi)) return false;
    if (a.way === "join")
      return B(s.K) === w && (!a.trays || B(s.c[0] * 100 + s.c[1] * 10 + s.c[2]) * 10000n === w);
    const from = a.way === "saw" ? a.pole : s.way === "mast" ? a.mast : a.spar;
    return (s.way === "spar" ? B(from) * 10000n + B(s.x) : B(from) * 10000n - B(s.x)) === w;
  }
  if (a.A) return B(s.a) * B(s.b) === B(a.A) * B(M) && s.a <= a.ga * 1000 && s.b <= a.gb * 1000;
  if (a.frames && (a.a * a.b < a.lo || a.a * a.b > a.hi)) return false;
  const cut = (mm) =>
    String(mm / 1000)
      .replace(".", "")
      .replace(/^0+/, "");
  return B(s.p) === BigInt(cut(a.a)) * BigInt(cut(a.b)) && B(s.A) === B(a.a) * B(a.b);
}

/** Student slips and random changes, applied to a right set-up. */
function spoil(act, r) {
  const pick = (...x) => x[Math.floor(r() * x.length)];
  let a = act;
  let chosen = {};
  if (act.from) chosen = { parts: pick([0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]) };
  else if (act.frames) chosen = { f: pick(0, 1, 2, 3) };
  if (act.from || act.frames) {
    a = settled(act, chosen);
    // Half of the time everything is worked out well, for whatever was chosen.
    if (r() < 0.5) return { ...right(a, r), ...chosen };
  }
  const s = { ...right(a, r), ...chosen };
  const near = (v) =>
    Math.max(
      1,
      Math.round(pick(v + 1, v - 1, v * 10, v / 10, v * 2, v + 10, v * (0.3 + r() * 1.6))),
    );
  if (a.k === "legs") {
    const kind = pick("deal", "load", "card", "card", "zero", "rest", "n", "small");
    if (kind === "n" && !a.n) {
      const n = 2 + Math.floor(r() * 29);
      return right({ ...a, n }, r);
    }
    const i = Math.floor(r() * s.deals.length);
    if (kind === "deal" || (kind === "load" && a.load)) {
      s.deals = s.deals.slice(0, i + 1);
      const d = s.deals[i];
      if (kind === "deal") {
        d.each = Math.min(MOST, d.each + 1 + Math.floor(r() * 3));
        if (d.load !== undefined) d.load = Math.min(d.have, d.each * s.n);
      } else if (d.have) d.load = Math.floor(r() * (d.have + 1));
      if (d.each * s.n <= d.have && (d.load === undefined || d.load === d.each * s.n))
        return right(a, r);
      return s;
    }
    if (kind === "small") {
      // A smaller deal is legal: what stays is snapped and comes back as ten times as many.
      let left = 0;
      let got = 0;
      s.deals = [...String(a.N)].map((c, j) => {
        const have = left * 10 + Number(c);
        const each = Math.min(MOST, Math.max(0, Math.floor(have / s.n) - (r() < 0.4 ? 1 : 0)));
        left = have - each * s.n;
        got += each * a.sizes[j];
        return { each, have, ...(a.load ? { load: each * s.n } : {}) };
      });
      s.card = pick(got, Number(String(got).replaceAll("0", "")), Math.floor(a.N / s.n));
      if (a.branch) s.rest = left;
      return s;
    }
    if (kind === "zero") s.card = Number(String(s.card).replaceAll("0", ""));
    else if (kind === "rest" && a.branch) s.rest = near(s.rest);
    else s.card = near(s.card);
    return s;
  }
  if (a.pick) {
    if (r() < 0.5) s.Q = pick(1, 2, 3, 4, 5, 6, 7, 8, 9) * M;
    else s.S = Math.min(a.hi, pick(100, 210, 1200, 1300, 500, a.C / 10)) * 1000;
    return s;
  }
  if (a.k === "strides") {
    const kind = pick("Q", "T", "P", "swap", "one", "units", "cord", "digits");
    if (!a.only && kind === "cord") s.e = pick(...coils(a));
    if (!a.only && kind === "digits") [s.P, s.T] = [1 * M, (a.C / a.S) * M];
    if (kind === "cord" || kind === "digits") return s;
    if (kind === "swap" && !a.only) [s.P, s.T] = [s.T, s.P];
    else if (kind === "one") s.Q = Math.round((M * a.S) / a.C);
    else if (kind === "units" && !a.only) s.T = pick(s.T * 10, s.T / 10, s.T * 100);
    else if (kind === "T" && !a.only) s.T = near(s.T / M) * M;
    else if (kind === "P" && !a.only) s.P = Math.max(3, near(s.P / M)) * M;
    else s.Q = pick(near(s.Q / M) * M, Math.round(s.Q * (0.02 + r() * 2)));
    return s;
  }
  if (a.k === "spine") {
    if (a.way !== "join") {
      s.x = pick(near(s.x / 1e4) * 1e4, Math.round(s.x * (0.3 + r())), a.need * 1e4);
      if (a.way === "saw" && r() < 0.3) {
        const [p, q] = [String(a.pole).padStart(4, "0"), String(a.need).padStart(4, "0")];
        s.x = Number([...p].map((c, i) => Math.abs(c - q[i])).join("")) * 1e4;
      }
      const from = a.way === "saw" ? a.pole : a.mast;
      s.x = Math.min(s.x, from * 1e4 - 1e4);
      return s;
    }
    if (a.trays && r() < 0.5) {
      const p = a.parts[Math.floor(r() * 2)];
      const t = Math.floor(p / 10) % 10;
      if (r() < 0.6) s.c = [s.c[0], s.c[1] - t, s.c[2] + t];
      else s.c[Math.floor(r() * 3)] += pick(1, -1, 3);
      s.c = s.c.map((x) => Math.max(0, x));
    } else {
      const digitsOf = (x) => String(x / 100).replace(".", "");
      const most = Math.max(...a.parts.map((x) => (String(x / 100).split(".")[1] || "").length));
      const flush = a.parts.reduce((z, x) => z + Number(digitsOf(x)), 0) * 10 ** (2 - most);
      s.K = pick(near(a.need) * 1e4, flush * 1e4);
    }
    return s;
  }
  if (a.A) {
    if (r() < 0.5) s.a = near(s.a / 1e4) * 1e4;
    else s.b = near(s.b / 1e4) * 1e4;
    if (r() < 0.2) [s.a, s.b] = [s.b, s.a];
    return s;
  }
  if (r() < 0.4) s.p = near(s.p);
  else s.A = pick(s.A * 10, s.A / 10, s.A / 100, s.A * 100, near(s.A / 100) * 100);
  if (r() < 0.1) {
    const cut = (mm) => Number(String(mm / 1000).replace(".", ""));
    s.p = cut(a.a) + cut(a.b);
  }
  s.A = Math.round(s.A);
  return s;
}

// ---------- what each sentence claims ----------
const leg = (a, s) => s.deals.reduce((z, d, i) => z + d.each * a.sizes[i], 0);
const lastDeal = (s) => s.deals.at(-1);
const reach = (a, s) => {
  const need = a.C / a.S;
  const cord = a.only ? need : s.T / s.P;
  return { need, cord, boards: s.Q / M };
};
const eq = (x, y) => Math.abs(x - y) <= 1e-9 * Math.max(1, Math.abs(y));
const spineLen = (a, s) =>
  a.way === "join"
    ? a.trays
      ? s.c[0] * 100 + s.c[1] * 10 + s.c[2]
      : a.need
    : (s.way === "spar" ? a.spar : a.pole || a.mast) + (s.way === "spar" ? 1 : -1) * (s.x / 1e4);
const CLAIM = {
  whyDry: (a, s, v) => {
    const d = lastDeal(s);
    return (
      v.n === s.n &&
      v.each === d.each &&
      v.size === a.sizes[s.deals.length - 1] &&
      d.each * s.n > d.have
    );
  },
  whyLoadLow: (_a, s, v) => v.load === lastDeal(s).load && v.load < v.n * v.each && v.n === s.n,
  whyLoadHigh: (_a, s, v) =>
    v.load === lastDeal(s).load && v.load > v.n * v.each && v.load <= lastDeal(s).have,
  whyMore: (a, s) =>
    lastDeal(s).have - lastDeal(s).each * s.n >= s.n && leg(a, s) < Math.floor(a.N / s.n),
  whyZero: (a, s, v) => {
    const none = [...String(leg(a, s))].filter(
      (c, i, all) => c === "0" && s.deals[a.sizes.length - all.length + i].each === 0,
    ).length;
    return (
      v.card === s.card &&
      none === 1 &&
      s.card < leg(a, s) &&
      String(s.card) === String(leg(a, s)).replace("0", "")
    );
  },
  whyCardShort: (a, s, v) => v.card === s.card && s.card < leg(a, s),
  whyCardLong: (a, s, v) => v.card === s.card && s.card > leg(a, s),
  whyRest: (_a, s, v) => v.rest === s.rest && s.rest !== lastDeal(s).have - lastDeal(s).each * s.n,
  whyFlood: (a, s, v) =>
    v.leg === leg(a, s) && v.leg === s.card && v.leg <= a.depth && v.depth === a.depth,
  whyDryDrum: (a, s, v) =>
    v.leg === leg(a, s) && v.leg === s.card && v.leg >= a.branch && v.branch === a.branch,
  whyOrder: (a, s) => s.T < s.P && s.P * s.e === a.C * M && s.T * s.e === a.S * M,
  whyDrum: (a, s, v) =>
    s.P * s.e !== a.S * M &&
    v.S === show(a.S * 1000) &&
    B(Number(v.P) * s.e) === B(Number(v.d) * 1000) &&
    v.e === show(s.e * 1000),
  whyNoStep: (_a, s, v) => s.T < s.P && v.T === show(s.T) && v.P === show(s.P),
  whyCordShort: (a, s, v) => {
    const { need, cord, boards } = reach(a, s);
    return (
      cord < need &&
      cord <= boards &&
      v.n >= 1 &&
      v.n === Math.floor(cord + 1e-9) &&
      v.T === show(s.T) &&
      v.P === show(s.P)
    );
  },
  whyCordLong: (a, s) =>
    reach(a, s).cord > reach(a, s).need && reach(a, s).boards >= reach(a, s).need,
  whyOrderOne: (a, s, v) => s.Q < M && v.Q === show(s.Q) && Math.abs(s.Q / M - a.S / a.C) < 1e-6,
  whyNoBoard: (_a, s, v) => s.Q < M && v.Q === show(s.Q),
  whyBoardsFew: (a, s, v) =>
    reach(a, s).boards < reach(a, s).need &&
    reach(a, s).boards < reach(a, s).cord &&
    v.n >= 1 &&
    v.n === Math.floor(s.Q / M),
  whyBoardsMany: (a, s, v) => reach(a, s).boards > reach(a, s).need && v.Q === show(s.Q),
  whyTray: (a, s, v) =>
    a.parts.some((p) => show(p * 1e4) === v.num && Math.floor(p / 10) % 10 === v.d && v.d > 0) &&
    spineLen(a, s) !== a.need,
  whyFetchLess: (a, s) => spineLen(a, s) < a.need,
  whyFetchMore: (a, s) => spineLen(a, s) > a.need,
  // A chord under 0.72 of the arc bends it past three quarters of a half circle.
  whyRightEnds: (a, s, v) =>
    v.K === show(s.K) && s.K / 1e4 < 0.72 * a.need && spineLen(a, s) === a.need,
  whyCableShort: (a, s, v) => v.K === show(s.K) && s.K < a.need * 1e4 && spineLen(a, s) === a.need,
  whyCableLong: (a, s, v) => v.K === show(s.K) && s.K > a.need * 1e4 && spineLen(a, s) === a.need,
  whySpineShort: (a, s, v) =>
    v.R === show(s.K) &&
    s.K === spineLen(a, s) * 1e4 &&
    s.K < a.lo * 1e4 &&
    v.lo === show(a.lo * 1e4),
  whySpineLong: (a, s, v) =>
    v.R === show(s.K) &&
    s.K === spineLen(a, s) * 1e4 &&
    s.K > a.hi * 1e4 &&
    v.hi === show(a.hi * 1e4),
  whyMatSmall: (a, s, v) =>
    v.A === show(s.A) && s.A === a.a * a.b && s.A < a.lo && v.lo === show(a.lo),
  whyMatLarge: (a, s, v) =>
    v.A === show(s.A) && s.A === a.a * a.b && s.A > a.hi && v.hi === show(a.hi),
  whyAddLess: (a, s, v) => s.way === "spar" && v.x === show(s.x) && spineLen(a, s) < a.need,
  whyAddMore: (a, s, v) => s.way === "spar" && v.x === show(s.x) && spineLen(a, s) > a.need,
  whySawWhole: (a, s, v) => v.x === show(s.x) && s.x === a.need * 1e4,
  whyBorrow: (a, s, v) =>
    v.x === show(s.x) &&
    spineLen(a, s) !== a.need &&
    [10, 1].some((p) => Math.floor((a.pole || a.mast) / p) % 10 < Math.floor(a.need / p) % 10),
  whySawLess: (a, s, v) => s.way !== "spar" && v.x === show(s.x) && spineLen(a, s) > a.need,
  whySawMore: (a, s, v) => s.way !== "spar" && v.x === show(s.x) && spineLen(a, s) < a.need,
  whyAdded: (a, s, v) =>
    v.p === s.p &&
    s.p ===
      Number(String(a.a / 1000).replace(".", "")) + Number(String(a.b / 1000).replace(".", "")),
  whyFewPatches: (a, s, v) => v.p === s.p && s.p < patches(a),
  whyManyPatches: (a, s, v) => v.p === s.p && s.p > patches(a),
  whyReedLess: (a, s, v) => v.A === show(s.A) && s.A < a.a * a.b,
  whyReedMore: (a, s, v) => v.A === show(s.A) && s.A > a.a * a.b,
  whyLong: (a, s, v) => v.a === show(s.a) && s.a > a.ga * 1000 && v.ga === show(a.ga * 1000),
  whyWide: (a, s, v) => v.b === show(s.b) && s.b > a.gb * 1000 && v.gb === show(a.gb * 1000),
  whySink: (a, s) => s.a * s.b < a.A * M,
  whyHigh: (a, s) => s.a * s.b > a.A * M,
};
const TAGGED = {
  "division-quotient-missing-zero": (a, s) =>
    s.card === Number(String(Math.floor(leg(a, s))).replaceAll("0", "")),
  "op-reversed-division": (a, s) =>
    eq((a.only ? a.C / a.S : s.T / s.P) * (a.C / a.S), 1) ||
    Math.abs((s.Q / M) * (a.C / a.S) - 1) < 1e-4,
  "op-reversed-subtraction": (a, s) => s.x > 0 && spineLen(a, s) !== a.need,
  "op-added-instead-of-multiplied": (a, s) =>
    a.A ? s.a + s.b === a.A || 2 * (s.a + s.b) === a.A : CLAIM.whyAdded(a, s, { p: s.p }),
  "decimal-place-value": () => true,
};
const fill = (lang, key, vars) => {
  assert.ok(STRINGS[lang][key], `${lang}.${key} is missing`);
  const out = plural(STRINGS[lang][key], vars).replace(/\{(\w+)\}/g, (_, k) => {
    assert.notEqual(vars[k], undefined, `${key} needs {${k}}`);
    return vars[k];
  });
  assert.ok(!/NaN|undefined|Infinity|\be[-+]\d/.test(out), out);
  return out;
};

test("typed numbers are read exactly, and nothing is a float", () => {
  assert.equal(parse("0.045").v, 45000);
  assert.equal(parse(".5").v, 500000);
  assert.equal(parse("9,15").v, 9150000);
  assert.equal(parse("1,072", true).v, 1072 * M);
  assert.equal(parse("1,072").error, "group");
  assert.equal(parse("2.0", true).v, 2 * M);
  for (const [t, whole, e] of [
    ["", false, "empty"],
    ["3x", false, "read"],
    ["1.2.3", false, "read"],
    ["2.5", true, "whole"],
    ["0.0000001", false, "fine"],
    ["12345678", false, "big"],
    ["-3", false, "read"],
  ])
    assert.equal(parse(t, whole).error, e, t);
  for (let i = 0; i < 4000; i++) assert.equal(parse(show(i * 997)).v, i * 997);
  assert.equal(tens(3600, 36), 2);
  assert.equal(tens(36, 3600), -2);
  assert.equal(tens(7, 5), null);
});

test("every right answer is accepted: 400 seeds an act", () => {
  for (const { spec, id } of ACTS)
    for (let s = 0; s < 400; s++) {
      const a = draw(spec, s);
      const r = rng(s + 5);
      for (let k = 0; k < 4; k++) {
        const set = right(a, r);
        assert.ok(!set.deals?.some((d) => d.each > MOST), "a right deal is never more than nine");
        assert.ok(truth(a, set), `${id} seed ${s}: the test's own answer is wrong ${sign(a)}`);
        assert.equal(judge(a, set).ok, true, `${id} seed ${s}: ${JSON.stringify(set)}`);
      }
      if (a.k === "legs")
        for (const n of a.n ? [a.n] : fits(a)) assert.equal(longWay(a.N, n).at(-1).left, a.N % n);
      if (a.A) for (const [x, y] of sides(a)) assert.ok(judge(a, { a: x * 1000, b: y * 1000 }).ok);
    }
});

test("no wrong answer is accepted, and every sentence after it is true: 350 seeds an act", () => {
  const seen = new Set();
  let wrong = 0;
  for (const { spec, id } of ACTS)
    for (let s = 0; s < 350; s++) {
      const a = draw(spec, s);
      const r = rng(s * 31 + 7);
      for (let k = 0; k < 24; k++) {
        const set = spoil(a, r);
        const ok = truth(a, set);
        const res = judge(a, set);
        const as = settled(a, set);
        const where = `${id} ${sign(a)} ${JSON.stringify(set)} -> ${res.key}`;
        assert.equal(res.ok, ok, where);
        if (ok) continue;
        wrong++;
        seen.add(res.key);
        assert.ok(CLAIM[res.key], `no claim written for ${res.key}`);
        assert.ok(CLAIM[res.key](as, set, res.vars), `not true: ${where}`);
        if (res.tag) assert.ok(TAGGED[res.tag](as, set), `tag ${res.tag}: ${where}`);
        for (const lang of ["en", "es"]) fill(lang, res.key, res.vars);
      }
    }
  assert.ok(wrong > 100000, `${wrong} wrong set-ups`);
  for (const key of Object.keys(CLAIM)) assert.ok(seen.has(key), `${key} is never said`);
  for (const key of Object.keys(STRINGS.en).filter((k) => /^why/.test(k)))
    assert.ok(CLAIM[key], `${key} has no claim`);
});

test("hints name the method and one step, and never hold an answer", () => {
  for (const { spec, id } of ACTS)
    for (let s = 0; s < 400; s++) {
      const act = draw(spec, s);
      const full = right(act, rng(s));
      // Once with nothing chosen yet, once with the student's choice on the bench.
      for (const a of act.from || act.frames ? [act, settled(act, full)] : [act]) hold(a, full, id);
    }
});
function hold(a, full, id) {
  const stages = [];
  if (a.k !== "legs")
    stages.push([
      full,
      a.k === "strides"
        ? a.pick
          ? treads(a).flatMap(([s, q]) => [s / 1000, q])
          : [full.Q / M, ...measures(a).flatMap((e) => [a.S / e, a.C / e])]
        : a.k === "spine"
          ? a.way === "join"
            ? a.from && !a.need
              ? duos(a).map(([i, j]) => (a.from[i] + a.from[j]) / 100)
              : [a.need / 100]
            : a.way === "saw"
              ? [(a.pole - a.need) / 100]
              : [(a.need - a.spar) / 100, (a.mast - a.need) / 100]
          : a.A || !a.a
            ? []
            : [patches(a), (a.a * a.b) / M],
    ]);
  else {
    if (!a.n) stages.push([{ n: 0, deals: [], have: [] }, fits(a)]);
    for (let i = 0; i <= a.sizes.length; i++) {
      const have = full.deals.map((d) => d.have);
      const each = full.deals[i]?.each;
      stages.push([
        { n: full.n, deals: full.deals.slice(0, i), have },
        i < a.sizes.length ? (each === full.n || a.sizes[i] === each ? [] : [each]) : [full.card],
      ]);
    }
  }
  for (const [set, answers] of stages)
    for (const lang of ["en", "es"]) {
      const lines = hintLines(a, set, (k, v) => fill(lang, k, v || {}));
      assert.ok(lines.length >= 1 && lines.length <= 2);
      for (const line of lines) {
        // Numbers the task itself prints are not a leak.
        const printed = fill(lang, "sTray", {
          size: a.sizes?.[set.deals?.length] ?? 0,
          n: set.n ?? 0,
        });
        const given = new Set((printed.match(/\d+(\.\d+)?/g) || []).map(Number));
        for (const m of line.match(/\d+(\.\d+)?/g) || [])
          assert.ok(
            !answers.some((x) => eq(x, Number(m))) || (a.k === "legs" && given.has(Number(m))),
            `${id} ${sign(a)}: "${line}" holds ${m}`,
          );
      }
      if (a.A) {
        // The trial length must not finish the job.
        const t = Number(lines[1].match(/\d+(\.\d+)?/)[0]) * 1000;
        assert.ok(!sides(a).some(([x]) => x === t), `${id}: length ${t} works`);
      }
      if (a.frames && !a.a) {
        const [x, y] = lines[1].match(/\d+(\.\d+)?/g).map(Number);
        assert.ok(!suits(a).some(([p, q]) => eq(p, x * 1000) && eq(q, y * 1000)), id);
      }
    }
}

test("new numbers are as hard as the first ones", () => {
  for (const { spec, id } of ACTS) {
    const seen = new Set();
    for (let s = 1; s <= 1000; s++) seen.add(sign(draw(spec, s)));
    assert.ok(seen.size >= 15, `${id}: only ${seen.size} different sets`);
  }
  const zeros = (a) => String(a.N / a.n).split("0").length - 1;
  for (let s = 0; s < 400; s++) {
    for (const [l, i] of [
      [0, 1],
      [0, 2],
      [1, 0],
    ])
      assert.equal(zeros(draw(LEVELS[l][i], s)), 0);
    for (const i of [0, 1, 2]) assert.equal(zeros(draw(LEVELS[2][i], s)), 1);
    const first = draw(LEVELS[0][0], s);
    assert.ok(
      longWay(first.N, 2).every((x) => x.left === 0),
      "two legs never need a snap",
    );
    assert.ok(fits(first).length >= 2 && fits(first)[0] === 2, "but more legs are possible");
    assert.ok(treads(draw(LEVELS[3][0], s)).length >= 2, "more than one stride works");
    assert.equal(duos(draw(LEVELS[6][0], s)).length, 2);
    assert.equal(suits(draw(LEVELS[9][0], s)).length, 2);
    const room = draw(LEVELS[4][0], s);
    assert.ok(
      room.S / 10 > 20 && measures(room).length >= 1 && measures(room).length <= 2,
      "hundredths never fit the small drum",
    );
    const saw = draw(LEVELS[6][1], s);
    assert.ok(
      saw.pole % 10 < saw.need % 10 &&
        Math.floor(saw.pole / 10) % 10 > Math.floor(saw.need / 10) % 10,
      "one cane has to be snapped, as in 12.6 - 8.35",
    );
    for (const i of [0, 1])
      assert.ok(sides(draw(LEVELS[10][i], s)).length >= 2, "more than one mat works");
  }
});

// ---------- players who do not do the mathematics ----------
const RUNS = 1500;
const key = (set) =>
  JSON.stringify([
    set.n,
    set.deals?.map((d) => [d.each, d.load]),
    set.card,
    set.rest,
    set.P,
    set.T,
    set.Q,
    set.c,
    set.K,
    set.x,
    set.p,
    set.A,
    set.a,
    set.b,
    set.S,
    set.parts,
    set.f,
  ]);
const wins = (l, i, bot) => {
  let n = 0;
  for (let s = 1; s <= RUNS; s++) {
    const a = draw(LEVELS[l][i], s);
    const set = bot(a, rng(s * 17));
    if (set && truth(a, set) && judge(a, set).ok) n++;
  }
  return n / RUNS;
};
const cut = (mm) => Number(String(mm / 1000).replace(".", ""));
const BOTS = {
  strides: {
    // With the same number of places this is the method itself, so only the other acts count.
    "printed digits, points dropped": (a) =>
      !a.pick &&
      show(a.C * 1000).split(".")[1]?.length !== show(a.S * 1000).split(".")[1]?.length && {
        ...drive(a),
        Q: Math.round((cut(a.C) / cut(a.S)) * M),
      },
    // One pin, and as many teeth as strides: the lengths are never measured.
    "one pin": (a) => (a.only ? null : { ...right(a), P: M, T: right(a).Q }),
    "ten boards of a tenth": (a) => (a.pick && a.max >= 10 ? { S: a.C * 100, Q: 10 * M } : null),
    "longest stride": (a) => (a.pick ? { S: a.hi * 1000, Q: Math.round(a.C / a.hi) * M } : null),
    "most boards, stride by eye": (a, r) =>
      a.pick
        ? { S: Math.round((a.C / a.max / 50) * (0.9 + r() * 0.2)) * 50000, Q: a.max * M }
        : null,
    multiplied: (a) => ({ ...drive(a), Q: Math.round(((a.C * a.S) / M) * M) }),
    // The stride is not drawn before the ride, so a look at the picture is this rough at best.
    "eyeball within a quarter": (a, r) =>
      !a.pick && {
        ...drive(a),
        Q: Math.round((a.C / a.S) * (0.75 + r() * 0.5)) * M,
      },
    "the parent's number": (a) => (a.pC ? { Q: (a.pC / a.pS) * M } : null),
  },
  spine: {
    "right ends together": (a) =>
      a.way === "join" && !a.from
        ? {
            K: a.parts.reduce((s, p) => s + Number(show(p * 1e4).replace(".", "")), 0) * 1e4,
            ...cs(a),
          }
        : null,
    "larger digit minus smaller": (a) => {
      if (a.way === "join") return null;
      const [p, q] = [String(a.pole || a.mast).padStart(4, "0"), String(a.need).padStart(4, "0")];
      return {
        way: a.mast ? "mast" : "",
        x: Number([...p].map((c, i) => Math.abs(c - q[i])).join("")) * 1e4,
      };
    },
    "any two parts, right ends together": (a, r) => {
      if (!a.from) return null;
      const parts = [Math.floor(r() * 2), 2 + Math.floor(r() * 2)];
      const b = settled(a, { parts });
      return { ...right(b), parts, K: b.parts.reduce((s, p) => s + cut(p * 10), 0) * 1e4 };
    },
    "eyeball to 5 cm": (a, r) => {
      const v = right(a);
      const off = Math.round((r() - 0.5) * 10) * 1e4;
      return a.way === "join" ? { ...v, K: v.K + off } : { ...v, x: v.x + off };
    },
  },
  mat: {
    "always hundredths": (a) => (a.A || a.frames ? null : { p: patches(a), A: patches(a) * 1e4 }),
    "sides added": (a) =>
      a.A || a.frames ? null : { p: cut(a.a) + cut(a.b), A: (a.a + a.b) * 1000 },
    "as wide as the rocks": (a) => (a.A ? { a: a.ga * 1000, b: a.gb * 1000 } : null),
    "longest side, half the width": (a) => (a.A ? { a: a.ga * 1000, b: a.gb * 500 } : null),
    "eyeball to 5 cm": (a, r) =>
      a.A ? { ...right(a, r), b: right(a, r).b + Math.round((r() - 0.5) * 10) * 1e4 } : null,
  },
  legs: {
    "one round every tray": (a) => {
      const n = a.n || 12;
      let left = 0;
      let got = 0;
      const deals = [...String(a.N)].map((c, i) => {
        const have = left * 10 + Number(c);
        const each = have >= n ? 1 : 0;
        left = have - each * n;
        got += each * a.sizes[i];
        return { each, have, ...(a.load ? { load: each * n } : {}) };
      });
      return { n, deals, card: got, rest: left };
    },
    // Divides perfectly, but never asks how many legs suit the water.
    "always fifteen legs": (a) => (a.n ? null : right({ ...a, n: 15 })),
    "always twelve legs": (a) => (a.n ? null : right({ ...a, n: 12 })),
  },
};
const drive = (a) => {
  if (a.only) return {};
  const { e, P, T } = right(a);
  return { e, P, T };
};
const cs = (a) => (a.trays ? { c: right(a).c } : {});

test("no fixed answer and no shortcut gets through", () => {
  const table = [];
  const best = LEVELS.map(() => 1);
  for (const { l, i, spec, id } of ACTS) {
    // The one set-up that is right most often: the best any memorised answer can do.
    const count = new Map();
    for (let s = 1; s <= RUNS; s++) {
      const a = draw(spec, s);
      const all =
        a.k === "legs" && !a.n
          ? fits(a).map((n) => right({ ...a, n }))
          : a.pick
            ? treads(a).map(([s, q]) => ({ S: s * 1000, Q: q * M }))
            : a.A
              ? sides(a).map(([x, y]) => ({ a: x * 1000, b: y * 1000 }))
              : a.k === "strides" && !a.only
                ? [{ Q: right(a).Q }]
                : [right(a)];
      for (const k of new Set(all.map(key))) count.set(k, (count.get(k) || 0) + 1);
    }
    const fixed = Math.max(...count.values()) / RUNS;
    let top = fixed;
    let who = "fixed";
    for (const [who_, bot] of Object.entries(BOTS[spec.first.k])) {
      const w = wins(l, i, bot);
      if (w > top) [top, who] = [w, who_];
    }
    best[l] *= top;
    table.push(
      `${id}: fixed ${(fixed * 100).toFixed(1)}%, best shortcut ${(top * 100).toFixed(1)}% (${who})`,
    );
    assert.ok(top <= 0.25, table.at(-1));
  }
  best.forEach((x, l) => assert.ok(x <= 0.05, `level ${l + 1}: ${(x * 100).toFixed(1)}%`));
  if (process.env.SHOW)
    console.log(
      `${table.join("\n")}\nlevels: ${best.map((x) => `${(x * 100).toFixed(2)}%`).join(" ")}`,
    );
});

// ---------- the world ----------
function run(w, n, mask, events) {
  for (let i = 0; i < n; i++) {
    rules.step(w, mask, i ? mask : 0, events);
  }
}
function commit(w, set, events) {
  if (w.act.k === "legs") {
    if (!w.act.n) rules.apply(w, { type: "legs", n: set.n }, events);
    for (const d of set.deals) rules.apply(w, { type: "deal", each: d.each, load: d.load }, events);
    if (w.phase === "walk")
      rules.apply(w, { type: "commit", v: { card: set.card, rest: set.rest } }, events);
  } else rules.apply(w, { type: "commit", v: set }, events);
}

test("each level can be finished, floats can be taken, and the last one has its ending", () => {
  for (let l = 0; l < LEVELS.length; l++) {
    const w = createWorld(l, 77 + l);
    const events = [];
    for (let i = 0; i < LEVELS[l].length; i++) {
      assert.equal(w.ai, i);
      const g = place(w.act);
      run(w, 900, 0, events);
      rules.apply(w, { type: "goto" }, events);
      run(w, 400, 0, events);
      assert.ok(Math.abs(w.p.x - g.bench) < 0.2 * g.u, "Wren reaches the bench");
      const set = right(w.act, rng(l * 9 + i));
      commit(w, set, events);
      assert.notEqual(w.phase, "walk");
      run(w, UP + 2, 0, events);
      for (let k = 0; k < 900 && w.ai === i && !["end", "gone"].includes(w.phase); k++)
        rules.step(w, IN.RIGHT | (k % 46 === 0 ? IN.JUMP : 0), IN.RIGHT, events);
    }
    assert.equal(events.filter((e) => e.type === "outcome" && e.ok).length, LEVELS[l].length);
    assert.ok(
      events.some((e) => e.type === "float"),
      `level ${l + 1}: no float in reach`,
    );
    if (l === LEVELS.length - 1) {
      const ending = events.length;
      let n = 0;
      while (w.phase === "end" && ++n < 1000) rules.step(w, 0, 0, events);
      assert.ok(n / 60 >= 5 && n / 60 <= 8, `${n / 60} s`);
      assert.ok(events.length > ending);
    }
    assert.equal(events.at(-1).type, "complete");
  }
});

test("after a miss the numbers are new, whichever way the student comes back", () => {
  for (const { l, i, spec } of ACTS)
    for (let s = 1; s <= 40; s++) {
      const w = createWorld(l, s * 101);
      const events = [];
      while (w.ai < i) {
        commit(w, right(w.act), events);
        for (let k = 0; k < 1500 && w.act && w.phase !== "walk"; k++)
          rules.step(w, IN.RIGHT, IN.RIGHT, events);
      }
      const met = [];
      for (let k = 0; k < 5; k++) {
        const now = sign(w.act);
        assert.ok(!met.includes(now), `${now} came back`);
        met.push(now);
        let set;
        let tries = 0;
        do set = spoil(w.act, rng(s * 7 + k * 91 + tries++ * 1009));
        while (truth(w.act, set));
        commit(w, set, events);
        assert.deepEqual(w.old[i], met, "counted at the moment of release");
        for (let j = 0; j < 1500 && w.phase !== "over"; j++)
          rules.step(w, IN.RIGHT, IN.RIGHT, events);
        assert.equal(w.phase, "over", JSON.stringify([w.act, set]));
        // Coming back from an older checkpoint forgets the world, not what was let go.
        if (k % 2) {
          const saved = structuredClone(w.old);
          w.old = {};
          rules.apply(
            w,
            { type: k === 3 ? "renumber" : "again", salt: s * 50 + k, old: saved },
            events,
          );
        } else rules.apply(w, { type: "again", salt: s * 50 + k }, events);
        assert.equal(w.phase, "walk");
      }
      assert.ok(spec.first);
    }
});

test("the same moves always give the same world", () => {
  const play = () => {
    const w = createWorld(3, 9);
    const ev = [];
    commit(w, { S: 1.2 * M, Q: 3 * M }, ev);
    run(w, 700, IN.RIGHT, ev);
    rules.apply(w, { type: "again", salt: 4 }, ev);
    run(w, 200, IN.RIGHT, ev);
    return JSON.stringify([w, ev]);
  };
  assert.equal(play(), play());
  const w = createWorld(4, 3);
  assert.deepEqual(JSON.parse(JSON.stringify(w)), w, "the world is plain data");
});

test("where the creature stops is where the boards or the cord end", () => {
  for (let s = 1; s < 60; s++) {
    const w = createWorld(3, s);
    w.act = draw(LEVELS[3][1], s);
    const n = w.act.C / w.act.S;
    const ev = [];
    commit(w, { Q: (n - 3) * M, e: 100, P: (w.act.S / 100) * M, T: (w.act.C / 100) * M }, ev);
    run(w, 900, IN.RIGHT, ev);
    assert.ok(Math.abs(w.pos - ((n - 3) * w.act.S) / 1000) < 1e-3);
  }
});

test("words: both languages, two sentences at most, tags that exist", () => {
  assert.deepEqual(Object.keys(STRINGS.en).sort(), Object.keys(STRINGS.es).sort());
  const holes = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
  for (const k of Object.keys(STRINGS.en)) {
    if (k !== "whyLoadHigh")
      assert.deepEqual(
        [...new Set(holes(STRINGS.en[k]).split(","))],
        [...new Set(holes(STRINGS.es[k]).split(","))],
        k,
      );
    for (const lang of ["en", "es"]) {
      const s = STRINGS[lang][k].replace(/\d\.\d/g, "0").replace(/…/g, "");
      assert.ok(
        s.split(/[.!?]+(?:\s|$)/).filter((x) => x.trim()).length <= 2,
        `${lang}.${k}: more than two sentences`,
      );
      assert.ok(!/\d,\d/.test(STRINGS[lang][k]), `${lang}.${k}: decimals use a point`);
    }
  }
  const labels = readFileSync(
    new URL("../../data/misconception-labels.json", import.meta.url),
    "utf8",
  );
  for (const tag of Object.keys(TAGGED)) assert.ok(labels.includes(`"${tag}"`), tag);
  assert.equal(CATALOG.length, LEVELS.length);
  assert.equal(new Set(CATALOG.map((c) => c.id)).size, 12);
});

test("one is one: words that count agree with their number in both languages", () => {
  // Counts that can never be one, with the reason in the acts: legs (2 or more), room, pins for a whole stride, boards on the rack.
  const many = {
    n: /^(oLegs|hLegs|hZero|sTray|whyDry|whyLoad|whyMore|h2LegsRound)/,
    any: /^(t|s|room|max|q)$/,
  };
  const nouns =
    /(^|[^\d.])1 (canes|legs|front legs|strides|full strides|pins|teeth|boards|patches|bundles|loose canes|square meters|cañas|patas|pasos|clavijas|dientes|tablas|cuadros|atados|metros|décimas)\b/;
  for (const lang of ["en", "es"])
    for (const [k, s] of Object.entries(STRINGS[lang])) {
      const vars = {};
      for (const [, v] of s.matchAll(/\{(\w+)/g))
        vars[v] =
          many.any.test(v) ||
          (v === "n" && many.n.test(k)) ||
          (/^[PT]$/.test(v) && /^whyCord/.test(k)) ||
          (v === "Q" && k === "whyBoardsMany") ||
          (v === "p" && k === "whyAdded") ||
          (v === "P" && k === "whyNoStep")
            ? 5
            : 1;
      const one = fill(lang, k, vars);
      assert.ok(!nouns.test(one), `${lang}.${k}: "${one}"`);
      assert.ok(!/[|{}]/.test(one), one);
    }
  assert.match(fill("en", "whyBoardsFew", { n: 1 }), /1 full stride\./);
  assert.match(fill("en", "whyBoardsFew", { n: 2 }), /2 full strides\./);
  assert.match(fill("es", "whyLoadLow", { load: 1, n: 12, each: 1 }), /1 caña\./);
  assert.match(fill("es", "whyBoardsFew", { n: 1 }), /1 paso completo\./);
});

test("a leg takes at most nine canes of one size", () => {
  const w = createWorld(0, 5);
  const ev = [];
  rules.apply(w, { type: "legs", n: 2 }, ev);
  rules.apply(w, { type: "deal", each: 0 }, ev);
  rules.apply(w, { type: "deal", each: 0 }, ev);
  assert.equal(w.set.have[2], 846);
  rules.apply(w, { type: "deal", each: 423 }, ev);
  assert.equal(w.set.deals.length, 2, "423 small canes a leg is not a deal");
  assert.equal(w.phase, "walk", "and not a miss either");
  rules.apply(w, { type: "gather" }, ev);
  rules.apply(w, { type: "gather" }, ev);
  assert.equal(w.set.deals.length, 0);
  commit(w, right({ ...w.act, n: 2 }), ev);
  assert.equal(w.res.ok, true, "the cane that was gathered back is all there");
});

test("pins and teeth have a length: the right ratio alone does not walk", () => {
  for (const [l, i] of [
    [3, 1],
    [3, 2],
    [4, 0],
    [5, 0],
    [5, 1],
    [5, 2],
  ])
    for (let s = 0; s < 200; s++) {
      const a = draw(LEVELS[l][i], s);
      const n = a.C / a.S;
      for (const e of coils(a))
        for (let p = 1; p <= 30; p++) {
          const res = judge(a, { e, P: p * M, T: p * n * M, Q: n * M });
          assert.equal(res.ok, p * e === a.S, `${sign(a)} ${p} pins of ${e} mm`);
        }
    }
});

test("the frame on the bench has one scale: sides, marks and the one patch", async () => {
  const { matDesk } = await import(`${DIR}desk.js`);
  for (const [l, i] of [
    [9, 0],
    [9, 1],
    [11, 0],
    [11, 1],
  ])
    for (let s = 0; s < 60; s++)
      for (const [w, h] of [
        [820, 560],
        [330, 90],
      ]) {
        const act = draw(LEVELS[l][i], s);
        const a = settled(act, right(act));
        const rects = [];
        const words = [];
        const ctx = new Proxy(
          {},
          {
            get: (_, k) =>
              k === "fillRect"
                ? (...x) => rects.push(x)
                : k === "fillText"
                  ? (x) => words.push(x)
                  : k === "measureText"
                    ? () => ({ width: 10 })
                    : () => {},
            set: () => true,
          },
        );
        matDesk(ctx, a, {}, { x: 0, y: 0, w, h }, 0, {}, () => "");
        // Whatever stands for an area shares the frame's pixels per metre; a lone "1 m²" beside it would not.
        assert.equal(rects.length, 2, "the frame and one patch, nothing at another scale");
        assert.ok(!words.some((x) => x.includes("m²")));
        const [frame, patch] = rects;
        const k = frame[2] / a.a;
        assert.ok(Math.abs(frame[3] / a.b - k) < 1e-9 && k > 0, "both sides at one scale");
        const small = (mm) => 1000 / 10 ** (String(mm / 1000).split(".")[1] || "").length;
        assert.ok(Math.abs(patch[2] / k - small(a.a)) < 1e-6, "patch length");
        assert.ok(Math.abs(patch[3] / k - small(a.b)) < 1e-6, "patch width");
        assert.ok(frame[0] + frame[2] <= w && frame[1] + frame[3] <= h, "it fits");
      }
});

test("which frames and parts are right cannot be told by looking", () => {
  const rate = (l, pick, ok) => {
    let n = 0;
    for (let s = 1; s <= 2000; s++) {
      const a = LEVELS[l][0].make(rng(s * 7919 + 13));
      if (ok(a).includes(pick(a))) n++;
    }
    return n / 2000;
  };
  const size = ([x, y]) => x * y;
  for (const [name, by] of Object.entries({
    area: size,
    length: (f) => f[0],
    width: (f) => f[1],
    round: (f) => f[0] + f[1],
  }))
    for (let k = 0; k < 4; k++) {
      const x = rate(9, (a) => [...a.frames].sort((p, q) => by(p) - by(q))[k], suits);
      assert.ok(x < 0.62, `frame ${k + 1} by ${name}: ${(x * 100).toFixed(0)}%`);
    }
  for (let k = 0; k < 4; k++) assert.ok(rate(9, (a) => a.frames[k], suits) < 0.62, `button ${k}`);
  const both = (a) => duos(a).map((d) => [...d].sort().join());
  for (const [i, j] of [
    [0, 1],
    [0, 2],
    [0, 3],
    [1, 2],
    [1, 3],
    [2, 3],
  ]) {
    const ranked = (a) => {
      const o = [0, 1, 2, 3].sort((x, y) => a.from[x] - a.from[y]);
      return [o[i], o[j]].sort().join();
    };
    const x = rate(6, ranked, both);
    assert.ok(x < 0.62, `parts ${i + 1} and ${j + 1} by length: ${(x * 100).toFixed(0)}%`);
    assert.ok(rate(6, () => `${i},${j}`, both) < 0.62, `buttons ${i} and ${j}`);
  }
});

test("every exact stride for a channel can be typed", () => {
  for (let s = 0; s < 400; s++) {
    const a = draw(LEVELS[3][0], s);
    for (let q = 1; q <= a.max; q++) {
      const stride = a.C / q;
      // A stride whose decimal ends is one the bench cuts and the judge accepts.
      if (stride > a.hi || !Number.isInteger((a.C * 1000) / q)) continue;
      const typed = parse(String(Number((stride / 1000).toFixed(6)))).v;
      assert.equal(typed % 100, 0, `${a.C} / ${q}: the bench refuses ${typed}`);
      assert.ok(judge(a, { S: typed, Q: q * M }).ok, `${a.C} / ${q}`);
      assert.ok(treads(a).some(([, b]) => b === q));
    }
  }
  const a = { ...LEVELS[3][0].first, C: 5700 };
  assert.ok(judge(a, { S: parse("0.7125").v, Q: 8 * M }).ok, "5.7 m in 8 strides");
});
