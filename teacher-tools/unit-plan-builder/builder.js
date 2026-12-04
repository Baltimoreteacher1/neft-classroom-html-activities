// Unit Plan Builder: three steps (course, lessons, review) that produce the Canvas-ready file in plan.js.
// State autosaves to localStorage "neft.unitPlanBuilder.v1" (see state.js).
import { registerKeys } from "/assets/tt-kit/backup.js";
import { toast } from "/assets/tt-kit/shell.js";
import {
  DAY_NAMES,
  fillDates,
  isISO,
  makeCalendar,
  nextSchoolDay,
  shiftDate,
  todayISO,
} from "./dates.js";
import { exampleState } from "./example.js";
import { lessonsHtml } from "./lessons-ui.js";
import { buildPlan, fileName, toCSV } from "./plan.js";
import { canvasHtml, rowsHtml } from "./preview.js";
import {
  clearState,
  DEFAULT_SETUP,
  emptyState,
  isBlank,
  loadState,
  newId,
  newLesson,
  normalizeState,
  saveState,
  STORE_KEY,
} from "./state.js";
import { validate } from "./validate.js";

registerKeys(STORE_KEY);
const $ = (id) => document.getElementById(id);
const SETUP_IDS = Object.keys(DEFAULT_SETUP).filter((k) => k !== "notify");
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

const saved = loadState();
let state = saved && !isBlank(saved) ? saved : emptyState();
const resumed = saved && !isBlank(saved);
const ui = { collapsed: new Set(), invalid: new Set(), showErrors: false, view: "canvas" };
let saveTimer;
let undoTimer;

/* ---------- saving ---------- */

function persist() {
  const ok = saveState(state);
  const time = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  $("upb-save").textContent = ok
    ? `Saved in this browser at ${time}.`
    : "Not saved: this browser blocks storage. Download the file before you close the page.";
}
function queueSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(persist, 350);
}

/* ---------- undo ---------- */

function showUndo(text, restore) {
  $("upb-undo-text").textContent = text;
  $("upb-undo").hidden = false;
  $("upb-undo-btn").onclick = () => {
    clearTimeout(undoTimer);
    $("upb-undo").hidden = true;
    restore();
  };
  clearTimeout(undoTimer);
  undoTimer = setTimeout(() => {
    $("upb-undo").hidden = true;
  }, 10000);
}
const snapshot = () => structuredClone(state);
const restoreSnapshot = (snap) => {
  state = snap;
  renderAll();
  persist();
};

/* ---------- rendering ---------- */

const cal = () => makeCalendar(state.calendar);
const find = (id) => state.lessons.find((l) => l.id === id);

function renderLessons() {
  $("upb-lessons").innerHTML = lessonsHtml(state.lessons, ui);
}

function renderSetup() {
  for (const k of SETUP_IDS) $(k).value = state.setup[k];
  $("calSkip").value = state.calendar.skip;
  $("upb-weekdays").innerHTML = WEEK_ORDER.map(
    (d) =>
      `<button type="button" class="tt-chip" data-day="${d}" aria-pressed="${state.calendar.weekdays.includes(d)}">${DAY_NAMES[d]}</button>`,
  ).join("");
}

function markErrors() {
  document.querySelectorAll(".upb-error").forEach((el) => {
    el.textContent = "";
  });
  ui.invalid.clear();
  if (!ui.showErrors) return renderLessonsFlags();
  const { errors, warnings } = validate(state);
  for (const e of [...errors, ...warnings]) {
    const slot = document.querySelector(`[data-error-for="${e.focus}"]`);
    if (slot && !slot.textContent) slot.textContent = e.message;
  }
  for (const e of errors) {
    const m = /^(l[a-z0-9]+)_/.exec(e.focus);
    if (m) ui.invalid.add(m[1]);
  }
  renderLessonsFlags();
}
function renderLessonsFlags() {
  document
    .querySelectorAll(".upb-lesson")
    .forEach((el) => el.classList.toggle("has-error", ui.invalid.has(el.dataset.id)));
}

function issuesHtml({ errors, warnings }) {
  const list = (items) =>
    `<ul>${items.map((i) => `<li><button type="button" data-fix="${i.focus}" data-step="${i.step}">${i.message}</button></li>`).join("")}</ul>`;
  const bad = errors.length
    ? `<div class="upb-issue-box is-bad"><strong>${errors.length} thing${errors.length > 1 ? "s" : ""} to fix before you download.</strong>${list(errors)}</div>`
    : `<div class="upb-issue-box is-good"><strong>Ready to download.</strong> Check the preview below once, then download.</div>`;
  const warn = warnings.length
    ? `<div class="upb-issue-box is-warn"><strong>Worth a look</strong> (the file still downloads).${list(warnings)}</div>`
    : "";
  return bad + warn;
}

function currentPlan() {
  const lessons = state.lessons;
  const rows = buildPlan(state.setup, lessons);
  return { rows, csv: toCSV(state.setup, rows) };
}

function renderReview() {
  const result = validate(state);
  $("upb-issues").innerHTML = issuesHtml(result);
  const { rows, csv } = currentPlan();
  $("upb-preview").innerHTML =
    ui.view === "canvas" ? canvasHtml(rows, state.setup) : rowsHtml(rows, csv);
  $("upb-view-canvas").setAttribute("aria-pressed", String(ui.view === "canvas"));
  $("upb-view-rows").setAttribute("aria-pressed", String(ui.view === "rows"));
  return result;
}

function showStep(n, { focus = true } = {}) {
  state.step = n;
  document.querySelectorAll(".upb-step").forEach((el, i) => {
    el.hidden = i !== n;
  });
  document.querySelectorAll("#upb-steps button").forEach((b, i) => {
    if (i === n) b.setAttribute("aria-current", "step");
    else b.removeAttribute("aria-current");
    b.classList.toggle("is-done", i < n);
  });
  $("upb-progress").setAttribute("aria-valuenow", String(n + 1));
  $("upb-progress").setAttribute("aria-valuetext", `Step ${n + 1} of 3`);
  $("upb-progress-fill").style.width = `${((n + 1) / 3) * 100}%`;
  $("upb-status").textContent = "";
  if (n === 2) renderReview();
  if (focus) $(`h-${n}`).scrollIntoView({ block: "start" });
  queueSave();
}

function renderAll() {
  renderSetup();
  renderLessons();
  markErrors();
  showStep(state.step, { focus: false });
}

/* ---------- lesson operations ---------- */

function lastDate() {
  return [...state.lessons].reverse().find((l) => isISO(l.date))?.date || "";
}

function addLesson() {
  const prev = lastDate();
  const date = prev ? nextSchoolDay(prev, cal()) : state.setup.module_unlock;
  const lesson = newLesson({ date: date || "" });
  state.lessons.push(lesson);
  renderLessons();
  queueSave();
  $(`${lesson.id}_title`).focus();
}

function duplicateLesson(id) {
  const i = state.lessons.findIndex((l) => l.id === id);
  const src = state.lessons[i];
  const copy = newLesson({
    ...structuredClone(src),
    id: newId(),
    title: src.title ? `${src.title} (copy)` : "",
  });
  if (isISO(src.date)) copy.date = nextSchoolDay(src.date, cal());
  state.lessons.splice(i + 1, 0, copy);
  renderLessons();
  queueSave();
  $(`${copy.id}_title`).focus();
}

function removeLesson(id) {
  const snap = snapshot();
  const i = state.lessons.findIndex((l) => l.id === id);
  state.lessons.splice(i, 1);
  if (!state.lessons.length) state.lessons.push(newLesson());
  renderLessons();
  queueSave();
  showUndo(`Removed lesson ${i + 1}.`, () => restoreSnapshot(snap));
}

function move(list, i, dir) {
  const j = i + dir;
  if (j < 0 || j >= list.length) return false;
  [list[i], list[j]] = [list[j], list[i]];
  return true;
}

function lessonAction(act, el) {
  const l = find(el.dataset.lesson);
  const j = Number(el.dataset.extra);
  const refocus = (selector) => {
    renderLessons();
    queueSave();
    document.querySelector(selector)?.focus();
  };
  if (act === "toggle") {
    const card = el.closest(".upb-lesson");
    const collapse = !card.classList.contains("is-collapsed");
    card.classList.toggle("is-collapsed", collapse);
    collapse ? ui.collapsed.add(l.id) : ui.collapsed.delete(l.id);
    el.setAttribute("aria-expanded", String(!collapse));
    el.textContent = collapse ? "Open" : "Close";
  } else if (act === "up" || act === "down") {
    move(state.lessons, state.lessons.indexOf(l), act === "up" ? -1 : 1);
    refocus(
      `[data-act="${act}"][data-lesson="${l.id}"]:not([disabled]), [data-act="${act === "up" ? "down" : "up"}"][data-lesson="${l.id}"]`,
    );
  } else if (act === "dup") duplicateLesson(l.id);
  else if (act === "remove") removeLesson(l.id);
  else if (act === "x-add") {
    l.extras.push({ title: "", points: "", body: "" });
    renderLessons();
    queueSave();
    $(`${l.id}_x${l.extras.length - 1}_title`).focus();
  } else if (act === "x-remove") {
    l.extras.splice(j, 1);
    refocus(`[data-act="x-add"][data-lesson="${l.id}"]`);
  } else if (act === "x-up" || act === "x-down") {
    move(l.extras, j, act === "x-up" ? -1 : 1);
    refocus(`#${l.id}_x${j + (act === "x-up" ? -1 : 1)}_title`);
  }
}

/* ---------- date tools ---------- */

function applyDates(fn, message) {
  const snap = snapshot();
  fn();
  renderLessons();
  markErrors();
  queueSave();
  showUndo(message, () => restoreSnapshot(snap));
}

function fillAll() {
  const start = $("fillStart").value || state.setup.module_unlock || todayISO();
  const dates = fillDates(state.lessons.length, start, cal());
  applyDates(() => {
    state.lessons.forEach((l, i) => {
      l.date = dates[i];
    });
    if (!state.setup.module_unlock) state.setup.module_unlock = dates[0];
    $("module_unlock").value = state.setup.module_unlock;
  }, `Dates filled from ${dates[0]}.`);
}

function shiftAll(dir) {
  const n = Math.max(1, Math.min(60, Number($("shiftBy").value) || 1)) * dir;
  applyDates(
    () => {
      for (const l of state.lessons) l.date = shiftDate(l.date, n, cal());
      state.setup.module_unlock = shiftDate(state.setup.module_unlock, n, cal());
      $("module_unlock").value = state.setup.module_unlock;
    },
    `Moved every date ${Math.abs(n)} school day${Math.abs(n) > 1 ? "s" : ""} ${dir > 0 ? "later" : "earlier"}.`,
  );
}

function sortByDate() {
  applyDates(() => {
    state.lessons.sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999"));
  }, "Lessons sorted by date.");
}

/* ---------- start over, example, download ---------- */

function startOver() {
  if (isBlank(state)) return toast("The form is already empty.");
  const snap = snapshot();
  clearState();
  state = emptyState();
  ui.showErrors = false;
  renderAll();
  showUndo("Cleared the form.", () => restoreSnapshot(snap));
}

function loadExample() {
  const snap = isBlank(state) ? null : snapshot();
  state = exampleState();
  ui.showErrors = false;
  renderAll();
  persist();
  toast("Example loaded. Replace the course address with your own to deploy it.");
  if (snap) showUndo("Replaced your unit with the example.", () => restoreSnapshot(snap));
}

function download(ev) {
  ev.preventDefault();
  const result = renderReview();
  if (result.errors.length) {
    ui.showErrors = true;
    markErrors();
    $("upb-status").textContent = "";
    $("upb-issues").focus();
    return;
  }
  const { csv, rows } = currentPlan();
  const a = Object.assign(document.createElement("a"), {
    href: URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })),
    download: fileName(state.setup.module_name),
  });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  $("upb-status").textContent = `File downloaded: ${a.download}, ${rows.length} Canvas items.`;
  $("upb-next").hidden = false;
  persist();
}

/* ---------- events ---------- */

function onInput(e) {
  const t = e.target;
  if (SETUP_IDS.includes(t.id)) state.setup[t.id] = t.value.trim();
  else if (t.id === "calSkip") state.calendar.skip = t.value;
  else if (t.dataset.lesson) {
    const l = find(t.dataset.lesson);
    const target = t.dataset.extra !== undefined ? l.extras[Number(t.dataset.extra)] : l;
    target[t.dataset.field] = t.value;
    if (t.dataset.extra === undefined && ["title", "date"].includes(t.dataset.field)) {
      const el = document.querySelector(`[data-summary="${l.id}"]`);
      if (el) el.textContent = [l.date, l.title].filter(Boolean).join(" · ");
    }
  } else return;
  if (ui.showErrors) markErrors();
  queueSave();
}

function onClick(e) {
  const t = e.target;
  const go = t.closest("[data-go]");
  if (go) {
    if (Number(go.dataset.go) > state.step) {
      ui.showErrors = true;
      markErrors();
    }
    return showStep(Number(go.dataset.go));
  }
  const step = t.closest("#upb-steps [data-step]");
  if (step) return showStep(Number(step.dataset.step));
  const fix = t.closest("[data-fix]");
  if (fix) {
    ui.showErrors = true;
    showStep(Number(fix.dataset.step), { focus: false });
    markErrors();
    return $(fix.dataset.fix)?.focus();
  }
  const act = t.closest("[data-act]");
  if (act) return lessonAction(act.dataset.act, act);
  const day = t.closest("[data-day]");
  if (day) {
    const d = Number(day.dataset.day);
    const set = new Set(state.calendar.weekdays);
    set.has(d) ? set.delete(d) : set.add(d);
    state.calendar.weekdays = [...set].sort();
    day.setAttribute("aria-pressed", String(set.has(d)));
    queueSave();
  }
}

function wire() {
  $("upb-form").addEventListener("input", onInput);
  $("upb-form").addEventListener("click", onClick);
  $("upb-form").addEventListener("submit", download);
  $("upb-steps").addEventListener("click", onClick);
  $("upb-add-lesson").addEventListener("click", addLesson);
  $("upb-example").addEventListener("click", loadExample);
  $("upb-reset").addEventListener("click", startOver);
  $("upb-fill").addEventListener("click", fillAll);
  $("upb-shift-fwd").addEventListener("click", () => shiftAll(1));
  $("upb-shift-back").addEventListener("click", () => shiftAll(-1));
  $("upb-sort").addEventListener("click", sortByDate);
  $("upb-collapse").addEventListener("click", () => {
    state.lessons.forEach((l) => ui.collapsed.add(l.id));
    renderLessons();
  });
  $("upb-expand").addEventListener("click", () => {
    ui.collapsed.clear();
    renderLessons();
  });
  for (const v of ["canvas", "rows"]) {
    $(`upb-view-${v}`).addEventListener("click", () => {
      ui.view = v;
      renderReview();
    });
  }
}

wire();
if (resumed) {
  const name = state.setup.module_name || "your unit";
  $("upb-resume").textContent =
    `Picked up where you left off: ${name}. Use "Start over" to begin a new unit.`;
  $("upb-resume").hidden = false;
} else {
  $("upb-resume").textContent =
    'New here? Press "Try an example unit" to see a finished one, or start with step 1.';
  $("upb-resume").hidden = false;
}
renderAll();
