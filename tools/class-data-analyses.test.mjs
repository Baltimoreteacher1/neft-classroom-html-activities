#!/usr/bin/env node
// Class data analyses (access-teacher/predictive/cd-*.js, view-cd-analyses.js): the core maths against hand-computed
// answers, the twelve analyses on the sample class and on edge cases, the ACCESS roster joining in as subgroup and
// correlation fields, the charts, and the view rendered in JSDOM (empty, small, full). Pins: no analysis throws on
// thin data, a missing second measure gives a reason and a next step, names join case-insensitively, and nothing is
// written with innerHTML.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { JSDOM } from "jsdom";

const dom = new JSDOM("<!doctype html><body></body>", {
  url: "https://class-data.test/access-teacher/predictive/",
});
for (const k of ["window", "document", "Node", "localStorage", "sessionStorage"])
  globalThis[k] = dom.window[k];

// Any HTML-string write is a failure: record it so the render tests can assert none happened.
const htmlWrites = [];
const proto = dom.window.Element.prototype;
const innerDesc = Object.getOwnPropertyDescriptor(proto, "innerHTML");
Object.defineProperty(proto, "innerHTML", {
  get() {
    return innerDesc.get.call(this);
  },
  set(v) {
    htmlWrites.push(`innerHTML:${String(v).slice(0, 40)}`);
    innerDesc.set.call(this, v);
  },
});
const insertAdj = proto.insertAdjacentHTML;
proto.insertAdjacentHTML = function (...a) {
  htmlWrites.push("insertAdjacentHTML");
  return insertAdj.apply(this, a);
};

const C = await import("../access-teacher/predictive/cd-core.js");
const A = await import("../access-teacher/predictive/cd-analyses.js");
const G = await import("../access-teacher/predictive/cd-charts.js");
const { sampleData } = await import("../access-teacher/predictive/cd-sample.js");
const { demoClass, SAMPLE_NAMES } = await import("../access-teacher/predictive/demo.js");
const { renderClassAnalyses } = await import("../access-teacher/predictive/view-cd-analyses.js");

const approx = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} vs ${b}`);
const FIELDS = {
  student: "Student Name",
  score: "Score (%)",
  standard: "Standard",
  assessment: "Assessment",
  className: "Class/Period",
  date: "",
};
const rec = (student, score, assessment = "Quiz 1", standard = "S1", className = "Period 1") => ({
  student,
  score,
  assessment,
  standard,
  className,
});
const stateWith = (extra = {}) => ({ ...C.emptyState(), ...extra });

function sampleState() {
  const { rows, extraRows } = sampleData(SAMPLE_NAMES);
  const st = stateWith({ rows, extraRows, fields: FIELDS });
  st.advanced.corrField = "Attendance (%)";
  return st;
}
const sampleRecords = (st) => C.buildRecords(st.rows, st.fields);
const ctxFor = (st, records, students = []) => ({
  target: st.filters.target,
  rawCount: st.rows.length,
  recordCount: records.length,
  state: st,
  students,
});

test("core: mean, median, quantile and sd against hand-computed values", () => {
  const v = [2, 4, 4, 4, 5, 5, 7, 9];
  approx(C.mean(v), 5);
  approx(C.median(v), 4.5);
  approx(C.sd(v), Math.sqrt(32 / 7));
  approx(C.quantile([1, 2, 3, 4, 5], 0.25), 2);
  approx(C.quantile([1, 2, 3, 4], 0.5), 2.5);
  approx(C.quantile([1, 2, 3, 4], 0.75), 3.25);
  assert.ok(Number.isNaN(C.mean([])));
  assert.equal(C.sd([5]), 0);
  assert.equal(C.toNumber("85%"), 85);
  assert.ok(Number.isNaN(C.toNumber("")));
});

test("core: regression recovers a known line; pearson is 1, -1 and NaN with fewer than 3 pairs", () => {
  const line = [1, 2, 3, 4].map((x) => ({ x, y: 2 * x + 1 }));
  const reg = C.linearRegression(line);
  approx(reg.slope, 2);
  approx(reg.intercept, 1);
  approx(reg.r2, 1);
  approx(reg.predict(5), 11);
  assert.equal(C.linearRegression([{ x: 1, y: 1 }]), null);
  assert.equal(
    C.linearRegression([
      { x: 2, y: 1 },
      { x: 2, y: 5 },
    ]),
    null,
    "no spread in x",
  );
  approx(C.pearson([1, 2, 3, 4], [3, 5, 7, 9]).r, 1);
  approx(C.pearson([1, 2, 3, 4], [9, 7, 5, 3]).r, -1);
  const thin = C.pearson([1, 2], [3, 5]);
  assert.ok(Number.isNaN(thin.r));
  assert.equal(thin.n, 2);
});

test("analyses: descriptive matches hand-computed numbers and says clustered or uneven", () => {
  const data = [60, 70, 80, 90].map((s, i) => rec(`S${i}`, s));
  const r = A.analyze("descriptive", data, { target: 70 });
  assert.equal(r.ok, true);
  approx(r.mean, 75);
  approx(r.median, 75);
  approx(r.q1, 67.5);
  approx(r.q3, 82.5);
  approx(r.iqr, 15);
  assert.equal(r.below, 1);
  assert.match(
    r.meaning,
    /The middle score is 75%\. 1 selected score records are below the 70% target\./,
  );
  assert.match(r.meaning, /fairly clustered/);
  const wide = A.analyze(
    "descriptive",
    [20, 50, 80, 100].map((s, i) => rec(`S${i}`, s)),
    { target: 70 },
  );
  assert.match(wide.meaning, /fairly uneven, so grouping is likely useful/);
});

test("analyses: prediction on a known trend, and null-safe with one assessment or no data", () => {
  const data = [];
  [60, 70, 80].forEach((score, i) => {
    for (const s of ["A", "B"]) data.push(rec(s, score, `Unit ${i + 1}`));
  });
  const p = A.predictionAnalysis(data, { steps: 1 });
  approx(p.reg.slope, 10);
  approx(p.projected, 90);
  assert.equal(p.confidence, "Cautious");
  assert.deepEqual(p.labels.at(-1), "Projected +1");
  assert.equal(p.projectedSeries.at(-1), 90);
  assert.equal(p.actual.at(-1), null);
  const four = [...data, rec("A", 90, "Unit 4"), rec("B", 90, "Unit 4")];
  assert.equal(A.predictionAnalysis(four).confidence, "Moderate");
  assert.equal(A.predictionAnalysis(data, { steps: 9 }).steps, 4, "steps clamp to 1-4");
  approx(A.predictionAnalysis(data, { steps: 4 }).projected, 100, 1e-9);

  const one = A.analyze("prediction", [rec("A", 70), rec("B", 80)], { target: 70 });
  assert.equal(one.ok, false);
  assert.match(one.reason, /at least two assessment windows/);
  assert.ok(one.next);
  assert.equal(A.predictionAnalysis([]).reg, null);
  assert.equal(A.analyze("prediction", [], { target: 70 }).ok, false);
});

test("analyses: the sample class runs all 12 analyses without throwing, each with a meaning or a reason", () => {
  const st = sampleState();
  const records = sampleRecords(st);
  const students = demoClass();
  const ctx = ctxFor(st, records, students);
  assert.equal(A.ANALYSES.length, 12);
  assert.deepEqual(
    A.ANALYSES.map((a) => a.id),
    [
      "descriptive",
      "distribution",
      "standardPriority",
      "growth",
      "prediction",
      "correlation",
      "subgroup",
      "outliers",
      "consistency",
      "intervention",
      "equity",
      "reliability",
    ],
  );
  assert.deepEqual(A.RECOMMENDED, [
    "descriptive",
    "distribution",
    "standardPriority",
    "growth",
    "prediction",
    "intervention",
    "reliability",
  ]);
  for (const a of A.ANALYSES) {
    assert.ok(A.HELP[a.id]?.body, `help for ${a.id}`);
    const r = A.analyze(a.id, records, ctx);
    assert.equal(r.id, a.id);
    assert.equal(r.title, a.title);
    assert.equal(r.ok, true, `${a.id} should run on the sample class: ${r.reason}`);
    assert.ok(r.meaning && r.meaning.length > 20, `${a.id} meaning`);
  }
  const std = A.analyze("standardPriority", records, ctx);
  assert.equal(std.rows.length, 4, "the sample has four standards");
  const groups = A.analyze("intervention", records, ctx).groups;
  assert.equal(
    groups.reduce((n, g) => n + g.students.length, 0),
    SAMPLE_NAMES.length,
    "every student is in exactly one group",
  );
  const rel = A.analyze("reliability", records, ctx);
  assert.equal(
    rel.checks.every((c) => c.good),
    true,
  );
});

test("analyses: thin data gives a reason and a next step, never a throw", () => {
  const one = [rec("Solo", 55)];
  for (const a of A.ANALYSES) {
    const r = A.analyze(a.id, one, { target: 70, state: stateWith(), students: [] });
    assert.equal(typeof r.ok, "boolean", a.id);
    if (!r.ok) assert.ok(r.reason && r.next, `${a.id} states why and what next`);
  }
  const empty = A.analyze("descriptive", [], { target: 70 });
  assert.equal(empty.ok, false);
  assert.match(empty.reason, /No score records/);
  assert.equal(A.analyze("reliability", [], { target: 70, rawCount: 3, recordCount: 0 }).ok, true);
  assert.equal(A.analyze("nope", one, {}).ok, false);
  assert.equal(
    A.analyze("outliers", [rec("A", 50), rec("B", 90)], { target: 70 }).ok,
    false,
    "outliers needs 3 students",
  );
});

test("analyses: correlation joins by name regardless of case and spacing", () => {
  const data = [
    ["Ana", 50],
    ["ben", 60],
    ["Cy Lee", 70],
    ["Dee", 80],
  ].map(([n, s]) => rec(n, s));
  const st = stateWith({
    extraRows: [
      { "Student Name": " ANA ", Attendance: 80 },
      { "Student Name": "Ben", Attendance: 85 },
      { "Student Name": "cy  lee", Attendance: 90 },
      { "Student Name": "DEE", Attendance: 95 },
    ],
  });
  const corr = A.correlationAnalysis(data, st, []);
  assert.equal(corr.field, "Attendance");
  assert.equal(corr.n, 4);
  approx(corr.r, 1);
  const r = A.analyze("correlation", data, { target: 70, state: st, students: [] });
  assert.equal(r.ok, true);
  assert.match(
    r.meaning,
    /Attendance and score show a very strong positive relationship \(r = 1, n = 4\)\. This pattern is strong enough/,
  );

  const sparse = stateWith({
    extraRows: [
      { "Student Name": "ana", Attendance: 80 },
      { "Student Name": "BEN", Attendance: 70 },
      { "Student Name": "Zed", Attendance: 99 },
    ],
  });
  const few = A.analyze("correlation", data, { target: 70, state: sparse, students: [] });
  assert.equal(few.ok, false);
  assert.match(few.reason, /Only 2 student\(s\)/);
  const none = A.analyze("correlation", data, { target: 70, state: stateWith(), students: [] });
  assert.equal(none.ok, false);
  assert.equal(A.correlationAnalysis(data, stateWith(), []), null);
});

test("analyses: ACCESS roster fields appear in subgroup options and drive subgroup and correlation", () => {
  const roster = demoClass();
  const st = sampleState();
  st.extraRows = [];
  const options = A.subgroupOptions(st, roster);
  const values = options.map(([v]) => v);
  assert.deepEqual(values.slice(0, 2), ["className", "assessment"]);
  assert.ok(!values.includes("standard"), "no standard-less option");
  assert.ok(values.includes("extra:ACCESS overall level"));
  assert.ok(values.includes("extra:ACCESS writing level"));
  assert.ok(C.supplement(st, roster).numeric.includes("ACCESS overall level"));

  const records = sampleRecords(st);
  const sub = A.subgroupAnalysis(records, st, roster, "extra:ACCESS overall level");
  assert.ok(sub.groups.length >= 2);
  assert.ok(
    sub.groups.every((g) => /^Level \d$/.test(g.label)),
    "levels are grouped by whole level",
  );
  assert.equal(
    sub.groups.reduce((n, g) => n + g.n, 0),
    SAMPLE_NAMES.length,
  );
  const corr = A.correlationAnalysis(records, st, roster, "ACCESS overall level");
  assert.equal(corr.field, "ACCESS overall level");
  assert.equal(corr.n, SAMPLE_NAMES.length);
  const byClass = A.subgroupAnalysis(records, st, roster, "className");
  assert.deepEqual(byClass.groups.map((g) => g.label).sort(), ["Period 1", "Period 2"]);
  assert.equal(byClass.groups[0].n + byClass.groups[1].n, SAMPLE_NAMES.length);
});

test("analyses: growth, outliers and the access gap use the original thresholds", () => {
  const data = [];
  [
    ["A", 50, 52],
    ["B", 60, 75],
    ["C", 70, 90],
    ["D", 65, 80],
  ].forEach(([n, a, b]) => {
    data.push(rec(n, a, "Unit 1"), rec(n, b, "Unit 2"));
  });
  const g = A.analyze("growth", data, { target: 70 });
  approx(g.avgGrowth, (2 + 15 + 20 + 15) / 4);
  assert.match(
    g.meaning,
    /Average first-to-latest growth is 13 points\. Overall movement is positive/,
  );
  assert.equal(g.rows[0][0], "A", "lowest growth first");
  assert.equal(g.rows[0][4], "Monitor and give targeted feedback");

  const spread = [10, 70, 72, 74, 76, 78].map((s, i) => rec(`S${i}`, s));
  const o = A.analyze("outliers", spread, { target: 70 });
  assert.equal(o.flagged.length, 1);
  assert.equal(o.flagged[0].student, "S0");

  const eq = [
    rec("A", 50, "Q", "S", "Period 1"),
    rec("B", 52, "Q", "S", "Period 1"),
    rec("C", 75, "Q", "S", "Period 2"),
    rec("D", 77, "Q", "S", "Period 2"),
  ];
  const gap = A.analyze("equity", eq, { target: 70, state: stateWith(), students: [] });
  assert.equal(gap.ok, true);
  assert.match(
    gap.meaning,
    /Period 1 averages 51%, while Period 2 averages 76%\. The gap is 25 points\. This deserves a closer look/,
  );
  assert.equal(gap.actions.length, 3);
});

test("charts: histogram counts every value, bars accept negatives, line leaves gaps, all carry a data table", () => {
  const counts = G.binCounts([0, 49, 49.5, 50, 69.5, 89.9, 100, 105, -3]);
  assert.equal(
    counts.reduce((a, b) => a + b, 0),
    9,
    "no value is dropped between bins",
  );
  assert.deepEqual(counts, [4, 1, 1, 0, 1, 2]);

  const hist = G.histogramChart({ title: "Scores", values: [55, 65, 66, 95] });
  const bars = G.barsChart({
    title: "Growth",
    labels: ["A", "B", "C"],
    values: [-4, 6, 12],
    horizontal: true,
    format: (v) => `${v} pts`,
  });
  const bars2 = G.barsChart({
    title: "Plain",
    labels: ["North", "South"],
    values: [80, 60],
    max: 100,
  });
  const line = G.lineChart({
    title: "Trend",
    labels: ["U1", "U2", "U3"],
    series: [
      { name: "Actual", values: [60, null, 80] },
      { name: "Projection", values: [null, null, 80], dashed: true },
    ],
  });
  const scatter = G.scatterChart({
    title: "Pairs",
    points: [
      { x: 1, y: 50, label: "A" },
      { x: 2, y: 60, label: "B" },
      { x: 3, y: 70, label: "C" },
    ],
    xLabel: "Attendance",
    yLabel: "Score",
  });
  for (const fig of [hist, bars, bars2, line, scatter]) {
    assert.equal(fig.tagName, "FIGURE");
    assert.ok(fig.classList.contains("cd-chart"));
    const svg = fig.querySelector("svg[role=img]");
    assert.ok(svg.getAttribute("aria-label").length > 20, "aria-label states the finding");
    assert.ok(fig.querySelector("details.cd-data summary"));
    assert.ok(fig.querySelector("details.cd-data table tbody tr"), "data table present");
  }
  assert.match(
    hist.querySelector("svg").getAttribute("aria-label"),
    /Most records, 2, are in 60–69/,
  );
  assert.match(
    bars.querySelector("svg").getAttribute("aria-label"),
    /Highest: C, 12 pts\. Lowest: A, -4 pts/,
  );
  assert.equal(bars.querySelectorAll("rect.cd-bar").length, 3);
  assert.equal(
    line.querySelectorAll("path.cd-line").length,
    0,
    "isolated points draw markers, not a line",
  );
  assert.equal(line.querySelectorAll("ul.cd-legend li").length, 2);
  const rows = [...line.querySelectorAll("details table tbody tr")].map((tr) =>
    [...tr.children].map((c) => c.textContent),
  );
  assert.deepEqual(rows[1], ["U2", "—", "—"]);
  assert.ok(scatter.querySelector("line.cd-trend"));
  assert.equal(
    G.barsChart({ title: "Empty", labels: [], values: [] }).querySelectorAll("rect.cd-bar").length,
    0,
  );
});

function workspace({ records, state, students = [], run = false }) {
  const saves = [];
  const announced = [];
  const ws = {
    cd: state,
    students,
    cdRecords: () => records,
    cdData: () => C.filtered(state, records),
    cdSave: () => saves.push(JSON.stringify(state.advanced)),
    rerender: () => {},
    announce: (m) => announced.push(m),
  };
  state.analysisRun = run;
  return { ws, saves, announced };
}

test("view: empty class data explains the reason and the next step", () => {
  htmlWrites.length = 0;
  const { ws } = workspace({ records: [], state: stateWith() });
  const node = renderClassAnalyses(ws);
  assert.ok(node instanceof dom.window.Node);
  assert.match(node.textContent, /No class scores yet/);
  assert.match(node.textContent, /Next step/);
  assert.equal(node.querySelector("button.cd-run"), null);
  assert.deepEqual(htmlWrites, []);
});

test("view: small data renders a caution note and per-analysis reasons after a run", () => {
  htmlWrites.length = 0;
  const records = [rec("A", 55), rec("B", 72), rec("C", 90)];
  const state = stateWith({ rows: records });
  state.advanced.selected = A.ANALYSES.map((a) => a.id);
  const { ws } = workspace({ records, state, run: true });
  const node = renderClassAnalyses(ws);
  assert.match(node.querySelector(".cd-note").textContent, /3 students and 1 assessment/);
  assert.equal(node.querySelectorAll("article.cd-card").length, 12);
  const prediction = node.querySelector('[data-analysis="prediction"]');
  assert.ok(prediction.classList.contains("is-needs"));
  assert.match(prediction.textContent, /Next step/);
  assert.ok(node.querySelector('[data-analysis="descriptive"] .cd-meaning'));
  assert.deepEqual(htmlWrites, []);
});

test("view: full data shows the picker, settings, charts with data tables, and cards only after a run", () => {
  htmlWrites.length = 0;
  const state = sampleState();
  const records = sampleRecords(state);
  const students = demoClass();
  const { ws, saves, announced } = workspace({ records, state, students });
  state.advanced.selected = [...A.RECOMMENDED, "correlation", "subgroup", "equity"];
  const node = renderClassAnalyses(ws);
  document.body.append(node);

  assert.equal(node.querySelectorAll(".cd-option input[type=checkbox]").length, 12);
  assert.deepEqual(
    [...node.querySelectorAll(".cd-quick button")].map((b) => b.textContent),
    ["Recommended", "All", "None"],
  );
  assert.equal(node.querySelectorAll("article.cd-card").length, 0, "no cards before a run");
  assert.match(node.querySelector(".cd-results").textContent, /Choose analyses, then run/);
  const corrOptions = [...node.querySelectorAll("select")[0].options].map((o) => o.value);
  assert.ok(corrOptions.includes("Attendance (%)") && corrOptions.includes("ACCESS overall level"));
  const subOptions = [...node.querySelectorAll("select")[1].options].map((o) => o.value);
  assert.ok(
    subOptions.includes("extra:ACCESS overall level") &&
      subOptions.includes("extra:Intervention Group"),
  );
  assert.equal(node.querySelector("input[type=number]").max, "4");

  node.querySelector("button.cd-run").click();
  assert.equal(state.analysisRun, true);
  assert.ok(saves.length >= 1, "run persists");
  assert.ok(announced.at(-1).startsWith("Ran 10 analyses"));
  const cards = node.querySelectorAll("article.cd-card");
  assert.equal(cards.length, 10);
  for (const c of cards) {
    assert.ok(c.querySelector("details.cd-explain summary"), "Explain disclosure");
    assert.ok(c.querySelector(".cd-meaning, .cd-needs"), "meaning or reason");
  }
  const figures = node.querySelectorAll("figure.cd-chart");
  assert.ok(figures.length >= 6, `charts rendered: ${figures.length}`);
  for (const f of figures) {
    assert.ok(f.querySelector("svg[role=img][aria-label]"));
    assert.ok(f.querySelector("details.cd-data table"), "data-table alternative");
  }

  // changing a selection or a setting hides stale results
  const box = node.querySelector(".cd-option input");
  box.checked = !box.checked;
  box.dispatchEvent(new dom.window.Event("change", { bubbles: true }));
  assert.equal(state.analysisRun, false);
  assert.equal(node.querySelectorAll("article.cd-card").length, 0);
  node.querySelector("button.cd-run").click();
  const sel = node.querySelectorAll("select")[1];
  sel.value = "className";
  sel.dispatchEvent(new dom.window.Event("change", { bubbles: true }));
  assert.equal(state.analysisRun, false);
  assert.equal(state.advanced.subgroupField, "className");

  const [recommended, all, none] = node.querySelectorAll(".cd-quick button");
  all.click();
  assert.equal(state.advanced.selected.length, 12);
  none.click();
  assert.equal(state.advanced.selected.length, 0);
  node.querySelector("button.cd-run").click();
  assert.match(node.querySelector(".cd-results").textContent, /No analyses selected/);
  recommended.click();
  assert.deepEqual(state.advanced.selected, A.RECOMMENDED);
  assert.deepEqual(htmlWrites, [], "no innerHTML or insertAdjacentHTML anywhere");
  node.remove();
});

test("source: the new modules never use innerHTML, insertAdjacentHTML or emoji, and stay under 500 lines", () => {
  for (const f of [
    "cd-charts.js",
    "cd-analyses.js",
    "cd-analyses-catalog.js",
    "view-cd-analyses.js",
    "cd-analyses.css",
  ]) {
    const src = readFileSync(new URL(`../access-teacher/predictive/${f}`, import.meta.url), "utf8");
    assert.ok(
      !/innerHTML|insertAdjacentHTML|outerHTML|document\.write/.test(src),
      `${f} writes HTML strings`,
    );
    assert.ok(!/\p{Extended_Pictographic}/u.test(src), `${f} contains an emoji`);
    assert.ok(src.split("\n").length <= 500, `${f} is ${src.split("\n").length} lines`);
  }
  const pure = readFileSync(
    new URL("../access-teacher/predictive/cd-analyses.js", import.meta.url),
    "utf8",
  );
  assert.ok(!/\bdocument\b|\bwindow\b/.test(pure), "cd-analyses.js is pure");
});
