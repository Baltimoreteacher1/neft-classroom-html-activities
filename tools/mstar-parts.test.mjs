// Readiness by test part: one-line arithmetic, no score, no probability, no cut score.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const DIR = join(dirname(fileURLToPath(import.meta.url)), "../access-teacher/predictive/mstar");
const load = (f) => import(pathToFileURL(join(DIR, f)).href);
const {
  readinessByPart,
  classReadinessByPart,
  demandCoverage,
  bandFor,
  takeaway,
  partLines,
  PARTS_NOTE,
} = await load("parts.js");
const demo = await load("demo.js");
const evidence = await load("evidence.js");

const row = (blueprint, need, low, status = "may-limit") => ({
  demand: { label: "d", blueprint, needs: { level: need } },
  low,
  status,
});

test("a demand covers its need as lowest level over needed level, capped at 100%", () => {
  assert.equal(demandCoverage(row("reasoning", 4, 2)), 0.5);
  assert.equal(demandCoverage(row("reasoning", 3.5, 3.5)), 1);
  assert.equal(demandCoverage(row("reasoning", 3, 5)), 1);
  assert.equal(demandCoverage(row("reasoning", 3, undefined, "unknown")), null);
});

test("a part is the plain average of its demands; unknown demands are left out", () => {
  const parts = readinessByPart({
    demands: [
      row("content", 4, 2),
      row("content", 2, 2),
      row("reading", 4, 3),
      row("writing", 3, 0, "unknown"),
    ],
  });
  assert.deepEqual(
    parts.map((p) => [p.id, p.pct]),
    [
      ["content", 75],
      ["reading", 75],
      ["writing", null],
    ],
  );
});

test("a class part averages only the students who have a value", () => {
  const a = { demands: [row("content", 4, 2)] };
  const b = { demands: [row("content", 4, 4)] };
  const c = { demands: [row("content", 3, 0, "unknown")] };
  assert.equal(classReadinessByPart([a, b, c])[0].pct, 75);
});

test("the demo class gives a percentage between 0 and 100 for every math and ELA part", () => {
  for (const st of demo.demoStudents()) {
    const b = evidence.studentBundle({
      student: st,
      schoolYear: demo.DEMO_YEAR,
      academic: demo.demoAcademic(),
    });
    for (const subject of ["math", "ela"])
      for (const p of readinessByPart(b.readinessBySubject[subject]))
        if (p.pct != null) assert.ok(p.pct >= 0 && p.pct <= 100, `${st.name} ${subject} ${p.id}`);
  }
});

test("bands are plain words with fixed edges", () => {
  assert.equal(bandFor(85), "Language ready");
  assert.equal(bandFor(84), "Some support");
  assert.equal(bandFor(65), "Some support");
  assert.equal(bandFor(64), "Needs language support");
  assert.equal(bandFor(null), "No WIDA data");
});

test("the takeaway names the lowest part, and says ready when all are 85% or more", () => {
  assert.match(
    takeaway([
      { label: "Content", pct: 90 },
      { label: "Writing", pct: 61 },
    ]),
    /Writing \(61%\)/,
  );
  assert.match(takeaway([{ label: "Content", pct: 90 }]), /ready for every part/);
  assert.equal(takeaway([{ label: "Content", pct: null }]), null);
});

test("print, copy and CSV lines carry the part, the percentage and the band", () => {
  assert.deepEqual(
    partLines([
      { label: "Reasoning", pct: 78 },
      { label: "Modeling", pct: null },
    ]),
    ["Reasoning: 78% (Some support)", "Modeling: no WIDA data"],
  );
});

test("the note says this is not a chance of passing or a score, and no module names a cut score value", () => {
  assert.match(PARTS_NOTE, /not a chance of passing or a score/);
  assert.match(PARTS_NOTE, /no MSTAR results exist yet/);
  assert.ok(
    !/will pass|pass probability|likelihood of passing|predicted score/i.test(
      readFileSync(join(DIR, "parts.js"), "utf8")
        .replace(/\/\/.*$/gm, "")
        .replace(PARTS_NOTE, ""),
    ),
  );
});

test("the printed plan and the copied summary include the parts when present", async () => {
  const { planHTML } = await load("exports.js");
  const { planSummaryText, planCSV } = await load("toolbar.js");
  const b = evidence.studentBundle({
    student: demo.demoStudents()[0],
    schoolYear: demo.DEMO_YEAR,
    academic: demo.demoAcademic(),
  });
  const { buildPlan } = await load("plan.js");
  const r = b.readinessBySubject.math;
  const plan = {
    ...buildPlan({
      student: demo.demoStudents()[0],
      readiness: r,
      subject: "math",
      grade: r.grade,
      synthetic: true,
    }),
    readinessParts: readinessByPart(r),
  };
  assert.match(planHTML(plan), /Language readiness by test part/);
  assert.match(planSummaryText(plan), /Reasoning: \d+%/);
  assert.match(planCSV(plan), /Language readiness/);
});
