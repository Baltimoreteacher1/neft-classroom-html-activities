import assert from "node:assert/strict";
import test from "node:test";
import { dedupe, entriesToCsv, importCsv, parseDate, parseTable } from "./csv.js";
import {
  addDays,
  coverage,
  filterEntries,
  followUpState,
  groupFollowUps,
  isDue,
  lastFamilyInfo,
  normalizeEntry,
  normalizeLog,
  periodStart,
  sortEntries,
  summaryStats,
} from "./log-model.js";
import { createStore, LOG_KEY, ROSTER_KEY } from "./store.js";
import { studentSources, suggestionNames } from "./students.js";
import { QUICK_STARTS, TEMPLATES } from "./templates.js";

const TODAY = "2026-12-04";
// An entry exactly as the first version of the tool saved it.
const legacy = {
  id: "c1",
  date: "2026-12-01",
  student: "Marcus Lee",
  guardian: "Angela Lee",
  method: "Phone",
  reason: "Positive",
  summary: "Called with good news.",
  followUp: true,
  followUpDate: "2026-12-03",
  outcome: "",
};

test("saved entries from the first version load unchanged and still count as due", () => {
  const [e] = normalizeLog([legacy]);
  assert.deepEqual(e, legacy);
  assert.equal(isDue(e, TODAY), true);
  assert.equal(followUpState(e, TODAY), "overdue");
});

test("new optional fields are kept only when present", () => {
  const e = normalizeEntry({ ...legacy, lang: " Spanish ", interpreter: "Phone interpreter", followUpDone: true });
  assert.equal(e.lang, "Spanish");
  assert.equal(e.interpreter, "Phone interpreter");
  assert.equal(followUpState(e, TODAY), "done");
  assert.equal(isDue(e, TODAY), false);
  assert.equal("lang" in normalizeEntry(legacy), false);
});

test("follow-up states and grouping", () => {
  const mk = (followUpDate, extra = {}) => ({ ...legacy, followUp: true, followUpDate, ...extra });
  assert.equal(followUpState(mk(TODAY), TODAY), "today");
  assert.equal(followUpState(mk("2026-12-09"), TODAY), "upcoming");
  assert.equal(followUpState(mk(""), TODAY), "undated");
  assert.equal(followUpState({ ...legacy, followUp: false }, TODAY), "none");
  const g = groupFollowUps([mk("2026-12-09"), mk("2026-11-30"), mk("2026-12-01"), mk("")], TODAY);
  assert.deepEqual(g.overdue.map((e) => e.followUpDate), ["2026-11-30", "2026-12-01"]);
  assert.equal(g.upcoming.length + g.undated.length, 2);
});

test("filter and sort", () => {
  const a = { ...legacy, id: "a", student: "Amira", date: "2026-12-02", lang: "Arabic", interpreter: "Phone interpreter", followUp: false };
  const b = { ...legacy, id: "b", student: "Zed", date: "2026-12-03", reason: "Behavior", followUp: false };
  assert.deepEqual(filterEntries([a, b], { interpreter: true }).map((e) => e.id), ["a"]);
  assert.deepEqual(filterEntries([a, b], { q: "arab" }).map((e) => e.id), ["a"]);
  assert.deepEqual(filterEntries([a, b], { reason: "Behavior" }).map((e) => e.id), ["b"]);
  assert.deepEqual(sortEntries([a, b], "newest").map((e) => e.id), ["b", "a"]);
  assert.deepEqual(sortEntries([a, b], "student").map((e) => e.id), ["a", "b"]);
});

test("coverage lists the students who were not reached first", () => {
  const entries = [
    { ...legacy, student: "Amira", date: "2026-12-02", reason: "Positive" },
    { ...legacy, student: "amira ", date: "2026-10-01", reason: "Academic" },
    { ...legacy, student: "Ben", date: "2026-10-15" },
  ];
  const students = [{ name: "Amira", lang: "Arabic", wida: 2 }, { name: "Ben" }, { name: "Cleo" }];
  const rows = coverage(students, entries, "2026-12-01", TODAY, TODAY);
  assert.deepEqual(rows.map((r) => [r.name, r.count]), [["Cleo", 0], ["Ben", 0], ["Amira", 1]]);
  assert.equal(rows[2].positive, 1);
  assert.equal(rows[2].daysAgo, 2);
  assert.equal(rows[0].daysAgo, null);
});

test("period starts", () => {
  assert.equal(periodStart("month", TODAY), "2026-12-01");
  assert.equal(periodStart("d30", TODAY), "2026-11-05");
  assert.equal(periodStart("year", TODAY), "2026-08-01");
  assert.equal(periodStart("year", "2026-03-10"), "2025-08-01");
  assert.equal(periodStart("custom", TODAY, "2026-09-15"), "2026-09-15");
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
});

test("last family info reuses the newest guardian and language", () => {
  const entries = [
    { ...legacy, date: "2026-11-01", guardian: "Old Name", lang: "Spanish" },
    { ...legacy, date: "2026-12-01", guardian: "New Name", lang: "" },
  ];
  assert.deepEqual(lastFamilyInfo(entries, "marcus lee"), { guardian: "New Name", lang: "Spanish", last: "2026-12-01" });
});

test("summary stats", () => {
  const s = summaryStats([legacy, { ...legacy, id: "x", date: "2026-10-01", followUp: false }], 20, TODAY);
  assert.deepEqual([s.week, s.overdue, s.due, s.reached30], [1, 1, 1, 1]);
});

test("CSV round trip keeps quotes, commas, and line breaks", () => {
  const e = normalizeEntry({ ...legacy, id: "q", summary: 'She said "yes", then\nleft', lang: "Spanish", interpreter: "Not needed" });
  const csv = entriesToCsv([e], TODAY);
  const back = importCsv(csv, () => "n1");
  assert.equal(back.skipped.length, 0);
  assert.equal(back.entries[0].summary, e.summary);
  assert.equal(back.entries[0].lang, "Spanish");
  assert.equal(back.entries[0].followUpDate, e.followUpDate);
});

test("CSV export defuses spreadsheet formulas and import restores the text", () => {
  const e = normalizeEntry({ ...legacy, summary: "=HYPERLINK(1)", guardian: "-Ana" });
  const csv = entriesToCsv([e], TODAY);
  assert.match(csv, /'=HYPERLINK\(1\)/);
  const back = importCsv(csv, () => "n").entries[0];
  assert.equal(back.summary, "=HYPERLINK(1)");
  assert.equal(back.guardian, "-Ana");
});

test("import reads spreadsheet text with tabs, US dates, and its own column names", () => {
  const tsv = "Student Name\tContact Date\tNotes\tFollow up\nMia\t12/3/2026\tCalled\tyes\nBad\tnot a date\tx\t\n\tx\t12/1/26\t";
  const r = importCsv(tsv, () => "i");
  assert.equal(r.entries.length, 1);
  assert.equal(r.entries[0].date, "2026-12-03");
  assert.equal(r.entries[0].followUp, true);
  assert.equal(r.skipped.length, 2);
  assert.deepEqual(importCsv("Name,Notes\nA,b", () => "i").missing, ["Date"]);
  assert.equal(parseDate("2/30/2026"), "");
  assert.deepEqual(parseTable('a,"b,c"\r\n"d""e",f'), [["a", "b,c"], ['d"e', "f"]]);
});

test("import skips entries already in the log", () => {
  const { fresh, duplicates } = dedupe([legacy], [{ ...legacy, id: "other" }, { ...legacy, id: "new", summary: "Different" }]);
  assert.equal(fresh.length, 1);
  assert.equal(duplicates, 1);
});

test("templates fill names and degrade cleanly when fields are empty", () => {
  assert.equal(TEMPLATES.length, 4);
  for (const t of TEMPLATES) {
    assert.doesNotMatch(t.build({}), /undefined|\{|\}/);
    assert.match(t.build({ student: "Amira", guardian: "Mr. Hassan", teacher: "Ms. Neft", detail: "x", lang: "Arabic" }), /Amira/);
  }
  assert.match(TEMPLATES[0].build({}), /^Hello, /);
  assert.match(TEMPLATES[3].build({ lang: "Arabic" }), /an? Arabic interpreter|a Arabic/);
  assert.ok(QUICK_STARTS.every((q) => q.method && q.reason));
});

test("student sources prefer the class, then a pasted list, then logged names", () => {
  const classStudents = [{ name: "Amira", lang: "Arabic", wida: 2 }];
  const base = { className: "Period 3", classStudents, pasted: ["amira", "Ben"], entries: [legacy] };
  assert.equal(studentSources(base).active.id, "class");
  assert.equal(studentSources(base, "list").active.students[0].lang, "Arabic");
  assert.equal(studentSources({ ...base, classStudents: [] }).active.id, "list");
  assert.equal(studentSources({ ...base, classStudents: [], pasted: [] }).active.id, "logged");
  assert.equal(studentSources({ ...base, classStudents: [], pasted: [], entries: [] }).active.id, "");
  assert.deepEqual(suggestionNames(base), ["Amira", "Ben", "Marcus Lee"]);
});

test("store keeps the original keys and shapes, and survives blocked storage", () => {
  const data = new Map();
  const storage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
  const s = createStore(storage);
  assert.equal(s.saveLog([legacy]), true);
  assert.equal(s.saveRoster(["Amira"]), true);
  assert.deepEqual(JSON.parse(data.get(LOG_KEY)), [legacy]);
  assert.deepEqual(JSON.parse(data.get(ROSTER_KEY)), ["Amira"]);
  assert.deepEqual(createStore(storage).loadLog(), [legacy]);
  const blocked = createStore({
    getItem: () => {
      throw new Error("blocked");
    },
    setItem: () => {
      throw new Error("blocked");
    },
  });
  assert.equal(blocked.saveLog([legacy]), false);
  assert.equal(blocked.blocked, true);
  assert.deepEqual(blocked.loadLog(), [legacy]);
});
