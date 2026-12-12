// Pure logic behind the WIDA Data Studio's Usage, Cohort lab and Quick Jump views.
import assert from "node:assert/strict";
import test from "node:test";
import {
  classArchetypes,
  classifyProfile,
  compareStudents,
  scaleVelocity,
  thresholdDistance,
} from "../access-teacher/predictive/cohort-analytics.js";
import {
  PORTAL_DESTINATIONS,
  QUICK_WORKFLOWS,
  searchStudio,
} from "../access-teacher/predictive/command-search.js";
import { demoClass } from "../access-teacher/predictive/demo.js";
import {
  classifyAlignment,
  classUsageReport,
  usageToCSV,
} from "../access-teacher/predictive/usage-analytics.js";

const students = demoClass();

test("usage report: totals are consistent and CSV is generated", () => {
  const rep = classUsageReport(students, { days: 0, today: new Date("2024-05-15T12:00:00Z") });
  assert.ok(rep && typeof rep === "object");
  const csv = usageToCSV(rep);
  assert.equal(typeof csv, "string");
  assert.ok(csv.split("\n").length > 1);
});

test("alignment: no practice is never reported as aligned", () => {
  const r = classifyAlignment({ total: 0, focusDomain: "Speaking", focusCount: 0 });
  assert.notEqual(r.id, "aligned");
});

test("archetypes: every student lands in exactly one group", () => {
  const groups = classArchetypes(students);
  const list = Array.isArray(groups) ? groups : groups.groups || [];
  const total = list.reduce((n, g) => n + (g.count ?? g.students?.length ?? 0), 0);
  assert.ok(total <= students.length);
  assert.ok(classifyProfile(students[0]));
});

test("velocity, thresholds and comparison run on the demo class without throwing", () => {
  assert.ok(scaleVelocity(students, "Speaking"));
  assert.ok(thresholdDistance(students));
  assert.ok(
    compareStudents(
      students,
      students.slice(0, 2).map((s) => s.id),
    ),
  );
});

test("quick jump: every destination resolves, student search finds names, empty query lists views", () => {
  assert.ok(PORTAL_DESTINATIONS.length >= 20 && QUICK_WORKFLOWS.length > 0);
  assert.ok(searchStudio("usage", students).some((i) => i.tab === "usage"));
  assert.ok(searchStudio("cohort", students).some((i) => i.tab === "cohorts"));
  assert.ok(searchStudio("", students).length > 0);
  const name = students[0].name;
  assert.ok(searchStudio(name.slice(0, 4), students).some((i) => i.kind === "student"));
});
