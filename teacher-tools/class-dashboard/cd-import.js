// Class Dashboard: reads a pasted or uploaded score sheet. First column is the student, each other numeric
// column is one assignment. A "Points possible" row sets the maximums. Pure functions.
import { guessMax, parseDelimited, toNum } from "../plc-data-prep/plc-parse.js";

const SKIP_COLUMN = /wida|lang|^id\b|student id|period|section|grade level|note|comment|email/i;
const POINTS_ROW = /^(points?\s+possible|possible|max(imum)?(\s+points?)?|out\s+of)\b/i;
const SUMMARY_ROW = /^(class\s+)?(average|avg|mean|median|total|count)\b/i;

/**
 * Returns { assignments: [{ label, max }], scores: [{ label, s, v }], students: [names], skipped }.
 * A column with no header gets the label "Scores".
 */
export function readScoreSheet(text) {
  const rows = parseDelimited(text);
  if (!rows.length) return { assignments: [], scores: [], students: [], skipped: 0 };
  const width = rows[0].length;
  const body = rows.slice(1);
  const numeric = (c, list) => {
    const cells = list.map((r) => r[c]).filter((x) => x !== "");
    return cells.length > 0 && cells.filter((x) => toNum(x) !== null).length / cells.length >= 0.5;
  };
  const headerRow = [...Array(width).keys()].slice(1).some((c) => rows[0][c] !== "" && toNum(rows[0][c]) === null) || /^(student|name)/i.test(rows[0][0]);
  const data = headerRow ? body : rows;
  const headers = headerRow ? rows[0] : rows[0].map((_, i) => (i === 0 ? "Name" : "Scores"));
  const cols = [...Array(width).keys()].slice(1).filter((c) => !SKIP_COLUMN.test(headers[c]) && numeric(c, data));
  const sheet = { assignments: [], scores: [], students: [], skipped: 0 };
  const maxes = new Map();
  const people = [];
  for (const r of data) {
    const name = r[0].trim();
    if (!name) sheet.skipped++;
    else if (POINTS_ROW.test(name)) {
      for (const c of cols) if (toNum(r[c]) > 0) maxes.set(c, toNum(r[c]));
    } else if (SUMMARY_ROW.test(name)) sheet.skipped++;
    else people.push(r);
  }
  for (const c of cols) {
    const label = headers[c].replace(/\s*[([]?\s*(out of|\/)\s*\d+(\.\d+)?\s*[)\]]?\s*$/i, "").trim() || "Scores";
    const values = people.map((r) => toNum(r[c])).filter((v) => v !== null);
    sheet.assignments.push({ label, max: maxes.get(c) || guessMax(values, headers[c]) });
  }
  for (const r of people) {
    sheet.students.push(r[0].trim());
    cols.forEach((c, i) => sheet.scores.push({ label: sheet.assignments[i].label, s: r[0].trim(), v: toNum(r[c]) }));
  }
  return sheet;
}
