// Small-sample, distribution-free analyses for ACCESS proficiency levels. These routines never mix
// assessment versions and keep student-level pairs intact. The sign test is exact under independent
// students; ties are reported and excluded from its test statistic.
import { ASSESSMENTS, levelComparable, scaleComparable } from "./rules.js";
import { recordsOf } from "./records.js";

const round = (n, places = 3) => Number(n.toFixed(places));
const hasScale = (rec) => ["Listening", "Speaking", "Reading", "Writing"].some((d) => Number.isFinite(rec.domains?.[d]?.scale));

export function describe(values) {
  const a = values.filter(Number.isFinite).sort((x, y) => x - y);
  if (!a.length) return null;
  const at = (p) => {
    const i = (a.length - 1) * p;
    const lo = Math.floor(i);
    return a[lo] + (a[Math.ceil(i)] - a[lo]) * (i - lo);
  };
  const mean = a.reduce((s, x) => s + x, 0) / a.length;
  const sd = a.length > 1 ? Math.sqrt(a.reduce((s, x) => s + (x - mean) ** 2, 0) / (a.length - 1)) : null;
  return { n: a.length, mean: round(mean, 2), sd: sd == null ? null : round(sd, 2), median: round(at(0.5), 2), q1: round(at(0.25), 2), q3: round(at(0.75), 2), min: a[0], max: a.at(-1) };
}

function binomialLowerTail(n, k) {
  if (k < 0) return 0;
  if (k >= n) return 1;
  let term = 2 ** -n;
  let total = term;
  for (let i = 1; i <= k; i++) {
    term *= (n - i + 1) / i;
    total += term;
  }
  return total;
}

export function exactSignTest(differences) {
  const nonzero = differences.filter((x) => x !== 0 && Number.isFinite(x));
  const positive = nonzero.filter((x) => x > 0).length;
  const negative = nonzero.length - positive;
  const tail = Math.min(positive, negative);
  const p = nonzero.length ? Math.min(1, 2 * binomialLowerTail(nonzero.length, tail)) : 1;
  return { n: nonzero.length, positive, negative, p, effect: nonzero.length ? round((positive - negative) / nonzero.length, 3) : null };
}

/** Distribution-free order-statistic interval; exact coverage is returned and may be below 95% for small n. */
export function medianInterval(values, alpha = 0.05) {
  const a = values.filter(Number.isFinite).sort((x, y) => x - y);
  if (!a.length) return null;
  let k = 0;
  while (k + 1 <= Math.floor(a.length / 2) && 2 * binomialLowerTail(a.length, k + 1) <= alpha) k++;
  return { lo: a[k], hi: a[a.length - 1 - k], exactCoverage: Math.max(0, 1 - 2 * binomialLowerTail(a.length, k)) };
}

export function pairedSummary(differences) {
  const values = differences.filter(Number.isFinite);
  if (!values.length) return null;
  const desc = describe(values);
  const test = exactSignTest(values);
  return { ...desc, test, medianCI: medianInterval(values), ties: values.length - test.n };
}

const yearStart = (year) => Number(String(year).slice(0, 4));
export const nextSchoolYear = (year) => {
  const start = yearStart(year) + 1;
  return `${start}-${String((start + 1) % 100).padStart(2, "0")}`;
};

/**
 * Students with annual results in two consecutive school years on the same assessment, whether or not their
 * levels may be compared. Used only to explain WHY a level-change tool has nothing to show: a student moving
 * from grade 5 to grade 6 has consecutive results but a grade-specific level, so level change is not computed.
 */
export function consecutiveYearStudents(students) {
  let n = 0;
  for (const student of students) {
    const rows = recordsOf(student).filter((r) => ASSESSMENTS[r.assessmentType]?.kind === "annual");
    if (rows.some((to) => rows.some((r) => r.assessmentType === to.assessmentType && nextSchoolYear(r.academicYear) === to.academicYear))) n++;
  }
  return n;
}

/**
 * Adjacent-year official pairs on the same assessment. measure "level" (default) keeps the strict rule that
 * proficiency levels are only compared at the same tested grade. measure "scale" pairs students across grades
 * because WIDA's scale scores sit on one vertical scale within a scale version (the 2025-26 reset still separates
 * eras), and only when both results carry a reported scale score for at least one domain.
 */
export function adjacentYearPairs(students, { measure = "level" } = {}) {
  const scale = measure === "scale";
  const pairs = new Map();
  for (const student of students) {
    const rows = recordsOf(student).filter((r) => ASSESSMENTS[r.assessmentType]?.kind === "annual");
    for (const to of rows) {
      const fromYear = rows.find((r) => r.assessmentType === to.assessmentType && nextSchoolYear(r.academicYear) === to.academicYear);
      if (!fromYear) continue;
      if (scale ? !(scaleComparable(fromYear, to) && hasScale(fromYear) && hasScale(to)) : !levelComparable(fromYear, to)) continue;
      const key = scale ? `${to.assessmentType}|${fromYear.academicYear}|${to.academicYear}|scale` : `${to.assessmentType}|${fromYear.academicYear}|${to.academicYear}|${to.grade}`;
      if (!pairs.has(key))
        pairs.set(key, {
          key,
          type: to.assessmentType,
          from: fromYear.academicYear,
          to: to.academicYear,
          grade: scale ? null : to.grade,
          measure: scale ? "scale" : "level",
          unit: scale ? "scale points" : "levels",
          rows: [],
        });
      pairs.get(key).rows.push({ student, from: fromYear, to });
    }
  }
  return [...pairs.values()].sort((a, b) => b.to.localeCompare(a.to) || b.rows.length - a.rows.length);
}

/** The pairs the Deeper tools use: scale-score pairs when any exist, otherwise same-grade level pairs. */
export function bestYearPairs(students) {
  const scale = adjacentYearPairs(students, { measure: "scale" });
  return scale.length ? scale : adjacentYearPairs(students);
}
