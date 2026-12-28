import assert from "node:assert/strict";
import { parseFactsReport, summarizeReports } from "./class-snapshot.js";

const app = "EduWonderLab Fluency Lab facts report";
const report = parseFactsReport({
  app,
  version: 1,
  grade: 2,
  known: 1e308,
  tricky: [
    { key: "add:1:2", missed: 1e308 },
    { key: "add:1:2", missed: 2 },
    { key: ["add:3:4"], missed: 1 },
    null,
  ],
  skills: [
    { key: "skill:6:gcf", status: "stuck" },
    { key: "skill:6:gcf", status: "stuck" },
    { key: ["skill:6:lcm"], status: "stuck" },
  ],
});

assert.equal(report.known, 100000);
assert.deepEqual(report.tricky, [{ key: "add:1:2", right: 0, missed: 2 }]);
assert.deepEqual(report.skills, [{ key: "skill:6:gcf", status: "stuck" }]);

// One learner counts once per fact and skill.
const summary = summarizeReports([report]);
assert.deepEqual(summary.facts, [["add:1:2", 1]]);
assert.equal(summary.skills[0].stuck, 1);

console.log("class-snapshot-input: ok");
