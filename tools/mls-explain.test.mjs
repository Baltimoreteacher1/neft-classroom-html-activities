// Math Literacy Studio, Represent & Explain (/access-practice-lab/math-literacy/explain): the model and task data.
import assert from "node:assert/strict";
import test from "node:test";
import {
  cleanState,
  fadeOffer,
  frac,
  fracText,
  KINDS,
  LEVELS,
  languageCheck,
  nextInstance,
  numbersIn,
  recordExplanation,
  solutionState,
  stepControl,
  validateTask,
  workedSteps,
} from "../access-practice-lab/src/mls/explain-model.js";
import { CONNECTIVE_SETS, TASKS, taskById } from "../access-practice-lab/src/mls/explain-tasks.js";

const task = (id) => taskById(id);
const hasText = (o) => typeof o?.en === "string" && o.en && typeof o?.es === "string" && o.es;

test("five tasks cover the five required kinds", () => {
  assert.deepEqual(
    new Set(TASKS.map((t) => t.kind)),
    new Set(["ratio", "compare", "process", "strategies", "misconception"]),
  );
  assert.equal(new Set(TASKS.map((t) => t.id)).size, TASKS.length);
});

test("every task validates: each instance is solvable inside the controls and not solved at the start", () => {
  for (const t of TASKS) {
    assert.deepEqual(validateTask(t), [], t.id);
    assert.ok(t.instances.length >= 5, `${t.id} has several instances`);
  }
});

test("task data is bilingual and has scaffolds for every level", () => {
  for (const t of TASKS) {
    for (const k of ["title", "blurb", "learning", "job"]) assert.ok(hasText(t[k]), `${t.id}.${k}`);
    assert.ok(hasText(t.lang.prompt));
    assert.ok(t.lang.bank.length >= 4 && t.lang.bank.every((b) => b.en && b.es && b.pic));
    for (const lv of LEVELS) assert.ok(t.lang.frames[lv]?.length, `${t.id} frames ${lv}`);
    for (const x of t.instances) assert.ok(hasText(t.story(x)), `${t.id} story`);
  }
  for (const lv of LEVELS) assert.ok(CONNECTIVE_SETS[lv].length);
});

test("no hint ever states the answer the student must find", () => {
  for (const t of TASKS) {
    const k = KINDS[t.kind];
    for (const x of t.instances) {
      const ev = k.evaluate(x, k.init(x));
      assert.ok(ev.why, `${t.id}: a miss has a reason`);
      assert.equal(ev.why.hints.length, 3);
      const answer =
        t.kind === "ratio"
          ? String(k.answer(x))
          : t.kind === "compare"
            ? null
            : t.kind === "process"
              ? String(ev.total)
              : t.kind === "strategies"
                ? String(ev.answer)
                : workedSteps(x).right;
      if (!answer) continue;
      for (const h of ev.why.hints)
        assert.ok(
          !new RegExp(`(^|[^0-9/.])${answer.replace(/[/.]/g, "\\$&")}([^0-9/.]|$)`).test(h.en),
          `${t.id}: hint "${h.en}" shows ${answer}`,
        );
    }
  }
});

test("ratio: equivalence is multiplicative, adding the same number is named", () => {
  const t = task("ratio-tape");
  const x = t.instances[0]; // 2:3, target 6
  const k = KINDS.ratio;
  assert.equal(k.evaluate(x, { a: 6, b: 9 }).solved, true);
  assert.equal(k.evaluate(x, { a: 4, b: 6 }).equivalent, true);
  assert.equal(k.evaluate(x, { a: 4, b: 6 }).solved, false);
  assert.equal(k.evaluate(x, { a: 6, b: 7 }).why.code, "added");
  assert.equal(k.evaluate(x, { a: 6, b: 8 }).why.code, "not-equivalent");
  assert.equal(k.evaluate(x, { a: 5, b: 8 }).why.code, "a-target");
  for (const inst of t.instances) {
    for (let a = 1; a <= 12; a++)
      for (let b = 1; b <= 12; b++)
        assert.equal(k.evaluate(inst, { a, b }).equivalent, a / b === inst.base[0] / inst.base[1]);
  }
  assert.match(k.describe(x, { a: 4, b: 6 }).en, /equivalent to 2 to 3/);
  assert.match(k.describe(x, { a: 4, b: 5 }).en, /not equivalent/);
});

test("compare: copies and gap agree with times-as-many and difference", () => {
  const t = task("compare-bars");
  for (const x of t.instances) {
    const s = solutionState(t, x);
    const ev = KINDS.compare.evaluate(x, s);
    assert.equal(ev.diff, x.p.value - x.q.value);
    assert.equal(ev.times * x.q.value, x.p.value);
    assert.equal(KINDS.compare.evaluate(x, { ...s, copies: s.copies - 1 }).why.code, "copies-low");
    assert.equal(KINDS.compare.evaluate(x, { ...s, gap: s.gap + 1 }).why.code, "gap-high");
  }
});

test("process: chosen operations drive both rows; only divide-then-multiply reaches m", () => {
  const t = task("unit-rate-steps");
  const k = KINDS.process;
  for (const x of t.instances) {
    const pts = k.points(x, { ops: ["div-n", "mul-m"] });
    assert.deepEqual(pts[1], { items: 1, cost: x.cost / x.n });
    assert.deepEqual(pts[2], { items: x.m, cost: (x.cost / x.n) * x.m });
    assert.equal(k.evaluate(x, { ops: ["div-n", "mul-m"] }).solved, true);
    for (const a of ["div-n", "mul-n", "sub-n"])
      for (const b of ["mul-m", "add-m", "div-m"])
        if (a !== "div-n" || b !== "mul-m")
          assert.equal(k.evaluate(x, { ops: [a, b] }).solved, false, `${a} ${b}`);
    assert.equal(k.evaluate(x, { ops: ["mul-n", null] }).why.code, "step1");
    assert.equal(k.evaluate(x, { ops: ["div-n", "add-m"] }).why.code, "step2");
  }
  assert.match(
    k.describe(t.instances[0], { ops: ["div-n", null] }).en,
    /Step 1, ÷ 4: 1 notebook costs \$3/,
  );
});

test("strategies: both strategies give the same answer only when both are set up right", () => {
  const t = task("two-strategies");
  for (const x of t.instances) {
    const s = solutionState(t, x);
    const ev = KINDS.strategies.evaluate(x, s);
    assert.equal(ev.unitAnswer, ev.tableAnswer);
    assert.equal(ev.unitAnswer, (x.cost / x.n) * x.m);
    assert.equal(KINDS.strategies.evaluate(x, { ...s, unit: s.unit + 1 }).why.code, "unit");
    assert.equal(KINDS.strategies.evaluate(x, { ...s, k: s.k + 1 }).why.code, "k");
  }
});

test("misconception: the marked step is the first wrong one, its fix is the true value", () => {
  const t = task("find-the-mistake");
  for (const x of t.instances) {
    const w = workedSteps(x);
    assert.equal(new Set(w.options).size, w.options.length, "options distinct");
    assert.ok(w.options.includes(w.right) && w.options.includes(w.wrong));
    assert.notEqual(w.right, w.wrong);
    if (x.kind === "ratio-add") assert.equal(Number(w.right) / x.targetA, x.base[1] / x.base[0]);
    if (x.kind === "rate-flip") assert.equal(Number(w.right), x.cost / x.n);
    if (x.kind === "frac-flip") {
      const [a, b] = x.dividend;
      const [c, d] = x.divisor;
      assert.equal(w.right, fracText(frac(a * d, b * c)));
    }
    const k = KINDS.misconception;
    assert.equal(k.evaluate(x, { picked: 0, fix: null }).why.code, "step");
    assert.equal(k.evaluate(x, { picked: w.wrongStep, fix: w.wrong }).why.code, "fix");
    assert.equal(k.evaluate(x, { picked: w.wrongStep, fix: w.right }).solved, true);
  }
  // options do not always put the right answer first
  assert.ok(
    new Set(t.instances.map((x) => workedSteps(x).options.indexOf(workedSteps(x).right))).size > 1,
  );
});

test("fractions reduce and print", () => {
  assert.deepEqual(frac(6, 8), { n: 3, d: 4 });
  assert.deepEqual(frac(3, -6), { n: -1, d: 2 });
  assert.equal(fracText(frac(4, 2)), "2");
  assert.throws(() => frac(1, 0));
});

test("controls clamp; saved state is cleaned; new problem moves to another instance", () => {
  const t = task("ratio-tape");
  const x = t.instances[0];
  assert.equal(stepControl(t, x, { a: 12, b: 3 }, "a", 1).a, 12);
  assert.equal(stepControl(t, x, { a: 1, b: 3 }, "a", -1).a, 1);
  assert.deepEqual(cleanState(t, x, { a: 99, b: "x", evil: 1 }), { a: 12, b: 3 });
  assert.deepEqual(cleanState(task("unit-rate-steps"), x, { ops: [null, "mul-m"] }), {
    ops: [null, null],
  });
  assert.deepEqual(
    cleanState(task("find-the-mistake"), task("find-the-mistake").instances[0], {
      picked: 9,
      fix: "<b>",
    }),
    { picked: null, fix: null },
  );
  for (const tt of TASKS) assert.notEqual(nextInstance(tt, 0), 0);
  assert.equal(nextInstance(t, t.instances.length - 1), 0);
});

test("language check reports only what it detects", () => {
  const t = task("ratio-tape");
  const x = t.instances[0];
  const facts = KINDS.ratio.facts(x, { a: 6, b: 9 });
  const good = languageCheck(
    "The ratio 6 cups of juice to 9 cups of water is equivalent because both parts grew 3 times.",
    facts,
  );
  assert.equal(good.good, true);
  assert.deepEqual(
    good.items.map((i) => i.met),
    [true, true, true, true],
  );
  const empty = languageCheck("   ", facts);
  assert.equal(empty.empty, true);
  assert.equal(empty.good, false);
  const partial = languageCheck("I used more juice.", facts);
  assert.deepEqual(
    partial.items.map((i) => [i.id, i.met]),
    [
      ["number", false],
      ["math-word", false],
      ["connective", false],
      ["quantities", false],
    ],
  );
  assert.deepEqual(partial.items[3].missing, ["water"]);
  assert.equal(
    languageCheck("Nine waters and six juices, so it is the same ratio.", facts).good,
    true,
    "number words and plurals count",
  );
  assert.equal(
    languageCheck("13 juice water ratio because", facts).items[0].met,
    false,
    "a number not in the problem does not count",
  );
  assert.equal(languageCheck("so", facts).items[2].met, true);
  assert.equal(languageCheck("also", facts).items[2].met, false, "connectives match whole words");
  assert.equal(
    languageCheck(
      "Both the table and the unit rate",
      KINDS.strategies.facts(task("two-strategies").instances[0]),
    ).items[2].found.includes("both...and"),
    true,
  );
  assert.deepEqual(numbersIn("3/2 and 0.50 and twelve"), ["3/2", "0.5", "12"]);
  // every task's solved state yields facts the check can use
  for (const tt of TASKS)
    for (const inst of tt.instances) {
      const f = KINDS[tt.kind].facts(inst, solutionState(tt, inst));
      assert.ok(f.numbers.length && f.words.length && f.quantities.length === 2, tt.id);
    }
});

test("supports fade after two good explanations at a level, never past the lightest", () => {
  let pr = {};
  assert.equal(fadeOffer(pr, "1-2"), null);
  pr = recordExplanation(pr, "1-2", true);
  pr = recordExplanation(pr, "1-2", false);
  assert.equal(fadeOffer(pr, "1-2"), null);
  pr = recordExplanation(pr, "1-2", true);
  assert.equal(fadeOffer(pr, "1-2"), "3-4");
  assert.equal(fadeOffer(pr, "3-4"), null);
  pr = recordExplanation(recordExplanation(pr, "5-6", true), "5-6", true);
  assert.equal(fadeOffer(pr, "5-6"), null);
  assert.equal(fadeOffer(pr, "bogus"), "3-4", "an unknown level is treated as most support");
});

test("every reachable control state of every instance draws an SVG from model state", async () => {
  const { svgFor } = await import("../access-practice-lab/src/mls/explain-visuals.js");
  let drawn = 0;
  for (const t of TASKS)
    for (const x of t.instances) {
      const k = KINDS[t.kind];
      const states = [k.init(x), solutionState(t, x)];
      if (t.kind === "process")
        for (const a of ["div-n", "mul-n", "sub-n"])
          for (const b of [null, "mul-m", "add-m", "div-m"]) states.push({ ops: [a, b] });
      for (const c of k.controls(x))
        states.push({ ...k.init(x), [c.key]: c.max }, { ...k.init(x), [c.key]: c.min });
      for (const s of states)
        for (const L of ["en", "es"]) {
          const out = svgFor(t, x, s, L);
          for (const svg of Object.values(out)) {
            assert.match(svg, /^<svg[\s\S]*<\/svg>$/);
            assert.doesNotMatch(svg, /NaN|undefined|Infinity/);
            drawn++;
          }
        }
    }
  assert.ok(drawn > 400, `drew ${drawn}`);
  const t = taskById("ratio-tape");
  assert.notEqual(
    svgFor(t, t.instances[0], { a: 2, b: 3 }).main,
    svgFor(t, t.instances[0], { a: 4, b: 6 }).main,
    "the drawing follows the state",
  );
});
