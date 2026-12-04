// Intervention Log: CSV export and import from pasted text. Pure; no DOM.
//
// Export: one row per score (one row for an intervention with no scores yet), so the file opens in a
// spreadsheet and imports back here. Import accepts two layouts:
//   1. Scores:  student, date, score  (a header row is optional; with only student, score the date is today)
//   2. Full export from this tool (has a header row with student, tier, area, ... pointDate, pointScore)
import { analyze } from "./goalline.js";
import {
  AREAS,
  isoDate,
  normalizeDate,
  normalizeRecord,
  num,
  sameName,
  uid as makeUid,
} from "./model.js";

export const CSV_COLUMNS = [
  "student",
  "grade",
  "tier",
  "area",
  "concern",
  "baseline",
  "goal",
  "unit",
  "strategy",
  "frequency",
  "startDate",
  "reviewDate",
  "status",
  "responding",
  "pointDate",
  "pointScore",
  "notes",
  "wida",
  "lang",
  "measure",
  "trendPerWeek",
];

/** Quotes a cell. Text that a spreadsheet could read as a formula gets a leading apostrophe. */
export function csvCell(v) {
  let s = v == null ? "" : String(v);
  if (typeof v === "string" && /^([=+@\t\r]|-(?!\d))/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(records) {
  const lines = [CSV_COLUMNS.join(",")];
  for (const r of records) {
    const an = analyze(r);
    const trend = an.trend ? Math.round(an.trend.perWeek * 100) / 100 : "";
    const row = (p) =>
      [
        r.student,
        r.grade,
        r.tier,
        r.area,
        r.concern,
        r.baseline,
        r.goal,
        r.unit,
        r.strategy,
        r.frequency,
        r.startDate,
        r.reviewDate,
        r.status,
        an.decision.label,
        p ? p.date : "",
        p ? p.score : "",
        r.notes,
        r.wida || "",
        r.lang,
        r.measure,
        trend,
      ]
        .map(csvCell)
        .join(",");
    if (!r.points.length) lines.push(row(null));
    else for (const p of r.points) lines.push(row(p));
  }
  return lines.join("\n");
}

/** Splits pasted text into rows of cells. Tab separated (from a spreadsheet) or comma separated, with quotes. */
export function parseDelimited(text) {
  const s = String(text ?? "").replace(/^﻿/, "");
  const delim = s.split(/\r?\n/, 1)[0].includes("\t") ? "\t" : ",";
  const rows = [];
  let row = [];
  let cur = "";
  let quoted = false;
  const endCell = () => {
    row.push(cur.trim());
    cur = "";
  };
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) {
      if (c === '"' && s[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cur += c;
    } else if (c === '"' && !cur.trim()) quoted = true;
    else if (c === delim) endCell();
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && s[i + 1] === "\n") i++;
      endCell();
      rows.push(row);
      row = [];
    } else cur += c;
  }
  endCell();
  rows.push(row);
  return rows.filter((r) => r.some((c) => c));
}

const ALIASES = {
  student: ["student", "name", "studentname"],
  date: ["date", "pointdate"],
  score: ["score", "pointscore", "value", "result"],
  grade: ["grade"],
  tier: ["tier"],
  area: ["area"],
  concern: ["concern"],
  baseline: ["baseline"],
  goal: ["goal"],
  unit: ["unit"],
  strategy: ["strategy"],
  frequency: ["frequency"],
  startDate: ["startdate", "start"],
  reviewDate: ["reviewdate", "review"],
  status: ["status"],
  notes: ["notes", "note"],
  wida: ["wida", "widalevel"],
  lang: ["lang", "language", "homelanguage"],
  measure: ["measure"],
};

function headerMap(cells) {
  const map = {};
  cells.forEach((cell, i) => {
    const key = cell.toLowerCase().replace(/[^a-z0-9]/g, "");
    const field = Object.keys(ALIASES).find((f) => ALIASES[f].includes(key));
    if (field && !(field in map)) map[field] = i;
  });
  return "student" in map ? map : null;
}

const unquote = (v) => String(v ?? "").replace(/^'(?=[=+\-@\t\r])/, "");
const CREATE_FIELDS = [
  "tier",
  "area",
  "concern",
  "baseline",
  "goal",
  "unit",
  "strategy",
  "frequency",
];

/**
 * Works out what pasting `text` would do, without changing anything. Returns the new record list plus counts and
 * the rows that could not be used, so the page can show a preview before it commits.
 */
export function planImport(existing, text, { today = isoDate(), uid = makeUid } = {}) {
  const rows = parseDelimited(text);
  const records = existing.map((r) => ({ ...r, points: r.points.map((p) => ({ ...p })) }));
  const plan = { records, addedPoints: 0, newRecords: 0, duplicates: 0, problems: [] };
  if (!rows.length) return plan;
  let map = headerMap(rows[0]);
  const start = map ? 1 : 0;
  const twoColumns = !map && rows.every((r) => r.length <= 2);
  if (!map) map = twoColumns ? { student: 0, score: 1 } : { student: 0, date: 1, score: 2 };
  for (let i = start; i < rows.length; i++) {
    const cells = rows[i].map(unquote);
    const get = (f) => (f in map ? (cells[map[f]] ?? "") : "");
    const line = i + 1;
    const name = get("student");
    if (!name) {
      plan.problems.push({ line, msg: "No student name." });
      continue;
    }
    const rawScore = get("score");
    const rawDate = get("date");
    const score = num(rawScore);
    const date = rawDate ? normalizeDate(rawDate) : twoColumns || !("date" in map) ? today : "";
    const hasPoint = rawScore !== "" || rawDate !== "";
    if (hasPoint && (score == null || !date)) {
      plan.problems.push({
        line,
        msg: `${name}: could not read the ${score == null ? "score" : "date"} (use YYYY-MM-DD or M/D/YYYY).`,
      });
      continue;
    }
    const area = AREAS.find((a) => sameName(a, get("area"))) || get("area");
    let pool = records.filter((r) => sameName(r.student, name));
    if (area) pool = pool.filter((r) => sameName(r.area, area));
    const byConcern = get("concern") ? pool.filter((r) => sameName(r.concern, get("concern"))) : [];
    if (byConcern.length) pool = byConcern;
    pool.sort(
      (a, b) =>
        Number(["Active", "Monitoring"].includes(b.status)) -
        Number(["Active", "Monitoring"].includes(a.status)),
    );
    let target = pool[0];
    if (!target) {
      if (!CREATE_FIELDS.some((f) => get(f))) {
        plan.problems.push({
          line,
          msg: `${name}: no intervention found. Add one first, or paste the full export.`,
        });
        continue;
      }
      const fields = {};
      for (const f of Object.keys(map)) if (f !== "date" && f !== "score") fields[f] = get(f);
      target = normalizeRecord({
        ...fields,
        id: uid(),
        area,
        startDate: normalizeDate(fields.startDate) || today,
        reviewDate: normalizeDate(fields.reviewDate),
        points: [],
      });
      records.push(target);
      plan.newRecords++;
    }
    if (!hasPoint) continue;
    if (target.points.some((p) => p.date === date && p.score === score)) {
      plan.duplicates++;
      continue;
    }
    target.points.push({ date, score });
    plan.addedPoints++;
  }
  plan.records = records.map(normalizeRecord);
  return plan;
}
