// Intervention Log: the add / edit window, presets, and the class-list name suggestions.
import { onRoster } from "/assets/tt-kit/roster.js";
import { $, classStudents, fillSelect, setSelect, wireDialog } from "./dom.js";
import {
  AREAS,
  addDays,
  DEFAULT_RULE,
  esc,
  isoDate,
  normalizeRecord,
  num,
  sameName,
  STATUSES,
  TIERS,
  uid,
} from "./model.js";
import { PRESETS, presetFor } from "./presets.js";

const dlg = () => $("formDlg");
let editing = null;
let students = [];
let applied = null;
const AUTO_REVIEW_DAYS = 56;

const val = (id) => $(id).value.trim();
const widaOptions = [["0", "Not set"], ...[1, 2, 3, 4, 5, 6].map((n) => [String(n), `Level ${n}`])];

function fromRoster(name) {
  return students.find((s) => sameName(s.name, name));
}

function suggestFromRoster() {
  const s = fromRoster(val("f_student"));
  $("f_rosterHint").textContent = s ? "Found in your class list." : "";
  if (!s) return;
  if (Number($("f_wida").value) === 0 && s.wida) $("f_wida").value = String(s.wida);
  if (!val("f_lang") && s.lang) $("f_lang").value = s.lang;
}

function applyPreset() {
  const id = $("f_preset").value;
  const p = id && presetFor(id, $("f_tier").value, Number($("f_wida").value));
  if (!p) return;
  setSelect($("f_area"), p.area);
  $("f_unit").value = p.unit;
  $("f_measure").value = p.measure;
  $("f_strategy").value = p.strategy;
  $("f_frequency").value = p.frequency;
  if (!val("f_concern")) $("f_concern").value = p.concern;
  $("f_presetHint").textContent = p.note;
  applied = { strategy: p.strategy, frequency: p.frequency };
}

/** Changing tier or WIDA level rewrites the support only if the teacher has not edited it since the preset. */
function reapplyPreset() {
  if (
    $("f_preset").value &&
    applied &&
    $("f_strategy").value === applied.strategy &&
    $("f_frequency").value === applied.frequency
  ) {
    applyPreset();
  }
}

export function openForm(rec) {
  editing = rec;
  applied = null;
  const r = rec || {};
  $("formTitle").textContent = rec ? "Edit intervention" : "New intervention";
  $("formError").hidden = true;
  $("f_rosterHint").textContent = "";
  $("f_preset").value = "";
  $("f_presetHint").textContent =
    "Fills in the measure, unit, support and schedule. You can change all of it.";
  const set = (id, v) => {
    $(id).value = v ?? "";
  };
  set("f_id", r.id);
  set("f_student", r.student);
  set("f_grade", r.grade);
  set("f_lang", r.lang);
  set("f_wida", String(r.wida || 0));
  setSelect($("f_tier"), r.tier || TIERS[0]);
  setSelect($("f_area"), r.area || AREAS[0]);
  set("f_concern", r.concern);
  set("f_strategy", r.strategy);
  set("f_frequency", r.frequency);
  set("f_measure", r.measure);
  set("f_baseline", r.baseline);
  set("f_goal", r.goal);
  set("f_unit", r.unit);
  set("f_start", rec ? r.startDate : isoDate());
  set("f_review", rec ? r.reviewDate : addDays(isoDate(), AUTO_REVIEW_DAYS));
  set("f_rule", r.rule || DEFAULT_RULE);
  setSelect($("f_status"), r.status || STATUSES[0]);
  set("f_notes", r.notes);
  dlg().showModal();
  $("f_student").focus();
}

function readForm() {
  const base = editing || { points: [] };
  return normalizeRecord({
    ...base,
    id: base.id || uid(),
    student: val("f_student"),
    grade: val("f_grade"),
    lang: val("f_lang"),
    wida: Number($("f_wida").value),
    tier: $("f_tier").value,
    area: $("f_area").value,
    concern: val("f_concern"),
    strategy: val("f_strategy"),
    frequency: val("f_frequency"),
    measure: val("f_measure"),
    baseline: num($("f_baseline").value) ?? "",
    goal: num($("f_goal").value) ?? "",
    unit: val("f_unit"),
    startDate: $("f_start").value,
    reviewDate: $("f_review").value,
    rule: Number($("f_rule").value),
    status: $("f_status").value,
    notes: val("f_notes"),
  });
}

function problem(rec) {
  if (!rec.student) return "Enter the student's name.";
  if (rec.startDate && rec.reviewDate && rec.reviewDate <= rec.startDate) {
    return "The review date must be after the start date.";
  }
  if (rec.baseline !== "" && rec.goal !== "" && rec.baseline === rec.goal) {
    return "The goal is the same as the baseline, so the aim line would be flat.";
  }
  return "";
}

/** onSave(record, isNew) runs after the entries pass a check. */
export function setupForm({ onSave }) {
  fillSelect($("f_tier"), TIERS);
  fillSelect($("f_area"), AREAS);
  fillSelect($("f_status"), STATUSES);
  fillSelect($("f_wida"), widaOptions);
  $("f_preset").append(...PRESETS.map((p) => new Option(p.label, p.id)));
  wireDialog(dlg());
  $("f_student").addEventListener("input", suggestFromRoster);
  $("f_preset").addEventListener("change", applyPreset);
  $("f_tier").addEventListener("change", reapplyPreset);
  $("f_wida").addEventListener("change", reapplyPreset);
  $("form").addEventListener("submit", (e) => {
    e.preventDefault();
    const rec = readForm();
    const msg = problem(rec);
    $("formError").hidden = !msg;
    $("formError").textContent = msg;
    if (msg) return;
    const isNew = !editing;
    dlg().close();
    onSave(rec, isNew);
  });
  const showRoster = () => {
    students = classStudents();
    $("rosterNames").innerHTML = students
      .map((s) => `<option value="${esc(s.name)}"></option>`)
      .join("");
  };
  try {
    onRoster(showRoster);
  } catch {
    showRoster(); // the class list could not be read (blocked storage); typing names still works
  }
}
