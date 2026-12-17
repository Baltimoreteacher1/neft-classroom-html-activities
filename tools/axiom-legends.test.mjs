#!/usr/bin/env node
import assert from "node:assert/strict";
import { buildCatalog } from "../curriculum/axiom-legends/engine/join.js";
import {
  correctInput,
  expectedFromShown,
  generate,
  grade,
} from "../curriculum/axiom-legends/engine/math.js";
import { LESSONS, REVIEWS } from "../curriculum/axiom-legends/engine/missions.js";

const value = (answer) => answer.valueNum;

assert.equal(value(expectedFromShown("areaTriangle", { base: 10, height: 4 })), 20);
assert.equal(value(expectedFromShown("exponent", { base: 2, exp: 3 })), 8);
assert.equal(value(expectedFromShown("discount", { price: 80, percent: 25 })), 60);
assert.equal(value(expectedFromShown("wholeFromPercent", { part: 42, percent: 60 })), 70);
assert.equal(value(expectedFromShown("surfacePrism", { l: 5, w: 3, h: 2 })), 62);
assert.equal(value(expectedFromShown("fracDivide", { num: 3, den: 1, dnum: 1, dden: 4 })), 12);
assert.equal(value(expectedFromShown("hanoi", { disks: 3 })), 7);
assert.equal(value(expectedFromShown("gears", { teethLarge: 12, teethSmall: 4 })), 3);
assert.equal(value(expectedFromShown("estimate", { friendlyPercent: 20, friendlyWhole: 400 })), 80);
assert.equal(
  value(expectedFromShown("finale", { unit: 3, total: 18, count: 3, want: 6, have: 10 })),
  26,
);

const catalog = buildCatalog();
const titles = new Set();
assert.equal(catalog.length, 94);
for (const mission of catalog) {
  assert.equal(titles.has(mission.title.en), false, mission.title.en);
  titles.add(mission.title.en);
  assert.ok(mission.title.es);
  assert.ok(mission.place.en && mission.place.es);
  const rounds = mission.kind === "review" ? mission.stages.length + 1 : 4;
  for (let round = 0; round < rounds; round += 1) {
    const active =
      mission.kind !== "review"
        ? mission
        : round >= mission.stages.length
          ? { ...mission, kind: "finale" }
          : LESSONS.find((lesson) => lesson.id === mission.stages[round]);
    const problem = generate(active, mission.kind === "review" ? 0 : round, 1);
    assert.ok(problem.prompt.en && problem.prompt.es, mission.id);
    assert.equal(grade(problem, correctInput(problem)).ok, true, `${mission.id} round ${round}`);
    assert.equal(grade(problem, { value: "999999", left: "1", right: "1" }).ok, false);
  }
}
// The game generates round r with salt (progress.salt + r). No two consecutive
// stages of a lesson mission may show the same numbers.
for (const mission of catalog.filter((item) => item.kind !== "review")) {
  for (let salt = 0; salt < 12; salt += 1) {
    let previous = null;
    for (let round = 0; round < 4; round += 1) {
      const problem = generate(mission, round, salt + round);
      assert.equal(
        grade(problem, correctInput(problem)).ok,
        true,
        `${mission.id} s${salt}r${round}`,
      );
      const key = JSON.stringify(problem.shown);
      assert.notEqual(key, previous, `${mission.id} repeats stage ${round - 1} (salt ${salt})`);
      previous = key;
    }
  }
}
assert.equal(LESSONS.length, 84);
assert.equal(REVIEWS.length, 10);
console.log("axiom legends math ok");
