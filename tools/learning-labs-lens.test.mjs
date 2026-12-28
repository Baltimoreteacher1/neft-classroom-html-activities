// Learning-lab lenses: the second picture under each lab's model.
//
// A lens teaches an extra idea, so a wrong number in one teaches the mistake in the lab's own voice.
// This re-derives every number a lens prints by a different route than lens-math.mjs, and renders
// every lens in English and Spanish to prove that no state prints NaN, undefined or an empty body.

import assert from "node:assert/strict";
import { LENSES, lensFor } from "../curriculum/learning-labs/shared/lens.mjs";
import * as M from "../curriculum/learning-labs/shared/lens-math.mjs";
import { statistics } from "../curriculum/learning-labs/shared/math.mjs";
import { blueprints } from "./learning-labs/blueprints.mjs";

/* ---- every lens belongs to a real lab, and every lens-bearing kind:mode is covered ---------------- */
const keys = new Set(blueprints.map((b) => `${b.model.kind}:${b.model.mode}`));
for (const key of Object.keys(LENSES)) assert.ok(keys.has(key), `lens ${key} matches no lab model`);
const labsWithLens = blueprints.filter((b) => lensFor(b.model));
assert.ok(labsWithLens.length >= 20, `expected 20+ labs with a lens, found ${labsWithLens.length}`);

/* ---- independent math ------------------------------------------------------------------------- */
// Histogram bins: every observation lands in exactly one interval, whatever the width.
for (const values of [
  [4, 5, 7, 8, 9, 12, 14, 15],
  [2, 4, 5, 7, 9, 10, 12, 15],
  [0, 49, 25],
]) {
  for (const width of [2, 5, 10, 20]) {
    const b = M.bins(values, width);
    assert.equal(
      b.reduce((s, x) => s + x.n, 0),
      values.length,
      `bins(${width}) keeps every observation`,
    );
    for (const v of values) {
      const hit = b.filter((x) => v >= x.from && v <= x.to);
      assert.equal(hit.length, 1, `${v} falls in exactly one ${width}-wide interval`);
    }
  }
}

// Outlier: dropping the largest value moves the mean by exactly the algebra says; the median barely.
{
  const v = [5, 6, 6, 7, 7, 8, 9, 40],
    e = M.outlierEffect(v);
  const meanAll = v.reduce((a, b) => a + b) / v.length,
    rest = v.slice(0, -1),
    meanRest = rest.reduce((a, b) => a + b) / rest.length;
  assert.ok(Math.abs(e.meanShift - (meanAll - meanRest)) < 1e-3);
  assert.equal(e.outlier, 40);
  assert.ok(
    Math.abs(e.meanShift) > 4 * Math.abs(e.medianShift),
    "an outlier moves the mean far more than the median",
  );
  assert.deepEqual(e.all.sorted, statistics(v).sorted);
}

// Estimation bounds always bracket the exact total.
for (const [p, q] of [
  [2.75, 6],
  [3.5, 4],
  [9.99, 12],
  [4, 3],
]) {
  const b = M.receiptBounds(p, q);
  assert.ok(
    b.low <= b.exact + 1e-9 && b.exact <= b.high + 1e-9,
    `${p} × ${q}: ${b.low} ≤ ${b.exact} ≤ ${b.high}`,
  );
}
assert.equal(M.boundsCheck(12, 18, 16.5), "good");
assert.equal(M.boundsCheck(10, 20, 16.5), "wide");
assert.equal(M.boundsCheck(18, 12, 16.5), "swapped");
assert.equal(M.boundsCheck(17, 20, 16.5), "too-high-low");
assert.equal(M.boundsCheck(10, 16, 16.5), "too-low-high");
assert.equal(M.boundsCheck(1, 100, 16.5), "wide");

// Equivalent ratios share a concentration; adding to both sides does not.
for (const [a, b, k] of [
  [3, 2, 3],
  [2, 3, 5],
  [1, 4, 2],
]) {
  assert.ok(M.scaledMix(a, b, k).same);
  assert.ok(Math.abs(M.concentration(a, b) - (k * a) / (k * a + k * b)) < 1e-12);
}
assert.ok(M.blueprint(2).distorted);
assert.equal(M.blueprint(2).multRatio, 1.5);
assert.notEqual(M.blueprint(2).addRatio, 1.5);

// Best buy: never exceeds the budget or the storage.
for (const [budget, storage] of [
  [40, 24],
  [5, 60],
  [100, 6],
  [10, 6],
]) {
  for (const r of M.bestBuy(
    [
      { price: 12, items: 8 },
      { price: 10, items: 6 },
    ],
    budget,
    storage,
  )) {
    assert.ok(
      r.cost <= budget && r.items <= storage,
      `pack plan stays inside ${budget}/${storage}`,
    );
  }
}

// Percent forms: fraction, decimal and ratio all name the same number.
for (const p of [5, 35, 50, 100, 45, 12.5 * 2]) {
  const f = M.percentForms(p),
    [n, d] = f.simple.split("/").map(Number);
  assert.ok(Math.abs(n / d - p / 100) < 1e-12, `${p}% simplified fraction`);
  assert.equal(f.decimal, p / 100);
}
assert.deepEqual(M.zoomPercent(12.5), {
  whole: 12,
  tenths: 5,
  thousandths: 125,
  per1000: "125/1000",
});
assert.equal(M.zoomPercent(100).whole, 100);

// Successive discounts never add: 20% then 10% is 28% off, not 30%.
{
  const s = M.successive(100, 20, 10);
  assert.equal(s.after2, 72);
  assert.equal(s.equivalentOff, 28);
  assert.equal(s.naive, 70);
  assert.ok(s.after2 > s.naive);
}

// Unit block: p% of whole = part, so 100 blocks recover the whole.
for (const [part, p] of [
  [18, 30],
  [9, 15],
  [40, 80],
]) {
  const u = M.unitBlock(part, p);
  assert.ok(Math.abs(u.at(p) - part) < 1e-9 && Math.abs(u.whole - (part / p) * 100) < 1e-9);
}

// A slanted cut is longer than the height, so it cannot reproduce the rectangle.
{
  const c = M.parallelogramCut(8, 6, 3);
  assert.ok(
    c.slant > 6 &&
      c.area === 48 &&
      c.triangleArea === 24 &&
      c.rectangleFromAltitude &&
      !c.rectangleFromSlant,
  );
}

// Overlap: inclusion–exclusion, and the bounding box splits into union + gap.
for (let dx = 0; dx <= 8; dx++)
  for (let dy = 0; dy <= 6; dy++) {
    const s = M.overlapScan(6, 4, 5, 4, dx, dy);
    assert.equal(s.union, s.sum - s.overlap);
    assert.equal(s.bounding, s.union + s.gap);
    assert.ok(s.overlap >= 0 && s.gap >= 0);
  }

// Leftover as a fraction of one serving: whole × serving + leftover = supply.
for (const [halves, n, d] of [
  [6, 1, 2],
  [11, 3, 4],
  [9, 2, 3],
  [8, 1, 4],
]) {
  const r = M.remainderOfScoop(halves, n, d),
    supply = halves / 2,
    serving = n / d;
  assert.ok(
    Math.abs(r.whole * serving + r.fractionOfScoop * serving - supply) < 1e-9,
    `${halves / 2} ÷ ${n}/${d}`,
  );
  assert.equal(r.remN / r.remD, r.fractionOfScoop === 0 ? 0 : r.remN / r.remD);
}
assert.deepEqual(M.remainderOfScoop(6, 1, 2), { whole: 6, remN: 0, remD: 1, fractionOfScoop: 0 });

// Expression forms: a(x + b) = ax + ab for every x; ax + b is off by (a − 1)b everywhere.
for (const [a, b] of [
  [4, 3],
  [3, 2],
  [5, 1],
])
  for (let x = 0; x <= 10; x++) {
    const r = M.expressionRow(a, b, x);
    assert.equal(r.factored, r.distributed);
    assert.equal(r.factored - r.wrong, (a - 1) * b);
  }

// Reference zero: signed position and absolute distance.
assert.deepEqual(M.fromReference(-4, 3), { signed: -7, distance: 7, fromZero: 4 });
assert.deepEqual(M.taxicab(-3, 4, 2, 4), { dx: 5, dy: 0, total: 5 });
assert.equal(M.taxicab(-4, -2, 3, 4).total, 13);

// Balance: the inverse operation really solves it, and a wrong candidate keeps the lock shut.
assert.equal(M.balanceTape("add", 7, 19).x, 12);
assert.equal(M.balanceTape("multiply", 4, 36).x, 9);
assert.ok(M.lockTest("multiply", 4, 36, 9).open && !M.lockTest("multiply", 4, 36, 8).open);
assert.ok(M.lockTest("add", 7, 19, 12).open);

// Whole-number domain: only non-negative integers that satisfy the inequality.
assert.deepEqual(M.wholeDomain(15, "<=").slice(-2), [14, 15]);
assert.equal(M.wholeDomain(15, "<").at(-1), 14);
assert.equal(M.wholeDomain(3.5, "<=").at(-1), 3);
assert.ok(M.wholeDomain(15, "<=").every((n) => Number.isInteger(n) && n >= 0));

// Pattern rules: the true rule passes, a near miss fails with a real counterexample.
assert.ok(M.ruleCheck(4, 1, 4, 1).ok);
{
  const r = M.ruleCheck(4, 1, 4, 2);
  assert.ok(!r.ok && r.firstMiss.n === 1 && r.firstMiss.actual === 5 && r.firstMiss.guess === 6);
}
{
  const e = M.assumedEstimate(48, 80);
  assert.ok(e.low <= e.expected && e.expected <= e.high);
}

/* ---- number-sense lenses, over every setting their controls allow --------------------------------- */
const isPrime = (n) =>
  n > 1 && !Array.from({ length: n - 2 }, (_, i) => i + 2).some((d) => n % d === 0);
for (let a = 2; a <= 36; a++)
  for (let b = 2; b <= 36; b++) {
    let lcm = Math.max(a, b);
    while (lcm % a || lcm % b) lcm++;
    const primes = M.lcmFactors(a, b);
    assert.ok(primes.every(isPrime), `lcmFactors(${a}, ${b}) are primes`);
    assert.equal(
      primes.reduce((p, x) => p * x, 1),
      lcm,
      `lcmFactors(${a}, ${b}) multiply to the LCM`,
    );
    assert.equal(
      M.primeFactors(a).reduce((p, x) => p * x, 1),
      a,
    );
    assert.equal(M.multiplesTo(a, lcm).at(-1), lcm);
  }
// Division: the delivery controls step by 1.2 and 0.6, so work every pair in integer tenths.
for (let i = 1; i <= 150; i++)
  for (let j = 1; j <= 30; j++) {
    const a = Number((i * 1.2).toFixed(1)),
      b = Number((j * 0.6).toFixed(1)),
      p = M.partialQuotients(a, b);
    const A = i * 12,
      B = j * 6;
    assert.ok(Number.isInteger(p.divisor), `${a} ÷ ${b}: divisor is made whole`);
    assert.equal(p.quotient, Math.floor(A / B), `${a} ÷ ${b}: whole quotient`);
    assert.equal(
      p.steps.reduce((s, x) => s + x.groups, 0),
      p.quotient,
      `${a} ÷ ${b}: groups add up`,
    );
    assert.equal(
      Math.round(p.originalRemainder * 10),
      A % B,
      `${a} ÷ ${b}: remainder in original units`,
    );
    assert.ok(
      Math.abs(p.dividend / p.divisor - a / b) < 1e-9,
      `${a} ÷ ${b}: same quotient after scaling`,
    );
  }
for (const values of [
  [2, 4, 6, 8, 10, 12, 14, 16],
  [0, 0, 0, 0, 0, 0, 0, 50],
  [7, 7, 7, 7, 7, 7, 7, 7],
  [1, 2, 2, 3, 5, 8, 13, 50],
]) {
  const d = M.deviations(values);
  assert.ok(Math.abs(d.below - d.above) < 1e-5, `deviations balance for ${values}`);
  assert.ok(
    Math.abs(d.mad - statistics(values).mad) < 1e-6,
    `MAD agrees with the readout for ${values}`,
  );
  const q = M.quarters(values);
  assert.deepEqual(
    q.flatMap((g) => g.list),
    statistics(values).sorted,
    `quarters keep the ordered list`,
  );
  assert.ok(
    q.every((g) => g.list.length === 2 && g.list.every((v) => v >= g.from && v <= g.to)),
    `each value sits in its quarter for ${values}`,
  );
  assert.equal(
    q.reduce((s, g) => s + g.width, 0),
    Math.max(...values) - Math.min(...values),
  );
}
// The "add first" column only differs when something is added and the exponent is above 1.
for (let a = 2; a <= 5; a++)
  for (let b = 1; b <= 5; b++)
    for (let c = 0; c <= 12; c++) assert.equal(c + a ** b === (c + a) ** b, c === 0 || b === 1);
// A factor of 1 must not be told that ax + b is a different expression.
for (const es of [false, true])
  assert.ok(
    !/not equivalent|no es equivalente/.test(
      LENSES["expression:equivalence"].render({
        values: [1, 4, 2],
        view: {},
        t: (en, sp) => (es ? sp : en),
      }),
    ),
  );

/* ---- Unit 1 and 10 views, over every setting their controls allow ------------------------------ */
const plain = (key, values, view = {}) =>
  LENSES[key].render({ values, view, t: (en) => en }).replace(/<[^>]+>/g, "|");
for (let cents = 25; cents <= 1000; cents += 25)
  for (let n = 1; n <= 12; n++)
    for (const tool of ["tape", "table"]) {
      const out = plain("decimal:budget", [cents / 100, n], { tool }),
        left = 5000 - cents * n;
      assert.ok(out.includes(`= $${((cents * n) / 100).toFixed(2)} (`));
      assert.ok(
        out.includes(
          left > 0
            ? `$${(left / 100).toFixed(2)} is left`
            : left === 0
              ? "exactly $50.00"
              : `need $${(-left / 100).toFixed(2)} more`,
        ),
      );
    }
for (let a = 1; a <= 8; a++)
  for (let b = 0; b <= 12; b++)
    for (let c = 1; c <= 12; c++) {
      const out = plain("growth:tiles", [a, b, c]),
        html = LENSES["growth:tiles"].render({ values: [a, b, c], view: {}, t: (en) => en });
      assert.equal(html.match(/<rect /g).length, b + a * c, "one tile drawn per counted tile");
      assert.ok(out.includes(`|${b} + ${a} × ${c}|`) && out.includes(`|${b + a * c}|`));
    }
for (let a = -6; a <= 6; a++)
  for (let b = -6; b <= 6; b++)
    for (const mirror of ["x", "y"]) {
      const [p, q] = mirror === "y" ? [0 - a, b] : [a, 0 - b];
      const hit = plain("coordinates:symmetry", [a, b, p, q], { mirror });
      assert.ok(
        hit.includes(`B is the mirror image of A over the ${mirror}-axis.`) &&
          !/(^|[^\d])-0\b/.test(hit),
      );
      const miss = plain("coordinates:symmetry", [a, b, p === 6 ? 5 : p + 1, q], { mirror });
      assert.ok(miss.includes(`need to be at (${p}, ${q})`));
    }
for (let a = 1; a <= 12; a++)
  for (let b = 1; b <= 12; b++) {
    const out = plain("array:design", [a, b], { show: "all" }),
      mine = plain("array:design", [a, b]),
      sides = [...out.matchAll(/\|(\d+)\s×\s(\d+)\|/g)].map((m) => [+m[1], +m[2]]);
    const want = [];
    for (let r = 1; r <= a * b; r++)
      if ((a * b) % r === 0 && r <= (a * b) / r) want.push([r, (a * b) / r]);
    assert.deepEqual(sides, want);
    assert.equal(out.split("|yes|").length - 1, 1, "exactly one row is the student's design");
    assert.ok(!mine.includes("smallest perimeter is") && mine.split("|yes|").length === 2);
    assert.equal(
      [...mine.matchAll(/\|(\d+)\s×\s(\d+)\|/g)].length,
      1,
      "only their rectangle at first",
    );
  }

// Screen-reader labels use the singular too, and a square is called a square.
const label = (key, values) =>
  LENSES[key].render({ values, view: {}, t: (en) => en }).match(/aria-label="([^"]*)"/)[1];
assert.ok(label("decimal:budget", [10, 1]).includes("1 equal part of"));
assert.ok(label("growth:tiles", [3, 1, 2]).includes("1 starting tile and"));
assert.ok(plain("array:design", [2, 8], { show: "all" }).includes("It is a square."));

/* ---- every lens renders in both languages for the lab's own values and for edge values -------------- */
const bad = /NaN|undefined|Infinity|\[object|null/;
let renders = 0;
for (const b of labsWithLens) {
  const key = `${b.model.kind}:${b.model.mode}`,
    spec = LENSES[key];
  assert.ok(
    spec.title.length === 2 && spec.title.every(Boolean),
    `${key}: title in English and Spanish`,
  );
  assert.ok(
    spec.intro.length === 2 && spec.intro[1] !== spec.intro[0],
    `${key}: Spanish intro differs from English`,
  );
  for (const c of spec.controls) {
    if (c.type === "choice")
      for (const [, l] of c.options)
        assert.ok(l.length === 2 && l[1], `${key}: choice has Spanish`);
    else assert.ok(c.label.length === 2 && c.label[1], `${key}: ${c.key} label has Spanish`);
  }
  // View states: the default, each choice, and every action pressed with a number typed.
  const views = [
    Object.fromEntries(
      spec.controls.filter((c) => c.type !== "button").map((c) => [c.key, c.value]),
    ),
  ];
  for (const c of spec.controls.filter((x) => x.type === "choice"))
    for (const [v] of c.options) views.push({ ...views[0], [c.key]: v });
  for (const c of spec.controls.filter((x) => x.type === "range"))
    for (const v of [c.min, c.max]) views.push({ ...views[0], [c.key]: v });
  for (const k of ["check", "test", "step"])
    views.push(
      ...views.slice().map((v) => ({ ...v, [k]: true, low: "10", high: "20", m: "4", k: "1" })),
    );
  const valueSets = [b.model.values];
  if (b.model.kind === "percent") valueSets.push([5, 1], [100, 120], [45, 7]);
  if (b.model.kind === "balance") valueSets.push([1, 1, 0], [12, 60, 30]);
  if (b.model.kind === "inequality") valueSets.push([1, 0], [24, 30]);
  if (b.model.kind === "coordinates") valueSets.push([-6, -6, 6, 6], [0, 0, 0, 0]);
  if (b.model.kind === "line") valueSets.push([-10, 0], [10, 10]);
  if (b.model.kind === "fraction") valueSets.push([0.5, 5, 2], [8, 1, 8]);
  if (b.model.kind === "area") valueSets.push([1, 1, 1], [12, 12, 12]);
  if (b.model.kind === "factors") valueSets.push([2, 2], [35, 36], [36, 36], [2, 36]);
  if (b.model.kind === "growth") valueSets.push([1, 0, 1], [8, 12, 12], [8, 0, 12]);
  if (b.model.kind === "ratio") valueSets.push([1, 1], [12, 1], [1, 12], [6, 10]);
  if (b.model.kind === "division") valueSets.push([1.2, 18], [180, 0.6], [1.2, 0.6], [180, 18]);
  if (b.model.kind === "expression") valueSets.push([1, 1, 1], [8, 10, 10]);
  if (b.model.kind === "solid") valueSets.push([1, 1, 1], [10, 10, 10]);
  if (b.model.kind === "power") valueSets.push([2, 1, 0], [5, 5, 12]);
  if (b.model.kind === "conversion")
    valueSets.push([1, b.model.values[1]], [12, b.model.values[1]]);
  if (b.model.kind === "data")
    valueSets.push(
      [...b.model.values].map(() => 7),
      [...b.model.values].map((_, i) => (i * 7) % 50),
    );
  for (const values of valueSets)
    for (const view of views)
      for (const es of [false, true]) {
        const t = (en, sp) => (es ? sp : en);
        const html = spec.render({ values, result: {}, view, t });
        assert.ok(
          html.trim().length > 0,
          `${key}: empty body for ${JSON.stringify(values)} ${JSON.stringify(view)}`,
        );
        assert.ok(
          !bad.test(html.replace(/<[^>]+>/g, " ")),
          `${key} (${es ? "es" : "en"}): prints a bad token for ${JSON.stringify(values)} ${JSON.stringify(view)} → ${html.replace(/<[^>]+>/g, " ").match(bad)}`,
        );
        assert.equal(
          (html.match(/<svg/g) || []).length,
          (html.match(/<\/svg>/g) || []).length,
          `${key}: unbalanced svg`,
        );
        renders++;
      }
}

/* ---- sentences the sweep cannot catch: singulars and advice that must be true ------------------- */
const say = (key, values, view = {}) =>
  LENSES[key].render({ values, result: {}, view, t: (en) => en }).replace(/<[^>]+>/g, " ");
for (const [key, values] of [
  ["division:shipments", [6, 6]],
  ["expression:distribute", [1, 4, 2]],
  ["growth:fees", [5, 3, 1]],
  ["solid:net", [1, 1, 1]],
])
  assert.ok(
    !/(^|[^\d.])1 (groups|copies|parts|cubes|cubic units)/.test(say(key, values)),
    `${key}: singular for one`,
  );
assert.ok(say("power:order", [3, 1, 0]).includes("Raise the exponent and the added amount"));
assert.ok(say("division:shipments", [180, 16.2]).includes("18 ÷ 10 = 1.8"));

console.log(
  `learning-labs-lens: ${labsWithLens.length} labs have a lens; ${renders} renders (English + Spanish) clean; lens math re-derived`,
);
