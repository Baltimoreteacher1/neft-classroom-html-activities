// Academic evidence import for the MSTAR lab: CSV text in, validated records out, with a preview and an undo.
//
// The import does one job: bring a teacher's MCAP, MSTAR, benchmark or curriculum scores into the lab without
// double-counting or silent mistakes. It recognises columns, shows what it will do before it does it, refuses
// ambiguous student matches, and returns the exact previous list so the teacher can undo the whole transaction.
// XLSX is not parsed in the browser: a workbook's first sheet copied into a text cell, or the CSV export from
// the district system, is the supported path, and the interface says so.
import { ACADEMIC_KINDS, academicKind } from "./evidence.js";
import { SUBJECTS } from "./registry.js";

export const IMPORT_VERSION = "2026-12-12.1";

/** RFC 4180 style parser with quoted fields, embedded newlines and CRLF. */
export function parseCSV(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  const src = String(text || "").replace(/^\uFEFF/, "");
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          cell += '"';
          i++;
        } else quoted = false;
      } else cell += c;
      continue;
    }
    if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(cell);
      if (row.some((x) => x !== "")) rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  row.push(cell);
  if (row.some((x) => x !== "")) rows.push(row);
  return rows;
}

/** Column synonyms a district export or a teacher's sheet is likely to use, in lower case. */
export const COLUMN_SYNONYMS = Object.freeze({
  student: ["student", "student name", "name", "alias", "last, first", "child", "estudiante"],
  subject: ["subject", "content", "area", "materia"],
  kind: ["assessment", "test", "kind", "type", "measure", "evaluación"],
  year: ["school year", "year", "sy", "año"],
  grade: ["grade", "grade level", "grado"],
  score: ["score", "scale score", "scaled score", "points", "puntuación"],
  level: ["level", "performance level", "pl", "nivel"],
  percent: ["percent", "percent correct", "%", "porcentaje"],
  date: ["date", "administration date", "tested on", "fecha"],
  note: ["note", "notes", "comment", "nota"],
});

const norm = (s) =>
  String(s || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");

/** Guess a mapping from headers to fields. Unmatched headers are ignored, never guessed at. */
export function guessMapping(headers = []) {
  const mapping = {};
  for (const h of headers) {
    const n = norm(h);
    for (const [field, names] of Object.entries(COLUMN_SYNONYMS)) {
      if (mapping[field]) continue;
      if (names.includes(n)) mapping[field] = h;
    }
  }
  return mapping;
}

/** A cell that would run as a spreadsheet formula is refused, not cleaned: the teacher should see the source. */
export const formulaInjection = (v) => /^[=+\-@\t\r]/.test(String(v ?? "").trim());

/** Normalise a row of strings into an academic record, with every problem named. */
export function validateRow(cells, mapping, { students = [], schoolYear = null, today = new Date().toISOString().slice(0, 10) } = {}) {
  const problems = [];
  const warnings = [];
  const raw = Object.fromEntries(Object.keys(COLUMN_SYNONYMS).map((f) => [f, mapping[f] ? cells[mapping[f].index] ?? "" : ""]));
  for (const [field, value] of Object.entries(raw))
    if (formulaInjection(value)) problems.push(`${field} starts with a spreadsheet formula character; refused.`);
  const name = String(raw.student || "").trim();
  const match = students.filter((s) => norm(s.name) === norm(name));
  if (!name) problems.push("No student name.");
  else if (!match.length) problems.push(`"${name}" is not on the roster.`);
  else if (match.length > 1) problems.push(`"${name}" matches ${match.length} roster rows; resolve the match before importing.`);
  const subject = norm(raw.subject);
  const subjectId =
    Object.keys(SUBJECTS).find((k) => norm(SUBJECTS[k].label) === subject || norm(SUBJECTS[k].short) === subject || k === subject) ||
    null;
  if (!subjectId) problems.push(`Subject "${raw.subject || ""}" is not one of: Mathematics, ELA, Science, Social Studies.`);
  const kindRaw = norm(raw.kind);
  const kind = ACADEMIC_KINDS.find((k) => norm(k.id) === kindRaw || norm(k.label) === kindRaw)?.id || null;
  if (!kind) problems.push(`Assessment "${raw.kind || ""}" is not recognised. Choose MCAP, MSTAR, benchmark, MAP, i-Ready, curriculum or formative.`);
  else if (subjectId && !academicKind(kind).subjects.includes(subjectId))
    warnings.push(`${kind} is unusual for ${SUBJECTS[subjectId].label}; check the row.`);
  const year = String(raw.year || "").trim();
  if (year && !/^\d{4}-\d{2}$/.test(year)) problems.push(`School year "${year}" must look like 2025-26.`);
  const levelRaw = String(raw.level || "").trim();
  const level = levelRaw ? Number(levelRaw) : null;
  if (levelRaw && !(level >= 1 && level <= 6)) problems.push(`Level "${levelRaw}" must be a number from 1 to 6.`);
  const scoreRaw = String(raw.score || "").trim();
  const score = scoreRaw ? Number(scoreRaw) : null;
  if (scoreRaw && !Number.isFinite(score)) problems.push(`Score "${scoreRaw}" is not a number.`);
  const percentRaw = String(raw.percent || "").trim().replace("%", "");
  const percent = percentRaw ? Number(percentRaw) : null;
  if (percentRaw && !(percent >= 0 && percent <= 100)) problems.push(`Percent "${percentRaw}" must be 0 to 100.`);
  const date = String(raw.date || "").trim();
  if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) problems.push(`Date "${date}" must be YYYY-MM-DD.`);
  if (date && date > today) problems.push("The date is in the future.");
  if (kind === "MSTAR" && year && year < "2026-27")
    warnings.push(`MSTAR has not been administered in ${year}; check the assessment name.`);
  if (!levelRaw && !scoreRaw && !percentRaw) problems.push("Enter a level, a score or a percent.");
  const record = {
    id: `ac-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    studentId: match.length === 1 ? match[0].id : null,
    subject: subjectId,
    kind,
    year: year || schoolYear || "",
    grade: String(raw.grade || "").trim() || null,
    level: Number.isFinite(level) ? level : null,
    score: Number.isFinite(score) ? score : null,
    percent: Number.isFinite(percent) ? percent : null,
    date,
    note: String(raw.note || "").slice(0, 200),
    source: "import",
    verified: false,
    importedAt: new Date().toISOString(),
  };
  return { ok: problems.length === 0, problems, warnings, record };
}

// `mapping` maps field -> { index, header }; row arrays are indexed by column position.
const indexMapping = (headers, mapping) => {
  const out = {};
  for (const [field, header] of Object.entries(mapping)) {
    const i = headers.indexOf(header);
    if (i >= 0) out[field] = { index: i, header };
  }
  return out;
};

/** A duplicate is the same student, subject, assessment, year and date: importing it twice changes nothing. */
export function duplicateOf(existing, record) {
  return (
    existing.find(
      (r) =>
        r.studentId === record.studentId &&
        r.subject === record.subject &&
        r.kind === record.kind &&
        String(r.year) === String(record.year) &&
        String(r.date || "") === String(record.date || ""),
    ) || null
  );
}

/**
 * Full preview. Returns accepted rows, rejected rows with reasons, duplicates, and warnings. Nothing is written.
 */
export function buildPreview({ text, mapping, students, existing = [], schoolYear = null }) {
  const rows = parseCSV(text);
  if (!rows.length) return { headers: [], accepted: [], rejected: [], duplicates: [], warnings: [], empty: true };
  const headers = rows[0].map((h) => h.trim());
  const guessed = mapping || guessMapping(headers);
  const indexed = indexMapping(headers, guessed);
  const accepted = [];
  const rejected = [];
  const duplicates = [];
  const warnings = [];
  rows.slice(1).forEach((cells, i) => {
    const line = i + 2;
    const res = validateRow(cells, indexed, { students, schoolYear });
    if (!res.ok) {
      rejected.push({ line, cells, problems: res.problems, warnings: res.warnings });
      return;
    }
    const dup = duplicateOf(existing, res.record);
    if (dup) duplicates.push({ line, record: res.record, same: dup });
    else accepted.push({ line, record: res.record, warnings: res.warnings });
    if (res.warnings.length) warnings.push({ line, warnings: res.warnings });
  });
  return { headers, mapping: guessed, accepted: accepted.map((a) => a.record), acceptedRows: accepted, rejected, duplicates, warnings, empty: false, total: rows.length - 1 };
}

/**
 * Commit a preview: returns the new list and an undo token holding the previous list. A transaction with no undo
 * is not offered, because a wrong import is a data error a teacher must be able to reverse alone.
 */
export function commitImport(existing, preview) {
  const before = JSON.parse(JSON.stringify(existing));
  const added = preview.accepted.map((r) => ({ ...r, source: "import", verified: false }));
  return {
    list: [...existing, ...added],
    undo: { before, count: added.length, at: new Date().toISOString() },
    summary: `${added.length} record${added.length === 1 ? "" : "s"} added; ${preview.duplicates.length} duplicate${preview.duplicates.length === 1 ? "" : "s"} skipped; ${preview.rejected.length} row${preview.rejected.length === 1 ? "" : "s"} refused.`,
  };
}

export function undoImport(undo) {
  return undo?.before ? JSON.parse(JSON.stringify(undo.before)) : null;
}

/** A blank template a teacher can fill in or send to a data clerk. */
export const TEMPLATE_CSV = `Student,Subject,Assessment,School year,Grade,Level,Score,Percent,Date,Note
Sample Student,Mathematics,MCAP,2024-25,6,3,742,,2025-05-14,Demonstration row: replace with your own
`;

export const TEMPLATE_HEADERS = ["Student", "Subject", "Assessment", "School year", "Grade", "Level", "Score", "Percent", "Date", "Note"];
