// Plain-text builders for the Class data Planning Studio and Action Plan (no DOM). Each takes the planning context from
// cd-plan.js. Wording is ported from the original Data Studio; the AI prompt leaves student names out unless asked.
import { pct, round, scoreBand } from "./cd-core.js";
import { listNames } from "./cd-plan.js";

const NAMES_NOTE = "Contains student names. Store it where you keep other student records.";
export const namesNotice = NAMES_NOTE;

const BAND_ES = {
  Urgent: "Prioridad alta",
  Reteach: "Reenseñar",
  "On track": "En camino",
  Extension: "Extensión",
  Missing: "Sin datos",
};

const languageLines = (g) => g.language.map((l) => `${l.label} (${l.count}): ${l.line}`);
const names = (list) => list.map((s) => s.student).join(", ") || "None";
const predictionLine = (pred, short = false) =>
  pred.reg
    ? `Prediction: ${pct(pred.projected)} projected next average (${pred.confidence} confidence).`
    : short
      ? "Prediction: needs at least two assessment windows."
      : "Prediction: more assessment windows needed.";

export function buildAdminBriefText(ctx) {
  const { priorities, groups, stats, target, pred } = ctx;
  const top = priorities[0];
  return [
    "Class data — Admin/Coach Brief",
    `Records analyzed: ${stats.records}`,
    `Students: ${stats.students}`,
    `Current average: ${pct(stats.avg)}`,
    `At/above target (${target}%): ${pct(stats.atTarget)}`,
    `Top priority: ${top?.standard || "Not available"}`,
    top
      ? `Rationale: ${pct(top.belowPct)} below target; average ${pct(top.avg)}.`
      : "Rationale: add standard data for a clearer priority.",
    predictionLine(pred),
    "",
    "Instructional response:",
    ...groups.map((g) => `- ${g.name}: ${g.students.length} student(s). ${g.teacherMove}`),
    "",
    "Evidence to collect next: 3-question exit ticket with one fluency item, one grade-level item, and one written explanation.",
  ].join("\n");
}

/** One student's conference line. The band names the work ("Reteach"), never the child. */
export function buildStudentFamilySummary(s, priority, target = 70, lang = "EN") {
  const band = scoreBand(s.avg, target).label;
  const growth = Number.isFinite(s.growth) ? `${round(s.growth, 1)} points` : "more data needed";
  if (lang === "ES")
    return `${s.student}: Fortaleza — está trabajando en ${priority || "la destreza de la clase"}. Promedio actual: ${pct(s.avg)} (${BAND_ES[band] || band}). Crecimiento: ${Number.isFinite(s.growth) ? `${round(s.growth, 1)} puntos` : "se necesitan más datos"}. Próxima meta: explicar el primer paso y mostrar el trabajo con vocabulario matemático. Apoyo en casa: practicar 2–3 problemas cortos y pedir que explique “primero…, porque…”.`;
  return `${s.student}: Strength — working on ${priority || "the class focus skill"}. Current average: ${pct(s.avg)} (${band}). Growth: ${growth}. Next goal: explain the first step and show work using math vocabulary. Home/class support: practice 2–3 short problems and ask, “What do you do first, and why?”`;
}

export const familyLang = (planning) => (planning.audience === "family-es" ? "ES" : "EN");

export function familySummariesText(ctx) {
  const focus = ctx.priorities[0]?.standard || "the class focus skill";
  const lang = familyLang(ctx.planning);
  return ctx.summaries
    .map((s) => buildStudentFamilySummary(s, focus, ctx.target, lang))
    .join("\n\n");
}

/** The AI lesson-creation prompt. Student names are left out (counts only) unless { names: true }. */
export function buildPlanningPrompt(ctx, { names: withNames = false } = {}) {
  const { priorities, groups, planning, target, pred } = ctx;
  const top = priorities[0];
  return [
    "I teach Grade 6 math and need a practical, accessible reteach/support plan based on classroom data.",
    `Planning purpose: ${ctx.purposeLabel}`,
    `Time available: ${planning.minutes} minutes`,
    `Proficiency target: ${target}%`,
    `Top priority standard/skill: ${top?.standard || "not available"}`,
    top
      ? `Why this is priority: average ${pct(top.avg)}; ${pct(top.belowPct)} below target.`
      : "Why this is priority: standard-level data was not available.",
    pred.reg
      ? `Prediction signal: next projected average ${pct(pred.projected)} (${pred.confidence} confidence).`
      : "Prediction signal: not enough assessment windows for a trend projection.",
    "",
    "Flexible groups:",
    ...groups.flatMap((g) => [
      `- ${g.name}: ${withNames ? listNames(g.students) : `${g.students.length} student(s)`}. Focus: ${g.focus}. Teacher move: ${g.teacherMove}`,
      ...(g.language.length
        ? [`  Language supports to pre-plan for the task: ${languageLines(g).join(" ")}`]
        : []),
    ]),
    "",
    "Create a ready-to-teach plan with: a short launch, teacher model, small-group tasks, checks for understanding, ESOL/SPED-friendly supports, student-facing directions, sentence frames, and a 3-question exit ticket. Keep the learning target rigorous; remove barriers without lowering demand.",
  ].join("\n");
}

export function buildPlanningStudioText(ctx) {
  const { priorities, agenda, groups, planning } = ctx;
  const top = priorities[0];
  return [
    "Class data — Planning Studio",
    `Planning purpose: ${ctx.purposeLabel}`,
    `Cycle: ${planning.cycle}`,
    `Time: ${planning.minutes} minutes`,
    `Priority focus: ${top?.standard || "Not available"}`,
    top
      ? `Priority rationale: ${pct(top.belowPct)} below target; average ${pct(top.avg)}.`
      : "Priority rationale: Add standard data for stronger ranking.",
    "",
    "Next-day agenda:",
    ...agenda.map((a) => `- ${a[0]} ${a[1]}: ${a[2]}`),
    "",
    "Small-group plan:",
    ...groups.map(
      (g) =>
        `- ${g.name} (${g.students.length}): ${listNames(g.students)}. Focus: ${g.focus}. Move: ${g.teacherMove.replace(/\.$/, "")}. Check: ${g.check}`,
    ),
    ...(ctx.languageOn && ctx.languageClass.length
      ? [
          "",
          "Language supports to pre-plan:",
          ...ctx.languageClass.map((l) => `- ${l.label} (${l.count} student(s)): ${l.line}`),
        ]
      : []),
    "",
    "Evidence: Use a 3-question exit ticket, then re-upload results to check whether the support cycle worked.",
    "",
    NAMES_NOTE,
  ].join("\n");
}

export function buildActionPlanText(ctx) {
  const { priorities, bands, target, pred } = ctx;
  const top = priorities[0];
  return [
    "Class data — Action Plan",
    `Target: ${target}%`,
    `Priority focus: ${top?.standard || "Not available"}`,
    top
      ? `Why: average ${pct(top.avg)}, ${pct(top.belowPct)} below target.`
      : "Why: add standard/skill data for a clearer priority.",
    "",
    "Flexible Groups:",
    `Intensive: ${names(bands.urgent)}`,
    `Guided Practice: ${names(bands.strategic)}`,
    `Monitor: ${names(bands.monitor)}`,
    `Extension: ${names(bands.extension)}`,
    "",
    predictionLine(pred, true),
    "",
    "Next evidence: 3-question exit ticket with one fluency item, one grade-level item, and one explain-your-thinking prompt.",
    "",
    NAMES_NOTE,
  ].join("\n");
}

export function buildSummaryText(ctx) {
  const { stats, priorities, target, pred } = ctx;
  return [
    "Class data Summary",
    `Records analyzed: ${stats.records}`,
    `Students: ${stats.students}`,
    `Average score: ${pct(stats.avg)}`,
    `Median score: ${pct(stats.median)}`,
    `At/above target (${target}%): ${pct(stats.atTarget)}`,
    "",
    "Priority standards:",
    ...priorities
      .slice(0, 5)
      .map((s, i) => `${i + 1}. ${s.standard}: avg ${pct(s.avg)}, ${pct(s.belowPct)} below target`),
    "",
    pred.reg
      ? `Prediction: projected next average ${pct(pred.projected)} (${pred.confidence} confidence).`
      : "Prediction: needs at least two assessment windows.",
    "",
    "Teacher next step: Open Planning Studio to generate the small-group plan, next-day agenda, student/family summaries, and AI prompt export.",
  ].join("\n");
}

export function buildGroupsText(ctx) {
  const { bands } = ctx;
  return [
    "Instructional Groups",
    `Intensive: ${names(bands.urgent)}`,
    `Guided Practice: ${names(bands.strategic)}`,
    `Monitor: ${names(bands.monitor)}`,
    `Extension: ${names(bands.extension)}`,
    "",
    NAMES_NOTE,
  ].join("\n");
}
