// The repair step: a first miss stays "possible"; a repeat opens a small case that never answers a lesson question.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import {
  coveredTags,
  interventionFor,
} from "@eduwonderlab/engine/core/misconception-interventions.js";
import {
  addHit,
  givesAway,
  isRepeat,
  priorHits,
  repairFor,
  setRepairScope,
} from "../assets/math-studio/repair.mjs";

const tag = "op-added-instead-of-multiplied";
assert.ok(coveredTags().includes(tag));
const fresh = {};
const first = addHit(fresh, tag);
assert.equal(first.hits[tag], 1);

setRepairScope(() => []);
assert.equal(isRepeat("q1", fresh, first, tag), false, "one miss is only a possible mix-up");
assert.equal(isRepeat("q1", first, addHit(first, tag), tag), true, "two misses on one question");

setRepairScope(() => [{ q0: { tags: [tag] } }]);
assert.equal(
  isRepeat("q1", fresh, first, tag),
  true,
  "a saved miss with no count still counts once",
);

setRepairScope(() => [{ q1: first }]);
assert.equal(
  isRepeat("q1", first, { ...first, attempts: 2 }, tag),
  false,
  "this card's saved copy is not counted again",
);
assert.equal(
  isRepeat("q1", fresh, first, tag),
  true,
  "a miss in Learn and then on the same question in Practice is two",
);

const done = { ...first, result: "supported" };
assert.equal(
  priorHits([{ q1: done }, { q1: { ...done } }], "q2", {}, tag),
  1,
  "a finished record copied across stages",
);

const perimeter = {
  kind: "mc",
  prompt: "Perimeter of a 4 by 3 rectangle?",
  choices: ["12 units", "14 units"],
  correct: 1,
  tags: ["measure-area-perimeter-swap", null],
};
assert.equal(givesAway(interventionFor("measure-area-perimeter-swap"), perimeter), true);
const graph = {
  kind: "mc",
  prompt: "Which graph shows x ≥ 3?",
  choices: ["open circle", "filled circle"],
  correct: 1,
};
assert.equal(givesAway(interventionFor("inequality-boundary-inclusion"), graph), true);

// Real questions the small case once answered.
const lessonOf = (id) => {
  const html = readFileSync(new URL(`../math/studio/${id}/index.html`, import.meta.url), "utf8");
  const L = JSON.parse(/id="ms-data"[^>]*>(.*?)<\/script>/s.exec(html)[1]);
  return [
    L.understand.wordQuiz,
    L.practice.regular,
    L.practice.challenge,
    L.reflect.checks,
  ].flatMap((l) => l || []);
};
for (const [id, itemId, leak] of [
  ["3-1", "onLevel-1", "ratio-as-difference"],
  ["3-6", "onLevel-5", "op-added-instead-of-multiplied"],
  ["6-4", "approaching-1", "exponent-as-multiplication"],
  ["6-7", "onLevel-2", "factors-multiples-confused"],
  ["6-7", "exit", "factors-multiples-confused"],
  ["6-14", "approaching-2", "op-added-instead-of-multiplied"],
  ["8-6", "transfer", "inequality-boundary-inclusion"],
  ["7-6", "approaching-2", "measure-area-perimeter-swap"],
  ["8-1", "exit", "equation-answered-with-given-number"],
  ["8-5", "approaching-1", "inequality-boundary-inclusion"],
  ["8-5", "transfer", "inequality-graph-direction"],
]) {
  const items = lessonOf(id);
  const item = items.find((i) => i.id === itemId);
  assert.ok(item, `${id} ${itemId} exists`);
  setRepairScope(() => [], items);
  assert.equal(repairFor(item, leak), null, `${id} ${itemId}: no small case`);
}

// Every studio lesson: a case that may open on a question never answers it, or another question with the same tag.
let lessons = 0;
const reachable = new Set();
for (const id of readdirSync(new URL("../math/studio/", import.meta.url), {
  withFileTypes: true,
})) {
  if (!id.isDirectory()) continue;
  const html = readFileSync(
    new URL(`../math/studio/${id.name}/index.html`, import.meta.url),
    "utf8",
  );
  const L = JSON.parse(/id="ms-data"[^>]*>(.*?)<\/script>/s.exec(html)[1]);
  const items = [
    L.understand.wordQuiz,
    L.practice.regular,
    L.practice.challenge,
    L.reflect.checks,
  ].flatMap((l) => l || []);
  setRepairScope(() => [], items);
  lessons += 1;
  for (const item of items) {
    for (const t of new Set((item.tags || []).filter(Boolean))) {
      const task = repairFor(item, t);
      if (!task) continue;
      reachable.add(id.name);
      for (const other of items.filter((o) => o === item || o.tags?.includes(t)))
        assert.equal(givesAway(task, other), false);
    }
  }
}
console.log(
  `math-studio repair: ok (${reachable.size} of ${lessons} lessons can reach a small case)`,
);
