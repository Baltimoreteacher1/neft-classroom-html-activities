// MSTAR Predictions & Planning Lab — unit and contract tests.
//
// Run: node --test tools/mstar-lab.test.mjs
// These tests cover the parts a person cannot eyeball: which state test applies in which year, that no
// probability is ever produced without an activation record, that the metrics are right on known values, that
// plans contain every required field, that exports cannot inject a spreadsheet formula, and that every resource
// path the lab links to actually exists in this repository.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const M = (f) => join(ROOT, "access-teacher/predictive/mstar", f);

const registry = await import(M("registry.js"));
const sources = await import(M("sources.js"));
const resources = await import(M("resources.js"));
const demandsMod = await import(M("demands.js"));
const evidence = await import(M("evidence.js"));
const models = await import(M("models.js"));
const planMod = await import(M("plan.js"));
const grouping = await import(M("grouping.js"));
const scenario = await import(M("scenario.js"));
const progress = await import(M("progress.js"));
const exportsMod = await import(M("exports.js"));
const importMod = await import(M("import.js"));
const demo = await import(M("demo.js"));

const students = demo.demoStudents();
const academic = demo.demoAcademic();
const year = demo.DEMO_YEAR;
const bundles = Object.fromEntries(
  students.map((s) => [s.id, evidence.studentBundle({ student: s, schoolYear: year, academic })]),
);
const byName = (n) => bundles[students.find((s) => s.name.startsWith(n)).id];

test("assessment applicability follows the published MSDE phase-in", () => {
  const g6Before = registry.applicableAssessments({ grade: 6, schoolYear: "2025-26" });
  const mathBefore = g6Before.find((r) => r.subject === "math");
  assert.equal(mathBefore.status, "scheduled");
  assert.equal(mathBefore.entry.family, "MCAP");
  assert.equal(g6Before.find((r) => r.subject === "science").status, "none");
  assert.equal(g6Before.find((r) => r.subject === "social").status, "none");

  const g6 = registry.applicableAssessments({ grade: 6, schoolYear: "2026-27" });
  assert.equal(g6.find((r) => r.subject === "math").entry.family, "MSTAR");
  assert.equal(g6.find((r) => r.subject === "ela").entry.family, "MSTAR");
  assert.equal(
    g6.find((r) => r.subject === "science").status,
    "none",
    "grade 6 has no science test",
  );
  assert.equal(
    g6.find((r) => r.subject === "social").status,
    "none",
    "grade 6 has no social studies test",
  );

  const g8 = registry.applicableAssessments({ grade: 8, schoolYear: "2026-27" });
  assert.equal(g8.find((r) => r.subject === "science").entry.family, "MCAP");
  assert.equal(g8.find((r) => r.subject === "social").entry.family, "MCAP");

  const g8Later = registry.applicableAssessments({ grade: 8, schoolYear: "2027-28" });
  assert.equal(g8Later.find((r) => r.subject === "science").entry.family, "MSTAR");
  assert.equal(g8Later.find((r) => r.subject === "social").entry.family, "MSTAR");

  const g10 = registry.applicableAssessments({ grade: 10, schoolYear: "2026-27" });
  assert.equal(g10.find((r) => r.subject === "ela").entry.family, "MCAP");
  const g10Later = registry.applicableAssessments({ grade: 10, schoolYear: "2027-28" });
  assert.equal(g10Later.find((r) => r.subject === "ela").entry.family, "MSTAR");
});

test("high-school applicability depends on the course the student took", () => {
  const none = registry.applicableAssessments({
    grade: 10,
    schoolYear: "2026-27",
    subjects: ["math"],
  })[0];
  assert.equal(none.status, "none");
  const alg = registry.applicableAssessments({
    grade: 10,
    schoolYear: "2026-27",
    subjects: ["math"],
    courses: ["algebra-1"],
  })[0];
  assert.equal(alg.entry.id, "mcap-algebra-1");
  assert.equal(alg.entry.phasesOut, true);
  const gov = registry.applicableAssessments({
    grade: 11,
    schoolYear: "2026-27",
    subjects: ["social"],
    courses: ["government"],
  })[0];
  assert.equal(gov.entry.id, "mcap-government");
  const govLater = registry.applicableAssessments({
    grade: 11,
    schoolYear: "2027-28",
    subjects: ["social"],
    courses: ["government"],
  })[0];
  assert.equal(govLater.entry.id, "mstar-government");
  const integrated = registry.applicableAssessments({
    grade: 9,
    schoolYear: "2026-27",
    subjects: ["math"],
    courses: ["integrated-math"],
  })[0];
  assert.equal(integrated.status, "announced", "Integrated Math has no published start year");
  assert.ok(registry.HS_COURSE_OPTIONS.length >= 5);
});

test("every MSTAR entry states that no performance levels or cut scores are published", () => {
  const mstar = registry.ASSESSMENT_REGISTRY.filter((a) => a.family === "MSTAR");
  assert.ok(mstar.length >= 10);
  for (const a of mstar) {
    assert.equal(a.levels.known, false, `${a.id} must not claim known levels`);
    assert.match(a.levels.reason, /cut scores|levels/i);
  }
});

test("published blueprint percentages are internally consistent", () => {
  for (const a of registry.ASSESSMENT_REGISTRY) {
    if (!a.blueprint) continue;
    if (a.subject === "math")
      assert.equal(a.blueprint.content + a.blueprint.reasoning + a.blueprint.modeling, 100);
    if (a.subject === "ela") assert.equal(a.blueprint.reading + a.blueprint.writing, 100);
    assert.ok(a.blueprint.source, "a blueprint must name its source");
  }
});

test("transition notes never equate MCAP and MSTAR", () => {
  assert.match(registry.transitionNote("math", 6, "2025-26"), /MCAP/);
  assert.match(registry.transitionNote("math", 6, "2026-27"), /not comparable/);
  assert.match(registry.transitionNote("science", 6, "2026-27"), /No MSTAR test/);
});

test("school year maths is correct at the July boundary", () => {
  assert.equal(registry.schoolYearOf(new Date("2026-06-30T12:00:00Z")), "2025-26");
  assert.equal(registry.schoolYearOf(new Date("2026-07-01T12:00:00Z")), "2026-27");
  assert.equal(registry.prevYear("2026-27"), "2025-26");
  assert.equal(registry.nextYear("2026-27"), "2027-28");
});

test("source registry is complete and honest about what was read", () => {
  assert.deepEqual(sources.registryProblems(), []);
  const read = sources.SOURCE_REGISTRY.filter((s) => s.status === "read");
  assert.ok(read.length >= 6);
  for (const s of read) {
    assert.match(s.readOn, /^\d{4}-\d{2}-\d{2}$/, `${s.id} read date`);
    if (!s.internal) assert.match(s.url, /^https:\/\//, `${s.id} url`);
  }
  assert.ok(sources.sourceById("msde-mstar-transition"));
  assert.ok(sources.sourceById("no-official-endorsement").limitations.includes("not produced"));
});

test("every linked resource path exists in this repository", () => {
  assert.deepEqual(resources.resourceProblems(), []);
  for (const r of resources.RESOURCES) {
    const path = r.url.split("?")[0];
    const abs = join(ROOT, path);
    assert.ok(existsSync(abs), `${r.id}: ${path} does not exist`);
    const isDir = statSync(abs).isDirectory();
    if (isDir)
      assert.ok(existsSync(join(abs, "index.html")), `${r.id}: directory without index.html`);
    else assert.ok(abs.endsWith(".html"), `${r.id}: not an HTML document`);
  }
});

test("demand catalogue is complete and mapped to the right WIDA standard", () => {
  const expected = {
    math: "WIDA ELD Standard 3",
    ela: "WIDA ELD Standard 2",
    science: "WIDA ELD Standard 4",
    social: "WIDA ELD Standard 5",
  };
  const ids = new Set();
  for (const [subject, list] of Object.entries(demandsMod.DEMANDS)) {
    assert.ok(list.length >= 3, `${subject} needs at least three demands`);
    for (const d of list) {
      assert.ok(!ids.has(d.id), `duplicate demand id ${d.id}`);
      ids.add(d.id);
      assert.equal(d.standards[0], expected[subject]);
      assert.ok(d.klu.length >= 1);
      assert.ok(d.modes.every((m) => ["interpretive", "expressive", "interactive"].includes(m)));
      assert.ok(d.needs.level > 1 && d.needs.level <= 6);
      assert.ok(d.needs.domains.length >= 1);
      for (const v of Object.values(d.loads)) assert.ok(Number.isInteger(v) && v >= 0 && v <= 3);
      assert.ok(d.functions.length >= 2 && d.vocabulary.length >= 4 && d.frames.length >= 1);
      assert.ok(d.scaffolds.length >= 2 && d.fadeWhen.length > 20);
      assert.ok(d.diagnostic.visual.prompt && d.diagnostic.visual.lookFors.length >= 2);
      assert.ok(d.diagnostic.written.prompt && d.diagnostic.written.lookFors.length >= 2);
      assert.ok(d.diagnostic.separates.length > 30);
    }
  }
});

test("demand pressure is ordinal and says unknown when it cannot know", () => {
  const demand = demandsMod.demandById("math-justification");
  assert.equal(
    demandsMod.demandPressure(demand, { Reading: 2.0, Writing: 2.0 }).status,
    "may-limit",
  );
  assert.equal(
    demandsMod.demandPressure(demand, { Reading: 4.5, Writing: 4.2 }).status,
    "not-limiting",
  );
  assert.equal(demandsMod.demandPressure(demand, {}).status, "unknown");
});

test("readiness separates language, content and insufficient evidence", () => {
  const amina = byName("Amina").readinessBySubject.math;
  assert.equal(amina.wida.hasData, true);
  assert.ok(amina.limiting.length >= 1, "Amina has demands above her profile");
  assert.equal(amina.differentiation.id, "language-may-limit", "she met MCAP while writing is 2.9");

  const jamal = byName("Jamal").readinessBySubject.math;
  assert.equal(jamal.academic, null);
  assert.equal(jamal.differentiation.id, "insufficient-evidence");

  const sofia = byName("Sofia").readinessBySubject.math;
  assert.equal(sofia.differentiation.id, "combined");

  const mai = byName("Mai").readinessBySubject.math;
  assert.equal(mai.differentiation.id, "combined");

  const diego = byName("Diego").readinessBySubject.math;
  assert.equal(diego.differentiation.id, "not-indicated");
});

test("readiness objects contain no probability and no predicted score", () => {
  const keys = [];
  const walk = (o, path = "") => {
    if (!o || typeof o !== "object") return;
    for (const [k, v] of Object.entries(o)) {
      keys.push(`${path}${k}`);
      if (v && typeof v === "object") walk(v, `${path}${k}.`);
    }
  };
  walk(byName("Amina").readinessBySubject.math);
  for (const k of keys)
    assert.ok(
      !/probab|likelihood|predictedScore|predictedScoreRange|percentile/i.test(k),
      `unexpected predictive field ${k}`,
    );
});

test("a missing domain is reported, not filled in", () => {
  const lina = byName("Lina").readinessBySubject.math;
  assert.equal(lina.wida.levels.Reading, null);
  assert.equal(
    lina.demands.find((d) => d.demand.id === "math-quantitative-relationships").status,
    "unknown",
  );
  const gapIds = evidence
    .evidenceGaps({ wida: lina.wida, academicRecord: null, student: null })
    .map((g) => g.id);
  assert.ok(gapIds.includes("wida-reading"));
});

test("results across the 2025-26 ACCESS reset are never joined", () => {
  const fatima = byName("Fatima").wida;
  assert.equal(fatima.count, 2);
  assert.equal(fatima.steps.length, 1);
  const changes = fatima.steps[0].rows
    .map((r) => r.levelChange ?? r.scaleChange)
    .filter((x) => x != null);
  assert.deepEqual(changes, [], "no comparable change may cross the scale reset");
  const traj = scenario.trajectory({ wida: fatima });
  assert.deepEqual(traj.observed, []);
});

test("forecast availability keeps levels B and C closed with no activation record", () => {
  const entry = registry.byId("mstar-math-6");
  const av = models.forecastAvailability({ subjectEntry: entry, wida: byName("Amina").wida });
  assert.deepEqual(av.available, ["readiness"]);
  assert.match(av.rows.find((r) => r.id === "mstar").reason, /spring 2027/);
  assert.match(av.rows.find((r) => r.id === "historical").reason, /No activated historical model/);
});

test("activation gate refuses everything until a real validation record exists", () => {
  const empty = models.activationGate("ordinal-logistic", null);
  assert.equal(empty.activated, false);
  assert.ok(empty.problems.length >= 1);

  const fabricated = models.activationGate("gradient-boosting", { nTrain: 5000 });
  assert.equal(fabricated.activated, false, "an unbuilt model cannot be activated");

  const good = {
    assessmentId: "mstar-math-6",
    population: "Grade 6, district A, 2027-2029",
    trainedOn: "2026-27 and 2027-28 outcomes",
    nTrain: 400,
    nTest: 200,
    outcomeYears: ["2026-27", "2027-28"],
    mae: 0.3,
    baselineMae: 0.4,
    calibrationError: 0.04,
    coverage: 0.8,
    subgroupGap: 0.02,
    artifactSha256: "a".repeat(64),
    reviewedBy: "Independent psychometrician",
    activatedOn: "2029-01-15",
  };
  assert.equal(models.activationGate("ordinal-logistic", good).activated, true);
  const tooWeak = models.activationGate("ordinal-logistic", { ...good, mae: 0.39 });
  assert.equal(tooWeak.activated, false);
  assert.match(tooWeak.problems.join(" "), /must beat the baseline/);
  const badCoverage = models.activationGate("ordinal-logistic", { ...good, coverage: 0.5 });
  assert.equal(badCoverage.activated, false);
});

test("metrics are correct on known values", () => {
  const pairs = [
    { predicted: 2, observed: 3 },
    { predicted: 4, observed: 4 },
    { predicted: 1, observed: 2 },
  ];
  assert.equal(models.maeOf(pairs).toFixed(4), (2 / 3).toFixed(4));
  assert.equal(models.rmseOf(pairs).toFixed(4), Math.sqrt(2 / 3).toFixed(4));

  assert.equal(exportsMod.escapeHTML("<b>"), "&lt;b&gt;");

  const brier = models.brierOf([
    { probability: 0.9, outcome: 1 },
    { probability: 0.2, outcome: 0 },
  ]);
  assert.equal(brier.toFixed(4), "0.0250");

  // RPS = ((0.1-0)^2 + (0.3-0)^2) / (3-1) = 0.05
  const rps = models.rpsOf({ probabilities: [0.1, 0.2, 0.7], outcomeIndex: 2 });
  assert.equal(rps.toFixed(4), "0.0500");

  const ll = models.logLoss([
    { probability: 0.5, outcome: 1 },
    { probability: 0.5, outcome: 0 },
  ]);
  assert.equal(ll.toFixed(4), Math.log(2).toFixed(4));
  const confidentMiss = models.logLoss([{ probability: 0, outcome: 1 }]);
  assert.ok(
    Number.isFinite(confidentMiss) && confidentMiss > 10,
    "a zero probability is clipped, never infinite",
  );

  const kappa = models.quadraticWeightedKappa([1, 2, 3, 4], [1, 2, 3, 4]);
  assert.equal(kappa, 1);
  const disagree = models.quadraticWeightedKappa([1, 2, 3, 4], [4, 3, 2, 1]);
  assert.ok(disagree < 0);

  const cal = models.calibrationBins([
    { probability: 0.75, outcome: 1 },
    { probability: 0.25, outcome: 0 },
  ]);
  assert.ok(cal.ece > 0 && cal.ece <= 1);

  const cov = models.intervalReport(
    [
      { lo: 2, hi: 4, observed: 3 },
      { lo: 2, hi: 4, observed: 5 },
    ],
    { lo: "lo", hi: "hi" },
  );
  assert.equal(cov.coverage, 0.5);
  assert.equal(cov.meanWidth, 2, "interval width is hi minus lo");

  const q = models.conformalQuantile([0.1, -0.2, 0.3, -0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0], 0.8);
  assert.ok(q > 0);
  const pi = models.predictionInterval(3, 0.5, 0.8, { min: 1, max: 6 });
  assert.ok(pi.lo < 3 && pi.hi > 3 && pi.lo >= 1 && pi.hi <= 6);
});

test("plan contains every required field and no probability", () => {
  const amina = students.find((s) => s.name.startsWith("Amina"));
  for (const weeks of [4, 6, 8]) {
    const plan = planMod.buildPlan({
      student: amina,
      readiness: byName("Amina").readinessBySubject.math,
      weeks,
      subject: "math",
      grade: 6,
      startDate: "2026-09-14",
    });
    assert.equal(plan.weeks, weeks);
    assert.ok(plan.weeklyActions.length >= 4);
    assert.ok(plan.successCriteria.length >= 3);
    assert.ok(plan.standards.length >= 1);
    assert.match(plan.standards[0].academic, /6\./, "grade 6 blueprint codes are cited");
    assert.ok(plan.standards[0].wida.includes("WIDA ELD Standard 3"));
    assert.ok(plan.objectives[0].content && plan.objectives[0].language);
    assert.ok(plan.vocabulary.length >= 4 && plan.languageFunctions.length >= 2);
    assert.ok(plan.supports.length >= 2);
    assert.ok(plan.formative[0].visual.prompt && plan.formative[0].written.prompt);
    assert.ok(plan.transfer.task && plan.transfer.criteria.length >= 1);
    assert.ok(plan.fadeCriteria.length >= 1);
    assert.ok(plan.monitoring.measure.length >= 1);
    assert.equal(
      plan.reviewDates.at(-1).week,
      weeks,
      "the cycle ends with a review in its final week",
    );
    assert.ok(plan.reviewDates.length >= 2);
    assert.ok(plan.resources.length >= 1);
    assert.ok(plan.originalActivity.length >= 1);
    assert.ok(plan.limitations.some((l) => /not a diagnosis/.test(l)));
    assert.ok(!JSON.stringify(plan).match(/probability/i), "a plan never carries a probability");
  }
});

test("science and social studies plans do not invent standard codes", () => {
  const plan = planMod.buildPlan({
    student: students[0],
    readiness: byName("Amina").readinessBySubject.science,
    weeks: 4,
    subject: "science",
    grade: 6,
  });
  assert.match(plan.standards[0].academic, /has not mapped specific MCAP/);
});

test("group plans, class plans and the cross-content brief are connected", () => {
  const rec = grouping.recommendGroups({ students, bundles, subject: "math", maxSize: 4 });
  const ids = rec.groups.flatMap((g) => g.members.map((m) => m.studentId));
  assert.equal(ids.length, students.length, "every student is in exactly one group");
  assert.equal(new Set(ids).size, students.length);
  for (const g of rec.groups) {
    assert.ok(g.members.length <= 4);
    assert.ok(g.rationale.length > 40);
    assert.ok(g.regroupWhen.length > 10);
  }
  const group = rec.groups[0];
  const gp = planMod.buildGroupPlan({ group, students, weeks: 4, subject: "math" });
  assert.equal(gp.kind, "group");
  assert.ok(gp.memberIds.length >= 1);

  const cp = planMod.buildClassPlan({ students, bundles, weeks: 6, subject: "math" });
  assert.equal(cp.kind, "class");
  assert.ok(cp.priorities.length >= 1);

  const brief = planMod.crossContentBrief({
    math: byName("Amina").readinessBySubject.math.priorities,
    ela: byName("Amina").readinessBySubject.ela.priorities,
    science: byName("Amina").readinessBySubject.science.priorities,
  });
  assert.ok(brief.esol.length >= 1);
  assert.match(brief.caution, /not an effect|does not show/i);
});

test("scenarios are conditional and never move a forecast", () => {
  const r = byName("Amina").readinessBySubject.math;
  const res = scenario.runScenario(r, { Writing: 4.0, Reading: 4.0 });
  assert.equal(res.conditional, true);
  assert.equal(res.forecast.status, "not-computed");
  assert.ok(res.limitingAfter <= res.limitingBefore);
  assert.match(res.disclaimer, /not evidence/i);
  const noChange = scenario.runScenario(r, {});
  assert.equal(noChange.deltas.length, 0);
  const leverage = scenario.scenarioLeverage(r);
  assert.ok(Array.isArray(leverage));
});

test("observation validation and fade advice are conservative", () => {
  const bad = progress.validateObservation({
    studentId: null,
    kind: "nope",
    score: 9,
    date: "2999-01-01",
  });
  assert.equal(bad.ok, false);
  assert.ok(bad.problems.length >= 4);
  const good = progress.validateObservation({
    studentId: "x",
    kind: "transfer",
    score: 3,
    date: "2026-09-15",
    note: "Wrote claim and evidence.",
  });
  assert.equal(good.ok, true);

  const keep = progress.fadeAdvice({}, []);
  assert.equal(keep.status, "keep");
  const fade = progress.fadeAdvice({}, [
    { kind: "transfer", score: 3, date: "2026-09-01" },
    { kind: "transfer", score: 3, date: "2026-09-08" },
  ]);
  assert.equal(fade.status, "fade");
  const summary = progress.progressSummary([]);
  assert.match(summary.statement, /No classroom evidence/);
});

test("exports block spreadsheet formula injection and escape markup", () => {
  assert.equal(exportsMod.csvCell("=SUM(A1:A9)"), "'=SUM(A1:A9)");
  assert.equal(exportsMod.csvCell("+1"), "'+1");
  assert.equal(exportsMod.csvCell("-2"), "'-2");
  assert.equal(exportsMod.csvCell("@user"), "'@user");
  assert.equal(exportsMod.csvCell('He said "no", then left'), '"He said ""no"", then left"');

  const amina = students.find((s) => s.name.startsWith("Amina"));
  const plan = planMod.buildPlan({
    student: amina,
    readiness: byName("Amina").readinessBySubject.math,
    weeks: 4,
    subject: "math",
    grade: 6,
  });
  const html = exportsMod.planHTML(plan);
  assert.match(html, /<!doctype html>/);
  assert.match(html, /not produced, reviewed or endorsed/i);
  const injected = exportsMod.planHTML({ ...plan, studentName: "<script>alert(1)</script>" });
  assert.ok(!injected.includes("<script>alert"), "student name must not become markup");
  assert.ok(injected.includes("&lt;script&gt;"));

  const json = JSON.parse(exportsMod.planJSON(plan));
  assert.equal(json.kind, "mstar-instructional-plan");
  assert.equal(json.plan.studentName, "Amina K.");

  const en = exportsMod.familySummary(plan, "en");
  const es = exportsMod.familySummary(plan, "es");
  assert.equal(en.lang, "en");
  assert.equal(es.lang, "es");
  assert.match(es.lines.join(" "), /plan de enseñanza/);
  assert.ok(es.lines.length >= 5);
  assert.equal(en.reviewed, false);

  const csv = exportsMod.toCSV(["A"], [["=1+1"]]);
  assert.ok(csv.includes("'=1+1"));
});

test("CSV import parses, validates, deduplicates, commits and undoes", () => {
  const rows = importMod.parseCSV(
    'Student,Subject,Assessment,School year,Grade,Level,Date\n"Amina K.",Mathematics,MCAP,2024-25,6,3,2025-05-14\n"Mai T.",Mathematics,MCAP,2024-25,6,2,2025-05-14',
  );
  assert.equal(rows.length, 3);
  assert.equal(rows[1][0], "Amina K.");
  const quoted = importMod.parseCSV('a,b\n"line one\nline two","say ""hi"""');
  assert.equal(quoted[1][1], 'say "hi"');
  assert.equal(quoted[1][0], "line one\nline two");

  const headers = ["student name", "content", "test", "sy", "grade", "level", "date"];
  const mapped = importMod.guessMapping(headers);
  assert.equal(mapped.student, "student name");
  assert.equal(mapped.subject, "content");
  assert.equal(mapped.kind, "test");

  const preview = importMod.buildPreview({
    text: 'Student,Subject,Assessment,School year,Grade,Level,Date\n"Amina K.",Mathematics,MCAP,2024-25,6,3,2025-05-14\n"Not On List",Mathematics,MCAP,2024-25,6,3,2025-05-14\n=Mai T.,Mathematics,MCAP,2024-25,6,1,2025-05-14',
    students,
    existing: academic,
  });
  assert.equal(preview.accepted.length, 0, "Amina already has that MCAP record");
  assert.equal(preview.duplicates.length, 1);
  assert.equal(preview.rejected.length, 2);
  assert.match(preview.rejected.map((r) => r.problems.join(" ")).join(" "), /is not on the roster/);
  assert.match(preview.rejected.map((r) => r.problems.join(" ")).join(" "), /formula character/);

  const fresh = importMod.buildPreview({
    text: 'Student,Subject,Assessment,School year,Grade,Level,Date\n"Jamal B.",Mathematics,MCAP,2024-25,6,3,2025-05-14',
    students,
    existing: academic,
  });
  assert.equal(fresh.accepted.length, 1);
  const { list, undo, summary } = importMod.commitImport(academic, fresh);
  assert.equal(list.length, academic.length + 1);
  assert.match(summary, /1 record added/);
  const back = importMod.undoImport(undo);
  assert.equal(back.length, academic.length);

  const templated = importMod.parseCSV(importMod.TEMPLATE_CSV);
  assert.deepEqual(templated[0], importMod.TEMPLATE_HEADERS);
});

test("demo class exercises the difficult cases and says it is fictional", () => {
  assert.equal(students.length, 12);
  assert.ok(students.every((s) => s.synthetic));
  const text = demo.DEMO_BANNER;
  assert.match(text, /Fictional/i);
  assert.match(text, /cannot validate a model/i);
  const levels = students.map((s) => evidence.widaEvidence(s).overall);
  assert.ok(new Set(levels).size >= 6, "the class spans several proficiency levels");
});

test("lab palette has no purple, violet or indigo", () => {
  const dir = join(ROOT, "access-teacher/predictive/mstar");
  // Colour words may appear in a comment that forbids them; declarations may not.
  const stripComments = (text) =>
    text
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/^\s*\/\/.*$/gm, "")
      .replace(/<!--[\s\S]*?-->/g, "");
  for (const file of readdirSync(dir)) {
    if (!/\.(js|css|html)$/.test(file)) continue;
    const text = stripComments(readFileSync(join(dir, file), "utf8"));
    assert.ok(!/purple|violet|indigo/i.test(text), `${file} must not use purple, violet or indigo`);
  }
});

test("page shell loads the module and its stylesheet", () => {
  const html = readFileSync(M("index.html"), "utf8");
  assert.match(
    html,
    /<script type="module" src="\/access-teacher\/predictive\/mstar\/app\.js(\?[^"]*)?">/,
  );
  assert.match(html, /mstar\.css\?v=/);
  assert.match(html, /name="robots" content="noindex"/);
  assert.match(html, /id="msxApp"/);
  assert.match(html, /Not produced, reviewed or\s+endorsed by MSDE or WIDA/);
  assert.ok(!/answer key/i.test(html));
});

const blueprints = await import(M("blueprints.js"));
const visuals = await import(M("visuals.js"));

test("blueprint shares add to a whole test and match the registry entry exactly", () => {
  for (const key of ["math-6", "math-7", "ela-6", "ela-7"]) {
    const [subject, grade] = [key.split("-")[0], Number(key.split("-")[1])];
    const form = blueprints.formFor({ subject, grade });
    assert.equal(form.known, true, `${key} should be a read blueprint`);
    const balance = blueprints.claimsBalance(form.claims);
    assert.equal(balance.share, 100, `${key}: claim shares are a whole test`);
    assert.equal(balance.whole, true);
    assert.equal(balance.points, form.points, `${key}: points add up`);

    // The registry carries the same published numbers. Two copies drift unless a test says they agree.
    const entry = registry.byId(`mstar-${key}`);
    assert.ok(entry, `${key}: registry entry exists`);
    assert.equal(entry.blueprint.points, form.points);
    assert.equal(entry.blueprint.minutes, form.minutes);
    assert.equal(entry.blueprint.items, form.items);
    for (const claim of form.claims)
      assert.equal(entry.blueprint[claim.id], claim.share, `${key}: ${claim.id}`);
  }
});

test("a grade whose blueprint was not read gets no charted percentages", () => {
  const form = blueprints.formFor({ subject: "math", grade: 2 });
  assert.equal(form.known, false);
  assert.equal(form.claims.length, 0);
  assert.equal(form.subclaims.length, 0);
  assert.equal(form.clusters.length, 0);
  assert.match(form.reason, /blueprint/i);
  const science = blueprints.formFor({ subject: "science", grade: 8 });
  assert.equal(science.known, false);
  assert.match(science.reason, /2027-28/);
});

test("the phase-in strip agrees with the registry year by year", () => {
  const { rows } = blueprints.timelineFor({ subject: "math", grade: 6, schoolYear: "2027-28" });
  assert.equal(rows.length, 4);
  const bySchoolYear = Object.fromEntries(rows.map((r) => [r.year, r]));
  assert.equal(bySchoolYear["2025-26"].family, "MCAP");
  assert.equal(bySchoolYear["2026-27"].family, "MSTAR");
  assert.equal(bySchoolYear["2027-28"].family, "MSTAR");
  assert.equal(bySchoolYear["2027-28"].current, true);
  assert.equal(rows.filter((r) => r.current).length, 1);
  // A grade 4 student in 2026-27 takes MSTAR; in 2025-26 they took MCAP.
  const four = blueprints.timelineFor({ subject: "math", grade: 4, schoolYear: "2026-27" }).rows;
  assert.equal(four.find((r) => r.year === "2025-26").family, "MCAP");
  assert.equal(four.find((r) => r.year === "2026-27").family, "MSTAR");
});

test("grade clusters and the assessment line carry no score and no level", () => {
  assert.equal(blueprints.widaCluster(7), "WIDA grades 6-8");
  assert.equal(blueprints.widaCluster(10), "WIDA grades 9-12");
  const line = blueprints.assessmentLine({
    entry: registry.byId("mstar-math-6"),
    schoolYear: "2026-27",
    grade: 6,
  });
  assert.equal(line.family, "MSTAR");
  assert.match(line.text, /administered from 2026-27/);
  assert.ok(!/\d+%/.test(line.text), "no percentage in an assessment identity line");
  const none = blueprints.assessmentLine({ entry: null, schoolYear: "2026-27", grade: 9 });
  assert.equal(none.family, "none");
  assert.match(none.text, /No Maryland state test/);
});

test("the visual layer exports every figure the interface imports", () => {
  for (const name of [
    "claimBar",
    "claimStrip",
    "clusterBars",
    "demandMatrix",
    "evidenceRing",
    "formatChips",
    "levelRibbon",
    "phaseTimeline",
    "rangeBars",
    "statRow",
    "statTile",
    "bandLegend",
  ])
    assert.equal(typeof visuals[name], "function", `${name} is exported`);
  assert.ok(Object.keys(visuals.VIZ).length >= 6);
  for (const hex of Object.values(visuals.VIZ)) assert.match(hex, /^#[0-9a-f]{6}$/);
});

test("every module in the lab parses as an ES module", () => {
  const dir = join(ROOT, "access-teacher/predictive/mstar");
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".js"))) {
    const res = spawnSync(process.execPath, ["--check", join(dir, file)], { encoding: "utf8" });
    assert.equal(res.status, 0, `${file}: ${res.stderr}`);
  }
});
