// Fraction Food Truck — fraction division made physical. The mathematics against plain
// integers, 500 seeds of every level, no answer in any ticket, note or hint, a kitchen
// that never loses food, guessing that does not work, and old saves that open the same doors.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  CATALOG,
  DOOR,
  FIRST,
  isOpen,
  LESSONS,
  migrateSave,
  openDoor,
  place,
} from "../../math/games/universe/games/fraction-food-truck/catalog.js";
import { spot } from "../../math/games/universe/games/fraction-food-truck/food.js";
import {
  createWorld,
  LEVELS,
  pool,
  same,
} from "../../math/games/universe/games/fraction-food-truck/levels.js";
import {
  add,
  cmp,
  div,
  eq,
  F,
  mul,
  parse,
  portionOut,
  portions,
  sub,
  text,
} from "../../math/games/universe/games/fraction-food-truck/math.js";
import {
  ASKS,
  answers,
  MOST,
  plan,
  secrets,
  setOut,
  slipIn,
  tooMany,
} from "../../math/games/universe/games/fraction-food-truck/orders.js";
import {
  BOW,
  FINALE,
  order,
  rules,
} from "../../math/games/universe/games/fraction-food-truck/rules.js";
import { STRINGS } from "../../math/games/universe/games/fraction-food-truck/strings.js";
import {
  cookNote,
  hint,
  numbers,
  say,
  ticket,
} from "../../math/games/universe/games/fraction-food-truck/words.js";
import { completion } from "../../math/games/universe/runtime/report.js";
import { Simulation } from "../../math/games/universe/runtime/sim.js";
import { Timeline } from "../../math/games/universe/runtime/timeline.js";

const v = (f) => f.n / f.d;
const near = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-9, `${m}: ${a} and ${b}`);
const SEEDS = 500;

// ---------- the mathematics ----------
for (let a = 1; a <= 9; a++)
  for (let b = 1; b <= 9; b++)
    for (let c = 1; c <= 9; c++)
      for (let d = 1; d <= 9; d++) {
        const [x, y] = [F(a, b), F(c, d)];
        near(v(div(x, y)), (a * d) / (b * c), "÷");
        assert.ok(eq(mul(div(x, y), y), x), "(x ÷ y) · y = x");
        assert.equal(portions(x, y).whole, Math.floor((a * d) / (b * c)));
      }
assert.deepEqual(
  portionOut(F(3), F(3, 4), 5).got.map(text),
  Array(5).fill("3/5"),
  "five bowls share 3 cups",
);
assert.equal(text(portionOut(F(3), F(3, 4), 3).rest), "3/4");
for (const [typed, want] of [
  ["3", "3"],
  [" 3/4 ", "3/4"],
  ["7/4", "1 3/4"],
  ["1 3/4", "1 3/4"],
  ["1.5", "1 1/2"],
  ["1,5", "1 1/2"],
  ["6/8", "3/4"],
])
  assert.equal(text(parse(typed)), want, typed);
for (const no of ["", " ", "0", "-2", "3/0", "a", "1/", "/2", "1 2", "3/4/5"])
  assert.equal(parse(no), null, `"${no}" is not an answer`);

// ---------- the levels ----------
assert.equal(LEVELS.length, 15);
const lineOf = (l) => createWorld(LEVELS.indexOf(l), 1, 1).orders;
for (const l of LESSONS)
  assert.equal(CATALOG.filter((x) => x.lesson === l).length, 3, `three levels for ${l}`);
assert.equal(
  new Set(LEVELS.flatMap((l) => lineOf(l).map((o) => o.kind))).size,
  Object.keys(ASKS).length,
  "every kind of order is played",
);
const kindsOf = (l) => [...new Set(lineOf(l).map((o) => o.kind))].join();
for (const l of LESSONS) {
  const ids = LEVELS.filter((x) => x.lesson === l);
  assert.equal(new Set(ids.map(kindsOf)).size, 3, `${l}: each level asks for something else`);
}
const tags = new Set(
  JSON.stringify(
    JSON.parse(
      readFileSync(new URL("../../data/misconception-labels.json", import.meta.url), "utf8"),
    ),
  ).match(/[a-z]+(?:-[a-z]+)+/g),
);

/** The order worked out with floating point alone, from the numbers on the ticket. */
function worked(o, a) {
  const t = v(o.total);
  const p = o.portion ? v(o.portion) : 0;
  const x = Object.fromEntries(Object.entries(a).map(([k, f]) => [k, v(f)]));
  const by = {
    count: () => near(x.count * p, t, "count"),
    share: () => near(x.each * o.plates, t, "share"),
    full: () => assert.ok(x.count * p < t && (x.count + 1) * p > t, "full"),
    ladle: () => near(x.count * x.ladle, t, "ladle"),
    more: () => near((x.more + o.had) * p, t, "more"),
    mix: () => near(x.big * p + x.small * v(o.small), t, "mix"),
    note: () => (near(x.keep * x.flip, t / p, "note"), near(x.count, t / p, "note")),
    one: () => (near(x.per * p, 1, "one"), near(x.count * p, t, "one")),
    whole: () => near(x.all * p, t, "whole"),
    check: () => (near(x.uses, o.cook * p, "check"), near(x.count * p, t, "check")),
    scoops: () => (
      near(x.pot * v(o.scoop), t, "scoops"),
      near(x.jar * v(o.scoop), p, "scoops"),
      near(x.count * p, t, "scoops")
    ),
    model: () => (near(x.total, t, "model"), near(x.each * o.plates, t, "model")),
    rescue: () => (
      near(x.count * p, t, "rescue"),
      near(x.each * o.cook, t, "rescue"),
      assert.ok(o.cook > x.count, "too many jars")
    ),
    top: () => (
      assert.ok(x.count * p < t && (x.count + 1) * p > t, "top"),
      near(t + x.add, (x.count + 1) * p, "top")
    ),
    setup: () => (near(x.pot, t, "setup"), near(x.each, p, "setup"), near(x.count * p, t, "setup")),
  };
  by[o.kind]();
  if (o.wish === "least") assert.ok(x.count >= o.k);
  if (o.wish === "most") assert.ok(x.count <= o.k);
  if (o.wish === "same") assert.equal(x.big, x.small);
  if (o.wish === "big") assert.equal(x.big, o.k);
}
const sentences = (s) => (s.match(/[.!?]+(?=\s|$)/g) || []).length;
const plain = (s, where) => {
  assert.ok(s && !/[{}]|undefined|NaN|null/.test(s), `${where}: ${s}`);
  assert.ok(
    !/\b1 (cups|bowls|plates|jars|tins|pizzas|scoops|tazas|tazones|platos|frascos|moldes|vasos|glasses)\b/.test(
      s.replace(/\d+ 1\/\d+|[\d/]+\/\d+/g, ""),
    ),
    `${where}: ${s}`,
  );
};
const seen = new Set();
function lookAt(o, food, where) {
  const right = answers(o);
  assert.ok(right.length, `${where} can be done`);
  const hidden = secrets(o);
  for (const a of right) {
    worked(o, a);
    assert.ok(!tooMany(o, a), `${where} fits on the counter`);
    assert.ok(plan(o, a).ok, `${where} is accepted`);
    assert.equal(slipIn(o, a), undefined);
  }
  const key = food + JSON.stringify(o);
  if (seen.has(key)) return;
  seen.add(key);
  for (const lang of ["en", "es"]) {
    const [facts, ask] = ticket(o, food, lang);
    const hints = [1, 2].map((n) => hint(o, n, food, lang));
    const note = cookNote(o, food, lang) || [];
    for (const s of [facts, ask, ...hints, ...note]) plain(s, where);
    for (const h of hints)
      assert.ok(sentences(h) <= 2, `${where}: a hint is two sentences at most: ${h}`);
    assert.ok(
      sentences(`${facts} ${ask}`) <= 2,
      `${where}: a ticket is two at most: ${facts} ${ask}`,
    );
    // The second hint is a step: no number in it, top and bottom of a fraction included, is
    // a count that has to be found. "2 cups is 6/3 cups" said 6 bowls of 1/3 cup.
    for (const n of (hints[1].match(/\d+/g) || []).map(Number))
      assert.ok(!hidden.some((h) => eq(h, F(n))), `${where}: the hint prints ${n}: ${hints[1]}`);
    assert.notEqual(hints[0], hints[1]);
    // Nothing on paper, on the board or in the help is what has to be worked out.
    for (const s of [facts, ask, ...hints, ...note])
      for (const n of numbers(s))
        assert.ok(!hidden.some((h) => eq(h, n)), `${where} gives away ${text(n)}: ${s}`);
    // Amounts carry a unit.
    if (o.kind !== "model") assert.match(facts, lang === "en" ? /cup|pizza/ : /taza|pizza/);
  }
  // Any answer at all is played out without making or losing food.
  for (const wrong of [F(1), F(2), F(5), F(1, 4), F(7, 2), F(16)]) {
    const a = { ...right[0], [ASKS[o.kind].at(-1)[0]]: wrong };
    for (const b of [
      a,
      Object.fromEntries(ASKS[o.kind].map(([k, is]) => [k, is === "rack" ? o.rack[0] : wrong])),
    ]) {
      if (tooMany(o, b)) continue;
      const r = plan(o, b);
      assert.ok(r.got.length <= MOST && r.got.length === r.fulls.length);
      let sum = r.rest;
      for (const g of r.got) sum = add(sum, g);
      if (!r.key.startsWith("one") && !r.fill)
        assert.ok(eq(sum, r.total), `${where} ${r.key}: ${text(sum)} of ${text(r.total)}`);
      const isRight = right.some((x) => ASKS[o.kind].every(([k]) => eq(x[k], b[k])));
      assert.equal(r.ok, isRight, `${where}: ${JSON.stringify(b)}`);
      const tag = r.ok ? undefined : slipIn(o, b);
      if (tag) assert.ok(tags.has(tag), tag);
      for (const lang of ["en", "es"]) {
        assert.ok(r.key in STRINGS[lang], r.key);
        const s = say(r.key, r.vars, food, lang);
        plain(s, `${where} ${r.key}`);
        assert.ok(sentences(s) <= 2, s);
      }
    }
  }
}
for (const [i, L] of LEVELS.entries()) {
  const lines = new Set();
  for (let run = 1; run <= SEEDS; run++) {
    const w = createWorld(i, 1, run);
    assert.deepEqual(createWorld(i, 1, run), w, "the same numbers for the same run");
    lines.add(JSON.stringify(w.orders));
    assert.equal(
      new Set(w.orders.map((o) => JSON.stringify(o))).size,
      w.orders.length,
      "no order twice in a level",
    );
    for (const [k, o] of w.orders.entries()) lookAt(o, L.food, `${L.id} run ${run} order ${k + 1}`);
  }
  assert.ok(
    lines.size > (L.id === "half-served" ? 100 : 250),
    `${L.id}: ${lines.size} different lines of customers`,
  );
}
// The slips each "catch the mistake" is about are named.
assert.equal(
  slipIn({ kind: "count", total: F(3), portion: F(3, 4) }, { count: F(9, 4) }),
  "fraction-no-reciprocal",
);
assert.equal(
  slipIn(
    { kind: "setup", total: F(3, 4), portion: F(1, 8) },
    { pot: F(1, 8), each: F(3, 4), count: F(6) },
  ),
  "op-reversed-division",
);

// "Still food in the pot" is not why 6 tins is wrong, because 7 leaves food too.
{
  const o = { kind: "full", total: F(5), portion: F(2, 3) };
  assert.equal(plan(o, { count: F(6) }).key, "fits");
  const r = plan(o, { count: F(7) });
  assert.equal(
    say(r.key, r.vars, "cake", "en"),
    "7 tins are full. The 1/3 cup left would fill only 1/2 of a tin.",
  );
  assert.ok(eq(sub(o.total, mul(F(7), o.portion)), F(1, 3)));
}
// Each food in its own container.
for (const [food, wrong] of [
  ["pizza", /\b(pot|olla|bowl|tazón)/i],
  ["soup", /\b(plate|plato|tin|molde)/i],
  ["cake", /\b(plate|plato|bowl|tazón)/i],
])
  for (const lang of ["en", "es"])
    for (const L of LEVELS.filter((l) => l.food === food))
      for (const o of lineOf(L))
        for (const a of [answers(o)[0], { ...answers(o)[0], [ASKS[o.kind].at(-1)[0]]: F(1) }])
          assert.doesNotMatch(
            [...ticket(o, food, lang), say(plan(o, a).key, plan(o, a).vars, food, lang)].join(" "),
            wrong,
          );
assert.deepEqual(Object.keys(STRINGS.en).sort(), Object.keys(STRINGS.es).sort());
for (const lang of ["en", "es"])
  for (const [k, s] of Object.entries(STRINGS[lang]))
    assert.doesNotMatch(s, /Order up|split \d ways|batch to portion|: .*: /i, k);
for (const l of CATALOG)
  for (const s of [l.discovery.en, l.discovery.es]) assert.ok(sentences(s) <= 2, s);

// ---------- playing ----------
/** Serves, and jumps to the moment it is judged. */
function serve(w, answer) {
  const ev = [];
  rules.apply(w, { type: "serve", answer }, ev);
  if (!w.serving) return null;
  w.serving.t = 9999;
  rules.step(w, 0, 0, ev);
  return ev.find((e) => e.type === "outcome");
}
const off = (o) => ({
  ...answers(o)[0],
  [ASKS[o.kind].at(-1)[0]]: add(answers(o)[0][ASKS[o.kind].at(-1)[0]], F(1, 7)),
});

for (let i = 0; i < LEVELS.length; i++) {
  const w = createWorld(i, 3, 4);
  const first = JSON.stringify(order(w));
  assert.equal(serve(w, off(order(w))).ok, false);
  assert.equal(w.current, 0);
  assert.equal(serve(w, answers(order(w))[0]), null, "a missed order cannot be tried again");
  const ev = [];
  rules.apply(w, { type: "next" }, ev);
  assert.notEqual(JSON.stringify(order(w)), first, "the next customer has new numbers");
  assert.equal(serve(w, answers(order(w))[0]).ok, true);
  assert.equal(w.current, 0, "one right order after a miss is not enough");
  assert.equal(serve(w, answers(order(w))[0]).ok, true);
  assert.equal(w.current, 1, "two in a row are");
  while (order(w)) assert.ok(serve(w, answers(order(w)).at(-1)).ok);
  // The last serve lands before the level ends.
  assert.equal(w.done, 0);
  let ticks = 0;
  for (let done = false; !done; ticks++) {
    const e = [];
    rules.step(w, 0, 0, e);
    done = e.some((x) => x.type === "complete");
    assert.ok(ticks <= FINALE);
  }
  assert.ok(ticks >= BOW - 1 && BOW >= 120, "two seconds at least for the last order");
}
// A real serve: food moves at its own pace, one row at a time, and saves itself.
{
  const w = createWorld(0, 1);
  const ev = [];
  rules.apply(w, { type: "serve", answer: { count: F(4) } }, ev);
  // Leaving in the middle of the pour does not bring the order back: it is saved as used.
  assert.ok(
    ev.some((e) => e.type === "checkpoint") && JSON.parse(JSON.stringify(w)).serving,
    "saved the moment the pour starts",
  );
  ev.length = 0;
  for (let i = 0; i < 400 && w.serving; i++) rules.step(w, 0, 0, ev);
  assert.equal(ev.filter((e) => e.type === "ladle").length, 4 + 0);
  assert.ok(
    ev.some((e) => e.type === "checkpoint"),
    "a served order is a place to come back to",
  );
  for (const bad of [undefined, {}, { count: null }, { count: F(17) }]) {
    rules.apply(w, { type: "serve", answer: bad }, []);
    assert.equal(w.serving, null);
  }
}
// A reload in the middle keeps the orders served, and a missed one stays missed.
{
  const sim = new Simulation(rules, createWorld(3, 5, 2));
  serve(sim.world, answers(order(sim.world))[0]);
  serve(sim.world, off(order(sim.world)));
  const back = JSON.parse(JSON.stringify(sim.world));
  assert.equal(back.current, 1);
  assert.equal(back.lost, 1);
  assert.equal(serve(back, answers(order(back))[0]), null);
}
// Going back in time to before a miss meets other numbers, and the miss still counts.
{
  const w = createWorld(0, 1, 9);
  const was = JSON.stringify(order(w));
  rules.apply(w, { type: "renumber", salt: 3, missed: 1 }, []);
  assert.notEqual(JSON.stringify(order(w)), was);
  assert.equal(w.need, 2);
  assert.equal(w.misses, 1);
}
// An order that was lost does not come back while the level has others: 40 misses in a row,
// and before the pool is empty no ticket is seen twice.
for (const [i, L] of LEVELS.entries())
  for (let run = 1; run <= 60; run++) {
    const w = createWorld(i, 1, run);
    const met = new Set(w.orders.map(same));
    const all = new Set(pool(L.slots[0], L.food).map(same)).size;
    for (let n = 0; n < 40; n++) {
      const before = same(order(w));
      const { kind } = order(w);
      serve(w, { ...answers(order(w))[0], [ASKS[kind].at(-1)[0]]: F(1, 7) });
      rules.apply(w, { type: "next" }, []);
      const k = same(order(w));
      assert.notEqual(k, before);
      if (n < all - L.slots.length) assert.ok(!met.has(k), `${L.id}: ${k} came back`);
      met.add(k);
    }
  }
// "The total times the bottom number" is right only for unit fractions: they are few.
for (const i of [0, 3, 5, 14]) {
  let right = 0;
  let n = 0;
  for (let run = 1; run <= 2000; run++)
    for (const o of createWorld(i, 1, run).orders)
      if (["count", "note", "setup"].includes(o.kind)) {
        n++;
        if (eq(mul(o.total, F(o.portion.d)), answers(o)[0].count)) right++;
      }
  if (process.env.SHOW_RATES)
    console.log(LEVELS[i].id, "total × bottom", ((100 * right) / n).toFixed(1));
  assert.ok(right / n < 0.25, `${LEVELS[i].id}: total × bottom is right on ${right} of ${n}`);
}
// Three rules of thumb that skip the thinking: "double the bottom number" (right whenever the
// total is twice the top one), "total times bottom" on level 8, and "the smallest ladle, and
// the total times its bottom number".
for (const [name, i, most, right] of [
  ["double the bottom", 0, 0.35, (o) => o.portion && eq(F(2 * o.portion.d), answers(o)[0].count)],
  ["total × bottom", 7, 0.25, (o) => eq(mul(o.total, F(o.portion.d)), answers(o)[0].all)],
  ["double the bottom", 7, 0.35, (o) => eq(F(2 * o.portion.d), answers(o)[0].all)],
  [
    "smallest ladle × bottom",
    1,
    0.25,
    (o) =>
      answers(o).some((a) => eq(a.ladle, o.rack[0]) && eq(a.count, mul(o.total, F(o.rack[0].d)))),
  ],
])
  for (const slot of LEVELS[i].slots.keys()) {
    let n = 0;
    for (let run = 1; run <= 1000; run++) if (right(createWorld(i, 1, run).orders[slot])) n++;
    if (process.env.SHOW_RATES)
      console.log(`${LEVELS[i].id} order ${slot + 1}: ${name} ${n / 10}%`);
    assert.ok(
      n / 1000 < most,
      `${LEVELS[i].id} order ${slot + 1}: ${name} is right ${n / 10}% of the time`,
    );
  }

// ---------- what Wren says after a miss is what stands on the counter ----------
{
  const cup = (x) => cmp(x, F(0)) > 0;
  /** What each line claims, read from the kitchen after the pour: bowls `g` of lines `f`, `rest`. */
  const look = (w) => {
    const { got, fulls, rest, had = 0, fill } = w.last;
    const at = got.map((g, k) => cmp(g, fulls[k]));
    const fresh = at.slice(had);
    return {
      left: cup(rest),
      allShort: fresh.length > 0 && fresh.every((x) => x < 0),
      allFull: at.every((x) => x >= 0),
      lastShort: at.at(-1) < 0,
      someShort: at.some((x) => x < 0),
      over: at.some((x) => x > 0),
      level: fill ? cmp(fill.to, F(1)) : 0,
    };
  };
  const both = (c) => c.keep && c.flip && [c.keep, c.flip];
  const has = (a, x) => both(a).some((y) => eq(x, y));
  const claims = {
    short: (k) => k.allShort && !k.left,
    shortMore: (k) => k.allShort && !k.left,
    leftover: (k) => k.allFull && k.left,
    fits: (k, w) => k.allFull && cmp(w.last.rest, w.last.o.portion) >= 0,
    part: (k) => k.lastShort,
    shortShare: (k) => k.someShort && !k.left,
    leftShare: (k) => k.allFull && k.left,
    wishLeast: (k, w, a) => k.allFull && !k.left && v(a.count) < w.last.o.k,
    wishMost: (k, w, a) => k.allFull && !k.left && v(a.count) > w.last.o.k,
    mixShort: (k) => k.someShort && !k.left,
    mixLeft: (k) => k.allFull && k.left,
    mixSame: (k, _w, a) => k.allFull && !k.left && !eq(a.big, a.small),
    mixBig: (k, w, a) => k.allFull && !k.left && !eq(a.big, F(w.last.o.k)),
    mixPart: (_k, _w, a) => a.big.d > 1 || a.small.d > 1,
    // The number that is blamed is the one that is wrong.
    noteProduct: (_k, w, a) => has(a, w.last.o.total) && !has(a, div(F(1), w.last.o.portion)),
    noteKeep: (_k, w, a) => has(a, div(F(1), w.last.o.portion)) && !has(a, w.last.o.total),
    noteBoth: (_k, w, a) => !has(a, w.last.o.total) && !has(a, div(F(1), w.last.o.portion)),
    noteOdd: (k, w, a) =>
      k.allFull && !k.left && eq(mul(a.keep, a.flip), div(w.last.o.total, w.last.o.portion)),
    oneShort: (k) => k.allShort && !k.left,
    oneLeft: (k) => k.left,
    wholeLow: (k) => k.level < 0,
    wholeHigh: (k) => k.level > 0,
    usesMiss: (k) => k.allFull && k.left,
    usesShort: (k) => k.allShort && !k.left,
    scoopPotLow: (k) => k.left,
    scoopPotHigh: (k) => k.lastShort && !k.left,
    scoopJarLow: (k) => k.allShort,
    scoopJarHigh: (k) => k.over,
    modelTotal: (_k, w, a) => !eq(a.total, w.last.o.total),
    addLow: (k) => k.lastShort && !k.left,
    addHigh: (k) => k.allFull && k.left,
    setupSwap: (k, _w, a) => k.allShort && cmp(a.each, a.pot) > 0,
    setupMiss: (_k, w, a) => !eq(a.pot, w.last.o.total) || !eq(a.each, w.last.o.portion),
  };
  // The words that make each claim, so that a line cannot be reworded into a false one.
  const SAYS = [
    [
      /look at what is left|still .* left|lemonade left|mira lo que queda|todavía queda|sobra/i,
      (k) => k.left,
    ],
    [
      /ran out|runs out|nothing is left|not enough, so|se acab|no queda nada|no alcanza,/i,
      (k) => !k.left,
    ],
    [
      /every \p{L}+ is (full|completo)|todos los platos están completos|cada \p{L}+ está lleno/iu,
      (k) => k.allFull,
    ],
    [
      /(every|each) (new )?\p{L}+ (is short|gets less)|a cada \p{L}+ le falta|cada \p{L}+ (nuevo )?recibe menos/iu,
      (k) => k.allShort,
    ],
    [/the last \p{L}+ is (not full|short)|último/iu, (k) => k.lastShort && !k.allShort],
  ];
  const heard = new Set();
  const cooks = { many: 0, few: 0 };
  for (const [i, L] of LEVELS.entries())
    for (let run = 1; run <= 250; run++)
      for (const slot of L.slots.keys()) {
        const start = createWorld(i, 1, run);
        const o = start.orders[slot];
        const right = answers(o)[0];
        const tries = [];
        // Each entry wrong by itself, up and down, whole and in part, and all of them wrong.
        for (const [k, is] of ASKS[o.kind]) {
          if (is === "rack") {
            for (const x of o.rack)
              for (const c of [2, 3, 5, 7, 12]) tries.push({ ladle: x, count: F(c) });
            for (const x of o.rack)
              if (div(o.total, x).d === 1) tries.push({ ladle: x, count: div(o.total, x) });
            continue;
          }
          const x = right[k];
          for (const y of [
            add(x, F(1)),
            sub(x, F(1)),
            mul(x, F(1, 2)),
            mul(x, F(2)),
            add(x, F(1, 3)),
            F(1),
            F(3, 2),
          ])
            if (y.n > 0) tries.push({ ...right, [k]: y });
        }
        for (const x of [F(1), F(2), F(3, 2), F(7)])
          tries.push(
            Object.fromEntries(ASKS[o.kind].map(([k, is]) => [k, is === "rack" ? o.rack[1] : x])),
          );
        if (o.kind === "note")
          tries.push(
            { keep: o.portion, flip: div(F(1), o.total), count: F(3) },
            { keep: o.total, flip: o.portion, count: F(3) },
            { keep: F(1), flip: right.count, count: right.count },
          );
        if (o.kind === "setup") tries.push({ pot: o.portion, each: o.total, count: right.count });
        if (o.kind === "mix")
          for (let big = 1; big < 6; big++)
            for (let small = 1; small < 8; small++) tries.push({ big: F(big), small: F(small) });
        for (const a of tries) {
          const w = JSON.parse(JSON.stringify(start));
          w.current = slot;
          const e = serve(w, a);
          if (!e || e.ok) continue;
          const k = look(w);
          const where = `${L.id} ${JSON.stringify(o)} ${JSON.stringify(a)} ${e.key}`;
          assert.ok(claims[e.key], `${e.key} has no check`);
          assert.ok(
            claims[e.key](k, w, a),
            `${where} is not what is on the counter: ${JSON.stringify(k)}`,
          );
          heard.add(e.key);
          if (o.kind === "check" && e.key.startsWith("uses")) cooks[k.left ? "few" : "many"]++;
          for (const lang of ["en", "es"]) {
            const line = say(e.key, e.vars, L.food, lang);
            for (const [words, holds] of SAYS)
              if (words.test(line)) assert.ok(holds(k), `${where}: "${line}" ${JSON.stringify(k)}`);
          }
        }
      }
  assert.deepEqual(
    Object.keys(claims).filter((k) => !heard.has(k)),
    [],
    "every line after a miss was heard",
  );
  assert.ok(cooks.many > 100 && cooks.few > 100, "the cook set out too many, and too few");
}

// The cook's card is never the count, neither as it stands nor turned over.
for (const [i, L] of LEVELS.entries())
  for (let run = 1; run <= 400; run++)
    for (const o of createWorld(i, 1, run).orders) {
      const c = answers(o)[0].count;
      if (!c || o.kind === "more") continue;
      for (const line of cookNote(o, L.food, "en") || [])
        for (const x of numbers(line.split("=").at(-1)))
          assert.ok(
            !eq(x, c) && !eq(div(F(1), x), c),
            `${L.id}: the card gives ${text(c)}: ${line}`,
          );
    }
// The very first order is a gentle one, and two students do not get the same line.
for (let run = 1; run <= 400; run++) {
  const o = createWorld(0, 1, run).orders[0];
  assert.ok(v(o.total) <= 9 && o.portion.d <= 5 && v(answers(o)[0].count) <= 15, JSON.stringify(o));
}
// Spanish: one of something is singular, and part of a cup is "de taza".
for (const s of Object.values(STRINGS.es))
  assert.doesNotMatch(s, /\{[cnk]\}[^.]*\bson (muy )?(pocos|muchos)/);
for (const l of CATALOG)
  for (const s of [l.discovery.es, l.goal?.es].filter(Boolean))
    assert.doesNotMatch(s, /(^|[^ \d] |\D )\d\/\d (taza|molde|pizza)/, s);

// The recorded session replays to the same kitchen.
{
  const sim = new Simulation(rules, createWorld(0, 11, 6));
  const tl = new Timeline(sim);
  for (const n of [2, 5]) {
    tl.mark("serve", { en: "", es: "" }, { type: "serve", answer: { count: F(n) } });
    for (let i = 0; i < 500; i++) tl.step(i % 60 < 20 ? 2 : 0);
    tl.mark("travel", { en: "", es: "" }, { type: "next" });
    tl.step(0);
  }
  tl.close();
  const r = tl.replay(tl.head);
  while (r.pump());
  assert.ok(r.verify(), "replay is bit-identical");
  r.end();
}

// ---------- guessing does not work ----------
// None of these players reads the ticket. The first halves the gap on "too thin" and
// "food left", which won the first edition every time in about 14 serves. The second knows
// which answer the pool gives most often. The third copies the cook.
const CAP = 40;
const middle = { count: 6, big: 3, small: 4, scoops: 7 };
const guess = {
  bisect(o, s) {
    s.lo ??= {};
    return Object.fromEntries(
      ASKS[o.kind].map(([k, is], n, all) => {
        if (is === "rack") return [k, o.rack[1]];
        const last = n === all.length - 1;
        const [lo, hi] = last ? [s.min ?? 0, s.max ?? 13] : [0, 2 * (middle[is] || 1)];
        const x = Math.max(1, Math.round((lo + hi) / 2));
        if (last) s.x = x;
        return [k, is === "amount" || is === "bare" ? F(x, 4) : F(x)];
      }),
    );
  },
  usual: (_o, s) => s.usual,
  cook(o) {
    const c = F(o.cook || o.had || o.plates || 4);
    return Object.fromEntries(
      ASKS[o.kind].map(([k, is]) => [
        k,
        is === "rack"
          ? o.rack[0]
          : k === "pot" || k === "keep"
            ? o.portion
            : is === "amount" && o.portion
              ? o.portion
              : c,
      ]),
    );
  },
};
const rates = {};
for (const [name, play] of Object.entries(guess)) {
  rates[name] = LEVELS.map((L, i) => {
    let won = 0;
    const usual = L.slots.map((_, slot) => (name === "usual" ? mode(i, slot) : null));
    for (let run = 1; run <= SEEDS; run++) {
      const w = createWorld(i, 1, run);
      let s = {};
      let slot = -1;
      for (let n = 0; n < CAP && order(w); n++) {
        if (slot !== w.current) {
          slot = w.current;
          s = { usual: usual[slot] };
        }
        const e = serve(w, play(order(w), s));
        if (!e || e.ok) s = { usual: s.usual };
        else if (/short|Short|High|Low$/.test(e.key) && !/Low/.test(e.key)) s.max = s.x;
        else s.min = s.x;
        if ((s.max ?? 13) - (s.min ?? 0) < 2) s = { usual: s.usual };
        rules.apply(w, { type: "next" }, []);
      }
      if (!order(w)) won++;
    }
    return won / SEEDS;
  });
}
/** The answer that comes most often in this slot. */
function mode(i, slot) {
  const by = new Map();
  for (let run = 1; run <= 300; run++)
    for (const a of answers(createWorld(i, 1, run).orders[slot]))
      by.set(JSON.stringify(a), (by.get(JSON.stringify(a)) || 0) + 1);
  return JSON.parse([...by].sort((a, b) => b[1] - a[1])[0][0]);
}
if (process.env.SHOW_RATES)
  for (const [k, r] of Object.entries(rates))
    console.log(k, LEVELS.map((l, i) => `${l.id} ${(r[i] * 100).toFixed(1)}%`).join(", "));
for (const [k, r] of Object.entries(rates))
  r.forEach((x, i) =>
    assert.ok(
      x <= (k === "bisect" ? 0.05 : 0.22),
      `${k} wins ${LEVELS[i].id} ${x * 100}% of the time in ${CAP} serves`,
    ),
  );

// ---------- the counter: every serving on the screen ----------
for (let n = 1; n <= MOST; n++) {
  const at = Array.from({ length: n }, (_, i) => ({ ...spot(i, n) }));
  for (const p of at) {
    // The laptop shows x 196..1156 while serving, the phone 586..1086 of the kitchen.
    assert.ok(p.x - 32 * p.k > 640 && p.x + 32 * p.k < 1086, `serving at ${p.x} of ${n}`);
  }
  for (const a of at)
    for (const b of at)
      if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > 20, `${n} servings can be counted`);
}
for (const L of LEVELS)
  for (const s of L.slots) for (const o of pool(s, L.food)) assert.ok((setOut(o)?.n || 0) <= MOST);

// ---------- saves and scores ----------
const OLD = [["6-1", "6-9"], ["6-2", "6-10"], ["6-11"]];
for (let unlocked = 0; unlocked < 3; unlocked++)
  for (let level = 0; level <= unlocked; level++) {
    const save = migrateSave({
      level,
      unlocked,
      completed: FIRST.slice(0, unlocked),
      checkpoint: { level, id: "x" },
    });
    assert.equal(CATALOG[save.level].id, FIRST[level], "the same level is chosen");
    assert.equal(save.checkpoint, null);
    const open = LESSONS.filter((l) => isOpen(save, l, null));
    assert.deepEqual(
      open.sort(),
      OLD.slice(0, unlocked + 1)
        .flat()
        .sort(),
      "the same lessons are open, no more and no less",
    );
    assert.deepEqual(save.completed, FIRST.slice(0, unlocked));
    const again = JSON.stringify(save);
    assert.equal(JSON.stringify(migrateSave(save)), again, "a save is moved once");
  }
{
  const save = migrateSave({ level: 0, unlocked: 0, completed: [] });
  assert.ok(isOpen(save, "6-11", "6-11"), "a lesson page opens its own lesson");
  assert.ok(!isOpen(save, "6-10", null));
  openDoor(save, "6-9", false);
  assert.ok(!isOpen(save, "6-10", null));
  openDoor(save, "6-1", true);
  assert.ok(isOpen(save, "6-10", null) && !isOpen(save, "6-11", null));
}
assert.deepEqual(
  CATALOG.filter((l) => !l.extra).map((l) => l.id),
  FIRST,
  "Canvas counts the first three and nothing else",
);
assert.deepEqual(completion(CATALOG, FIRST), { done: 3, total: 3 });
assert.deepEqual(
  completion(
    CATALOG,
    CATALOG.filter((l) => l.extra).map((l) => l.id),
  ),
  { done: 0, total: 3 },
);
for (const l of LESSONS)
  assert.equal(
    CATALOG[CATALOG.findIndex((x) => x.lesson === l)].id,
    {
      "6-1": "soup-station",
      "6-2": "pizza-line",
      "6-9": "first-cup",
      "6-10": "small-scoop",
      "6-11": "catering",
    }[l],
    "a lesson page starts at its own Meet it",
  );
assert.ok(FIRST.every((id, i) => DOOR[CATALOG[place(id)].lesson] === i));

// Nothing is filled in for the student.
const page = readFileSync(
  new URL("../../math/games/universe/games/fraction-food-truck/game.js", import.meta.url),
  "utf8",
);
assert.doesNotMatch(page, /stepper\(|value: /, "every entry starts blank");
console.log(
  `fraction-food-truck: ${LEVELS.length} levels, ${SEEDS} runs each, ${seen.size} different orders`,
);
