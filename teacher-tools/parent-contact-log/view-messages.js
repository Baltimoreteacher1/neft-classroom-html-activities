// The Message templates tab: pick a message, fill four short fields, copy it. "Log it" opens a pre-filled entry.
import { lastFamilyInfo } from "./log-model.js";
import { $, copyText, esc } from "./dom.js";
import { homeInfo } from "./students.js";
import { TEMPLATES, templateById } from "./templates.js";

/** ctx() returns { entries, classStudents, prefs }. hooks: { toast, savePrefs, logIt(prefill) }. */
export function initMessages(ctx, hooks) {
  let current = TEMPLATES[0];
  let edited = false;

  const values = () => ({
    student: $("tplStudent").value.trim(),
    guardian: $("tplGuardian").value.trim(),
    lang: $("tplLang").value.trim(),
    teacher: $("tplTeacher").value.trim(),
    detail: $("tplDetail").value.trim(),
  });

  function refresh({ force = false } = {}) {
    if (edited && !force) return;
    $("tplText").value = current.build(values());
    edited = false;
  }

  function choose(id) {
    current = templateById(id);
    $("tplChips")
      .querySelectorAll("[data-tpl]")
      .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.tpl === id)));
    $("tplDetailLabel").textContent = current.detailLabel;
    $("tplDetail").placeholder = `For example: ${current.detailExample}`;
    $("tplHint").textContent =
      "Short sentences translate well. For a family that reads another language, send this through your school's translation tool or ask for an interpreter.";
    edited = false;
    refresh();
  }

  function fillFamily() {
    const { entries, classStudents } = ctx();
    const name = $("tplStudent").value.trim();
    const info = lastFamilyInfo(entries, name);
    const home = homeInfo(classStudents, name);
    if (!$("tplGuardian").value && info.guardian) $("tplGuardian").value = info.guardian;
    if (!$("tplLang").value) $("tplLang").value = home?.lang || info.lang || "";
  }

  $("tplChips").innerHTML = TEMPLATES.map(
    (t) =>
      `<button type="button" class="tt-chip" data-tpl="${t.id}" aria-pressed="false">${esc(t.label)}</button>`,
  ).join("");
  $("tplChips").addEventListener("click", (e) => {
    const b = e.target.closest("[data-tpl]");
    if (b) choose(b.dataset.tpl);
  });
  for (const id of ["tplStudent", "tplGuardian", "tplLang", "tplTeacher", "tplDetail"]) {
    $(id).addEventListener("input", () => {
      if (id === "tplStudent") fillFamily();
      if (id === "tplTeacher") hooks.savePrefs({ teacher: $(id).value.trim() });
      refresh();
    });
  }
  $("tplText").addEventListener("input", () => {
    edited = true;
  });
  $("tplCopy").addEventListener("click", async () => {
    hooks.toast(
      (await copyText($("tplText").value))
        ? "Message copied."
        : "Copy did not work. Select the text and copy it.",
    );
  });
  $("tplLog").addEventListener("click", () => {
    const v = values();
    hooks.logIt({
      student: v.student,
      guardian: v.guardian,
      lang: v.lang,
      method: current.method,
      reason: current.reason,
      summary: `Message sent: ${$("tplText").value.trim()}`,
      ...(current.followUpDays ? { followUp: true } : {}),
    });
  });

  return {
    show() {
      $("tplTeacher").value ||= ctx().prefs.teacher;
      choose(current.id);
    },
    prefillStudent(name) {
      $("tplStudent").value = name;
      fillFamily();
      refresh({ force: true });
    },
  };
}
