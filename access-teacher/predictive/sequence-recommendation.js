// Instructional suggestions only. Never converts scores or infers mastery, placement, or a WIDA level.
// WIDA: https://wida.wisc.edu/assess/access/scores-reports (reviewed 2026-12-10).
// Domain levels describe grade-specific performance; use classroom observations to confirm support.
import { recordsOf } from "./records.js";

export const SEQUENCE_UNITS = Object.freeze([
  ["belong", "Join in and ask for help"], ["describe", "Describe clearly"],
  ["sequence", "Tell events in order"], ["main-idea", "Find and share the main idea"],
  ["compare", "Compare ideas"], ["cause", "Explain causes"],
  ["evidence", "Use evidence"], ["argue", "Make a case"],
]);
export const SEQUENCE_DOMAINS = Object.freeze(["Listening", "Speaking", "Reading", "Writing"]);
export const SEQUENCE_SUPPORTS = Object.freeze([
  ["scaffold", "More help: model, frame and word bank"],
  ["guided", "Some help: prompts and a frame"],
  ["independent", "Try first, then open help as needed"],
]);
export const SEQUENCE_BANDS = Object.freeze([["K", "Kindergarten"], ["1", "Grade 1"], ["2-3", "Grades 2–3"], ["4-5", "Grades 4–5"], ["6-8", "Grades 6–8"]]);
const DAY = 864e5;
const isLevel = (v) => typeof v === "number" && Number.isFinite(v) && v >= 1 && v <= 6 && Math.abs(v * 10 - Math.round(v * 10)) < 1e-8;
const dateOf = (r) => r.administrationDate || (/^\d{4}-\d{2}$/.test(r.academicYear || "") ? `${Number(r.academicYear.slice(0, 4)) + 1}-06-30` : "");
const stamp = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return null;
  const at = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(at) && new Date(at).toISOString().slice(0, 10) === value ? at : null;
};
export function sequenceBand(grade) {
  if (grade === "K" || grade === 0 || grade === "0") return "K";
  const n = typeof grade === "number" ? grade : /^[1-8]$/.test(String(grade)) ? Number(grade) : null;
  return n === 1 ? "1" : n >= 2 && n <= 3 ? "2-3" : n >= 4 && n <= 5 ? "4-5" : n >= 6 && n <= 8 ? "6-8" : null;
}
const annual = (r) => ["ACCESS", "KINDERGARTEN_ACCESS"].includes(r.assessmentType);
const supportFor = (level) => level < 3 ? "scaffold" : level < 5 ? "guided" : "independent";

/** Does not read storage. State is the teacher's selected workspace, already matched to student.id. */
export function recommendSequence({ student, state = {}, today = new Date(), focus: requestedFocus } = {}) {
  const now = today instanceof Date ? today.getTime() : Date.parse(today);
  const warnings = [];
  // Legacy rows with no assessment field are documented ACCESS rows. An explicit unknown
  // assessment must never inherit recordsOf's legacy fallback to ACCESS.
  const safeStudent = student ? { ...student, official: (student.official || []).filter((r) => r && (!r.assessment || ["ACCESS", "KINDERGARTEN_ACCESS"].includes(r.assessment))) } : null;
  const records = safeStudent ? recordsOf(safeStudent) : [];
  const official = records.filter(annual).filter((r) => {
    const at = stamp(dateOf(r));
    const start = Number(String(r.academicYear).slice(0, 4));
    const currentStart = new Date(now).getUTCMonth() >= 6 ? new Date(now).getUTCFullYear() : new Date(now).getUTCFullYear() - 1;
    return Number.isFinite(start) && start <= currentStart && (at == null || at <= now + DAY);
  });
  const rec = official.at(-1) || null;
  if (!rec) warnings.push("No usable ACCESS domain report is on file. Start with the shared path and choose support from classroom work.");
  const available = rec ? SEQUENCE_DOMAINS.filter((d) => rec.domains[d]?.status === "reported" && isLevel(rec.domains[d]?.level)) : [];
  if (rec && available.length < 4) warnings.push(`${4 - available.length} domain${available.length === 3 ? " is" : "s are"} missing or invalid. Missing results are never treated as low scores.`);
  if (rec?.sourceVerified === false) warnings.push("This report's source is unverified. Check it against the score report before using the suggestion.");
  const at = rec && stamp(dateOf(rec));
  const stale = at == null || now - at > 548 * DAY;
  if (rec && stale) warnings.push("This report is older than 18 months or has no usable report date. Confirm the starting support with recent classroom work.");
  if (rec && !rec.administrationDate) warnings.push("No administration date is recorded; the report-year end is used only to check age.");
  const minimum = available.length ? Math.min(...available.map((d) => rec.domains[d].level)) : null;
  const tied = available.filter((d) => rec.domains[d].level === minimum);
  const goals = Array.isArray(state.goals?.[student?.id]) ? state.goals[student.id] : [];
  const goal = [...goals].reverse().find((g) => SEQUENCE_DOMAINS.includes(g.domain));
  const cycles = Object.values(state.cycles || {}).filter((c) => c?.status === "active" && c.studentIds?.includes(student?.id) && SEQUENCE_DOMAINS.includes(c.focus?.domain));
  const cycle = cycles.sort((a, b) => String(a.startDate || "").localeCompare(String(b.startDate || ""))).at(-1);
  const chosenFocus = SEQUENCE_DOMAINS.includes(requestedFocus) ? requestedFocus : null;
  const focus = chosenFocus || cycle?.focus.domain || goal?.domain || tied[0] || "Writing";
  const focusLevel = available.includes(focus) ? rec.domains[focus].level : null;
  const canUseScore = focusLevel != null && !stale && rec.sourceVerified !== false;
  const support = canUseScore ? supportFor(focusLevel) : "guided";
  const kluUnit = { Narrate: "sequence", Inform: "main-idea", Explain: "cause", Argue: "argue" };
  const unit = kluUnit[cycle?.focus?.klu] || "belong";
  const evidence = (Array.isArray(state.evidence?.[student?.id]) ? state.evidence[student.id] : [])
    .filter((e) => e?.domain === focus && stamp(e.date) != null && stamp(e.date) <= now && now - stamp(e.date) <= 90 * DAY)
    .sort((a, b) => a.date.localeCompare(b.date));
  const recent = evidence.at(-1);
  const observed = { high: "more help", some: "some help", none: "no help" }[recent?.supportLevel];
  const reason = chosenFocus ? `The teacher selected ${focus} as the practice emphasis.` : cycle ? `An active classroom learning cycle focuses on ${focus}.`
    : goal ? `The teacher's saved goal focuses on ${focus}.`
    : tied.length ? `${tied.join(" and ")} ${tied.length > 1 ? "share the lowest reported domain level" : "has the lowest reported domain level"} on the latest usable ACCESS report. This is a starting emphasis to review.`
    : "There is no score-based emphasis yet. All four skills remain in every lesson.";
  return {
    focus, support, unit, week: 1,
    band: sequenceBand(student?.grade) || sequenceBand(rec?.grade) || "6-8",
    gradeKnown: Boolean(sequenceBand(student?.grade) || sequenceBand(rec?.grade)),
    reason, warnings,
    report: rec ? { assessment: rec.assessmentType, year: rec.academicYear, date: rec.administrationDate, testedGrade: rec.grade, level: focusLevel } : null,
    tied, evidenceCount: evidence.length,
    evidenceNote: recent ? `${evidence.length} classroom observation${evidence.length === 1 ? "" : "s"} in this domain in the last 90 days. The latest is dated ${recent.date}${observed ? ` and records ${observed}` : ""}. Review it before choosing support.` : "No recent classroom observation is linked to this student and domain. The student's browser practice is not automatically linked to the roster.",
    reviewRequired: !canUseScore,
  };
}

/** Strict pedagogical allowlist: scores, names, roster IDs and notes cannot enter a shared URL. */
export function sequenceLink(selection = {}, audience = "teacher") {
  const band = SEQUENCE_BANDS.some(([id]) => id === selection.band) ? selection.band : "6-8";
  const focus = SEQUENCE_DOMAINS.includes(selection.focus) ? selection.focus : "Writing";
  const support = SEQUENCE_SUPPORTS.some(([id]) => id === selection.support) ? selection.support : "guided";
  const unit = SEQUENCE_UNITS.some(([id]) => id === selection.unit) ? selection.unit : "belong";
  const week = Number.isInteger(Number(selection.week)) && Number(selection.week) >= 1 && Number(selection.week) <= 4 ? String(Number(selection.week)) : "1";
  return `/access-practice-lab/learning-path?${new URLSearchParams({ grades: band, for: ["teacher", "student", "family"].includes(audience) ? audience : "teacher", focus, support, unit, week })}`;
}
