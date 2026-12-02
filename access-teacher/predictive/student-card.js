// Per-student card model: one latest result as five score views (Listening, Speaking, Reading, Writing,
// Overall), the Overall proficiency level, and growth between the last two comparable results, each with a
// plain-language "what this means" sentence. Pure: no DOM.
//
// Statistics layer: interpret.js (domainProfile, comparableSteps) owns every verdict here, because it is the
// layer the views already use. The single-score band comes from stat-growth.js scoreBand, which is
// consistent with it: the same 1.96 multiplier, the same reported-SEM-only rule, and growth significance
// comes from comparableSteps().beyondError, which equals stat-growth comparableChange() (tests pin that).
// A margin of error is shown ONLY when the teacher supplied an SEM; none is ever estimated or defaulted.
import { comparableSteps, domainProfile, guidanceFor, levelName } from "./interpret.js";
import { recordsOf } from "./records.js";
import { ASSESSMENTS, COMPOSITE_INFO, DOMAINS } from "./rules.js";
import { growthPoint, scoreBand } from "./stat-growth.js";

export const CARD_KEYS = Object.freeze([...DOMAINS, "Overall"]);
const Z = 1.96;
const fmt1 = (x) => Number(x).toFixed(1);
const when = (r) => r.administrationDate || r.academicYear;
export const NO_MARGIN = "No margin of error was supplied, so this score is shown without a range.";

/** What this means, for one score of one record. */
export function scoreMeaning(v) {
  const label = v.key;
  if (v.status === "not-assessed")
    return `${label} was not assessed, so there is nothing to read here.`;
  if (v.level == null && v.scale == null && v.calculatedScale == null) return `No ${label} score is on file.`;
  const parts = [];
  if (v.level != null) {
    const name = levelName(v.level);
    parts.push(
      v.key === "Overall"
        ? `Overall is reported at Level ${fmt1(v.level)} (${name}). ${COMPOSITE_INFO.Overall.means}`
        : `${label} is reported at Level ${fmt1(v.level)} (${name}).`,
    );
  } else if (v.calculatedScale != null && v.scale == null)
    parts.push(
      `${label} has no reported score. A scale score of ${v.calculatedScale} was calculated from the domain scale scores for illustration. It is not an official score and has no level.`,
    );
  else parts.push(`${label} has a scale score of ${v.scale} and no reported level.`);
  if (v.band)
    parts.push(
      `With the margin of error you entered, the true score is likely between ${v.band[0]} and ${v.band[1]} (about 95% confidence). Treat differences smaller than that range with caution.`,
    );
  else if (v.scale != null) parts.push(NO_MARGIN);
  else parts.push("There is no scale score, so no margin of error applies.");
  const g = v.key === "Overall" ? null : guidanceFor(v.level);
  if (g) parts.push(`A good starting point is a task that asks students to ${g.functions}.`);
  return parts.join(" ");
}

/** One score of a record with its band: shown only when a scale score AND a reported SEM are on file. */
export function scoreView(record, key) {
  const s = record.domains[key] ?? record.composites[key];
  const raw = scoreBand(growthPoint(record, key), Z);
  const band = raw ? [Math.round(raw[0]), Math.round(raw[1])] : null;
  const v = {
    key,
    level: s.level,
    levelName: levelName(s.level),
    scale: s.scale,
    sem: s.sem,
    calculatedScale: s.calculatedScale ?? null,
    status: s.status,
    band,
    margin: band ? Math.round(Z * s.sem) : null,
  };
  return { ...v, text: scoreMeaning(v) };
}

const stepWord = (n) => (n > 0 ? "rose" : n < 0 ? "fell" : "stayed the same");

/** What this means, for one growth row of a comparableSteps() step. */
export function growthMeaning(row) {
  const k = row.key;
  if (row.scaleChange != null) {
    const n = row.scaleChange;
    const move =
      n === 0
        ? `${k} scale score stayed at ${row.from.scale}.`
        : `${k} scale score ${stepWord(n)} ${Math.abs(n)} points (${row.from.scale} to ${row.to.scale}).`;
    if (row.beyondError == null)
      return `${move} No margin of error was supplied for one or both results, so the studio cannot say whether this is more than normal score variation.`;
    const margin = Math.round(Z * row.se);
    return `${move} ${
      row.beyondError
        ? `That is larger than the combined margin of error (${margin} points), so it is more than normal score variation.`
        : `That is within the combined margin of error (${margin} points), so it cannot be told apart from normal score variation.`
    }`;
  }
  if (row.levelChange != null) {
    const n = row.levelChange;
    return `${k} level ${
      n === 0
        ? `stayed at ${fmt1(row.from.level)}.`
        : `${stepWord(n)} from ${fmt1(row.from.level)} to ${fmt1(row.to.level)} (${n > 0 ? "+" : ""}${fmt1(n)}).`
    } Levels are bands, not equal steps, and no margin of error is available for them, so this change is not tested.`;
  }
  return `${k} has no comparable pair of scores.`;
}

/** Growth between the last two comparable results, or why there is none. */
export function growthView(student) {
  const step = comparableSteps(student).at(-1);
  if (!step)
    return {
      available: false,
      rows: [],
      text: "Only one result of this kind is on file, so there is no growth to show yet.",
    };
  const name = (r) => `${ASSESSMENTS[r.assessmentType].short} ${when(r)}`;
  const label = `${name(step.from)} to ${name(step.to)}`;
  if (!step.levelsComparable && !step.scalesComparable)
    return { available: false, label, rows: [], text: step.why };
  const rows = step.rows
    .filter((r) => r.levelChange != null || r.scaleChange != null)
    .map((r) => ({ key: r.key, change: r.scaleChange ?? r.levelChange, text: growthMeaning(r) }));
  const notes = [];
  if (!step.scalesComparable && step.why) notes.push(step.why);
  return {
    available: rows.length > 0,
    label,
    rows,
    text: rows.length ? "" : "These two results have no score in common to compare.",
    note: notes.join(" "),
  };
}

/** The card for a student: latest result, five scores, Overall level, growth. Null when nothing is on file. */
export function studentCard(student) {
  const record = recordsOf(student).at(-1);
  if (!record) return null;
  const scores = CARD_KEYS.map((k) => scoreView(record, k));
  const overall = scores.at(-1);
  const anySem = scores.some((s) => s.band);
  return {
    name: student.name,
    record,
    recordLabel: `${ASSESSMENTS[record.assessmentType].label}, ${when(record)}${record.grade != null ? `, grade ${record.grade}` : ""}`,
    scores,
    proficiency: {
      level: overall.level,
      name: overall.levelName,
      text:
        overall.level != null
          ? `Overall proficiency level ${fmt1(overall.level)} (${overall.levelName}).`
          : "No Overall level is reported. The studio does not average domain levels to make one.",
    },
    profileText: domainProfile(record).text,
    marginNote: anySem
      ? "Ranges use the measurement error you entered for each score."
      : "No measurement error was supplied for this result, so scores are shown without a range. Add the SEM column from the score report to see one.",
    growth: growthView(student),
  };
}
