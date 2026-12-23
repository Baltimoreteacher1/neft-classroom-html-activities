// The repair step: a first miss stays "possible"; a repeat of the same mix-up opens its small case.
import assert from "node:assert/strict";
import { addHit, countHits, repairTag, setRepairScope } from "../assets/math-studio/repair.mjs";
import { coveredTags } from "../engine/core/misconception-interventions.js";

const tag = "op-added-instead-of-multiplied";
assert.ok(coveredTags().includes(tag));

const first = addHit({}, tag);
assert.deepEqual(first.tags, [tag]);
assert.equal(first.hits[tag], 1);
setRepairScope(() => []);
assert.equal(repairTag("q1", first, tag), null, "one miss is only a possible mix-up");
assert.equal(repairTag("q1", addHit(first, tag), tag), tag, "two misses on one question repair it");

setRepairScope(() => [{ q0: { tags: [tag] } }]);
assert.equal(repairTag("q1", first, tag), tag, "a saved miss with no count still counts once");

assert.equal(
  countHits([{ q1: first }, { q1: first }], tag),
  1,
  "one question saved in two places counts once",
);
setRepairScope(() => [{ q1: first }]);
assert.equal(repairTag("q1", first, tag), null, "the stale saved copy is not counted again");

assert.equal(
  repairTag("q1", addHit(addHit({}, "no-such-mix-up"), "no-such-mix-up"), "no-such-mix-up"),
  null,
);
console.log("math-studio repair: ok");
