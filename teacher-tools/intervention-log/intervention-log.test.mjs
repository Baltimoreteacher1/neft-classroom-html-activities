// Run: node teacher-tools/intervention-log/intervention-log.test.mjs
import assert from "node:assert/strict";
import { chartSvg, dataTableHtml } from "./chart.js";
import { csvCell, parseDelimited, planImport, toCsv } from "./csv.js";
import { analyze, linearTrend } from "./goalline.js";
import { addDays, KEY, normalizeDate, normalizeRecord } from "./model.js";
import { bandFor, PRESETS, presetFor } from "./presets.js";
import { aggregateRadar, isLanguagePage, planSeed } from "./radar.js";
import { filterRecords, overviewRows, sortRows, studentSummaryHtml, wordDocument } from "./report.js";
import { sampleRecords } from "./sample.js";

let n = 0;
const t = (name, fn) => {
  fn();
  n++;
  console.log(`ok ${n} ${name}`);
};
const TODAY = "2026-12-04";
const decisions = Object.fromEntries(
  sampleRecords(TODAY).map((r) => [r.student.split(" ")[0], analyze(r).decision.code]),
);

t("storage key and old records are read forward unchanged", () => {
  assert.equal(KEY, "nt-mtss-log-v1");
  const old = {
    id: "iv_old",
    student: "Marisol",
    grade: "6",
    tier: "Tier 2",
    area: "Math",
    concern: "x",
    baseline: 40,
    goal: 80,
    unit: "% correct",
    strategy: "",
    frequency: "",
    startDate: "2026-10-01",
    reviewDate: "2026-12-01",
    status: "Active",
    points: [
      { date: "2026-10-15", score: 48 },
      { date: "2026-10-08", score: "44" },
    ],
    notes: "",
  };
  const r = normalizeRecord(old);
  assert.equal(r.area, "Math");
  assert.equal(r.grade, "6");
  assert.deepEqual(r.points.map((p) => p.score), [44, 48]);
  assert.equal(r.rule, 4);
  assert.equal(r.wida, 0);
});

t("dates: ISO, M/D/YYYY, M/D/YY, and bad dates", () => {
  assert.equal(normalizeDate("2026-1-5"), "2026-01-05");
  assert.equal(normalizeDate("12/4/2026"), "2026-12-04");
  assert.equal(normalizeDate("12/4/26"), "2026-12-04");
  assert.equal(normalizeDate("2026-02-30"), "");
  assert.equal(normalizeDate("Monday"), "");
  assert.equal(addDays("2026-12-30", 3), "2027-01-02");
});

t("trend line: exact on a straight line, null under 3 points", () => {
  const pts = [0, 7, 14].map((d, i) => ({ t: Date.parse(addDays("2026-01-01", d)), score: 10 + i * 2 }));
  assert.ok(Math.abs(linearTrend(pts).perWeek - 2) < 1e-9);
  assert.equal(linearTrend(pts.slice(0, 2)), null);
});

t("decision rules on the example students", () => {
  assert.equal(decisions.Amira, "continue");
  assert.equal(decisions.Luis, "change");
  assert.equal(decisions.Chen, "collect");
  assert.equal(decisions.Sofia, "met");
});

t("4 points below the aim line means change; the rule number is adjustable", () => {
  const luis = sampleRecords(TODAY)[1];
  assert.equal(analyze({ ...luis, rule: 6 }).decision.code, "collect");
  assert.equal(analyze({ ...luis, rule: 3 }).decision.code, "change");
  const an = analyze(luis);
  assert.equal(an.pts.slice(-4).every((p) => p.below), true);
});

t("raise the goal when the last N points are above the aim line", () => {
  const rec = normalizeRecord({
    student: "A",
    baseline: 10,
    goal: 40,
    startDate: "2026-01-01",
    reviewDate: "2026-03-01",
    points: [0, 7, 14, 21].map((d, i) => ({ date: addDays("2026-01-01", d), score: 14 + i * 4 })),
  });
  assert.equal(analyze(rec).decision.code, "raise");
});

t("a goal below the baseline (for example fewer errors) flips the direction", () => {
  const rec = normalizeRecord({
    student: "A",
    baseline: 10,
    goal: 2,
    startDate: "2026-01-01",
    reviewDate: "2026-03-01",
    points: [7, 14, 21, 28].map((d) => ({ date: addDays("2026-01-01", d), score: 10 })),
  });
  const an = analyze(rec);
  assert.equal(an.win.up, false);
  assert.equal(an.decision.code, "change");
});

t("no goal, no points, and no review date are handled", () => {
  assert.equal(analyze(normalizeRecord({ student: "A" })).decision.code, "setup");
  const noReview = analyze(normalizeRecord({ student: "A", baseline: 1, goal: 5, startDate: "2026-01-01" }));
  assert.equal(noReview.decision.code, "collect");
  assert.ok(noReview.summary.includes("8 weeks"));
});

t("chart has a title, a description with the summary, and marks below-aim scores as squares", () => {
  const luis = sampleRecords(TODAY)[1];
  const an = analyze(luis);
  const svg = chartSvg(luis, an, { id: "x" });
  assert.match(svg, /role="img"/);
  assert.match(svg, /<title id="x-t">Progress chart for Luis/);
  assert.ok(svg.includes("<desc id=\"x-d\">"));
  assert.equal((svg.match(/class="ch-sq"/g) || []).length, an.pts.filter((p) => p.below).length);
  assert.ok(!svg.includes("NaN"));
  assert.match(dataTableHtml(luis, an, { deletable: true }), /Delete the score of/);
});

t("CSV cells quote, and block spreadsheet formulas", () => {
  assert.equal(csvCell('a,"b"'), '"a,""b"""');
  assert.equal(csvCell("=SUM(A1)"), "'=SUM(A1)");
  assert.equal(csvCell("- note"), "'- note");
  assert.equal(csvCell(-3), "-3");
});

t("parseDelimited reads quotes, tabs, CRLF and blank lines", () => {
  assert.deepEqual(parseDelimited('a,"b,c",d\r\n\r\ne,f,g'), [["a", "b,c", "d"], ["e", "f", "g"]]);
  assert.deepEqual(parseDelimited("Ana\t2026-12-01\t5\nBo\t2026-12-02\t6"), [
    ["Ana", "2026-12-01", "5"],
    ["Bo", "2026-12-02", "6"],
  ]);
});

t("export then import restores records and scores", () => {
  const records = sampleRecords(TODAY);
  const csv = toCsv(records);
  const plan = planImport([], csv, { today: TODAY, uid: (() => { let i = 0; return () => `n${++i}`; })() });
  assert.equal(plan.problems.length, 0);
  assert.equal(plan.newRecords, 4);
  const luis = plan.records.find((r) => r.student.startsWith("Luis"));
  assert.equal(luis.points.length, 5);
  assert.equal(luis.goal, 70);
  assert.equal(luis.wida, 4);
  const again = planImport(plan.records, csv, { today: TODAY });
  assert.equal(again.addedPoints, 0);
  assert.equal(again.duplicates, records.reduce((a, r) => a + r.points.length, 0));
});

t("scores paste: student, date, score; with and without a header; reports problems", () => {
  const base = sampleRecords(TODAY);
  const plan = planImport(
    base,
    "Student\tDate\tScore\nLuis (example)\t12/5/2026\t42\nNobody\t2026-12-05\t3\nLuis (example)\tfoo\t4\nAmira (example)\t2026-12-05\tabc",
    { today: TODAY },
  );
  assert.equal(plan.addedPoints, 1);
  assert.equal(plan.problems.length, 3);
  assert.equal(plan.records[1].points.at(-1).date, "2026-12-05");
  assert.equal(base[1].points.length, 5, "the original list is not changed");
  const twoCol = planImport(base, "Luis (example), 44\nChen (example), 2", { today: TODAY });
  assert.equal(twoCol.addedPoints, 2);
  assert.equal(twoCol.records[2].points.at(-1).date, TODAY);
});

t("filter, sort and overview rows", () => {
  const rows = overviewRows(sampleRecords(TODAY), Date.parse(TODAY));
  assert.equal(sortRows(rows, "decision")[0].rec.student, "Luis (example)");
  assert.equal(sortRows(rows, "student", -1)[0].rec.student, "Sofia (example)");
  assert.equal(sortRows(rows, "wida")[0].rec.wida, 1);
  const recs = sampleRecords(TODAY);
  assert.equal(filterRecords(recs, { q: "arabic" }).length, 1);
  assert.equal(filterRecords(recs, { tier: "Tier 3" }).length, 1);
  assert.equal(filterRecords(recs, { status: "Monitoring" }).length, 2);
});

t("student summary escapes text and the Word file has no chart", () => {
  const recs = sampleRecords(TODAY).slice(0, 1);
  recs[0].notes = "<script>alert(1)</script>";
  const html = studentSummaryHtml(recs, { today: TODAY });
  assert.ok(!html.includes("<script>"));
  assert.ok(html.includes("<svg"));
  const word = studentSummaryHtml(recs, { word: true, today: TODAY });
  assert.ok(!word.includes("<svg"));
  assert.match(wordDocument("t", word), /^<html xmlns:o=/);
});

t("presets follow WIDA band and tier", () => {
  assert.equal(bandFor(2), "1-2");
  assert.equal(bandFor(4), "3-4");
  assert.equal(bandFor(6), "5-6");
  assert.equal(bandFor(0), "");
  const a = presetFor("vocabulary", "Tier 3", 1);
  const b = presetFor("vocabulary", "Tier 2", 6);
  assert.notEqual(a.strategy, b.strategy);
  assert.match(a.frequency, /5x/);
  assert.match(b.frequency, /3x/);
  for (const p of PRESETS) assert.ok(presetFor(p.id, "Tier 2", 3).strategy.length > 40, p.id);
});

t("radar: hidden on thelanguagepage.com, grouped by student, no duplicates seeded", () => {
  assert.equal(isLanguagePage("thelanguagepage.com"), true);
  assert.equal(isLanguagePage("www.thelanguagepage.com"), true);
  assert.equal(isLanguagePage("eduwonderlab.com"), false);
  const aggs = aggregateRadar([
    { studentName: "Ana", signal: "low-score", standard: "S1" },
    { studentName: "ana", signal: "struggle" },
    { studentName: "Bo", signal: "low-score" },
    { signal: "x" },
  ]);
  assert.equal(aggs.length, 2);
  const { fresh, skipped } = planSeed(aggs, [{ student: "Bo", status: "Active" }], { today: TODAY });
  assert.equal(fresh.length, 1);
  assert.equal(skipped, 1);
  assert.equal(fresh[0].area, "Other");
});

console.log(`\n${n} tests passed`);
