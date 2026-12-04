// The "Log a contact" dialog: one-tap quick starts, roster-aware prefill, validation, save.
import {
  INTERPRETERS,
  METHODS,
  REASONS,
  addDays,
  isISO,
  lastFamilyInfo,
  newId,
} from "./log-model.js";
import { $, esc, fillSelect } from "./dom.js";
import { homeInfo } from "./students.js";
import { QUICK_STARTS } from "./templates.js";

/**
 * ctx() returns { entries, today, classStudents, prefs }. onSave(entry, isNew) stores it.
 * Returns { open(prefill) } where prefill may be an existing entry (edit) or { student, summary, method, ... }.
 */
export function createForm(ctx, onSave) {
  const dialog = $("entryDialog");
  let editingId = "";
  const touched = new Set();

  fillSelect($("eMethod"), METHODS);
  fillSelect($("eReason"), REASONS);
  $("eInterp").innerHTML =
    `<option value="">Not recorded</option>` +
    INTERPRETERS.map((o) => `<option>${esc(o)}</option>`).join("");
  $("presetChips").innerHTML = QUICK_STARTS.map(
    (q, i) => `<button type="button" class="tt-chip" data-quick="${i}">${esc(q.label)}</button>`,
  ).join("");

  const showFollow = () => {
    $("followRow").hidden = !$("eFollow").checked;
  };

  function showKnown() {
    const name = $("eStudent").value.trim();
    const { classStudents, entries } = ctx();
    const home = homeInfo(classStudents, name);
    const info = lastFamilyInfo(entries, name);
    const bits = [
      home?.lang ? `Home language: ${home.lang}` : "",
      home?.wida ? `WIDA ${home.wida}` : "",
      home?.note ? home.note : "",
      info.last && !editingId ? `Last contact ${info.last}` : "",
    ].filter(Boolean);
    $("eKnown").textContent = bits.join(" · ");
    if (editingId) return;
    if (!touched.has("eGuardian") && info.guardian) $("eGuardian").value = info.guardian;
    if (!touched.has("eLang")) $("eLang").value = home?.lang || info.lang || $("eLang").value;
  }

  function open(prefill = {}) {
    const { prefs, today } = ctx();
    editingId = prefill.id || "";
    touched.clear();
    $("entryTitle").textContent = editingId ? "Edit contact" : "Log a contact";
    $("eStudent").value = prefill.student || "";
    $("eDate").value = prefill.date || today;
    $("eGuardian").value = prefill.guardian || "";
    $("eMethod").value = prefill.method || prefs.lastMethod;
    $("eReason").value = prefill.reason || prefs.lastReason;
    $("eLang").value = prefill.lang || "";
    $("eInterp").value = prefill.interpreter || "";
    $("eSummary").value = prefill.summary || "";
    $("eOutcome").value = prefill.outcome || "";
    $("eFollow").checked = Boolean(prefill.followUp);
    $("eFollowDate").value = prefill.followUpDate || "";
    $("eError").hidden = true;
    showFollow();
    showKnown();
    dialog.showModal();
    $(prefill.student ? "eSummary" : "eStudent").focus();
  }

  function quickStart(q) {
    $("eMethod").value = q.method;
    $("eReason").value = q.reason;
    if (q.interpreter) $("eInterp").value = q.interpreter;
    if (
      !$("eSummary").value.trim() ||
      QUICK_STARTS.some((x) => x.seed && x.seed === $("eSummary").value)
    ) {
      $("eSummary").value = q.seed;
    }
    if (q.follow) {
      $("eFollow").checked = true;
      $("eFollowDate").value = addDays(
        isISO($("eDate").value) ? $("eDate").value : ctx().today,
        q.follow,
      );
      showFollow();
    }
    $("eSummary").focus();
    const end = $("eSummary").value.length;
    $("eSummary").setSelectionRange(end, end);
  }

  function collect() {
    const follow = $("eFollow").checked;
    const base = ctx().entries.find((e) => e.id === editingId);
    return {
      id: editingId || newId(),
      date: $("eDate").value,
      student: $("eStudent").value.trim(),
      guardian: $("eGuardian").value.trim(),
      method: $("eMethod").value,
      reason: $("eReason").value,
      summary: $("eSummary").value.trim(),
      followUp: follow,
      followUpDate: follow ? $("eFollowDate").value : "",
      followUpDone:
        follow && base?.followUp && base.followUpDate === $("eFollowDate").value
          ? base.followUpDone
          : false,
      outcome: $("eOutcome").value.trim(),
      lang: $("eLang").value.trim(),
      interpreter: $("eInterp").value,
    };
  }

  function problem(e) {
    if (!e.student) return ["eStudent", "Add the student's name."];
    if (!isISO(e.date)) return ["eDate", "Choose the date of the contact."];
    if (!e.summary) return ["eSummary", "Write a line about what was discussed."];
    if (e.followUp && e.followUpDate && !isISO(e.followUpDate))
      return ["eFollowDate", "Choose a valid follow-up date, or untick the reminder."];
    return null;
  }

  function submit(ev) {
    ev?.preventDefault();
    const entry = collect();
    const bad = problem(entry);
    if (bad) {
      $("eError").textContent = bad[1];
      $("eError").hidden = false;
      $(bad[0]).focus();
      return;
    }
    dialog.close();
    onSave(entry, !editingId);
  }

  $("entryForm").addEventListener("submit", submit);
  $("eStudent").addEventListener("input", showKnown);
  $("eStudent").addEventListener("change", showKnown);
  for (const id of ["eGuardian", "eLang"]) $(id).addEventListener("input", () => touched.add(id));
  $("eFollow").addEventListener("change", () => {
    showFollow();
    if ($("eFollow").checked && !$("eFollowDate").value) {
      $("eFollowDate").value = addDays(isISO($("eDate").value) ? $("eDate").value : ctx().today, 7);
    }
  });
  dialog.addEventListener("click", (e) => {
    if (e.target.closest("[data-close]") || e.target === dialog) dialog.close();
    const quick = e.target.closest("[data-quick]");
    if (quick) quickStart(QUICK_STARTS[Number(quick.dataset.quick)]);
    const days = e.target.closest("[data-days]");
    if (days) {
      $("eFollowDate").value = addDays(
        isISO($("eDate").value) ? $("eDate").value : ctx().today,
        Number(days.dataset.days),
      );
    }
  });
  dialog.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") submit(e);
  });
  return { open };
}
