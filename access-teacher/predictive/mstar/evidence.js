// Evidence assembly for the MSTAR lab.
//
// The lab never asks for a second copy of data the Teacher Hub already holds. WIDA results come from the same
// stores the Data Studio reads (../store.js), through the same record schema (../records.js) and the same
// comparability rules (../rules.js, ../interpret.js). Academic and instructional evidence the hub does not hold
// (MCAP/MSTAR results, benchmarks, short formative tasks) is kept beside it, per mode, on this device only.
//
// Every function here returns observation and plain-language reasoning. None of them returns a probability: the
// subject forecast ladder lives in models.js and stays closed until a validated model exists.
import { domainProfile, guidanceFor, levelName, comparableSteps } from "../interpret.js";
import { recordsOf } from "../records.js";
import { DOMAINS } from "../rules.js";
import { read, write } from "../store.js";
import { demandPressure, demandsFor, languageContentClass } from "./demands.js";
import { applicableAssessments, schoolYearOf } from "./registry.js";

export const EVIDENCE_VERSION = "2026-12-12.1";

export const KEYS = Object.freeze({
  academicReal: "accessTeacher:v1:mstar:academic:real",
  academicDemo: "accessTeacher:v1:mstar:academic:demo",
  plansReal: "accessTeacher:v1:mstar:plans:real",
  plansDemo: "accessTeacher:v1:mstar:plans:demo",
  obsReal: "accessTeacher:v1:mstar:observations:real",
  obsDemo: "accessTeacher:v1:mstar:observations:demo",
});
const key = (base, mode) => (mode === "demo" ? `${base}Demo` : `${base}Real`);
const academicKey = (mode) => key("accessTeacher:v1:mstar:academic:", mode);
const plansKey = (mode) => key("accessTeacher:v1:mstar:plans:", mode);
const obsKey = (mode) => key("accessTeacher:v1:mstar:observations:", mode);

/** Every key the lab owns; ../store.js backup and delete-everything cover them too. */
export const OWNED_KEYS = Object.freeze(Object.values(KEYS));

export const loadAcademic = (mode) => read(academicKey(mode), []);
export const saveAcademic = (mode, list) => write(academicKey(mode), list);
export const loadPlans = (mode) => read(plansKey(mode), {});
export const savePlans = (mode, plans) => write(plansKey(mode), plans);
export const loadObservations = (mode) => read(obsKey(mode), {});
export const saveObservations = (mode, obs) => write(obsKey(mode), obs);

/** Academic evidence record. Scores are entered by the teacher from a score report; the lab never invents one. */
export const ACADEMIC_KINDS = Object.freeze([
  { id: "MCAP", label: "MCAP", subjects: ["math", "ela", "science", "social"] },
  { id: "MSTAR", label: "MSTAR", subjects: ["math", "ela", "science", "social"] },
  { id: "benchmark", label: "District benchmark", subjects: ["math", "ela", "science", "social"] },
  { id: "MAP", label: "MAP Growth", subjects: ["math", "ela", "science"] },
  { id: "iReady", label: "i-Ready", subjects: ["math", "ela"] },
  { id: "curriculum", label: "Curriculum assessment", subjects: ["math", "ela", "science", "social"] },
  { id: "formative", label: "Short formative task", subjects: ["math", "ela", "science", "social"] },
]);

export const academicKind = (id) => ACADEMIC_KINDS.find((k) => k.id === id) || null;

/** The most recent academic record for a student and subject, and its stated performance band. */
export function latestAcademic(list, studentId, subject) {
  return (
    list
      .filter((r) => r.studentId === studentId && (!subject || r.subject === subject))
      .sort((a, b) => `${a.year}${a.date || ""}`.localeCompare(`${b.year}${b.date || ""}`))
      .at(-1) || null
  );
}

/** "Met the standard" / "Not yet" / "Unknown" from an MCAP-style level. No conversion, no inference. */
export function standingOf(record) {
  if (!record) return { status: "none", label: "No academic record", meets: null };
  if (record.level != null) {
    const meets = record.level >= 3;
    return {
      status: meets ? "meets" : "not-yet",
      label: record.level === 4 ? "Exceeded the standard" : record.level === 3 ? "Met the standard" : record.level === 2 ? "Partially met the standard" : "Did not meet the standard",
      meets,
      basis: "The level you entered from the score report.",
    };
  }
  if (record.percent != null)
    return {
      status: record.percent >= 60 ? "meets" : "not-yet",
      label: `${Math.round(record.percent)}% correct`,
      meets: record.percent >= 60,
      basis: "The percent you entered; 60% is this lab's display threshold, not a state standard.",
    };
  return { status: "score-only", label: "Score on file, no band", meets: null };
}

/** WIDA evidence for one student, read from the hub's stores with the studio's own comparability rules. */
export function widaEvidence(student) {
  const records = recordsOf(student || {});
  const annual = records.filter((r) => !r.assessmentType.startsWith("MODEL"));
  const latest = annual.at(-1) || records.at(-1) || null;
  const levels = {};
  const scales = {};
  const sems = {};
  if (latest) {
    for (const d of DOMAINS) {
      levels[d] = latest.domains[d]?.level ?? null;
      scales[d] = latest.domains[d]?.scale ?? null;
      sems[d] = latest.domains[d]?.sem ?? null;
    }
  }
  const profile = latest ? domainProfile(latest) : null;
  const steps = comparableSteps(student || {});
  return {
    hasData: Boolean(latest),
    record: latest,
    count: records.length,
    levels,
    scales,
    sems,
    overall: latest?.composites?.Overall?.level ?? null,
    overallScale: latest?.composites?.Overall?.scale ?? null,
    academicYear: latest?.academicYear ?? null,
    grade: latest?.grade ?? null,
    levelVersion: latest?.levelVersion ?? null,
    scaleVersion: latest?.scaleVersion ?? null,
    verified: latest ? latest.sourceVerified !== false : false,
    profile,
    steps,
    guidance: latest ? guidanceFor(latest.composites?.Overall?.level ?? null) : null,
  };
}

/** A planning band from the reported level. Wording only; the level itself is never recomputed. */
export function bandOf(level) {
  if (level == null) return { id: "none", label: "No level on file" };
  if (level < 2) return { id: "entering", label: "Entering" };
  if (level < 3) return { id: "emerging", label: "Emerging" };
  if (level < 4) return { id: "developing", label: "Developing" };
  if (level < 5) return { id: "expanding", label: "Expanding" };
  return { id: "bridging", label: "Bridging or Reaching" };
}

/**
 * The instructional readiness analysis for one student and subject. This is available for every student with any
 * WIDA record and for every subject, including subjects with no state test at that grade.
 */
export function readiness({ student, subject, schoolYear = schoolYearOf(), academic = [], gradeOverride = null, courses = [] }) {
  const wida = widaEvidence(student);
  const grade = gradeOverride ?? wida.grade ?? null;
  const applicable = applicableAssessments({ grade: grade ?? 7, schoolYear, subjects: [subject], courses })[0] || null;
  const demands = demandsFor(subject, grade ?? 7);
  const rows = demands.map((d) => {
    const pressure = demandPressure(d, wida.levels);
    return { demand: d, ...pressure, class: languageContentClass(d) };
  });
  const limiting = rows.filter((r) => r.status === "may-limit");
  const unknown = rows.filter((r) => r.status === "unknown");
  const academicRecord = latestAcademic(academic, student?.id, subject);
  const standing = standingOf(academicRecord);
  const priorities = [...limiting].sort(
    (a, b) => weight(b.demand) - weight(a.demand) || a.low - b.low,
  );
  const strengths = DOMAINS.filter((d) => (wida.levels[d] ?? -1) >= 3.5).map((d) => ({
    domain: d,
    level: wida.levels[d],
    text: `${d} ${wida.levels[d].toFixed(1)} (${levelName(wida.levels[d])})`,
  }));
  const domainNeeds = DOMAINS.filter((d) => wida.levels[d] != null && wida.levels[d] < 3.0).map((d) => ({
    domain: d,
    level: wida.levels[d],
  }));
  const completeness = evidenceCompleteness({ wida, academicRecord, student });
  return {
    subject,
    schoolYear,
    grade,
    wida,
    band: bandOf(wida.overall),
    applicable,
    demands: rows,
    limiting,
    unknown,
    priorities,
    strengths,
    domainNeeds,
    academic: academicRecord,
    standing,
    completeness,
    differentiation: differentiate({ wida, academicRecord, standing, limiting }),
    generatedAt: new Date().toISOString(),
  };
}

const weight = (demand) =>
  demand.blueprint === "reasoning" || demand.blueprint === "writing"
    ? 3
    : demand.blueprint === "modeling"
      ? 2
      : 1;

/**
 * Which additional evidence would most improve the teacher's understanding. Transparent rules, ordered by what
 * the lab can actually do something with. No value-of-information number is computed: there is no outcome model
 * to compute it from, and the lab says so (see models.js).
 */
export function evidenceGaps({ wida, academicRecord, student }) {
  const gaps = [];
  for (const d of DOMAINS)
    if (wida.levels[d] == null)
      gaps.push({
        id: `wida-${d.toLowerCase()}`,
        what: `${d} level`,
        why: "The score report has no level for this domain, so the profile is incomplete.",
        how: "Add the domain level from the official score report.",
        effort: "2 minutes",
      });
  if (wida.hasData && !wida.verified)
    gaps.push({
      id: "verify-wida",
      what: "Verified ACCESS result",
      why: "This result is not marked verified against the score report.",
      how: "Open the report and check the four domain levels and the Overall level.",
      effort: "3 minutes",
    });
  if (!academicRecord)
    gaps.push({
      id: "academic",
      what: "One academic result",
      why: "No MCAP, benchmark or curriculum result is on file for this subject, so content standing is unknown.",
      how: "Enter the latest score from the student's record, or skip it and rely on the paired diagnostic tasks.",
      effort: "2 minutes",
    });
  gaps.push({
    id: "paired-task",
    what: "A paired diagnostic task",
    why: "Two short tasks — one visual, one written — separate a language barrier from a content gap.",
    how: "Use the paired task on the subject page; record what the student did in each version.",
    effort: "10 minutes of class time",
  });
  if (!wida.steps.length && wida.count >= 1)
    gaps.push({
      id: "second-year",
      what: "A second comparable WIDA result",
      why: "One report supports description only. Growth needs two comparable reports, and the 2025-26 reset makes earlier years incomparable.",
      how: "Nothing to do now: the next ACCESS administration adds it.",
      effort: "annual",
    });
  return gaps;
}

/** A count of what is on file, with the shortfall named. Used by the readiness indicator. */
export function evidenceCompleteness({ wida, academicRecord, student, observations = [] }) {
  const items = [
    { id: "wida", label: "ACCESS or MODEL result", present: wida.hasData, weight: 3 },
    { id: "domains", label: "All four domain levels", present: DOMAINS.every((d) => wida.levels[d] != null), weight: 3 },
    { id: "verified", label: "Result checked against the score report", present: Boolean(wida.hasData && wida.verified), weight: 1 },
    { id: "academic", label: "Academic result for this subject", present: Boolean(academicRecord), weight: 2 },
    { id: "observation", label: "At least one classroom observation", present: observations.length > 0, weight: 2 },
    { id: "transfer", label: "An independent transfer task", present: observations.some((o) => o.kind === "transfer"), weight: 1 },
  ];
  const total = items.reduce((s, i) => s + i.weight, 0);
  const have = items.reduce((s, i) => s + (i.present ? i.weight : 0), 0);
  const missing = items.filter((i) => !i.present);
  return {
    items,
    have,
    total,
    ratio: total ? have / total : 0,
    label: total && have / total >= 0.75 ? "Strong" : have / total >= 0.4 ? "Partial" : "Thin",
    missing,
  };
}

/**
 * Content or language? The lab may say "the task's language may be the barrier" only when the student showed the
 * content another way. WIDA scores alone never decide this.
 */
export function differentiate({ wida, academicRecord, standing, limiting }) {
  const languageLow = limiting.length > 0;
  const contentKnown = standing.meets === true;
  const contentLow = standing.meets === false;
  const hasContent = Boolean(academicRecord);
  if (contentKnown && languageLow)
    return {
      id: "language-may-limit",
      label: "Content shown; language may limit expression",
      text: `This student met the standard on ${academicRecord.kind} while ${limiting.length} assessment demand${limiting.length === 1 ? "" : "s"} load language beyond their current WIDA profile. Plan the written explanation, not the concept, as the first target.`,
      evidence: [academicRecord.kind, `lowest domain ${Math.min(...DOMAINS.map((d) => wida.levels[d] ?? 6)).toFixed(1)}`],
    };
  if (contentLow && !languageLow)
    return {
      id: "content-need",
      label: "Content need, language profile sufficient",
      text: `The latest ${academicRecord.kind} result is below the standard while the WIDA profile meets the language demands this lab maps. Plan content reteaching, and check the result is recent before acting on it.`,
      evidence: [academicRecord.kind],
    };
  if (contentLow && languageLow)
    return {
      id: "combined",
      label: "Both content and language need support",
      text: "The academic result is below the standard and the language demands are also above the current WIDA profile. Teach the content with the language built in and check again with a paired task; do not assume one cause.",
      evidence: [academicRecord.kind],
    };
  if (!hasContent)
    return {
      id: "insufficient-evidence",
      label: "Not enough evidence to separate content from language",
      text: "No academic result is on file, so the lab cannot say whether a difficulty is about content or about language. Use one paired diagnostic task before deciding, or enter the latest academic score.",
      evidence: [],
    };
  return {
    id: "not-indicated",
    label: "No gap indicated by the evidence on file",
    text: "The academic result meets the standard and the language demands this lab maps are within the current WIDA profile. Keep grade-level instruction and monitor with a transfer task.",
    evidence: [academicRecord.kind],
  };
}

/** Everything the workspace needs for one student, in one object. */
export function studentBundle({ student, schoolYear = schoolYearOf(), academic = [], observations = [], subjects = ["math", "ela", "science", "social"], courses = [] }) {
  const wida = widaEvidence(student);
  const grade = wida.grade ?? 7;
  const applicability = applicableAssessments({ grade, schoolYear, subjects, courses });
  const readinessBySubject = Object.fromEntries(
    subjects.map((subject) => [subject, readiness({ student, subject, schoolYear, academic, courses })]),
  );
  const myObs = observations.filter((o) => o.studentId === student?.id);
  for (const s of subjects)
    readinessBySubject[s].completeness = evidenceCompleteness({
      wida,
      academicRecord: readinessBySubject[s].academic,
      student,
      observations: myObs,
    });
  const allGaps = new Map();
  for (const s of subjects)
    for (const g of evidenceGaps({ wida, academicRecord: readinessBySubject[s].academic, student }))
      if (!allGaps.has(g.id)) allGaps.set(g.id, g);
  return {
    student,
    wida,
    grade,
    applicability,
    readinessBySubject,
    gaps: [...allGaps.values()],
    observations: myObs,
    strengths: DOMAINS.filter((d) => (wida.levels[d] ?? -1) >= 3.5),
    priorities: topPriorities(readinessBySubject),
  };
}

/** The two or three demands that matter most across subjects, with the subject they came from. */
function topPriorities(bySubject) {
  const rows = Object.values(bySubject).flatMap((r) =>
    r.priorities.map((p) => ({ subject: r.subject, ...p })),
  );
  const seen = new Set();
  return rows
    .sort((a, b) => weight(b.demand) - weight(a.demand) || a.low - b.low)
    .filter((p) => {
      if (seen.has(p.demand.id)) return false;
      seen.add(p.demand.id);
      return true;
    })
    .slice(0, 3);
}

/** Class-level distribution of reported Overall levels, split by compatibility era so nothing is joined. */
export function classDistribution(students) {
  const groups = new Map();
  let missing = 0;
  for (const st of students) {
    const w = widaEvidence(st);
    if (!w.hasData) {
      missing++;
      continue;
    }
    const k = `${w.levelVersion}|${w.academicYear}`;
    if (!groups.has(k))
      groups.set(k, { levelVersion: w.levelVersion, academicYear: w.academicYear, levels: [] });
    if (w.overall != null) groups.get(k).levels.push({ student: st, level: w.overall, band: bandOf(w.overall) });
  }
  return {
    groups: [...groups.values()].map((g) => ({
      ...g,
      n: g.levels.length,
      bands: g.levels.reduce((acc, r) => {
        acc[r.band.id] = (acc[r.band.id] || 0) + 1;
        return acc;
      }, {}),
    })),
    missing,
    total: students.length,
  };
}
