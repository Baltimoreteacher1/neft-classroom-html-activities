/* Pure tests for the report math, sorting and CSV (no database). */
import assert from "node:assert/strict";
import test from "node:test";
import { K_THRESHOLD } from "../../../shared/signals/vocab.js";
import { buildReport, CSV_COLUMNS, reportCsv } from "./report.js";

const row = (activity_id, event, step, day, n) => ({ activity_id, event, step, day, n });
const day = (id, d, { s, c = 0, h = 0, q = 0, qs = 3 }) => [
  row(id, "start", 0, d, s),
  row(id, "complete", 9, d, c),
  row(id, "hint", 2, d, h),
  row(id, "quit", qs, d, q),
];

test("k is 10 events per activity per day", () => assert.equal(K_THRESHOLD, 10));

test("a day under k is dropped before any figure; an activity under k starts is only counted", () => {
  const r = buildReport([...day("lp:a", "2026-12-01", { s: 9 }), ...day("lp:b", "2026-12-01", { s: 12, c: 6 })]);
  assert.deepEqual(r.rows.map((x) => x.activityId), ["lp:b"]);
  assert.equal(r.hidden, 1);
  // 9 starts + 0 others = 9 events: below k. Add one hint and the day has 10 events, but still only 9 starts: listed? no.
  const edge = buildReport(day("lp:a", "2026-12-01", { s: 9, h: 1 }));
  assert.equal(edge.rows.length, 0, "ten events but nine starts: under the start floor");
  const ok = buildReport(day("lp:a", "2026-12-01", { s: 10 }));
  assert.equal(ok.rows.length, 1);
});

test("drop-off step is named only with at least k quits, and picks the most common bucket", () => {
  const few = buildReport(day("lp:a", "2026-12-01", { s: 20, q: 9, qs: 5 }));
  assert.equal(few.rows[0].dropOffStep, null);
  const enough = buildReport([...day("lp:a", "2026-12-01", { s: 20, q: 6, qs: 5 }), row("lp:a", "quit", 8, "2026-12-01", 5)]);
  assert.equal(enough.rows[0].dropOffStep, 5);
});

test("rates are clamped to 1 and rounded", () => {
  const r = buildReport(day("lp:a", "2026-12-01", { s: 10, c: 14, q: 12, h: 7 })).rows[0];
  assert.equal(r.completionRate, 1);
  assert.equal(r.quitRate, 1);
  assert.equal(r.hintsPerStart, 0.7);
});

test("sorting: lowest finish rate first by default; others on request; ties by starts", () => {
  const data = [
    ...day("lp:a", "2026-12-01", { s: 20, c: 18, h: 2 }),
    ...day("lp:b", "2026-12-01", { s: 30, c: 9, h: 30, q: 20 }),
    ...day("lp:c", "2026-12-01", { s: 50, c: 9, h: 5, q: 2 }),
  ];
  assert.deepEqual(buildReport(data).rows.map((x) => x.activityId), ["lp:c", "lp:b", "lp:a"]);
  assert.deepEqual(buildReport(data, { sort: "completion-desc" }).rows.map((x) => x.activityId), ["lp:a", "lp:b", "lp:c"]);
  assert.deepEqual(buildReport(data, { sort: "hints-desc" }).rows.map((x) => x.activityId)[0], "lp:b");
  assert.deepEqual(buildReport(data, { sort: "quit-desc" }).rows.map((x) => x.activityId)[0], "lp:b");
  assert.deepEqual(buildReport(data, { sort: "starts-desc" }).rows.map((x) => x.activityId), ["lp:c", "lp:b", "lp:a"]);
});

test("CSV: header, one line per row, LF endings, and formula-looking cells are guarded", () => {
  const report = buildReport(day("lp:a", "2026-12-01", { s: 20, c: 10, h: 4, q: 10, qs: 6 }));
  const lines = reportCsv(report).split("\n");
  assert.equal(lines[0], CSV_COLUMNS.join(","));
  assert.equal(lines[1], "lp:a,Front practice,1,20,10,4,10,0.5,0.2,0.5,6");
  assert.equal(lines[2], "");
  const guarded = reportCsv({ rows: [{ activityId: "=cmd", surface: "x", daysCounted: 1, starts: 1, completes: 1, hints: 0, quits: 0, completionRate: 1, hintsPerStart: 0, quitRate: 0, dropOffStep: null }] });
  assert.ok(guarded.split("\n")[1].startsWith("'=cmd"));
});
