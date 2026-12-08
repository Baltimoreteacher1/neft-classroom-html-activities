// Unit tests for the EduWonderLab Rive Mathematics Engine, its pure mapping (rive-map.mjs) and the curriculum inventory.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { RIVE_PROMPTS } from "../assets/rive/rive-map.mjs";
import {
  detectMathMisconception,
  getEsolSupport,
  mapMathStateToRive,
  riveAssetForModel,
} from "../assets/rive/rive-math-engine.js";

test("riveAssetForModel gives each model the asset that draws its mathematics, and none where no asset does", () => {
  const cases = [
    ["balance:add", "math-balance"],
    ["expression:distribute", "algebra-tiles"],
    ["expression:equivalence", "algebra-tiles"],
    ["ratio:tape", "ratio-percent"],
    ["percent:grid", "ratio-percent"],
    ["conversion:scale", "ratio-percent"],
    ["growth:ratio-graph", "ratio-percent"],
    ["growth:fees", "number-coord"],
    ["coordinates:distance", "number-coord"],
    ["line:opposites", "number-coord"],
    ["area:parallelogram", "geometry-morph"],
    ["area:triangle", "geometry-morph"],
    ["solid:surface", "geometry-morph"],
    ["data:outlier", "stats-balance"],
    ["data:mean-mad", "stats-balance"],
    // the 15 lessons that shipped a companion about other mathematics now get their own
    ["division:shipments", "long-division"],
    ["decimal:columns", "decimal-place"],
    ["decimal:receipt", "decimal-place"],
    ["fraction:servings", "fraction-groups"],
    ["fraction:ribbon", "fraction-groups"],
    ["factors:lcm", "factor-multiple"],
    ["factors:gcf", "factor-multiple"],
    ["power:order", "exponent-grow"],
    ["data:histogram", "data-shape"],
    ["data:box", "data-shape"],
    // honest nulls: no asset draws these
    ["inequality:entry", null],
    ["area:trapezoid", null],
    ["area:polygon", null],
    ["solid:pyramid-net", null],
    // Units 1 and 10: unchanged at Joel's word ("do not do units 1 and 10")
    ["array:estimate", "algebra-tiles"],
    ["decimal:budget", "stats-balance"],
    ["growth:tiles", "number-coord"],
    ["coordinates:symmetry", "number-coord"],
  ];
  for (const [key, want] of cases) {
    const [kind, mode] = key.split(":");
    assert.equal(riveAssetForModel({ kind, mode }), want, key);
  }
  assert.equal(riveAssetForModel(null), null);
  assert.equal(riveAssetForModel({ kind: "no-such-kind" }), null);
});

test("mapMathStateToRive preserves mathematical invariants", () => {
  const balEq = mapMathStateToRive("math-balance", {
    model: { kind: "balance", mode: "add" },
    values: [4, 10, 6],
    result: { lhs: 10, rhs: 10, value: 0 },
  });
  assert.equal(balEq.tilt, 0);
  assert.equal(balEq.status, "balanced");

  const balHeavyL = mapMathStateToRive("math-balance", {
    model: { kind: "balance", mode: "add" },
    values: [9, 10, 6],
    result: { lhs: 15, rhs: 10, value: 5 },
  });
  assert.ok(balHeavyL.tilt < 0);
  assert.equal(balHeavyL.status, "unbalanced");

  const algMiss = mapMathStateToRive("algebra-tiles", {
    model: { kind: "expression", mode: "distribute" },
    values: [3, 4, 2],
    outcome: "miss",
  });
  assert.equal(algMiss.groups, 3);
  assert.equal(algMiss.status, "partial_distribute");

  const stats = mapMathStateToRive("stats-balance", {
    model: { kind: "data", mode: "outlier" },
    values: [2, 3, 4, 4, 30],
    result: { mean: 8.6, median: 4, iqr: 2 },
  });
  assert.ok(stats.meanPos > stats.medianPos);
  assert.ok(stats.outlierPos > stats.meanPos);

  // Unit 9: the point is (input, output) of y = a·x + b, so a bigger input moves it right and up
  const g = (x) =>
    mapMathStateToRive("number-coord", {
      model: { kind: "growth", mode: "fees" },
      values: [3, 2, x],
      result: { value: 3 * x + 2 },
    });
  assert.equal(g(4).mode, "io_machine");
  assert.ok(g(6).posX > g(4).posX);
  assert.ok(g(6).posY > g(4).posY);
});

test("detectMathMisconception draws a trap only where the asset depicts the lesson's misconception", () => {
  const d = (assetId, kind, mode, outcome = "miss") =>
    detectMathMisconception({ assetId, model: { kind, mode }, outcome });
  assert.equal(d("algebra-tiles", "expression", "distribute"), "partial_distribute");
  assert.equal(d("algebra-tiles", "expression", "equivalence"), "exploring");
  assert.equal(d("ratio-percent", "ratio", "tape"), "additive_trap");
  assert.equal(d("ratio-percent", "percent", "grid"), "exploring");
  assert.equal(d("number-coord", "coordinates", "distance"), "reversed_coords");
  assert.equal(d("number-coord", "line", "opposites"), "sign_flip");
  assert.equal(d("geometry-morph", "solid", "surface"), "volume_sa_trap");
  assert.equal(d("stats-balance", "data", "outlier"), "mean_median_trap");
  assert.equal(d("stats-balance", "data", "median"), "exploring");
  assert.equal(d("math-balance", "balance", "add"), "unbalanced");
  assert.equal(d("stats-balance", "data", "outlier", "solved"), "solved");
  assert.equal(d("stats-balance", "data", "outlier", "exploring"), "exploring");
});

test("getEsolSupport speaks the lesson's mathematics, bilingual, and never borrows another asset's words", () => {
  for (const [asset, sets] of Object.entries(RIVE_PROMPTS)) {
    for (const key of Object.keys(sets)) {
      const [kind, mode] = key.split(":");
      for (const outcome of ["exploring", "miss", "solved"]) {
        const en = getEsolSupport(asset, { kind, mode }, outcome, "en");
        const es = getEsolSupport(asset, { kind, mode }, outcome, "es");
        assert.ok(en.wida.length > 0);
        assert.ok(en.prompt.length > 10, `${asset} ${key} ${outcome}`);
        assert.ok(es.prompt.length > 10, `${asset} ${key} ${outcome}`);
        assert.notEqual(en.prompt, es.prompt);
        assert.equal(en.familyPrompts.length, es.familyPrompts.length);
      }
    }
  }
  // the shipped defect: a miss on long division said "an outlier pulls the mean"
  assert.equal(
    getEsolSupport("stats-balance", { kind: "division", mode: "shipments" }, "miss"),
    null,
  );
  assert.doesNotMatch(
    getEsolSupport("algebra-tiles", { kind: "expression", mode: "distribute" }, "miss").prompt,
    /mean|median/i,
  );
});

test("curriculum Rive inventory is derived: the page's mapping, and 'integrated' only when a sweep saw it", () => {
  const inv = JSON.parse(readFileSync("data/rive-curriculum-inventory.json", "utf8"));
  const manifest = JSON.parse(readFileSync("assets/rive/manifest.json", "utf8"));
  assert.equal(inv.summary.totalLessons, 84);
  assert.equal(inv.lessons.length, 84);
  for (const row of inv.lessons) {
    if (row.riveAsset) assert.ok(manifest.assets[row.riveAsset], `missing ${row.riveAsset}`);
    if (row.model) {
      const [kind, mode] = row.model.split(":");
      assert.equal(row.riveAsset, riveAssetForModel({ kind, mode }), row.lessonId);
    }
    if (row.status === "integrated")
      assert.ok(row.observed.length, `${row.lessonId} integrated without a sweep`);
  }
});
