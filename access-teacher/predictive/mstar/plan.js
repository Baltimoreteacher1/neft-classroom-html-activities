// Standards-grounded instructional planning for the MSTAR lab.
//
// Input: the readiness analysis for one student (or a set of students) and the demand catalogue. Output: a plan
// a teacher can edit, print and run for a 4-, 6- or 8-week cycle. Every plan names its evidence, its standards,
// its objectives, the supports, the formative check, the independent transfer attempt, the scaffold-fading
// criterion and the review dates. Plans never contain a probability and never claim that a plan caused growth.
//
// Standards references are limited to what was read (see sources.js): MSTAR Grade 6 and Grade 7 mathematics and
// Grades 6-7 ELA/L blueprint codes, and WIDA's public framework structure. For science and social studies the
// plan names the grade-level Maryland standards by subject only, because the lab has not mapped their codes.
import { guidanceFor, levelName } from "../interpret.js";
import { demandById, languageContentClass } from "./demands.js";
import { resourcesFor } from "./resources.js";
import { SUBJECTS } from "./registry.js";

export const PLAN_VERSION = "2026-12-12.1";
export const CYCLE_WEEKS = Object.freeze([4, 6, 8]);

/** Blueprint standard codes that were actually read, by demand. `null` means: name the subject's standards only. */
const STANDARD_CODES = Object.freeze({
  "math-quantitative-relationships": { math: "6.AT.A and 6.M.3 (MSTAR Grade 6 blueprint)", m7: "7.AT.A and 7.M.3 (MSTAR Grade 7 blueprint)" },
  "math-multistep-reasoning": { math: "6.R.1 and 6.R.2 (MSTAR Grade 6 blueprint)", m7: "7.R.1 and 7.R.2 (MSTAR Grade 7 blueprint)" },
  "math-justification": { math: "6.R.3 and 6.R.4 (MSTAR Grade 6 blueprint)", m7: "7.R.3 and 7.R.4 (MSTAR Grade 7 blueprint)" },
  "math-representation": { math: "6.R.1 and 6.M.4 (MSTAR Grade 6 blueprint)", m7: "7.R.1 and 7.M.4 (MSTAR Grade 7 blueprint)" },
  "math-modeling-context": { math: "6.M.1 to 6.M.6 (MSTAR Grade 6 blueprint)", m7: "7.M.1 to 7.M.6 (MSTAR Grade 7 blueprint)" },
  "ela-inference": { ela: "RL.1 and RI.1 (MSTAR Grades 6-7 ELA blueprint)" },
  "ela-text-structure": { ela: "RI.2, RI.4 and L.4 (MSTAR Grades 6-7 ELA blueprint)" },
  "ela-evidence": { ela: "RI.1 and W.1 (MSTAR Grades 6-7 ELA blueprint)" },
  "ela-argument": { ela: "W.1 (MSTAR Grades 6-7 ELA blueprint)" },
});

/** The standards a plan cites, in plain words. */
export function standardsFor(demand, { subject, grade }) {
  const codes = STANDARD_CODES[demand.id] || {};
  const g = Number(grade);
  const academic =
    subject === "math" && (g === 6 || g === 7)
      ? codes[g === 6 ? "math" : "m7"]
      : codes[subject] || null;
  return {
    academic:
      academic ||
      `Maryland grade-level ${SUBJECTS[subject].label} standards addressed by the lesson; this lab has not mapped specific MCAP ${SUBJECTS[subject].label} codes.`,
    wida: `${SUBJECTS[subject].widaStandard}; Key Language Use: ${demand.klu.join(" and ")}; communication modes: ${demand.modes.join(", ")}.`,
  };
}

const goalFor = (demand) =>
  languageContentClass(demand) === "language-heavy"
    ? "language first, with the content held at grade level"
    : languageContentClass(demand) === "both"
      ? "content and language together"
      : "content first, with the language the task needs";

/** Success criteria: observable, countable, and possible in one class period. */
function successCriteria(demand, level) {
  const l = level ?? 3;
  const base = [
    `In a new task, the student states the ${demand.label.toLowerCase()} in ${l < 3 ? "one sentence with a frame" : "two or more sentences without a frame"}.`,
    `The student uses at least ${l < 3 ? "two" : "three"} of these words correctly: ${demand.vocabulary.slice(0, 4).join(", ")}.`,
    `The student's written explanation names the evidence (a number, a detail or a source) and says how it supports the idea.`,
  ];
  if (demand.blueprint === "reasoning" || demand.blueprint === "writing")
    base.push("The student answers a second, similar task without the support sheet, and the explanation still holds.");
  return base;
}

/** The paired diagnostic task as a plan step: the same cognitive demand, two language demands. */
const pairedTask = (demand) => ({
  title: demand.diagnostic.title,
  visual: demand.diagnostic.visual,
  written: demand.diagnostic.written,
  separates: demand.diagnostic.separates,
});

function weeklyActions(demand, weeks) {
  const g = guidanceFor(2.5);
  const steps = [
    `Week 1: Model the task aloud with the visual version. Students attempt the visual version and you record what they did.`,
    `Week 2: Teach the ${demand.functions[0]} language with the frame "${demand.frames[0]}". Students rehearse orally in pairs, then write one sentence.`,
    `Week 3: Students do the written version of the same task with the support sheet. Collect both attempts and compare.`,
    `Week 4: Remove one support and repeat a similar task. Note which students still use the frame.`,
  ];
  if (weeks >= 6) {
    steps.push("Week 5: Transfer to a different context in the same subject (new numbers, text or data) with no frame.");
    steps.push(`Week 6: Students write the explanation unaided and give feedback to a partner using the success criteria.`);
  }
  if (weeks >= 8) {
    steps.push(`Week 7: Combine this demand with one other priority demand in a longer task.`);
    steps.push(`Week 8: Independent transfer task, scored against the success criteria, then review the plan.`);
  }
  return steps;
}

function reviewDates(startISO, weeks) {
  const start = new Date(`${startISO}T12:00:00Z`);
  const at = (w) => new Date(start.getTime() + w * 7 * 86400000).toISOString().slice(0, 10);
  const rows = [
    { week: Math.min(2, weeks), what: "Check the paired task and adjust the support." },
    { week: Math.min(4, weeks), what: "Review the first unaided attempt." },
    { week: weeks, what: "Review the transfer task and decide the next cycle." },
  ];
  // One review per week: the final week keeps the cycle-review wording.
  const byWeek = new Map();
  for (const r of rows) byWeek.set(r.week, r);
  return [...byWeek.values()].sort((a, b) => a.week - b.week).map((r) => ({ week: r.week, date: at(r.week), what: r.what }));
}

/**
 * Build one student's plan. `readiness` is the object from evidence.js readiness(); `weeks` is 4, 6 or 8.
 * Everything is editable in the interface; this function only proposes.
 */
export function buildPlan({
  student,
  readiness,
  weeks = 6,
  startDate = new Date().toISOString().slice(0, 10),
  subject = readiness?.subject || "math",
  grade = readiness?.grade ?? 7,
  synthetic = false,
  includeSecond = true,
  note = "",
}) {
  const w = CYCLE_WEEKS.includes(weeks) ? weeks : 6;
  const chosen = (readiness?.priorities || []).slice(0, includeSecond ? 2 : 1);
  const priorities = chosen.length
    ? chosen
    : (readiness?.demands || []).slice(0, 1).map((d) => ({ demand: d.demand, low: d.low, status: d.status, basis: "No demand was above the student's profile; the plan keeps grade-level work and checks transfer." }));
  const order = chosen.length > 1 ? "the two priorities below run together in every week" : "one priority, so the plan can go deeper";
  const supports = [];
  for (const p of priorities) for (const s of p.demand.scaffolds) if (!supports.includes(s)) supports.push(s);
  const level = readiness?.wida?.overall ?? null;
  const guidance = guidanceFor(level);
  const plan = {
    id: `plan-${readiness?.subject || subject}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    version: PLAN_VERSION,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    synthetic,
    studentId: student?.id ?? null,
    studentName: student?.name ?? "Student",
    subject,
    subjectLabel: SUBJECTS[subject].label,
    grade,
    schoolYear: readiness?.schoolYear ?? null,
    assessment: readiness?.applicable?.entry?.label ?? null,
    assessmentStatus: readiness?.applicable?.status ?? "none",
    weeks: w,
    startDate,
    order,
    note,
    evidence: {
      wida: readiness?.wida?.hasData
        ? `${readiness.wida.record.assessmentType.replace("_", " ")} ${readiness.wida.academicYear}: ${["Listening", "Speaking", "Reading", "Writing"]
            .map((d) => `${d.slice(0, 2)} ${readiness.wida.levels[d]?.toFixed(1) ?? "—"}`)
            .join(", ")}; Overall ${readiness.wida.overall?.toFixed(1) ?? "—"} (${levelName(readiness.wida.overall)}).`
        : "No WIDA result on file.",
      academic: readiness?.academic
        ? `${readiness.academic.kind} ${readiness.academic.year}: ${readiness.standing.label}.`
        : "No academic result on file for this subject.",
      completeness: readiness?.completeness?.label ?? "Thin",
    },
    strengths: (readiness?.strengths || []).map((s) => s.text),
    priorities: priorities.map((p) => ({
      demandId: p.demand.id,
      label: p.demand.label,
      why: p.basis || p.demand.plain,
      className: languageContentClass(p.demand),
      goal: goalFor(p.demand),
    })),
    standards: priorities.map((p) => ({ demandId: p.demand.id, ...standardsFor(p.demand, { subject, grade }) })),
    objectives: priorities.map((p) => ({
      demandId: p.demand.id,
      content: `Students explain ${p.demand.label.toLowerCase()} in grade-level ${SUBJECTS[subject].label.toLowerCase()} work.`,
      language: `Students use ${p.demand.functions.join(", ")} with the words ${p.demand.vocabulary.slice(0, 5).join(", ")}.`,
    })),
    successCriteria: priorities.flatMap((p) => successCriteria(p.demand, level)),
    weeks: w,
    weeklyActions: priorities.flatMap((p) => weeklyActions(p.demand, w)),
    strategies: [
      guidance?.sentence ? `Sentence support: ${guidance.sentence}` : "Sentence frames with a word bank.",
      "Oral rehearsal before writing, in pairs.",
      "Visual first, then written, so the content is visible before the language is judged.",
      "Because / but / so routine to connect evidence and reason.",
    ],
    studentExamples: priorities.map((p) => ({
      demandId: p.demand.id,
      frames: p.demand.frames,
      words: p.demand.vocabulary,
      task: p.demand.classroomTask,
    })),
    vocabulary: [...new Set(priorities.flatMap((p) => p.demand.vocabulary))].slice(0, 12),
    languageFunctions: [...new Set(priorities.flatMap((p) => p.demand.functions))],
    supports,
    formative: priorities.map((p) => ({ demandId: p.demand.id, ...pairedTask(p.demand) })),
    feedbackLoop: [
      "Give feedback against one success criterion at a time.",
      "The student revises the same written response, keeping the first draft.",
      "The student tries a similar task, unaided, and you compare it with the first attempt.",
    ],
    transfer: {
      task: priorities[0]
        ? `A new ${SUBJECTS[subject].label.toLowerCase()} task of the same kind: ${priorities[0].demand.diagnostic.written.prompt}`
        : "A new grade-level task in this subject.",
      criteria: priorities[0] ? successCriteria(priorities[0].demand, level).slice(0, 2) : [],
    },
    fadeCriteria: priorities.map((p) => ({
      demandId: p.demand.id,
      fade: p.demand.fadeWhen,
      keep: `Keep the visual support and the word bank for as long as the student needs them; a support that is still needed is not a failure.`,
    })),
    monitoring: {
      measure: priorities.map((p) => `${p.demand.label}: ${p.demand.diagnostic.written.lookFors.slice(0, 2).join("; ")}`),
      cadence: "One short evidence note per week; one independent transfer attempt per cycle.",
      note: "A plan is not evidence of growth. Only the student's own later attempts are.",
    },
    reviewDates: reviewDates(startDate, w),
    resources: [
      ...new Map(
        priorities.flatMap((p) => resourcesFor({ subject, grade, demandId: p.demand.id, limit: 2 })).map((r) => [r.id, r]),
      ).values(),
    ],
    originalActivity: priorities.map((p) => ({
      demandId: p.demand.id,
      title: p.demand.classroomTask.title,
      steps: p.demand.classroomTask.steps,
      editable: true,
    })),
    limitations: [
      "This plan is a proposal from a teacher tool, not a diagnosis, an IEP or a 504 plan.",
      "Classroom supports are not testing accommodations. Any testing accommodation comes from the student's approved plan.",
      synthetic ? "This plan uses fictional demonstration data. Do not share it as a student record." : "",
      "No part of this plan predicts a state score.",
    ].filter(Boolean),
  };
  return plan;
}

/** A plan for a group, built from the shared priority rather than from the WIDA Overall score alone. */
export function buildGroupPlan({ group, students, weeks = 6, startDate = new Date().toISOString().slice(0, 10), subject = "math" }) {
  const members = group.members.map((m) => m.student || m);
  const lead = group.members[0]?.readiness || null;
  const demand = demandById(group.demandId) || null;
  const memberIds = new Set(members.map((m) => m.id));
  const shared = {
    ...(lead || {}),
    priorities: demand ? [{ demand, low: group.low, status: "may-limit", basis: group.rationale }] : [],
    strengths: [],
    subject,
  };
  const plan = buildPlan({
    student: { id: null, name: group.name },
    readiness: shared,
    weeks,
    startDate,
    subject,
    grade: group.grade ?? lead?.grade ?? 7,
    includeSecond: false,
    note: `Temporary group of ${memberIds.size}: regroup when the fade criterion is met.`,
  });
  return { ...plan, kind: "group", memberIds: [...memberIds], groupId: group.id, groupName: group.name };
}

/** A whole-class plan for the two demands that the most students need. */
export function buildClassPlan({ students, bundles, weeks = 6, startDate = new Date().toISOString().slice(0, 10), subject = "math" }) {
  const counts = new Map();
  for (const st of students) {
    const r = bundles[st.id]?.readinessBySubject?.[subject];
    for (const p of r?.priorities || []) counts.set(p.demand.id, (counts.get(p.demand.id) || 0) + 1);
  }
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2);
  const demandRows = top.map(([id, n]) => ({ demand: demandById(id), n })).filter((r) => r.demand);
  const base = demandRows[0]?.demand;
  const readiness = {
    subject,
    grade: bundles[students[0]?.id]?.grade ?? 7,
    priorities: demandRows.map((r) => ({ demand: r.demand, low: 0, status: "may-limit", basis: `${r.n} of ${students.length} students show this demand above their WIDA profile.` })),
    strengths: [],
    wida: { hasData: false, levels: {} },
    completeness: { label: "Class" },
    applicable: bundles[students[0]?.id]?.readinessBySubject?.[subject]?.applicable,
  };
  const plan = buildPlan({
    student: { id: null, name: "Whole class" },
    readiness,
    weeks,
    startDate,
    subject,
    grade: readiness.grade,
    includeSecond: demandRows.length > 1,
    note: `${demandRows.length} shared priorit${demandRows.length === 1 ? "y" : "ies"} across ${students.length} students.`,
  });
  return { ...plan, kind: "class", classSize: students.length };
}

/**
 * Cross-content coordination: one shared language priority, four subject-specific tasks, and two short actions
 * for the ESOL teacher and the content teachers. This replaces four separate plans with one brief.
 */
export function crossContentBrief({ subjectPriorities, weeks = 6 }) {
  const por = subjectPriorities || {};
  const available = Object.keys(por).filter((s) => por[s]?.length);
  const counts = new Map();
  for (const s of available)
    for (const p of por[s]) {
      const id = p.demand?.id || p.demandId;
      const klu = p.demand?.klu?.[0] || "";
      const key = klu || id;
      if (!counts.has(key)) counts.set(key, { key, klu, subjects: [], tasks: [] });
      counts.get(key).subjects.push(s);
      counts.get(key).tasks.push({ subject: s, task: p.demand?.classroomTask });
    }
  const best = [...counts.values()].sort((a, b) => b.subjects.length - a.subjects.length)[0] || null;
  return {
    version: PLAN_VERSION,
    weeks,
    shared: best,
    esol: best
      ? [
          `Model the ${best.klu} language first in the ESOL block: frames, oral rehearsal and one written paragraph.`,
          `Send the content teachers one sentence stem and two words from ${best.subjects.map((s) => SUBJECTS[s].label).join(" and ")}.`,
        ]
      : ["Choose one language function to carry across two subjects this week."],
    content: best
      ? best.subjects.map((s) => ({
          subject: s,
          label: SUBJECTS[s].label,
          task: best.tasks.find((t) => t.subject === s)?.task,
          note: `Keep the ${SUBJECTS[s].label.toLowerCase()} content at grade level; change only how much language the task asks for.`,
        }))
      : [],
    caution:
      "Coordination is a plan, not an effect. A shared language goal does not show that the arrangement caused growth.",
  };
}
