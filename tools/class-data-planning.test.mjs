#!/usr/bin/env node
// Class data planning (access-teacher/predictive/cd-plan*.js, view-cd-planning.js, view-cd-action.js, view-cd-io.js):
// groups against a hand-checked sample class, purpose and minute variants, language supports from the ACCESS roster
// (only when levels exist, never naming or labelling a child), CSV and project-file round trips, the what-if
// arithmetic, and every view rendered in JSDOM for empty, small and full data with no innerHTML anywhere.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { JSDOM } from "jsdom";

const dom = new JSDOM("<!doctype html><body></body>", {
  url: "https://cd.test/access-teacher/predictive/",
});
for (const k of ["window", "document", "Node", "localStorage", "sessionStorage"])
  globalThis[k] = dom.window[k];
// Any assignment to innerHTML / outerHTML / insertAdjacentHTML during a render is a failure.
const htmlWrites = [];
for (const prop of ["innerHTML", "outerHTML"]) {
  const d = Object.getOwnPropertyDescriptor(dom.window.Element.prototype, prop);
  Object.defineProperty(dom.window.Element.prototype, prop, {
    ...d,
    set(v) {
      htmlWrites.push(prop);
      d.set.call(this, v);
    },
  });
}
const iah = dom.window.Element.prototype.insertAdjacentHTML;
dom.window.Element.prototype.insertAdjacentHTML = function (...a) {
  htmlWrites.push("insertAdjacentHTML");
  return iah.apply(this, a);
};

const P = "../access-teacher/predictive/";
const core = await import(`${P}cd-core.js`);
const { sampleData } = await import(`${P}cd-sample.js`);
const { sampleFields } = await import(`${P}cd-store.js`);
const { demoClass } = await import(`${P}demo.js`);
const plan = await import(`${P}cd-plan.js`);
const text = await import(`${P}cd-plan-text.js`);
const files = await import(`${P}cd-plan-files.js`);
const planningView = await import(`${P}view-cd-planning.js`);
const actionView = await import(`${P}view-cd-action.js`);

const fields = sampleFields();
const ROSTER = demoClass();
const ROSTER_NAMES = ROSTER.map((s) => s.name);

function makeCd({ names, purpose, planning = {} } = {}) {
  const { rows, extraRows } = sampleData(names);
  const cd = core.emptyState();
  Object.assign(cd, { rows, extraRows, fields: { ...fields } });
  Object.assign(cd.planning, purpose ? { purpose } : {}, planning);
  return cd;
}
const recordsOf = (cd) => core.buildRecords(cd.rows, cd.fields);
const ctxOf = (cd, students = []) =>
  plan.planContext(cd, core.filtered(cd, recordsOf(cd)), students);
const names = (g) => g.students.map((s) => s.student);

function makeWs(cd, students = []) {
  const ws = {
    cd,
    students,
    saves: 0,
    rerenders: 0,
    announced: [],
    cdRecords: () => recordsOf(ws.cd),
    cdData: () => core.filtered(ws.cd, recordsOf(ws.cd)),
    cdSave: () => ws.saves++,
    rerender: () => ws.rerenders++,
    announce: (m) => ws.announced.push(m),
  };
  return ws;
}
const mount = (node) => {
  document.body.replaceChildren(node);
  return node;
};
const tick = () => new Promise((r) => setTimeout(r, 0));
const button = (root, label) =>
  [...root.querySelectorAll("button")].find((b) => b.textContent === label);

// ---------- groups against hand-checked output ----------
test("sample class: reteach groups match an independent hand calculation", () => {
  const cd = makeCd();
  const ctx = ctxOf(cd);
  // Independent: mean of each student's 16 scores, then the thresholds from the original (target 70).
  const byStudent = new Map();
  for (const r of cd.rows) {
    const k = r["Student Name"];
    byStudent.set(k, [...(byStudent.get(k) || []), r["Score (%)"]]);
  }
  const avg = (n) => byStudent.get(n).reduce((a, b) => a + b, 0) / byStudent.get(n).length;
  const all = [...byStudent.keys()];
  const expected = {
    strategic: all.filter((n) => avg(n) >= 55 && avg(n) < 70).sort(),
    monitor: all.filter((n) => avg(n) >= 70 && avg(n) < 85).sort(),
    extension: all.filter((n) => avg(n) >= 85).sort(),
  };
  assert.deepEqual(
    ctx.groups.map((g) => g.name),
    ["Guided Practice", "Monitor / Grade-Level", "Extension"],
  );
  assert.deepEqual(names(ctx.groups[0]).sort(), expected.strategic);
  assert.deepEqual(names(ctx.groups[1]).sort(), expected.monitor);
  assert.deepEqual(names(ctx.groups[2]).sort(), expected.extension);
  // Hand-pinned: 7 / 7 / 2 students; Farah (85.6) and Lucia (88.3) are the two at or above target + 15.
  assert.deepEqual(
    ctx.groups.map((g) => g.students.length),
    [7, 7, 2],
  );
  assert.deepEqual(names(ctx.groups[2]).sort(), ["Farah", "Lucia"]);
  assert.equal(ctx.priorities[0].standard, "6.GR.A.1 Area");
  assert.equal(Math.round(ctx.priorities[0].belowPct), 56);
  assert.equal(ctx.stats.records, 256);
  assert.equal(ctx.stats.students, 16);
  assert.equal(core.round(ctx.stats.avg, 2), 72.05);
  assert.equal(core.round(ctx.stats.atTarget, 1), 57.0);
  assert.equal(ctx.groups[2].focus, "Extend 6.GR.A.1 Area");
});

test("purposes: every purpose builds its own groups and covers the class", () => {
  const expected = {
    reteach: [7, 7, 2],
    mixed: [4, 4, 4, 4],
    extension: [7, 7, 2],
    intervention: [7, 5, 4],
    peer: [2, 2, 2, 2, 2, 2, 2],
    testprep: [7, 7, 2],
  };
  for (const [purpose, sizes] of Object.entries(expected)) {
    const ctx = ctxOf(makeCd({ purpose }));
    assert.deepEqual(
      ctx.groups.map((g) => g.students.length),
      sizes,
      purpose,
    );
    assert.equal(ctx.purposeLabel, plan.planningPurposeLabel(purpose));
    if (purpose !== "peer")
      assert.equal(new Set(ctx.groups.flatMap(names)).size, 16, `${purpose} covers everyone`);
  }
  // Mixed teams deal students from the top down: Lucia (highest) is on team 1, Amara (lowest) on team 4.
  const mixed = ctxOf(makeCd({ purpose: "mixed" })).groups;
  assert.ok(names(mixed[0]).includes("Lucia") && names(mixed[3]).includes("Amara"));
  // Peer pairs match a student at or below target with one at or above it.
  const peer = ctxOf(makeCd({ purpose: "peer" })).groups;
  assert.deepEqual(names(peer[0]), ["Amara", "Lucia"]);
  assert.equal(plan.planningPurposeLabel("nonsense"), "Targeted Reteach Groups");
  assert.equal(
    plan.normalizePlanning({ purpose: "nonsense", minutes: 9999, cycle: "x", audience: "y" })
      .minutes,
    120,
  );
  assert.equal(plan.normalizePlanning({ purpose: "nonsense" }).purpose, "reteach");
});

test("minutes: the agenda adds up and is clamped to 15 to 120", () => {
  const minutes = (m) => {
    const ctx = ctxOf(makeCd({ planning: { minutes: m } }));
    return ctx.agenda.map((a) => Number.parseInt(a[0], 10));
  };
  for (const m of [45, 60, 90, 120])
    assert.equal(
      minutes(m).reduce((a, b) => a + b, 0),
      m,
      `${m} minutes`,
    );
  assert.deepEqual(minutes(45), [5, 10, 17, 5, 8]);
  assert.equal(
    minutes(500).reduce((a, b) => a + b, 0),
    120,
    "clamped down to 120",
  );
  assert.equal(minutes(1).length, 5, "clamped up to 15, still five steps");
  assert.match(ctxOf(makeCd()).agenda[2][2], /^3 group\(s\) work/);
});

// ---------- language supports ----------
test("language supports: only with roster levels and the switch on, and never a label for a child", () => {
  const cd = makeCd({ names: ROSTER_NAMES });
  const withRoster = ctxOf(cd, ROSTER);
  const levelRows = core.rosterRows(ROSTER).filter((r) => core.finite(r["ACCESS overall level"]));
  assert.ok(levelRows.length >= 8, "the synthetic roster carries overall levels");
  const placed = withRoster.languageClass.reduce((n, l) => n + l.count, 0);
  assert.equal(placed, levelRows.length, "every roster level lands in exactly one band");
  assert.ok(withRoster.groups.some((g) => g.language.length));
  for (const g of withRoster.groups) {
    assert.ok(g.language.reduce((n, l) => n + l.count, 0) <= g.students.length);
    for (const l of g.language) {
      const line = `${l.label} ${l.line}`;
      for (const n of ROSTER_NAMES) assert.ok(!line.includes(n), `language line names ${n}`);
      assert.doesNotMatch(
        line,
        /\b(low|lowest|weak|weakest|struggl\w*|limited|ESOL student|ELL student|beginner)\b/i,
      );
    }
  }
  // Switch off: no language lines anywhere.
  const off = ctxOf(makeCd({ names: ROSTER_NAMES, planning: { includeESOL: false } }), ROSTER);
  assert.ok(off.groups.every((g) => g.language.length === 0));
  assert.deepEqual(off.languageClass, []);
  assert.doesNotMatch(text.buildPlanningStudioText(off), /Language supports/);
  assert.doesNotMatch(text.buildPlanningPrompt(off), /Language supports/);
  // No roster: the switch is on but there are no levels, so nothing is invented.
  const none = ctxOf(makeCd({ names: ROSTER_NAMES }), []);
  assert.ok(none.groups.every((g) => g.language.length === 0));
  assert.doesNotMatch(text.buildPlanningPrompt(none), /Language supports/);
  // A roster with different names joins nothing.
  const strangers = makeCd({ names: ["Pat", "Quinn", "Rae", "Sky", "Tia", "Uma"] });
  assert.ok(ctxOf(strangers, ROSTER).groups.every((g) => g.language.length === 0));
  // The plan text carries the block when levels exist.
  assert.match(text.buildPlanningStudioText(withRoster), /Language supports to pre-plan:/);
  assert.match(text.buildPlanningPrompt(withRoster), /Language supports to pre-plan for the task:/);
});

test("language bands: boundaries and wording for the task", () => {
  const byName = new Map([
    ["a", { "ACCESS overall level": 2.9 }],
    ["b", { "ACCESS overall level": 3 }],
    ["c", { "ACCESS overall level": 4.9 }],
    ["d", { "ACCESS overall level": 5 }],
    ["e", {}],
  ]);
  const bands = plan.languageBands(["a", "b", "c", "d", "e"], byName);
  assert.deepEqual(
    bands.map((b) => [b.id, b.count]),
    [
      ["levels-1-2", 1],
      ["levels-3-4", 2],
      ["levels-5-6", 1],
    ],
  );
  assert.deepEqual(plan.languageBands(["a"], null), []);
  assert.ok(bands.every((b) => /sentence|word|vocabulary/i.test(b.line)));
});

// ---------- text builders ----------
test("text: prompt leaves names out unless asked; family summaries stay about the work", () => {
  const ctx = ctxOf(makeCd());
  const quiet = text.buildPlanningPrompt(ctx);
  const named = text.buildPlanningPrompt(ctx, { names: true });
  for (const n of ["Amara", "Lucia", "Farah"]) {
    assert.ok(!quiet.includes(n));
    assert.ok(named.includes(n));
  }
  assert.match(quiet, /- Guided Practice: 7 student\(s\)\. Focus: 6\.GR\.A\.1 Area\./);
  assert.match(
    quiet,
    /Planning purpose: Targeted Reteach Groups\nTime available: 45 minutes\nProficiency target: 70%/,
  );
  const s = ctx.summaries[0];
  assert.match(
    text.buildStudentFamilySummary(s, "Area", 70, "EN"),
    /^Amara: Strength — working on Area\. Current average: 57%? ?\(?/,
  );
  const es = text.buildStudentFamilySummary(s, "Área", 70, "ES");
  assert.match(es, /^Amara: Fortaleza — está trabajando en Área\./);
  assert.match(es, /\(Reenseñar\)/);
  assert.match(
    text.buildStudentFamilySummary({ ...s, growth: Number.NaN }, "", 70, "EN"),
    /Growth: more data needed/,
  );
  assert.match(
    text.buildAdminBriefText(ctx),
    /^Class data — Admin\/Coach Brief\nRecords analyzed: 256\nStudents: 16\nCurrent average: 72%/,
  );
  assert.match(text.buildActionPlanText(ctx), /Intensive: None\nGuided Practice: Amara, Gabriel/);
  assert.match(text.buildPlanningStudioText(ctx), /Contains student names/);
  assert.match(
    text.buildPlanningStudioText(ctx),
    /Move: Use scaffolded practice and catch misconceptions before independent work\. Check:/,
  );
});

test("what-if: arithmetic against hand-computed numbers and clamping", () => {
  const recs = (scores) =>
    scores.map((score, i) => ({
      id: i,
      student: `s${i}`,
      score,
      standard: "S",
      assessment: "A",
      className: "C",
    }));
  const mk = (scores, target = 70) => {
    const cd = core.emptyState();
    cd.filters.target = target;
    return plan.planContext(cd, recs(scores), []);
  };
  const w = plan.whatIf(mk([60, 70, 80, 90]));
  assert.equal(w.currentAvg, 75);
  assert.equal(w.plus5, 80);
  assert.equal(w.plus10, 85);
  assert.equal(w.newTarget, 75);
  assert.equal(w.changedTargetProf, 50, "80 and 90 reach 75");
  const top = plan.whatIf(mk([98, 98], 98));
  assert.equal(top.plus5, 100);
  assert.equal(top.plus10, 100);
  assert.equal(top.newTarget, 100);
  assert.equal(top.changedTargetProf, 0);
  assert.ok(Number.isNaN(plan.whatIf(mk([])).changedTargetProf));
  assert.ok(Number.isNaN(w.projected), "one assessment window: no projection");
  const sample = plan.whatIf(ctxOf(makeCd()));
  assert.equal(core.round(sample.plus5, 2), 77.05);
  const reach75 = makeCd().rows.filter((r) => r["Score (%)"] >= 75).length;
  assert.equal(
    core.round(sample.changedTargetProf, 1),
    core.round((reach75 / 256) * 100, 1),
    `${reach75} of 256 records reach 75`,
  );
});

test("command cards and action plan data", () => {
  const ctx = ctxOf(makeCd());
  const [priority, signal, load] = plan.commandCards(ctx);
  assert.equal(priority.title, "6.GR.A.1 Area");
  assert.match(signal.title, /projected next average/);
  assert.match(signal.text, /^Moderate confidence\./);
  assert.equal(load.title, "7 student(s) need support", "0 urgent + 7 strategic");
  const empty = plan.commandCards(plan.planContext(core.emptyState(), [], []));
  assert.equal(empty[0].title, "No priority standard yet");
  assert.equal(empty[1].title, "Add another assessment window for prediction");
  const ap = plan.actionPlanData(ctx);
  assert.equal(ap.steps.length, 4);
  assert.match(
    ap.steps[2].text,
    /^0 student\(s\) need intensive reteach, 7 need guided practice, 7 are on track\/monitor, and 2 are ready for extension\./,
  );
  assert.deepEqual(
    ap.groupRows.map((r) => r[1]),
    [0, 7, 7, 2],
  );
});

// ---------- CSV ----------
test("CSV: quotes, commas and line breaks survive a round trip; formulas are defused", () => {
  const data = [
    {
      student: 'O"Brien, Pat',
      className: "Period 1",
      assessment: "Quiz\n1",
      standard: "6.NS.A.1, part 2",
      score: 88.5,
    },
    {
      student: "Ana",
      className: 'He said "hi"',
      assessment: "Line\r\nbreak",
      standard: "General",
      score: 70,
    },
    { student: "=SUM(A1:A9)", className: "@home", assessment: "-1", standard: "+x", score: 12 },
  ];
  const csv = files.buildCSV(data);
  assert.ok(csv.startsWith("﻿Student,Class/Period,Assessment,Standard,Score\n"));
  const rows = files.parseCSV(csv);
  assert.deepEqual(rows[0], files.CSV_HEADERS);
  assert.deepEqual(rows[1], ['O"Brien, Pat', "Period 1", "Quiz\n1", "6.NS.A.1, part 2", "88.5"]);
  assert.deepEqual(rows[2], ["Ana", 'He said "hi"', "Line\r\nbreak", "General", "70"]);
  assert.deepEqual(
    rows[3],
    ["'=SUM(A1:A9)", "'@home", "'-1", "'+x", "12"],
    "formula-looking text gets a leading apostrophe",
  );
  assert.equal(rows.length, 4);
  assert.equal(files.csvEscape('a"b'), '"a""b"');
  assert.equal(files.csvEscape("plain"), "plain");
  assert.equal(files.csvEscape(null), "");
  // Sample class: every record comes back.
  const all = files.parseCSV(files.buildCSV(ctxOf(makeCd()).data));
  assert.equal(all.length, 257);
  assert.deepEqual(files.parseCSV("a,b\n1,2\n"), [
    ["a", "b"],
    ["1", "2"],
  ]);
  assert.deepEqual(files.parseCSV('x,"y\n""z"""'), [["x", 'y\n"z"']]);
});

// ---------- project file ----------
test("project: save, validate and load round trip; bad files are refused", () => {
  const cd = makeCd({
    names: ROSTER_NAMES,
    purpose: "peer",
    planning: { minutes: 60, cycle: "Data Meeting", audience: "family-es" },
  });
  cd.filters.target = 65;
  cd.filters.className = "Period 2";
  cd.advanced.projectionSteps = 3;
  const json = files.projectJSON(cd, "2026-12-01T10:00:00.000Z");
  const obj = JSON.parse(json);
  assert.equal(obj.kind, files.PROJECT_KIND);
  assert.equal(obj.savedAt, "2026-12-01T10:00:00.000Z");
  assert.deepEqual(files.validateProject(obj), []);
  const res = files.readProjectText(json);
  assert.ok(res.ok);
  for (const k of ["rows", "extraRows", "fields", "filters", "advanced", "planning"])
    assert.deepEqual(res.state[k], cd[k], k);
  assert.equal(res.state.analysisRun, false);

  const bad = (v) => files.validateProject(v).length > 0;
  for (const v of [null, undefined, 5, "text", [], [{ rows: [] }]]) assert.ok(bad(v), String(v));
  assert.ok(bad({ kind: "something-else", rows: [] }));
  assert.ok(bad({ kind: files.PROJECT_KIND }), "no rows");
  assert.ok(bad({ kind: files.PROJECT_KIND, rows: ["x"] }), "rows must be objects");
  assert.ok(bad({ kind: files.PROJECT_KIND, rows: [], planning: [] }));
  assert.ok(bad({ kind: files.PROJECT_KIND, version: 99, rows: [] }), "newer version");
  assert.ok(!bad({ kind: files.PROJECT_KIND, rows: Array.from({ length: 5000 }, () => ({})) }));
  const big = { kind: files.PROJECT_KIND, rows: Array.from({ length: 5001 }, () => ({})) };
  assert.match(files.validateProject(big)[0], /5001 rows; the limit is 5000/);
  assert.equal(files.readProjectText("{not json").ok, false);
  assert.equal(files.readProjectText(JSON.stringify(big)).ok, false);
  assert.equal(files.readProjectText(JSON.stringify([])).ok, false);
  assert.equal(files.readProjectText("").ok, false);
});

test("project: values are cleaned on load; the original Data Studio file still opens", () => {
  const evil = JSON.parse(
    '{"kind":"wida-class-data-project","rows":[{"Student Name":"A","Score":"9","__proto__":{"polluted":1},"x":{"y":1},"n":null}],"planning":{"purpose":"zzz","minutes":"9999","includeESOL":"yes"},"filters":{"target":"250","students":[1,"B"]},"advanced":{"projectionSteps":99}}',
  );
  const { ok, state } = files.readProjectText(JSON.stringify(evil));
  assert.ok(ok);
  assert.equal({}.polluted, undefined);
  assert.deepEqual(Object.keys(state.rows[0]).sort(), ["Score", "Student Name", "n", "x"]);
  assert.equal(state.rows[0].x, "", "nested objects are dropped");
  assert.equal(state.planning.purpose, "reteach");
  assert.equal(state.planning.minutes, 120);
  assert.equal(state.planning.includeESOL, true, "non-boolean falls back to the default");
  assert.equal(state.filters.target, 100);
  assert.deepEqual(state.filters.students, ["B"]);
  assert.equal(state.advanced.projectionSteps, 4);
  const legacy = {
    app: "Data Studio Master",
    version: "2.0",
    rawRows: [{ Student: "Z", Score: "80" }],
    fields: { student: "Student", score: "Score" },
    planning: { purpose: "mixed" },
  };
  const r = files.readProjectText(JSON.stringify(legacy));
  assert.ok(r.ok);
  assert.equal(r.state.rows.length, 1);
  assert.equal(r.state.fields.student, "Student");
  assert.equal(r.state.planning.purpose, "mixed");
});

// ---------- HTML reports ----------
test("reports: self-contained, names notice, every value escaped", () => {
  const cd = makeCd({ names: ["<img src=x onerror=alert(1)>", "B&B", "Cy", "Di", "Ed"] });
  const ctx = ctxOf(cd);
  for (const html of [
    files.buildPortableReportHTML(ctx, "NOW"),
    files.buildPlanningReportHTML(ctx, "NOW"),
  ]) {
    assert.match(html, /^<!doctype html>/);
    assert.match(html, /Contains student names/);
    assert.doesNotMatch(html, /<img src=x/);
    assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
    assert.doesNotMatch(html, /<script|https?:\/\//, "no scripts and no network references");
    assert.match(html, /B&amp;B/);
  }
  assert.equal(
    files.escapeHtml(`<a href="x">'&'</a>`),
    "&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;",
  );
  assert.match(files.buildPortableReportHTML(ctx, "NOW"), /Generated NOW\./);
  assert.match(files.overviewTranslation(ctxOf(makeCd())).body, /spread/);
  assert.equal(
    files.overviewTranslation(plan.planContext(core.emptyState(), [], [])).body,
    "No records are currently selected.",
  );
});

// ---------- views ----------
const ALL_VIEWS = [
  ["planning", planningView.renderClassPlanning],
  ["command", planningView.renderClassCommandCenter],
  ["action", actionView.renderClassActionPlan],
  ["cards", actionView.renderClassStudentCards],
  ["whatif", actionView.renderClassWhatIf],
  ["guide", () => actionView.renderClassGuide()],
  ["save", actionView.renderClassSavePanel],
];

test("views render for empty, small and full data without innerHTML", () => {
  const small = makeCd({ names: ["Ana", "Ben"] });
  small.rows = small.rows.filter((r) => r.Assessment === "Unit 1 Check");
  const empty = core.emptyState();
  const cases = [
    ["empty", makeWs(empty)],
    ["small", makeWs(small)],
    ["full", makeWs(makeCd())],
    ["full+roster", makeWs(makeCd({ names: ROSTER_NAMES }), ROSTER)],
  ];
  for (const [label, ws] of cases)
    for (const [name, render] of ALL_VIEWS) {
      if (label === "empty" && name === "save") continue; // only offered once there is data
      const node = render(ws);
      assert.ok(node instanceof dom.window.Node, `${name}/${label} returns a node`);
      mount(node);
      const body = node.textContent;
      if (label === "empty" && ["planning", "action", "cards", "whatif"].includes(name))
        assert.match(body, /No class data yet/);
      if (label !== "empty" && name !== "command" && name !== "guide")
        assert.doesNotMatch(body, /NaN|undefined|\[object/, `${name}/${label} text`);
      assert.ok(
        node.querySelectorAll("button, select, input, textarea").length === 0 ||
          [...node.querySelectorAll("button")].every((b) => b.type === "button"),
      );
    }
  assert.deepEqual(htmlWrites, [], "no innerHTML, outerHTML or insertAdjacentHTML");
  for (const f of [
    "cd-plan.js",
    "cd-plan-groups.js",
    "cd-plan-text.js",
    "cd-plan-files.js",
    "view-cd-planning.js",
    "view-cd-action.js",
    "view-cd-io.js",
  ]) {
    const src = readFileSync(new URL(`${P}${f}`, import.meta.url), "utf8").replace(/\/\/.*$/gm, "");
    assert.doesNotMatch(src, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(/, f);
    assert.ok(src.split("\n").length <= 500, `${f} stays under 500 lines`);
  }
});

test("small data: one assessment window shows the no-trend wording, not a number", () => {
  const small = makeCd({ names: ["Ana", "Ben", "Cy"] });
  small.rows = small.rows.filter((r) => r.Assessment === "Unit 1 Check");
  const ws = makeWs(small);
  assert.match(
    planningView.renderClassCommandCenter(ws).textContent,
    /Add another assessment window for prediction/,
  );
  assert.match(
    actionView.renderClassWhatIf(ws).textContent,
    /Add another assessment window to unlock trend-based prediction/,
  );
  assert.match(
    actionView.renderClassActionPlan(ws).textContent,
    /Prediction needs at least two assessment windows/,
  );
});

test("planning view: control change saves, redraws and keeps focus; language block follows the roster", () => {
  const ws = makeWs(makeCd({ names: ROSTER_NAMES }), ROSTER);
  const root = mount(planningView.renderClassPlanning(ws));
  assert.match(root.textContent, /Language supports to pre-plan/);
  assert.match(root.textContent, /Language support for this task/);
  assert.match(root.textContent, /Contains|Student names are in this page/);
  assert.equal(root.querySelectorAll(".cd-lesson").length, ws.cdData().length ? 3 : 0);
  const sel = root.querySelector("#cd-plan-purpose");
  sel.value = "mixed";
  sel.dispatchEvent(new dom.window.Event("change", { bubbles: true }));
  assert.equal(ws.cd.planning.purpose, "mixed");
  assert.equal(ws.saves, 1);
  assert.equal(root.querySelectorAll(".cd-lesson").length, 4);
  assert.equal(document.activeElement?.id, "cd-plan-purpose", "focus stays on the control");
  assert.match(ws.announced.at(-1), /4 group\(s\)/);
  const mins = root.querySelector("#cd-plan-minutes");
  mins.value = "9999";
  mins.dispatchEvent(new dom.window.Event("change", { bubbles: true }));
  assert.equal(ws.cd.planning.minutes, 120);
  assert.equal(root.querySelector("#cd-plan-minutes").value, "120");
  const esol = root.querySelector("#cd-plan-esol");
  esol.checked = false;
  esol.dispatchEvent(new dom.window.Event("change", { bubbles: true }));
  assert.equal(ws.cd.planning.includeESOL, false);
  assert.doesNotMatch(root.textContent, /Language supports to pre-plan/);
  const fam = root.querySelector("#cd-plan-family");
  fam.checked = false;
  fam.dispatchEvent(new dom.window.Event("change", { bubbles: true }));
  assert.doesNotMatch(root.textContent, /Conference Summaries/);
  // Language rows never put a student's name beside a level.
  esol.checked = true;
  root
    .querySelector("#cd-plan-esol")
    .dispatchEvent(new dom.window.Event("change", { bubbles: true }));
  const rootAgain = document.body.firstChild;
  for (const li of rootAgain.querySelectorAll(".cd-lang-list li"))
    for (const n of ROSTER_NAMES) assert.ok(!li.textContent.includes(n));
});

test("planning view: no roster shows the plain explanation and no language row", () => {
  const root = mount(planningView.renderClassPlanning(makeWs(makeCd({ names: ROSTER_NAMES }), [])));
  assert.match(root.textContent, /No ACCESS overall levels were found/);
  assert.doesNotMatch(root.textContent, /Language support for this task/);
  const prompt = root.querySelector("#cd-plan-prompt").value;
  for (const n of ROSTER_NAMES) assert.ok(!prompt.includes(n));
  const names = root.querySelector("#cd-plan-names");
  names.checked = true;
  names.dispatchEvent(new dom.window.Event("change", { bubbles: true }));
  assert.ok(document.body.firstChild.querySelector("#cd-plan-prompt").value.includes("Amara"));
  assert.match(document.body.firstChild.textContent, /The prompt now contains student names/);
});

// ---------- copy and download ----------
function stubClipboard(impl) {
  Object.defineProperty(globalThis.navigator, "clipboard", {
    value: { writeText: impl },
    configurable: true,
  });
}
test("copy: success announces; failure shows the selected fallback text", async () => {
  const ws = makeWs(makeCd());
  const copied = [];
  stubClipboard(async (t) => copied.push(t));
  const root = mount(planningView.renderClassPlanning(ws));
  button(root, "Copy planning summary").click();
  await tick();
  assert.match(copied[0], /^Class data — Planning Studio/);
  assert.ok(ws.announced.includes("Planning summary copied."));
  assert.equal(root.querySelector(".cd-status").textContent, "Planning summary copied.");
  stubClipboard(async () => {
    throw new Error("denied");
  });
  button(root, "Copy AI prompt").click();
  await tick();
  assert.match(
    root.querySelector(".cd-prompt-card .cd-status").textContent,
    /Copy did not work automatically/,
  );
  assert.equal(document.activeElement.id, "cd-plan-prompt", "the visible prompt box is selected");
  const copyFam = button(root, "Copy summaries");
  copyFam.click();
  await tick();
  const fb = root.querySelector(".cd-fallback:not([hidden]) textarea");
  assert.ok(fb && fb.value.includes("Amara: Strength"));
  Object.defineProperty(globalThis.navigator, "clipboard", {
    value: undefined,
    configurable: true,
  });
});

test("downloads: report, CSV and project file come from Blobs, with names; project loads back through the picker", async () => {
  const ws = makeWs(makeCd());
  const saved = [];
  const realCreate = URL.createObjectURL;
  URL.createObjectURL = (blob) => (saved.push({ blob }), "blob:test");
  const realClick = dom.window.HTMLAnchorElement.prototype.click;
  dom.window.HTMLAnchorElement.prototype.click = function () {
    saved.at(-1).name = this.download;
  };
  try {
    const root = mount(actionView.renderClassActionPlan(ws));
    for (const label of ["Export report", "Export CSV", "Copy summary"])
      button(root, label)?.click();
    await tick();
    const get = (re) => saved.find((s) => re.test(s.name));
    assert.ok(get(/^class-data-report\.html$/));
    assert.match(await get(/report/).blob.text(), /Contains student names/);
    const csv = await get(/\.csv$/).blob.text();
    assert.equal(files.parseCSV(csv).length, 257);
    assert.ok(!get(/project-.*\.json$/), "project files are saved from the importer, not here");
    assert.equal(button(root, "Save project file"), undefined);
    assert.match(root.textContent, /save a project file under Import \/ manage class data/);
    assert.match(root.textContent, /Student names are in this page/);
  } finally {
    URL.createObjectURL = realCreate;
    dom.window.HTMLAnchorElement.prototype.click = realClick;
  }
});

test("student cards and what-if show the numbers the logic computes", () => {
  const ws = makeWs(makeCd());
  const cards = mount(actionView.renderClassStudentCards(ws));
  assert.equal(cards.querySelectorAll(".cd-student-card").length, 16);
  const amara = [...cards.querySelectorAll(".cd-student-card")].find(
    (c) => c.querySelector("h3").textContent === "Amara",
  );
  assert.match(amara.textContent, /Reteach · 57%/);
  assert.match(amara.textContent, /Growth: 17\.3 pts/);
  assert.equal(amara.querySelector("meter").getAttribute("max"), "100");
  const wi = mount(actionView.renderClassWhatIf(ws));
  assert.match(wi.textContent, /from 72% to 77%/);
  assert.match(wi.textContent, /If target rises to 75%/);
  assert.match(wi.textContent, /The trend-based projection is 85%/);
});

test("shell setter: ws.cdSet replaces ws.cd, and the views keep reading the new object", async () => {
  const ws = makeWs(makeCd());
  const MERGED = ["fields", "filters", "advanced", "planning"];
  ws.cdSet = (patch, { render = true } = {}) => {
    const next = { ...ws.cd };
    for (const [k, v] of Object.entries(patch))
      next[k] = MERGED.includes(k) ? { ...ws.cd[k], ...v } : v;
    ws.cd = next;
    ws.cdSave();
    if (render) ws.rerender();
    return true;
  };
  const before = ws.cd;
  const root = mount(planningView.renderClassPlanning(ws));
  const sel = root.querySelector("#cd-plan-purpose");
  sel.value = "testprep";
  sel.dispatchEvent(new dom.window.Event("change", { bubbles: true }));
  assert.notEqual(ws.cd, before, "the workspace replaced its class data object");
  assert.equal(ws.cd.planning.purpose, "testprep");
  assert.equal(root.querySelectorAll(".cd-lesson").length, 3);
  assert.equal(ws.rerenders, 0, "a control change redraws only this view");
  const action = mount(actionView.renderClassActionPlan(ws));
  assert.match(
    action.textContent,
    /Reteach|Extension|Guided/,
    "the Action plan reads the replaced object",
  );
  assert.equal(ws.cd.planning.purpose, "testprep");
});
