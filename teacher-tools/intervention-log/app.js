// Intervention Log: page controller. Holds the view state, draws the list, and handles clicks and keys.
import { registerKeys } from "/assets/tt-kit/backup.js";
import { openBulk, setupBulk } from "./bulk.js";
import { $, anyDialogOpen, confirmDialog, fillSelect } from "./dom.js";
import { openForm, setupForm } from "./form.js";
import { openImport, setupImport, setupRadar } from "./importer.js";
import {
  isoDate,
  KEY,
  normalizeDate,
  normalizeRecord,
  num,
  STATUSES,
  TIERS,
  fmt,
  fmtDate,
  sameName,
} from "./model.js";
import { downloadCsv, downloadWord, printSummaries } from "./output.js";
import { filterRecords, overviewRows, SORT_KEYS, sortRows } from "./report.js";
import { sampleRecords } from "./sample.js";
import * as store from "./store.js";
import { cardHtml, emptyHtml, overviewHtml } from "./views.js";

const state = { view: "overview", sort: { key: "decision", dir: 1 }, student: "", lock: null };
let focusAfter = "";
const SORT_LABELS = {
  decision: "Needs attention first",
  student: "Student",
  area: "Area",
  tier: "Tier",
  wida: "WIDA level",
  latest: "Latest score",
  trend: "Growth per week",
  last: "Days since last score",
};

const list = $("list");
const OPEN = ["Active", "Monitoring"];

function say(text, kind = "", undo = false) {
  $("msgText").textContent = text;
  $("msg").className = `iv-msg tt-noprint ${kind}`;
  $("undoBtn").hidden = !undo;
}

function save(next, label, message) {
  const ok = store.commit(next, label);
  state.lock = null;
  render();
  if (!ok)
    say(
      "Could not save: this browser is blocking storage. Download the CSV to keep your work.",
      "err",
    );
  else say(message, "", true);
}

const filters = () => ({
  q: $("search").value,
  status: $("filterStatus").value,
  tier: $("filterTier").value,
  student: state.student,
});
const visible = () => filterRecords(store.all(), filters());

function orderedRows() {
  let rows = sortRows(overviewRows(visible()), state.sort.key, state.sort.dir);
  if (state.lock) {
    const at = (r) => (state.lock.includes(r.rec.id) ? state.lock.indexOf(r.rec.id) : 1e9);
    rows = rows.slice().sort((a, b) => at(a) - at(b));
  }
  return rows;
}

function render() {
  const all = store.all();
  document
    .querySelectorAll("[data-view]")
    .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.view === state.view)));
  $("scoreDateLabel").hidden = state.view !== "overview";
  $("studentChip").hidden = !state.student;
  $("studentChipName").textContent = state.student;
  $("blocked").hidden = !store.storageBlocked();
  const hasSample = all.some((r) => r.sample);
  $("sampleBtn").hidden = all.length > 0 && !hasSample;
  $("sampleBtn").textContent = hasSample ? "Remove example data" : "Try an example";
  $("sampleBtn").dataset.act = hasSample ? "rmsample" : "sample";
  $("sortBy").value = state.sort.key;
  if (!all.length) list.innerHTML = emptyHtml();
  else {
    const rows = orderedRows();
    if (!rows.length)
      list.innerHTML = '<div class="tt-empty">No interventions match these filters.</div>';
    else if (state.view === "overview") list.innerHTML = overviewHtml(rows, state.sort);
    else list.innerHTML = rows.map((r) => cardHtml(r.rec, r.an)).join("");
  }
  if (focusAfter) {
    (list.querySelector(focusAfter) || list).focus?.();
    focusAfter = "";
  }
}

function addPoint(id, dateRaw, scoreRaw, { nextId = "" } = {}) {
  const rec = store.find(id);
  const score = num(scoreRaw);
  const date = normalizeDate(dateRaw);
  if (!rec) return;
  if (score == null) return say("Enter a score as a number.", "err");
  if (!date) return say("Enter the date as YYYY-MM-DD.", "err");
  const next = store
    .all()
    .map((r) =>
      r.id === id ? normalizeRecord({ ...r, points: [...r.points, { date, score }] }) : r,
    );
  if (nextId) state.lock = orderedRows().map((r) => r.rec.id);
  focusAfter = nextId ? `tr[data-id="${nextId}"] .iv-score` : `.iv-card[data-id="${id}"] .iv-score`;
  const ok = store.commit(next, "Add score");
  render();
  say(
    ok
      ? `Added ${fmt(score)} for ${rec.student} on ${fmtDate(date)}.`
      : "Could not save: this browser is blocking storage.",
    ok ? "" : "err",
    ok,
  );
}

function nextRowId(id) {
  const ids = [...list.querySelectorAll("tr[data-id]")].map((tr) => tr.dataset.id);
  return ids[ids.indexOf(id) + 1] || "";
}

async function removeRecord(id) {
  const rec = store.find(id);
  if (!rec) return;
  const n = rec.points.length;
  const sure = await confirmDialog(
    "Delete this intervention?",
    `${rec.student}, ${rec.area}: this removes the plan and its ${n} score${n === 1 ? "" : "s"}. You can undo it right after.`,
    "Delete",
  );
  if (sure)
    save(
      store.all().filter((r) => r.id !== id),
      "Delete",
      `Deleted ${rec.student}'s ${rec.area} intervention.`,
    );
}

function removePoint(id, date, score) {
  const rec = store.find(id);
  if (!rec) return;
  const at = rec.points.findIndex((p) => p.date === date && p.score === Number(score));
  if (at < 0) return;
  const points = rec.points.filter((_, i) => i !== at);
  save(
    store.all().map((r) => (r.id === id ? { ...r, points } : r)),
    "Delete score",
    `Deleted the score from ${fmtDate(date)}.`,
  );
}

function repeatLast(id) {
  const last = store.find(id)?.points.at(-1);
  const date = list.querySelector(`.iv-card[data-id="${id}"] input[name=date]`)?.value || isoDate();
  if (last) addPoint(id, date, last.score);
}

function studentRecords(name) {
  return store.all().filter((r) => sameName(r.student, name));
}

function setSort(key) {
  state.sort = { key, dir: state.sort.key === key ? -state.sort.dir : 1 };
  state.lock = null;
  render();
}

function undo() {
  const label = store.undo();
  state.lock = null;
  render();
  say(label ? `Undid: ${label}.` : "Nothing to undo.");
}

const ACTIONS = {
  new: () => openForm(null),
  bulk: () => openBulk(store.all()),
  import: openImport,
  csv: () =>
    store.all().length ? downloadCsv(store.all()) : say("Nothing to download yet.", "err"),
  wordall: () =>
    visible().length ? downloadWord(visible()) : say("Nothing to export yet.", "err"),
  printall: () =>
    visible().length ? printSummaries(visible()) : say("Nothing to print yet.", "err"),
  sample: () =>
    save(
      sampleRecords(),
      "Add example data",
      "Added 4 example students. Remove them any time with Remove example data.",
    ),
  rmsample: () =>
    save(
      store.all().filter((r) => !r.sample),
      "Remove example data",
      "Removed the example data.",
    ),
  clearstudent: () => {
    state.student = "";
    state.lock = null;
    render();
  },
  undo,
};

list.addEventListener("click", (e) => {
  const sort = e.target.closest("[data-sort]");
  if (sort) return setSort(sort.dataset.sort);
  const el = e.target.closest("[data-act]");
  if (!el) return;
  const { act, id, student } = el.dataset;
  if (act === "student") {
    state.student = student;
    state.view = "cards";
    state.lock = null;
    render();
  } else if (act === "edit") openForm(store.find(id));
  else if (act === "delete") removeRecord(id);
  else if (act === "repeat") repeatLast(id);
  else if (act === "delpoint") removePoint(id, el.dataset.date, el.dataset.score);
  else if (act === "print") printSummaries(studentRecords(student));
  else if (act === "word") downloadWord(studentRecords(student));
  else ACTIONS[act]?.();
});

document.addEventListener("click", (e) => {
  if (list.contains(e.target)) return;
  const view = e.target.closest("[data-view]");
  if (view) {
    state.view = view.dataset.view;
    state.lock = null;
    return render();
  }
  const act = e.target.closest("[data-act]")?.dataset.act;
  if (act && !e.target.closest("form") && ACTIONS[act]) ACTIONS[act]();
});

list.addEventListener("submit", (e) => {
  e.preventDefault();
  const form = e.target.closest("form[data-act]");
  if (!form) return;
  const { id } = form.dataset;
  const data = new FormData(form);
  if (form.dataset.act === "addpoint") return addPoint(id, data.get("date"), data.get("score"));
  const score = String(data.get("score")).trim();
  const nextId = nextRowId(id);
  if (!score) return list.querySelector(`tr[data-id="${nextId}"] .iv-score`)?.focus();
  addPoint(id, $("scoreDate").value || isoDate(), score, { nextId });
});

for (const id of ["search", "filterStatus", "filterTier"]) {
  $(id).addEventListener(id === "search" ? "input" : "change", () => {
    state.lock = null;
    render();
  });
}
$("sortBy").addEventListener("change", (e) => {
  state.sort = { key: e.target.value, dir: 1 };
  state.lock = null;
  render();
});

function focusFirstScore() {
  state.view = "overview";
  state.lock = null;
  render();
  list.querySelector(".iv-score")?.focus();
}

function onKey(e) {
  const typing = e.target.closest?.("input, textarea, select, [contenteditable]");
  const hasText = typing && Boolean(e.target.value);
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !hasText && !anyDialogOpen()) {
    e.preventDefault();
    return undo();
  }
  if (typing || e.ctrlKey || e.metaKey || e.altKey || anyDialogOpen()) return;
  const key = e.key.toLowerCase();
  const handlers = {
    n: () => openForm(null),
    i: openImport,
    u: undo,
    q: focusFirstScore,
    o: () => {
      state.view = state.view === "overview" ? "cards" : "overview";
      state.lock = null;
      render();
    },
    "/": () => $("search").focus(),
    "?": () => {
      const d = document.querySelector(".iv-keys");
      d.open = true;
      d.scrollIntoView({ block: "center" });
    },
    a: () => {
      if (state.view === "overview") return focusFirstScore();
      const card = document.activeElement?.closest?.(".iv-card") || list.querySelector(".iv-card");
      card?.querySelector(".iv-add .iv-score")?.focus();
    },
  };
  if (!handlers[key]) return;
  e.preventDefault();
  handlers[key]();
}

function start() {
  registerKeys(KEY);
  store.init();
  fillSelect($("filterStatus"), [["", "All"], ...STATUSES]);
  fillSelect($("filterTier"), [["", "All"], ...TIERS]);
  fillSelect(
    $("sortBy"),
    SORT_KEYS.map((k) => [k, SORT_LABELS[k]]),
    state.sort.key,
  );
  $("scoreDate").value = isoDate();
  setupForm({
    onSave: (rec, isNew) => {
      const all = store.all();
      focusAfter = `[data-id="${rec.id}"] [data-act=edit], [data-id="${rec.id}"] .iv-link`;
      save(
        isNew ? [...all, rec] : all.map((r) => (r.id === rec.id ? rec : r)),
        isNew ? "Add intervention" : "Edit intervention",
        isNew ? `Added ${rec.student}.` : `Saved ${rec.student}.`,
      );
    },
  });
  setupBulk({
    onAdd: (made) =>
      save(
        [...store.all(), ...made],
        "Add from class",
        `Added ${made.length} intervention${made.length === 1 ? "" : "s"}. Open each one to set the baseline and goal.`,
      ),
  });
  setupImport({
    getRecords: store.all,
    onImport: (records, msg) => save(records, "Import scores", msg),
  });
  setupRadar({
    slot: $("radarSlot"),
    getRecords: store.all,
    onSeed: (fresh, msg) => save([...store.all(), ...fresh], "Add from Radar", msg),
    say,
  });
  document.addEventListener("keydown", onKey);
  addEventListener("storage", (e) => {
    if (e.key !== KEY) return;
    store.reloadFromStorage();
    render();
  });
  render();
}

start();
