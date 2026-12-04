// PLC Data Prep: page wiring. State lives in memory and in localStorage (plc-store.js); every change redraws from it.
import { registerKeys } from "/assets/tt-kit/backup.js";
import { activeClass, onRoster } from "/assets/tt-kit/roster.js";
import { copyText, downloadFile, fileSlug, toCsv, toSummaryText } from "./plc-export.js";
import { mappingHtml, readMapping } from "./plc-mapping.js";
import { buildStudents, detectColumns, parseDelimited, toNum } from "./plc-parse.js";
import { draftProtocol, FIELDS, previousOf } from "./plc-protocol.js";
import { bandsHtml, chartHtml, compareHtml, esc, groupsHtml, itemsHtml, langHtml, statsHtml, studentsHtml } from "./plc-render.js";
import { sampleAssessment } from "./plc-sample.js";
import { analyze, BAND_LABEL, checkCuts, CUT_PRESETS, cutsOf, movement, r0 } from "./plc-score.js";
import { blankAssessment, loadAll, loadMode, saveAll, saveMode } from "./plc-store.js";

registerKeys("nt-plc-prep-");
const $ = (id) => document.getElementById(id);
const onLanguagePage = /(^|\.)thelanguagepage\.com$/.test(location.hostname);
const MAX_FILE = 2_000_000;

let store = loadAll();
let currentId = store[0]?.id ?? null;
let mode = loadMode();
let pending = null; // { parsed, mapping, fileName }
let compareId = "";
let rosterStudents = [];

const current = () => store.find((a) => a.id === currentId) || null;

function msg(text, kind = "", undo = null) {
  const box = $("msg");
  box.className = `plc-msg tt-noprint${kind ? ` is-${kind}` : ""}`;
  box.textContent = text;
  if (undo) {
    const b = Object.assign(document.createElement("button"), { type: "button", className: "tt-btn", textContent: "Undo" });
    b.addEventListener("click", () => {
      undo();
      msg("Undone.", "ok");
    });
    box.append(b);
  }
}

function persist() {
  if (!saveAll(store)) msg("This browser would not save your work (storage is full or blocked). It stays on this page until you close it.", "err");
}

/** Re-runs a render and puts the cursor back where it was, so typing in a field is not interrupted. */
function keepFocus(render) {
  const el = document.activeElement;
  const sel = el?.matches?.("input[type=text],input:not([type]),textarea") ? [el.selectionStart, el.selectionEnd] : null;
  const pick = el?.id ? `#${el.id}` : el?.dataset?.score ? `[data-score="${el.dataset.score}"]` : el?.dataset?.prop ? `[data-item="${el.dataset.item}"][data-prop="${el.dataset.prop}"]` : "";
  render();
  const next = pick && document.querySelector(pick);
  if (next && next !== document.activeElement) {
    next.focus();
    if (sel) next.setSelectionRange(sel[0], sel[1]);
  }
}

function refreshDrafts(a) {
  const draft = draftProtocol(a, analyze(a), { mode, prev: previousOf(store, a) });
  for (const f of FIELDS) if (a.auto[f.key]) a[f.key] = draft[f.key];
}

function renderPicker() {
  $("pick").innerHTML = store
    .map((a) => `<option value="${esc(a.id)}"${a.id === currentId ? " selected" : ""}>${esc(a.name || "Untitled")}${a.date ? ` · ${esc(a.date)}` : ""}${a.standard ? ` · ${esc(a.standard)}` : ""}</option>`)
    .join("");
}

function renderDetails(a) {
  $("fName").value = a.name || "";
  $("fStd").value = a.standard || "";
  $("fDate").value = a.date || "";
  $("fMax").value = a.max ?? "";
  const cuts = cutsOf(a);
  for (const [id, k] of [["cutEx", "ex"], ["cutPr", "pr"], ["cutAp", "ap"]]) $(id).value = cuts[k];
  $("presets").innerHTML = CUT_PRESETS.map((p, i) => `<button type="button" class="tt-chip" data-act="preset" data-arg="${i}">${p.label}</button>`).join("");
  $("cutWarn").textContent = "";
}

function renderCutNotes(a, an) {
  const pts = (p) => (an.max ? `${Math.round(((an.max * p) / 100) * 10) / 10} of ${an.max} points` : "");
  $("ptsEx").textContent = pts(an.cuts.ex);
  $("ptsPr").textContent = pts(an.cuts.pr);
  $("ptsAp").textContent = pts(an.cuts.ap);
  $("cutPrint").textContent = `Cut scores: Exceeds ${an.cuts.ex}%, Proficient ${an.cuts.pr}%, Approaching ${an.cuts.ap}%.`;
}

/** Updates the percent and band cells of the students table without rebuilding it, so a number field keeps its cursor. */
function updateRows(a, an) {
  const byStudent = new Map(an.scored.map((s) => [s.st, s]));
  const rows = $("studentsBox").querySelectorAll("tbody tr");
  a.students.forEach((st, i) => {
    const s = byStudent.get(st);
    if (!rows[i]) return;
    rows[i].cells[4].textContent = s ? `${r0(s.pct)}%` : "—";
    rows[i].cells[5].textContent = s ? BAND_LABEL[s.band] : "unscored";
  });
}

function renderAnalysis(a, { table = true } = {}) {
  const an = analyze(a);
  renderCutNotes(a, an);
  $("statsBox").innerHTML = statsHtml(an);
  $("bandsBox").innerHTML = bandsHtml(an);
  $("chartBox").innerHTML = an.count ? chartHtml(an) : `<p class="tt-empty">Add scores to see the chart.</p>`;
  $("groupsBox").innerHTML = groupsHtml(an, mode);
  $("secItems").hidden = !an.items.length;
  $("itemsBox").innerHTML = an.items.length ? itemsHtml(an, mode) : "";
  const hasLang = an.wida.length > 0 || an.langs.length > 0;
  $("secLang").hidden = !hasLang;
  $("langBox").innerHTML = hasLang ? langHtml(an) : "";
  if (table) {
    $("studentsBox").innerHTML = a.students.length
      ? studentsHtml(a, an, mode)
      : `<p class="tt-empty tt-noprint">No students yet. Paste scores above, upload a file, or start from your class list.</p>`;
  } else updateRows(a, an);
  for (const link of document.querySelectorAll("[data-for]")) link.hidden = $(link.dataset.for).hidden;
  renderCompare(a);
  renderPrintHead(a, an);
}

function renderCompare(a) {
  const others = store.filter((x) => x.id !== a.id);
  if (!others.length) {
    $("compareBox").innerHTML = `<p class="tt-note">Save a second assessment, such as a pre-test and post-test, to compare averages and see growth for each student.</p>`;
    return;
  }
  const prevDefault = previousOf(store, a)?.id || others[0].id;
  if (!others.some((x) => x.id === compareId)) compareId = prevDefault;
  const prev = store.find((x) => x.id === compareId);
  const picker = `<label class="tt-label tt-noprint plc-pick" for="cmpPick">Compare this assessment with<select class="tt-field" id="cmpPick">${others
    .map((x) => `<option value="${esc(x.id)}"${x.id === compareId ? " selected" : ""}>${esc(x.name || "Untitled")}${x.date ? ` · ${esc(x.date)}` : ""}</option>`)
    .join("")}</select></label>`;
  $("compareBox").innerHTML = picker + compareHtml(store, a, prev, prev ? movement(prev, a) : null, mode);
}

function renderProtocol(a) {
  $("protocolBox").innerHTML = FIELDS.map(
    (f) => `<div class="plc-field"><div class="plc-fhead"><label for="p-${f.key}">${f.label} <small class="tt-note">${f.hint}</small></label>
      <span class="plc-state tt-noprint" id="s-${f.key}">${a.auto[f.key] ? "Drafted by the tool" : "Edited by you"}</span>
      <button type="button" class="tt-btn is-quiet tt-noprint" data-act="redraft" data-arg="${f.key}">Redraft</button></div>
      <textarea class="tt-field" id="p-${f.key}" data-fld="${f.key}">${esc(a[f.key])}</textarea>
      <div class="plc-ptext print-only" id="t-${f.key}">${esc(a[f.key])}</div></div>`,
  ).join("");
}

function renderPrintHead(a, an) {
  const bits = [a.standard && `Standard: ${a.standard}`, a.date && `Date: ${a.date}`, `${an.count} students scored`, `Out of ${a.max || "?"} points`].filter(Boolean);
  $("printHead").innerHTML = `<h1>${esc(a.name || "Assessment")}</h1><p>${esc(bits.join("  ·  "))}</p>
    <p>PLC / data team. Meeting date: ____________ &nbsp; Facilitator: ____________ &nbsp; Present: ____________________</p>`;
}

function renderAll() {
  const a = current();
  $("start").hidden = store.length > 0;
  $("workspace").hidden = store.length === 0;
  if (!a) return;
  refreshDrafts(a);
  renderPicker();
  renderDetails(a);
  renderAnalysis(a);
  renderProtocol(a);
  for (const b of document.querySelectorAll("[data-act=mode]")) b.setAttribute("aria-pressed", String(b.dataset.arg === mode));
}

/** Data changed: redraft untouched protocol boxes, redraw numbers, save. */
function changed(a, { protocol = true, table = true } = {}) {
  refreshDrafts(a);
  keepFocus(() => {
    renderAnalysis(a, { table });
    if (protocol) renderProtocol(a);
  });
  persist();
}

function add(a, note) {
  store.push(a);
  currentId = a.id;
  pending = null;
  $("mapBox").hidden = true;
  $("fPaste").value = "";
  refreshDrafts(a);
  renderAll();
  persist();
  msg(note, "ok");
}

// ---------- reading a pasted or uploaded table ----------
function renderMap() {
  const box = $("mapBox");
  const built = buildStudents(pending.parsed, pending.mapping, rosterStudents);
  box.innerHTML = mappingHtml(pending.parsed, pending.mapping, built, rosterStudents.length);
  box.hidden = false;
}

function readText(text, fileName = "") {
  const parsed = text.trim() ? detectColumns(parseDelimited(text)) : null;
  if (!parsed || !parsed.data.length) {
    msg("Nothing to read yet. Paste your scores first: a name and a score on each line.", "err");
    return;
  }
  pending = { parsed, mapping: parsed.mapping, fileName };
  renderMap();
  $("mapBox").scrollIntoView({ block: "nearest" });
  msg("Check the columns below, then choose Use these scores.", "");
}

async function readFile(file) {
  if (!file) return;
  if (file.size > MAX_FILE) return msg("That file is larger than 2 MB. Export one assessment at a time.", "err");
  if (/\.(xlsx?|numbers)$/i.test(file.name)) return msg("Save the sheet as CSV first (File, Download, Comma-separated values), then upload that file.", "err");
  const text = await file.text();
  $("fPaste").value = text;
  readText(text, file.name.replace(/\.[^.]+$/, ""));
}

function applyScores() {
  if (!pending) return;
  const built = buildStudents(pending.parsed, pending.mapping, rosterStudents);
  if (!built.students.length) return msg("No students found with these column choices.", "err");
  let a = current();
  if (!a) {
    a = blankAssessment();
    store.push(a);
    currentId = a.id;
  }
  Object.assign(a, { students: built.students, items: built.items });
  if (built.max) a.max = built.max;
  if (!a.name && pending.fileName) a.name = pending.fileName;
  for (const f of FIELDS) if (!String(a[f.key]).trim()) a.auto[f.key] = true;
  pending = null;
  $("mapBox").hidden = true;
  refreshDrafts(a);
  renderAll();
  persist();
  msg(`Read ${built.students.length} students out of ${a.max} points. Bands and a draft protocol are below.`, "ok");
  $("hBands").focus();
}

function setupImport() {
  $("importRow").innerHTML = onLanguagePage
    ? "Importing from the eduwonderlab.com gradebook is not available on this site. Paste or upload a CSV instead."
    : `<button type="button" class="tt-btn" data-act="import">Import from the gradebook</button> Teacher key needed.`;
}

// ---------- actions ----------
const ACTIONS = {
  new() {
    add(blankAssessment(), "New assessment. Paste scores below, or add students from your class list.");
    $("fPaste").focus();
  },
  example() {
    add(sampleAssessment(), "Example loaded: a reading check with 24 students. It is saved in this browser. Delete it when you are done.");
  },
  fromClass() {
    if (!rosterStudents.length) {
      msg("Your class list is empty. Add students in Class & tools (bottom right), or paste scores instead.", "err");
      return globalThis.ttKit?.open("class");
    }
    const students = rosterStudents.map((s) => ({ name: s.name, score: null, wida: s.wida, lang: s.lang, id: s.id }));
    const note = `Added ${students.length} students from your class list. Type each score in the table.`;
    const a = current();
    if (a && !a.students.length) {
      Object.assign(a, { students, items: [] });
      renderAll();
      persist();
      return msg(note, "ok");
    }
    add(Object.assign(blankAssessment(), { students }), note);
  },
  parse: () => readText($("fPaste").value),
  apply: applyScores,
  cancelMap() {
    pending = null;
    $("mapBox").hidden = true;
  },
  async import() {
    const { importGradebook } = await import("./plc-gradebook.js");
    importGradebook({ msg, add, root: $("importBox") });
  },
  clearScores() {
    const a = current();
    if (!a?.students.length) return;
    const before = structuredClone(a);
    a.students = [];
    a.items = [];
    changed(a);
    msg("Scores cleared.", "ok", () => {
      Object.assign(a, before);
      changed(a);
    });
  },
  delete() {
    const a = current();
    if (!a || !confirm(`Delete “${a.name || "Untitled"}”? You can undo right after.`)) return;
    const at = store.indexOf(a);
    store.splice(at, 1);
    currentId = store[0]?.id ?? null;
    renderAll();
    persist();
    msg(`Deleted “${a.name || "Untitled"}”.`, "ok", () => {
      store.splice(at, 0, a);
      currentId = a.id;
      renderAll();
      persist();
    });
  },
  print() {
    globalThis.print();
  },
  async copy() {
    const a = current();
    if (!a) return;
    msg((await copyText(toSummaryText(a, analyze(a)))) ? "Summary copied. Paste it into an email or chat." : "Copy was blocked. Use Download text instead.", "ok");
  },
  txt() {
    const a = current();
    if (a) downloadFile(`plc-summary-${fileSlug(a.name)}.txt`, toSummaryText(a, analyze(a)), "text/plain;charset=utf-8");
  },
  csv() {
    const a = current();
    if (!a) return;
    downloadFile(`plc-data-${fileSlug(a.name)}.csv`, toCsv(a, analyze(a), mode), "text/csv;charset=utf-8");
    msg(mode === "initials" ? "CSV saved with initials only." : "CSV saved.", "ok");
  },
  mode(arg) {
    mode = arg === "initials" ? "initials" : "names";
    saveMode(mode);
    const a = current();
    if (!a) return;
    refreshDrafts(a);
    renderAll();
    persist();
  },
  preset(arg) {
    const a = current();
    if (!a) return;
    a.cuts = { ...CUT_PRESETS[Number(arg)].cuts };
    a.threshold = a.cuts.pr;
    renderDetails(a);
    changed(a);
  },
  redraft(arg) {
    const a = current();
    if (!a) return;
    a.auto[arg] = true;
    changed(a);
    msg("Redrafted from the numbers.", "ok");
  },
  redraftAll() {
    const a = current();
    if (!a) return;
    const before = structuredClone({ auto: a.auto, text: Object.fromEntries(FIELDS.map((f) => [f.key, a[f.key]])) });
    for (const f of FIELDS) a.auto[f.key] = true;
    changed(a);
    msg("Redrafted all boxes.", "ok", () => {
      a.auto = before.auto;
      Object.assign(a, before.text);
      renderProtocol(a);
      persist();
    });
  },
};

document.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-act]");
  if (btn && ACTIONS[btn.dataset.act]) ACTIONS[btn.dataset.act](btn.dataset.arg);
});

// ---------- field edits ----------
function bindDetails() {
  const text = { fName: "name", fStd: "standard", fDate: "date" };
  for (const [id, prop] of Object.entries(text)) {
    $(id).addEventListener("input", () => {
      const a = current();
      if (!a) return;
      a[prop] = $(id).value;
      if (id === "fName" || id === "fStd" || id === "fDate") renderPicker();
      changed(a, { protocol: false });
    });
  }
  $("fMax").addEventListener("input", () => {
    const a = current();
    if (!a) return;
    a.max = toNum($("fMax").value) || "";
    changed(a);
  });
  for (const id of ["cutEx", "cutPr", "cutAp"]) {
    $(id).addEventListener("input", () => {
      const a = current();
      if (!a) return;
      const cuts = { ex: Number($("cutEx").value), pr: Number($("cutPr").value), ap: Number($("cutAp").value) };
      const problem = checkCuts(cuts);
      $("cutWarn").textContent = problem;
      if (problem) return;
      a.cuts = cuts;
      a.threshold = cuts.pr;
      changed(a);
    });
  }
}

$("pick").addEventListener("change", () => {
  currentId = $("pick").value || null;
  pending = null;
  $("mapBox").hidden = true;
  renderAll();
});

$("protocolBox").addEventListener("input", (e) => {
  const key = e.target.dataset.fld;
  const a = current();
  if (!key || !a) return;
  a[key] = e.target.value;
  a.auto[key] = false;
  $(`s-${key}`).textContent = "Edited by you";
  $(`t-${key}`).textContent = e.target.value;
  persist();
});

$("studentsBox").addEventListener("input", (e) => {
  const i = e.target.dataset.score;
  const a = current();
  if (i === undefined || !a?.students[i]) return;
  a.students[i].score = toNum(e.target.value);
  changed(a, { table: false });
});
$("studentsBox").addEventListener("keydown", (e) => {
  if (e.key !== "Enter" || e.target.dataset.score === undefined) return;
  e.preventDefault();
  document.querySelector(`[data-score="${Number(e.target.dataset.score) + 1}"]`)?.focus();
});

$("itemsBox").addEventListener("change", (e) => {
  if (e.target.dataset.prop === "max") editItem(e.target);
});
$("itemsBox").addEventListener("input", (e) => {
  if (e.target.dataset.prop !== "max") editItem(e.target);
});
function editItem(target) {
  const { item, prop } = target.dataset;
  const a = current();
  if (item === undefined || !a?.items[item]) return;
  if (prop === "max") {
    const v = toNum(target.value);
    if (!v || v <= 0) return;
    a.items[item].max = v;
  } else a.items[item][prop] = target.value.trim();
  changed(a);
}

$("compareBox").addEventListener("change", (e) => {
  if (e.target.id !== "cmpPick") return;
  compareId = e.target.value;
  renderCompare(current());
  $("cmpPick").focus();
});

$("mapBox").addEventListener("change", (e) => {
  if (!pending) return;
  pending.mapping = readMapping($("mapBox"));
  renderMap();
  const next = e.target.id ? $(e.target.id) : document.querySelector(`[data-map-item="${e.target.dataset.mapItem}"]`);
  next?.focus();
});

$("fFile").addEventListener("change", (e) => {
  readFile(e.target.files[0]);
  e.target.value = "";
});
$("fPaste").addEventListener("dragover", (e) => e.preventDefault());
$("fPaste").addEventListener("drop", (e) => {
  if (!e.dataTransfer?.files?.length) return;
  e.preventDefault();
  readFile(e.dataTransfer.files[0]);
});

document.addEventListener("keydown", (e) => {
  if (!e.altKey || e.ctrlKey || e.metaKey) return;
  const act = { KeyN: "new", KeyP: "print", KeyC: "copy" }[e.code];
  if (act) {
    e.preventDefault();
    ACTIONS[act]();
  }
});

let reopen = [];
addEventListener("beforeprint", () => {
  reopen = [...document.querySelectorAll("details:not([open])")];
  for (const d of reopen) d.open = true;
});
addEventListener("afterprint", () => {
  for (const d of reopen) d.open = false;
});

onRoster((r) => {
  rosterStudents = activeClass(r)?.students || [];
  if (pending) renderMap();
});

setupImport();
bindDetails();
renderAll();
if (!store.length) msg("");
