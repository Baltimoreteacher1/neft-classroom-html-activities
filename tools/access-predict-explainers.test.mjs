// The "What does this mean?" popups: every explainer has a picture and every picture an explainer, the wording
// stays plain (short sentences, no statistics jargon outside the folded technical line), and the sample class
// carries the data every advanced tool needs.
import assert from "node:assert/strict";
import test from "node:test";
import { bestYearPairs } from "../access-teacher/predictive/analysis.js";
import { demoClass } from "../access-teacher/predictive/demo.js";
import { seedDemoState } from "../access-teacher/predictive/demo-seed.js";
import { VISUALS } from "../access-teacher/predictive/explainer-visuals.js";
import { EXPLAINERS } from "../access-teacher/predictive/explainers.js";
import {
  compareModel,
  projectionModel,
  speedModel,
} from "../access-teacher/predictive/lab-model.js";

const JARGON =
  /\b(p-value|standard deviation|regression|z-score|quantile|heteroscedastic|confidence interval|bootstrap|permutation|null hypothesis|statistically)\b/i;

test("every explainer has a picture and every picture has an explainer", () => {
  assert.deepEqual(Object.keys(EXPLAINERS).sort(), Object.keys(VISUALS).sort());
  assert.ok(Object.keys(EXPLAINERS).length >= 13);
});

test("explainer wording is short and free of statistics jargon (the technical line is folded away)", () => {
  for (const [id, e] of Object.entries(EXPLAINERS)) {
    for (const k of ["title", "say", "shows", "todo", "cannot", "tech"])
      assert.ok(e[k] && e[k].length > 8, `${id}.${k}`);
    for (const k of ["say", "shows", "todo", "cannot"]) {
      assert.doesNotMatch(e[k], JARGON, `${id}.${k} uses jargon`);
      for (const sentence of e[k].split(/(?<=[.?!])\s+/))
        assert.ok(sentence.split(/\s+/).length <= 32, `${id}.${k} sentence too long: ${sentence}`);
    }
    assert.ok(e.cannot.length > 20, `${id} must say what it cannot tell you`);
  }
});

test("sample class: every Deeper tool has data (scale-score pairs across grades)", () => {
  const students = demoClass();
  const pairs = bestYearPairs(students);
  assert.ok(
    pairs.length >= 2 && pairs.every((p) => p.measure === "scale" && p.unit === "scale points"),
  );
  const pair = pairs[0];
  const speed = speedModel(pair, "Reading");
  assert.equal(speed.ok, true);
  assert.match(speed.headline, /scale points/);
  const names = pair.rows.slice(0, 4).map((r) => r.student.name);
  assert.equal(compareModel(pair, "Reading", names).ok, true);
  const proj = projectionModel(students, "Reading", "scale");
  assert.equal(proj.ok, true);
  assert.ok(
    proj.rows.every(
      (r) => r.lo >= 100 && r.hi <= 600 && r.lo <= r.predicted && r.predicted <= r.hi,
    ),
  );
});

test("scale pairs never cross the 2025-26 reset", () => {
  const students = demoClass();
  for (const p of bestYearPairs(students))
    assert.ok(!(p.from < "2025-26" && p.to >= "2025-26"), `${p.from} to ${p.to}`);
});

test("sample class opens with targets, evidence, cycles, reminders and a saved plan", () => {
  const students = demoClass();
  const s = seedDemoState({}, students, new Date("2024-05-15T12:00:00Z"));
  assert.ok(s.targets.Overall >= 4);
  assert.equal(Object.keys(s.evidence).length, students.length);
  assert.ok(Object.keys(s.cycles).length >= 2);
  assert.ok(s.reminders.length >= 2);
  assert.ok(s.plans2["demo-plan-1"]);
  assert.equal(seedDemoState(s, students, new Date()), s, "seeding is idempotent");
});
