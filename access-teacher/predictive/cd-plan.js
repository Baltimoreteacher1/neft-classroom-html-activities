// Class data planning logic (no DOM): the planning context every view reads, the command-center cards, the action plan,
// the what-if numbers and the prediction signal. Groups and language supports are in cd-plan-groups.js; text builders,
// CSV, the project file and the HTML reports are in cd-plan-text.js and cd-plan-files.js. Wording and thresholds are
// ported from the original Data Studio.
import {
  assessmentSummaries,
  buildGroups,
  clamp,
  emptyState,
  finite,
  linearRegression,
  mean,
  median,
  pct,
  round,
  scoreBand,
  standardSummaries,
  studentSummaries,
  suggestMove,
  supplement,
  unique,
} from "./cd-core.js";
import { buildAgenda, buildPlanningGroups, languageBands } from "./cd-plan-groups.js";

export { ACCESS_OVERALL, LANGUAGE_BANDS, accessLevel, buildAgenda, buildPlanningGroups, languageBands } from "./cd-plan-groups.js";

export const PURPOSES = [
  ["reteach", "Targeted reteach", "Targeted Reteach Groups"],
  ["mixed", "Mixed collaboration", "Mixed Collaborative Groups"],
  ["extension", "Extension + support split", "Extension + Support Split"],
  ["intervention", "Intervention priority", "Intervention Priority Groups"],
  ["peer", "Peer support partnerships", "Peer Support Partnerships"],
  ["testprep", "Test-prep rotation", "Test-Prep Rotation Groups"],
];
export const CYCLES = [
  "Tomorrow",
  "3-Day Cycle",
  "1-Week Cycle",
  "Data Meeting",
  "Conference Prep",
];
export const AUDIENCES = [
  ["teacher", "Teacher"],
  ["admin", "Admin/Coach"],
  ["family-en", "Family/Student EN"],
  ["family-es", "Family/Student ES"],
];

export const planningPurposeLabel = (value) =>
  PURPOSES.find((p) => p[0] === value)?.[2] || PURPOSES[0][2];

/** A planning object that is always usable: unknown purposes, cycles and audiences fall back, minutes are clamped. */
export function normalizePlanning(p = {}) {
  const base = emptyState().planning;
  const minutes = Math.round(clamp(Number(p.minutes) || base.minutes, 15, 120));
  return {
    purpose: PURPOSES.some((x) => x[0] === p.purpose) ? p.purpose : base.purpose,
    minutes,
    cycle: CYCLES.includes(p.cycle) ? p.cycle : base.cycle,
    audience: AUDIENCES.some((x) => x[0] === p.audience) ? p.audience : base.audience,
    includeESOL: typeof p.includeESOL === "boolean" ? p.includeESOL : base.includeESOL,
    includeFamily: typeof p.includeFamily === "boolean" ? p.includeFamily : base.includeFamily,
  };
}

export function listNames(students, limit = 99) {
  const names = students.map((s) => s.student || s.name || s).filter(Boolean);
  if (!names.length) return "No students assigned";
  return (
    names.slice(0, limit).join(", ") +
    (names.length > limit ? ` +${names.length - limit} more` : "")
  );
}

export function priorityReason(p, i) {
  if (!p) return "Add standard/skill data to generate stronger priorities.";
  if (i === 0) return `Highest urgency: ${pct(p.belowPct)} below target and average ${pct(p.avg)}.`;
  if (p.belowPct >= 50)
    return `Many students are below target (${pct(p.belowPct)}), so this may need a second support cycle.`;
  if (p.sd >= 15)
    return "Scores are uneven, suggesting targeted groups rather than whole-class reteach only.";
  return "Monitor with a short check after the highest-priority standard is addressed.";
}
export const priorityAction = (i) =>
  i === 0
    ? "Whole/small-group reteach now"
    : i === 1
      ? "Second support cycle or spiral review"
      : "Monitor or embed in practice";

/** Trend projection over assessment windows; reg is null until there are two windows. */
export function predictionSignal(data, steps = 1, target = 70) {
  const assess = assessmentSummaries(data, target);
  const points = assess.map((a, i) => ({ x: i + 1, y: a.avg, label: a.assessment }));
  const reg = linearRegression(points);
  const n = clamp(Number(steps) || 1, 1, 4);
  let projected = Number.NaN;
  let confidence = "Low";
  if (reg) {
    projected = clamp(reg.predict(points.length + n), 0, 100);
    confidence = reg.n >= 4 && reg.r2 >= 0.55 ? "Moderate" : reg.n >= 3 ? "Cautious" : "Low";
  }
  return { assess, points, reg, projected, confidence, steps: n };
}

// ---------- the planning context every view and text builder reads ----------
/** data = the filtered records; students = the ACCESS roster (may be empty). */
export function planContext(cd, data, students = []) {
  const planning = normalizePlanning(cd.planning);
  const t = Number(cd.filters?.target);
  const target = finite(t) ? t : 70;
  const scores = data.map((d) => d.score);
  const priorities = standardSummaries(data, target).slice(0, 5);
  const summaries = studentSummaries(data);
  const supp = supplement(cd, students);
  const language = planning.includeESOL ? supp.byName : null;
  const groups = buildPlanningGroups(summaries, priorities, target, planning.purpose, language);
  const atTarget = scores.length
    ? (scores.filter((s) => s >= target).length / scores.length) * 100
    : Number.NaN;
  return {
    data,
    scores,
    target,
    planning,
    purposeLabel: planningPurposeLabel(planning.purpose),
    priorities,
    summaries,
    bands: buildGroups(summaries, target),
    groups,
    agenda: buildAgenda(priorities, groups, planning.minutes),
    pred: predictionSignal(data, cd.advanced?.projectionSteps, target),
    supp,
    languageOn: planning.includeESOL,
    languageClass: languageBands(summaries, language),
    stats: {
      records: data.length,
      students: unique(data.map((d) => d.student)).length,
      avg: mean(scores),
      median: median(scores),
      atTarget,
      spread: scores.length ? Math.max(...scores) - Math.min(...scores) : Number.NaN,
    },
  };
}

// ---------- command center, action plan, what-if ----------
export function commandCards(ctx) {
  const { priorities, pred, bands, target } = ctx;
  const top = priorities[0];
  const support = bands.urgent.length + bands.strategic.length;
  return [
    {
      label: "Planning Priority",
      title: top?.standard || "No priority standard yet",
      text: top
        ? `${pct(top.belowPct)} below target. Use this as the first reteach candidate.`
        : "Upload standards/skills to unlock priority ranking.",
      tone: "teal",
    },
    {
      label: "Prediction Signal",
      title: pred.reg
        ? `${pct(pred.projected)} projected next average`
        : "Add another assessment window for prediction",
      text: `${pred.reg ? `${pred.confidence} confidence` : "Needs trend data"}. Treat this as a planning signal, not a label.`,
      tone: "blue",
    },
    {
      label: "Support Load",
      title: `${support} student(s) need support`,
      text: `Based on the selected target of ${target}%. Open Action Plan for next steps.`,
      tone: "gold",
    },
  ];
}

export function actionPlanData(ctx) {
  const { stats, pred, bands, target } = ctx;
  const priorities = ctx.priorities.slice(0, 3);
  const top = priorities[0];
  const focus = top?.standard || "the most missed skill";
  const trendLine = pred.reg
    ? `The current trend projects ${pct(pred.projected)} in ${pred.steps} assessment step(s), with ${pred.confidence.toLowerCase()} confidence.`
    : "Prediction needs at least two assessment windows; use the current average and priority standards for now.";
  return {
    focus,
    priorities,
    steps: [
      {
        n: "1",
        title: "Name the focus",
        bold: focus,
        text: `Prioritize ${focus}. ${top ? `${pct(top.belowPct)} of selected records are below target on this standard.` : "A standard column will make this more precise."}`,
      },
      {
        n: "2",
        title: "Teach the shortest high-leverage move",
        text: "Use a 10–12 minute reteach: model one example, ask students to annotate the thinking, then complete one guided check with immediate feedback.",
      },
      {
        n: "3",
        title: "Group for practice",
        text: `${bands.urgent.length} student(s) need intensive reteach, ${bands.strategic.length} need guided practice, ${bands.monitor.length} are on track/monitor, and ${bands.extension.length} are ready for extension.`,
      },
      {
        n: "4",
        title: "Collect quick evidence",
        text: "Use a 3-question exit ticket: one fluency item, one grade-level item, and one explain-your-thinking prompt. Re-run this dashboard with the exit ticket results.",
      },
    ],
    bottomLine: `Current average is ${pct(stats.avg)}; ${pct(stats.atTarget)} are at/above ${target}%. ${trendLine}`,
    moves: [
      [
        "Level 1 access move:",
        "Add a visual model, vocabulary bank, and sentence frame before independent practice.",
      ],
      ["Check for misconception:", "Ask students to explain the first step, not just solve."],
      [
        "Teacher look-for:",
        "Track whether students can identify the operation/strategy before calculating.",
      ],
    ],
    priorityRows: priorities.map((p, i) => [i + 1, p.standard, pct(p.avg), pct(p.belowPct), p.n]),
    groupRows: [
      ["Intensive", bands.urgent.length, "Model + guided practice + immediate check"],
      ["Guided Practice", bands.strategic.length, "Scaffolded practice with feedback"],
      ["Monitor", bands.monitor.length, "Grade-level task plus explanation"],
      ["Extension", bands.extension.length, "Challenge/error analysis/student-created problem"],
    ],
  };
}

export function whatIf(ctx) {
  const { scores, target, pred, stats } = ctx;
  const newTarget = Math.min(100, target + 5);
  return {
    currentAvg: stats.avg,
    plus5: clamp(stats.avg + 5, 0, 100),
    plus10: clamp(stats.avg + 10, 0, 100),
    newTarget,
    changedTargetProf: scores.length
      ? (scores.filter((s) => s >= newTarget).length / scores.length) * 100
      : Number.NaN,
    projected: pred.reg ? pred.projected : Number.NaN,
  };
}

/** One student card: band (about the work), growth, the two lowest standards and the suggested move. */
export function studentCardData(s, target) {
  const band = scoreBand(s.avg, target);
  return {
    student: s.student,
    band,
    avg: s.avg,
    growth: finite(s.growth) ? `${round(s.growth, 1)} pts` : "Needs multiple assessments",
    focus:
      standardSummaries(s.rows, target)
        .slice(0, 2)
        .map((x) => x.standard)
        .join(", ") || "General practice",
    move: suggestMove(s, target),
  };
}
