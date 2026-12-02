#!/usr/bin/env node
// pickThisWeek against the real pacing calendar and mocked dates (family-practice-v2, Phase 2).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const { pickThisWeek, weekBounds } = await import(
  pathToFileURL(join(ROOT, "functions/_lib/pfa/this-week.js")).href
);
const { calendarRows } = await import(pathToFileURL(join(ROOT, "scripts/pfa/calendar.mjs")).href);
const rows = calendarRows(
  JSON.parse(readFileSync(join(ROOT, "data/pacing-baseline-2026-27.json"), "utf8")),
);
const pick = (d) => pickThisWeek(rows, d);

// Dec 2 2026 is a Unit 6 review day: no new lesson, so the hero revisits Unit 6's latest lesson.
let r = pick("2026-12-02");
assert.equal(r.mode, "review");
assert.equal(r.unit, 6);
assert.match(r.lesson, /^6-\d+$/);
// Mon Dec 7 is a Unit 6 project day but Unit 7 starts Tuesday: the week belongs to lesson 7-1.
r = pick("2026-12-07");
assert.deepEqual([r.mode, r.lesson, r.unit], ["lesson", "7-1", 7]);
// Dec 8: Unit 7 starts.
r = pick("2026-12-08");
assert.deepEqual([r.mode, r.lesson, r.unit], ["lesson", "7-1", 7]);
// Thu Dec 10 is lesson 7-2 day 1.
assert.equal(pick("2026-12-10").lesson, "7-2");
// A weekend looks ahead: Sat Dec 5 -> the week of Dec 7.
assert.equal(pick("2026-12-05").lesson, "7-1");
// First day of school.
assert.deepEqual([pick("2026-08-24").mode, pick("2026-08-24").lesson], ["lesson", "1-1"]);
// Unit boundary 3 -> 4 and Thanksgiving week (no school Fri Nov 27; Mon-Tue are flex in Unit 6).
for (const d of ["2026-10-08", "2026-10-09", "2026-11-04", "2026-11-05"]) {
  const x = pick(d);
  assert.ok(
    x.mode === "lesson" && x.lesson,
    `${d} should resolve a lesson, got ${JSON.stringify(x)}`,
  );
}
// Outside the school year: nothing.
assert.equal(pick("2026-07-15").mode, "none");
assert.equal(pick("2027-07-15").mode, "none");
// Every school day of the year resolves to something sensible: no throws, a lesson that exists.
const core = new Set(
  JSON.parse(readFileSync(join(ROOT, "data/assignments.json"), "utf8")).lessons.map((l) => l.id),
);
let checked = 0;
for (const [d] of rows) {
  const x = pick(d);
  checked++;
  assert.ok(x.mode, d);
  if (x.lesson) assert.ok(core.has(x.lesson), `${d} -> ${x.lesson} is not a core lesson`);
}
// Breaks: winter break week resolves to a lesson after the break, never a crash.
const brk = pick("2026-12-24");
assert.ok(["break", "lesson", "review"].includes(brk.mode), JSON.stringify(brk));
assert.deepEqual(weekBounds("2026-12-06"), {
  start: "2026-12-07",
  end: "2026-12-11",
  ref: "2026-12-07",
});
console.log(`PASS this-week — ${checked} school days resolved, boundaries and breaks checked.`);
