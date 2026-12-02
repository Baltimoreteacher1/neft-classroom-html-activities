// The twelve class-data analyses, as pure functions. No DOM: each returns a plain object the view draws. Every
// result carries the plain-language "meaning" sentence, so the numbers and the words always come from one place.
// Thresholds and sentences follow the original Data Studio (math/statistics/data-studio) one for one.
import { ANALYSES, HELP, RECOMMENDED } from "./cd-analyses-catalog.js";
import { DEFAULT_BINS, binCounts } from "./cd-charts.js";
import {
  assessmentSummaries,
  buildGroups,
  clamp,
  describeCorrelation,
  finite,
  grouped,
  linearRegression,
  mean,
  median,
  nameKey,
  pct,
  pearson,
  quantile,
  round,
  sd,
  standardSummaries,
  studentSummaries,
  supplement,
  toNumber,
  unique,
} from "./cd-core.js";

export { ANALYSES, HELP, RECOMMENDED };

const needs = (reason, next) => ({ ok: false, reason, next });
const NO_DATA = needs(
  "No score records match the current filters.",
  "Clear a filter above, or add scores in Import.",
);
const EMPTY_STATE = { advanced: {}, extraRows: [], filters: {} };
const stateOf = (ctx) => ({
  ...EMPTY_STATE,
  ...(ctx.state || {}),
  advanced: ctx.state?.advanced || {},
});

// ---------- descriptive, distribution, standards, growth ----------
function descriptive(data, { target }) {
  const scores = data.map((d) => d.score);
  const q1 = quantile(scores, 0.25);
  const q3 = quantile(scores, 0.75);
  const below = scores.filter((x) => x < target).length;
  const spread = sd(scores);
  const uneven = spread >= 15;
  return {
    ok: true,
    n: scores.length,
    mean: mean(scores),
    median: median(scores),
    q1,
    q3,
    iqr: q3 - q1,
    sd: spread,
    below,
    target,
    uneven,
    kpis: [
      { label: "Mean", value: pct(mean(scores)) },
      { label: "Median", value: pct(median(scores)) },
      { label: "IQR", value: String(round(q3 - q1, 0)) },
      { label: "Below target", value: String(below) },
    ],
    meaning: `The middle score is ${pct(median(scores))}. ${below} selected score records are below the ${target}% target. A spread of ${round(spread, 1)} standard-deviation points means performance is ${uneven ? "fairly uneven, so grouping is likely useful" : "fairly clustered, so a shared reteach may be efficient"}.`,
  };
}

function distribution(data) {
  const scores = data.map((d) => d.score);
  const wide = sd(scores) >= 15;
  const counts = binCounts(scores, DEFAULT_BINS);
  return {
    ok: true,
    scores,
    bins: DEFAULT_BINS,
    counts,
    wide,
    meaning: `Scores are ${wide ? "spread out enough that one lesson will probably not fit everyone equally well" : "clustered enough that a common mini-lesson may be useful"}. Use the distribution to decide how many levels of support to prepare.`,
  };
}

function standardPriority(data, { target }) {
  const standards = standardSummaries(data, target);
  const top = standards[0];
  const shown = standards.slice(0, 10);
  return {
    ok: true,
    standards,
    chart: { labels: shown.map((x) => x.standard), values: shown.map((x) => round(x.belowPct, 0)) },
    headers: ["Priority", "Standard", "Average", "% below target", "Records"],
    rows: standards
      .slice(0, 8)
      .map((x, i) => [String(i + 1), x.standard, pct(x.avg), pct(x.belowPct), String(x.n)]),
    meaning: top
      ? `${top.standard} is the strongest reteach candidate because ${pct(top.belowPct)} of selected records are below target and the average is ${pct(top.avg)}.`
      : "No standard-level records are available.",
  };
}

function growth(data) {
  const list = studentSummaries(data)
    .filter((x) => finite(x.growth))
    .sort((a, b) => a.growth - b.growth);
  if (!list.length)
    return needs(
      "Growth compares each student's first and latest assessment, and these records have only one.",
      "Set the Assessment filter to All, or add data with more than one assessment.",
    );
  const avgGrowth = mean(list.map((x) => x.growth));
  const note = (x) =>
    x.growth < 0
      ? "Check misconception or access barrier"
      : x.growth < 5
        ? "Monitor and give targeted feedback"
        : "Positive movement";
  return {
    ok: true,
    avgGrowth,
    chart: {
      labels: list.slice(0, 12).map((x) => x.student),
      values: list.slice(0, 12).map((x) => round(x.growth, 1)),
    },
    headers: ["Student", "First", "Latest", "Growth", "Planning note"],
    rows: list
      .slice(0, 10)
      .map((x) => [x.student, pct(x.first), pct(x.latest), `${round(x.growth, 1)} pts`, note(x)]),
    meaning: `Average first-to-latest growth is ${finite(avgGrowth) ? round(avgGrowth, 1) : "—"} points. ${avgGrowth >= 5 ? "Overall movement is positive; now focus on students whose growth is flat or negative." : "Growth is limited; consider changing the reteach model, practice format, or feedback cycle."}`,
  };
}

// ---------- prediction ----------
/** Trend line over the class average of each assessment, projected `steps` assessments ahead. reg is null with fewer than 2 assessments. */
export function predictionAnalysis(data, { steps = 1 } = {}) {
  const assess = assessmentSummaries(data, 70);
  const points = assess.map((a, i) => ({ x: i + 1, y: a.avg, label: a.assessment }));
  const reg = linearRegression(points);
  const ahead = clamp(Number(steps) || 1, 1, 4);
  const labels = assess.map((a) => a.assessment);
  const actual = assess.map((a) => round(a.avg, 1));
  const projectedSeries = actual.map(() => null);
  let projected = Number.NaN;
  let confidence = "Low";
  if (reg) {
    projected = clamp(reg.predict(points.length + ahead), 0, 100);
    labels.push(`Projected +${ahead}`);
    actual.push(null);
    projectedSeries[projectedSeries.length - 1] = round(assess.at(-1)?.avg, 1);
    projectedSeries.push(round(projected, 1));
    confidence = reg.n >= 4 && reg.r2 >= 0.55 ? "Moderate" : reg.n >= 3 ? "Cautious" : "Low";
  }
  return {
    assess,
    points,
    reg,
    labels,
    actual,
    projectedSeries,
    projected,
    confidence,
    steps: ahead,
  };
}

function prediction(data, { target, state }) {
  const pred = predictionAnalysis(data, { steps: state.advanced.projectionSteps });
  if (!pred.reg)
    return needs(
      "Prediction needs at least two assessment windows.",
      "Set the Assessment filter to All, or add data with multiple assessments to project a trend.",
    );
  const { reg, projected } = pred;
  const direction = reg.slope > 1 ? "upward" : reg.slope < -1 ? "downward" : "mostly flat";
  const onPace = projected >= target;
  return {
    ok: true,
    ...pred,
    chart: { labels: pred.labels, actual: pred.actual, projectedSeries: pred.projectedSeries },
    headers: ["Metric", "Value", "What it means"],
    rows: [
      [
        "Trend per assessment",
        `${round(reg.slope, 1)} pts`,
        reg.slope > 0
          ? "Scores are increasing over time."
          : reg.slope < 0
            ? "Scores are decreasing over time."
            : "Scores are mostly stable.",
      ],
      [
        "Projected average",
        pct(projected),
        onPace
          ? "Likely maintain or exceed target if trend continues."
          : "Plan reteach or intervention before the next assessment.",
      ],
      ["Confidence", pred.confidence, "Use as an early-warning signal, not a final decision."],
    ],
    meaning: `The current trend is ${direction}. The projected class average ${pred.steps} assessment step(s) ahead is ${pct(projected)}, so the group is ${onPace ? "on pace to meet the selected target" : "not yet on pace to meet the selected target"}. Confidence is ${pred.confidence} because this is based on ${reg.n} assessment points and trend strength R² ≈ ${round(reg.r2, 2)}.`,
  };
}

// ---------- correlation and subgroups (uploaded file + ACCESS roster fields) ----------
/** Student average score paired with a numeric field, joined by student name (case and spacing ignored). */
export function correlationAnalysis(data, state, students = [], fieldOverride = "") {
  const sup = supplement(state, students);
  const wanted = fieldOverride || state.advanced?.corrField;
  const field = sup.headers.includes(wanted) ? wanted : sup.numeric[0];
  if (!field) return null;
  const pairs = [];
  for (const s of studentSummaries(data)) {
    const row = sup.byName.get(nameKey(s.student));
    if (!row) continue;
    const x = toNumber(row[field]);
    if (finite(x) && finite(s.avg)) pairs.push({ student: s.student, x, y: s.avg });
  }
  const res = pearson(
    pairs.map((p) => p.x),
    pairs.map((p) => p.y),
  );
  return { field, r: res.r, n: res.n, pairs };
}

function correlation(data, { state, students }) {
  const corr = correlationAnalysis(data, state, students);
  if (!corr)
    return needs(
      "Correlation needs a second number for each student.",
      "In Import, add a supplemental file with Student Name plus a number column such as Attendance %, Missing Assignments, Behavior Points, or Intervention Minutes. ACCESS levels from your roster also work when the names match.",
    );
  if (!finite(corr.r))
    return needs(
      `Only ${corr.n} student(s) have both a score and ${corr.field}. At least 3 are needed.`,
      "Check that the names in the file match the names in the class data. Capital letters and extra spaces do not matter.",
    );
  return {
    ok: true,
    ...corr,
    kind: describeCorrelation(corr.r),
    meaning: `${corr.field} and score show a ${describeCorrelation(corr.r)} relationship (r = ${round(corr.r, 2)}, n = ${corr.n}). ${Math.abs(corr.r) >= 0.35 ? "This pattern is strong enough to discuss as a planning clue." : "This pattern is weak, so avoid over-interpreting it."}`,
  };
}

const ACCESS_LEVEL = /^ACCESS .* level$/;

/** Choices for the subgroup picker: class, assessment, then every category in the uploaded file and the ACCESS roster. */
export function subgroupOptions(state, students = []) {
  return [
    ["className", "Class / Period"],
    ["assessment", "Assessment"],
    ...supplement(state, students).categorical.map((f) => [`extra:${f}`, f]),
  ];
}

/** Average of each student's average, by group. ACCESS levels such as 3.4 are grouped by whole level ("Level 3"). */
export function subgroupAnalysis(data, state, students = [], fieldOverride = "") {
  const raw = fieldOverride || state.advanced?.subgroupField || "className";
  const field = raw === "standard" ? "className" : raw;
  const sup = supplement(state, students);
  const rows = [];
  for (const s of studentSummaries(data)) {
    let label = "";
    if (field === "className") label = s.rows[0]?.className || "Class";
    else if (field === "assessment") label = s.rows[0]?.assessment || "Assessment";
    else if (field.startsWith("extra:")) {
      const f = field.slice(6);
      const v = sup.byName.get(nameKey(s.student))?.[f];
      const num = toNumber(v);
      label =
        ACCESS_LEVEL.test(f) && finite(num) ? `Level ${Math.floor(num)}` : String(v ?? "").trim();
    }
    if (label) rows.push({ label, avg: s.avg, student: s.student });
  }
  const groups = [...grouped(rows, (r) => r.label).entries()]
    .map(([label, items]) => ({
      label,
      n: items.length,
      avg: mean(items.map((r) => r.avg)),
      min: Math.min(...items.map((r) => r.avg)),
      max: Math.max(...items.map((r) => r.avg)),
    }))
    .sort((a, b) => a.avg - b.avg);
  const gap = groups.length >= 2 ? groups.at(-1).avg - groups[0].avg : Number.NaN;
  const label = subgroupOptions(state, students).find(([v]) => v === field)?.[1] || field;
  return { field, fieldLabel: label, groups, gap };
}

const groupRows = (groups) =>
  groups.map((g) => [g.label, String(g.n), pct(g.avg), pct(g.min), pct(g.max)]);
const GROUP_HEADERS = ["Group", "Students", "Average", "Lowest", "Highest"];

function subgroup(data, { state, students }) {
  const sub = subgroupAnalysis(data, state, students);
  if (!sub.groups.length)
    return needs(
      `No students could be placed in groups by "${sub.fieldLabel}".`,
      "Pick Class / Period or Assessment, or add a supplemental file with a category column such as Intervention Group.",
    );
  return {
    ok: true,
    ...sub,
    chart: {
      labels: sub.groups.map((g) => g.label),
      values: sub.groups.map((g) => round(g.avg, 1)),
    },
    headers: GROUP_HEADERS,
    rows: groupRows(sub.groups),
    meaning: `The difference between the highest and lowest subgroup average is ${finite(sub.gap) ? round(sub.gap, 1) : "—"} points. ${sub.gap >= 12 ? "That is large enough to investigate access, attendance, language demands, or instructional support differences." : "This gap is not large enough by itself to suggest a major subgroup concern."}`,
  };
}

function equity(data, { state, students }) {
  const sub = subgroupAnalysis(data, state, students);
  if (sub.groups.length < 2)
    return needs(
      "The access gap check needs at least two groups to compare.",
      "Pick Class / Period or Assessment as the subgroup field, or add a supplemental category column.",
    );
  const low = sub.groups[0];
  const high = sub.groups.at(-1);
  return {
    ok: true,
    ...sub,
    low,
    high,
    headers: GROUP_HEADERS,
    rows: groupRows(sub.groups),
    meaning: `${low.label} averages ${pct(low.avg)}, while ${high.label} averages ${pct(high.avg)}. The gap is ${round(sub.gap, 1)} points. ${sub.gap >= 12 ? "This deserves a closer look before the next unit or reteach cycle." : "The gap is present but not the main story unless it repeats across multiple assessments."}`,
    actions: [
      {
        lead: "Check access",
        text: "Did all groups receive the same modeling, vocabulary supports, and practice time?",
      },
      {
        lead: "Check task language",
        text: "Did the wording or context create an avoidable barrier for multilingual learners?",
      },
      {
        lead: "Check attendance and work completion",
        text: "Are lower averages connected to missing instruction or missing practice?",
      },
    ],
  };
}

// ---------- outliers, consistency, groups, signal strength ----------
function outliers(data) {
  const list = studentSummaries(data);
  if (list.length < 3)
    return needs(
      `Outliers compare students with each other, and only ${list.length} student(s) match.`,
      "Clear a filter, or add more students, then run it again.",
    );
  const avgs = list.map((x) => x.avg);
  const m = mean(avgs);
  const spread = sd(avgs);
  const flagged = list
    .map((x) => ({ ...x, z: spread ? (x.avg - m) / spread : 0 }))
    .filter((x) => Math.abs(x.z) >= 1.2)
    .sort((a, b) => a.avg - b.avg);
  return {
    ok: true,
    flagged,
    headers: ["Student", "Average", "Distance from group", "Possible use"],
    rows: flagged.map((x) => [
      x.student,
      pct(x.avg),
      `${round(x.z, 2)} z`,
      x.z < 0 ? "Urgent check-in / misconception review" : "Extension or peer explanation role",
    ]),
    meaning: `${flagged.length ? `${flagged.length} student(s) are noticeably different from the current group pattern.` : "No major outliers are visible in the current selection."} Outliers should be checked with actual student work before making a placement decision.`,
  };
}

function consistency(data) {
  const top = studentSummaries(data)
    .sort((a, b) => b.sd - a.sd)
    .slice(0, 8);
  return {
    ok: true,
    headers: ["Student", "Average", "Variation", "Range", "Planning meaning"],
    rows: top.map((x) => [
      x.student,
      pct(x.avg),
      String(round(x.sd, 1)),
      String(round(x.spread, 0)),
      x.sd >= 15 ? "Uneven skill profile: diagnose by standard" : "Fairly consistent pattern",
    ]),
    meaning:
      "Students with the highest variation may understand some standards but not others. This is a signal for targeted standard-specific work, not a general ability label.",
  };
}

function intervention(data, { target }) {
  const g = buildGroups(studentSummaries(data), target);
  const pack = (id, title, list) => ({
    id,
    title,
    students: list.map((x) => ({ student: x.student, avg: x.avg })),
  });
  return {
    ok: true,
    groups: [
      pack("urgent", "Intensive", g.urgent),
      pack("strategic", "Guided Practice", g.strategic),
      pack("monitor", "Monitor", g.monitor),
      pack("extension", "Extension", g.extension),
    ],
    meaning:
      "Start with the Intensive and Guided Practice groups. Keep groups flexible and update after the next exit ticket.",
  };
}

function reliability(data, { rawCount, recordCount }) {
  const students = unique(data.map((d) => d.student)).length;
  const assessments = unique(data.map((d) => d.assessment)).length;
  const standards = unique(data.map((d) => d.standard)).length;
  const skipped = Math.max(0, (rawCount ?? 0) - (recordCount ?? 0));
  const check = (name, good, value, yes, no) => ({ name, good, value, note: good ? yes : no });
  return {
    ok: true,
    checks: [
      check(
        "Student sample",
        students >= 8,
        `${students} students selected`,
        "Stronger for group-level planning.",
        "Use caution; small groups can swing easily.",
      ),
      check(
        "Assessment windows",
        assessments >= 2,
        `${assessments} assessment(s)`,
        "Trend/prediction can be attempted.",
        "Prediction needs more than one assessment.",
      ),
      check(
        "Standards represented",
        standards >= 2,
        `${standards} standard(s)`,
        "Standard comparison is useful.",
        "Standard comparison is limited.",
      ),
      check(
        "Readable score rows",
        skipped === 0,
        `${skipped} row(s) skipped`,
        "All uploaded rows were usable.",
        "Some rows lacked usable student/score data.",
      ),
    ],
    meaning:
      assessments >= 2 && students >= 8
        ? "The selected data is strong enough for planning-level decisions."
        : "Use this analysis as a starting point and confirm with more evidence before making major decisions.",
  };
}

const RUN = {
  descriptive,
  distribution,
  standardPriority,
  growth,
  prediction,
  correlation,
  subgroup,
  outliers,
  consistency,
  intervention,
  equity,
  reliability,
};

/**
 * Run one analysis. data = filtered records. ctx = { target, rawCount, recordCount, state, students }.
 * Returns { id, title, ok, ... }; ok:false carries a reason and a next step instead of a number.
 */
export function analyze(id, data, ctx = {}) {
  const run = RUN[id];
  const title = ANALYSES.find((a) => a.id === id)?.title || id;
  if (!run)
    return { id, title, ...needs("This analysis is not available.", "Pick another analysis.") };
  const target = finite(Number(ctx.target)) ? Number(ctx.target) : 70;
  const full = { ...ctx, target, state: stateOf(ctx), students: ctx.students || [] };
  if (!data.length && id !== "reliability") return { id, title, ...NO_DATA };
  return { id, title, ...run(data, full) };
}
