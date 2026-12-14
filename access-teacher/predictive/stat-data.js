// Data extraction for the Statistical lab: turns the class's canonical score records into the arrays the tests need.
// Pure (no DOM, storage or network). Comparability follows analysis.js and rules.js: scale scores are only paired within
// one scale version, proficiency levels only at one tested grade. Students stay the unit; a student contributes at most
// one value per variable, so no test sees the same child twice.
import { adjacentYearPairs } from "./analysis.js";
import { recordsOf } from "./records.js";
import { ASSESSMENTS, DOMAINS } from "./rules.js";

export const MEASURES = [
  ["scale", "Scale score (recommended)"],
  ["level", "Proficiency level (ordered bands; rank methods only)"],
];
const key = (measure) => (measure === "level" ? "level" : "scale");
/** One score for a skill: domains live in rec.domains, the Overall composite in rec.composites. */
const cell = (rec, domain, k) =>
  domain === "Overall" ? rec.composites?.Overall?.[k] : rec.domains?.[domain]?.[k];
const annual = (student) =>
  recordsOf(student).filter((r) => ASSESSMENTS[r.assessmentType]?.kind === "annual");
const label = (student, index) =>
  student.name && student.name !== "SYNTHETIC DEMO" ? student.name : `Student ${index + 1}`;
export const studentLabel = (students, student) => label(student, students.indexOf(student));

/** Year-pair choices for a measure: [{ key, text, rows }]; rows are { student, from, to } with matching scale version or grade. */
export function pairChoices(students, measure) {
  return adjacentYearPairs(students, { measure: key(measure) }).map((p) => ({
    key: p.key,
    text: `${p.type.replaceAll("_", " ")} · ${p.from} to ${p.to}${p.measure === "level" ? ` · grade ${p.grade}` : ""} · ${p.rows.length} students`,
    rows: p.rows,
    from: p.from,
    to: p.to,
  }));
}

/** Within-student change in one domain for a pair: [{ student, from, to, value }] with only finite, reported values. */
export function growthRows(pair, domain, measure) {
  const k = key(measure);
  return pair.rows
    .map(({ student, from, to }) => ({
      student,
      from: cell(from, domain, k),
      to: cell(to, domain, k),
      grade: to.grade,
    }))
    .filter((r) => Number.isFinite(r.from) && Number.isFinite(r.to))
    .map((r) => ({ ...r, value: r.to - r.from }));
}

/** School years with at least one annual result carrying the chosen measure, newest first, with student counts. */
export function yearChoices(students, measure) {
  const k = key(measure);
  const years = new Map();
  for (const st of students)
    for (const rec of annual(st))
      if (DOMAINS.some((d) => Number.isFinite(rec.domains?.[d]?.[k])))
        years.set(rec.academicYear, new Set([...(years.get(rec.academicYear) || []), st.id]));
  return [...years.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([year, ids]) => ({ year, n: ids.size }));
}

/** One value per student for a year: the latest annual record that year with a reported value in `domain`. */
export function scoreRows(students, year, domain, measure) {
  const k = key(measure);
  const out = [];
  for (const student of students) {
    const rec = annual(student)
      .filter((r) => r.academicYear === year && Number.isFinite(cell(r, domain, k)))
      .at(-1);
    if (rec)
      out.push({
        student,
        value: cell(rec, domain, k),
        grade: rec.grade,
        scaleVersion: rec.scaleVersion,
        levelVersion: rec.levelVersion,
      });
  }
  return out;
}

/** Both domains for the same students and year (complete cases only), for correlation. */
export function jointRows(students, year, domainA, domainB, measure) {
  const a = scoreRows(students, year, domainA, measure);
  const b = new Map(scoreRows(students, year, domainB, measure).map((r) => [r.student.id, r]));
  return a
    .filter((r) => b.has(r.student.id))
    .map((r) => ({ student: r.student, x: r.value, y: b.get(r.student.id).value }));
}

/** The ways students can be split into groups, given rows that carry { student, grade }. */
export function splitChoices(rows) {
  const by = (f) => {
    const m = new Map();
    for (const r of rows) m.set(f(r), [...(m.get(f(r)) || []), r]);
    return m;
  };
  const usable = (m) => [...m.values()].filter((g) => g.length >= 2).length >= 2;
  const choices = [];
  if (usable(by((r) => r.student.section || "none"))) choices.push(["section", "By section"]);
  if (usable(by((r) => String(r.grade ?? "none")))) choices.push(["grade", "By tested grade"]);
  choices.push(["custom", "My own split (choose students)"]);
  return choices;
}

/**
 * Assign rows to groups. mode "section" or "grade" gives one group per value (largest first); mode "custom" puts the
 * chosen student ids in group "Group A" and everyone else in "Everyone else".
 */
export function splitRows(rows, mode, chosen = []) {
  if (mode === "custom") {
    const set = new Set(chosen);
    return [
      { label: "Group A", rows: rows.filter((r) => set.has(r.student.id)) },
      { label: "Everyone else", rows: rows.filter((r) => !set.has(r.student.id)) },
    ];
  }
  const f =
    mode === "grade"
      ? (r) => `Grade ${r.grade ?? "not recorded"}`
      : (r) => r.student.section || "No section";
  const m = new Map();
  for (const r of rows) m.set(f(r), [...(m.get(f(r)) || []), r]);
  return [...m.entries()]
    .map(([name, g]) => ({ label: name, rows: g }))
    .sort((a, b) => b.rows.length - a.rows.length);
}
