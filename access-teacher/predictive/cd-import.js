// Class data import logic with no layout: reading a CSV / Excel file or pasted cells into rows, counting which rows a
// column mapping can use (and why the rest are skipped), and how many students join the ACCESS roster or a
// supplemental file by name. Files are read on this device only.
import { buildRecords, cleanRows, finite, nameKey, rosterRows, tableToRows, toNumber, unique } from "./cd-core.js";
import { readXlsx } from "./file-readers.js";
import { parseTable } from "./import.js";

export const MAX_FILE_BYTES = 5_000_000;

export const rowsFromText = (text) => cleanRows(tableToRows(parseTable(text)));

/** A .csv / .tsv / .txt / .xlsx file -> row objects keyed by header. Throws a plain-language Error. */
export async function readTableFile(file) {
  if (file.size > MAX_FILE_BYTES) throw new Error("That file is larger than 5 MB. Export a smaller file.");
  const ext = file.name.toLowerCase().split(".").pop();
  let table;
  if (ext === "xlsx") table = await readXlsx(await file.arrayBuffer());
  else if (["csv", "tsv", "txt"].includes(ext)) table = parseTable(await file.text());
  else throw new Error("Choose a .csv, .tsv or .xlsx file.");
  const rows = cleanRows(tableToRows(table));
  if (!rows.length) throw new Error("No rows were found. The first row should be the column names.");
  return rows;
}

const REASON = {
  noStudentCol: "No Student column is chosen.",
  noStudent: "The student name is blank.",
  noScoreCol: "No Score column is chosen.",
  badScore: 'The score is blank or not a number (for example "absent" or "N/A").',
};

/** How many rows the mapping can use, why the others are skipped, and the first five records it would build. */
export function diagnose(rows, fields) {
  const counts = new Map();
  const skip = (reason) => counts.set(reason, (counts.get(reason) || 0) + 1);
  let usable = 0;
  let outOfRange = 0;
  for (const r of rows) {
    const score = toNumber(r[fields.score]);
    if (!fields.student) skip(REASON.noStudentCol);
    else if (!String(r[fields.student] ?? "").trim()) skip(REASON.noStudent);
    else if (!fields.score) skip(REASON.noScoreCol);
    else if (!finite(score)) skip(REASON.badScore);
    else {
      usable++;
      if (score < 0 || score > 100) outOfRange++;
    }
  }
  return {
    total: rows.length,
    usable,
    skipped: rows.length - usable,
    outOfRange,
    reasons: [...counts].map(([reason, count]) => ({ reason, count })),
    preview: buildRecords(rows, fields).slice(0, 5),
  };
}

const students = (records) => unique(records.map((r) => r.student));

/** Which students in the class data also have ACCESS scores in the roster (matched by name). */
export function rosterMatch(records, accessStudents) {
  const roster = new Set(rosterRows(accessStudents).map((r) => nameKey(r["Student Name"])));
  const names = students(records);
  const unmatched = names.filter((n) => !roster.has(nameKey(n)));
  return { total: names.length, matched: names.length - unmatched.length, unmatched, rosterSize: roster.size };
}

/** Which students in the class data appear in the supplemental file (matched by name, on its student column). */
export function extraMatch(records, extraRows, field) {
  const known = new Set(extraRows.map((r) => nameKey(r[field])));
  const names = students(records);
  const unmatched = names.filter((n) => !known.has(nameKey(n)));
  return { total: names.length, matched: names.length - unmatched.length, unmatched };
}
