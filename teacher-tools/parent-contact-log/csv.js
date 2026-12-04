// CSV export and import for the Parent Contact Log. Pure functions; the page handles files.
import { followUpState, isISO, normalizeEntry } from "./log-model.js";

export const CSV_HEADERS = [
  "Date",
  "Student",
  "Guardian",
  "Method",
  "Reason",
  "Language",
  "Interpreter",
  "Summary",
  "Follow-up",
  "Follow-up date",
  "Follow-up done",
  "Outcome",
];

// Spreadsheets run cells that start with = + @ (or - before a letter) as formulas. Export marks them with a
// leading apostrophe and import removes it again.
const FORMULA = /^[=+@]|^-(?=[^\d.\s])/;
const guard = (s) => (FORMULA.test(s) ? `'${s}` : s);
const unguard = (s) => (/^'[=+@-]/.test(s) ? s.slice(1) : s);

export function csvCell(v) {
  const s = guard(String(v ?? ""));
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function entriesToCsv(entries, today) {
  const lines = [CSV_HEADERS.join(",")];
  for (const e of entries) {
    const state = followUpState(e, today);
    lines.push(
      [
        e.date,
        e.student,
        e.guardian,
        e.method,
        e.reason,
        e.lang || "",
        e.interpreter || "",
        e.summary,
        e.followUp ? "Yes" : "No",
        e.followUpDate,
        state === "done" ? "Yes" : "",
        e.outcome,
      ]
        .map(csvCell)
        .join(","),
    );
  }
  return lines.join("\r\n");
}

/** Splits CSV or tab-separated text into rows of cells. Handles quotes, doubled quotes, and newlines in cells. */
export function parseTable(input) {
  const src = String(input ?? "").replace(/^﻿/, "");
  const firstLine = src.split(/\r?\n/, 1)[0];
  const delim = firstLine.includes("\t") && !firstLine.includes(",") ? "\t" : ",";
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"' && cell === "") quoted = true;
    else if (c === delim) {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (cell !== "" || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

const ALIASES = {
  date: ["date", "contact date"],
  student: ["student", "student name", "name"],
  guardian: ["guardian", "parent", "parent/guardian", "parent / guardian", "parent name"],
  method: ["method", "contact method", "type"],
  reason: ["reason", "topic", "category"],
  lang: ["language", "language of communication", "lang"],
  interpreter: ["interpreter", "interpreter used"],
  summary: ["summary", "notes", "details", "what was discussed"],
  followUp: ["follow-up", "followup", "follow up", "follow-up needed"],
  followUpDate: ["follow-up date", "followup date", "follow up date", "due"],
  followUpDone: ["follow-up done", "followup done", "done"],
  outcome: ["outcome", "next step", "outcome / next step"],
};

/** Accepts YYYY-MM-DD, M/D/YYYY, and M/D/YY. Returns "" when the text is not a real date. */
export function parseDate(v) {
  const s = String(v ?? "").trim();
  if (isISO(s)) return s;
  const m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/.exec(s);
  if (!m) return "";
  const year = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
  const iso = `${year}-${String(m[1]).padStart(2, "0")}-${String(m[2]).padStart(2, "0")}`;
  return isISO(iso) ? iso : "";
}

const yes = (v) => /^(y|yes|true|1|x)$/i.test(String(v ?? "").trim());

/**
 * Turns pasted or uploaded CSV text into entries. Rows need a date and a student name.
 * Returns { entries, skipped: [{ line, reason }], missing: [required columns not found] }.
 */
export function importCsv(input, newId) {
  const rows = parseTable(input);
  const result = { entries: [], skipped: [], missing: [] };
  if (!rows.length) return result;
  const head = rows[0].map((h) => h.trim().toLowerCase());
  const col = {};
  for (const [key, names] of Object.entries(ALIASES))
    col[key] = head.findIndex((h) => names.includes(h));
  for (const key of ["date", "student"])
    if (col[key] < 0) result.missing.push(key === "date" ? "Date" : "Student");
  if (result.missing.length) return result;
  rows.slice(1).forEach((r, i) => {
    const get = (k) => (col[k] >= 0 ? unguard(String(r[col[k]] ?? "").trim()) : "");
    const line = i + 2;
    const date = parseDate(get("date"));
    if (!date) return result.skipped.push({ line, reason: "date is missing or not a real date" });
    if (!get("student")) return result.skipped.push({ line, reason: "student name is missing" });
    const followDate = parseDate(get("followUpDate"));
    const entry = normalizeEntry({
      id: newId(),
      date,
      student: get("student"),
      guardian: get("guardian"),
      method: get("method") || "Other",
      reason: get("reason") || "Other",
      lang: get("lang"),
      interpreter: get("interpreter"),
      summary: get("summary"),
      followUp: yes(get("followUp")) || Boolean(followDate),
      followUpDate: followDate,
      followUpDone: yes(get("followUpDone")),
      outcome: get("outcome"),
    });
    result.entries.push(entry);
  });
  return result;
}

const sameKey = (e) => [e.date, e.student, e.method, e.summary].join("|").toLowerCase();

/** Splits imported entries into new ones and ones already in the log (same date, student, method, summary). */
export function dedupe(existing, incoming) {
  const seen = new Set(existing.map(sameKey));
  const fresh = [];
  let duplicates = 0;
  for (const e of incoming) {
    const k = sameKey(e);
    if (seen.has(k)) duplicates++;
    else {
      seen.add(k);
      fresh.push(e);
    }
  }
  return { fresh, duplicates };
}
