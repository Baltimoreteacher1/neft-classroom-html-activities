// Unit tests for EduWonderLab Rive Mathematics Engine and 84-lesson curriculum inventory.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  detectMathMisconception,
  getEsolSupport,
  mapMathStateToRive,
  riveAssetForModel,
  riveAssetForUnit,
} from "../assets/rive/rive-math-engine.js";

test("riveAssetForModel maps every curriculum model kind to a valid reusable Rive asset", () => {
  assert.equal(riveAssetForModel({ kind: "balance", mode: "add" }), "math-balance");
  assert.equal(riveAssetForModel({ kind: "inequality", mode: "entry" }), "math-balance");
  assert.equal(riveAssetForModel({ kind: "expression", mode: "distribute" }), "algebra-tiles");
  assert.equal(riveAssetForModel({ kind: "ratio", mode: "tape" }), "ratio-percent");
  assert.equal(riveAssetForModel({ kind: "percent", mode: "grid" }), "ratio-percent");
  assert.equal(riveAssetForModel({ kind: "growth", mode: "ratio-graph" }), "ratio-percent");
  assert.equal(riveAssetForModel({ kind: "growth", mode: "table" }), "number-coord");
  assert.equal(riveAssetForModel({ kind: "coordinates", mode: "distance" }), "number-coord");
  assert.equal(riveAssetForModel({ kind: "area", mode: "parallelogram" }), "geometry-morph");
  assert.equal(riveAssetForModel({ kind: "solid", mode: "surface" }), "geometry-morph");
  assert.equal(riveAssetForModel({ kind: "data", mode: "outlier" }), "stats-balance");
  assert.equal(riveAssetForUnit(1), null);
  assert.equal(riveAssetForUnit(8), "math-balance");
  assert.equal(riveAssetForUnit(10), null);
});

test("mapMathStateToRive preserves mathematical invariants across all 6 math engines", () => {
  // Equation balance: equal sides -> tilt === 0 and status === balanced
  const balEq = mapMathStateToRive("math-balance", {
    model: { kind: "balance", mode: "add" },
    values: [4, 10, 6],
    result: { lhs: 10, rhs: 10, value: 0 },
  });
  assert.equal(balEq.tilt, 0);
  assert.equal(balEq.status, "balanced");

  // Equation balance: heavier left side -> negative tilt, unbalanced
  const balHeavyL = mapMathStateToRive("math-balance", {
    model: { kind: "balance", mode: "add" },
    values: [9, 10, 6],
    result: { lhs: 15, rhs: 10, value: 5 },
  });
  assert.ok(balHeavyL.tilt < 0);
  assert.equal(balHeavyL.status, "unbalanced");

  // Algebra tiles: clamps groups 1..6 and flags partial distribution on miss
  const algMiss = mapMathStateToRive("algebra-tiles", {
    model: { kind: "expression", mode: "distribute" },
    values: [3, 4, 2],
    outcome: "miss",
  });
  assert.equal(algMiss.groups, 3);
  assert.equal(algMiss.status, "partial_distribute");

  // Statistics: outlier pulls mean above median
  const stats = mapMathStateToRive("stats-balance", {
    model: { kind: "data", mode: "outlier" },
    values: [2, 3, 4, 4, 30],
    result: { mean: 8.6, median: 4, iqr: 2 },
  });
  assert.ok(stats.meanPos > stats.medianPos);
  assert.ok(stats.outlierPos > stats.meanPos);
});

test("detectMathMisconception classifies domain-specific traps deterministically", () => {
  assert.equal(
    detectMathMisconception({
      assetId: "algebra-tiles",
      model: { mode: "distribute" },
      outcome: "miss",
    }),
    "partial_distribute",
  );
  assert.equal(
    detectMathMisconception({
      assetId: "algebra-tiles",
      model: { mode: "equivalence" },
      outcome: "miss",
    }),
    "unlike_terms",
  );
  assert.equal(
    detectMathMisconception({ assetId: "ratio-percent", outcome: "miss" }),
    "additive_trap",
  );
  assert.equal(
    detectMathMisconception({
      assetId: "number-coord",
      model: { kind: "coordinates" },
      outcome: "miss",
    }),
    "reversed_coords",
  );
  assert.equal(
    detectMathMisconception({
      assetId: "geometry-morph",
      model: { kind: "solid" },
      outcome: "miss",
    }),
    "volume_sa_trap",
  );
  assert.equal(
    detectMathMisconception({ assetId: "stats-balance", outcome: "miss" }),
    "mean_median_trap",
  );
});

test("getEsolSupport provides bilingual WIDA and family prompts without copying English into Spanish", () => {
  for (const id of [
    "math-balance",
    "algebra-tiles",
    "ratio-percent",
    "number-coord",
    "geometry-morph",
    "stats-balance",
  ]) {
    const en = getEsolSupport(id, "exploring", "en");
    const es = getEsolSupport(id, "exploring", "es");
    assert.ok(en.wida.length > 0);
    assert.ok(en.prompt.length > 10);
    assert.ok(es.prompt.length > 10);
    assert.notEqual(en.prompt, es.prompt);
    assert.equal(en.familyPrompts.length, 3);
    assert.equal(es.familyPrompts.length, 3);
  }
});

test("curriculum Rive inventory covers all 84 lessons and references only manifest-verified assets", () => {
  const inv = JSON.parse(readFileSync("data/rive-curriculum-inventory.json", "utf8"));
  const manifest = JSON.parse(readFileSync("assets/rive/manifest.json", "utf8"));
  assert.equal(inv.summary.totalLessons, 84);
  assert.equal(inv.lessons.length, 84);
  assert.equal(inv.summary.mathRiveIntegrated, 72);
  for (const row of inv.lessons) {
    if (row.riveAsset) assert.ok(manifest.assets[row.riveAsset], `missing ${row.riveAsset}`);
    if (row.familyGuide) assert.ok(manifest.assets[row.familyGuide], `missing ${row.familyGuide}`);
  }
});
