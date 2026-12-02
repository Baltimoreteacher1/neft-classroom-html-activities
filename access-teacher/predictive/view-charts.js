// Growth > Charts. Four figures, each answering one teacher question: how spread out is the class (only for
// students on the same report version), how is each student trending (lines never cross the scale reset),
// where might a student land (only when a model passed validation), and how far a goal is. Missing values are
// shown as gaps. Groups under ten are not drawn.
import { explainButton } from "./explainers.js";
import { distributionFigure, fanFigure, goalProgressFigure, MIN_GROUP, smallMultiplesFigure } from "./charts3.js";
import { h } from "./dom.js";
import { classSummary } from "./interpret.js";
import { recordsOf } from "./records.js";
import { ASSESSMENTS, DOMAINS } from "./rules.js";
import { emptyState, heading, studentPicker } from "./view-common.js";

const groupLabel = (g) => `${ASSESSMENTS[g.type].short} ${g.year}${g.grade == null ? ", grade not recorded" : `, grade ${g.grade}`} (${g.records.length} student${g.records.length === 1 ? "" : "s"})`;

function distribution(ws) {
  const sum = classSummary(ws.students).groups;
  if (!sum.length) return h("p", { class: "pi-note" }, "No results to chart yet.");
  const idx = Math.min(ws.sub.chartGroup ?? 0, sum.length - 1);
  const g = sum[idx];
  const sel = h(
    "select",
    { id: "piChartGroup", "data-testid": "chart-group", on: { change: (e) => ((ws.sub.chartGroup = Number(e.target.value)), ws.rerender()) } },
    sum.map((x, i) => h("option", { value: String(i), selected: i === idx }, groupLabel(x))),
  );
  const groups = [...DOMAINS, "Overall"].map((k) => ({
    key: k,
    values: g.records.map(({ record }) => (k === "Overall" ? record.composites.Overall.level : record.domains[k].level)),
  }));
  return h(
    "section",
    { class: "pi-card" },
    heading(3, "Class spread"),
    explainButton("middle-half"),
    h("label", { for: "piChartGroup" }, "Report version to chart: "),
    sel,
    distributionFigure({ groups }),
  );
}

function multiples(ws) {
  const series = ws.students
    .map((st) => ({
      id: st.id,
      name: st.name,
      points: recordsOf(st)
        .filter((r) => r.assessmentType === "ACCESS" || r.assessmentType === "KINDERGARTEN_ACCESS")
        .map((r) => ({ year: r.academicYear, value: r.composites.Overall.level })),
    }))
    .filter((r) => r.points.length);
  if (!series.length) return null;
  return h("section", { class: "pi-card" }, heading(3, "Each student's Overall level"), smallMultiplesFigure({ series: series.slice(0, 24) }));
}

function fan(ws) {
  const st = ws.student();
  if (!st) return null;
  const f = ws.forecast(st, "Overall", ws.state.targets.Overall ?? null);
  const history = recordsOf(st)
    .filter((r) => r.assessmentType === "ACCESS" || r.assessmentType === "KINDERGARTEN_ACCESS")
    .map((r) => ({ year: r.academicYear, value: r.composites.Overall.level }));
  return h(
    "section",
    { class: "pi-card", "data-testid": "fan-card" },
    heading(3, `Where might ${st.name}'s Overall level land?`),
    explainButton("next-year-range"),
    f.status === "validated" && f.numbers
      ? fanFigure({ history, forecast: { year: f.targetYear, mean: f.numbers.expected, sd: f.numbers.sd } })
      : h("p", { class: "pi-note", role: "note", "data-testid": "no-fan" }, `No forecast is drawn. ${f.plain || "There is not enough comparable past data to test a model."}`),
  );
}

function goal(ws) {
  const st = ws.student();
  const target = ws.state.targets.Overall;
  if (!st || target == null) return h("p", { class: "pi-note" }, "Set an Overall target under Growth, Forecasts and scenarios to see goal progress.");
  const recs = recordsOf(st).filter((r) => r.assessmentType === "ACCESS" && r.composites.Overall.level != null);
  if (!recs.length) return null;
  const sameEra = recs.filter((r) => r.levelVersion === recs.at(-1).levelVersion && String(r.grade) === String(recs.at(-1).grade));
  return h("section", { class: "pi-card" }, heading(3, "Goal progress"), goalProgressFigure({ start: sameEra[0].composites.Overall.level, now: recs.at(-1).composites.Overall.level, target }));
}

export function renderCharts(ws) {
  if (!ws.students.length) return emptyState(ws);
  return h(
    "div",
    { class: "pi-stack", "data-view": "charts" },
    h("h2", {}, "Charts"),
    h("p", { class: "pi-lead" }, `Each chart answers one question and has a table underneath. Groups with fewer than ${MIN_GROUP} students are not drawn.`),
    distribution(ws),
    multiples(ws),
    studentPicker(ws),
    fan(ws),
    goal(ws),
  );
}
