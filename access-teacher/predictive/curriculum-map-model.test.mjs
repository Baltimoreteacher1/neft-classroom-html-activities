import test from "node:test";
import assert from "node:assert/strict";
import { classLanguageFocus, curriculumMapHtml, generateCurriculumMap } from "./curriculum-map-model.js";

test("curriculum map covers selected pacing with linked language activities", () => {
  const plan = generateCurriculumMap({ gradeCluster: "4-5", contentArea: "ELD-SC", weeks: 30, unitCount: 6, focusDomain: "Reading", topic: "Weather systems" });
  assert.equal(plan.unitCount, 6);
  assert.equal(plan.units.reduce((n, unit) => n + unit.weeks, 0), 30);
  assert.deepEqual(plan.units.map((u) => u.klu), ["Narrate", "Inform", "Explain", "Argue", "Narrate", "Inform"]);
  assert.ok(plan.units.every((u) => u.domains.length === 4 && u.domains.every((d) => d.activities[0]?.href)));
  assert.match(plan.standard, /WIDA ELD Standard 4/);
});

test("curriculum export escapes teacher-entered text and includes framework links", () => {
  const plan = generateCurriculumMap({ title: "A <script>alert(1)</script> plan", topic: "soil & water" });
  const html = curriculumMapHtml(plan);
  assert.doesNotMatch(html, /<script>alert/);
  assert.match(html, /soil &amp; water/);
  assert.match(html, /https:\/\/wida\.wisc\.edu\/teach\/standards\/eld/);
});

test("out-of-range pacing choices are bounded and every unit has a task and assessment", () => {
  const plan = generateCurriculumMap({ weeks: 100, unitCount: 2, contentArea: "unknown" });
  assert.equal(plan.weeks, 40);
  assert.equal(plan.unitCount, 4);
  assert.ok(plan.units.every((u) => u.contentTask && u.formative && u.summative));
});

test("class evidence summarizes the most often lowest domain without names or score values", () => {
  const students = [
    { id: "private-1", name: "Private One", official: [{ year: "2025-26", levels: { Listening: 3, Speaking: 2, Reading: 4, Writing: 3 } }] },
    { id: "private-2", name: "Private Two", official: [{ year: "2025-26", levels: { Listening: 4, Speaking: 2, Reading: 3, Writing: 3 } }] },
  ];
  const focus = classLanguageFocus(students);
  assert.equal(focus.domain, "Speaking");
  assert.equal(focus.count, 2);
  assert.equal(focus.records, 2);
  const plan = generateCurriculumMap({ focusDomain: focus.domain, focusCount: focus.count, focusRecords: focus.records });
  const exported = curriculumMapHtml(plan);
  assert.match(exported, /2025–26 WIDA ACCESS scores with caution/);
  assert.doesNotMatch(exported, /Private One|private-1|<strong>3<\/strong>/);
});
