// The Statistical lab's question-first panel. A teacher picks a question in plain words; the lab picks and runs the
// right test (stat-questions.js) and shows the effect size first, then the CI, then p, a plain reading, an assumptions
// check, a small chart and an exploratory family table. Redraws only its own region so keyboard focus is kept.
import { DOMAINS } from "./rules.js";
import { h, table } from "./dom.js";
import { drawChart } from "./stat-chart.js";
import {
  pairChoices,
  scoreRows,
  splitChoices,
  splitRows,
  studentLabel,
  yearChoices,
  MEASURES,
} from "./stat-data.js";
import { QUESTIONS, SEED, runQuestion } from "./stat-questions.js";

const f = (x, d = 2) => (Number.isFinite(x) ? x.toFixed(d) : "—");
const pText = (p) => (p == null || !Number.isFinite(p) ? "—" : p < 0.001 ? "< 0.001" : f(p, 3));
const range = (ci, d = 2) => (ci ? `${f(ci[0], d)} to ${f(ci[1], d)}` : null);
const STATUS = { pass: "Pass", caution: "Caution", info: "Note" };
const HELP = {
  grew: "Compares each student with themselves across two school years.",
  differ: "Compares two separate sets of students on one score.",
  related:
    "Asks whether students who are higher on one skill tend to be higher or lower on another.",
  grades: "Compares growth made at different grades.",
  share: "Compares how many students in each group reach a proficiency level.",
};

let uid = 0;
const nextId = (p) => `${p}${++uid}`;

function field(id, label, choices, value, onChange) {
  return h(
    "div",
    { class: "pi-field pi-stat-field" },
    h("label", { for: id }, label),
    h(
      "select",
      { id, on: { change: (e) => onChange(e.target.value, id) } },
      choices.map(([v, t]) => h("option", { value: v, selected: v === value }, t)),
    ),
  );
}

/** Make state valid for the current data: every selection falls back to the first available choice. */
function reconcile(st, students) {
  const q = QUESTIONS.some(([id]) => id === st.q) ? st.q : "grew";
  const measure = q === "share" ? "level" : q === "grades" ? "scale" : MEASURES.some(([v]) => v === st.measure) ? st.measure : "scale";
  const pairs = pairChoices(students, measure);
  const years = yearChoices(students, measure);
  const pick = (v, list, getter = (x) => x) =>
    list.some((x) => getter(x) === v) ? v : list[0] ? getter(list[0]) : null;
  const skills = q === "share" ? [...DOMAINS, "Overall"] : DOMAINS;
  const next = {
    ...st,
    q,
    measure: MEASURES.some(([v]) => v === st.measure) ? st.measure : "scale",
    pairKey: pick(st.pairKey, pairs, (p) => p.key),
    year: years.some((y) => y.year === st.year)
      ? st.year
      : (years.reduce((best, y) => (y.n > best.n ? y : best), { n: -1 }).year ?? null),
  };
  next.domain = skills.includes(st.domain) ? st.domain : q === "share" ? "Overall" : DOMAINS[2];
  next.domainB =
    DOMAINS.includes(st.domainB) && st.domainB !== next.domain
      ? st.domainB
      : DOMAINS.find((d) => d !== next.domain);
  const rows = next.year ? scoreRows(students, next.year, next.domain, measure) : [];
  const modes = splitChoices(rows);
  next.splitMode = modes.some(([v]) => v === st.splitMode) ? st.splitMode : modes[0][0];
  next.chosen = Array.isArray(st.chosen)
    ? st.chosen.filter((id) => students.some((s) => s.id === id))
    : students.slice(0, Math.ceil(students.length / 2)).map((s) => s.id);
  next.threshold = Number.isFinite(st.threshold) ? st.threshold : 3;
  return { next, measure, pairs, years, modes, rows, skills };
}

function questionPicker(st, change) {
  const name = "piStatQ";
  return h(
    "fieldset",
    { class: "pi-stat-questions" },
    h("legend", {}, "What do you want to know?"),
    QUESTIONS.map(([id, text]) => {
      const rid = `${name}-${id}`;
      return h(
        "div",
        { class: "pi-stat-q" },
        h("input", {
          type: "radio",
          name,
          id: rid,
          value: id,
          checked: id === st.q,
          on: { change: () => change({ q: id }, rid) },
        }),
        h("label", { for: rid }, h("strong", {}, text), h("span", {}, HELP[id])),
      );
    }),
  );
}

function controls(st, ctx, students, change) {
  const set = (key) => (v, id) => change({ [key]: key === "threshold" ? Number(v) : v }, id);
  const skillField = (id, label, key, list) =>
    field(
      id,
      label,
      list.map((d) => [d, d === "Overall" ? "Overall (reported level)" : d]),
      st[key],
      set(key),
    );
  const parts = [];
  if (st.q !== "share" && st.q !== "grades")
    parts.push(field("piStatMeasure", "Score to use", MEASURES, st.measure, set("measure")));
  if (st.q === "grew")
    parts.push(
      field(
        "piStatPair",
        "Years",
        ctx.pairs.map((p) => [p.key, p.text]),
        st.pairKey,
        set("pairKey"),
      ),
    );
  if (st.q === "differ" || st.q === "related" || st.q === "share")
    parts.push(
      field(
        "piStatYear",
        "School year",
        ctx.years.map((y) => [y.year, `${y.year} · ${y.n} students`]),
        st.year,
        set("year"),
      ),
    );
  parts.push(
    skillField("piStatSkill", st.q === "related" ? "First skill" : "Skill", "domain", ctx.skills),
  );
  if (st.q === "related")
    parts.push(
      skillField(
        "piStatSkillB",
        "Second skill",
        "domainB",
        DOMAINS.filter((d) => d !== st.domain),
      ),
    );
  if (st.q === "share")
    parts.push(
      field(
        "piStatLevel",
        "Count students at or above level",
        [2, 3, 4, 5].map((v) => [v, `Level ${v}`]),
        st.threshold,
        set("threshold"),
      ),
    );
  if (st.q === "differ" || st.q === "share") {
    parts.push(field("piStatSplit", "Split students", ctx.modes, st.splitMode, set("splitMode")));
    if (st.splitMode === "custom") parts.push(chooser(st, students, change));
    else {
      const labels = splitRows(ctx.rows, st.splitMode)
        .filter((g) => g.rows.length)
        .map((g) => [g.label, `${g.label} (${g.rows.length})`]);
      if (labels.length > 2)
        parts.push(
          field("piStatG1", "Group 1", labels, st.g1 || labels[0][0], set("g1")),
          field("piStatG2", "Group 2", labels, st.g2 || labels[1][0], set("g2")),
        );
    }
  }
  return h("div", { class: "pi-stat-controls" }, parts);
}

function chooser(st, students, change) {
  const chosen = new Set(st.chosen);
  return h(
    "details",
    { class: "pi-stat-choose", open: true },
    h("summary", {}, `Group A: ${chosen.size} of ${students.length} students`),
    h(
      "p",
      { class: "fine" },
      "Tick the students in Group A. Everyone else forms the other group. The starting split is simply the first half of the roster, as an example; choose a split you had a reason to make before looking at scores.",
    ),
    h(
      "fieldset",
      { class: "pi-stat-roster" },
      h("legend", {}, "Students in Group A"),
      students.map((s) => {
        const id = `piStatS-${s.id}`;
        return h(
          "label",
          { class: "pi-stat-check", for: id },
          h("input", {
            type: "checkbox",
            id,
            checked: chosen.has(s.id),
            on: {
              change: (e) =>
                change(
                  {
                    chosen: e.target.checked
                      ? [...chosen, s.id]
                      : [...chosen].filter((x) => x !== s.id),
                  },
                  id,
                ),
            },
          }),
          h("span", {}, studentLabel(students, s)),
        );
      }),
    ),
  );
}

const kv = (label, value, sub) =>
  h(
    "div",
    { class: "pi-stat-kv" },
    h("span", { class: "pi-stat-k" }, label),
    h("strong", { class: "pi-stat-v" }, value),
    sub ? h("span", { class: "pi-stat-sub" }, sub) : null,
  );

function keyNumbers(r) {
  const e = r.effect;
  const ci = range(e.ci);
  return h(
    "div",
    {
      class: "pi-stat-key",
      role: "group",
      "aria-label": "Key numbers in order: effect size, confidence interval, p-value",
    },
    kv("1. Effect size", `${e.name} = ${f(e.value)}`, ci ? `95% CI ${ci}` : e.ciNote),
    kv(
      r.estimate.name,
      r.estimate.value == null
        ? r.estimate.text
        : `${f(r.estimate.value, Math.abs(r.estimate.value) < 1 ? 2 : 1)} ${r.estimate.unit || ""}`.trim(),
      r.estimate.ci
        ? `95% CI ${range(r.estimate.ci, 1)}${r.estimate.note ? ` · ${r.estimate.note}` : ""}`
        : r.estimate.note,
    ),
    kv(
      "2. Is it unusual? (p-value)",
      r.primary.p < 0.001 ? "p < 0.001" : `p = ${f(r.primary.p, 3)}`,
      `${r.primary.name}${r.primary.method ? ` · ${r.primary.method}` : ""}`,
    ),
  );
}

const rowsTable = (caption, headers, rows) => table(caption, headers, rows);

function familyTable(r) {
  const fam = r.family.filter((x) => x.ok);
  if (fam.length < 2) return null;
  return h(
    "details",
    { class: "pi-details pi-stat-family", open: true },
    h("summary", {}, `Exploratory family: ${fam.length} looks at the same question`),
    h(
      "p",
      { class: "fine" },
      "Looking at several skills gives several chances for a small p-value by luck. These p-values are exploratory. Holm adjusts so the chance of any false alarm stays near 5%; Benjamini-Hochberg (BH) controls the expected share of false alarms among the flagged results and is more permissive. Rely on adjusted values when you scan the whole table.",
    ),
    rowsTable(
      "p-values for every skill, with multiplicity adjustment",
      ["Skill", "n", "Method", "Effect", "p", "Holm-adjusted p", "BH-adjusted p"],
      r.family.map((x) => [
        x.label,
        x.ok ? String(x.n) : "—",
        x.method,
        x.effect,
        pText(x.p),
        pText(x.pHolm),
        pText(x.pBH),
      ]),
    ),
  );
}

function resultView(r, q) {
  const parts = [];
  const nText = r.n != null ? `n = ${r.n} student${r.n === 1 ? "" : "s"}` : "";
  parts.push(
    h(
      "p",
      { class: "pi-stat-meta" },
      h("strong", {}, nText),
      " · ",
      h("span", { class: "pi-stat-flag" }, "Exploratory"),
      " · seed ",
      String(SEED),
    ),
  );
  for (const w of r.warnings || [])
    parts.push(h("p", { class: "pi-stat-warn", role: "note" }, h("strong", {}, "Caution: "), w));
  if (!r.ok) {
    parts.push(h("p", { class: "pi-note", "data-stat-refusal": "true" }, r.reason));
    const chart = drawChart(r);
    if (chart) parts.push(chart);
    if (r.table)
      parts.push(
        h(
          "details",
          { class: "pi-details" },
          h("summary", {}, "Show the numbers"),
          rowsTable(r.table.caption, r.table.headers, r.table.rows),
        ),
      );
    return parts;
  }
  parts.push(keyNumbers(r));
  parts.push(
    h(
      "div",
      { class: "pi-stat-reading" },
      h("p", {}, h("strong", {}, "What this means: "), r.reading),
      h("p", {}, h("strong", {}, "What this does NOT mean: "), r.notMean),
    ),
  );
  const chart = drawChart(r);
  if (chart)
    parts.push(
      h(
        "figure",
        { class: "pi-stat-fig" },
        chart,
        h(
          "figcaption",
          {},
          r.fit
            ? `Solid line = fitted line (${r.chart.names[1]} changes by ${f(r.fit.slope.est, 2)} per 1 point of ${r.chart.names[0]}; R squared ${f(r.fit.r2)}). Shaded = 95% CI for the class average. Dashed = 95% range for one student; this is not a forecast.`
            : "Each dot is one student.",
        ),
      ),
    );
  parts.push(
    h(
      "section",
      { class: "pi-stat-assume", "aria-label": "Assumption checks" },
      h("h4", {}, "Assumption checks"),
      h(
        "ul",
        {},
        r.assumptions.map((a) =>
          h(
            "li",
            {},
            h("span", { class: `pi-stat-badge is-${a.status}` }, STATUS[a.status]),
            " ",
            h("strong", {}, `${a.name}. `),
            a.text,
          ),
        ),
      ),
    ),
  );
  if (r.power)
    parts.push(h("p", { class: "pi-stat-power" }, h("strong", {}, "Sensitivity: "), r.power.text));
  if (r.also?.length)
    parts.push(
      h(
        "details",
        { class: "pi-details" },
        h("summary", {}, "Other tests on the same data"),
        rowsTable(
          "Other ways to test the same question",
          ["Test", "p", "Detail"],
          r.also.map((a) => [a.name, pText(a.p), a.note]),
        ),
      ),
    );
  if (r.post?.length)
    parts.push(
      h(
        "details",
        { class: "pi-details", open: true },
        h("summary", {}, "Which pairs differ? (exploratory)"),
        rowsTable(
          "Pairwise comparisons with multiplicity adjustment",
          ["Pair", "p", "Holm-adjusted p", "BH-adjusted p"],
          r.post.map((x) => [x.label, pText(x.p), pText(x.pHolm), pText(x.pBH)]),
        ),
      ),
    );
  if (r.table)
    parts.push(
      h(
        "details",
        { class: "pi-details" },
        h("summary", {}, "Show the numbers behind the chart"),
        rowsTable(r.table.caption, r.table.headers, r.table.rows),
      ),
    );
  const fam = familyTable(r);
  if (fam) parts.push(fam);
  parts.push(
    h(
      "p",
      { class: "fine" },
      `Resampling uses seed ${SEED}, so reprinting this analysis gives identical numbers. Effect-size and rank-test details are in "Other tests". ${q === "grew" || q === "differ" ? "Whether a method is chosen automatically depends on a Shapiro-Wilk check, which is weak in small classes; the other test is always shown for comparison." : ""}`,
    ),
  );
  return parts;
}

/** The question-first Statistical lab panel. State lives in ws.sub.statLab; only this panel redraws. */
export function statTestsPanel(ws) {
  const students = ws.students;
  const titleId = nextId("piStatTitle");
  const root = h("section", { class: "pi-card pi-stat", "aria-labelledby": titleId });
  const state = (ws.sub.statLab ||= { q: "grew" });
  let focusId = null;
  const draw = () => {
    const { next, measure, pairs, years, modes, rows, skills } = reconcile(state, students);
    Object.assign(state, next);
    const result = runQuestion(
      state.q,
      students,
      { ...state },
      state.q === "share" ? [...DOMAINS, "Overall"] : DOMAINS,
    );
    root.replaceChildren(
      h("h3", { id: titleId }, "Ask a question"),
      h(
        "p",
        { class: "fine" },
        "Choose a question in plain words. The lab picks the test, runs it on your class, and shows the effect size first, then the margin of uncertainty, then the p-value. Everything here is exploratory and stays on this device.",
      ),
      questionPicker(state, change),
      controls(state, { pairs, years, modes, rows, skills }, students, change),
      h(
        "div",
        {
          class: "pi-stat-result",
          "aria-live": "polite",
          "aria-atomic": "false",
          id: "piStatResult",
        },
        h("h4", {}, QUESTIONS.find(([id]) => id === state.q)[1]),
        resultView(result, state.q),
      ),
    );
    if (focusId) {
      const el = document.getElementById(focusId);
      if (el) el.focus({ preventScroll: true });
    }
  };
  function change(patch, id) {
    Object.assign(state, patch);
    if (patch.q) Object.assign(state, { g1: null, g2: null });
    if (patch.splitMode || patch.domain || patch.year || patch.measure)
      Object.assign(state, { g1: null, g2: null });
    focusId = id;
    draw();
  }
  draw();
  return root;
}
