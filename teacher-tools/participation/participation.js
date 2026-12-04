// Who Have I Heard From? Page wiring. Tallies live in this browser's localStorage and nowhere else:
// the only network call is the optional, read-only roster fetch by class code (not offered on thelanguagepage.com).
import { registerKeys } from "/assets/tt-kit/backup.js";
import { activeClass, onRoster, parseRosterText, studentsToText } from "/assets/tt-kit/roster.js";
import {
  buildStudents,
  classDiffers,
  csvRows,
  DOMAINS,
  equity,
  filterStudents,
  heard,
  history,
  homeLanguages,
  KEYS,
  matchStudents,
  mergeClass,
  normalizePrefs,
  normalizeStore,
  PICK_MODES,
  pickStudent,
  recordTally,
  shiftWeek,
  toCsv,
  undoTally,
  weekCsvRows,
  weekKey,
  weekLabel,
  weekRange,
  ymd,
} from "./participation-model.js";
import {
  chip,
  esc,
  heatHtml,
  matchButtons,
  statsHtml,
  studentCard,
  summaryTableHtml,
  trendHtml,
  weekNavHtml,
} from "./participation-view.js";

const IS_LP = /(^|\.)thelanguagepage\.com$/.test(location.hostname);
const PICK_LABELS = {
  least: ["Least heard", "Picks at random from whoever has been heard from least this week."],
  round: ["Fair round", "Picks at random. Nobody comes up twice until everyone has had a turn."],
  weighted: [
    "Quiet voices first",
    "Anyone can come up, but the fewer contributions so far, the better the chance.",
  ],
};
const EXAMPLE = [
  ["Amina", 2, "Arabic"],
  ["Bruno", 4, "Portuguese"],
  ["Chen", 3, "Mandarin"],
  ["Dalia", 1, "Spanish"],
  ["Emre", 5, "Turkish"],
  ["Farah", 2, "Arabic"],
  ["Gabriel", 3, "Spanish"],
  ["Hana", 4, "Vietnamese"],
].map(([name, wida, lang]) => ({ name, wida, lang }));

const $ = (id) => document.getElementById(id);
const today = ymd(new Date());
const thisWeek = weekKey();
const say = (msg) => {
  $("live").textContent = msg;
};

// ── Storage ────────────────────────────────────────────────────────────────
function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) || fallback : fallback;
  } catch {
    return fallback;
  }
}
function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    $("banner").hidden = true;
    return true;
  } catch {
    $("banner").textContent =
      "This browser is blocking storage, so tallies will be lost when you close the tab. Download the CSV before you leave.";
    $("banner").hidden = false;
    return false;
  }
}
registerKeys("nt-participation");

const rosterRaw = read(KEYS.cls, { section: "", students: [] });
const state = {
  roster: {
    section: String(rosterRaw.section || ""),
    students: buildStudents(Array.isArray(rosterRaw.students) ? rosterRaw.students : []),
  },
  store: normalizeStore(read(KEYS.tally, {})),
  prefs: normalizePrefs(read(KEYS.prefs, null), today),
  week: thisWeek,
  kind: "spoke",
  wida: new Set(),
  lang: "",
  undo: [],
  pending: null,
  skipped: new Set(),
  done: new Set(),
  kit: null,
};

const students = () => state.roster.students;
const numberOf = (s) => students().indexOf(s) + 1;
const away = () => new Set(state.prefs.away[today]);
const heardNow = (id) => heard(state.store, state.week, id);
const saveTally = () => write(KEYS.tally, state.store);
const savePrefs = () => write(KEYS.prefs, state.prefs);
const visible = () => filterStudents(students(), { wida: state.wida, lang: state.lang });

// ── Tallying ───────────────────────────────────────────────────────────────
function pushUndo(entry, message) {
  state.undo.push(entry);
  say(`${message} Press Ctrl+Z to undo.`);
  window.ttKit?.toast?.(message);
}

function mark(id, kind = state.kind) {
  const s = students().find((x) => x.id === id);
  if (!s || state.week !== thisWeek) return;
  const rec = recordTally(state.store, thisWeek, id, kind, { domain: state.prefs.domain });
  saveTally();
  const word = kind === "pass" ? "passed" : kind;
  const tag = state.prefs.domain && kind !== "pass" ? ` (${state.prefs.domain})` : "";
  pushUndo({ type: "tally", rec }, `${s.name}: ${word}${tag}, ${heardNow(id)} so far.`);
  render();
}

function undo() {
  const last = state.undo.pop();
  if (!last) return;
  if (last.type === "tally") undoTally(state.store, last.rec);
  else state.store[last.week] = last.data;
  saveTally();
  say("Undone.");
  render();
}

function clearWeek() {
  if (!window.confirm("Clear this week's tally? Earlier weeks are kept. You can undo this."))
    return;
  state.undo.push({ type: "clear", week: state.week, data: state.store[state.week] });
  delete state.store[state.week];
  saveTally();
  render();
}

// ── Picker ─────────────────────────────────────────────────────────────────
function pick() {
  const pool = visible();
  const excluded = new Set([
    ...away(),
    ...state.skipped,
    ...(state.prefs.pick === "round" ? state.done : []),
  ]);
  let s = pickStudent({ mode: state.prefs.pick, students: pool, heardOf: heardNow, excluded });
  if (!s && (state.skipped.size || state.done.size)) {
    state.skipped.clear();
    state.done.clear();
    s = pickStudent({
      mode: state.prefs.pick,
      students: pool,
      heardOf: heardNow,
      excluded: away(),
    });
    if (s) say("Everyone has had a turn. Starting a new round.");
  }
  state.pending = s;
  if (s) state.done.add(s.id);
  renderPick();
  return s;
}

function resolvePick(kind) {
  const s = state.pending;
  if (!s) return;
  if (kind === "spoke") mark(s.id, "spoke");
  else if (kind === "pass") {
    state.skipped.add(s.id);
    mark(s.id, "pass");
  } else state.skipped.add(s.id);
  state.pending = null;
  renderPick();
}

function renderPick() {
  const s = state.pending;
  const name = s ? s.name : "—";
  $("pickWho").textContent = name;
  $("bigWho").textContent = name;
  for (const id of ["pickCountBtn", "pickPassBtn", "pickSkipBtn"]) $(id).hidden = !s;
  const [label, help] = PICK_LABELS[state.prefs.pick];
  $("pickHelp").textContent = help;
  $("bigMode").textContent = label;
  $("pickModes").innerHTML = PICK_MODES.map((m) =>
    chip(`data-act="pickmode" data-mode="${m}"`, PICK_LABELS[m][0], state.prefs.pick === m),
  ).join("");
  $("pickBtn").textContent = s ? "Pick someone else" : "Pick someone";
}

function bigNext(kind) {
  resolvePick(kind);
  if (!pick()) $("bigWho").textContent = "No one to pick";
}

// ── Rendering ──────────────────────────────────────────────────────────────
function renderToolbar() {
  const list = students();
  $("kindChips").innerHTML = ["spoke", "wrote"]
    .map((k) =>
      chip(`data-act="kind" data-kind="${k}"`, k === "spoke" ? "Spoke" : "Wrote", state.kind === k),
    )
    .join("");
  $("domainChips").innerHTML = [
    chip('data-act="domain" data-domain=""', "None", state.prefs.domain === ""),
    ...DOMAINS.map((d) =>
      chip(
        `data-act="domain" data-domain="${d}"`,
        d[0].toUpperCase() + d.slice(1),
        state.prefs.domain === d,
      ),
    ),
  ].join("");
  const levels = [...new Set(list.map((s) => s.wida || 0))].sort();
  const langs = homeLanguages(list);
  $("filterGroup").hidden = !(levels.some(Boolean) || langs.length);
  $("widaChips").innerHTML = levels
    .map((w) =>
      chip(`data-act="wida" data-wida="${w}"`, w ? `WIDA ${w}` : "No level", state.wida.has(w)),
    )
    .join("");
  $("langSel").hidden = !langs.length;
  $("langSel").innerHTML =
    `<option value="">All home languages</option>${langs.map((l) => `<option${l === state.lang ? " selected" : ""}>${esc(l)}</option>`).join("")}`;
  $("undoBtn").disabled = !state.undo.length || state.week !== thisWeek;
}

function renderGrid() {
  const focus = document.activeElement?.closest?.("[data-act][data-id]");
  const key =
    focus &&
    `[data-act="${focus.dataset.act}"][data-id="${CSS.escape(focus.dataset.id)}"]` +
      (focus.dataset.kind ? `[data-kind="${focus.dataset.kind}"]` : "");
  const ctx = {
    store: state.store,
    week: state.week,
    away: away(),
    readOnly: state.week !== thisWeek,
  };
  const shown = visible();
  $("grid").innerHTML = shown.map((s) => studentCard(s, numberOf(s), ctx)).join("");
  $("showing").textContent =
    shown.length === students().length ? "" : `Showing ${shown.length} of ${students().length}`;
  $("weekTitle").textContent =
    state.week === thisWeek ? "This week" : `Week of ${weekLabel(state.week)}`;
  $("weekHelp").hidden = ctx.readOnly;
  if (key) document.querySelector(`#grid ${key}`)?.focus();
}

function renderSummary() {
  const list = students();
  const counts = list.map((s) => heardNow(s.id));
  const eq = equity(counts);
  const cold = list.filter((s, i) => counts[i] === 0);
  $("summaryLede").textContent = cold.length
    ? `${cold.length} of ${list.length} students have not been heard from yet ${state.week === thisWeek ? "this week" : "that week"}: ${cold.map((s) => s.name).join(", ")}.`
    : `Every student has been heard from at least once ${state.week === thisWeek ? "this week" : "that week"}.`;
  $("stats").innerHTML = statsHtml(eq);
  const rows = list
    .map((s, i) => ({ s, number: i + 1, t: state.store[state.week]?.[s.id] }))
    .sort((a, b) => heardNow(a.s.id) - heardNow(b.s.id) || a.s.name.localeCompare(b.s.name));
  $("summaryTable").innerHTML = summaryTableHtml(rows, state.week);
  const range = state.week > thisWeek ? state.week : thisWeek;
  $("trend").innerHTML = trendHtml(history(state.store, list, range, 8), state.week, thisWeek);
  $("heat").innerHTML = heatHtml(list, state.store, weekRange(range, 6));
}

function renderMatches() {
  const q = $("quick").value;
  const found = matchStudents(students(), q);
  $("matches").innerHTML =
    q && !found.length ? '<span class="tt-note">No match.</span>' : matchButtons(found, numberOf, state.kind);
}

function renderSetup() {
  const has = students().length > 0;
  $("setup").hidden = has;
  $("work").hidden = !has;
  $("codeBlock").hidden = false;
  $("codeRow").hidden = IS_LP;
  $("codeNote").innerHTML = IS_LP
    ? "Loading a class by roster code is not available on this site. Use your class list, the example, or paste names."
    : 'Codes come from <a href="/teacher-tools/class-roster/">Class Roster</a>.';
  const cls = state.kit;
  $("useClassBtn").disabled = !cls?.students.length;
  $("kitNote").textContent = cls?.students.length
    ? `${cls.name}: ${cls.students.length} students.`
    : "No class saved yet. Open Class & tools (bottom right) to add one; every teacher tool will use it.";
  const differs = has && cls?.students.length && classDiffers(students(), cls.students);
  $("syncBtn").hidden = !differs;
  if (differs) $("syncBtn").textContent = `Add from my class (${cls.name})`;
}

function render() {
  renderSetup();
  if (!students().length) return;
  $("weekNav").innerHTML = weekNavHtml(state.week, thisWeek);
  renderToolbar();
  renderGrid();
  renderPick();
  renderSummary();
  $("pickCard").hidden = state.week !== thisWeek;
}

// ── Class list ─────────────────────────────────────────────────────────────
function setStudents(list, section = state.roster.section) {
  state.roster = { section, students: list };
  write(KEYS.cls, state.roster);
  $("editNames").value = studentsToText(list);
  state.pending = null;
  render();
}

function importKitClass() {
  const cls = state.kit;
  if (!cls?.students.length) return;
  const { students: merged, added } = mergeClass(students(), cls.students);
  setStudents(merged, cls.name);
  say(`${added || cls.students.length} students from ${cls.name}.`);
}

function saveList() {
  const next = buildStudents(parseRosterText($("editNames").value), students());
  if (!next.length) {
    $("editMsg").textContent = "Add at least one student.";
    return;
  }
  const keep = new Set(next.map((s) => s.id));
  const removed = students().filter((s) => !keep.has(s.id)).length;
  if (
    removed &&
    !window.confirm(
      `Remove ${removed} students from the list? Their saved tallies stay in this browser.`,
    )
  )
    return;
  setStudents(next);
  $("editMsg").textContent = `${next.length} students saved.`;
}

function loadByCode() {
  const code = $("code").value.trim().toUpperCase();
  const msg = $("loadMsg");
  if (!code) {
    msg.textContent = "Enter the roster code.";
    return;
  }
  msg.textContent = "Loading…";
  fetch(`/api/roster/get?code=${encodeURIComponent(code)}`, { credentials: "omit" })
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => {
      if (!d?.ok || !d.students?.length) {
        msg.textContent = "No class found for that code.";
        return;
      }
      msg.textContent = `${d.students.length} students loaded.`;
      setStudents(buildStudents(d.students, students()), d.section || "");
    })
    .catch(() => {
      msg.textContent = "Could not reach the roster service. Paste names instead.";
    });
}

// ── Export ─────────────────────────────────────────────────────────────────
function download(name, rows) {
  const blob = new Blob([`﻿${toCsv(rows)}`], { type: "text/csv;charset=utf-8" });
  const a = Object.assign(document.createElement("a"), {
    href: URL.createObjectURL(blob),
    download: name,
  });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

// ── Events ─────────────────────────────────────────────────────────────────
const toggle = (set, v) => (set.has(v) ? set.delete(v) : set.add(v));

const ACTIONS = {
  mark: (d) => {
    mark(d.id, d.kind);
    $("quick").value = "";
    renderMatches();
  },
  away: (d) => {
    const set = away();
    toggle(set, d.id);
    state.prefs.away = { [today]: [...set] };
    savePrefs();
    render();
  },
  week: (d) => {
    state.week = d.week > thisWeek ? thisWeek : d.week;
    render();
  },
  kind: (d) => {
    state.kind = d.kind;
    renderToolbar();
  },
  domain: (d) => {
    state.prefs.domain = d.domain;
    savePrefs();
    renderToolbar();
  },
  wida: (d) => {
    toggle(state.wida, Number(d.wida));
    render();
  },
  pickmode: (d) => {
    state.prefs.pick = d.mode;
    state.done.clear();
    savePrefs();
    renderPick();
  },
};

document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-act]");
  if (el) ACTIONS[el.dataset.act]?.(el.dataset);
});

const on = (id, fn) => $(id).addEventListener("click", fn);
on("pickBtn", pick);
on("pickCountBtn", () => resolvePick("spoke"));
on("pickPassBtn", () => resolvePick("pass"));
on("pickSkipBtn", () => {
  resolvePick("skip");
  pick();
});
on("bigBtn", () => {
  if (!state.pending) pick();
  $("big").showModal();
});
on("bigCount", () => bigNext("spoke"));
on("bigPass", () => bigNext("pass"));
on("bigNext", () => bigNext("skip"));
on("bigClose", () => $("big").close());
on("undoBtn", undo);
on("printBtn", () => window.print());
on("csvWeekBtn", () =>
  download(`participation-${state.week}.csv`, weekCsvRows(state.store, state.week, students())),
);
on("csvAllBtn", () =>
  download(
    "participation-all-weeks.csv",
    csvRows(state.store, Object.keys(state.store).sort(), students()),
  ),
);
on("resetBtn", clearWeek);
on("saveListBtn", saveList);
on("syncBtn", importKitClass);
on("useClassBtn", importKitClass);
on("loadBtn", loadByCode);
on("exampleBtn", () => setStudents(buildStudents(EXAMPLE), "Example class"));
on("pasteBtn", () => {
  const list = buildStudents(parseRosterText($("names").value));
  if (!list.length) {
    $("loadMsg").textContent = "Paste at least one name.";
    return;
  }
  $("loadMsg").textContent = `${list.length} students added.`;
  setStudents(list);
});

$("langSel").addEventListener("change", (e) => {
  state.lang = e.target.value;
  render();
});

$("quick").addEventListener("input", renderMatches);
$("quick").addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    $("quick").value = "";
    renderMatches();
  } else if (e.key === "Enter") {
    e.preventDefault();
    const [first] = matchStudents(students(), $("quick").value);
    if (!first) return;
    mark(first.id, e.shiftKey ? "wrote" : state.kind);
    $("quick").value = "";
    renderMatches();
  }
});

const isField = (el) => el?.matches?.("input, textarea, select, [contenteditable]");
document.addEventListener("keydown", (e) => {
  if (!students().length || $("big").open) return;
  const mod = e.ctrlKey || e.metaKey;
  if (mod && e.code === "KeyZ" && (!isField(e.target) || e.target.id === "quick")) {
    e.preventDefault();
    undo();
  } else if (e.altKey && e.code === "KeyP") {
    e.preventDefault();
    pick();
  } else if (e.altKey && e.code === "KeyB") {
    e.preventDefault();
    $("bigBtn").click();
  } else if (!mod && !e.altKey && !isField(e.target) && state.week === thisWeek) {
    if (e.key === "/") {
      e.preventDefault();
      $("quick").focus();
    } else if (e.key.length === 1 && /[\p{L}\p{N}]/u.test(e.key)) {
      e.preventDefault();
      $("quick").focus();
      $("quick").value = e.key;
      renderMatches();
    }
  }
});

try {
  onRoster((r) => {
    const cls = activeClass(r);
    state.kit = cls ? { name: cls.name, students: cls.students } : null;
    renderSetup();
  });
} catch {
  state.kit = null; // storage blocked: the class list can still be typed or pasted
}
$("editNames").value = studentsToText(students());
render();
