// Class data > Analyses. The teacher picks analyses, sets three options, and runs them. Each result is a card with
// an Explain disclosure, a chart (always paired with a data table), a "What this means" sentence and the table.
// The numbers and sentences come from cd-analyses.js; this file only draws them. Everything stays on this device.
import { ANALYSES, HELP, RECOMMENDED, analyze, subgroupOptions } from "./cd-analyses.js";
import { barsChart, histogramChart, lineChart, scatterChart } from "./cd-charts.js";
import { available, clamp, supplement } from "./cd-core.js";
import { clear, h, table } from "./dom.js";
import { kpi, sectionHead } from "./view-common.js";

let seq = 0;
const pctText = (v) => `${v}%`;
const meaning = (text) =>
  h("p", { class: "cd-meaning" }, h("strong", {}, "What this means: "), text);
const dataTable = (r, caption) => (r.rows?.length ? table(caption, r.headers, r.rows) : null);

// One builder per analysis: returns the nodes that go inside the card, after the Explain disclosure.
const BODY = {
  descriptive: (r) => [
    h(
      "div",
      { class: "pi-kpis" },
      r.kpis.map((k) => kpi(k.label, k.value)),
    ),
    meaning(r.meaning),
  ],
  distribution: (r) => [
    histogramChart({ title: "Number of score records in each score range", values: r.scores }),
    meaning(r.meaning),
  ],
  standardPriority: (r) => [
    barsChart({
      title: "Percent of records below target, by standard",
      labels: r.chart.labels,
      values: r.chart.values,
      max: 100,
      horizontal: true,
      format: pctText,
      color: "var(--coral)",
      labelHeader: "Standard",
      valueHeader: "% below target",
    }),
    meaning(r.meaning),
    dataTable(r, "Standards ranked by reteach need"),
  ],
  growth: (r) => [
    barsChart({
      title: "Growth in points from first to latest assessment, lowest growth first",
      labels: r.chart.labels,
      values: r.chart.values,
      horizontal: true,
      format: (v) => `${v} pts`,
      labelHeader: "Student",
      valueHeader: "Growth (points)",
    }),
    meaning(r.meaning),
    dataTable(r, "Growth by student, lowest first"),
  ],
  prediction: (r) => [
    lineChart({
      title: "Class average by assessment, with the projected next step",
      labels: r.chart.labels,
      series: [
        { name: "Actual average", values: r.chart.actual },
        { name: "Projection", values: r.chart.projectedSeries, dashed: true },
      ],
    }),
    meaning(r.meaning),
    dataTable(r, "Trend, projection and confidence"),
  ],
  correlation: (r) => [
    scatterChart({
      title: `${r.field} compared with average score`,
      points: r.pairs.map((p) => ({ x: p.x, y: p.y, label: p.student })),
      xLabel: r.field,
      yLabel: "Average score (%)",
    }),
    meaning(r.meaning),
  ],
  subgroup: (r) => [
    barsChart({
      title: `Average score by ${r.fieldLabel}`,
      labels: r.chart.labels,
      values: r.chart.values,
      max: 100,
      format: pctText,
      labelHeader: "Group",
      valueHeader: "Average score",
    }),
    meaning(r.meaning),
    dataTable(r, `Scores by ${r.fieldLabel}`),
  ],
  outliers: (r) => [meaning(r.meaning), dataTable(r, "Students far from the group pattern")],
  consistency: (r) => [meaning(r.meaning), dataTable(r, "Students with the most uneven scores")],
  intervention: (r) => [
    h(
      "div",
      { class: "cd-groups" },
      r.groups.map((g) =>
        h(
          "section",
          { class: `cd-group is-${g.id}`, "aria-label": `${g.title} group` },
          h("h4", {}, g.title, h("span", { class: "cd-group-n" }, ` (${g.students.length})`)),
          g.students.length
            ? h(
                "ul",
                {},
                g.students.map((x) => h("li", {}, x.student)),
              )
            : h("p", { class: "cd-none" }, "None"),
        ),
      ),
    ),
    meaning(r.meaning),
  ],
  equity: (r) => [
    meaning(r.meaning),
    h(
      "ul",
      { class: "cd-actions" },
      r.actions.map((a) => h("li", {}, h("strong", {}, `${a.lead}: `), a.text)),
    ),
    dataTable(r, `Scores by ${r.fieldLabel}`),
  ],
  reliability: (r) => [
    h(
      "div",
      { class: "cd-checks" },
      r.checks.map((c) =>
        h(
          "div",
          { class: `cd-check ${c.good ? "is-good" : "is-warn"}` },
          h("span", { class: "cd-check-status" }, c.good ? "Ready" : "Use caution"),
          h("strong", {}, c.name),
          h("span", {}, c.value),
          h("span", { class: "cd-check-note" }, c.note),
        ),
      ),
    ),
    meaning(r.meaning),
  ],
};

function card(r) {
  const help = HELP[r.id];
  return h(
    "article",
    { class: `cd-card${r.ok ? "" : " is-needs"}`, "data-analysis": r.id },
    h("div", { class: "cd-card-head" }, h("h3", {}, r.title)),
    help
      ? h(
          "details",
          { class: "cd-explain" },
          h("summary", {}, `Explain ${r.title}`),
          h("p", {}, h("strong", {}, `${help.title}. `), help.body),
        )
      : null,
    r.ok
      ? BODY[r.id](r)
      : h(
          "div",
          { class: "cd-needs", role: "note" },
          h("p", {}, h("strong", {}, "Not enough data for this one. "), r.reason),
          h("p", {}, h("strong", {}, "Next step: "), r.next),
        ),
  );
}

function field(id, label, hint, control) {
  return h(
    "div",
    { class: "pi-field cd-field" },
    h("label", { for: id }, label),
    control,
    h("p", { class: "cd-hint", id: `${id}-hint` }, hint),
  );
}

export function renderClassAnalyses(ws) {
  const st = ws.cd;
  const adv = st.advanced;
  const records = ws.cdRecords();
  const root = h("section", { class: "cd-analyses", "aria-label": "Class data analyses" });
  root.append(
    sectionHead(
      "Analyses",
      "Choose what you want to know, then run. Each result explains itself in plain language and shows its numbers in a table.",
    ),
  );
  if (!records.length) {
    root.append(
      h(
        "div",
        { class: "pi-empty cd-empty" },
        h("h3", {}, "No class scores yet"),
        h("p", {}, "Analyses need scores to work with."),
        h(
          "p",
          {},
          h("strong", {}, "Next step: "),
          "Use Import to add a score file, or open the Sample class to practice with made-up students.",
        ),
      ),
    );
    return root;
  }

  const have = available(records);
  if (have.students.length < 8 || have.assessments.length < 2)
    root.append(
      h(
        "p",
        { class: "cd-note" },
        `This class data has ${have.students.length} student${have.students.length === 1 ? "" : "s"} and ${have.assessments.length} assessment${have.assessments.length === 1 ? "" : "s"}. Some analyses will say they need more data. Treat the others as a starting point.`,
      ),
    );

  const uid = ++seq;
  const results = h("section", {
    class: "cd-results",
    id: `cd-results-${uid}`,
    tabindex: "-1",
    "aria-label": "Analysis results",
  });
  const count = h("p", { class: "cd-count", role: "status" });
  const boxes = new Map();
  const ids = ANALYSES.map((a) => a.id);
  if (!Array.isArray(adv.selected)) adv.selected = [...RECOMMENDED];
  const picked = () => ids.filter((id) => adv.selected.includes(id));

  const data = () => ws.cdData();
  const ctx = () => ({
    target: Number(st.filters.target),
    rawCount: st.rows.length,
    recordCount: records.length,
    state: st,
    students: ws.students || [],
  });
  const updateCount = () => {
    count.textContent = `${picked().length} of ${ids.length} analyses selected`;
  };
  const paint = () => {
    clear(results);
    if (!st.analysisRun) {
      results.append(
        h(
          "div",
          { class: "pi-empty cd-empty" },
          h("h3", {}, "Choose analyses, then run."),
          h(
            "p",
            {},
            "Results appear here with a chart, a plain-language meaning and the numbers behind it.",
          ),
        ),
      );
      return;
    }
    const chosen = picked();
    if (!chosen.length) {
      results.append(
        h(
          "div",
          { class: "pi-empty cd-empty" },
          h("h3", {}, "No analyses selected."),
          h("p", {}, "Tick at least one analysis above, then run again."),
        ),
      );
      return;
    }
    const rows = data();
    const c = ctx();
    results.append(
      h("h3", { class: "cd-results-h" }, "Results"),
      h(
        "div",
        { class: "cd-cards" },
        chosen.map((id) => card(analyze(id, rows, c))),
      ),
    );
  };
  const changed = () => {
    st.analysisRun = false;
    ws.cdSave();
    updateCount();
    paint();
  };
  const setSelected = (list) => {
    adv.selected = ids.filter((id) => list.includes(id));
    for (const [id, box] of boxes) box.checked = adv.selected.includes(id);
    changed();
  };

  // picker
  const picker = h(
    "fieldset",
    { class: "pi-fieldset cd-picker" },
    h("legend", {}, "Choose analyses"),
    h(
      "div",
      { class: "cd-quick" },
      [
        ["Recommended", () => setSelected(RECOMMENDED)],
        ["All", () => setSelected(ids)],
        ["None", () => setSelected([])],
      ].map(([label, fn]) =>
        h("button", { type: "button", class: "btn secondary cd-btn", on: { click: fn } }, label),
      ),
    ),
    h(
      "div",
      { class: "cd-options" },
      ANALYSES.map((a) => {
        const box = h("input", {
          type: "checkbox",
          id: `cd-a-${uid}-${a.id}`,
          checked: adv.selected.includes(a.id),
          on: {
            change: () =>
              setSelected(ids.filter((id) => (id === a.id ? box.checked : boxes.get(id)?.checked))),
          },
        });
        boxes.set(a.id, box);
        return h(
          "label",
          { class: "cd-option", for: box.id },
          box,
          h("span", {}, h("strong", {}, a.title), h("span", { class: "cd-blurb" }, a.blurb)),
        );
      }),
    ),
  );

  // settings
  const sup = supplement(st, ws.students || []);
  if (sup.numeric.length && !sup.numeric.includes(adv.corrField)) adv.corrField = sup.numeric[0];
  const subOpts = subgroupOptions(st, ws.students || []);
  if (!subOpts.some(([v]) => v === adv.subgroupField)) adv.subgroupField = "className";
  const corrSel = h(
    "select",
    {
      id: `cd-corr-${uid}`,
      disabled: !sup.numeric.length,
      "aria-describedby": `cd-corr-${uid}-hint`,
      on: {
        change: (e) => {
          adv.corrField = e.target.value;
          changed();
        },
      },
    },
    sup.numeric.length
      ? sup.numeric.map((f) => h("option", { value: f, selected: f === adv.corrField }, f))
      : h("option", { value: "" }, "Add a number column in Import first"),
  );
  const subSel = h(
    "select",
    {
      id: `cd-sub-${uid}`,
      "aria-describedby": `cd-sub-${uid}-hint`,
      on: {
        change: (e) => {
          adv.subgroupField = e.target.value;
          changed();
        },
      },
    },
    subOpts.map(([v, l]) => h("option", { value: v, selected: v === adv.subgroupField }, l)),
  );
  const steps = h("input", {
    type: "number",
    id: `cd-steps-${uid}`,
    min: "1",
    max: "4",
    step: "1",
    value: String(clamp(Number(adv.projectionSteps) || 1, 1, 4)),
    "aria-describedby": `cd-steps-${uid}-hint`,
    on: {
      change: (e) => {
        adv.projectionSteps = clamp(Math.round(Number(e.target.value)) || 1, 1, 4);
        e.target.value = String(adv.projectionSteps);
        changed();
      },
    },
  });
  const settings = h(
    "div",
    { class: "cd-settings" },
    field(
      `cd-corr-${uid}`,
      "Correlation field",
      "A number from your uploaded file or the ACCESS roster, such as attendance or ACCESS overall level.",
      corrSel,
    ),
    field(
      `cd-sub-${uid}`,
      "Subgroup field",
      "The category used to compare groups. ACCESS levels are grouped by whole level.",
      subSel,
    ),
    field(
      `cd-steps-${uid}`,
      "Prediction steps ahead",
      "How many assessments past the last one to project, 1 to 4.",
      steps,
    ),
  );

  const run = h(
    "button",
    {
      type: "button",
      class: "btn btn-primary cd-run",
      on: {
        click: () => {
          st.analysisRun = true;
          ws.cdSave();
          paint();
          ws.announce?.(
            picked().length
              ? `Ran ${picked().length} analyses. Results are below.`
              : "Choose at least one analysis first.",
          );
          results.focus({ preventScroll: false });
        },
      },
    },
    "Run selected analyses",
  );

  updateCount();
  paint();
  root.append(
    h(
      "div",
      { class: "pi-card cd-controls" },
      picker,
      settings,
      h("div", { class: "cd-runrow" }, run, count),
    ),
    results,
  );
  return root;
}
