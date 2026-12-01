// Assessment comparability engine. One question, answered from the rules in rules.js: for this student's
// records, which pairs may be compared on SCALE SCORES (growth), which on proficiency LEVELS, which stand alone
// as a new baseline, and what to say to the teacher when a comparison is not allowed. Records are never
// altered: every record keeps the scale version and cut-score version it was reported under. Observed values
// stay observed; this module only labels the relationships between them.
import {
  ASSESSMENTS,
  familyOf,
  LEVEL_WORDS,
  NEW_CUTS_YEAR,
  SCALE_RESET_YEAR,
  SCALE_WORDS,
  scaleComparable,
  levelComparable,
  whyNotComparable,
} from "./rules.js";

export const COMPARABILITY_VERSION = "2026-12-01.1";

const label = (r) => `${ASSESSMENTS[r.assessmentType].short} ${r.academicYear}`;
const byDate = (a, b) =>
  (a.academicYear + (a.administrationDate || "")).localeCompare(
    b.academicYear + (b.administrationDate || ""),
  );

/** Records of one assessment family, oldest first (annual ACCESS only; MODEL and K are separate families). */
const inFamily = (records, family) =>
  records.filter((r) => familyOf(r.assessmentType) === family).sort(byDate);

/**
 * @param {object[]} records ScoreRecords for one student (from recordsOf)
 * @returns {{eras: object[], pairs: object[], baseline: object|null, notes: string[]}}
 */
export function comparabilityReport(records) {
  const pairs = [];
  const eras = new Map();
  for (const family of ["ACCESS", "K", "MODEL"]) {
    const list = inFamily(records, family);
    for (const r of list) {
      const key = `${family}|${r.scaleVersion}|${r.levelVersion}`;
      if (!eras.has(key))
        eras.set(key, {
          family,
          scaleVersion: r.scaleVersion,
          levelVersion: r.levelVersion,
          scaleWords: SCALE_WORDS[r.scaleVersion],
          levelWords: LEVEL_WORDS[r.levelVersion],
          records: [],
        });
      eras.get(key).records.push(r);
    }
    for (let i = 1; i < list.length; i++) {
      const a = list[i - 1];
      const b = list[i];
      const scaleOk = scaleComparable(a, b);
      const levelOk = levelComparable(a, b);
      pairs.push({
        from: label(a),
        to: label(b),
        fromId: a.id,
        toId: b.id,
        scale: { allowed: scaleOk, reason: scaleOk ? null : whyNotComparable(a, b, "scale") },
        level: { allowed: levelOk, reason: levelOk ? null : whyNotComparable(a, b, "level") },
      });
    }
  }
  // WIDA: 2025-26 ACCESS scale scores are a new baseline. Name the baseline record when one exists.
  const access = inFamily(records, "ACCESS");
  const base = access.find((r) => r.academicYear >= SCALE_RESET_YEAR);
  const notes = [];
  if (base) {
    const later = access.filter(
      (r) => r.academicYear > base.academicYear && scaleComparable(base, r),
    );
    notes.push(
      later.length
        ? `The ${base.academicYear} ACCESS scale score is this student's baseline on the current scale; ${later.length} later result${later.length === 1 ? " is" : "s are"} on the same scale and can be compared with it.`
        : `The ${base.academicYear} ACCESS scale score is this student's baseline on the current scale. Growth in scale scores can be shown once the next ACCESS result is added.`,
    );
  }
  if (access.some((r) => r.academicYear < SCALE_RESET_YEAR) && base)
    notes.push(
      `Results before ${SCALE_RESET_YEAR} are on the earlier scale. They stay on file as reported and are not joined to the current scale with a line.`,
    );
  if (access.some((r) => r.academicYear >= NEW_CUTS_YEAR))
    notes.push(
      `Levels from ${NEW_CUTS_YEAR} on use WIDA's new cut scores, so a level before and after that change is not the same measure even when the scale score is.`,
    );
  return { eras: [...eras.values()], pairs, baseline: base || null, notes };
}

/** Can a direct scale-score growth figure be computed between two records? Returns {allowed, reason}. */
export function scaleGrowthAllowed(a, b) {
  const reason = whyNotComparable(a, b, "scale");
  return { allowed: reason === null, reason };
}
