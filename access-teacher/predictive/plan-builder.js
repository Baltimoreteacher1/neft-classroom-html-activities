// Cycle plan builder. Pure and deterministic: the same inputs always give the same plain JSON plan, saved by the
// view in ws.state.plans2[id] (never in the older ws.state.plans). Every plan follows the full cycle
// Evidence -> instructional response -> student attempt -> feedback -> revision -> new independent attempt ->
// updated planning. Every text field is a draft the teacher edits. Accommodations are a teacher-entered field
// and are never inferred from a score or from classroom evidence.
import { profileOf } from "./grouping.js";
import {
  CONTENT_APPLICATIONS,
  CONTENT_AREAS,
  CYCLE_STEPS,
  DEFAULT_KLU,
  DEMAND_STATEMENT,
  DOMAIN_LIST,
  KLUS,
  ROUTINES,
} from "./instruction-data.js";
import {
  addDays,
  evidenceItems,
  languageObjectiveFor,
  recommendOne,
  resourcesFor,
} from "./instruction.js";

export const PLAN_VERSION = "2026-12-01.1";

/** The eleven plan types. `shape` is how the sequence is laid out; `weeks` is the default cycle length. */
export const PLAN_TYPES = Object.freeze({
  "individual-goal": {
    label: "Individual goal plan",
    weeks: 4,
    shape: "weeks",
    group: false,
    delivery: { setting: "Short sessions in class or one to one", sessionsPerWeek: 3, minutes: 10 },
  },
  "group-plan": {
    label: "Group plan",
    weeks: 2,
    shape: "weeks",
    group: true,
    delivery: {
      setting: "Small group in class or in a support block",
      sessionsPerWeek: 3,
      minutes: 20,
    },
  },
  "weekly-esol": {
    label: "Weekly ESOL plan",
    weeks: 1,
    shape: "days",
    group: true,
    delivery: {
      setting: "ESOL block, one language focus for the week",
      sessionsPerWeek: 5,
      minutes: 30,
    },
  },
  "two-week-cycle": {
    label: "Two-week cycle",
    weeks: 2,
    shape: "days",
    group: true,
    delivery: { setting: "One complete cycle in ten school days", sessionsPerWeek: 5, minutes: 20 },
  },
  "four-week-monitoring": {
    label: "Four-week monitoring plan",
    weeks: 4,
    shape: "weeks",
    group: true,
    delivery: {
      setting: "Regular instruction with a quick evidence check each week",
      sessionsPerWeek: 3,
      minutes: 15,
    },
  },
  "six-to-eight-week-intervention": {
    label: "Six to eight week intervention",
    weeks: 6,
    shape: "weeks",
    group: true,
    delivery: {
      setting: "Small-group block with a midpoint review",
      sessionsPerWeek: 4,
      minutes: 30,
    },
  },
  "push-in": {
    label: "Push-in support plan",
    weeks: 2,
    shape: "weeks",
    group: true,
    delivery: {
      setting: "ESOL teacher supports a small group inside the content lesson",
      sessionsPerWeek: 3,
      minutes: 30,
    },
  },
  "pull-out": {
    label: "Pull-out support plan",
    weeks: 2,
    shape: "weeks",
    group: true,
    delivery: {
      setting: "Small group outside the classroom, tied to the current content unit",
      sessionsPerWeek: 3,
      minutes: 30,
    },
  },
  "co-teaching": {
    label: "Co-teaching plan",
    weeks: 2,
    shape: "weeks",
    group: true,
    delivery: {
      setting: "Two teachers plan and teach one lesson together",
      sessionsPerWeek: 2,
      minutes: 45,
    },
  },
  "content-integration": {
    label: "Content-integration plan",
    weeks: 2,
    shape: "weeks",
    group: true,
    delivery: {
      setting: "Language objective built into a content lesson for the whole class",
      sessionsPerWeek: 4,
      minutes: 45,
    },
  },
  "language-conference": {
    label: "Language conference plan",
    weeks: 1,
    shape: "days",
    group: false,
    delivery: { setting: "One short conference with follow-up", sessionsPerWeek: 2, minutes: 8 },
  },
});
export const PLAN_TYPE_IDS = Object.freeze(Object.keys(PLAN_TYPES));

/** Fields every plan must carry (non-empty). The two free-text teacher fields may be empty strings. */
export const REQUIRED_PLAN_FIELDS = Object.freeze([
  "id",
  "type",
  "typeLabel",
  "title",
  "status",
  "createdAt",
  "participants",
  "sourceEvidence",
  "contentObjective",
  "languageObjective",
  "wida",
  "successCriteria",
  "sequence",
  "supports",
  "formativeAssessment",
  "feedbackRevision",
  "cycle",
  "followUpAssessmentDate",
  "resources",
  "delivery",
  "reviewBy",
  "basis",
]);
export const EDITABLE_FIELDS = Object.freeze([
  "title",
  "contentObjective",
  "languageObjective",
  "successCriteria",
  "sequence",
  "supports",
  "formativeAssessment",
  "feedbackRevision",
  "followUpAssessmentDate",
  "documentedAccommodations",
  "teacherNotes",
  "delivery",
]);

const hash = (t) =>
  [...String(t)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7).toString(36);
const median = (xs) => {
  const a = xs.filter(Number.isFinite).sort((p, q) => p - q);
  if (!a.length) return null;
  const m = a.length >> 1;
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
};

/** Slot index (0..n-1) for each of the 7 cycle steps, spread evenly and in order. */
export function cycleSlots(n) {
  return CYCLE_STEPS.map((_, j) => Math.round((j * (n - 1)) / (CYCLE_STEPS.length - 1)));
}

function stepText(step, rec, type, fadeIndex) {
  const fade = rec.fadePlan.steps;
  const seq = rec.strategy.sequence;
  const routine = rec.strategy.routines[0];
  switch (step) {
    case "Evidence":
      return `Review the source evidence and ${rec.needsConfirmation ? "confirm or change the focus with one more classroom sample" : "check that the focus still fits"}. Share the success criteria with students.`;
    case "Instructional response":
      return `Model, then guide: ${seq[0].what} Then ${seq[1].what.charAt(0).toLowerCase()}${seq[1].what.slice(1)} Routine: ${routine.label}.`;
    case "Student attempt":
      return `First attempt with supports. ${fade[Math.min(fadeIndex, fade.length - 1)]}`;
    case "Feedback":
      return `Give specific feedback against the success criteria: one thing done well in the language and one next move for "${rec.focus.label.toLowerCase()}". Return it before the revision.`;
    case "Revision":
      return "Students revise the same piece using the feedback, adding or changing one thing at a time, then say what they changed.";
    case "New independent attempt":
      return `New topic, same task type. ${seq[2].what} ${fade.at(-1)}`;
    default:
      return `Compare the first and the independent attempts against the success criteria. Decide whether to fade supports, keep the focus or change it, then update this plan${type.group ? " and regroup" : ""}.`;
  }
}

/** Day-by-day or week-by-week sequence that covers all seven cycle steps in order. */
export function buildSequence({ rec, type, units, shape }) {
  const slots = cycleSlots(units);
  const label = (i) => (shape === "days" ? `Day ${i + 1}` : `Week ${i + 1}`);
  const out = Array.from({ length: units }, (_, i) => ({ label: label(i), items: [] }));
  CYCLE_STEPS.forEach((step, j) =>
    out[slots[j]].items.push({ cyclePhase: step, what: stepText(step, rec, type, 0) }),
  );
  let practice = 0;
  for (let i = 0; i < units; i++)
    if (!out[i].items.length) {
      practice += 1;
      out[i].items.push({
        cyclePhase: "Guided practice",
        what: `Another guided round with the same routine. ${rec.fadePlan.steps[Math.min(practice, rec.fadePlan.steps.length - 1)]}`,
      });
    }
  return out;
}

/** Type-specific lines added to the delivery section. */
function deliveryFor(typeId, weeks, focus, areaLabel) {
  const info = PLAN_TYPES[typeId];
  const base = { ...info.delivery, weeks, notes: [] };
  const n = base.notes;
  if (typeId === "four-week-monitoring")
    n.push("Collect one short independent sample in weeks 2 and 4. Compare each with the first.");
  if (typeId === "six-to-eight-week-intervention")
    n.push(
      `Hold a midpoint review in week ${Math.ceil(weeks / 2)}: keep, adjust or change the focus using new evidence.`,
      "Set the cycle to 6 or 8 weeks; the sequence stretches to fit.",
    );
  if (typeId === "push-in")
    n.push(
      "Roles: the classroom teacher leads the content lesson; the ESOL teacher works with the group inside it.",
      "Plan 10 minutes together before the lesson to agree the language objective and the supports.",
    );
  if (typeId === "pull-out")
    n.push(
      "Preview the language of the coming content lesson, then send students back with one sentence frame or routine to use there.",
      "Use the same content topic as the class so the language transfers.",
    );
  if (typeId === "co-teaching") {
    base.coTeachingModel = "Station teaching";
    n.push(
      "Models to choose from: one teach and one assist, station teaching, parallel teaching, alternative teaching, team teaching.",
      "Agree who gives feedback on the language criteria and who on the content criteria.",
    );
  }
  if (typeId === "content-integration") {
    base.contentArea = areaLabel;
    n.push(
      `The language objective sits inside a ${areaLabel.toLowerCase()} lesson; all students see it, and the supports are available to everyone who needs them.`,
    );
  }
  if (typeId === "language-conference")
    n.push(
      "Ask the student to share a piece of recent work and say what they were trying to do.",
      "Name one thing done well in the language, agree one next move, and have the student say the goal back.",
      "Note the goal and the follow-up date in this plan.",
    );
  if (focus.topic) n.push(`Unit topic: ${focus.topic}.`);
  return base;
}

function feedbackCycle(rec) {
  return [
    {
      cyclePhase: "Feedback",
      teacher: `Give feedback within a day of the first attempt, against the success criteria, on "${rec.focus.label.toLowerCase()}".`,
      student: "Reads or listens to the feedback and says the one next move in their own words.",
    },
    {
      cyclePhase: "Revision",
      teacher: "Set aside time to revise the same piece. Check that one change was made.",
      student: "Revises the same piece with one change at a time and names what changed.",
    },
    {
      cyclePhase: "New independent attempt",
      teacher: "Give a new topic with the same task type and the last fade step of supports.",
      student: "Completes it independently and checks it against the success criteria.",
    },
    {
      cyclePhase: "Updated planning",
      teacher:
        "Compare attempts, decide to fade, continue or change the focus, and update the plan.",
      student: "Chooses a goal for the next cycle.",
    },
  ];
}

function sourceEvidenceFor({ students, domain, evidence, tags }) {
  const reported = [];
  const classroom = [];
  for (const st of students) {
    const p = profileOf(st, domain, { evidence, tags });
    reported.push({
      studentId: st.id,
      studentName: st.name,
      text:
        p.level != null
          ? `Reported ${domain} level ${p.level.toFixed(1)} (${p.cohortWords}). One score is a starting point, not a diagnosis.`
          : `No reported ${domain} level on file.`,
    });
    for (const e of evidenceItems(evidence[st.id]).filter((x) => x.domain === domain)) {
      const rubric = e.rubric?.scores
        ? ` Rubric ${e.rubric.id || ""}: ${Object.entries(e.rubric.scores)
            .map(([k, v]) => `${k} ${v}/4`)
            .join(", ")}.`
        : "";
      classroom.push({
        studentId: st.id,
        studentName: st.name,
        id: e.id || "",
        date: e.date || "",
        kind: e.kind || "",
        text: `${e.kind || "Evidence"}${e.date ? ` on ${e.date}` : ""}.${rubric}${e.note ? ` ${String(e.note).slice(0, 120)}` : ""}`.trim(),
      });
    }
  }
  return {
    reported,
    classroom: classroom.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id)),
    note: "Reported scores and classroom evidence are listed separately and are never combined.",
  };
}

/**
 * Build one draft plan.
 * `students`: workspace students being planned for (one for individual plans). `group`: optional { id, name } for a
 * group plan. `focus`: { domain (required), klu, grade, level, contentArea, contentObjective, topic, focusKey }.
 */
export function buildPlan({
  type,
  students = [],
  group = null,
  focus = {},
  cycleLength = null,
  evidence = {},
  tags = {},
  today = new Date(),
  id = null,
} = {}) {
  const info = PLAN_TYPES[type];
  if (!info) throw new TypeError(`buildPlan: type must be one of ${PLAN_TYPE_IDS.join(", ")}`);
  if (!DOMAIN_LIST.includes(focus.domain))
    throw new TypeError("buildPlan: focus.domain must be Listening, Speaking, Reading or Writing");
  if (focus.klu && !KLUS.includes(focus.klu))
    throw new TypeError("buildPlan: focus.klu must be Narrate, Inform, Explain or Argue");
  if (!students.length) throw new TypeError("buildPlan: at least one student is required");
  const klu = focus.klu || DEFAULT_KLU;
  const weeks =
    type === "six-to-eight-week-intervention"
      ? Number(cycleLength) === 8
        ? 8
        : 6
      : Math.max(1, Math.min(12, Math.floor(Number(cycleLength) || info.weeks)));
  const units = info.shape === "days" ? (type === "language-conference" ? 5 : weeks * 5) : weeks;
  const profiles = students.map((s) => profileOf(s, focus.domain, { evidence, tags }));
  const counts = new Map();
  for (const p of profiles) if (p.cohort) counts.set(p.cohort, (counts.get(p.cohort) || 0) + 1);
  const main =
    [...counts.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0]?.[0] || null;
  const inMain = profiles.filter((p) => p.cohort === main);
  const grade = focus.grade ?? inMain[0]?.grade ?? null;
  const level = focus.level ?? median(inMain.map((p) => p.level));
  const pooled = students.flatMap((s) => evidenceItems(evidence[s.id]));
  const rec = recommendOne({
    grade,
    domain: focus.domain,
    level,
    klu: focus.klu || null,
    evidence: pooled,
    focusKey: focus.focusKey || null,
    today,
  });
  const area = CONTENT_AREAS.find((a) => a.id === focus.contentArea) || CONTENT_AREAS[1];
  const names = students.map((s) => s.name);
  const who = group?.name || (names.length === 1 ? names[0] : `${names.length} students`);
  const sequence = buildSequence({ rec, type: info, units, shape: info.shape });
  const twr = rec.strategy.routines.filter((r) => r.twr);
  const twrRoutines =
    focus.domain === "Writing" && !twr.length
      ? ["because-but-so", "sentence-expansion"].map((rid) => ({ id: rid, ...ROUTINES[rid] }))
      : twr;
  const planId =
    id ||
    `plan-${type}-${hash(`${students.map((s) => s.id).join(",")}|${focus.domain}|${klu}|${new Date(today).toISOString().slice(0, 10)}`)}`;
  const end = addDays(today, weeks * 7);
  return {
    id: planId,
    version: PLAN_VERSION,
    type,
    typeLabel: info.label,
    title: `${info.label}: ${who}, ${focus.domain} (${klu})`,
    status: "draft",
    createdAt: new Date(today).toISOString(),
    participants: students.map((s) => ({ id: s.id, name: s.name })),
    groupId: group?.id || null,
    cycleId: focus.cycleId || null,
    sourceEvidence: sourceEvidenceFor({ students, domain: focus.domain, evidence, tags }),
    contentObjective: focus.contentObjective || CONTENT_APPLICATIONS[klu][area.id],
    languageObjective: languageObjectiveFor(rec, focus.topic || ""),
    wida: { ...rec.wida, contentArea: area.id },
    focus: { key: rec.focus.key, label: rec.focus.label },
    successCriteria: [...rec.successCriteria],
    sequence,
    supports: {
      tier: rec.supportTier.label,
      start: rec.supportTier.start,
      fadeSchedule: rec.fadePlan.steps,
      keepsGradeLevelDemand: DEMAND_STATEMENT,
    },
    formativeAssessment: rec.formativeAssessment,
    feedbackRevision: feedbackCycle(rec),
    cycle: [...CYCLE_STEPS],
    followUpAssessmentDate: end,
    followUpEvidence: rec.followUpEvidence,
    resources: resourcesFor(rec, { max: 5 }),
    twrRoutines,
    delivery: deliveryFor(type, weeks, focus, area.label),
    documentedAccommodations: "",
    accommodationsNote:
      "Enter only accommodations that are documented for the student. This studio never infers them.",
    teacherNotes: "",
    reviewed: false,
    reviewedAt: null,
    reviewBy: addDays(today, 14),
    basis: {
      needsConfirmation: rec.needsConfirmation,
      confirmWith: rec.confirmWith,
      explanation: rec.explanation,
      level: level ?? null,
      mixedComparability: counts.size > 1,
    },
  };
}

/** Names of required fields that are missing or empty. An empty list means the plan is complete. */
export function validatePlan(plan) {
  const missing = REQUIRED_PLAN_FIELDS.filter((k) => {
    const v = plan?.[k];
    if (v == null || v === "") return true;
    if (Array.isArray(v)) return v.length === 0;
    return false;
  });
  if (
    plan?.type &&
    PLAN_TYPES[plan.type]?.group === false &&
    plan.participants?.length !== 1 &&
    plan.type === "individual-goal"
  )
    missing.push("participants (one student)");
  if (plan?.wida?.domain === "Writing" && !plan?.twrRoutines?.length) missing.push("twrRoutines");
  return missing;
}

/** Plain-text export of one plan for copying. */
export function planText(plan) {
  const lines = [
    plan.title,
    `Cycle: ${plan.cycle.join(" > ")}`,
    `Follow-up assessment: ${plan.followUpAssessmentDate}`,
    "",
    `Content objective: ${plan.contentObjective}`,
    `Language objective: ${plan.languageObjective}`,
    `WIDA: grade cluster ${plan.wida.gradeCluster || "not set"}, ${plan.wida.domain}, ${plan.wida.klu}. ${plan.wida.chartsUrl} (${plan.wida.release})`,
    "",
    "Success criteria:",
    ...plan.successCriteria.map((c) => `- ${c}`),
    "",
    "Sequence:",
  ];
  for (const s of plan.sequence)
    for (const it of s.items) lines.push(`${s.label} [${it.cyclePhase}]: ${it.what}`);
  lines.push(
    "",
    `Supports (${plan.supports.tier}): ${plan.supports.start.join("; ")}`,
    ...plan.supports.fadeSchedule.map((f) => `- ${f}`),
    "",
    `Formative assessment: ${plan.formativeAssessment}`,
  );
  if (plan.documentedAccommodations)
    lines.push("", `Documented accommodations: ${plan.documentedAccommodations}`);
  if (plan.teacherNotes) lines.push(`Notes: ${plan.teacherNotes}`);
  return lines.join("\n");
}
