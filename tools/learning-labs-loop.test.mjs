// Revise and apply: optional, saved additively, never counted, and absent from Units 1 and 10.
import assert from "node:assert/strict";
import { loopFields, loopLabels } from "../curriculum/learning-labs/shared/loop.mjs";
import { noteLabels, overview } from "../curriculum/learning-labs/shared/progress.mjs";

const lab = (unit) => ({
  unit,
  lessons: [],
  investigate: ["First?", "Second?"],
  practice: { support: [], core: [], stretch: [] },
  checklist: [],
});
const textArea = (key, label) => `[${key}|${label}]`;

const closed = loopFields(lab(3), { notes: {} }, 0, textArea);
assert.match(closed, /investigate-revise-0/);
assert.match(closed, /investigate-apply-0/);
assert.doesNotMatch(closed, /<details[^>]* open/);
assert.match(
  loopFields(lab(3), { notes: { "investigate-apply-1": "ratios" } }, 1, textArea),
  /<details[^>]* open/,
  "saved writing is shown",
);

for (const unit of [1, 10]) {
  assert.equal(loopFields(lab(unit), { notes: {} }, 0, textArea), "");
  assert.deepEqual(loopLabels(lab(unit)), {});
}

assert.equal(
  noteLabels(lab(3))["investigate-revise-1"],
  "Investigation 2, revision",
  "named in the report",
);
assert.equal(
  noteLabels(lab(3))["investigate-0"],
  "Investigation 1: First?",
  "older keys keep their names",
);

// Writing only in the new boxes does not complete an investigation.
const state = {
  notes: { "investigate-revise-0": "x", "investigate-apply-1": "y" },
  practice: {},
  games: {},
  investigated: [],
  checklist: [],
  steps: {},
  created: "",
  level: "core",
};
const investigate = overview(lab(3), state).items.find((item) => /investigat/i.test(item.title));
const empty = overview(lab(3), { ...state, notes: {} }).items.find((item) =>
  /investigat/i.test(item.title),
);
assert.ok(investigate, "the investigation row exists");
assert.deepEqual(investigate, empty);

console.log("learning-labs loop: optional revise/apply fields OK");
