// Class data importer: bring in assessment scores (file, pasted cells, project file or the sample), check the
// column mapping with a live preview, attach a supplemental file, see how students join the ACCESS roster, and
// export, save or clear. Everything is read and kept on this device; nothing is uploaded.
import { emptyState, inferFields } from "./cd-core.js";
import { buildCSV, projectJSON, readProjectText } from "./cd-plan-files.js";
import { diagnose, extraMatch, readTableFile, rosterMatch, rowsFromText } from "./cd-import.js";
import { MAX_ROWS } from "./cd-store.js";
import { confirmPanel, download, mappingPanel } from "./view-cd-data-parts.js";
import { h } from "./dom.js";
import { receiptsCard } from "./cd-receipts-card.js";
import { sectionHead } from "./view-common.js";
import { dropZone } from "./view-data.js";

const mstate = (ws) => (ws.sub.cdm ||= { pending: null, paste: "", error: "", confirm: null });
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const card = (id, title, ...kids) => h("section", { class: "pi-card cd-card", "aria-labelledby": `${id}-h`, "data-cd-card": id }, h("h3", { id: `${id}-h`, tabindex: "-1" }, title), ...kids);
const focusLater = (id) => document.getElementById(id)?.focus();

function fail(ws, msg) {
  mstate(ws).error = msg;
  ws.announce(msg);
  ws.rerender();
}

/** A main-data file or pasted cells become a pending import the teacher checks before it replaces anything. */
function stage(ws, rows, name) {
  const m = mstate(ws);
  m.error = "";
  if (rows.length > MAX_ROWS) return fail(ws, `${name} has ${rows.length.toLocaleString()} rows. Class data keeps up to ${MAX_ROWS.toLocaleString()} rows, so nothing was loaded. Split the file by class or term.`);
  if (!rows.length) return fail(ws, "No rows were found. The first row should be the column names.");
  m.pending = { name, rows, fields: inferFields(Object.keys(rows[0]), rows) };
  ws.announce(`Read ${plural(rows.length, "row", "rows")} from ${name}. Check the column choices, then use the file.`);
  ws.rerender();
  focusLater("cd-pending-h");
}
async function onMainFile(ws, file) {
  if (!file) return;
  try {
    stage(ws, await readTableFile(file), file.name);
  } catch (e) {
    fail(ws, e.message);
  }
}
async function onMainFiles(ws, files) {
  if (files.length === 1) return onMainFile(ws, files[0]);
  try {
    const combined = [];
    for (const file of files) {
      const rows = await readTableFile(file);
      const fields = inferFields(Object.keys(rows[0]), rows);
      if (!fields.student || !fields.score)
        throw new Error(`${file.name} needs a student and a score column. No files were loaded.`);
      for (const row of rows) combined.push({
        "Student Name": row[fields.student] ?? "",
        "Score (%)": row[fields.score] ?? "",
        Standard: row[fields.standard] ?? "",
        Assessment: row[fields.assessment] ?? "",
        "Class/Period": row[fields.className] ?? "",
        Date: row[fields.date] ?? "",
        "Source file": file.name,
      });
    }
    stage(ws, combined, `${files.length} files`);
  } catch (e) {
    fail(ws, e.message);
  }
}
async function onSuppFile(ws, file) {
  if (!file) return;
  try {
    const rows = await readTableFile(file);
    if (rows.length > MAX_ROWS) return fail(ws, `That file has ${rows.length.toLocaleString()} rows; the limit is ${MAX_ROWS.toLocaleString()}.`);
    mstate(ws).error = "";
    ws.cdSet({ extraRows: rows }, { render: false });
    const numeric = ws.cdSupplement().numeric;
    if (numeric.length && !numeric.includes(ws.cd.advanced.corrField)) ws.cdSet({ advanced: { corrField: numeric[0] } }, { render: false });
    ws.announce(`Supplemental file attached: ${plural(rows.length, "row", "rows")}.`);
    ws.rerender();
  } catch (e) {
    fail(ws, e.message);
  }
}
async function onProjectFile(ws, file) {
  if (!file) return;
  const m = mstate(ws);
  const res = readProjectText(await file.text());
  if (!res.ok) return fail(ws, `This project file could not be loaded. ${res.problems.join(" ")}`);
  m.error = "";
  const load = () => {
    m.confirm = null;
    ws.cdSet({ ...res.state, sample: false });
    ws.announce(`Project loaded: ${plural(res.state.rows.length, "score row", "score rows")}.`);
  };
  if (ws.cd.rows.length && !ws.cd.sample) ask(ws, "cd-load-project", "Load this project file?", `It replaces the ${plural(ws.cd.rows.length, "row", "rows")} of class data you have now. Save a project file first if you want to keep them.`, "Yes, load the project", load);
  else load();
}

/** Open the in-page confirmation step; `from` is the control to return to if the teacher keeps what they have. */
function ask(ws, from, title, text, yes, run) {
  const m = mstate(ws);
  m.confirm = { from, title, text, yes, run };
  ws.rerender();
  focusLater("cd-confirm");
}

function pendingCard(ws) {
  const m = mstate(ws);
  const p = m.pending;
  if (!p) return null;
  const replacing = ws.cd.rows.length && !ws.cd.sample;
  const use = () => {
    const base = emptyState();
    m.pending = null;
    ws.cdSet({ rows: p.rows, fields: p.fields, sample: false, filters: base.filters, extraRows: ws.cd.sample ? [] : ws.cd.extraRows, advanced: { corrField: "" } });
    ws.announce(`Loaded ${plural(ws.cdRecords().length, "score record", "score records")} from ${p.name}.`);
  };
  const usable = p.rows.length <= MAX_ROWS && diagnose(p.rows, p.fields).usable > 0;
  return card(
    "cd-pending",
    `Check ${p.name}`,
    h("p", {}, `${plural(p.rows.length, "row", "rows")} read. Match each column below; the counts and the preview update as you choose.`),
    mappingPanel({
      rows: p.rows,
      fields: p.fields,
      idPrefix: "cd-pmap",
      onField: (k, v, id) => {
        p.fields[k] = v;
        ws.rerender();
        focusLater(id);
      },
    }),
    replacing ? h("p", { class: "pi-note" }, `Using this file replaces the ${plural(ws.cd.rows.length, "row", "rows")} of class data you have now. Save a project file first if you want to keep them.`) : null,
    h(
      "div",
      { class: "cd-actions" },
      h("button", { type: "button", class: "btn btn-primary", id: "cd-use-file", disabled: !usable, on: { click: use } }, replacing ? "Replace my class data with this file" : "Use this file"),
      h("button", { type: "button", class: "btn", on: { click: () => ((m.pending = null), ws.rerender(), focusLater("cd-paste")) } }, "Cancel"),
    ),
  );
}

function currentCard(ws) {
  const rows = ws.cd.rows;
  return card(
    "cd-current",
    "Your class data",
    rows.length
      ? [
          h("p", {}, `${plural(rows.length, "row", "rows")}${ws.cd.sample ? ", sample data (fictional students)" : ""}. Change a column here if a view reads the wrong one.`),
          mappingPanel({ rows, fields: ws.cd.fields, idPrefix: "cd-map", onField: (k, v, id) => (ws.cdSet({ fields: { [k]: v } }), focusLater(id)) }),
        ]
      : h("p", { class: "pi-note" }, "Nothing is loaded yet. Bring in a file, paste cells, or try the sample class data below."),
  );
}

function importCard(ws) {
  const m = mstate(ws);
  const paste = h("textarea", { id: "cd-paste", rows: 6, spellcheck: "false", placeholder: "Paste cells copied from a spreadsheet (with the header row), or CSV text.", "aria-label": "Pasted spreadsheet cells" }, m.paste);
  paste.addEventListener("input", () => (m.paste = paste.value));
  return card(
    "cd-import",
    "Bring in assessment scores",
    h("p", { class: "cd-hint" }, "One row per score. The best columns are Student Name, Score, Standard, Assessment and Class/Period."),
    dropZone(ws, { id: "cd-main-file", title: "Drop class assessment files here", onFiles: (files) => onMainFiles(ws, files), accept: ".csv,.tsv,.txt,.xlsx", sub: "Choose several CSV, TSV or Excel files. Review the combined rows before using them. Nothing is uploaded." }),
    h("p", { class: "pi-or" }, "Or paste from a spreadsheet"),
    h("div", { class: "pi-field" }, h("label", { for: "cd-paste" }, "Pasted cells"), paste),
    h("button", { type: "button", class: "btn", on: { click: () => (m.paste.trim() ? stage(ws, rowsFromText(m.paste), "pasted cells") : fail(ws, "Paste some cells first, with the column names in the first row.")) } }, "Read pasted cells"),
  );
}

const nameList = (names) => (names.length ? h("p", { class: "cd-hint" }, `Not matched: ${names.join(", ")}.`) : null);

function supplementCard(ws) {
  const has = ws.cd.extraRows.length > 0;
  const supp = ws.cdSupplement();
  const recs = ws.cdRecords();
  const em = has && recs.length ? extraMatch(recs, ws.cd.extraRows, supp.field) : null;
  return card(
    "cd-supp",
    "Supplemental student data",
    h("p", { class: "cd-hint" }, "Optional. Add one row per student: attendance, intervention group, missing work, behavior points, tutoring minutes, or any number or category. Rows join by student name."),
    dropZone(ws, { id: "cd-supp-file", compact: true, title: "Attach a supplemental file", onFile: (f) => onSuppFile(ws, f), accept: ".csv,.tsv,.txt,.xlsx", sub: "CSV, TSV or Excel (.xlsx)." }),
    has
      ? h(
          "div",
          { class: "cd-supp-status", "data-cd-supp": "" },
          h("p", {}, `${plural(ws.cd.extraRows.length, "supplemental row", "supplemental rows")} attached. Found ${plural(supp.numeric.length, "number field", "number fields")} (${supp.numeric.join(", ") || "none"}) and ${plural(supp.categorical.length, "category field", "category fields")} (${supp.categorical.join(", ") || "none"}).`),
          em ? h("p", {}, `${em.matched} of ${em.total} students found in this file by name.`) : null,
          em ? nameList(em.unmatched) : null,
          h("button", { type: "button", class: "btn small", on: { click: () => (ws.cdSet({ extraRows: [], advanced: { corrField: "" } }), ws.announce("Supplemental data removed.")) } }, "Remove supplemental data"),
        )
      : null,
  );
}

function rosterCard(ws) {
  const recs = ws.cdRecords();
  const rm = rosterMatch(recs, ws.students);
  let body;
  if (!recs.length) body = "Once class data is loaded, students are matched to your ACCESS roster by name.";
  else if (!rm.rosterSize) body = "No ACCESS scores are loaded in this class yet, so there is nothing to match. Import ACCESS scores and the language level joins automatically.";
  else body = `${rm.matched} of ${rm.total} students matched to your ACCESS roster by name. Their ACCESS levels are available to compare with class scores.`;
  return card("cd-roster", "Joining with your ACCESS roster", h("p", { "data-cd-roster": "", role: "status" }, body), recs.length && rm.rosterSize ? nameList(rm.unmatched) : null);
}

function sampleCard(ws) {
  const run = () => {
    mstate(ws).confirm = null;
    ws.cdLoadSample();
  };
  const real = ws.cd.rows.length && !ws.cd.sample;
  return card(
    "cd-sample",
    "Sample class data",
    h("p", { class: "cd-hint" }, "Fictional students with four unit checks across four standards, two class periods, attendance and support fields. Good for trying every view."),
    h("button", { type: "button", class: "btn", id: "cd-load-sample", on: { click: () => (real ? ask(ws, "cd-load-sample", "Replace your class data with the sample?", `The sample replaces the ${plural(ws.cd.rows.length, "row", "rows")} you have now. Save a project file first if you want to keep them.`, "Yes, load the sample", run) : run()) } }, "Load the sample class data"),
  );
}

function filesCard(ws) {
  const none = !ws.cd.rows.length;
  const proj = h("input", { type: "file", id: "cd-project-file", accept: ".json,application/json", class: "pi-drop-input" });
  proj.addEventListener("change", () => onProjectFile(ws, proj.files?.[0]));
  return card(
    "cd-files",
    "Save, load and export",
    h("p", { class: "cd-hint" }, "A project file holds your scores, column choices and plans. It contains student names: store it as you would a gradebook."),
    h(
      "div",
      { class: "cd-actions" },
      h("button", { type: "button", class: "btn", id: "cd-save-project", disabled: none, on: { click: () => (download("class-data-project.json", projectJSON(ws.cd), "application/json"), ws.announce("Project file saved to your downloads.")) } }, "Save project file"),
      proj,
      h("label", { for: "cd-project-file", class: "btn pi-drop-btn" }, "Load project file"),
      h("button", { type: "button", class: "btn", id: "cd-export-csv", disabled: none, on: { click: () => (download("class-data-scores.csv", buildCSV(ws.cdData()), "text/csv"), ws.announce("Scores saved as a CSV file.")) } }, "Export scores (CSV)"),
    ),
    h("p", { class: "cd-hint" }, "The CSV holds the records that match the current filters."),
  );
}

function clearCard(ws) {
  const demo = ws.mode === "demo";
  const none = !ws.cd.rows.length && !ws.cd.extraRows.length;
  const run = () => {
    mstate(ws).confirm = null;
    ws.cdClear();
  };
  return card(
    "cd-clear",
    demo ? "Reset the sample class" : "Clear this class data",
    h("p", { class: "cd-hint" }, demo ? "Puts the sample scores back and clears your filter choices." : "Removes the scores and supplemental data from this device. Other Studio data is not touched."),
    h(
      "button",
      { type: "button", class: "btn", id: "cd-clear-btn", disabled: none && !demo, on: { click: () => ask(ws, "cd-clear-btn", demo ? "Reset the sample class data?" : "Clear this class data?", demo ? "Any scores you loaded into the sample class are replaced by the sample scores." : `This deletes ${plural(ws.cd.rows.length, "row", "rows")} of scores from this device. It cannot be undone. Save a project file first if you may need them again.`, demo ? "Yes, reset it" : "Yes, delete it", run) } },
      demo ? "Reset sample class data" : "Clear class data…",
    ),
  );
}

export function renderClassDataManager(ws) {
  const m = mstate(ws);
  const c = m.confirm;
  const error = m.error;
  m.error = ""; // shown once, by the re-render that fail() asks for
  return h(
    "div",
    { class: "pi-stack cd-view cd-manager", "data-cd-manager": "" },
    sectionHead("Import and manage class data", "Upload, map, append and check your class assessment data without losing the current workspace."),
    h("p", { class: "pi-note" }, "Scores stay on this device. Nothing is uploaded. Class data is covered by Backup and Delete everything under More, Data and privacy."),
    error ? h("p", { class: "pi-error", role: "alert", "data-cd-error": "" }, error) : null,
    c ? confirmPanel({ title: c.title, text: c.text, yes: c.yes, onYes: c.run, onNo: () => ((m.confirm = null), ws.rerender(), focusLater(c.from)) }) : null,
    pendingCard(ws),
    currentCard(ws),
    importCard(ws),
    receiptsCard(ws),
    supplementCard(ws),
    rosterCard(ws),
    sampleCard(ws),
    filesCard(ws),
    clearCard(ws),
  );
}
