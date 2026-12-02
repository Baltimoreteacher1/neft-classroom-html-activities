// File builders for Class data (no DOM, no network): the filtered-records CSV, the project save file and its validation,
// and the two self-contained printable HTML reports. Every value that reaches an HTML string goes through escapeHtml.
import { clamp, emptyState, finite, pct, round } from "./cd-core.js";
import { MAX_ROWS } from "./cd-store.js";
import { normalizePlanning } from "./cd-plan.js";
import { buildPlanningPrompt, buildPlanningStudioText, namesNotice } from "./cd-plan-text.js";

const ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const escapeHtml = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ENTITIES[c]);

// ---------- CSV ----------
export function csvEscape(value) {
  const text = String(value ?? "");
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}
// A text cell that starts like a spreadsheet formula would run when the file is opened in Excel or Sheets.
const safeCell = (v) => (typeof v === "string" && /^[=+\-@\t\r]/.test(v) ? `'${v}` : v);

export const CSV_HEADERS = ["Student", "Class/Period", "Assessment", "Standard", "Score"];
export function buildCSV(data) {
  const rows = [
    CSV_HEADERS,
    ...data.map((d) => [d.student, d.className, d.assessment, d.standard, d.score].map(safeCell)),
  ];
  return `﻿${rows.map((r) => r.map(csvEscape).join(",")).join("\n")}`;
}

/** Reads CSV text back into rows of strings: quoted fields, doubled quotes, commas and line breaks inside quotes. */
export function parseCSV(text) {
  const src = String(text).replace(/^﻿/, "");
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (src[i + 1] === '"') ((cell += '"'), i++);
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ",") (row.push(cell), (cell = ""));
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (cell !== "" || row.length) rows.push([...row, cell]);
  return rows;
}

// ---------- project file ----------
export const PROJECT_KIND = "wida-class-data-project";
export const PROJECT_VERSION = 1;
const LEGACY_APP = "Data Studio Master"; // the original eduwonderlab Data Studio saved { app, rawRows, extraRows, ... }
const MAX_BYTES = 40 * 1024 * 1024;

export function buildProject(cd, now = new Date().toISOString()) {
  return {
    kind: PROJECT_KIND,
    version: PROJECT_VERSION,
    savedAt: now,
    note: namesNotice,
    rows: cd.rows,
    extraRows: cd.extraRows,
    fields: cd.fields,
    filters: cd.filters,
    advanced: cd.advanced,
    planning: cd.planning,
  };
}
export const projectJSON = (cd, now) => JSON.stringify(buildProject(cd, now), null, 2);

const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const rowsOf = (o) => (Array.isArray(o.rows) ? o.rows : o.rawRows);

/** Problems that make a file unusable, as plain sentences; an empty list means it can be loaded. */
export function validateProject(obj) {
  if (!isObj(obj)) return ["This is not a Class data project file."];
  const problems = [];
  const legacy = obj.app === LEGACY_APP;
  if (obj.kind !== PROJECT_KIND && !legacy)
    problems.push("This file was not saved by Class data, so it cannot be loaded here.");
  if (finite(obj.version) && !legacy && obj.version > PROJECT_VERSION)
    problems.push("This file was saved by a newer version of the studio.");
  const rows = rowsOf(obj);
  if (!Array.isArray(rows)) problems.push("The file has no score rows.");
  else {
    if (rows.length > MAX_ROWS)
      problems.push(`The file has ${rows.length} rows; the limit is ${MAX_ROWS}.`);
    if (!rows.every(isObj)) problems.push("Some score rows are not readable.");
  }
  const extra = obj.extraRows;
  if (
    extra !== undefined &&
    (!Array.isArray(extra) || extra.length > MAX_ROWS || !extra.every(isObj))
  )
    problems.push("The extra student data in the file is not readable or is too long.");
  for (const k of ["fields", "filters", "advanced", "planning"])
    if (obj[k] !== undefined && !isObj(obj[k]))
      problems.push(`The "${k}" settings are not readable.`);
  return problems;
}

const BAD_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const cleanCell = (v) =>
  typeof v === "string" || (typeof v === "number" && Number.isFinite(v))
    ? v
    : v == null || isObj(v) || Array.isArray(v)
      ? ""
      : String(v);
const cleanRows = (rows = []) =>
  rows.map((r) =>
    Object.fromEntries(
      Object.entries(r)
        .filter(([k]) => !BAD_KEYS.has(k))
        .slice(0, 200)
        .map(([k, v]) => [k, cleanCell(v)]),
    ),
  );
const str = (v, fallback) => (typeof v === "string" ? v : fallback);
const strList = (v) =>
  Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, MAX_ROWS) : null;

/** A safe class-data state from a validated file: known fields only, values coerced and clamped. */
export function projectToState(obj) {
  const base = emptyState();
  const f = obj.fields || {};
  const fl = obj.filters || {};
  const ad = obj.advanced || {};
  return {
    ...base,
    rows: cleanRows(rowsOf(obj)),
    extraRows: cleanRows(obj.extraRows),
    fields: Object.fromEntries(Object.keys(base.fields).map((k) => [k, str(f[k], "")])),
    filters: {
      className: str(fl.className, "All"),
      assessment: str(fl.assessment, "All"),
      focusStudent: str(fl.focusStudent, "All"),
      students: strList(fl.students),
      standards: strList(fl.standards),
      target:
        finite(Number(fl.target)) && fl.target !== ""
          ? clamp(Number(fl.target), 0, 100)
          : base.filters.target,
    },
    advanced: {
      selected: strList(ad.selected) || base.advanced.selected,
      corrField: str(ad.corrField, ""),
      subgroupField: str(ad.subgroupField, base.advanced.subgroupField),
      projectionSteps: Math.round(clamp(Number(ad.projectionSteps) || 1, 1, 4)),
      minGroupSize: Math.round(clamp(Number(ad.minGroupSize) || base.advanced.minGroupSize, 1, 50)),
    },
    planning: normalizePlanning(obj.planning),
  };
}

/** Text of a project file -> { ok, problems, state }. Never throws. */
export function readProjectText(text) {
  if (typeof text !== "string" || text.length > MAX_BYTES)
    return { ok: false, problems: ["The file is empty or too large."], state: null };
  let obj;
  try {
    obj = JSON.parse(text);
  } catch {
    return {
      ok: false,
      problems: ["The file is not valid project data (it could not be read as JSON)."],
      state: null,
    };
  }
  const problems = validateProject(obj);
  return problems.length
    ? { ok: false, problems, state: null }
    : { ok: true, problems, state: projectToState(obj) };
}

// ---------- printable HTML reports ----------
export function overviewTranslation(ctx) {
  const { stats, priorities, target } = ctx;
  if (!ctx.scores.length) return { lead: "", body: "No records are currently selected." };
  const status =
    stats.avg >= target
      ? "The class average is currently above the target"
      : "The class average is currently below the target";
  const spread =
    stats.spread >= 35
      ? "The wide score spread suggests you should plan differentiated groups rather than one whole-class activity."
      : "The score spread is manageable, so a short whole-class reteach plus targeted checks may work.";
  const low = priorities[0]
    ? `The clearest standard to prioritize is ${priorities[0].standard}.`
    : "No single standard is clearly isolated yet.";
  return {
    lead: `${status} (${pct(stats.avg)}).`,
    body: `${pct(stats.atTarget)} of selected records are at or above ${target}%. ${spread} ${low}`,
  };
}

const E = escapeHtml;
const names = (list) => E(list.map((s) => s.student).join(", ") || "None");
const doc = (title, css, body) =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${E(title)}</title><style>${css}</style></head><body>${body}</body></html>`;
const NOTE = `<p class="names-note"><strong>Contains student names.</strong> Store or share this file the way you store other student records.</p>`;
const BASE_CSS =
  "body{font-family:Arial,sans-serif;margin:32px;color:#102033;line-height:1.5}h1{font-size:30px;margin-bottom:4px}h2{margin-top:26px;border-bottom:2px solid #dbe5ef;padding-bottom:6px}.names-note{border:1px solid #92400e;background:#fffbeb;border-radius:8px;padding:10px 12px}@media print{body{margin:18px}h2{break-after:avoid}table,pre,.box,.card{break-inside:avoid}}";

export function buildPlanningReportHTML(ctx, now = new Date().toLocaleString()) {
  const lines = buildPlanningStudioText(ctx).split("\n");
  const css = `${BASE_CSS}.box{border:1px solid #dbe5ef;border-radius:12px;background:#f8fafc;padding:14px;margin:12px 0}pre{white-space:pre-wrap;border:1px solid #dbe5ef;border-radius:12px;padding:14px;background:#fbfdff}`;
  return doc(
    "Class data Planning Report",
    css,
    `<h1>Class data Planning Report</h1><p>Generated ${E(now)}</p>${NOTE}<div class="box"><strong>${E(lines[1] || "Planning purpose")}</strong><br>${E(lines[2] || "")}<br>${E(lines[3] || "")}</div><h2>Planning Summary</h2><pre>${E(lines.join("\n"))}</pre><h2>AI Prompt Export</h2><pre>${E(buildPlanningPrompt(ctx))}</pre>`,
  );
}

export function buildPortableReportHTML(ctx, now = new Date().toLocaleString()) {
  const { stats, bands, pred, priorities } = ctx;
  const t = overviewTranslation(ctx);
  const css = `${BASE_CSS}.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}.card{border:1px solid #dbe5ef;border-radius:12px;padding:14px;background:#f8fafc}.value{font-size:28px;font-weight:800}table{width:100%;border-collapse:collapse;margin-top:10px}th,td{border:1px solid #dbe5ef;padding:8px;text-align:left}th{background:#eef4f8}.note{background:#e8f7f4;border:1px solid #bfe9e1;border-radius:12px;padding:14px;margin-top:14px}`;
  const stat = (label, value) =>
    `<div class="card"><strong>${label}</strong><div class="value">${E(value)}</div></div>`;
  const rows = priorities
    .map(
      (s, i) =>
        `<tr><td>${i + 1}</td><td>${E(s.standard)}</td><td>${E(pct(s.avg))}</td><td>${E(pct(s.belowPct))}</td><td>${s.n}</td></tr>`,
    )
    .join("");
  const predText = pred.reg
    ? `Projected next average: <strong>${E(pct(pred.projected))}</strong> (${E(pred.confidence)} confidence; R² ≈ ${E(round(pred.reg.r2, 2))}).`
    : "Prediction needs at least two assessment windows.";
  const groupRow = (label, list) => `<tr><td>${label}</td><td>${names(list)}</td></tr>`;
  return doc(
    "Class data Report",
    css,
    `<h1>Class data Report</h1><p>Generated ${E(now)}. This report is based on the active filters.</p>${NOTE}<div class="grid">${stat("Records", stats.records)}${stat("Students", stats.students)}${stat("Average", pct(stats.avg))}${stat("At/Above Target", pct(stats.atTarget))}</div><div class="note"><strong>Teacher Translation:</strong> ${E(`${t.lead} ${t.body}`.trim())}</div><h2>Priority Standards</h2><table><thead><tr><th>Rank</th><th>Standard</th><th>Average</th><th>Below Target</th><th>Records</th></tr></thead><tbody>${rows}</tbody></table><h2>Prediction</h2><p>${predText}</p><h2>Flexible Groups</h2><table><thead><tr><th>Group</th><th>Students</th></tr></thead><tbody>${groupRow("Intensive", bands.urgent)}${groupRow("Guided Practice", bands.strategic)}${groupRow("Monitor", bands.monitor)}${groupRow("Extension", bands.extension)}</tbody></table><h2>Recommended Next Step</h2><p>Use the top priority standard for a short reteach cycle, collect a 3-question exit ticket, and re-check movement in Class data.</p>`,
  );
}
