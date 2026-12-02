#!/usr/bin/env node
// Class data destination shell (access-teacher/predictive/cd-ws.js, cd-ui.js, cd-import.js, view-classdata.js,
// view-cd-groups.js, view-cd-data.js): per-mode storage, backup coverage, the importer's mapping counts, the roster and
// supplemental joins, and every shell view rendered in JSDOM for empty, small and full data. No innerHTML anywhere.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { JSDOM } from "jsdom";

const dom = new JSDOM("<!doctype html><body></body>", {
  url: "https://lab.test/access-teacher/predictive/",
});
for (const k of ["window", "document", "Node", "localStorage", "sessionStorage"])
  globalThis[k] = dom.window[k];

const P = "../access-teacher/predictive/";
const core = await import(`${P}cd-core.js`);
const store = await import(`${P}cd-store.js`);
const sample = await import(`${P}cd-sample.js`);
const imp = await import(`${P}cd-import.js`);
const { installClassData } = await import(`${P}cd-ws.js`);
const { KEYS, BACKUP_KEYS, makeBackup, restoreBackup, clearAllLocalData, read, write } =
  await import(`${P}store.js`);
const { demoClass } = await import(`${P}demo.js`);
const views = await import(`${P}view-classdata.js`);
const { renderClassDataManager } = await import(`${P}view-cd-data.js`);

const FILES = [
  "cd-ws.js",
  "cd-ui.js",
  "cd-import.js",
  "cd-tabs.js",
  "view-classdata.js",
  "view-cd-groups.js",
  "view-cd-data.js",
  "view-cd-data-parts.js",
];

function makeWs(mode, students = []) {
  const ws = {
    mode,
    students,
    sub: {},
    tab: "cd-overview",
    announced: [],
    renders: 0,
    announce: (m) => ws.announced.push(m),
    rerender: () => ws.renders++,
    go: (t) => (ws.tab = t),
  };
  installClassData(ws);
  return ws;
}
const reset = () => localStorage.clear();
const text = (node) => node.textContent.replace(/\s+/g, " ").trim();
const find = (root, sel) => (root.matches(sel) ? root : root.querySelector(sel));
const click = (root, sel) => {
  const el = find(root, sel);
  assert.ok(el, `missing ${sel}`);
  el.click();
};

test("class data is stored per mode and the modes never see each other's rows", () => {
  reset();
  const st = core.emptyState();
  st.rows = [{ "Student Name": "Ana", "Score (%)": "80" }];
  st.fields = store.sampleFields();
  assert.equal(store.saveClassData("real", st), true);
  assert.equal(store.loadClassData("real").rows.length, 1);
  const demo = store.loadClassData("demo", { sampleNames: ["A", "B", "C"] });
  assert.equal(demo.sample, true);
  assert.equal(demo.rows.length, 3 * 4 * 4, "demo seeds the sample for the names it is given");
  assert.ok(demo.rows.every((r) => ["A", "B", "C"].includes(r["Student Name"])));
  assert.equal(store.loadClassData("real").rows[0]["Student Name"], "Ana");
  assert.ok(
    read(KEYS.classData, null) && read(KEYS.classDataDemo, null) === null,
    "demo is written only when asked",
  );
});

test("more than MAX_ROWS rows are refused, in the store and through ws.cdSave", () => {
  reset();
  const st = core.emptyState();
  st.rows = Array.from({ length: store.MAX_ROWS + 1 }, (_, i) => ({
    "Student Name": `S${i}`,
    "Score (%)": "1",
  }));
  assert.equal(store.saveClassData("real", st), false);
  assert.equal(read(KEYS.classData, null), null);
  const ws = makeWs("real");
  ws.cd.rows = st.rows;
  assert.equal(ws.cdSave(), false);
  assert.match(ws.announced.at(-1), /limited to 5,000 rows/);
});

test("backup, restore and delete-everything cover both class data stores", () => {
  reset();
  assert.ok(BACKUP_KEYS.includes(KEYS.classData) && BACKUP_KEYS.includes(KEYS.classDataDemo));
  write(KEYS.classData, { rows: [{ a: 1 }] });
  write(KEYS.classDataDemo, { rows: [{ a: 2 }] });
  const backup = makeBackup();
  assert.deepEqual(Object.keys(backup.keys).sort(), [KEYS.classData, KEYS.classDataDemo].sort());
  assert.equal(clearAllLocalData(), 2);
  assert.equal(read(KEYS.classData, null), null);
  assert.equal(read(KEYS.classDataDemo, null), null);
  assert.deepEqual(restoreBackup(backup), { ok: true, restored: 2 });
  assert.equal(read(KEYS.classData).rows[0].a, 1);
  assert.equal(read(KEYS.classDataDemo).rows[0].a, 2);
});

test("workspace API: memoised records, merged patches, sample load and clear per mode", () => {
  reset();
  const students = demoClass();
  const demo = makeWs("demo", students);
  assert.equal(
    demo.cd.rows.length,
    students.length * 16,
    "sample class uses the demo students' names",
  );
  const a = demo.cdRecords();
  assert.equal(demo.cdRecords(), a, "records are memoised");
  demo.cdSet({ filters: { target: 80 } });
  assert.equal(demo.cd.filters.target, 80);
  assert.equal(demo.cd.filters.className, "All", "filters merge instead of replacing");
  assert.equal(demo.cdRecords(), a, "a filter change does not rebuild records");
  demo.cdSet({ fields: { score: "" } });
  assert.notEqual(demo.cdRecords(), a, "a mapping change rebuilds them");
  assert.equal(demo.cdRecords().length, 0);

  const real = makeWs("real");
  assert.equal(real.cdRecords().length, 0);
  real.cdLoadSample();
  assert.equal(real.cdRecords().length, 256);
  assert.equal(read(KEYS.classData).rows.length, 256);
  assert.equal(makeWs("real").cdRecords().length, 256, "reload keeps it");
  real.cdClear();
  assert.equal(real.cdRecords().length, 0);
  assert.equal(makeWs("real").cdRecords().length, 0);
  demo.cdClear();
  assert.equal(
    demo.cdRecords().length,
    students.length * 16,
    "clearing the sample class puts the sample back",
  );
  assert.ok(real.announced.some((m) => /removed/i.test(m)));
});

test("diagnose counts usable and skipped rows and says why", () => {
  const rows = [
    { N: "Ana", S: "90", T: "A" },
    { N: "Ben", S: "55%", T: "A" },
    { N: "", S: "70", T: "A" },
    { N: "Cy", S: "absent", T: "B" },
    { N: "Di", S: "", T: "B" },
    { N: "Ed", S: "130", T: "B" },
  ];
  const d = imp.diagnose(rows, {
    student: "N",
    score: "S",
    standard: "T",
    assessment: "",
    className: "",
    date: "",
  });
  assert.equal(d.total, 6);
  assert.equal(d.usable, 3);
  assert.equal(d.skipped, 3);
  assert.equal(d.outOfRange, 1);
  assert.equal(d.preview.length, 3);
  assert.deepEqual(d.reasons.map((r) => r.count).sort(), [1, 2]);
  assert.ok(d.reasons.some((r) => /blank or not a number/.test(r.reason)));
  assert.equal(imp.diagnose(rows, { student: "", score: "S" }).usable, 0);
  assert.match(
    imp.diagnose(rows, { student: "N", score: "" }).reasons[0].reason,
    /No Score column/,
  );
  assert.equal(
    imp.diagnose(
      Array.from({ length: 9 }, (_, i) => ({ N: `S${i}`, S: "1" })),
      { student: "N", score: "S" },
    ).preview.length,
    5,
  );
});

test("roster and supplemental joins report matched counts and the unmatched names", () => {
  const students = demoClass();
  const names = students.map((s) => s.name);
  const records = core.buildRecords(
    sample.sampleData(sample.SAMPLE_NAMES).rows,
    store.sampleFields(),
  );
  const rm = imp.rosterMatch(records, students);
  const expected = sample.SAMPLE_NAMES.filter((n) =>
    names.map((x) => x.toLowerCase()).includes(n.toLowerCase()),
  );
  assert.equal(rm.total, 16);
  assert.equal(rm.matched, expected.length);
  assert.equal(rm.unmatched.length, 16 - expected.length);
  assert.ok(rm.unmatched.every((n) => !names.includes(n)));
  assert.equal(imp.rosterMatch(records, []).rosterSize, 0);
  const extra = sample.sampleData(sample.SAMPLE_NAMES.slice(0, 10)).extraRows;
  const em = imp.extraMatch(records, extra, "Student Name");
  assert.equal(em.matched, 10);
  assert.equal(em.unmatched.length, 6);
});

test("importer: paste, mapping with live counts, use the data, and a two-step clear", () => {
  reset();
  const ws = makeWs("real");
  let view = renderClassDataManager(ws);
  assert.ok(
    view.querySelector("#cd-main-file") &&
      view.querySelector("#cd-paste") &&
      view.querySelector("#cd-supp-file"),
  );
  assert.match(text(view), /Scores stay on this device\. Nothing is uploaded\./);
  assert.match(
    text(view),
    /No ACCESS scores are loaded|matched to your ACCESS roster|Once class data is loaded/,
  );

  const csv = "Name,Grade,Std\nAna,90,Area\nBen,absent,Area\n,70,Volume\nCy,55,Volume\n";
  view.querySelector("#cd-paste").value = csv;
  view.querySelector("#cd-paste").dispatchEvent(new dom.window.Event("input"));
  view
    .querySelectorAll("button")
    .forEach((b) => b.textContent === "Read pasted cells" && b.click());
  assert.ok(ws.sub.cdm.pending, "pasted cells wait for a check");
  assert.equal(ws.cdRecords().length, 0, "nothing is loaded before the teacher says so");
  view = renderClassDataManager(ws);
  const counts = text(view.querySelector("[data-cd-counts]"));
  assert.match(counts, /2 of 4 rows can be used; 2 will be skipped/);
  assert.match(counts, /1 row: The student name is blank/);
  assert.match(counts, /blank or not a number/);
  assert.equal(
    view.querySelector("#cd-pmap-student").value,
    "Name",
    "columns are guessed from their names",
  );
  assert.equal(view.querySelector("#cd-pmap-score").value, "Grade");
  assert.equal(
    view.querySelectorAll('[data-cd-card="cd-pending"] tbody tr').length,
    2,
    "preview rows",
  );

  const sel = view.querySelector("#cd-pmap-standard");
  sel.value = "Std";
  sel.dispatchEvent(new dom.window.Event("change"));
  assert.equal(ws.sub.cdm.pending.fields.standard, "Std");
  view = renderClassDataManager(ws);
  click(view, "#cd-use-file");
  assert.equal(ws.cdRecords().length, 2);
  assert.equal(ws.cd.sample, false);
  assert.equal(makeWs("real").cdRecords().length, 2, "saved");
  assert.ok(ws.announced.some((m) => /Loaded 2 score records/.test(m)));

  view = renderClassDataManager(ws);
  click(view, "#cd-clear-btn");
  view = renderClassDataManager(ws);
  const confirm = view.querySelector("[data-cd-confirm]");
  assert.ok(confirm, "an in-page confirmation, not a browser dialog");
  assert.match(text(confirm), /cannot be undone/);
  assert.equal(ws.cdRecords().length, 2, "nothing is deleted until the second step");
  click(view, "[data-cd-no]");
  assert.equal(ws.sub.cdm.confirm, null);
  assert.equal(ws.cdRecords().length, 2);
  click(view, "#cd-clear-btn");
  view = renderClassDataManager(ws);
  click(view, "[data-cd-yes]");
  assert.equal(ws.cdRecords().length, 0);
});

test("importer refuses a pasted file over the row limit and says so", () => {
  reset();
  const ws = makeWs("real");
  const head = "Name,Score\n";
  const body = Array.from({ length: store.MAX_ROWS + 2 }, (_, i) => `S${i},50`).join("\n");
  const view = renderClassDataManager(ws);
  view.querySelector("#cd-paste").value = head + body;
  view.querySelector("#cd-paste").dispatchEvent(new dom.window.Event("input"));
  view
    .querySelectorAll("button")
    .forEach((b) => b.textContent === "Read pasted cells" && b.click());
  assert.equal(ws.sub.cdm.pending, null);
  assert.match(ws.announced.at(-1), /keeps up to 5,000 rows/);
  assert.match(text(renderClassDataManager(ws)), /keeps up to 5,000 rows/);
});

const NO_HTML = /innerHTML|insertAdjacentHTML|outerHTML|document\.write/;
test("shell views render empty, small and full data without innerHTML", () => {
  reset();
  const empty = makeWs("real");
  for (const fn of [
    views.renderClassOverview,
    views.renderClassTrends,
    views.renderClassPatterns,
    views.renderClassGroups,
  ]) {
    const v = fn(empty);
    assert.ok(find(v, "[data-cd-empty]"), "empty state");
    assert.match(text(v), /What to bring/);
    assert.ok(find(v, "[data-cd-go-import]") && find(v, "[data-cd-sample]"));
  }
  click(views.renderClassOverview(empty), "[data-cd-go-import]");
  assert.equal(empty.tab, "cd-data");

  const small = makeWs("real");
  small.cdSet(
    {
      rows: [
        { N: "Ana", S: "92", T: "Area", A: "Unit 1", C: "P1" },
        { N: "Ben", S: "48", T: "Area", A: "Unit 1", C: "P1" },
        { N: "Ben", S: "58", T: "Area", A: "Unit 2", C: "P1" },
        { N: "Cy", S: "71", T: "Volume", A: "Unit 2", C: "P2" },
      ],
      fields: {
        student: "N",
        score: "S",
        standard: "T",
        assessment: "A",
        className: "C",
        date: "",
      },
    },
    { render: false },
  );
  const full = makeWs("real");
  full.cdLoadSample();
  for (const ws of [small, full]) {
    for (const fn of [
      views.renderClassOverview,
      views.renderClassTrends,
      views.renderClassPatterns,
      views.renderClassGroups,
    ]) {
      const v = fn(ws);
      assert.ok(text(v).length > 100, fn.name);
      assert.ok(v.querySelector("#cd-f-className") || fn === views.renderClassGroups, fn.name);
    }
  }

  const heat = views.renderClassPatterns(full);
  const cells = [...heat.querySelectorAll("td.cd-heat")];
  assert.equal(cells.length, 16 * 4, "students x standards");
  const bands = ["Urgent", "Reteach", "On track", "Extension", "Missing"];
  for (const td of cells) {
    assert.ok(td.dataset.band);
    assert.match(td.textContent, /^(\d+%|—)/, "number first");
    assert.ok(
      bands.some((b) => td.textContent.endsWith(b === "Missing" ? "Missing" : b)),
      `band word in cell: ${td.textContent}`,
    );
  }
  assert.ok(
    heat.querySelector("caption") && heat.querySelectorAll('th[scope="row"]').length === 16,
  );
  assert.ok(new Set(cells.map((c) => c.dataset.band)).size >= 3, "sample spans several bands");
  assert.ok(heat.querySelector(".cd-legend"));

  const groups = views.renderClassGroups(full);
  assert.equal(groups.querySelectorAll("[data-group]").length, 4);
  assert.match(text(groups), /Intensive Reteach/);
  assert.match(text(groups), /Guided Practice/);
  assert.match(text(groups), /On Track \/ Monitor/);
  assert.match(text(groups), /Extension/);
  assert.match(
    text(groups),
    /Reteach the prerequisite skill|Use guided practice|Continue grade-level|Offer extension/,
  );

  const over = views.renderClassOverview(small);
  assert.match(text(over), /The class average is currently below the target/);
  assert.equal(over.querySelectorAll("[data-kpi]").length, 4);
  const trends = views.renderClassTrends(small);
  assert.ok(trends.querySelector("svg") || /trend/i.test(text(trends)));
  assert.ok(trends.querySelector("table"));

  for (const f of FILES)
    assert.doesNotMatch(readFileSync(new URL(`${P}${f}`, import.meta.url), "utf8"), NO_HTML, f);
  for (const f of FILES)
    assert.doesNotMatch(
      readFileSync(new URL(`${P}${f}`, import.meta.url), "utf8"),
      /\b(?:window\.)?(?:confirm|alert)\(/,
      f,
    );
});

test("filters: select none shows the no-match note and select all brings everything back", () => {
  reset();
  const ws = makeWs("real");
  ws.cdLoadSample();
  let v = views.renderClassOverview(ws);
  click(v, "#cd-f-students-none");
  assert.deepEqual(ws.cd.filters.students, []);
  v = views.renderClassOverview(ws);
  assert.ok(v.querySelector("[data-cd-nomatch]"));
  click(v, "#cd-f-students-all");
  assert.equal(ws.cd.filters.students, null);
  assert.equal(views.renderClassOverview(ws).querySelectorAll("[data-kpi]").length, 4);
  ws.cdSet({ filters: { className: "Period 1" } }, { render: false });
  const n1 = ws.cdData().length;
  assert.ok(n1 > 0 && n1 < ws.cdRecords().length);
  ws.cdSet({ filters: { className: "Gone" } }, { render: false });
  assert.equal(ws.cdData().length, ws.cdRecords().length, "a stale saved class falls back to All");
});

test("project file: the importer's save and load round-trip through B's helpers, and bad files are refused", async () => {
  reset();
  const { projectJSON, readProjectText } = await import(`${P}cd-plan-files.js`);
  const ws = makeWs("real");
  ws.cdLoadSample();
  const res = readProjectText(projectJSON(ws.cd));
  assert.equal(res.ok, true);
  assert.equal(res.state.rows.length, 256);
  const other = makeWs("demo", demoClass());
  other.cdSet({ ...res.state, sample: false }, { render: false });
  assert.equal(other.cdRecords().length, 256);
  assert.equal(readProjectText("{not json").ok, false);
  assert.equal(readProjectText(JSON.stringify({ kind: "something-else", rows: [] })).ok, false);
});

test("score inference prefers the percent column when the score column is a 0–10 value", async () => {
  const { inferFields } = await import("../access-teacher/predictive/cd-core.js");
  const rows = [
    { Student: "A", Score: "7.1", Percent: "71" },
    { Student: "B", Score: "5.5", Percent: "55" },
  ];
  assert.equal(inferFields(["Student", "Score", "Percent"], rows).score, "Percent");
  assert.equal(
    inferFields(["Student", "Score", "Percent"]).score,
    "Score",
    "no rows: names alone decide",
  );
  const wide = [{ Student: "A", Score: "88", Percent: "88" }];
  assert.equal(inferFields(["Student", "Score", "Percent"], wide).score, "Score");
});
