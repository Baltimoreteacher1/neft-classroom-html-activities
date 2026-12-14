// Import data: a seven-step wizard (source -> assessment -> map -> validate -> review -> save -> analyze),
// the data-quality panel, record management (verify, delete), the local audit log and undo of the last
// import. Real mode writes ACCESS results to the Teacher Hub's own official-results store and MODEL results
// to the studio's interim store; Synthetic demo mode never writes anything.
import { h, table, tip } from "./dom.js";
import { readPdfText, readXlsxSheets, scoresFromReportText } from "./file-readers.js";
import {
  applyImport,
  autoMap,
  draftsFromTable,
  isLong,
  parseTable,
  prepareTable,
  SAMPLE as SAMPLE_CSV,
  sheetChoices,
  undoImport,
  validateDrafts,
} from "./import.js";
import { issueText } from "./import-hints.js";
import { QUALITY_WORDS, qualityReport } from "./quality.js";
import { recordsOf, removeRow } from "./records.js";
import { ASSESSMENTS, ASSESSMENT_TYPES, DOMAINS, SCALE_RESET_YEAR, SCORE_KEYS } from "./rules.js";
import { audit, KEYS, loadStores, read, saveStores, write } from "./store.js";
import { prepNotes, problemsPanel, sheetPicker, templateLinks } from "./view-import-parts.js";
import { sectionHead } from "./view-common.js";

const STEPS = [
  "Choose source",
  "Identify assessment",
  "Map columns",
  "Validate",
  "Review and correct",
  "Save",
  "Analyze",
];
const STATUS_WORDS = {
  new: "Will import",
  conflict: "Conflict",
  unchanged: "Already on file",
  duplicate: "Duplicate",
  error: "Error",
};
const FIELD_LABELS = [
  ["", "Ignore this column"],
  ["student", "Student name"],
  ["firstName", "First name"],
  ["lastName", "Last name"],
  ["studentId", "Student ID (used only if there is no name)"],
  ["grade", "Grade"],
  ["assessment", "Assessment"],
  ["year", "School year"],
  ["date", "Test date"],
  ["form", "Form or tier"],
  ["levelVersion", "Cut-score version"],
  ["domain", "Domain (long format)"],
  ["level", "Level (long format)"],
  ["scale", "Scale score (long format)"],
  ["sem", "Measurement error (long format)"],
  ...SCORE_KEYS.flatMap((k) => [
    [`${k}:level`, `${k} level`],
    [`${k}:scale`, `${k} scale score`],
    [`${k}:sem`, `${k} measurement error`],
  ]),
];
const SAMPLE = SAMPLE_CSV;

/** Wizard phase for the import graphic (rive/import-dropzone.js). Counts only: never names or file names. */
function signal(phase, { studentCount = 0, okCount = 0, issueCount = 0 } = {}) {
  globalThis.document?.dispatchEvent(
    new CustomEvent("lp:import", { detail: { phase, studentCount, okCount, issueCount } }),
  );
}
const studentsIn = (p) => new Set(p.rows.filter((r) => r.studentId).map((r) => r.studentId)).size;
function signalChecked(p) {
  if (wiz.source === "manual") return; // typed rows are not a file import
  const issueCount = p.summary.error + p.summary.duplicate;
  signal(issueCount ? "needsFix" : "ready", { studentCount: studentsIn(p), okCount: p.summary.new, issueCount });
}

const blankDraft = (wiz) => ({
  line: 0,
  student: "",
  assessment: wiz.assessment,
  year: wiz.year,
  date: "",
  grade: "",
  form: "",
  levelVersion: wiz.levelVersion,
  scores: Object.fromEntries(SCORE_KEYS.map((k) => [k, { level: "", scale: "", sem: "" }])),
});

const wiz = {
  step: 0,
  source: "",
  assessment: "ACCESS",
  year: "",
  levelVersion: "",
  table: null,
  mapping: null,
  drafts: [],
  fileName: "",
  sourceType: "manual",
  pdfText: "",
  replace: false,
  verified: false,
  result: null,
  error: "",
  notes: [],
  sheets: null,
};
let pendingFiles = [];
const resetWizard = ({ keepQueue = false } = {}) => {
  if (!keepQueue) pendingFiles = [];
  Object.assign(wiz, {
    step: 0,
    source: "",
    table: null,
    mapping: null,
    drafts: [],
    fileName: "",
    sourceType: "manual",
    pdfText: "",
    replace: false,
    verified: false,
    result: null,
    error: "",
    notes: [],
    sheets: null,
  });
  signal("idle");
};

function stepper() {
  return h(
    "ol",
    { class: "pi-wizard-steps", "aria-label": "Import steps" },
    STEPS.map((s, i) =>
      h(
        "li",
        {
          class: i === wiz.step ? "is-current" : i < wiz.step ? "is-done" : "",
          "aria-current": i === wiz.step ? "step" : null,
        },
        `${i + 1}. ${s}`,
      ),
    ),
  );
}
const nav = (ws, { back = true, next = null, nextLabel = "Next" } = {}) =>
  h(
    "div",
    { class: "pi-row" },
    back && wiz.step > 0
      ? h(
          "button",
          {
            type: "button",
            class: "btn ghost",
            on: {
              click: () => {
                wiz.step = Math.max(
                  0,
                  wiz.step - ((wiz.source === "manual" || wiz.source === "pdf") && wiz.step === 4 ? 3 : 1),
                );
                if (wiz.source !== "manual" && wiz.step < 3) signal(wiz.step ? "checking" : "idle");
                ws.rerender();
              },
            },
          },
          "Back",
        )
      : null,
    next
      ? h(
          "button",
          { type: "button", class: "btn", "data-wizard-next": "", on: { click: next } },
          nextLabel,
        )
      : null,
    h(
      "button",
      { type: "button", class: "btn ghost", on: { click: () => (resetWizard(), ws.rerender()) } },
      "Start over",
    ),
  );

/** Rows from a table source -> the Identify step. Finds the header row and skips comment/example rows. */
function takeRows(ws, rows, name, type, sheetName = "") {
  const prep = prepareTable(rows);
  if (prep.table.length < 2) {
    wiz.error = prep.examples
      ? "This file only has the template's example rows. Replace them with your students' results and choose the file again."
      : "No student rows were found below the header. Check that the file has one row per student per test.";
    signal("error");
    ws.rerender();
    return ws.announce(wiz.error);
  }
  Object.assign(wiz, {
    table: prep.table,
    mapping: autoMap(prep.table[0]),
    fileName: name,
    sourceType: type,
    notes: prepNotes(prep, sheetName),
    sheets: null,
    error: "",
    step: 1,
  });
  signal("checking");
  ws.rerender();
  ws.announce(`Read ${prep.table.length - 1} data rows from ${name}. Next: identify the assessment.`);
}

/** A workbook: use the only score sheet, or ask which one. */
function takeWorkbook(ws, sheets, name) {
  const c = sheetChoices(sheets);
  if (!c.ask) return takeRows(ws, c.pick.rows, name, "xlsx", sheets.length > 1 ? c.pick.name : "");
  wiz.sheets = { choices: c, name };
  wiz.error = "";
  signal("checking");
  ws.rerender();
  ws.announce(`${c.plausible.length} sheets look like score tables. Choose which one to use.`);
}

/**
 * Read one dropped or chosen file on this device and feed the wizard (CSV/TSV/TXT tables, Excel, PDF text).
 * Starts the wizard over, so a file dropped mid-way never mixes with an earlier source.
 */
export async function importFile(ws, f, { keepQueue = false } = {}) {
  if (!f) return;
  const fail = (msg) => {
    signal("error");
    wiz.error = msg;
    ws.rerender();
    ws.announce(msg);
  };
  resetWizard({ keepQueue });
  if (ws.tab !== "data") ws.go("data");
  if (f.size > 5_000_000)
    return fail("That file is larger than 5 MB. Export a smaller file, for example one class at a time.");
  signal("reading");
  try {
    const ext = f.name.toLowerCase().split(".").pop();
    if (ext === "xlsx") return takeWorkbook(ws, await readXlsxSheets(await f.arrayBuffer()), f.name);
    if (ext === "pdf") {
      const text = await readPdfText(await f.arrayBuffer());
      if (!text)
        return fail(
          "No text layer was found in this PDF (it may be a scan). Open the report, select all, copy, and paste the text below. Scanned reports are not sent to any OCR service.",
        );
      Object.assign(wiz, {
        pdfText: text,
        fileName: f.name,
        sourceType: "pdf",
        source: "pdf",
        step: 1,
        error: "",
      });
      signal("checking");
      return ws.rerender();
    }
    if (["csv", "tsv", "txt"].includes(ext))
      return takeRows(ws, parseTable(await f.text()), f.name, "csv");
    fail("Choose a .csv, .tsv, .xlsx or .pdf file.");
  } catch (e) {
    fail(`The file could not be read: ${e.message} Try saving it again as .csv or .xlsx, or paste the cells instead.`);
  }
}

/** Read several sources in order. Each file keeps its own mapping, review and save decision. */
export function importFiles(ws, files) {
  const selected = Array.from(files || []);
  if (!selected.length) return;
  pendingFiles = selected.slice(1);
  importFile(ws, selected[0], { keepQueue: true });
}

/** Open the wizard on manual entry (the welcome screen's "Type scores by hand"). */
export function startManual(ws) {
  resetWizard();
  Object.assign(wiz, { source: "manual", sourceType: "manual", step: 1 });
  ws.go("data");
}

const FILE_ACCEPT =
  ".csv,.tsv,.txt,.xlsx,.pdf,text/csv,text/tab-separated-values,application/pdf,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

/** A large drop target with a file picker. Class data may supply its own batch handler. */
export function dropZone(
  ws,
  {
    id = "piImportFile",
    title = "Drop your score file here",
    compact = false,
    onFile = null,
    onFiles = null,
    accept = FILE_ACCEPT,
    sub = "CSV, TSV, Excel (.xlsx) or a digital PDF score report. Read on this device; nothing is uploaded.",
  } = {},
) {
  const take = (files) => {
    const selected = Array.from(files || []);
    if (!selected.length) return;
    if (onFiles) return onFiles(selected);
    if (onFile) return onFile(selected[0]);
    return importFiles(ws, selected);
  };
  const file = h("input", { type: "file", id, accept, multiple: !onFile || !!onFiles, class: "pi-drop-input" });
  file.addEventListener("change", () => (take(file.files), (file.value = "")));
  const zone = h(
    "div",
    { class: `pi-drop${compact ? " is-compact" : ""}`, "data-dropzone": "" },
    h("span", { class: "pi-drop-ico", "aria-hidden": "true" }, "⤓"),
    h("strong", { class: "pi-drop-title" }, title),
    h("span", { class: "pi-drop-sub" }, sub),
    file,
    h("label", { for: id, class: "btn pi-drop-btn" }, onFile && !onFiles ? "Choose file" : "Choose files"),
  );
  const over = (on) => (e) => {
    e.preventDefault();
    zone.classList.toggle("is-over", on);
  };
  zone.addEventListener("dragenter", over(true));
  zone.addEventListener("dragover", over(true));
  zone.addEventListener("dragleave", over(false));
  zone.addEventListener("drop", (e) => {
    e.preventDefault();
    e.stopPropagation();
    zone.classList.remove("is-over");
    take(e.dataTransfer?.files);
  });
  return zone;
}

// Anywhere on the Import page accepts a dropped file (outside the zone too), so a near-miss never makes the
// browser open the file in place of the studio.
let pageDropWs = null;
function armPageDrop(ws) {
  if (pageDropWs) return void (pageDropWs = ws);
  pageDropWs = ws;
  const onImport = () => pageDropWs?.tab === "data" && document.querySelector("[data-import-page]");
  document.addEventListener("dragover", (e) => {
    if (onImport() && e.dataTransfer?.types?.includes("Files")) e.preventDefault();
  });
  document.addEventListener("drop", (e) => {
    if (!onImport() || !e.dataTransfer?.files?.length) return;
    e.preventDefault();
    importFiles(pageDropWs, e.dataTransfer.files);
  });
}

function stepSource(ws) {
  const status = wiz.error ? h("p", { class: "pi-note", role: "alert", "data-import-error": "" }, wiz.error) : null;
  const picker = wiz.sheets
    ? sheetPicker(wiz.sheets.choices, (c) => takeRows(ws, c.rows, wiz.sheets.name, "xlsx", c.name))
    : null;
  const take = (rows, name, type) => takeRows(ws, rows, name, type);
  const paste = h("textarea", {
    id: "piPaste",
    rows: 6,
    spellcheck: "false",
    placeholder: "Paste cells copied from a spreadsheet (with the header row), or CSV text.",
  });
  const reportText = h("textarea", {
    id: "piReportText",
    rows: 5,
    spellcheck: "false",
    placeholder: "Paste the text of one student's score report.",
  });
  return h(
    "div",
    { class: "pi-stack" },
    dropZone(ws, { title: "Drop score files here", sub: "Choose several CSV, TSV, Excel or digital PDF reports. Review and save each source in turn. Files stay on this device." }),
    status,
    picker,
    pendingFiles.length
      ? h("button", { type: "button", class: "btn ghost", on: { click: () => importFile(ws, pendingFiles.shift(), { keepQueue: true }) } }, `Skip to next file (${pendingFiles.length} remaining)`)
      : null,
    h("p", { class: "pi-or" }, "Or bring scores in another way"),
    h(
      "div",
      { class: "pi-cards" },
      h(
        "div",
        { class: "pi-card" },
        h("h4", {}, "Type scores in"),
        h("p", { class: "fine" }, "One student or a whole class, row by row."),
        h(
          "button",
          {
            type: "button",
            class: "btn",
            "data-source": "manual",
            on: {
              click: () => (
                Object.assign(wiz, { source: "manual", sourceType: "manual", step: 1 }),
                ws.rerender()
              ),
            },
          },
          "Manual or bulk entry",
        ),
      ),
      h(
        "div",
        { class: "pi-card" },
        h("h4", {}, "Paste from a spreadsheet"),
        paste,
        h(
          "button",
          {
            type: "button",
            class: "btn",
            "data-source": "paste",
            on: { click: () => take(parseTable(paste.value), "pasted cells", "csv") },
          },
          "Use pasted cells",
        ),
      ),
      h(
        "div",
        { class: "pi-card" },
        h("h4", {}, "Paste report text"),
        reportText,
        h(
          "button",
          {
            type: "button",
            class: "btn",
            on: {
              click: () => (
                Object.assign(wiz, {
                  pdfText: reportText.value,
                  fileName: "pasted report text",
                  sourceType: "pdf",
                  source: "pdf",
                  step: 1,
                }),
                ws.rerender()
              ),
            },
          },
          "Read report text",
        ),
      ),
    ),
    h(
      "p",
      { class: "fine" },
      templateLinks(ws),
      " · ",
      h(
        "button",
        {
          type: "button",
          class: "linkish",
          "data-sample": "",
          on: { click: () => take(parseTable(SAMPLE), "sample (fictional)", "csv") },
        },
        "Try the wizard with a fictional sample file",
      ),
    ),
  );
}

function stepIdentify(ws) {
  const type = h(
    "select",
    { id: "piAsType" },
    ASSESSMENT_TYPES.map((t) =>
      h("option", { value: t, selected: t === wiz.assessment }, ASSESSMENTS[t].label),
    ),
  );
  const year = h("input", {
    id: "piAsYear",
    type: "text",
    placeholder: "2025-26",
    value: wiz.year,
    size: 8,
  });
  return h(
    "div",
    { class: "pi-stack" },
    h(
      "p",
      {},
      "Which assessment are these results from? A column in the file overrides these defaults row by row.",
    ),
    h(
      "div",
      { class: "pi-form" },
      h("label", { class: "pi-field", for: "piAsType" }, h("span", {}, "Assessment"), type),
      h(
        "label",
        { class: "pi-field", for: "piAsYear" },
        h("span", {}, "School year (if the file has none)"),
        year,
      ),
    ),
    h(
      "p",
      { class: "fine" },
      `ACCESS was revised in ${SCALE_RESET_YEAR} and its scale reset. WIDA applies the new proficiency cut scores beginning in 2026-27; 2025-26 proficiency levels remain on the 2016 cut scores. The studio keeps both transitions separate.`,
    ),
    nav(ws, {
      next: () => {
        Object.assign(wiz, {
          assessment: type.value,
          year: year.value.trim(),
        });
        if (wiz.source === "manual") Object.assign(wiz, { drafts: [blankDraft(wiz)], step: 4 });
        else if (wiz.source === "pdf") {
          const got = scoresFromReportText(wiz.pdfText);
          const d = blankDraft(wiz);
          Object.assign(d, { year: got.year || wiz.year, grade: got.grade, student: got.student });
          for (const [k, v] of Object.entries(got.scores)) d.scores[k] = { ...d.scores[k], ...v };
          wiz.error = got.found
            ? `Found ${got.found} score lines. Check every value against the report.`
            : "No scores were recognised. Type them from the report.";
          Object.assign(wiz, { drafts: [d], step: 4 });
        } else wiz.step = 2;
        ws.rerender();
      },
    }),
  );
}

function stepMap(ws) {
  const header = wiz.table[0];
  const selects = header.map((col, i) => {
    const sel = h(
      "select",
      { "aria-label": `Field for column "${col}"`, "data-map": String(i) },
      FIELD_LABELS.map(([v, l]) => h("option", { value: v, selected: wiz.mapping[i] === v }, l)),
    );
    sel.addEventListener("change", () => (wiz.mapping[i] = sel.value));
    return sel;
  });
  return h(
    "div",
    { class: "pi-stack" },
    wiz.error ? h("p", { class: "pi-note", role: "alert" }, wiz.error) : null,
    wiz.notes?.length
      ? h("ul", { class: "pi-note", "data-prep-notes": "" }, wiz.notes.map((n) => h("li", {}, n)))
      : null,
    h(
      "p",
      {},
      `${wiz.table.length - 1} data rows in ${wiz.fileName}. Columns were matched automatically; change any that are wrong.`,
    ),
    table(
      "Column mapping",
      ["Column in the file", "First value", "Studio field"],
      header.map((col, i) => [
        col || `(column ${i + 1})`,
        String(wiz.table[1]?.[i] ?? ""),
        selects[i],
      ]),
    ),
    nav(ws, {
      next: () => {
        const stop = (msg) => ((wiz.error = msg), ws.rerender(), ws.announce(msg));
        if (!["student", "firstName", "lastName", "studentId"].some((f) => wiz.mapping.includes(f)))
          return stop("Choose which column holds the student: a name, first and last name, or a student ID.");
        if (!isLong(wiz.mapping) && !wiz.mapping.some((f) => /:(level|scale)$/.test(f)))
          return stop(
            "No score columns are mapped yet. Set at least one column to a level or scale score, such as Listening level.",
          );
        wiz.error = "";
        wiz.drafts = draftsFromTable(wiz.table, wiz.mapping, {
          assessment: wiz.assessment,
          year: wiz.year,
          levelVersion: wiz.levelVersion,
        });
        wiz.step = 3;
        ws.rerender();
        const p = preview(ws);
        const bad = p.summary.error + p.summary.duplicate;
        ws.announce(
          bad
            ? `Checked ${p.summary.total} rows. ${bad} need attention before they can be imported.`
            : `Checked ${p.summary.total} rows. No problems found.`,
        );
      },
    }),
    isLong(wiz.mapping)
      ? h(
          "p",
          { class: "fine" },
          "Long format detected: rows for the same student, assessment and year are combined into one result.",
        )
      : null,
  );
}

const preview = (ws) =>
  validateDrafts(wiz.drafts, {
    roster: ws.students.filter((s) => s.onRoster).map((s) => ({ id: s.id, name: s.name })),
    stores: loadStores(),
    today: ws.today,
  });

const hasSem = (r) => Object.values(r.draft?.scores || {}).some((sc) => String(sc.sem ?? "").trim() !== "");
const semSummary = (p) => {
  const n = p.rows.filter(hasSem).length;
  return n
    ? `supplied on ${n} of ${p.rows.length} rows`
    : "not supplied. Scores will be shown without a range, and growth cannot be tested against measurement error.";
};

/** Plain-language "what we found" card: students, assessments and years, scores present, what happens next. */
function foundSummary(p) {
  const students = new Set(p.rows.filter((r) => r.studentId).map((r) => r.studentId));
  const tests = new Map();
  for (const r of p.rows) {
    const k = `${ASSESSMENTS[r.row.assessment]?.short || r.row.assessment || "Unknown"} ${r.row.year || "(no year)"}`;
    tests.set(k, (tests.get(k) || 0) + 1);
  }
  const keys = [...DOMAINS, "Overall"].filter((k) =>
    p.rows.some((r) => {
      const sc = r.draft?.scores?.[k];
      return sc && (String(sc.level ?? "") !== "" || String(sc.scale ?? "") !== "");
    }),
  );
  const s = p.summary;
  const skip = s.error + s.duplicate;
  const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
  return h(
    "section",
    { class: "pi-found", "aria-labelledby": "piFoundT", "data-found": "" },
    h("h4", { id: "piFoundT" }, "What we found"),
    h(
      "ul",
      {},
      h("li", {}, h("strong", {}, plural(students.size, "student")), ` in ${plural(s.total, "row")}${wiz.fileName ? ` from ${wiz.fileName}` : ""}`),
      h("li", {}, h("strong", {}, "Assessments: "), [...tests].map(([k, n]) => `${k} (${n})`).join(", ") || "none recognised"),
      h("li", {}, h("strong", {}, "Scores present: "), keys.length ? keys.join(", ") : "none yet"),
      h("li", {}, h("strong", {}, "Margin of error (SEM): "), semSummary(p)),
      h(
        "li",
        {},
        h("strong", {}, "Next: "),
        `${s.new} ready to import`,
        s.conflict ? `, ${s.conflict} differ from results on file (kept unless you choose to replace)` : "",
        s.unchanged ? `, ${s.unchanged} already on file` : "",
        skip ? `, ${skip} will be skipped until fixed` : "",
        ". Nothing is saved until you confirm.",
      ),
    ),
  );
}

function stepValidate(ws) {
  const p = preview(ws);
  signalChecked(p);
  return h(
    "div",
    { class: "pi-stack" },
    foundSummary(p),
    problemsPanel(p),
    h(
      "ul",
      { class: "pi-stats", "data-import-summary": "" },
      Object.entries(p.summary).map(([k, v]) =>
        h("li", {}, h("strong", {}, String(v)), ` ${k === "total" ? "results" : STATUS_WORDS[k]}`),
      ),
    ),
    table(
      "Validation",
      ["Row", "Student", "Assessment", "Status", "Problems and notes"],
      p.rows.map((r) => [
        String(r.line),
        r.student || "—",
        `${ASSESSMENTS[r.row.assessment]?.short || "?"} ${r.row.year || ""}`,
        h(
          "span",
          { class: `pi-chip is-${r.status}`, "data-import-status": r.status },
          STATUS_WORDS[r.status],
        ),
        r.issues.length ? r.issues.map(issueText).join(" ") : "—",
      ]),
    ),
    nav(ws, { next: () => ((wiz.step = 4), ws.rerender()), nextLabel: "Review and correct" }),
  );
}

function stepReview(ws) {
  const p = preview(ws);
  signalChecked(p);
  const cell = (d, path, label, size = 5) => {
    const get = () => path.reduce((o, k) => o?.[k], d) ?? "";
    const input = h("input", {
      type: "text",
      value: get(),
      size,
      "aria-label": `${label}, row ${wiz.drafts.indexOf(d) + 1}`,
    });
    input.addEventListener("change", () => {
      let o = d;
      for (const k of path.slice(0, -1)) o = o[k];
      o[path.at(-1)] = input.value.trim();
      ws.rerender();
    });
    return input;
  };
  const rows = wiz.drafts.map((d, i) => {
    const r = p.rows[i];
    const sel = h(
      "select",
      { "aria-label": `Assessment, row ${i + 1}` },
      ASSESSMENT_TYPES.map((t) =>
        h("option", { value: t, selected: d.assessment === t }, ASSESSMENTS[t].short),
      ),
    );
    sel.addEventListener("change", () => ((d.assessment = sel.value), ws.rerender()));
    return h(
      "tr",
      { class: `is-${r.status}`, "data-review-row": String(i) },
      h("td", {}, cell(d, ["student"], "Student", 14)),
      h("td", {}, sel),
      h("td", {}, cell(d, ["year"], "School year", 7)),
      h("td", {}, cell(d, ["date"], "Date", 10)),
      h("td", {}, cell(d, ["grade"], "Grade", 2)),
      ...[...DOMAINS, "Overall"].map((k) =>
        h(
          "td",
          {},
          cell(d, ["scores", k, "level"], `${k} level`, 3),
          cell(d, ["scores", k, "scale"], `${k} scale`, 3),
        ),
      ),
      h(
        "td",
        {},
        h("span", { class: `pi-chip is-${r.status}` }, STATUS_WORDS[r.status]),
        h("span", { class: "fine" }, ` ${[...r.errors, ...r.warnings].join(" ")}`),
        h(
          "button",
          {
            type: "button",
            class: "ghost small",
            on: { click: () => (wiz.drafts.splice(i, 1), ws.rerender()) },
          },
          "Remove",
        ),
      ),
    );
  });
  return h(
    "div",
    { class: "pi-stack" },
    wiz.error ? h("p", { class: "pi-note", role: "status" }, wiz.error) : null,
    h(
      "p",
      {},
      "Correct anything that does not match the score report. Each cell holds level (top) and scale score (bottom).",
    ),
    h(
      "div",
      { class: "pi-table-wrap", role: "region", "aria-label": "Review table", tabindex: "0" },
      h(
        "table",
        { class: "pi-table pi-review" },
        h(
          "thead",
          {},
          h(
            "tr",
            {},
            ["Student", "Assessment", "Year", "Date", "Grade", ...DOMAINS, "Overall", "Status"].map(
              (x) => h("th", { scope: "col" }, x),
            ),
          ),
        ),
        h("tbody", {}, rows),
      ),
    ),
    h(
      "button",
      {
        type: "button",
        class: "btn small ghost",
        "data-add-row": "",
        on: { click: () => (wiz.drafts.push(blankDraft(wiz)), ws.rerender()) },
      },
      "Add a row",
    ),
    nav(ws, { next: () => ((wiz.step = 5), ws.rerender()), nextLabel: "Continue to save" }),
  );
}

function stepSave(ws) {
  const p = preview(ws);
  const replace = h("input", { type: "checkbox", id: "piReplace", checked: wiz.replace });
  replace.addEventListener("change", () => (wiz.replace = replace.checked));
  const verified = h("input", { type: "checkbox", id: "piVerified", checked: wiz.verified });
  verified.addEventListener("change", () => (wiz.verified = verified.checked));
  const take = p.summary.new + (wiz.replace ? p.summary.conflict : 0);
  return h(
    "div",
    { class: "pi-stack" },
    foundSummary(p),
    ws.mode === "demo"
      ? h(
          "p",
          { class: "pi-note", "data-demo-no-save": "" },
          "The Sample class never saves imports. Switch to My class at the top to import these rows.",
        )
      : h(
          "div",
          {},
          h(
            "p",
            {},
            `${p.summary.new} new result(s) ready; ${p.summary.conflict} conflict(s); ${p.summary.error + p.summary.duplicate} row(s) will be skipped.`,
          ),
          h(
            "label",
            { class: "pi-check", for: "piVerified" },
            verified,
            " I checked these values against the official score reports.",
          ),
          p.summary.conflict
            ? h(
                "label",
                { class: "pi-check", for: "piReplace" },
                replace,
                " Replace results already on file where they differ",
              )
            : null,
          h(
            "p",
            { class: "fine" },
            "Saved only in this browser on this device, beside your Teacher Hub roster. You can undo this import.",
          ),
          h(
            "button",
            {
              type: "button",
              class: "btn",
              "data-confirm-import": "",
              on: {
                click: () => {
                  const fresh = preview(ws);
                  for (const r of fresh.rows) r.row.verified = wiz.verified;
                  const at = new Date().toISOString();
                  const res = applyImport(loadStores(), fresh, {
                    replaceConflicts: wiz.replace,
                    importId: `imp-${Date.now().toString(36)}`,
                    at,
                    fileName: wiz.fileName || "manual entry",
                    sourceType: wiz.sourceType,
                  });
                  if (!saveStores(res.stores))
                    return ws.announce("This browser could not save (storage may be full).");
                  write(KEYS.imports, [...read(KEYS.imports, []), res.log].slice(-10));
                  audit("import", { source: wiz.sourceType, records: res.log.applied });
                  wiz.result = res.log;
                  wiz.firstStudent = fresh.rows.find(
                    (r) => r.status === "new" || r.status === "conflict",
                  )?.studentId;
                  wiz.step = 6;
                  signal("ready", {
                    okCount: res.log.applied,
                    issueCount: fresh.summary.error + fresh.summary.duplicate,
                  });
                  ws.announce(`Imported ${res.log.applied} result(s).`);
                  ws.reload();
                },
              },
            },
            take ? `Import ${take} result(s)` : "Nothing to import",
          ),
        ),
    nav(ws),
  );
}

function stepAnalyze(ws) {
  return h(
    "div",
    { class: "pi-stack" },
    h(
      "p",
      { role: "status", "data-import-done": "" },
      `${wiz.result?.applied ?? 0} result(s) saved.`,
    ),
    h(
      "div",
      { class: "pi-row" },
      pendingFiles.length
        ? h("button", { type: "button", class: "btn btn-primary", on: { click: () => importFile(ws, pendingFiles.shift(), { keepQueue: true }) } }, `Review next file (${pendingFiles.length} remaining)`)
        : null,
      h(
        "button",
        {
          type: "button",
          class: "btn",
          "data-open-analysis": "",
          on: {
            click: () => {
              if (wiz.firstStudent) ws.selected = wiz.firstStudent;
              resetWizard();
              ws.go("overview");
            },
          },
        },
        "Open the analysis",
      ),
      h(
        "button",
        { type: "button", class: "btn ghost", on: { click: () => (resetWizard(), ws.rerender()) } },
        "Import more",
      ),
    ),
  );
}

function wizard(ws) {
  const body = [stepSource, stepIdentify, stepMap, stepValidate, stepReview, stepSave, stepAnalyze][
    wiz.step
  ](ws);
  return h(
    "section",
    { "aria-labelledby": "piWizT", class: "pi-wizard" },
    h("h3", { id: "piWizT" }, "Import data"),
    stepper(),
    body,
  );
}

function qualityPanel(ws) {
  const q = qualityReport(ws.students, { today: ws.today });
  return h(
    "section",
    { "aria-labelledby": "piQualTitle" },
    h(
      "h3",
      { id: "piQualTitle" },
      "Data quality",
      tip(
        "Data quality",
        "Checks for gaps and suspicious values in reported results. Nothing is changed automatically; fix the source record.",
      ),
    ),
    h(
      "ul",
      { class: "pi-stats" },
      Object.entries(q.counts).map(([k, v]) =>
        h("li", { "data-quality": k }, h("strong", {}, String(v)), ` ${QUALITY_WORDS[k]}`),
      ),
    ),
    q.findings.length
      ? table(
          "Data-quality findings",
          ["Student", "Check", "Detail"],
          q.findings.map((f) => [f.student, QUALITY_WORDS[f.kind], f.detail]),
        )
      : h(
          "p",
          { class: "pi-note" },
          ws.students.length ? "No data-quality issues found." : "No students yet.",
        ),
  );
}

function manage(ws) {
  if (ws.mode === "demo") return null;
  const st = ws.student();
  const log = read(KEYS.imports, []);
  const last = log.at(-1);
  const events = read(KEYS.audit, []);
  return h(
    "section",
    { "aria-labelledby": "piManT" },
    h("h3", { id: "piManT" }, "Manage records"),
    st
      ? table(
          `Results on file for ${st.name}`,
          ["Assessment", "Source", "Verified", ""],
          recordsOf(st).map((r) => [
            `${ASSESSMENTS[r.assessmentType].short} ${r.academicYear}${r.administrationDate ? ` ${r.administrationDate}` : ""}`,
            r.sourceType,
            r.sourceVerified ? "Yes" : "No",
            h(
              "button",
              {
                type: "button",
                class: "ghost small",
                "data-delete-record": r.assessmentId,
                on: {
                  click: () => {
                    saveStores(removeRow(loadStores(), st.id, r.assessmentId));
                    audit("delete-record", { records: 1 });
                    ws.announce("Result deleted.");
                    ws.reload();
                  },
                },
              },
              "Delete",
            ),
          ]),
        )
      : null,
    last
      ? h(
          "p",
          {},
          `Last import: ${last.applied} result(s) from ${last.fileName}, ${new Date(last.at).toLocaleString()}. `,
          h(
            "button",
            {
              type: "button",
              class: "btn small ghost",
              "data-undo-import": "",
              on: {
                click: () => {
                  saveStores(undoImport(loadStores(), last));
                  write(KEYS.imports, log.slice(0, -1));
                  audit("undo-import", { records: last.applied });
                  ws.announce("Import undone.");
                  ws.reload();
                },
              },
            },
            "Undo this import",
          ),
        )
      : null,
    h(
      "details",
      { class: "pi-more" },
      h("summary", {}, `Audit log (${events.length} events, no names or scores)`),
      events.length
        ? table(
            "Audit log",
            ["When", "Action", "Detail"],
            events
              .slice(-20)
              .reverse()
              .map((e) => [
                new Date(e.at).toLocaleString(),
                e.action,
                Object.entries(e)
                  .filter(([k]) => !["at", "action"].includes(k))
                  .map(([k, v]) => `${k}: ${v}`)
                  .join(", "),
              ]),
          )
        : h("p", { class: "fine" }, "Nothing logged yet."),
    ),
    h(
      "button",
      {
        type: "button",
        class: "btn small ghost",
        "data-delete-interim": "",
        on: {
          click: () => {
            const s = loadStores();
            saveStores({ official: s.official, interim: {} });
            write(KEYS.real, {});
            audit("delete-studio-data", {});
            ws.announce(
              "MODEL results and studio settings deleted. ACCESS results stay in the Teacher Hub, where its own Remove everything clears them.",
            );
            ws.reload();
          },
        },
      },
      "Delete MODEL results and studio settings",
    ),
  );
}

export function renderData(ws) {
  armPageDrop(ws);
  return h(
    "div",
    { class: "pi-stack", "data-import-page": "" },
    sectionHead(
      "Import and manage data",
      "Bring scores in, check what was found, then save. Everything stays on this device.",
      h("button", { type: "button", class: "btn small", "data-open-sources": "", on: { click: () => ws.go("sources") } }, "Other data sources: MAP, unit tests, attendance"),
    ),
    wizard(ws),
    qualityPanel(ws),
    manage(ws),
  );
}
export { resetWizard };
