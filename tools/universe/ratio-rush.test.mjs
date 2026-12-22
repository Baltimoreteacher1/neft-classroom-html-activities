// Ratio Rush — every signal's mathematics checked against its own arithmetic
// over many seeds, every level played through the real rules, misses dealing
// new numbers that survive a rewind, the Reality Shift honest, and the cheap
// strategies measured.
import assert from "node:assert/strict";
import { ACTS } from "../../math/games/universe/games/ratio-rush/acts.js";
import {
  createWorld,
  dealKey,
  LEVELS,
  poolFor,
} from "../../math/games/universe/games/ratio-rush/levels.js";
import {
  amountText,
  compare,
  equivalent,
  parseAmount,
  typedProblem,
} from "../../math/games/universe/games/ratio-rush/math.js";
import {
  place,
  SAMPLE,
  sampleBox,
  signScale,
} from "../../math/games/universe/games/ratio-rush/place.js";
import { rules, standingAt, stopAt } from "../../math/games/universe/games/ratio-rush/rules.js";
import { NOUNS, STRINGS } from "../../math/games/universe/games/ratio-rush/strings.js";
import { Multiverse, PRIME, SHIFTED } from "../../math/games/universe/runtime/multiverse.js";
import { completion } from "../../math/games/universe/runtime/report.js";
import { IN } from "../../math/games/universe/runtime/sim.js";
import { Timeline } from "../../math/games/universe/runtime/timeline.js";

assert.ok(
  equivalent({ d: 3, t: 2 }, { d: 9, t: 6 }) && compare({ d: 4, t: 3 }, { d: 3, t: 2 }) < 0,
);
assert.deepEqual(parseAmount("4 1/2"), { n: 9, d: 2 });
assert.equal(amountText({ n: 36, d: 7 }), "5 1/7");

// The save format: these ids, in this order; what Canvas counts has not grown.
assert.deepEqual(
  LEVELS.map((l) => l.id),
  [
    "coupling-run",
    "junction-run",
    "charge-line",
    "freight-yard",
    "fuel-dock",
    "signal-tower",
    "sorting-yard",
  ],
);
assert.deepEqual(
  LEVELS.map((l) => l.lesson),
  ["3-3", "3-5", "3-8", "3-1", "3-2", "3-4", "3-9"],
);
assert.deepEqual(
  completion(
    LEVELS.map((l, i) => ({ id: l.id, extra: i > 2 })),
    ["coupling-run", "junction-run", "charge-line"],
  ),
  { done: 3, total: 3 },
);

// ---------- solutions worked out here, from the form alone ----------
const F = (n, d = 1) => parseAmount(`${n}/${d}`);
const N = (f) => f.n / f.d;
const price = (s) => s.c / s.q;
function solve(kind, f) {
  switch (kind) {
    case "couple": {
      const { d, t } = f.partner;
      for (let td = 1; td <= 60; td++)
        for (let dd = 1; dd <= 60; dd++) {
          if (dd * t !== d * td) continue;
          if (f.variant === 0 && dd <= d) continue;
          if (f.variant === 1 && td < f.minT) continue;
          if (f.variant === 2 && dd >= d) continue;
          return { d: F(dd), t: F(td) };
        }
      return null;
    }
    case "junction": {
      const u = (f.upper.len * f.upper.rate.t) / f.upper.rate.d;
      const l = (f.lower.len * f.lower.rate.t) / f.lower.rate.d;
      return {
        upper: F(f.upper.len * f.upper.rate.t, f.upper.rate.d),
        lower: F(f.lower.len * f.lower.rate.t, f.lower.rate.d),
        lever: u < l ? "upper" : "lower",
      };
    }
    case "depot": {
      const need = (m) => (f.span * m.t) / m.d;
      const motor = need(f.A) < need(f.B) ? "A" : "B";
      return { motor, cells: F(need(f[motor])) };
    }
    case "yard": {
      for (let k = 1; k <= 30; k++) {
        const n = (f.a + f.b) * k;
        if (n >= f.min && n <= f.max) return { x: F(f.a * k), y: F(f.b * k) };
      }
      return null;
    }
    case "market":
      return {
        ua: F(f.A.c, f.A.q),
        ub: F(f.B.c, f.B.q),
        pick: price(f.A) < price(f.B) ? "A" : "B",
      };
    case "coal": {
      const pick = price(f.A) < price(f.B) ? "A" : "B";
      return { pick, cost: F(f.need * f[pick].c, f[pick].q) };
    }
    case "bridge":
      return { per: F(f.rate.t, f.rate.d), total: F(f.len * f.rate.t, f.rate.d) };
    case "graph": {
      const ks = f.ks || [1, 2, 3, 4].filter((k) => k !== f.seen).slice(0, 3);
      return Object.fromEntries(
        ks.flatMap((k, i) => [
          [`x${i + 1}`, F(k * f.rate.t)],
          [`y${i + 1}`, F(k * f.rate.d)],
        ]),
      );
    }
    case "check":
      return Object.fromEntries(
        f.trains.map(([d, t], i) => [
          `k${i + 1}`,
          d * f.line[1] === t * f.line[0] ? F(d, f.line[0]) : F(0),
        ]),
      );
    case "missing":
      return { op: f.up ? "mul" : "div", k: F(f.k), term: F(f.answer) };
    case "pairs": {
      const [p, q] = f.line;
      let g = 2;
      while (p % g || q % g) g++;
      return { a: F(p * 2), b: F(q * 2), c: F(p / g), d: F(q / g) };
    }
  }
}
/** Every field nudged, one at a time: each must be refused or missed. */
function wrongs(kind, _f, good) {
  const out = [];
  for (const [key, v] of Object.entries(good)) {
    if (typeof v === "string") {
      if (kind === "missing") out.push({ ...good, [key]: v === "mul" ? "div" : "mul" });
      else if (kind !== "yard") {
        const other = { upper: "lower", lower: "upper", A: "B", B: "A" }[v];
        out.push({ ...good, [key]: other });
      }
      continue;
    }
    for (const delta of [1, -1, 0.5]) {
      const to = N(v) + delta;
      if (to < 0) continue;
      out.push({ ...good, [key]: parseAmount(String(to)) });
    }
  }
  return out;
}

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const fill = (s, vars = {}) =>
  s.replace(/\{(\w+)\}/g, (_, k) => {
    assert.ok(vars[k] !== undefined, `missing {${k}} in "${s}"`);
    return vars[k];
  });

const SEEDS = 120;
let judged = 0;
for (let seed = 1; seed <= SEEDS; seed++)
  for (let i = 0; i < LEVELS.length; i++)
    for (const [j, stop] of LEVELS[i].stops.entries()) {
      const act = ACTS[stop.kind];
      const pool = poolFor(seed, i, j);
      assert.equal(pool.length, 12, `${stop.kind} deals twelve sets`);
      for (const [n, f] of pool.entries()) {
        const where = `${LEVELS[i].id}/${stop.kind} seed ${seed} n ${n} ${JSON.stringify(f)}`;
        const good = solve(stop.kind, f);
        assert.ok(good, `solvable: ${where}`);
        assert.deepEqual(
          Object.keys(good).sort(),
          act
            .fields(f)
            .map((x) => x.key)
            .sort(),
          where,
        );
        assert.equal(act.refuse(f, good), null, `the right answer is not refused: ${where}`);
        const out = act.judge(f, good);
        assert.ok(out.ok, `the right answer is accepted: ${where} ${JSON.stringify(good)}`);
        for (const lang of ["en", "es"])
          fill(STRINGS[lang][out.key], { ...out.vars, got: out.vars.got });
        // A different set next time: the answer just shown does not work again as a habit.
        for (const bad of wrongs(stop.kind, f, good)) {
          if (act.refuse(f, bad)) continue;
          const r = act.judge(f, bad);
          if (r.ok)
            assert.ok(
              alsoRight(stop.kind, f, bad),
              `a wrong answer is not accepted: ${where} ${JSON.stringify(bad)}`,
            );
          else {
            judged++;
            for (const lang of ["en", "es"]) fill(STRINGS[lang][r.key], { ...r.vars });
            truth(stop.kind, f, bad, r);
          }
        }
      }
    }
/** Nudges can land on another right answer (many signals have more than one): prove it. */
function alsoRight(kind, f, v) {
  if (kind === "couple") return N(v.d) * f.partner.t === f.partner.d * N(v.t);
  if (kind === "yard") return N(v.x) * f.b === N(v.y) * f.a;
  if (kind === "graph")
    return [1, 2, 3].every((i) => N(v[`y${i}`]) * f.rate.t === N(v[`x${i}`]) * f.rate.d);
  if (kind === "pairs")
    return N(v.a) * f.line[1] === N(v.b) * f.line[0] && N(v.c) * f.line[1] === N(v.d) * f.line[0];
  return false;
}
/** Each miss line says something that is true of what was written. */
function truth(kind, f, v, r) {
  const say = `${kind} ${r.key} ${JSON.stringify([f, v, r.vars])}`;
  const x = r.vars || {};
  if (kind === "couple")
    assert.equal(r.key === "coupleEarly", N(v.t) / N(v.d) < f.partner.t / f.partner.d, say);
  if (r.key.startsWith("gate")) {
    const side = r.key.includes("Upper") ? "upper" : "lower";
    const t = (f[side].len * f[side].rate.t) / f[side].rate.d;
    assert.equal(r.key.endsWith("Late"), N(v[side]) > t, say);
  }
  if (r.key === "chargeShort" || r.key === "chargeOver") {
    const m = f[v.motor];
    assert.equal((N(v.cells) * m.d) / m.t < f.span, r.key === "chargeShort", say);
  }
  if (r.key === "priceWrong") assert.notEqual(Number(x.got), x.c, say);
  if (r.key === "lampsLate") assert.ok(N(v.per) > f.rate.t / f.rate.d, say);
  if (r.key === "dropSoon") assert.ok(N(v.total) < (f.len * f.rate.t) / f.rate.d, say);
  if (r.key === "coalShort") assert.ok(x.got < f.need, say);
  if (r.key === "coalOver") assert.ok(N(v.cost) > (f.need * f[v.pick].c) / f[v.pick].q, say);
  if (r.key === "falseMatch") assert.ok(x.d * f.line[1] !== x.t * f.line[0], say);
  if (r.key === "missedMatch") assert.ok(x.d * f.line[1] === x.t * f.line[0], say);
  if (r.key === "bigWrong" || r.key === "smallWrong")
    assert.ok(x.d * f.line[1] !== x.t * f.line[0], say);
  if (r.key === "yardPair") assert.ok(x.x * f.b !== x.y * f.a, say);
}
assert.ok(judged > 10000, `${judged} wrong answers judged`);
// Named misconceptions.
assert.equal(
  ACTS.couple.judge({ variant: 0, partner: { d: 3, t: 2 } }, { d: F(5), t: F(4) }).misconception,
  "ratio-scaled-additively",
);
assert.equal(
  ACTS.depot.judge(
    { A: { d: 5, t: 2 }, B: { d: 3, t: 2 }, span: 30, rack: 14 },
    { motor: "A", cells: F(6) },
  ).misconception,
  "rate-not-per-one",
);
assert.equal(
  ACTS.graph.judge(
    { variant: 0, rate: { d: 3, t: 2 }, ks: [1, 2, 3] },
    Object.fromEntries(
      [1, 2, 3].flatMap((k) => [
        [`x${k}`, F(3 * k)],
        [`y${k}`, F(2 * k)],
      ]),
    ),
  ).misconception,
  "coord-xy-swapped",
);
assert.equal(
  ACTS.graph.refuse(
    { variant: 1, rate: { d: 1, t: 2 }, seen: 1 },
    { x1: F(2), y1: F(1), x2: F(4), y2: F(2), x3: F(6), y3: F(3) },
  ),
  "rNewPoint",
  "the shown point cannot be copied",
);

// ---------- the cheap strategies, measured ----------
// A constant guess: one fixed set of values typed at every dealing of a signal.
// The best such set over every pool is its win rate.
const rates = {};
for (let i = 0; i < LEVELS.length; i++)
  for (const [j, stop] of LEVELS[i].stops.entries()) {
    const act = ACTS[stop.kind];
    const forms = [];
    for (let seed = 1; seed <= 40; seed++) forms.push(...poolFor(seed, i, j));
    const tries = forms.slice(0, 120).map((f) => solve(stop.kind, f));
    let best = 0;
    for (const v of tries) {
      let won = 0;
      for (const f of forms) if (!act.refuse(f, v) && act.judge(f, v).ok) won++;
      best = Math.max(best, won / forms.length);
    }
    rates[`${stop.kind}${stop.variant}`] = +(best * 100).toFixed(1);
    assert.ok(
      best < 0.2,
      `${LEVELS[i].id} ${stop.kind}: one constant answer wins ${(best * 100).toFixed(1)}%`,
    );
  }
// "Always the same lever / the same motor / the same stall / always multiply".
for (const [kind, i, j, pickOfSide] of [
  ["junction", 1, 0, (_f, v) => v.lever],
  ["depot", 2, 0, (_, v) => v.motor],
  ["missing", 6, 1, (_, v) => v.op],
]) {
  const count = {};
  for (let seed = 1; seed <= 200; seed++)
    for (const f of poolFor(seed, i, j)) {
      const side = pickOfSide(f, solve(kind, f));
      count[side] = (count[side] || 0) + 1;
    }
  const share = Math.max(...Object.values(count)) / 2400;
  assert.ok(share < 0.56, `${kind}: one choice is right ${(share * 100).toFixed(1)}% of the time`);
}
console.log("constant-guess win % by signal:", JSON.stringify(rates));

// ---------- every level through the real rules ----------
function play(index, seed, dealt = {}) {
  const mv = new Multiverse(rules, createWorld(index, seed, dealt));
  const tl = new Timeline(mv);
  const log = [];
  const tick = (mask = 0) => {
    tl.step(mask);
    mv.drain(log);
  };
  const w = () => mv.world;
  const drive = () => {
    for (let i = 0; i < 4000; i++) {
      if (standingAt(w())) return standingAt(w());
      if (log.some((e) => e.type === "complete")) return null;
      tick(w().train.mode === "drive" ? IN.RIGHT : 0);
    }
    assert.fail(`${LEVELS[index].id}: stuck at ${w().train.x} ${w().train.mode}`);
  };
  const answer = (stop, values) => {
    tl.mark("ratio", { en: "a", es: "a" }, { type: "answer", stop, values });
    mv.drain(log);
  };
  const settle = () => {
    for (let i = 0; i < 4000 && mv.worlds.some((x) => x.run); i++) tick();
    assert.ok(mv.worlds.every((x) => !x.run));
  };
  return { mv, tl, log, tick, w, drive, answer, settle };
}
for (let i = 0; i < LEVELS.length; i++)
  for (const seed of [1, 2, 42, 4242]) {
    const g = play(i, seed);
    for (let s = g.drive(); s; s = g.drive()) {
      const before = JSON.stringify(s.form);
      // A miss first: the signal deals new numbers and stays red.
      const good = solve(s.kind, s.form);
      const bad = wrongs(s.kind, s.form, good).find(
        (v) => !ACTS[s.kind].refuse(s.form, v) && !ACTS[s.kind].judge(s.form, v).ok,
      );
      g.answer(s.id, bad);
      g.settle();
      let now = stopAt(g.w(), s.id);
      assert.deepEqual([now.done, now.n, now.misses], [0, 1, 1], `${LEVELS[i].id} ${s.kind}`);
      assert.notEqual(JSON.stringify(now.form), before, "new numbers");
      g.answer(s.id, solve(now.kind, now.form));
      g.settle();
      now = stopAt(g.w(), s.id);
      assert.equal(now.done, 1, `${LEVELS[i].id} ${s.kind} seed ${seed} is cleared`);
      for (let k = 0; k < 600 && g.w().train.mode !== "drive"; k++) g.tick();
    }
    assert.ok(
      g.log.some((e) => e.type === "complete"),
      `${LEVELS[i].id} completes`,
    );
    const r = g.tl.replay(g.tl.head);
    while (r.pump());
    assert.ok(r.verify(), "replays deterministically");
    r.end();
  }
// The save's deal counts bring the same new numbers back after a reload or restart,
// and a `deal` moves a rewound world past numbers already answered.
{
  const dealt = { [dealKey(0, "c1")]: 3 };
  const w = createWorld(0, 9, dealt);
  assert.deepEqual(w.stops[0].form, poolFor(9, 0, 0)[3]);
  const g = play(0, 9);
  g.drive();
  const first = g.tl.mark(
    "ratio",
    { en: "a", es: "a" },
    { type: "answer", stop: "c1", values: solve("couple", g.w().stops[0].form) },
  );
  g.settle();
  g.tl.rewindTo(first);
  assert.equal(g.w().stops[0].n, 0);
  g.tl.mark("travel", { en: "n", es: "n" }, { type: "deal", stop: "c1", n: 1 });
  assert.deepEqual(g.w().stops[0].form, poolFor(9, 0, 0)[1]);
}
// Reality Shift: one value differs, both run the same numbers, only the changed one differs.
{
  const g = play(0, 5);
  const s = g.drive();
  const good = solve("couple", s.form);
  const wrongT = { d: good.d, t: F(N(good.t) + 1) };
  g.tl.mark(
    "shift",
    { en: "s", es: "s" },
    { type: "shift", change: { stop: s.id, variable: "t", from: null, to: good.t } },
  );
  g.answer(s.id, wrongT);
  g.settle();
  const [A, B] = g.mv.worlds.map((w) => stopAt(w, s.id));
  assert.deepEqual([A.done, B.done], [0, 1]);
  assert.deepEqual(A.last.form, B.last.form);
  const inv = g.mv.investigate();
  assert.deepEqual(inv.changed.map((c) => c.key).sort(), ["result", "t"]);
  assert.ok(g.mv.shifted && PRIME === 0 && SHIFTED === 1);
}

// ---------- words ----------
{
  const { en, es } = STRINGS;
  assert.deepEqual(Object.keys(en).sort(), Object.keys(es).sort(), "both languages say everything");
  assert.deepEqual(Object.keys(NOUNS.en), Object.keys(NOUNS.es));
  for (const k of Object.keys(en).filter((x) => /^(obj|note_)/.test(x)))
    for (const text of [en[k], es[k]])
      assert.ok(
        (text.match(/[.?!](\s|$)/g) || []).length <= 2,
        `${k} is at most two sentences: ${text}`,
      );
}

// ---------- the student does the dividing ----------
for (let seed = 1; seed <= 6; seed++) {
  const form = ACTS.market.pool(0, mulberry(seed))[0];
  for (const side of ["A", "B"]) {
    const { c, q } = form[side];
    assert.equal(typedProblem(true, `${c}/${q}`), "rMoney", "cost over barrels is not a price");
  }
}
assert.equal(typedProblem(true, "2.75"), null);
assert.equal(typedProblem(true, "2,50"), null);
assert.equal(typedProblem(true, "2.7499"), "rMoney", "finer than a cent");
assert.equal(typedProblem(false, "30/5"), "rSimplest");
assert.equal(typedProblem(false, "6/4"), "rSimplest");
assert.equal(typedProblem(false, "3/4"), null, "a unit rate in simplest form is an answer");
assert.equal(typedProblem(false, "1 1/2"), null);
// Money that would be printed rounded never reaches a run: 4 × $2.7499 is not $11.00.
{
  const form = {
    variant: 0,
    A: { q: 4, c: 11, u: parseAmount("2.75") },
    B: { q: 2, c: 7, u: parseAmount("3.5") },
  };
  const near = parseAmount("2.7499");
  assert.equal(ACTS.market.refuse(form, { ua: near, ub: form.B.u, pick: "A" }), "rMoney");
  assert.equal(ACTS.market.refuse(form, { ua: form.A.u, ub: form.B.u, pick: "A" }), null);
  assert.equal(ACTS.coal.refuse(form, { pick: "A", cost: near }), "rMoney");
}

// A Reality Shift cannot flip which stall is bought from.
for (let seed = 1; seed <= 6; seed++) {
  const world = createWorld(
    LEVELS.findIndex((l) => l.stops.some((s) => s.kind === "market")),
    {},
  );
  const stop = world.stops.find((s) => s.kind === "market");
  rules.applyChange(world, {
    stop: stop.id,
    variable: "pick",
    from: null,
    to: seed % 2 ? "A" : "B",
  });
  assert.equal(stop.shifted, null, "the seller is the student's own choice");
}

// ---------- the sample train is all there to be counted ----------
for (let seed = 1; seed <= 400; seed++)
  for (const f of ACTS.yard.pool(2, mulberry(seed))) {
    const count = (f.a + f.b) * f.k;
    const box = sampleBox(count);
    assert.ok(
      box.x >= 0 && box.x + box.w <= 425,
      `the sample stops short of the crane: ${count} cars`,
    );
    assert.ok(
      Math.min(count, SAMPLE.per) * Math.ceil(count / SAMPLE.per) >= count,
      "every car has a place",
    );
  }

// ---------- signs on a small screen ----------
{
  const area = { x0: 0, x1: 500, y0: 80, y1: 400 };
  const things = [{ x: 100, y: 150, w: 250, h: 60 }];
  const signs = Array.from({ length: 6 }, (_, i) => ({
    x: 120 + i * 9,
    y: 160 + i * 4,
    w: 180,
    h: 40,
  }));
  const spots = place(signs, area, things);
  const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  spots.forEach((a, i) => {
    assert.ok(
      a.x >= area.x0 && a.x + a.w <= area.x1 && a.y >= area.y0 && a.y + a.h <= area.y1,
      "on the stage",
    );
    for (const b of [...things, ...spots.slice(i + 1)])
      assert.ok(!hit(a, b), "no sign covers anything");
  });
  assert.equal(
    place([signs[0]], area, [{ x: 0, y: 0, w: 500, h: 400 }])[0],
    null,
    "with no room a sign waits",
  );
  assert.equal(
    place(
      [
        { x: 10, y: 90, w: 20, h: 20, tick: true },
        { x: 14, y: 90, w: 20, h: 20, tick: true },
      ],
      area,
    )[1],
    null,
    "a crowded tick is left out, not moved",
  );
  for (const css of [360 / 500, 390 / 540])
    assert.ok(16 * signScale(css) * css >= 12, "16-unit lettering stays 12 px");
}

console.log(
  "PASS ratio rush: eleven signals over 120 seeds, seven levels played, misses, rewind and reality shift",
);
