// Run: node teacher-tools/class-dashboard/class-dashboard.test.mjs
import assert from "node:assert/strict";
import { readScoreSheet } from "./cd-import.js";
import { addDays, buildOverview, daysBetween, DEFAULT_SETTINGS, peopleOf } from "./cd-model.js";
import { addAssignment, applySheet, classOf, exampleClass, loadStore, readLessonResults, saveStore, setScore, setTalk, withLessonResults } from "./cd-store.js";

let passed = 0;
const t = (name, fn) => {
  fn();
  passed++;
  console.log(`ok  ${name}`);
};
const memory = (init = {}) => {
  const m = new Map(Object.entries(init));
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), _m: m };
};
const TODAY = "2026-12-04";

t("date helpers cross month and year ends", () => {
  assert.equal(addDays("2026-12-30", 3), "2027-01-02");
  assert.equal(addDays("2026-03-01", -1), "2026-02-28");
  assert.equal(daysBetween("2026-11-20", "2026-12-04"), 14);
});

t("a score sheet: header, points row, summary row, skipped columns", () => {
  const r = readScoreSheet("Student\tQuiz 1 (out of 20)\tListening\tWIDA\nPoints possible\t20\t10\t\nAna\t15\t7\t2\nLiam\t\t9\t3\nClass average\t10\t8\t");
  assert.deepEqual(r.assignments, [{ label: "Quiz 1", max: 20 }, { label: "Listening", max: 10 }]);
  assert.deepEqual(r.students, ["Ana", "Liam"]);
  assert.equal(r.skipped, 1);
  assert.deepEqual(r.scores.map((s) => s.v), [15, 7, null, 9]);
});

t("a sheet with no header becomes one assignment", () => {
  const r = readScoreSheet("Ana, 15\nLiam, 18");
  assert.deepEqual(r.assignments, [{ label: "Scores", max: 20 }]);
  assert.deepEqual(r.students, ["Ana", "Liam"]);
});

t("applying a sheet twice updates the assignment instead of duplicating it", () => {
  const cls = { people: [], assignments: [], scores: [], talk: [] };
  applySheet(cls, readScoreSheet("Name,Quiz\nAna,5\nLiam,6"), "2026-12-01");
  applySheet(cls, readScoreSheet("Name,quiz\nAna,9"), "2026-12-02");
  assert.equal(cls.assignments.length, 1);
  assert.equal(cls.assignments[0].date, "2026-12-01");
  assert.deepEqual(cls.scores.map((s) => [s.s, s.v]).sort(), [["Ana", 9], ["Liam", 6]]);
});

t("missing work: only assignments that are due, blank means missing", () => {
  const cls = { people: [{ name: "Ana" }, { name: "Liam" }], assignments: [], scores: [], talk: [] };
  const due = addAssignment(cls, { label: "Due", date: "2026-12-01", max: 10 });
  const later = addAssignment(cls, { label: "Later", date: "2026-12-10", max: 10 });
  const fresh = addAssignment(cls, { label: "Fresh, no scores yet", date: "2026-12-04", max: 10 });
  setScore(cls, due.id, "Ana", 8);
  const o = buildOverview(cls, DEFAULT_SETTINGS, TODAY);
  const liam = o.students.find((s) => s.name === "Liam");
  assert.deepEqual(liam.missing.map((a) => a.label), ["Due"]);
  assert.equal(o.students.find((s) => s.name === "Ana").missing.length, 0);
  assert.equal(o.assignments.find((a) => a.id === later.id).missing, 0);
  assert.equal(o.assignments.find((a) => a.id === fresh.id).missing, 0, "an assignment nobody has a score for flags nobody");
  assert.equal(Math.round(o.missingRate * 100), 50);
});

t("flags: missing, low average, a drop, no recent data, quiet", () => {
  const cls = { people: [{ name: "A" }, { name: "B" }, { name: "C" }, { name: "D" }], assignments: [], scores: [], talk: [] };
  const ids = [-40, -35, -30, -25, -3].map((ago, i) => addAssignment(cls, { label: `W${i}`, date: addDays(TODAY, ago), max: 10 }).id);
  for (const n of ["A", "B", "C", "D"]) for (let i = 0; i < 5; i++) setScore(cls, ids[i], n, 9);
  for (let i = 2; i < 5; i++) setScore(cls, ids[i], "B", 3); // B drops
  setScore(cls, ids[4], "C", null); // C missing the last one
  cls.scores = cls.scores.filter((s) => !(s.s === "D" && s.a !== ids[0]));
  for (const n of ["A", "B", "C"]) setTalk(cls, n, addDays(TODAY, -1), 4);
  const o = buildOverview(cls, DEFAULT_SETTINGS, TODAY);
  const kinds = (n) => o.students.find((s) => s.name === n).flags.map((f) => f.kind);
  assert.deepEqual(kinds("A"), []);
  assert.ok(kinds("B").includes("drop"));
  assert.ok(kinds("C").includes("missing"));
  assert.ok(kinds("D").includes("stale") && kinds("D").includes("missing") && kinds("D").includes("quiet"));
  assert.equal(o.flagged[0].name, "D");
});

t("nothing is flagged as stale or quiet when there is no data at all", () => {
  const o = buildOverview({ people: [{ name: "A" }, { name: "B" }] }, DEFAULT_SETTINGS, TODAY);
  assert.equal(o.flagged.length, 0);
  assert.equal(o.classAvg, null);
});

t("people merge: names in the data that are not on the list are added once", () => {
  const people = peopleOf([{ name: "Ana Lopez", wida: 2 }], [{ a: "x", s: "Lopez, Ana", v: 1 }, { a: "x", s: "New Kid", v: 2 }], []);
  assert.deepEqual(people.map((p) => p.name), ["Ana Lopez", "New Kid"]);
});

t("example class: language content, gaps to find, every group present", () => {
  const cls = exampleClass(TODAY);
  const o = buildOverview(cls, DEFAULT_SETTINGS, TODAY);
  assert.equal(o.students.length, 16);
  assert.equal(o.assignments.length, 6);
  assert.ok(o.assignments.every((a) => !/ratio|fraction|percent|equation|algebra/i.test(a.label)));
  assert.ok(o.flagged.length >= 3 && o.flagged.length <= 10, `flagged ${o.flagged.length}`);
  assert.equal(o.wida.length, 6);
  assert.ok(o.langs.some((g) => g.label === "Spanish"));
  assert.ok(o.talkDays.length >= 4);
  assert.ok(o.missingTotal > 0);
  assert.ok(o.classAvg > 55 && o.classAvg < 90);
});

t("storage: round trip, bad JSON, old data absent", () => {
  const mem = memory();
  assert.deepEqual(loadStore(mem).classes, {});
  const s = loadStore(mem);
  const cls = classOf(s, "c1");
  setScore(cls, addAssignment(cls, { label: "Q", date: TODAY, max: 5 }).id, "Ana", 4);
  assert.equal(saveStore(s, mem), true);
  assert.equal(loadStore(mem).classes.c1.scores[0].v, 4);
  assert.equal(loadStore(memory({ "nt-class-dashboard-v1": "{nope" })).settings.lowCut, 70);
  assert.equal(saveStore(s, { setItem() { throw new Error("full"); } }), false);
});

t("lesson results are read only when present, and never needed", () => {
  assert.deepEqual(readLessonResults(memory()), { assignments: [], scores: [] });
  const mem = memory({
    rma_gradebook: JSON.stringify([{ studentName: "Ana Lopez", lessonId: "L1", lessonTitle: "Sentence frames", correct: 4, attempts: 5, date: "2026-12-01T10:00:00Z" }, { studentName: "", lessonId: "x" }]),
    rma_game_results: "not json",
  });
  const lessons = readLessonResults(mem);
  assert.equal(lessons.scores.length, 1);
  assert.equal(lessons.scores[0].v, 80);
  const merged = withLessonResults({ people: [], assignments: [], scores: [], talk: [] }, [{ name: "Ana Lopez" }], lessons);
  assert.equal(merged.assignments[0].label, "Sentence frames");
  const other = withLessonResults({ people: [], assignments: [], scores: [], talk: [] }, [{ name: "Someone Else" }], lessons);
  assert.equal(other.scores.length, 0);
});

console.log(`\n${passed} passed`);
