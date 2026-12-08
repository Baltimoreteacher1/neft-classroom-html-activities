// Corner Kitchen Arcade (Practice Studio 6-8): every generated order is checked by an independent recomputation.
import assert from "node:assert/strict";
import test from "node:test";
import {
  gcd,
  makeOrder,
  ORDERS_PER_SHIFT,
  SHIFTS,
  splitInto,
  TASTE_MAX,
  tastePlan,
  term,
  tipsFor,
} from "../assets/studio/kitchen-arcade-orders.mjs";

function seeded(seed) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32;
}
const SEEDS = 300;
const each = (station, fn) => {
  for (let seed = 1; seed <= SEEDS; seed++)
    for (let shift = 1; shift <= SHIFTS; shift++)
      for (let i = 0; i < ORDERS_PER_SHIFT; i++)
        fn(makeOrder(station, shift, i, seeded(seed * 97 + shift * 7 + i)), shift, i);
};

test("term() writes coefficient 1 as the bare variable", () => {
  assert.equal(term(1, "x"), "x");
  assert.equal(term(1, "x2"), "x²");
  assert.equal(term(4, "y"), "4y");
  assert.equal(term(7, ""), "7");
});

test("tips never fall below 1 and reward a clean order", () => {
  assert.deepEqual([0, 1, 2, 5].map(tipsFor), [3, 2, 1, 1]);
});

test("pantry: totals equal the sum of each kind, the result parses back, shift 3 adds x²", () => {
  each("sort", (o, shift) => {
    assert.ok(o.terms.length >= 5);
    for (const k of o.shelves) {
      const sum = o.terms.filter((t) => t.kind === k).reduce((s, t) => s + t.coef, 0);
      assert.equal(o.totals[k], sum);
      assert.ok(sum > 0);
    }
    assert.equal(o.shelves.includes("x2"), shift === 3);
    assert.equal(o.result, o.shelves.map((k) => term(o.totals[k], k)).join(" + "));
    if (shift >= 2)
      assert.ok(
        o.terms.some((t) => t.text === "x"),
        "a coefficient-1 term appears from shift 2",
      );
    for (const t of o.terms) assert.ok(!/^1[xy]/.test(t.text), `never prints ${t.text}`);
  });
});

test("trays: forward orders expand correctly; reverse orders use the greatest common factor", () => {
  let reverse = 0;
  each("trays", (o, shift, i) => {
    assert.equal(o.reverse, shift === 3 || (shift === 2 && i === ORDERS_PER_SHIFT - 1));
    if (!o.reverse) {
      assert.equal(o.result, `${term(o.a * o.b, "x")} + ${o.a * o.c}`);
      assert.ok(o.a >= 2 && o.b >= 1 && o.c >= 1);
      return;
    }
    reverse++;
    const X = o.a * o.b;
    const U = o.a * o.c;
    assert.equal(gcd(X, U), o.a, "the tray count asked for is the GCF");
    assert.equal(o.expr, `${term(X, "x")} + ${U}`);
    assert.ok(splitInto(o.a, X, U).even);
    for (let n = o.a + 1; n <= 9; n++)
      assert.equal(splitInto(n, X, U).even, false, "no bigger even split exists");
  });
  assert.ok(reverse > 0);
});

test("taste: equivalence flag agrees with the recipes on 0..10, and every trap has a counterexample in range", () => {
  let eq = 0;
  let diff = 0;
  each("test", (o) => {
    const agree = Array.from({ length: TASTE_MAX + 1 }, (_, x) => o.at(x)).every(
      ([a, b]) => a === b,
    );
    assert.equal(agree, o.equivalent, `${o.left} vs ${o.right}`);
    for (let x = 0; x <= TASTE_MAX; x++)
      for (const v of o.at(x)) assert.ok(Number.isInteger(v) && v >= 0 && v <= o.top);
    assert.ok(!/\+ -/.test(o.left + o.right), "no negative constant printed");
    assert.equal(o.why.length, 2);
    assert.notEqual(o.why[0].length, 0);
    o.equivalent ? eq++ : diff++;
  });
  assert.ok(eq > SEEDS && diff > SEEDS, `both kinds appear (eq ${eq}, diff ${diff})`);
});

test("every shift of taste orders mixes equivalent and different pairs (one plan per shift, fresh rng per order)", () => {
  for (let seed = 1; seed <= SEEDS; seed++) {
    for (let shift = 1; shift <= SHIFTS; shift++) {
      const plan = tastePlan(seeded(seed));
      const kinds = new Set();
      for (let i = 0; i < ORDERS_PER_SHIFT; i++)
        kinds.add(makeOrder("test", shift, i, seeded(seed * 31 + i), plan).equivalent);
      assert.equal(kinds.size, 2, `seed ${seed} shift ${shift}`);
    }
  }
});
