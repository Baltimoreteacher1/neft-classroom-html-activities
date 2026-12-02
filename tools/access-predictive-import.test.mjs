// WIDA Data Studio, Phase 2 import and interpret: the downloadable template (CSV and XLSX) importing back
// cleanly, header-row and sheet detection, friendly validation messages with row numbers, duplicate and
// ID-only students, SEM handling on the student card (a margin shows ONLY when the teacher supplied one),
// the plain-language profile text, and a browser-free import of the synthetic 25-student fixture with
// elapsed time. No browser: the XLSX reader gets jsdom's DOMParser.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { JSDOM } from "jsdom";
import { readXlsxSheets } from "../access-teacher/predictive/file-readers.js";
import {
  applyImport,
  autoMap,
  draftsFromTable,
  parseCSV,
  parseTable,
  prepareTable,
  sheetChoices,
  validateDrafts,
} from "../access-teacher/predictive/import.js";
import { issueSentence } from "../access-teacher/predictive/import-hints.js";
import {
  EXAMPLE_PREFIX,
  TEMPLATE_HEADER,
  templateCsv,
  templateXlsx,
  workbookXlsx,
} from "../access-teacher/predictive/import-template.js";
import { classSummary, comparableSteps } from "../access-teacher/predictive/interpret.js";
import { recordsOf } from "../access-teacher/predictive/records.js";
import { comparableChange, growthPoint } from "../access-teacher/predictive/stat-growth.js";
import { studentsFromStores } from "../access-teacher/predictive/store.js";
import {
  growthMeaning,
  NO_MARGIN,
  scoreView,
  studentCard,
} from "../access-teacher/predictive/student-card.js";

globalThis.DOMParser ??= new JSDOM("").window.DOMParser;
const TODAY = new Date("2026-12-02T12:00:00Z");
const EMPTY = () => ({ official: {}, interim: {} });
const FIXTURE = new URL("./fixtures/access-class-25.csv", import.meta.url);
const FIXTURE_XLSX = new URL("./fixtures/access-class-25.xlsx", import.meta.url);

/** Text (CSV) -> validated preview, through the same calls the wizard makes. */
function run(text, { roster = [], stores = EMPTY(), defaults = { assessment: "ACCESS" } } = {}) {
  const prep = prepareTable(parseTable(text));
  const drafts = draftsFromTable(prep.table, autoMap(prep.table[0]), defaults);
  return { prep, drafts, ...validateDrafts(drafts, { roster, stores, today: TODAY }) };
}
const HEAD = "student,grade,assessment,year,date,listening_level,listening_scale,listening_sem";
const studentsOf = (p, at = "2026-12-02T12:00:00Z") => {
  const { stores } = applyImport(EMPTY(), p, { importId: "t", at });
  return studentsFromStores([], stores.official, stores.interim);
};

test("CSV template: instructions and example rows are skipped, every column maps, SEM columns are present", () => {
  const csv = templateCsv();
  const prep = prepareTable(parseTable(csv));
  assert.equal(prep.guessed, false);
  assert.equal(prep.comments, 8, "eight instruction lines");
  assert.equal(prep.headerRow, 9, "header sits after the instruction lines");
  assert.equal(prep.examples, 2);
  assert.equal(prep.table.length, 1, "only the header is left");
  assert.deepEqual(prep.table[0], [...TEMPLATE_HEADER]);
  const mapping = autoMap(prep.table[0]);
  assert.ok(mapping.every(Boolean), `unmapped: ${prep.table[0].filter((_, i) => !mapping[i])}`);
  for (const k of [
    "Listening",
    "Speaking",
    "Reading",
    "Writing",
    "Oral",
    "Literacy",
    "Comprehension",
    "Overall",
  ])
    assert.ok(mapping.includes(`${k}:sem`), `${k} measurement error column`);
  assert.ok(csv.includes(EXAMPLE_PREFIX));
});

test("template round trip: the example rows, renamed to real students, import cleanly with SEM and row numbers", () => {
  const filled = templateCsv().replaceAll("EXAMPLE Student A (delete this row)", "Student 01");
  const p = run(filled);
  assert.equal(p.prep.examples, 0, "renamed rows are not examples");
  assert.equal(p.summary.total, 2);
  assert.equal(p.summary.error, 0);
  assert.equal(p.summary.new, 2);
  assert.deepEqual(
    p.rows.map((r) => r.line),
    [10, 11],
    "row numbers count the instruction lines and header",
  );
  const access = p.rows.find((r) => r.row.assessment === "ACCESS").row;
  assert.deepEqual(access.sem, {
    Listening: 12,
    Speaking: 14,
    Reading: 11,
    Writing: 13,
    Overall: 8,
  });
  assert.equal(access.scale.Listening, 331);
  assert.equal(
    p.rows.every((r) => r.issues.every((i) => i.level !== "error")),
    true,
  );
});

test("XLSX template reads back: two sheets, the score sheet is picked without asking, examples skipped", async () => {
  const sheets = await readXlsxSheets(templateXlsx());
  assert.deepEqual(
    sheets.map((s) => s.name),
    ["Scores", "Instructions"],
  );
  const c = sheetChoices(sheets);
  assert.equal(c.ask, false);
  assert.equal(c.pick.name, "Scores");
  assert.equal(c.pick.prepared.examples, 2);
  assert.deepEqual(c.pick.prepared.table[0], [...TEMPLATE_HEADER]);
});

test("XLSX with two score sheets asks which; one blank sheet and one score sheet picks the score sheet", async () => {
  const table = (extra) => [["student", "listening_level"], ["Student 01", "3.4"], ...extra];
  const two = await readXlsxSheets(
    workbookXlsx([
      { name: "Fall", rows: table([]) },
      { name: "Winter", rows: table([["Student 02", "3.9"]]) },
    ]),
  );
  const c = sheetChoices(two);
  assert.equal(c.ask, true);
  assert.deepEqual(
    c.plausible.map((s) => [s.name, s.dataRows]),
    [
      ["Fall", 1],
      ["Winter", 2],
    ],
  );
  const one = sheetChoices(
    await readXlsxSheets(
      workbookXlsx([
        { name: "Notes", rows: [["Read me first"], ["Nothing to import here"]] },
        { name: "Data", rows: table([]) },
      ]),
    ),
  );
  assert.equal(one.ask, false);
  assert.equal(one.pick.name, "Data");
  const none = sheetChoices(
    await readXlsxSheets(workbookXlsx([{ name: "Odd", rows: [["a"], ["b"]] }])),
  );
  assert.equal(none.found, false, "nothing looks like a score table");
  assert.equal(none.pick.name, "Odd", "falls back to the first non-empty sheet for manual mapping");
});

test("header-row detection skips title and blank rows and reports the real row number", () => {
  const text = [
    "WIDA ACCESS class report,,",
    ",,",
    "Prepared by someone,,",
    "Student Name,Listening Proficiency Level,Listening Scale Score,Listening SEM",
    "Student 01,3.4,331,12",
    "Student 02,2.9,300,",
  ].join("\n");
  const p = run(text);
  assert.equal(p.prep.headerRow, 4, "blank line 2 counts as a row in the file");
  assert.equal(p.prep.guessed, false);
  assert.deepEqual(
    p.rows.map((r) => r.line),
    [5, 6],
  );
  assert.equal(p.rows[0].row.sem.Listening, 12);
  assert.equal(p.rows[1].row.sem.Listening, undefined, "a blank SEM stays blank");
  const none = prepareTable(parseTable("foo,bar\n1,2"));
  assert.equal(none.guessed, true, "no recognised header: row 1 is used and the wizard says so");
});

test("column aliases from WIDA-style reports map to the studio's fields", () => {
  assert.deepEqual(
    autoMap([
      "State Student ID",
      "Student Last Name",
      "Student First Name",
      "Tested Grade",
      "Test Date",
      "Listening Proficiency Level",
      "Listening Scale Score",
      "Listening SEM",
      "Oral Language Composite Proficiency Level",
      "Literacy Composite Scale Score",
      "Overall Composite Standard Error",
      "Comments",
    ]),
    [
      "studentId",
      "lastName",
      "firstName",
      "grade",
      "date",
      "Listening:level",
      "Listening:scale",
      "Listening:sem",
      "Oral:level",
      "Literacy:scale",
      "Overall:sem",
      "",
    ],
  );
});

test("validation errors are plain, carry the row number and a how-to-fix", () => {
  const text = [
    HEAD,
    "Student 01,6,ACCESS,2025-26,2026-02-10,3.4,331,12",
    "",
    "Student 02,6,ACCESS,2025-26,2026-02-10,7.2,331,12",
    ",6,ACCESS,2025-26,2026-02-10,3.4,331,12",
    "Student 04,6,ACCESS,2025-26,02/10/2026,3.4,331,12",
    "Student 05,6,ACCESS,2025-26,2026-02-10,3.4,331,-4",
    "Student 06,6,ACCESS,25-26,2026-02-10,3.4,331,12",
    "Student 07,6,ACCESS,2025-26,2026-02-10,,,",
  ].join("\n");
  const p = run(text);
  const err = (line) =>
    p.rows.find((r) => r.line === line).issues.filter((i) => i.level === "error");
  assert.deepEqual(
    p.rows.map((r) => [r.line, r.status]),
    [
      [2, "new"],
      [4, "error"],
      [5, "error"],
      [6, "error"],
      [7, "error"],
      [8, "error"],
      [9, "error"],
    ],
    "blank line 3 is skipped but still counted, so row numbers match the file",
  );
  assert.match(err(4)[0].message, /Listening level "7\.2" must be 1\.0 to 6\.0/);
  assert.match(err(4)[0].fix, /number from 1\.0 to 6\.0/);
  assert.match(err(5)[0].message, /Student is missing/);
  assert.match(err(5)[0].fix, /name or alias/);
  assert.match(err(6)[0].message, /must be YYYY-MM-DD/);
  assert.match(err(6)[0].fix, /year-month-day/);
  assert.match(err(7)[0].message, /measurement error "-4" must be a positive number/);
  assert.match(err(7)[0].fix, /leave the cell empty/);
  assert.match(err(8)[0].message, /must look like 2025-26/);
  assert.match(err(9)[0].message, /at least one level or scale score/);
  assert.equal(
    issueSentence(err(4)[0]),
    `Row 4, Student 02: ${err(4)[0].message} How to fix: ${err(4)[0].fix}`,
  );
});

test("duplicate rows say whether they repeat or disagree; one name on two IDs is an error", () => {
  const line = "Student 01,6,ACCESS,2025-26,2026-02-10,3.4,331,12";
  const same = run(`${HEAD}\n${line}\n${line}`);
  assert.equal(same.rows[1].status, "duplicate");
  assert.match(same.rows[1].errors[0], /Same result as row 2 \(repeated row\)/);
  const differs = run(`${HEAD}\n${line}\nStudent 01,6,ACCESS,2025-26,2026-02-10,3.9,340,12`);
  assert.equal(differs.rows[1].status, "duplicate");
  assert.match(differs.rows[1].errors[0], /Row 2 already has a different result/);
  assert.match(differs.rows[1].issues[0].fix, /Fix the date, year or assessment/);
  const twin = run(
    [
      "student,student_id,grade,assessment,year,date,listening_level",
      "Alex,1001,6,ACCESS,2024-25,2025-02-10,3.0",
      "Alex,1002,6,ACCESS,2025-26,2026-02-10,4.0",
    ].join("\n"),
  );
  assert.equal(twin.summary.error, 2);
  assert.match(twin.rows[0].errors[0], /Two students share the name "Alex" \(IDs 1001, 1002\)/);
});

test("a row with only a student ID is labelled as an ID, not shown as a name", () => {
  const p = run(
    "student_id,grade,assessment,year,date,listening_level\n1042,6,ACCESS,2025-26,2026-02-10,3.4",
  );
  assert.equal(p.rows[0].student, "Student ID 1042");
  assert.equal(p.rows[0].studentId, "import|Student ID 1042");
  assert.equal(p.summary.error, 0);
  assert.equal(studentsOf(p)[0].name, "Student ID 1042");
  // A roster student whose id equals the cell still matches by ID.
  const onRoster = run(
    "student_id,grade,assessment,year,date,listening_level\nR1,6,ACCESS,2025-26,2026-02-10,3.4",
    {
      roster: [{ id: "R1", name: "Real Alias" }],
    },
  );
  assert.equal(onRoster.rows[0].studentId, "R1");
  assert.equal(onRoster.rows[0].onRoster, true);
});

test("single-score margin: shown only when a scale score and an SEM were supplied", () => {
  const p = run(
    [
      "student,grade,assessment,year,date,listening_level,listening_scale,listening_sem,speaking_level,speaking_scale,reading_level",
      "Student 01,6,ACCESS,2025-26,2026-02-10,3.4,331,12,2.8,312,3.1",
    ].join("\n"),
  );
  const rec = recordsOf(studentsOf(p)[0]).at(-1);
  const listening = scoreView(rec, "Listening");
  assert.deepEqual(listening.band, [307, 355], "331 +/- 1.96 x 12, rounded");
  assert.equal(listening.margin, 24);
  assert.match(listening.text, /Level 3\.4 \(Developing\)/);
  assert.match(listening.text, /between 307 and 355 \(about 95% confidence\)/);
  const speaking = scoreView(rec, "Speaking");
  assert.equal(speaking.band, null, "scale without SEM: no range, never a guessed SEM");
  assert.equal(speaking.margin, null);
  assert.ok(speaking.text.includes(NO_MARGIN));
  const reading = scoreView(rec, "Reading");
  assert.equal(reading.band, null, "level only: nothing to put a range around");
  assert.match(reading.text, /no scale score, so no margin of error applies/);
  const writing = scoreView(rec, "Writing");
  assert.match(writing.text, /No Writing score is on file/);
});

test("growth sentences: beyond error, within error, no SEM, levels only, and refusal across the scale reset", () => {
  const make = (a, b) => {
    const text = [
      "student,grade,assessment,year,date,listening_level,listening_scale,listening_sem",
      `Student 01,6,MODEL_ONLINE,2025-26,2025-10-06,${a}`,
      `Student 01,6,MODEL_ONLINE,2025-26,2026-01-20,${b}`,
    ].join("\n");
    return studentsOf(run(text))[0];
  };
  const growth = (st) => studentCard(st).growth.rows.find((r) => r.key === "Listening").text;
  assert.match(
    growth(make("3.0,280,10", "3.6,310,10")),
    /rose 30 points \(280 to 310\).*larger than the combined margin of error \(28 points\)/,
  );
  assert.match(
    growth(make("3.0,280,10", "3.1,285,10")),
    /rose 5 points.*within the combined margin of error \(28 points\).*cannot be told apart/,
  );
  assert.match(
    growth(make("3.0,280,", "3.6,310,10")),
    /No margin of error was supplied for one or both results/,
  );
  assert.match(
    growth(make("3.0,,", "3.6,,")),
    /level rose from 3\.0 to 3\.6 \(\+0\.6\).*not tested/,
  );
  // stat-growth's comparableChange agrees with interpret.js on every verdict.
  for (const [a, b] of [
    ["3.0,280,10", "3.6,310,10"],
    ["3.0,280,10", "3.1,285,10"],
    ["3.0,280,", "3.6,310,10"],
  ]) {
    const st = make(a, b);
    const [from, to] = recordsOf(st);
    const c = comparableChange(growthPoint(from, "Listening"), growthPoint(to, "Listening"));
    const row = comparableSteps(st)
      .at(-1)
      .rows.find((r) => r.key === "Listening");
    assert.equal(c.change, row.scaleChange);
    assert.equal(
      c.verdictCode === "beyond-measurement-error" ? true : c.rci == null ? null : false,
      row.beyondError,
    );
  }
  const oneResult = studentsOf(
    run(`${HEAD}\nStudent 01,6,ACCESS,2025-26,2026-02-10,3.4,331,12`),
  )[0];
  assert.match(studentCard(oneResult).growth.text, /no growth to show yet/);
  const reset = studentsOf(
    run(
      [
        "student,grade,assessment,year,date,listening_level,listening_scale",
        "Student 01,5,ACCESS,2024-25,2025-02-10,3.0,300",
        "Student 01,6,ACCESS,2025-26,2026-02-10,3.4,331",
      ].join("\n"),
    ),
  )[0];
  const g = studentCard(reset).growth;
  assert.equal(g.available, false);
  assert.match(g.text, /ACCESS was revised and its scale reset|scale reset/);
  assert.equal(
    growthMeaning({ key: "Reading", scaleChange: null, levelChange: null }),
    "Reading has no comparable pair of scores.",
  );
});

test("student card: five scores, Overall level, profile text and an honest margin note", () => {
  const p = run(readFileSync(FIXTURE, "utf8"));
  const students = studentsOf(p);
  const card = studentCard(students.find((s) => s.name === "Student 01"));
  assert.deepEqual(
    card.scores.map((s) => s.key),
    ["Listening", "Speaking", "Reading", "Writing", "Overall"],
  );
  assert.match(card.recordLabel, /WIDA ACCESS, 2026-02-10, grade 6/);
  assert.match(card.proficiency.text, /^Overall proficiency level \d\.\d \(\w+\)\.$/);
  assert.ok(
    card.scores.every((s) => s.band),
    "student 01 has an SEM on every score",
  );
  assert.match(card.marginNote, /measurement error you entered/);
  assert.ok(card.profileText.length > 20);
  assert.match(card.growth.label, /MODEL Online 2025-10-06 to MODEL Online 2026-01-20/);
  const noSem = studentCard(students.find((s) => s.name === "Student 18"));
  assert.ok(noSem.scores.every((s) => s.band === null));
  assert.match(noSem.marginNote, /No measurement error was supplied/);
  const levels = studentCard(students.find((s) => s.name === "Student 23"));
  assert.ok(levels.scores.every((s) => s.scale == null && s.band === null));
  const gap = studentCard(students.find((s) => s.name === "Student 12"));
  assert.match(gap.scores.find((s) => s.key === "Speaking").text, /No Speaking score is on file/);
});

test("synthetic 25-student fixture: CSV and XLSX import through the real code, timed", async () => {
  const t0 = performance.now();
  const csvPreview = run(readFileSync(FIXTURE, "utf8"));
  assert.equal(csvPreview.summary.total, 75);
  assert.equal(
    csvPreview.summary.error,
    0,
    JSON.stringify(csvPreview.rows.filter((r) => r.errors.length)),
  );
  assert.equal(csvPreview.summary.new, 75);
  assert.equal(csvPreview.prep.examples, 0);
  const students = studentsOf(csvPreview);
  assert.equal(students.length, 25);
  assert.ok(
    students.every((s) => /^Student \d\d$/.test(s.name)),
    "no real names, no ID fallbacks",
  );
  const cards = students.map(studentCard);
  assert.ok(cards.every((c) => c?.scores.length === 5 && c.growth.available));
  const summary = classSummary(students);
  assert.ok(summary);
  const csvMs = performance.now() - t0;

  const t1 = performance.now();
  const sheets = await readXlsxSheets(new Uint8Array(readFileSync(FIXTURE_XLSX)).buffer);
  const c = sheetChoices(sheets);
  assert.equal(c.ask, false);
  assert.equal(c.pick.name, "Scores");
  const drafts = draftsFromTable(c.pick.prepared.table, autoMap(c.pick.prepared.table[0]), {
    assessment: "ACCESS",
  });
  const xlsxPreview = validateDrafts(drafts, { stores: EMPTY(), today: TODAY });
  assert.deepEqual(xlsxPreview.summary, csvPreview.summary);
  assert.deepEqual(
    xlsxPreview.rows.map((r) => [
      r.line,
      r.student,
      r.row.assessment,
      r.row.date,
      r.row.levels,
      r.row.scale,
      r.row.sem,
    ]),
    csvPreview.rows.map((r) => [
      r.line,
      r.student,
      r.row.assessment,
      r.row.date,
      r.row.levels,
      r.row.scale,
      r.row.sem,
    ]),
    "the XLSX fixture holds exactly what the CSV holds",
  );
  const xlsxMs = performance.now() - t1;
  console.log(
    `# fixture import: CSV ${csvMs.toFixed(0)} ms (parse, validate, apply, 25 cards); XLSX ${xlsxMs.toFixed(0)} ms (read, validate)`,
  );
  assert.ok(csvMs < 10_000 && xlsxMs < 10_000, "import of a class stays fast");
});
