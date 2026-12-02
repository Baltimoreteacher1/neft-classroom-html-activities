// Class data shell views: Class overview, Trends and Patterns (the heatmap as a real table). Groups lives in
// view-cd-groups.js and is re-exported here so every shell view comes from one module.
import { barsChart, lineChart } from "./cd-charts.js";
import {
  assessmentSummaries,
  finite,
  grouped,
  mean,
  median,
  pct,
  round,
  scoreBand,
  standardSummaries,
  unique,
} from "./cd-core.js";
import { emptyClassData, filterBar, noMatch } from "./cd-ui.js";
import { h, table } from "./dom.js";
import { kpi, sectionHead } from "./view-common.js";
import { renderClassCommandCenter } from "./view-cd-planning.js";

export { renderClassGroups } from "./view-cd-groups.js";

const BANDS = [
  { label: "0–49", min: 0, max: 49 },
  { label: "50–59", min: 50, max: 59 },
  { label: "60–69", min: 60, max: 69 },
  { label: "70–79", min: 70, max: 79 },
  { label: "80–89", min: 80, max: 89 },
  { label: "90–100", min: 90, max: 100 },
];
const percent = (v) => `${Math.round(v)}%`;

/** The shared top of every shell view: heading, the way to the importer, the filters. Null means "show the empty state". */
function frame(ws, title, lead) {
  if (!ws.cdRecords().length) return { empty: emptyClassData(ws) };
  const data = ws.cdData();
  const head = [sectionHead(title, lead), filterBar(ws)];
  return { data, head, target: Number(ws.cd.filters.target) };
}
const page = (...kids) => h("div", { class: "pi-stack cd-view" }, ...kids);

/** Plain-language read of the filtered scores, as nodes (no markup strings). */
export function overviewTranslation(scores, prof, standards, target) {
  if (!scores.length) return "No records are currently selected.";
  const avg = mean(scores);
  const spread = Math.max(...scores) - Math.min(...scores);
  const status = avg >= target ? "The class average is currently above the target" : "The class average is currently below the target";
  const spreadText =
    spread >= 35
      ? "The wide score spread suggests you should plan differentiated groups rather than one whole-class activity."
      : "The score spread is manageable, so a short whole-class reteach plus targeted checks may work.";
  const low = standards[0] ? `The clearest standard to prioritize is ${standards[0].standard}.` : "No single standard is clearly isolated yet.";
  return [h("strong", {}, `${status} (${pct(avg, 1)}).`), ` ${pct(prof, 0)} of selected records are at or above ${target}%. ${spreadText} ${low}`];
}

export function renderClassOverview(ws) {
  const f = frame(ws, "Class overview", "Where the class stands, which standards need attention first, and what to do next.");
  if (f.empty) return f.empty;
  const { data, target } = f;
  const intro = [...f.head, renderClassCommandCenter(ws)];
  if (!data.length) return page(...intro, noMatch(ws));
  const scores = data.map((d) => d.score);
  const prof = (scores.filter((x) => x >= target).length / scores.length) * 100;
  const standards = standardSummaries(data, target);
  const low = standards.slice(0, 3);
  const counts = BANDS.map((b) => scores.filter((x) => x >= b.min && x <= b.max).length);
  return page(
    ...intro,
    h(
      "section",
      { class: "pi-kpis", "aria-label": "Class summary" },
      kpi("Average score", pct(mean(scores), 1), "Across current filtered records", { "data-kpi": "avg" }),
      kpi("Median score", pct(median(scores), 1), "Middle performance point", { "data-kpi": "median" }),
      kpi("At / above target", pct(prof, 0), `Target set to ${target}%`, { "data-kpi": "prof" }),
      kpi("Score spread", round(Math.max(...scores) - Math.min(...scores), 0), "Difference between highest and lowest", { "data-kpi": "spread" }),
    ),
    h(
      "div",
      { class: "pi-grid-2" },
      h("div", { class: "pi-card" }, barsChart({ title: "Score distribution", labels: BANDS.map((b) => b.label), values: counts, color: "#0f766e", caption: "How many score records fall into each band?" })),
      h(
        "div",
        { class: "pi-card" },
        barsChart({
          title: "Priority standards",
          labels: standards.slice(0, 8).map((s) => s.standard),
          values: standards.slice(0, 8).map((s) => round(s.avg, 1)),
          max: 100,
          horizontal: true,
          color: "#2563eb",
          format: percent,
          caption: "Average score for the standards with the most records below target, highest need first.",
        }),
      ),
    ),
    h(
      "details",
      { class: "pi-card cd-alt" },
      h("summary", {}, "Show the priority standards as a table"),
      table(
        "Priority standards",
        ["Standard", "Average", "% below target", "Records"],
        standards.slice(0, 8).map((s) => [s.standard, pct(s.avg, 1), pct(s.belowPct, 0), s.n]),
      ),
    ),
    h(
      "section",
      { class: "pi-card cd-translation", "aria-labelledby": "cd-translation-h" },
      h("h3", { id: "cd-translation-h" }, "Teacher translation"),
      h("p", { class: "cd-hint" }, "Plain-language takeaways from the current filtered view."),
      h("p", { class: "cd-translation-text" }, overviewTranslation(scores, prof, low, target)),
      h(
        "ul",
        { class: "cd-actionlist" },
        low.map((s) =>
          h("li", {}, h("strong", {}, "Reteach focus:"), ` ${s.standard} has ${pct(s.belowPct, 0)} below target. Start with a short error analysis or 2–3 worked examples before independent practice.`),
        ),
        h(
          "li",
          {},
          h("strong", {}, "Next move:"),
          " Open ",
          h("button", { type: "button", class: "linkish", on: { click: () => ws.go("cd-analyses") } }, "Analyses"),
          " and run Prediction Analysis + Priority Standards for a planning-ready report.",
        ),
      ),
    ),
  );
}

export function renderClassTrends(ws) {
  const f = frame(ws, "Growth trends", "Track class averages over assessment windows to see whether performance is improving, staying flat or dropping.");
  if (f.empty) return f.empty;
  const { data, target } = f;
  if (!data.length) return page(...f.head, noMatch(ws));
  const assess = assessmentSummaries(data, target);
  const chart =
    assess.length > 1
      ? lineChart({
          title: "Class average by assessment",
          labels: assess.map((a) => a.assessment),
          series: [
            { name: "Class average", values: assess.map((a) => round(a.avg, 1)) },
            { name: "Target", values: assess.map(() => target), dashed: true },
          ],
          min: 0,
          max: 100,
          caption: "Class average for each assessment window, with the target as a dashed line.",
        })
      : h("p", { class: "pi-note", role: "status" }, "Only one assessment window is in view, so there is no trend to draw yet. Clear the Assessment filter or import a second window.");
  return page(
    ...f.head,
    h("section", { class: "pi-card" }, h("h3", {}, "Growth trends"), chart),
    h(
      "section",
      { class: "pi-card" },
      h("h3", {}, "Assessment summary table"),
      h("p", { class: "cd-hint" }, "Spreadsheet-ready trend view."),
      table(
        "Assessment summary",
        ["Assessment", "Records", "Average", "Median", "Spread"],
        assess.map((a) => [a.assessment, a.n, pct(a.avg, 1), pct(a.median, 1), round(a.sd, 1)]),
      ),
    ),
  );
}

/** Four score bands with the cut points the current target gives them, so the colours always have a words-and-numbers key. */
function bandLegend(target) {
  const urgent = Math.max(50, target - 20);
  const items = [
    ["urgent", "Urgent", `below ${urgent}%`],
    ["reteach", "Reteach", `${urgent}% to ${target - 1}%`],
    ["ontrack", "On track", `${target}% to ${target + 14}%`],
    ["extension", "Extension", `${target + 15}% and above`],
  ];
  return h(
    "ul",
    { class: "cd-legend", "aria-label": "Score bands" },
    items.map(([id, label, range]) => h("li", { class: `cd-band is-${id}` }, h("strong", {}, label), ` ${range}`)),
    h("li", { class: "cd-band is-missing" }, h("strong", {}, "No score"), " not assessed"),
  );
}

export function renderClassPatterns(ws) {
  const f = frame(ws, "Pattern heatmap", "Each cell is one student's average on one standard, shown as a number and a band name.");
  if (f.empty) return f.empty;
  const { data, target } = f;
  if (!data.length) return page(...f.head, noMatch(ws));
  const students = unique(data.map((d) => d.student)).sort((a, b) => a.localeCompare(b));
  const standards = unique(data.map((d) => d.standard)).sort((a, b) => a.localeCompare(b));
  const by = grouped(data, (d) => `${d.student}\u0001${d.standard}`);
  const cell = (st, std) => {
    const avg = mean((by.get(`${st}\u0001${std}`) || []).map((r) => r.score));
    const band = scoreBand(avg, target);
    return h(
      "td",
      { class: `cd-heat cd-band is-${band.id}`, "data-band": band.id, "data-student": st, "data-standard": std },
      finite(avg) ? h("strong", {}, `${Math.round(avg)}%`) : h("strong", {}, "—"),
      h("span", { class: "cd-heat-band" }, band.label),
    );
  };
  return page(
    ...f.head,
    h(
      "section",
      { class: "pi-card" },
      h("h3", {}, "Students by standard"),
      bandLegend(target),
      h(
        "div",
        { class: "pi-table-wrap cd-heatwrap", role: "region", "aria-label": "Pattern heatmap table", tabindex: "0" },
        h(
          "table",
          { class: "pi-table cd-heattable", "data-cd-heatmap": "" },
          h("caption", {}, "Average score by student and standard. Each cell shows the percent and its band."),
          h("thead", {}, h("tr", {}, h("th", { scope: "col" }, "Student"), standards.map((s) => h("th", { scope: "col" }, s)))),
          h("tbody", {}, students.map((st) => h("tr", {}, h("th", { scope: "row" }, st), standards.map((std) => cell(st, std))))),
        ),
      ),
    ),
  );
}
