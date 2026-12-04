// Class Dashboard: page wiring. State is in memory and in localStorage (cd-store.js); every change redraws from it.
import { registerKeys } from "/assets/tt-kit/backup.js";
import { activeClass, parseRosterText, readRoster, onRoster } from "/assets/tt-kit/roster.js";
import { toNum } from "../plc-data-prep/plc-parse.js";
import { copyText, downloadFile } from "../plc-data-prep/plc-export.js";
import { esc } from "../plc-data-prep/plc-render.js";
import { fileSlug, flagsText, gridCsv } from "./cd-export.js";
import { readScoreSheet } from "./cd-import.js";
import { buildOverview, localDate } from "./cd-model.js";
import { assignmentsHtml, flagListHtml, gridHtml, groupsHtml, statsHtml, talkHtml, trendHtml } from "./cd-render.js";
import { addAssignment, applySheet, classOf, exampleClass, loadStore, readLessonResults, saveStore, setScore, setTalk, withLessonResults } from "./cd-store.js";

registerKeys("nt-class-dashboard-");
const $ = (id) => document.getElementById(id);
const onLanguagePage = /(^|\.)thelanguagepage\.com$/.test(location.hostname);
const TABS = ["overview", "scores", "talk", "who", "groups", "trends"];
const MAX_FILE = 2_000_000;

let store = loadStore();
const lessons = readLessonResults();
const lessonCount = lessons.scores.length;
let roster = readRoster();
let tab = "overview";
let engaged = false; // true once the teacher chose a way to start, so the tabs show even with no data yet
let talkDate = localDate();
let o = null; // the overview last drawn
let view = pickInitialView();

function pickInitialView() {
  const saved = store.settings.lastClass;
  if (saved && (store.classes[saved] || roster.classes.some((c) => c.id === saved))) return saved;
  return activeClass(roster)?.id || "local";
}

const rosterClass = () => roster.classes.find((c) => c.id === view) || null;
const className = () => rosterClass()?.name || (view === "example" ? "Example class" : "Typed list");
const cls = () => classOf(store, view);
const people = () => rosterClass()?.students || cls().people;

function msg(text, kind = "", undo = null) {
  const box = $("msg");
  box.className = `cd-msg tt-noprint${kind ? ` is-${kind}` : ""}`;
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
  if (!saveStore(store)) msg("This browser would not save your work (storage is full or blocked). It stays on this page until you close it.", "err");
}

function model() {
  const c = cls();
  const data = store.settings.includeLessons && lessonCount ? withLessonResults(c, people(), lessons) : c;
  return buildOverview({ ...data, people: people() }, store.settings, localDate());
}

/** Re-runs a render and puts focus back on the same control, so typing and tapping are not interrupted. */
function keepFocus(render) {
  const el = document.activeElement;
  const sel = el?.matches?.("input[type=text],input:not([type]),textarea") ? [el.selectionStart, el.selectionEnd] : null;
  const pick = el?.id ? `#${el.id}` : el?.dataset?.arg ? `[data-act="${el.dataset.act}"][data-arg="${el.dataset.arg}"]` : el?.dataset?.s ? `[data-s="${el.dataset.s}"][data-a="${el.dataset.a}"]` : "";
  render();
  const next = pick && document.querySelector(pick);
  if (next && next !== document.activeElement) {
    next.focus();
    if (sel) next.setSelectionRange(sel[0], sel[1]);
  }
}

function renderPicker() {
  const opts = roster.classes.map((c) => [c.id, `${c.name} (${c.students.length})`]);
  if (!roster.classes.length || store.classes.local) opts.push(["local", "Typed list"]);
  if (store.classes.example) opts.push(["example", "Example class"]);
  if (!opts.some(([k]) => k === view)) opts.push([view, className()]);
  $("classPick").innerHTML = opts.map(([k, label]) => `<option value="${esc(k)}"${k === view ? " selected" : ""}>${esc(label)}</option>`).join("");
}

function renderTabs() {
  for (const b of document.querySelectorAll("[data-tab]")) b.setAttribute("aria-pressed", String(b.dataset.tab === tab));
  for (const t of TABS) $(`p-${t}`).hidden = t !== tab;
}

function renderSettings() {
  const s = store.settings;
  $("setLow").value = s.lowCut;
  $("setStale").value = s.staleDays;
  $("lessonWrap").hidden = !lessonCount;
  $("setLessons").checked = Boolean(s.includeLessons);
  $("lessonText").textContent = `Include ${lessonCount} lesson results that activities saved on this device`;
  $("exampleRow").hidden = view !== "example";
  $("serverNote").innerHTML = onLanguagePage
    ? "Server results are not available on this site. Paste scores or import a file instead."
    : `Results server connected? <a href="./server-debrief.html">Open server results</a> (advanced).`;
}

function renderPrintHead() {
  $("printHead").innerHTML = `<h1>${esc(className())}: class overview</h1><p>${esc(o.today)} · ${o.students.length} students · ${o.assignments.length} assignments</p>`;
}

function renderPanels({ skip = "" } = {}) {
  o = model();
  const empty = !engaged && !o.assignments.length && !cls().talk.length;
  $("emptyBox").hidden = !empty;
  $("views").hidden = empty;
  $("statsBox").innerHTML = statsHtml(o);
  $("topFlags").innerHTML = flagListHtml(o, 6);
  $("flagBox").innerHTML = flagListHtml(o);
  $("groupBox").innerHTML = groupsHtml(o);
  $("trendBox").innerHTML = trendHtml(o);
  if (skip !== "assignments") $("asBox").innerHTML = assignmentsHtml(cls());
  if (skip !== "grid") $("gridBox").innerHTML = gridHtml(o, new Set(cls().assignments.map((a) => a.id)));
  $("talkBox").innerHTML = talkHtml(o, cls(), talkDate);
  $("namesWrap").hidden = view !== "local";
  renderPrintHead();
}

function renderAll() {
  renderPicker();
  renderSettings();
  renderTabs();
  $("talkDate").value = talkDate;
  $("newDate").value ||= localDate();
  renderPanels();
  if (view === "local" && document.activeElement !== $("namesBox")) $("namesBox").value = cls().people.map((p) => [p.name, p.wida || "", p.lang].join("\t").replace(/\t+$/, "")).join("\n");
}

function changed(opts) {
  persist();
  keepFocus(() => renderPanels(opts));
}

function show(next) {
  tab = TABS.includes(next) ? next : "overview";
  renderTabs();
}

function switchClass(key) {
  view = key;
  store.settings.lastClass = key;
  persist();
  renderAll();
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function readFile(file) {
  if (!file) return;
  if (file.size > MAX_FILE) return msg("That file is larger than 2 MB. Upload one class at a time.", "err");
  if (/\.(xlsx?|numbers)$/i.test(file.name)) return msg("Save the sheet as CSV first (File, Download, Comma-separated values), then upload that file.", "err");
  $("fPaste").value = await file.text();
  await sleep(0);
  ACTIONS.paste();
}

const ACTIONS = {
  example() {
    engaged = true;
    store.classes.example = exampleClass(localDate());
    switchClass("example");
    show("overview");
    msg("Example class loaded: a language class with WIDA levels, home languages, six assignments and talk counts. Remove it in Settings when you are done.", "ok");
  },
  useClass() {
    engaged = true;
    if (!roster.classes.length) {
      msg("Your class list is empty. Add students in Class & tools (bottom right), under My class.", "err");
      return globalThis.ttKit?.open("class");
    }
    switchClass(activeClass(roster).id);
    show("scores");
    msg(`${className()} loaded with ${people().length} students. Add an assignment, then type scores.`, "ok");
    $("newLabel").focus();
  },
  goPaste() {
    engaged = true;
    show("scores");
    $("views").hidden = false;
    $("emptyBox").hidden = true;
    $("fPaste").focus();
  },
  addAssignment() {
    engaged = true;
    const label = $("newLabel").value.trim();
    if (!label) {
      msg("Give the assignment a name first.", "err");
      return $("newLabel").focus();
    }
    const a = addAssignment(cls(), { label, date: $("newDate").value || localDate(), max: toNum($("newMax").value) || 10 });
    $("newLabel").value = "";
    changed();
    msg(`Added “${a.label}”. Type scores in the grid.`, "ok");
    document.querySelector(`[data-a="${a.id}"]`)?.focus();
  },
  removeAssignment(id) {
    const c = cls();
    const a = c.assignments.find((x) => x.id === id);
    if (!a) return;
    const before = structuredClone(c);
    c.assignments = c.assignments.filter((x) => x.id !== id);
    c.scores = c.scores.filter((s) => s.a !== id);
    changed();
    msg(`Removed “${a.label}” and its scores.`, "ok", () => {
      Object.assign(c, before);
      changed();
    });
  },
  paste() {
    const sheet = readScoreSheet($("fPaste").value);
    engaged = true;
    if (!sheet.students.length || !sheet.assignments.length) return msg("Nothing to add yet. Paste a sheet with a name in the first column and one column of scores per assignment.", "err");
    const c = cls();
    const before = structuredClone(c);
    const n = applySheet(c, sheet, $("newDate").value || localDate());
    $("fPaste").value = "";
    changed();
    show("scores");
    msg(`Added ${n} ${n === 1 ? "assignment" : "assignments"} for ${sheet.students.length} students.`, "ok", () => {
      Object.assign(c, before);
      changed();
    });
  },
  saveNames() {
    engaged = true;
    cls().people = parseRosterText($("namesBox").value).map((s) => ({ name: s.name, wida: s.wida, lang: s.lang }));
    changed();
    msg(`Saved ${cls().people.length} students.`, "ok");
  },
  talk(arg) {
    const [i, delta] = arg.split(":").map(Number);
    const s = o.students[i];
    if (!s) return;
    const c = cls();
    const now = c.talk.find((t) => t.date === talkDate && t.s === s.name)?.n || 0;
    setTalk(c, s.name, talkDate, Math.max(0, now + delta));
    changed();
  },
  removeExample() {
    const saved = store.classes.example;
    if (!saved) return;
    delete store.classes.example;
    switchClass(activeClass(roster)?.id || "local");
    msg("Example class removed.", "ok", () => {
      store.classes.example = saved;
      switchClass("example");
    });
  },
  print() {
    globalThis.print();
  },
  csv() {
    downloadFile(`class-overview-${fileSlug(className())}.csv`, gridCsv(o), "text/csv;charset=utf-8");
    msg("CSV saved.", "ok");
  },
  async copyFlags() {
    msg((await copyText(flagsText(o, className()))) ? "Check-in list copied. Paste it into an email or notes." : "Copy was blocked. Select the list and copy it by hand.", "ok");
  },
};

document.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-act]");
  if (btn && ACTIONS[btn.dataset.act]) ACTIONS[btn.dataset.act](btn.dataset.arg);
  const t = e.target.closest("[data-tab]");
  if (t) show(t.dataset.tab);
});

$("classPick").addEventListener("change", (e) => switchClass(e.target.value));
$("talkDate").addEventListener("change", (e) => {
  talkDate = e.target.value || localDate();
  renderPanels();
});

$("gridBox").addEventListener("input", (e) => {
  const { s, a } = e.target.dataset;
  if (s === undefined || !o.students[s]) return;
  const v = e.target.value === "" ? null : toNum(e.target.value);
  if (e.target.value !== "" && v === null) return;
  setScore(cls(), a, o.students[s].name, v);
  persist();
  o = model();
  const row = e.target.closest("tr");
  const m = o.students[s];
  row.querySelector("[data-cell=avg]").textContent = m.avgPct === null ? "—" : `${Math.round(m.avgPct)}%`;
  row.querySelector("[data-cell=miss]").textContent = m.missing.length || "—";
  e.target.closest("td").classList.toggle("is-missing", v === null && o.assignments.find((x) => x.id === a)?.date <= o.today);
  keepFocus(() => renderPanels({ skip: "grid" }));
});
$("gridBox").addEventListener("keydown", (e) => {
  if (e.key !== "Enter" || e.target.dataset.s === undefined) return;
  e.preventDefault();
  document.querySelector(`[data-s="${Number(e.target.dataset.s) + 1}"][data-a="${e.target.dataset.a}"]`)?.focus();
});

$("asBox").addEventListener("input", (e) => {
  const { as, prop } = e.target.dataset;
  const a = cls().assignments.find((x) => x.id === as);
  if (!a) return;
  if (prop === "max") {
    const v = toNum(e.target.value);
    if (!v || v <= 0) return;
    a.max = v;
  } else a[prop] = e.target.value.trim();
  if (prop === "label" && !a.label) return;
  changed({ skip: "assignments" });
});

for (const [id, prop, min, max] of [["setLow", "lowCut", 1, 100], ["setStale", "staleDays", 1, 120]]) {
  $(id).addEventListener("input", () => {
    const v = toNum($(id).value);
    if (v === null || v < min || v > max) return;
    store.settings[prop] = v;
    changed();
  });
}
$("setLessons").addEventListener("change", () => {
  store.settings.includeLessons = $("setLessons").checked;
  changed();
});

$("fFile").addEventListener("change", (e) => {
  readFile(e.target.files[0]);
  e.target.value = "";
});

document.addEventListener("keydown", (e) => {
  if (!e.altKey || e.ctrlKey || e.metaKey) return;
  const digit = /^Digit([1-6])$/.exec(e.code);
  if (digit) show(TABS[Number(digit[1]) - 1]);
  else if (e.code === "KeyN") {
    engaged = true;
    renderPanels();
    show("scores");
    $("newLabel").focus();
  } else if (e.code === "KeyP") ACTIONS.print();
  else return;
  e.preventDefault();
});

onRoster((r) => {
  roster = r;
  if (!rosterClass() && view !== "local" && view !== "example") view = activeClass(r)?.id || "local";
  if (o) renderAll();
});

renderAll();
