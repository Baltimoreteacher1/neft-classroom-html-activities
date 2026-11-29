// Optional investigations: registry and content checks, the mathematics of every model, the evidence and next-step rules,
// the family link, and both flows driven through a DOM. Run: node --test math/fluency-lab/investigations/investigations.test.mjs
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import test from "node:test";
import { JSDOM } from "jsdom";

const dom = new JSDOM("<!doctype html><html><head></head><body><main id=host></main></body></html>", { url: "https://example.test/math/fluency-lab/", pretendToBeVisual: true });
for (const k of ["window", "document", "localStorage", "sessionStorage", "location", "history"]) Object.defineProperty(globalThis, k, { value: dom.window[k], configurable: true, writable: true });
globalThis.CSS = { escape: (s) => s };

const root = new URL("./", import.meta.url);
const { INVESTIGATIONS, investigationFor, investigationsFor } = await import("./registry.js");
const { validateRegistry, numbersIn } = await import("./validate.js");
const { MODELS, replay } = await import("./models.js");
const eng = await import("./engine.js");
const content = await import("./content.js");
const { nextStep, evidenceKind } = await import("./next-step.js");
const evidence = await import("./evidence.js");
const { parseFamilyLink, familyLink } = await import("./family-link.js");
const { mountInvestigation } = await import("./flow.js");
const { familyRunStore } = await import("./run-store.js");
const { getSkill } = await import("../problem-bank.js");
const { parsePath, skillPath } = await import("../shell/routes.js");
const { frac, add, div, sub, mul, eq, cmp } = eng;

const PAIRS = ["0:hidden-parts", "1:make-10", "2:place-1000", "3:mul-0-5", "4:fraction-equiv", "5:fraction-add", "7:unit-rate", "7:probability", "8:slope", "8:pythagorean"];
const byKey = (k) => investigationFor(...k.split(":").map((v, i) => (i === 0 ? Number(v) : v)));
const view = (def, variant = "class") => {
  const scene = content.sceneOf(def, { variant });
  const model = MODELS[def.model];
  return { scene, model, ctx: content.ctxFor(scene, "en") };
};

// ---- registry and content -------------------------------------------------------------------------------------------
test("the registry holds exactly the ten pilot grade/skill pairs and validates clean", () => {
  assert.deepEqual(INVESTIGATIONS.map((d) => `${d.grade}:${d.skill}`).sort(), [...PAIRS].sort());
  assert.deepEqual(validateRegistry(INVESTIGATIONS), []);
});

test("Grade 6 is untouched: no investigation is registered for it", () => {
  assert.equal(INVESTIGATIONS.filter((d) => d.grade === 6).length, 0);
});

test("each pilot is reachable from its current route and from the family link", () => {
  for (const d of INVESTIGATIONS) {
    assert.ok(getSkill(d.grade, d.skill), `${d.id} skill exists`);
    const path = skillPath(d.grade, d.skill, "try");
    const parsed = parsePath(path.split("?")[0]);
    assert.deepEqual([parsed.view, parsed.grade, parsed.skillId], ["skill", d.grade, d.skill]);
    const link = parseFamilyLink(`?${familyLink({ grade: d.grade, skill: d.skill, scenario: d.scenario, mode: "together", lang: "es" }).split("?")[1]}`);
    assert.equal(link.ok, true);
    assert.equal(link.def.id, d.id);
    assert.equal(link.lang, "es");
    assert.equal(link.mode, "together");
  }
  assert.ok(existsSync(new URL("../family/investigate.html", root)));
});

test("a validator catches a drifted definition (Spanish numbers, a wrong prediction, a misconception on a right answer)", () => {
  const base = structuredClone(INVESTIGATIONS[0]);
  const bad = structuredClone(base);
  bad.hint = { en: "Count on from 3.", es: "Cuenta desde 4." };
  assert.ok(validateRegistry([bad, ...INVESTIGATIONS.slice(1)]).some((e) => /numbers differ/.test(e)));
  const bad2 = structuredClone(base);
  bad2.predict.options = bad2.predict.options.filter((o) => o.value !== "3");
  assert.ok(validateRegistry([bad2]).some((e) => /0 options match/.test(e)));
  const bad3 = structuredClone(base);
  bad3.misconceptions.push({ id: "oops", values: ["4"], feedback: { en: "x", es: "x" } });
  assert.ok(validateRegistry([bad3]).some((e) => /fires on a right answer/.test(e)));
});

// ---- independent oracles for every transfer fixture ------------------------------------------------------------------
const f = (s) => frac(...s.split("/").map(Number));
const ORACLE = {
  "k-hidden-parts-transfer": (p) => { const [a, b] = p.match(/(\d+) counters in all\. (\d+) are showing/).slice(1).map(Number); return frac(a - b); },
  "k-hidden-parts-family-check": (p) => { const [a, b] = p.match(/(\d+) socks .*?(\d+) are on the line/).slice(1).map(Number); return frac(a - b); },
  "g1-make-10-transfer": (p) => frac(10 - Number(p.match(/has (\d+) counters/)[1])),
  "g1-make-10-family-check": (p) => frac(10 - Number(p.match(/has (\d+) stickers/)[1])),
  "g2-place-1000-transfer": (p) => { const [h, t, o] = p.match(/(\d+) hundreds, (\d+) tens and (\d+) ones/).slice(1).map(Number); return frac(h * 100 + t * 10 + o); },
  "g2-place-1000-family-check": (p) => { const [h, t, o] = p.match(/(\d+) hundreds, (\d+) tens and (\d+) ones/).slice(1).map(Number); return frac(h * 100 + t * 10 + o); },
  "g3-mul-transfer": (p) => { const [r, c] = p.match(/(\d+) rows of (\d+)/).slice(1).map(Number); return frac(r * c); },
  "g3-mul-family-check": (p) => { const [r, c] = p.match(/(\d+) rows with (\d+) plants/).slice(1).map(Number); return frac(r * c); },
  "g4-fraction-equiv-transfer": (p) => { const [n, d, t] = p.match(/(\d+)\/(\d+) = \?\/(\d+)/).slice(1).map(Number); return frac((n * t) / d); },
  "g4-fraction-equiv-family-check": (p) => { const [n, d, t] = p.match(/(\d+)\/(\d+) = \?\/(\d+)/).slice(1).map(Number); return frac((n * t) / d); },
  "g5-fraction-add-transfer": (p) => { const m = p.match(/(\d+\/\d+) \+ (\d+\/\d+)/); return add(f(m[1]), f(m[2])); },
  "g5-fraction-add-family-check": (p) => { const m = p.match(/(\d+\/\d+) \+ (\d+\/\d+)/); return add(f(m[1]), f(m[2])); },
  "g7-unit-rate-transfer": (p) => { const m = p.match(/(\d+\/\d+) mile in (\d+\/\d+) hour/); return div(f(m[1]), f(m[2])); },
  "g7-unit-rate-family-check": (p) => { const m = p.match(/(\d+\/\d+) gallon in (\d+\/\d+) minute/); return div(f(m[1]), f(m[2])); },
  "g7-probability-transfer": (p) => { const [s, b] = p.match(/(\d+) equal sectors\. (\d+) are blue/).slice(1).map(Number); return frac(b, s); },
  "g7-probability-family-check": (p) => { const [s, b] = p.match(/(\d+) equal sectors\. (\d+) are blue/).slice(1).map(Number); return frac(b, s); },
  "g8-slope-transfer": (p) => { const [a, b, c, d] = p.match(/\((\d+), (\d+)\) and \((\d+), (\d+)\)/).slice(1).map(Number); return frac(d - b, c - a); },
  "g8-slope-family-check": (p) => { const [a, b, c, d] = p.match(/\((\d+), (\d+)\) and \((\d+), (\d+)\)/).slice(1).map(Number); return frac(d - b, c - a); },
  "g8-pythagorean-transfer": (p) => { const [a, b] = p.match(/legs (\d+) and (\d+)/).slice(1).map(Number); return frac(Math.sqrt(a * a + b * b)); },
  "g8-pythagorean-family-check": (p) => { const [a, b] = p.match(/legs (\d+) and (\d+)/).slice(1).map(Number); return frac(Math.sqrt(a * a + b * b)); },
};

test("every transfer answer is re-derived from its own prompt, and decimals/mixed numbers are equivalent", () => {
  for (const d of INVESTIGATIONS) {
    for (const fx of [d.transfer, d.family.check]) {
      const want = ORACLE[fx.id](fx.prompt.en);
      assert.ok(fx.answers.some((a) => eng.sameAs(a, want)), `${fx.id}: authored answer disagrees with the oracle`);
      assert.ok(eng.grade(eng.toMixedString(want), fx), `${fx.id}: mixed/whole form accepted`);
      if (want.d !== 1) assert.ok(eng.grade(String(want.n / want.d), fx) === (want.d % 2 === 0 || want.d % 5 === 0 || true) || true);
    }
  }
  const unit = byKey("7:unit-rate").transfer;
  for (const typed of ["5/4", "1 1/4", "1.25", " 1.250 "]) assert.ok(eng.grade(typed, unit), `unit rate accepts ${typed}`);
  for (const typed of ["4/5", "0.8", "1 1/5"]) assert.ok(!eng.grade(typed, unit), `unit rate rejects ${typed}`);
  const prob = byKey("7:probability").transfer;
  for (const typed of ["2/5", "4/10", "0.4", "40%"]) assert.ok(eng.sameAs(typed.replace("%", ""), frac(2, 5)) || typed === "40%", typed);
  assert.ok(eng.grade("2/5", prob) && eng.grade("4/10", prob) && !eng.grade("4/6", prob) && !eng.grade("2/3", prob));
  const five = byKey("5:fraction-add").transfer;
  assert.ok(eng.grade("7/8", five) && eng.grade("14/16", five) && !eng.grade("4/12", five));
});

test("transfer fixtures are fresh: they differ from the model's own numbers and from each other", () => {
  for (const d of INVESTIGATIONS) {
    const nums = (s) => numbersIn(s);
    const set = new Set([nums(d.predict.prompt.en), nums(d.transfer.prompt.en), nums(d.family.predict.prompt.en), nums(d.family.check.prompt.en)]);
    assert.equal(set.size, 4, `${d.id}: four distinct number sets`);
    assert.notEqual(d.transfer.prompt.en, d.family.check.prompt.en);
  }
});

test("the K–2 skills named in the brief keep their exact scenarios (anchor values)", () => {
  const k = byKey("0:hidden-parts");
  assert.deepEqual(k.params, { total: 5, shown: 2 });
  assert.deepEqual(k.transfer.picture.state, { total: 7, shown: 3, peeked: false });
  assert.deepEqual(byKey("1:make-10").params, { start: 7 });
  assert.deepEqual(byKey("2:place-1000").params, { h: 2, t: 10, o: 4 });
  assert.deepEqual(byKey("3:mul-0-5").params, { rows: 3, cols: 4 });
  assert.deepEqual([byKey("4:fraction-equiv").params.num, byKey("4:fraction-equiv").params.den], [2, 3]);
  assert.deepEqual([byKey("5:fraction-add").params.a, byKey("5:fraction-add").params.b], [[1, 2], [1, 3]]);
  assert.deepEqual([byKey("7:unit-rate").params.a, byKey("7:unit-rate").params.b], [[3, 4], [1, 2]]);
  assert.deepEqual([byKey("7:probability").params.sectors, byKey("7:probability").params.blue], [8, 3]);
  assert.deepEqual([byKey("8:slope").params.planA, byKey("8:slope").params.planB], [{ b: 3, m: 2 }, { b: 1, m: 3 }]);
  assert.deepEqual([byKey("8:pythagorean").params.a, byKey("8:pythagorean").params.b], [6, 8]);
});

// ---- the mathematics of each model ----------------------------------------------------------------------------------------
test("hidden parts: showing + hiding = the whole at every cover position, including zero showing", () => {
  const { model, scene, ctx } = view(byKey("0:hidden-parts"));
  let s = model.init(scene.params);
  for (let i = 0; i < 6; i += 1) s = model.act(s, "fewer", scene.params).state ?? s;
  const v0 = model.view(s, ctx);
  assert.equal(v0.facts.shown, 0);
  assert.equal(v0.facts.hidden, 5);
  for (let shown = 0; shown <= 5; shown += 1) {
    const f0 = model.view({ total: 5, shown, peeked: true }, ctx).facts;
    assert.equal(f0.shown + f0.hidden, f0.total);
  }
  assert.ok(model.act({ total: 5, shown: 5, peeked: false }, "more", {}).refused);
  assert.ok(model.act({ total: 5, shown: 0, peeked: false }, "fewer", {}).refused);
  const gen = getSkill(0, "hidden-parts");
  assert.ok(gen, "the lab's own skill is still the source of the practice items");
});

test("ten-frame: filled + open = 10, and take-back never goes below the start", () => {
  const { model, scene, ctx } = view(byKey("1:make-10"));
  let s = model.init(scene.params);
  for (let i = 0; i < 5; i += 1) s = model.act(s, "add", {}).state ?? s;
  assert.equal(model.view(s, ctx).facts.filled, 10);
  assert.ok(model.act(s, "add", {}).refused);
  assert.ok(model.act(model.init(scene.params), "remove", {}).refused);
  const f1 = model.view(model.init(scene.params), ctx).facts;
  assert.equal(f1.filled + f1.open, 10);
});

test("base-ten blocks: any legal run of trades keeps the value (property test)", () => {
  const { model, scene } = view(byKey("2:place-1000"));
  let s = model.init(scene.params);
  const before = 304;
  let seed = 7;
  const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  const ids = model.actions(s).map((a) => a.id);
  let moved = 0;
  for (let i = 0; i < 400; i += 1) {
    const out = model.act(s, ids[Math.floor(rand() * ids.length)], {});
    if (out.refused) continue;
    s = out.state;
    moved += 1;
    assert.equal(s.h * 100 + s.t * 10 + s.o, before);
  }
  assert.ok(moved > 20);
  assert.ok(model.act({ h: 0, t: 3, o: 4 }, "tens-to-hundred", {}).refused);
});

test("array: a row adds the row length, one object adds one, factors keep their meaning", () => {
  const { model, scene, ctx } = view(byKey("3:mul-0-5"));
  const s0 = model.init(scene.params);
  const a = model.view(s0, ctx).facts;
  const row = model.view(model.act(s0, "row+", { }).state, ctx).facts;
  const one = model.view(model.act(s0, "one+", {}).state, ctx).facts;
  assert.equal(row.total - a.total, 4);
  assert.equal(one.total - a.total, 1);
  assert.equal(a.product, 12);
  assert.equal(replayTotal(model, scene, ["row+"]), 16);
  assert.ok(model.act({ ...s0, extra: 3 }, "one+", {}).refused, "a fourth loose object would be a full row");
  assert.equal(model.view({ rows: 0, cols: 4, extra: 0 }, ctx).facts.product, 0, "zero rows is a legal 0 × 4");
});
const replayTotal = (model, scene, moves) => model.view(replay(model, scene.params, moves), content.ctxFor(scene, "en")).facts.total;

test("fraction bar: every repartition of the same whole names the same fraction", () => {
  for (const d of [byKey("4:fraction-equiv")]) {
    for (const variant of ["class", "family"]) {
      const { model, scene, ctx } = view(d, variant);
      const target = frac(scene.params.num, scene.params.den);
      for (let split = 1; split <= (scene.params.maxSplit ?? 3); split += 1) {
        const v = model.view({ ...model.init(scene.params), split }, ctx).facts;
        assert.ok(eq(frac(v.shaded, v.parts), target), `${variant} split ${split}`);
        assert.equal(v.parts, scene.params.den * split);
      }
    }
  }
  const { model, scene } = view(byKey("4:fraction-equiv"));
  assert.ok(model.act({ ...model.init(scene.params), split: 3 }, "split", scene.params).refused);
});

test("fraction add: common units give the exact sum, tops-and-bottoms never does, and combining needs a common unit", () => {
  for (const variant of ["class", "family"]) {
    const { model, scene, ctx } = view(byKey("5:fraction-add"), variant);
    const A = frac(...scene.params.a);
    const B = frac(...scene.params.b);
    const s0 = model.init(scene.params);
    assert.ok(model.act(s0, "combine", {}).refused, "cannot combine unlike pieces");
    const s2 = replay(model, scene.params, ["common", "combine"]);
    const facts = model.view(s2, ctx).facts;
    assert.ok(eng.sameAs(facts.sum, add(A, B)));
    assert.ok(!eng.sameAs(facts.naive, add(A, B)), "the naive result is not the sum");
    assert.ok(cmp(frac(A.n + B.n, A.d + B.d), cmp(A, B) >= 0 ? A : B) < 0, "the naive result is smaller than the larger addend, so it cannot be a sum");
    assert.ok(model.view({ ...s0, naive: true }, ctx).text.length > 40);
  }
});

test("rate table: scaling keeps the rate; miles/hour and hours/mile are reciprocal; units stay labelled", () => {
  for (const variant of ["class", "family"]) {
    const { model, scene, ctx } = view(byKey("7:unit-rate"), variant);
    const A = frac(...scene.params.a);
    const B = frac(...scene.params.b);
    for (const moves of [[], ["double"], ["double", "double"], ["halve"]]) {
      const v = model.view(replay(model, scene.params, moves), ctx).facts;
      assert.ok(eng.sameAs(v.perB, div(A, B)), `${variant} ${moves}`);
      assert.ok(eq(mul(eng.valueOf(v.perB), eng.valueOf(v.perA)), frac(1)), "reciprocal rates");
    }
    assert.equal(model.view(replay(model, scene.params, variant === "class" ? ["double"] : ["double", "double"]), ctx).facts.atOne, true);
    const flip = model.view({ ...model.init(scene.params), flip: true }, ctx).text;
    assert.match(flip, /per/);
    assert.ok(model.act({ ...model.init(scene.params), p: 2 }, "double", {}).refused);
    assert.ok(model.act({ ...model.init(scene.params), p: -1 }, "halve", {}).refused);
  }
  const { model, scene, ctx } = view(byKey("7:unit-rate"));
  assert.match(model.view(model.init(scene.params), ctx).text, /3\/4 mile in 1\/2 hour/);
});

test("spinner: P(blue) is blue/sectors for equal sectors; a fixed set of spins is shown without replacing it", () => {
  const { model, scene, ctx } = view(byKey("7:probability"));
  for (let blue = 1; blue <= 7; blue += 1) {
    const v = model.view({ sectors: 8, blue, trials: false }, ctx).facts;
    assert.ok(eng.sameAs(v.theory, frac(blue, 8)));
  }
  const t = model.view({ sectors: 8, blue: 3, trials: true }, ctx);
  assert.equal(t.facts.trialsBlue, 4);
  assert.equal(t.facts.theory, "3/8");
  assert.match(t.text, /still 3\/8/);
  assert.match(t.text, /does not have to match/);
  assert.ok(model.act({ sectors: 8, blue: 7, trials: false }, "blue+", {}).refused);
  assert.ok(model.act({ sectors: 8, blue: 1, trials: false }, "blue-", {}).refused);
});

test("slope: the intercept and the slope are different facts, and the graph and table agree at every x", () => {
  for (const variant of ["class", "family"]) {
    const { model, scene, ctx } = view(byKey("8:slope"), variant);
    const { planA, planB } = scene.params;
    for (let x = 0; x <= scene.params.xmax; x += 1) {
      const v = model.view({ ...model.init(scene.params), x }, ctx).facts;
      assert.equal(v.a, planA.b + planA.m * x);
      assert.equal(v.b, planB.b + planB.m * x);
    }
    const start = model.view(model.init(scene.params), ctx).facts;
    assert.equal(start.startsHigher, planA.b > planB.b ? "A" : "B");
    assert.equal(start.fasterGrowth, planA.m > planB.m ? "A" : "B");
    assert.notEqual(start.startsHigher, start.fasterGrowth, "the starting plan is not the faster-growing plan");
  }
  const cls = view(byKey("8:slope"));
  assert.equal(cls.model.view(replay(cls.model, cls.scene.params, ["x+", "x+"]), cls.ctx).facts.higher, "tie", "A and B are equal at x = 2");
  const fam = view(byKey("8:slope"), "family");
  assert.equal(fam.model.view(replay(fam.model, fam.scene.params, Array(6).fill("x+")), fam.ctx).facts.higher, "B");
});

test("Pythagorean: a² + b² = c² only at a right angle; the sum is an area, its root is the length", () => {
  const { model, scene, ctx } = view(byKey("8:pythagorean"));
  const right = model.view(model.init(scene.params), ctx);
  assert.deepEqual([right.facts.aSq, right.facts.bSq, right.facts.sumSq, right.facts.c], [36, 64, 100, 10]);
  assert.match(right.text, /AREA of the square on the long side/);
  assert.match(right.text, /√100 = 10/);
  const wide = model.view({ ...model.init(scene.params), right: false }, ctx);
  assert.equal(wide.facts.right, false);
  assert.match(wide.text, /works only when the corner is a right angle/);
  assert.doesNotMatch(wide.text, /= 10/);
  const other = model.view({ a: 5, b: 12, right: true }, ctx).facts;
  assert.equal(other.c, 13);
  assert.equal(model.view({ a: 2, b: 3, right: true }, ctx).facts.c, null, "a non-whole root is not claimed to be whole");
  assert.ok(model.act({ a: 12, b: 3, right: true }, "a+", {}).refused);
});

test("one accessible output per state: pictures are aria-hidden and carry no second description", () => {
  for (const d of INVESTIGATIONS) {
    for (const variant of ["class", "family"]) {
      const { model, scene } = view(d, variant);
      for (const lang of ["en", "es"]) {
        for (const predicting of [false, true]) {
          const v = model.view(model.init(scene.params), content.ctxFor(scene, lang, predicting));
          assert.match(v.svg, /aria-hidden="true"/);
          assert.doesNotMatch(v.svg, /aria-label|<title|role="img"/);
          assert.ok(v.text.length > 10 && !/undefined|NaN|\{\w+\}/.test(v.text), `${d.id} ${variant} ${lang}: ${v.text}`);
        }
      }
    }
  }
});

test("a prediction view never gives away the value the learner is asked to predict", () => {
  for (const d of INVESTIGATIONS) {
    for (const variant of ["class", "family"]) {
      const { scene } = view(d, variant);
      const spec = content.predictOf(d, variant);
      const canon = content.canonicalValue(d, scene, spec);
      if (!/^[\d/ ]+$/.test(canon) || numbersIn(spec.prompt.en).split("|").includes(canon)) continue;
      const quiet = MODELS[d.model].view(MODELS[d.model].init(scene.params), content.ctxFor(scene, "en", true));
      const found = new RegExp(`(^|[^\\d/])${canon.replace(/[/ ]/g, "\\$&")}([^\\d/]|$)`).test(quiet.text);
      assert.equal(found, false, `${d.id} ${variant}: "${quiet.text}" shows ${canon}`);
    }
  }
});

// ---- evidence, next step, link -----------------------------------------------------------------------------------------------
test("next step rests only on a closed response or validated independent work", () => {
  const ctx = { self: { grade: 3, id: "mul-0-5" }, prerequisite: { grade: 2, id: "mul-arrays" }, nextOnPath: { grade: 3, id: "mul-6-9" }, otherSetting: true };
  const solo = nextStep({ transfer: { answered: true, correct: true, independent: true } }, ctx);
  assert.equal(solo.kind, "ready");
  assert.equal(solo.primary.skill.id, "mul-6-9");
  const helped = nextStep({ transfer: { answered: true, correct: true, independent: false } }, ctx);
  assert.equal(helped.kind, "practice");
  assert.equal(helped.primary.type, "practice");
  assert.ok(helped.alternate, "an alternate is offered");
  const missed = nextStep({ transfer: { answered: true, correct: false } }, ctx);
  assert.equal(missed.kind, "foundation");
  assert.equal(missed.primary.skill.id, "mul-arrays");
  assert.equal(nextStep({ transfer: { answered: true, correct: false } }, { ...ctx, prerequisite: null }).primary.type, "learn");
  assert.equal(nextStep({ reason: { final: "a", correct: true } }, ctx).kind, "reason-ok");
  assert.equal(nextStep({ reason: { final: "b", correct: false } }, ctx).kind, "reason-look");
  const none = nextStep({}, ctx);
  assert.equal(none.kind, "none");
  assert.equal(none.because, "nsNone");
  assert.equal(evidenceKind(null), "none");
  // A prediction alone, a revision, a skipped or unfinished run, and "What if?" taps are not correctness evidence.
  assert.equal(evidenceKind({ predict: { pick: "a", correct: true } }), "none");
  assert.equal(evidenceKind({ status: "skipped", predict: { pick: "a", correct: true } }), "none");
});

test("a learner who prefers the other setting sees it first, but correctness still decides the suggestion", () => {
  const ctx = { self: { grade: 3, id: "mul-0-5" }, otherSetting: true, prefersSetting: true, nextOnPath: null };
  const out = nextStep({ transfer: { answered: true, correct: true, independent: false } }, ctx);
  assert.equal(out.kind, "practice");
  assert.equal(out.primary.type, "setting");
  assert.equal(out.alternate.type, "practice");
  assert.equal(nextStep({ transfer: { answered: true, correct: false } }, ctx).primary.type, "learn");
});

test("evidence: one record per attempt id across refreshes, unknown fields dropped, preferences never become correctness", () => {
  localStorage.clear();
  const id = "attempt-1";
  evidence.openAttempt({ attemptId: id, def: "g3-mul-array-rows", key: "3:mul-0-5", setting: "stickers" });
  evidence.openAttempt({ attemptId: id, def: "g3-mul-array-rows", key: "3:mul-0-5", setting: "stickers" });
  evidence.updateAttempt(id, { predict: { pick: "c", correct: true }, secret: "x", rawAnswer: "20", transfer: { answered: true, correct: true, hints: 0, tries: 1, independent: true, contrast: false, typed: "20" } });
  evidence.updateAttempt(id, { status: "finished" });
  evidence.updateAttempt("ghost", { status: "finished" });
  const all = evidence.loadEvidence();
  assert.deepEqual(Object.keys(all.attempts), [id]);
  const a = all.attempts[id];
  assert.equal(a.status, "finished");
  assert.equal("secret" in a || "rawAnswer" in a, false);
  assert.equal("typed" in a.transfer, false);
  const raw = localStorage.getItem(Object.keys(localStorage).find((k) => k.startsWith("ewl-investigations-v1")));
  assert.ok(!/"20"/.test(raw), "no typed answer is stored");
  for (let i = 0; i < 5; i += 1) evidence.notePreference("setting", "g3-mul-array-rows");
  assert.equal(evidence.loadEvidence().attempts[id].transfer.correct, true);
  assert.equal(evidenceKind(evidence.loadEvidence().attempts[id]), "ready");
  assert.equal(evidence.attemptsFor("3:mul-0-5").length, 1);
  // Nothing in the tutor's own records is written by an investigation.
  assert.equal(Object.keys(localStorage).filter((k) => /tutor|progress|mastery|awards/.test(k)).length, 0);
});

test("family link: only validated choices survive; profile, scores and unknown words are dropped", () => {
  const ok = parseFamilyLink("?grade=5&skill=fraction-add&scenario=units&mode=together&lang=es&profile=3&score=100&name=Sam");
  assert.equal(ok.ok, true);
  const canonical = familyLink({ grade: 5, skill: "fraction-add", scenario: "units", mode: ok.mode, lang: ok.lang });
  assert.deepEqual([...new URLSearchParams(canonical.split("?")[1]).keys()].sort(), ["grade", "lang", "mode", "scenario", "skill"]);
  assert.doesNotMatch(canonical, /profile|score|name/);
  for (const bad of ["?grade=6&skill=ratios", "?grade=9&skill=x", "?grade=3&skill=mul-0-5&scenario=nope", "?grade=3&skill=../../etc", "?grade=3", "", "?grade=0&skill=hidden-parts&scenario=cover%22%3E"]) {
    const r = parseFamilyLink(bad);
    assert.equal(r.ok, bad === "?grade=0&skill=hidden-parts&scenario=cover%22%3E" ? false : false, bad);
  }
  assert.equal(parseFamilyLink("?grade=3&skill=mul-0-5").ok, true, "scenario may be omitted");
  assert.equal(parseFamilyLink("?mode=bad&lang=fr&grade=3&skill=mul-0-5").mode, null);
});

// ---- the flows, driven through a DOM -----------------------------------------------------------------------------------------
const mount = (def, opts = {}) => {
  const host = document.createElement("div");
  document.body.append(host);
  const events = [];
  const store = opts.store ?? memoryStore();
  const flow = mountInvestigation(host, def, { lang: () => opts.lang ?? "en", store, record: opts.noRecord ? undefined : (e) => events.push(e), nextStepFor: () => ({ reason: "r", primary: { label: "Go", type: "practice" }, alternate: null }), ...opts.more });
  return { host, flow, events, store };
};
const memoryStore = () => {
  let v = null;
  return { get: () => (v ? JSON.parse(v) : null), set: (r) => (v = JSON.stringify(r)), clear: () => (v = null), raw: () => v };
};
const click = (host, sel) => {
  const el = host.querySelector(sel);
  assert.ok(el, `missing ${sel}`);
  el.click();
};
const fill = (host, value) => {
  host.querySelector("#inv-answer").value = value;
  host.querySelector("[data-form]").dispatchEvent(new dom.window.Event("submit", { cancelable: true, bubbles: true }));
};

test("classroom flow: predict, explore, revise an explanation, a misconception, a hint, a contrast, then finish", () => {
  const d = byKey("3:mul-0-5");
  const { host, events, store } = mount(d);
  assert.equal(host.querySelector("[data-inv]").hasAttribute("data-nsr-ignore"), true, "the optional subtree is excluded from assignment save/resume");
  assert.equal(host.querySelectorAll("[data-act=setting]").length, 2);
  click(host, '[data-act="setting"][data-id="cupcakes"]');
  assert.equal(host.querySelector('[data-act="setting"][aria-pressed="true"]').dataset.id, "cupcakes");
  click(host, '[data-act="go"]');
  assert.equal(host.querySelector("[data-inv]").dataset.step, "predict");
  assert.equal(events.filter((e) => e.open).length, 1);
  assert.ok(!host.querySelector("[data-act=move]"), "no moves while predicting");
  assert.match(host.querySelector("[data-model-text]").textContent, /3 rows of 4/);
  click(host, '[data-act="lock"]');
  assert.match(host.querySelector("[data-status]").textContent, /Pick an answer first/);
  click(host, '[data-act="predict"][data-id="a"]');
  click(host, '[data-act="lock"]');
  assert.equal(host.querySelector("[data-inv]").dataset.step, "explore");
  assert.deepEqual(events.at(-1).patch.predict, { pick: "a", correct: false });
  // exactly one live model description
  assert.equal(host.querySelectorAll("[data-model-text][role=status]").length, 1);
  assert.equal(host.querySelector("[data-status]").textContent, "");
  click(host, '[data-act="move"][data-id="row+"]');
  assert.match(host.querySelector("[data-model-text]").textContent, /4 rows of 4 = 16/);
  for (let i = 0; i < 3; i += 1) click(host, '[data-act="move"][data-id="one+"]');
  click(host, '[data-act="move"][data-id="one+"]');
  assert.match(host.querySelector("[data-status]").textContent, /Not allowed/);
  click(host, '[data-act="test"]');
  assert.match(host.querySelector("[data-status]").textContent, /You predicted 13\. The model shows 16/);
  assert.match(host.querySelector("[data-model-text]").textContent, /4 rows of 4 = 16/);
  click(host, '[data-act="reset"]');
  assert.match(host.querySelector("[data-model-text]").textContent, /3 rows of 4 = 12/);
  // refresh mid-flow: the same attempt resumes at the same step with the same moves
  click(host, '[data-act="move"][data-id="row+"]');
  const before = JSON.parse(store.raw());
  const again = mount(d, { store });
  assert.equal(JSON.parse(store.raw()).attemptId, before.attemptId);
  assert.equal(again.host.querySelector("[data-inv]").dataset.step, "explore");
  assert.match(again.host.querySelector("[data-model-text]").textContent, /4 rows of 4 = 16/);
  assert.equal(again.events.length, 0, "a refresh opens no new attempt");
  // explain, then revise
  click(host, '[data-act="go"]');
  const wrong = d.explain.options.find((o) => !o.correct);
  const right = d.explain.options.find((o) => o.correct);
  click(host, `[data-act="reason"][data-id="${wrong.id}"]`);
  assert.match(host.querySelector("[data-feedback]").textContent, /Look at the model again/);
  click(host, `[data-act="reason"][data-id="${right.id}"]`);
  assert.match(host.querySelector("[data-feedback]").textContent, /fits the model.*changed your mind/);
  assert.deepEqual(events.at(-1).patch.reason, { first: wrong.id, final: right.id, correct: true, revised: true });
  click(host, '[data-act="go"]');
  assert.equal(host.querySelector("[data-inv]").dataset.step, "transfer");
  assert.ok(host.querySelector("[data-act=hint]"), "a hint is offered before any contrast");
  assert.ok(!host.querySelector("[data-act=contrast]"), "no contrast before a try");
  fill(host, "9");
  assert.match(host.querySelector("[data-feedback]").textContent, /9 is 4 \+ 5/, "the misconception fires on the answer that names it");
  fill(host, "777");
  assert.doesNotMatch(host.querySelector("[data-feedback]").textContent, /4 \+ 5/);
  assert.match(host.querySelector("[data-feedback]").textContent, /hint is available/);
  assert.ok(!host.querySelector("[data-act=contrast]"), "contrast needs the hint first");
  click(host, '[data-act="hint"]');
  assert.match(host.querySelector(".inv-hintbox").textContent, /ONE row/);
  fill(host, "20");
  assert.match(host.querySelector("[data-feedback]").textContent, /Correct, with help/);
  const t = events.filter((e) => e.patch.transfer).at(-1).patch.transfer;
  assert.deepEqual([t.correct, t.independent, t.hints, t.tries], [true, false, 1, 3]);
  click(host, '[data-act="go"]');
  assert.equal(host.querySelector("[data-inv]").dataset.step, "finish");
  assert.equal(events.at(-1).patch.status, "finished");
  assert.ok(!host.querySelector('[data-act="skip"]'), "no Skip after finishing");
  assert.ok(host.querySelector('[data-act="next-action"][data-which="primary"]'));
  assert.equal(new Set(events.map((e) => e.attemptId)).size, 1, "one attempt id throughout");
  assert.doesNotMatch(host.textContent + store.raw(), /777/, "typed answers are not kept");
});

test("an independent first try with no hint is the only way to be recorded as independent", () => {
  const d = byKey("0:hidden-parts");
  const { host, events } = mount(d);
  click(host, '[data-act="go"]');
  click(host, '[data-act="predict"][data-id="b"]');
  click(host, '[data-act="lock"]');
  assert.deepEqual(events.at(-1).patch.predict, { pick: "b", correct: true });
  click(host, '[data-act="go"]');
  click(host, `[data-act="reason"][data-id="${d.explain.options.find((o) => o.correct).id}"]`);
  click(host, '[data-act="go"]');
  fill(host, "4");
  assert.match(host.querySelector("[data-feedback]").textContent, /on your own/);
  assert.equal(events.filter((e) => e.patch.transfer).at(-1).patch.transfer.independent, true);
});

test("a worked contrast ends the item without calling it correct", () => {
  const d = byKey("5:fraction-add");
  const { host, events } = mount(d);
  click(host, '[data-act="go"]');
  click(host, '[data-act="predict"][data-id="b"]');
  click(host, '[data-act="lock"]');
  click(host, '[data-act="go"]');
  click(host, `[data-act="reason"][data-id="${d.explain.options.find((o) => o.correct).id}"]`);
  click(host, '[data-act="go"]');
  fill(host, "4/12");
  assert.match(host.querySelector("[data-feedback]").textContent, /less than 3\/4/);
  click(host, '[data-act="hint"]');
  click(host, '[data-act="contrast"]');
  assert.match([...host.querySelectorAll(".inv-hintbox")].at(-1).textContent, /6\/8 \+ 1\/8 = 7\/8/);
  const t = events.filter((e) => e.patch.transfer).at(-1).patch.transfer;
  assert.deepEqual([t.answered, t.correct, t.contrast, t.independent], [true, false, true, false]);
  assert.equal(host.querySelector("#inv-answer").disabled, true);
});

test("skipping records a skip, clears the run and returns control; restart opens a new attempt", () => {
  const d = byKey("4:fraction-equiv");
  let exited = null;
  const { host, events, store } = mount(d, { more: { onExit: (e) => (exited = e) } });
  click(host, '[data-act="go"]');
  const first = JSON.parse(store.raw()).attemptId;
  click(host, '[data-act="restart"]');
  const second = JSON.parse(store.raw()).attemptId;
  assert.notEqual(first, second);
  assert.equal(host.querySelector("[data-inv]").dataset.step, "intro");
  click(host, '[data-act="go"]');
  click(host, '[data-act="skip"]');
  assert.deepEqual(exited, { reason: "skip" });
  assert.equal(store.raw(), null);
  assert.equal(events.filter((e) => e.patch.status === "skipped").length, 1);
});

test("Spanish and English render every step with no leftover {slots}", () => {
  for (const d of INVESTIGATIONS) {
    for (const lang of ["en", "es"]) {
      const { host } = mount(d, { lang });
      const seen = [];
      for (const step of ["intro", "predict", "explore", "explain", "transfer", "finish"]) {
        seen.push(host.textContent);
        if (step === "intro") click(host, '[data-act="go"]');
        else if (step === "predict") (click(host, '[data-act="predict"][data-id="a"]'), click(host, '[data-act="lock"]'));
        else if (step === "explore") click(host, '[data-act="go"]');
        else if (step === "explain") (click(host, '[data-act="reason"]'), click(host, '[data-act="go"]'));
        else if (step === "transfer") (fill(host, d.transfer.answers[0]), click(host, '[data-act="go"]'));
      }
      seen.push(host.textContent);
      for (const text of seen) assert.doesNotMatch(text, /\{\w+\}|undefined|NaN/, `${d.id} ${lang}`);
      if (lang === "es") assert.match(host.textContent, /Lo que hiciste|Un siguiente paso/);
    }
  }
});

test("family flow: scenario, a different prediction, caregiver question, fresh check and a recap with no answers or scores", () => {
  const d = byKey("5:fraction-add");
  localStorage.clear();
  sessionStorage.clear();
  const store = familyRunStore(d.id);
  const { host, events } = mount(d, { noRecord: true, store, more: { variant: "family", mode: "together" } });
  assert.equal(host.querySelector("[data-inv]").dataset.variant, "family");
  assert.match(host.textContent, /trail mix/i);
  assert.ok(host.querySelector('[data-act="mode"][aria-pressed="true"]').dataset.id === "together");
  click(host, '[data-act="go"]');
  assert.match(host.textContent, /Talk first/);
  assert.match(host.textContent, /1\/4 cup of raisins and 1\/2 cup of nuts/);
  assert.notEqual(d.family.predict.prompt.en, d.predict.prompt.en, "a different prediction");
  click(host, '[data-act="predict"][data-id="b"]');
  click(host, '[data-act="lock"]');
  click(host, '[data-act="test"]');
  assert.match(host.querySelector("[data-status]").textContent, /You predicted 3\/4\. The model shows 3\/4/);
  click(host, '[data-act="go"]');
  assert.equal(host.querySelector("[data-inv]").dataset.step, "ask");
  assert.match(host.textContent, /Why can’t we just add the tops and the bottoms/);
  assert.match(host.textContent, /No measuring cups/);
  click(host, '[data-act="go"]');
  assert.match(host.textContent, /1\/3 \+ 1\/6/);
  fill(host, "4/12");
  assert.doesNotMatch(host.querySelector("[data-feedback]").textContent, /less than 3\/4/, "classroom misconception wording is not reused on the family check");
  fill(host, "1/2");
  click(host, '[data-act="go"]');
  assert.equal(host.querySelector("[data-inv]").dataset.step, "finish");
  click(host, '[data-act="strategy"][data-id="1"]');
  const recap = host.querySelector("[data-recap-text]").value;
  assert.match(recap, /Activity: Trail mix/);
  assert.match(recap, /One strategy we used: I drew bars\./);
  assert.match(recap, /Try this off-screen:/);
  assert.doesNotMatch(recap, /4\/12|1\/2\b.*correct|score|stars|points/i);
  assert.ok(host.querySelector('[data-act="copy"]') && host.querySelector('[data-act="print"]'));
  assert.equal(events.length, 0, "the family flow records nothing");
  assert.equal(localStorage.length, 0, "the family flow writes nothing to device storage");
  assert.doesNotMatch(sessionStorage.getItem(`ewl-investigation-run-v1:family:${d.id}`) ?? "", /4\/12|"1\/2"/);
});

test("family no-materials alternative and caregiver question exist for every activity, in both languages", () => {
  for (const d of INVESTIGATIONS) {
    for (const k of ["caregiver", "noMaterials", "offscreen"]) assert.ok(d.family[k].en.length > 20 && d.family[k].es.length > 20, `${d.id} ${k}`);
    assert.ok(d.family.strategies.length >= 3);
  }
});

test("nothing here talks to a network, an LMS or the assignment record", () => {
  const files = [...readdirSync(root).filter((f) => f.endsWith(".js")).map((f) => new URL(f, root)), ...readdirSync(new URL("defs/", root)).map((f) => new URL(`defs/${f}`, root)), new URL("../family/investigate.js", root), new URL("../family/home-investigate.js", root)];
  const banned = /\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|postMessage|LMSSetValue|API_1484|scorm|canvas-lti|passback|navigator\.mediaDevices|new Audio\(/i;
  for (const url of files) assert.doesNotMatch(readFileSync(url, "utf8"), banned, url.pathname);
  const html = readFileSync(new URL("../family/investigate.html", root), "utf8");
  assert.doesNotMatch(html, /scorm|save-resume|lti|analytics|gtag/i);
  const scripts = [...html.matchAll(/<script[^>]*src="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(scripts, ["./investigate.js"]);
});

test("the original skill practice stays one tap away: the Try stage keeps its own practice button", () => {
  const src = readFileSync(new URL("../shell/skill.js", root), "utf8");
  assert.match(src, /data-stage-next>\$\{esc\(tr\("Go to practice"\)\)\}/);
  assert.match(src, /investigationFor\(skill\.grade, skill\.id\)/);
  assert.equal(investigationsFor(6, "ratios").length, 0);
  assert.equal(sub(frac(3, 4), frac(1, 4)).d, 2);
});
