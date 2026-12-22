// Ratio Rush — the acts. Pure: no DOM, no world. One entry per kind of signal:
//   pool(variant, rnd)   the sets of numbers this signal can deal
//   fields(form)         what the student writes (nothing preset)
//   refuse(form, v)      a value the engine cannot take: no run, no miss
//   judge(form, v)       { ok, key, vars, misconception }
//   minutes(form, v)     for runs that are trains in motion: how long the slowest takes
// A value `v` is { key: fraction { n, d } } or { key: "chosen word" }. Every
// comparison is a cross-product; nothing is rounded.

import { amountText, compareAmounts, gcd, timeFor } from "./math.js";

/** An exact fraction in lowest terms. */
export const F = (n, d = 1) => {
  const g = gcd(n, d);
  return { n: n / g, d: d / g };
};
const times = (a, b) => F(a.n * b.n, a.d * b.d);
const same = (a, b) => compareAmounts(a, b) === 0;
const num = (a) => a.n / a.d;
const isWhole = (a) => a.d === 1;
const txt = amountText;
/** Money as a student writes it: "2.50" for two and a half. */
export const money = (f) => (Number.isInteger(num(f)) ? String(num(f)) : num(f).toFixed(2));

/** Finer than a cent: printed as money it would read as something else. */
const finer = (x) => (x.n * 100) % x.d !== 0;
const pickOf = (rnd, list) => list[Math.floor(rnd() * list.length)];
const between = (rnd, a, b) => a + Math.floor(rnd() * (b - a + 1));

/** Twelve sets of numbers, no two in a row with the same answer. */
function twelve(rnd, make, sign) {
  const out = [];
  for (let i = 0; out.length < 12 && i < 40000; i++) {
    const f = make(out.length);
    if (!f) continue;
    const s = sign(f);
    if (out.length && sign(out.at(-1)) === s) continue;
    if (out.length === 11 && sign(out[0]) === s) continue;
    out.push(f);
  }
  return out;
}

const RATES = [
  [3, 2], [5, 4], [4, 3], [5, 2], [2, 3], [3, 4], [5, 3], [4, 5], [7, 4], [5, 6],
  [7, 3], [3, 5], [7, 5], [2, 5], [8, 5], [6, 7], [7, 2], [4, 7],
];

// ---------- 3-3: keep pace with a partner ----------
const couple = {
  lesson: "3-3",
  mechanic: "equivalent-rates",
  span: 8,
  pool(variant, rnd) {
    return twelve(
      rnd,
      () => {
        const [d, t] = pickOf(rnd, RATES);
        if (variant === 0) return { variant, partner: { d, t } };
        if (variant === 1) return { variant, partner: { d, t }, minT: t * 2 + 1 };
        const k = between(rnd, 2, 4);
        return { variant, partner: { d: d * k, t: t * k } };
      },
      (f) => `${f.partner.d}:${f.partner.t}`,
    );
  },
  fields: () => [
    { key: "d", label: "fMiles" },
    { key: "t", label: "fMinutes" },
  ],
  refuse(f, v) {
    if (!isWhole(v.d) || !isWhole(v.t) || v.d.n < 1 || v.t.n < 1) return "rWhole";
    if (v.d.n > 60 || v.t.n > 60) return "rBig";
    if (f.variant === 0 && v.d.n <= f.partner.d) return "rMore";
    if (f.variant === 1 && v.t.n < f.minT) return "rDial";
    if (f.variant === 2 && v.d.n >= f.partner.d) return "rFewer";
    return null;
  },
  judge(f, v) {
    const d = v.d.n;
    const t = v.t.n;
    const p = f.partner;
    const ok = d * p.t === p.d * t;
    let misconception;
    if (!ok) {
      if (d - p.d === t - p.t) misconception = "ratio-scaled-additively";
      else if (d * p.d === t * p.t) misconception = "ratio-inverted";
    }
    const you = F(8 * t, d);
    const them = F(8 * p.t, p.d);
    return {
      ok,
      key: ok ? "coupled" : compareAmounts(you, them) < 0 ? "coupleEarly" : "coupleLate",
      vars: { you: txt(you), them: txt(them) },
      misconception,
    };
  },
  minutes: (f, v) => Math.max((8 * num(v.t)) / num(v.d), (8 * f.partner.t) / f.partner.d),
};

// ---------- 3-5: two branches, one station ----------
/** Minutes a branch takes. */
export const branchTime = (b) => timeFor(b.rate, b.len);
const junction = {
  lesson: "3-5",
  mechanic: "compare-rates",
  span: 6,
  pool(variant, rnd) {
    const branch = () => {
      const [d, t] = pickOf(rnd, [[8, 3], [5, 2], [6, 2], [7, 3], [6, 3], [8, 2], [9, 2], [4, 2], [4, 3], [3, 2], [5, 3]]);
      const k = between(rnd, 2, 5);
      // whole groups, or a half group more
      const len = d % 2 === 0 && rnd() < 0.3 ? d * k + d / 2 : d * k;
      return { len, rate: { d, t } };
    };
    let want = rnd() < 0.5 ? 1 : 2;
    return twelve(
      rnd,
      () => {
        const upper = branch();
        const lower = branch();
        const c = compareAmounts(branchTime(upper), branchTime(lower));
        if (!c || (c < 0 ? 1 : 2) !== want || upper.len === lower.len) return null;
        // The third signal: the longer branch is the faster one.
        if (variant === 2 && (upper.len > lower.len) !== (want === 1)) return null;
        want = rnd() < 0.5 ? 1 : 2;
        return { variant, upper, lower };
      },
      (f) => `${txt(branchTime(f.upper))}/${txt(branchTime(f.lower))}`,
    );
  },
  fields: () => [
    { key: "upper", label: "fUpper" },
    { key: "lower", label: "fLower" },
    { key: "lever", label: "fLever", pick: [["upper", "pickUpper"], ["lower", "pickLower"]] },
  ],
  refuse(f, v) {
    if (!v.upper.n || !v.lower.n) return "rZero";
    if (num(v.upper) > 90 || num(v.lower) > 90) return "rBig";
    return null;
  },
  judge(f, v) {
    const mine = v.lever;
    const other = mine === "upper" ? "lower" : "upper";
    const off = (side) => compareAmounts(v[side], branchTime(f[side]));
    const wrong = [mine, other].find((s) => off(s));
    if (wrong) {
      const b = f[wrong];
      const p = v[wrong];
      let misconception;
      if (p.n * b.rate.d === b.len * p.d) misconception = "rate-not-per-one";
      else if (p.n * b.rate.t === b.len * b.rate.d * p.d) misconception = "ratio-inverted";
      return {
        ok: false,
        key: `gate${wrong === "upper" ? "Upper" : "Lower"}${off(wrong) > 0 ? "Late" : "Soon"}`,
        vars: { posted: txt(p) },
        misconception,
      };
    }
    const ok = compareAmounts(v[mine], v[other]) < 0;
    return {
      ok,
      key: ok ? "junctionWin" : "junctionLose",
      vars: { you: txt(v[mine]), them: txt(v[other]) },
      misconception: ok ? undefined : "ratio-compared-without-common-basis",
    };
  },
  minutes: (f) => Math.max(num(branchTime(f.upper)), num(branchTime(f.lower))),
};

// ---------- 3-8: two motors, one rack of cells ----------
/** Cells motor `r` (d miles per t cells) needs for `span` miles. */
export const cellsNeeded = (r, span) => F(span * r.t, r.d);
const depot = {
  lesson: "3-8",
  mechanic: "unit-rate",
  span: 8,
  pool(variant, rnd) {
    return twelve(
      rnd,
      () => {
        const motor = () => {
          const t = between(rnd, 2, 5);
          return { d: between(rnd, t + 1, t * 4), t };
        };
        const A = motor();
        const B = motor();
        const span = between(rnd, 12, 48);
        const a = cellsNeeded(A, span);
        const b = cellsNeeded(B, span);
        if (!isWhole(a) || !isWhole(b) || a.n === b.n || gcd(A.d, A.t) > 1 || gcd(B.d, B.t) > 1) return null;
        const lo = Math.min(a.n, b.n);
        const hi = Math.max(a.n, b.n);
        if (lo < 4 || hi > 24 || hi - lo < 2) return null;
        return { variant, A, B, span, rack: between(rnd, lo + 1, hi - 1) };
      },
      (f) => {
        const a = num(cellsNeeded(f.A, f.span));
        const b = num(cellsNeeded(f.B, f.span));
        return `${a < b ? "A" : "B"}${Math.min(a, b)}`;
      },
    );
  },
  fields: () => [
    { key: "motor", label: "fMotor", pick: [["A", "motorA"], ["B", "motorB"]] },
    { key: "cells", label: "fCells" },
  ],
  refuse(f, v) {
    if (!isWhole(v.cells) || v.cells.n < 1) return "rWhole";
    if (v.cells.n > f.rack) return "rRack";
    return null;
  },
  judge(f, v) {
    const r = f[v.motor];
    const reach = F(v.cells.n * r.d, r.t);
    const off = Math.sign(reach.n - f.span * reach.d);
    const other = f[v.motor === "A" ? "B" : "A"];
    const thirsty = compareAmounts(cellsNeeded(r, f.span), cellsNeeded(other, f.span)) > 0;
    return {
      ok: !off,
      key: off < 0 ? "chargeShort" : off > 0 ? "chargeOver" : "chargeExact",
      vars: { reach: txt(reach), span: f.span, cells: v.cells.n },
      misconception: !off
        ? undefined
        : thirsty
          ? "ratio-compared-without-common-basis"
          : v.cells.n * r.d === f.span && r.t > 1
            ? "rate-not-per-one"
            : undefined,
    };
  },
};

// ---------- 3-1: build a freight train ----------
const coprime = [
  [3, 2], [2, 3], [4, 3], [3, 4], [5, 2], [2, 5], [5, 3], [3, 5], [1, 3], [4, 1],
  [3, 1], [1, 4], [5, 4], [4, 5], [1, 2], [2, 1], [5, 1], [1, 5],
];
/** Longest train any siding here takes. */
export const MAX_CARS = 30;
const yard = {
  lesson: "3-1",
  mechanic: "write-ratio",
  span: 8,
  pool(variant, rnd) {
    return twelve(
      rnd,
      () => {
        const [a, b] = pickOf(rnd, coprime);
        const n = a + b;
        if (variant === 0) return { variant, a, b, min: n * 2 - 1, max: Math.min(MAX_CARS, n * 4) };
        // part of the whole: a tank cars in every n cars
        if (variant === 1) return { variant, a, b, min: n * 2 - 1, max: Math.min(MAX_CARS, n * 4) };
        const k = between(rnd, 2, 3);
        if (n * k > 18) return null;
        // 2 : 1 and its kin are read at a glance
        return { variant, a, b, k, min: n * k + 1, max: MAX_CARS };
      },
      (f) => `${f.a}:${f.b}:${f.k || 0}`,
    );
  },
  fields: (f) =>
    f.variant === 1
      ? [
          { key: "x", label: "fTank" },
          { key: "y", label: "fFlat" },
        ]
      : [
          { key: "x", label: "fTimber" },
          { key: "y", label: "fGrain" },
        ],
  refuse(f, v) {
    if (!isWhole(v.x) || !isWhole(v.y)) return "rWhole";
    const n = v.x.n + v.y.n;
    if (n > MAX_CARS) return "rSidingLong";
    if (f.variant === 2 && n < f.min) return "rLonger";
    if (n < f.min) return "rShort";
    if (n > f.max) return "rSidingLong";
    return null;
  },
  judge(f, v) {
    const x = v.x.n;
    const y = v.y.n;
    const ok = x * f.b === y * f.a;
    let misconception;
    if (!ok) {
      if (x * f.a === y * f.b) misconception = "ratio-inverted";
      // part-to-part written where part-to-whole was asked
      else if (f.variant === 1 && x * (f.a + f.b) === y * f.a) misconception = "ratio-as-difference";
      else if (x - y === (f.variant === 2 ? (f.a - f.b) * f.k : f.a - f.b)) misconception = "ratio-scaled-additively";
    }
    const key = ok ? "loaded" : f.variant === 1 ? "yardPart" : f.variant === 2 ? "yardSample" : "yardPair";
    return { ok, key, vars: { x, y, n: x + y, a: f.a, b: f.b, w: f.a + f.b }, misconception };
  },
};

// ---------- 3-2: the better buy ----------
/** Two sellers { q items for c }, unit prices u in quarters of a dollar. */
function sellers(rnd) {
  const one = () => {
    const u = between(rnd, 5, 16); // quarters
    const q = between(rnd, 2, 12);
    const c = F(u * q, 4);
    return isWhole(c) ? { q, c: c.n, u: F(u, 4) } : null;
  };
  const A = one();
  const B = one();
  return A && B && compareAmounts(A.u, B.u) && A.q !== B.q ? { A, B } : null;
}
export const cheaper = (f) => (compareAmounts(f.A.u, f.B.u) < 0 ? "A" : "B");
const SELLER = [
  ["A", "sellerA"],
  ["B", "sellerB"],
];

const market = {
  lesson: "3-2",
  mechanic: "find-unit-rate",
  span: 8,
  pool(variant, rnd) {
    return twelve(rnd, () => {
      const s = sellers(rnd);
      return s && { variant, ...s };
    }, (f) => `${money(f.A.u)}/${money(f.B.u)}`);
  },
  fields: () => [
    { key: "ua", label: "fPriceA", money: true },
    { key: "ub", label: "fPriceB", money: true },
    { key: "pick", label: "fBuy", pick: SELLER },
  ],
  refuse: (f, v) =>
    !v.ua.n || !v.ub.n ? "rZero" : num(v.ua) > 99 || num(v.ub) > 99 ? "rBig" : finer(v.ua) || finer(v.ub) ? "rMoney" : null,
  judge(f, v) {
    for (const [key, s] of [["ua", "A"], ["ub", "B"]]) {
      if (same(v[key], f[s].u)) continue;
      const inverted = same(v[key], F(f[s].q, f[s].c));
      return {
        ok: false,
        key: "priceWrong",
        vars: { s, u: money(v[key]), q: f[s].q, c: f[s].c, got: money(times(v[key], F(f[s].q))) },
        misconception: inverted ? "ratio-inverted" : "rate-not-per-one",
      };
    }
    const ok = v.pick === cheaper(f);
    return {
      ok,
      key: ok ? "bought" : "dearer",
      vars: { s: v.pick },
      misconception: ok ? undefined : "ratio-compared-without-common-basis",
    };
  },
};

const coal = {
  lesson: "3-2",
  mechanic: "find-unit-rate",
  span: 8,
  pool(variant, rnd) {
    return twelve(
      rnd,
      () => {
        const s = sellers(rnd);
        if (!s) return null;
        const need = between(rnd, 6, 20);
        if (need === s.A.q || need === s.B.q) return null;
        if (!isWhole(times(s[cheaper(s)].u, F(need)))) return null;
        return { variant, ...s, need };
      },
      (f) => money(times(f[cheaper(f)].u, F(f.need))),
    );
  },
  fields: () => [
    { key: "pick", label: "fBuy", pick: SELLER },
    { key: "cost", label: "fCost", money: true },
  ],
  refuse: (f, v) => (!v.cost.n ? "rZero" : num(v.cost) > 999 ? "rBig" : finer(v.cost) ? "rMoney" : null),
  judge(f, v) {
    const s = f[v.pick];
    if (v.pick !== cheaper(f))
      return { ok: false, key: "dearer", vars: { s: v.pick }, misconception: "ratio-compared-without-common-basis" };
    const due = times(s.u, F(f.need));
    const c = compareAmounts(v.cost, due);
    // whole sacks the money typed would buy at this seller
    const got = Math.floor(num(v.cost) / num(s.u) + 1e-9);
    return {
      ok: !c,
      key: !c ? "coalExact" : c < 0 ? "coalShort" : "coalOver",
      vars: { cost: money(v.cost), got, n: got, need: f.need },
      misconception: c && same(v.cost, times(F(s.c), F(f.need))) ? "rate-not-per-one" : undefined,
    };
  },
};

// ---------- 3-2: minutes for one mile, then the trip ----------
const bridge = {
  lesson: "3-2",
  mechanic: "find-unit-rate",
  span: 7,
  pool(variant, rnd) {
    return twelve(
      rnd,
      () => {
        const [d, t] = pickOf(rnd, [[2, 3], [4, 6], [4, 5], [2, 5], [4, 10], [8, 6], [4, 3], [8, 10], [6, 9], [5, 4], [10, 8], [6, 15]]);
        const len = between(rnd, 6, 12);
        const total = F(len * t, d);
        if (len === d || !isWhole(F(total.n * 2, total.d)) || num(total) > 30) return null;
        return { variant, rate: { d, t }, len };
      },
      (f) => `${txt(F(f.rate.t, f.rate.d))}:${f.len}`,
    );
  },
  fields: () => [
    { key: "per", label: "fPer" },
    { key: "total", label: "fTrip" },
  ],
  refuse: (f, v) => (!v.per.n || !v.total.n ? "rZero" : num(v.per) > 20 || num(v.total) > 90 ? "rBig" : null),
  judge(f, v) {
    const per = F(f.rate.t, f.rate.d);
    const total = F(f.len * f.rate.t, f.rate.d);
    const pc = compareAmounts(v.per, per);
    const tc = compareAmounts(v.total, total);
    const ok = !pc && !tc;
    return {
      ok,
      key: ok ? "bridgeOk" : pc ? (pc > 0 ? "lampsLate" : "lampsEarly") : tc > 0 ? "dropLate" : "dropSoon",
      vars: { per: txt(v.per), total: txt(v.total) },
      misconception: pc
        ? same(v.per, F(f.rate.d, f.rate.t))
          ? "ratio-inverted"
          : same(v.per, F(f.rate.t))
            ? "rate-not-per-one"
            : undefined
        : undefined,
    };
  },
  minutes: (f) => (f.len * f.rate.t) / f.rate.d,
};

// ---------- 3-4: pairs on the plane ----------
/** The board: minutes across, miles up. */
export const GRID = 12;
const STEPS = [[1, 2], [2, 1], [2, 3], [3, 2], [3, 1], [1, 3], [4, 3], [3, 4]];
const graph = {
  lesson: "3-4",
  mechanic: "graph-ratio",
  span: 8,
  pool(variant, rnd) {
    return twelve(
      rnd,
      () => {
        const [d, t] = pickOf(rnd, STEPS);
        const kMax = Math.floor(GRID / Math.max(d, t));
        if (kMax < 3) return null;
        if (variant === 1) {
          if (kMax < 4) return null;
          return { variant, rate: { d, t }, seen: between(rnd, 1, kMax) };
        }
        const ks = [];
        while (ks.length < 3) {
          const k = between(rnd, 1, kMax);
          if (!ks.includes(k)) ks.push(k);
        }
        ks.sort((a, b) => a - b);
        // one value hidden in each of the last two rows of the table
        return { variant, rate: { d, t }, ks, hide: variant === 0 ? ["", "miles", "minutes"] : ["", "minutes", "miles"] };
      },
      (f) => `${f.rate.d}:${f.rate.t}:${f.ks || f.seen}`,
    );
  },
  fields: () =>
    [1, 2, 3].flatMap((i) => [
      { key: `x${i}`, label: "fX", i },
      { key: `y${i}`, label: "fY", i },
    ]),
  refuse(f, v) {
    for (let i = 1; i <= 3; i++) {
      const x = v[`x${i}`];
      const y = v[`y${i}`];
      if (num(x) > GRID || num(y) > GRID) return "rGrid";
    }
    if (f.variant === 1) {
      const xs = [1, 2, 3].map((i) => txt(v[`x${i}`]));
      if (new Set(xs).size < 3) return "rNewPoint";
      for (let i = 1; i <= 3; i++) {
        if (!v[`x${i}`].n && !v[`y${i}`].n) return "rNewPoint";
        if (same(v[`x${i}`], F(f.seen * f.rate.t)) && same(v[`y${i}`], F(f.seen * f.rate.d))) return "rNewPoint";
      }
    }
    return null;
  },
  judge(f, v) {
    const { d, t } = f.rate;
    for (let i = 1; i <= 3; i++) {
      const x = v[`x${i}`];
      const y = v[`y${i}`];
      const want = f.variant === 1 ? null : [F(f.ks[i - 1] * t), F(f.ks[i - 1] * d)];
      const good = want ? same(x, want[0]) && same(y, want[1]) : same(times(y, F(t)), times(x, F(d)));
      if (good) continue;
      const swapped = want ? same(x, want[1]) && same(y, want[0]) : same(times(x, F(t)), times(y, F(d)));
      return {
        ok: false,
        key: want ? "pointRow" : "pointOff",
        vars: { i, x: txt(x), y: txt(y) },
        misconception: swapped ? "coord-xy-swapped" : undefined,
      };
    }
    return { ok: true, key: "plotted", vars: {} };
  },
};

// ---------- 3-9: equivalent ratios by × and ÷ ----------
const BASE = [[2, 3], [3, 4], [3, 5], [4, 5], [5, 2], [3, 2], [5, 6], [4, 3], [2, 5], [5, 3]];
const check = {
  lesson: "3-9",
  mechanic: "equivalent-ratios",
  span: 8,
  pool(variant, rnd) {
    return twelve(
      rnd,
      () => {
        const [a, b] = pickOf(rnd, BASE);
        const k = between(rnd, 2, 3);
        const line = [a * k, b * k]; // not simplest, so one match is found by dividing
        const up = between(rnd, 2, 3);
        const add = between(rnd, 2, 5);
        const good = [
          [a, b],
          [line[0] * up, line[1] * up],
        ];
        const bad = [
          [line[0] + add, line[1] + add],
          [line[1], line[0]],
        ];
        const trains = [pickOf(rnd, good), pickOf(rnd, bad), rnd() < 0.5 ? good[0] : bad[0]];
        if (trains[2].join() === trains[0].join() || trains[2].join() === trains[1].join()) return null;
        for (let i = 2; i > 0; i--) {
          const j = between(rnd, 0, i);
          [trains[i], trains[j]] = [trains[j], trains[i]];
        }
        return { variant, line, trains };
      },
      (f) => f.trains.map((x) => txt(scaleOf(f, x))).join(),
    );
  },
  fields: () => [1, 2, 3].map((i) => ({ key: `k${i}`, label: "fScale", i })),
  refuse: (f, v) => ([v.k1, v.k2, v.k3].some((k) => num(k) > 12) ? "rBig" : null),
  judge(f, v) {
    for (let i = 1; i <= 3; i++) {
      const train = f.trains[i - 1];
      const want = scaleOf(f, train);
      const k = v[`k${i}`];
      if (same(k, want)) continue;
      return {
        ok: false,
        key: !want.n ? "falseMatch" : !k.n ? "missedMatch" : "wrongScale",
        vars: { i, k: txt(k), d: train[0], t: train[1] },
        misconception:
          !want.n && train[0] - f.line[0] === train[1] - f.line[1]
            ? "ratio-scaled-additively"
            : !want.n && train[0] === f.line[1]
              ? "ratio-inverted"
              : undefined,
      };
    }
    return { ok: true, key: "sorted", vars: {} };
  },
};
/** The number that turns the line's ratio into the train's, or 0 when none does. */
export function scaleOf(f, [d, t]) {
  return d * f.line[1] === t * f.line[0] ? F(d, f.line[0]) : F(0);
}

const missing = {
  lesson: "3-9",
  mechanic: "equivalent-ratios",
  span: 8,
  pool(variant, rnd) {
    let up = rnd() < 0.5;
    return twelve(
      rnd,
      () => {
        const [a, b] = pickOf(rnd, BASE);
        const k = between(rnd, 3, 8);
        up = !up;
        const small = [a, b];
        const big = [a * k, b * k];
        // the unknown is the second term
        return { variant, from: up ? small : big, to: (up ? big : small)[0], answer: (up ? big : small)[1], k, up };
      },
      (f) => `${f.answer}:${f.k}`,
    );
  },
  fields: () => [
    { key: "op", label: "fOp", pick: [["mul", "opMul"], ["div", "opDiv"]] },
    { key: "k", label: "fFactor" },
    { key: "term", label: "fTerm" },
  ],
  refuse: (f, v) => (!v.k.n || !v.term.n ? "rZero" : num(v.k) > 99 || num(v.term) > 999 ? "rBig" : null),
  judge(f, v) {
    const op = (x) => (v.op === "mul" ? times(F(x), v.k) : F(x * v.k.d, v.k.n));
    const first = op(f.from[0]);
    const vars = { x: f.from[0], k: txt(v.k), got: txt(first), to: f.to, op: v.op === "mul" ? "×" : "÷", term: txt(v.term) };
    if (!same(first, F(f.to))) return { ok: false, key: "badStep", vars };
    const ok = same(v.term, F(f.answer));
    return {
      ok,
      key: ok ? "balanced" : "badTerm",
      vars,
      misconception: !ok && same(v.term, F(f.from[1] + f.to - f.from[0])) ? "ratio-scaled-additively" : undefined,
    };
  },
};

const pairs = {
  lesson: "3-9",
  mechanic: "equivalent-ratios",
  span: 8,
  pool(variant, rnd) {
    return twelve(
      rnd,
      () => {
        const [a, b] = pickOf(rnd, BASE);
        const k = pickOf(rnd, [4, 6, 8, 9, 10, 12]);
        return { variant, line: [a * k, b * k] };
      },
      (f) => f.line.join(),
    );
  },
  fields: () => [
    { key: "a", label: "fBigA" },
    { key: "b", label: "fBigB" },
    { key: "c", label: "fSmallA" },
    { key: "d", label: "fSmallB" },
  ],
  refuse(f, v) {
    if ([v.a, v.b, v.c, v.d].some((x) => !isWhole(x) || x.n < 1)) return "rWhole";
    if (v.a.n > 999 || v.b.n > 999) return "rBig";
    if (v.a.n <= f.line[0]) return "rBigger";
    if (v.c.n >= f.line[0]) return "rSmaller";
    return null;
  },
  judge(f, v) {
    const [p, q] = f.line;
    for (const [x, y, which] of [[v.a.n, v.b.n, "big"], [v.c.n, v.d.n, "small"]]) {
      if (x * q === y * p) continue;
      return {
        ok: false,
        key: which === "big" ? "bigWrong" : "smallWrong",
        vars: { d: x, t: y },
        misconception: x - p === y - q ? "ratio-scaled-additively" : undefined,
      };
    }
    return { ok: true, key: "paired", vars: {} };
  },
};

export const ACTS = { couple, junction, depot, yard, market, coal, bridge, graph, check, missing, pairs };
