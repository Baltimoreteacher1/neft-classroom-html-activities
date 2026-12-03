// Interactive controls for the Family Resources Hub and the Family–Teacher Conference Kit.
// Everything stays strictly on-device (localStorage via store). Zero network calls, zero native dialogs.
import { $, $$, store, toast, tr, uiLang } from "./lib.js";

const GRADE_META = {
  "k-1": {
    short: "K–1",
    badge: "K–1 · Kindergarten – Grade 1 · Kínder – 1.º",
    practiceHref: "/practice/early-primary/",
    labBand: "K",
  },
  "2-3": {
    short: "Grades 2–3",
    badge: "Grades 2–3 · Grados 2.º–3.º",
    practiceHref: "/practice/grades-2-3/",
    labBand: "2-3",
  },
  "4-5": {
    short: "Grades 4–5",
    badge: "Grades 4–5 · Grados 4.º–5.º",
    practiceHref: "/practice/grades-4-5/",
    labBand: "4-5",
  },
  "6-8": {
    short: "Grades 6–8",
    badge: "Grades 6–8 · Grados 6.º–8.º",
    practiceHref: "/practice/grades-6-8/",
    labBand: "6-8",
  },
};

const DRAFT_KEY = "family-conference-draft-v1";
const GRADE_KEY = "family-resources-grade";
const MODE_KEY = "family-resources-mode";

function normalizeGrade(raw) {
  if (!raw) return null;
  const v = String(raw).toLowerCase().trim();
  if (v === "k" || v === "1" || v === "k-1" || v === "k-2" || v === "early") return "k-1";
  if (v === "2" || v === "3" || v === "2-3" || v === "grades-2-3") return "2-3";
  if (v === "4" || v === "5" || v === "4-5" || v === "grades-4-5") return "4-5";
  if (v === "6" || v === "7" || v === "8" || v === "6-8" || v === "grades-6-8") return "6-8";
  return null;
}

async function copyString(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.className = "visually-hidden";
    document.body.append(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
  }
  toast(tr("fr.copied", "Copied to clipboard."));
}

const root = $(".fr-root");
if (root) {
  const isConference = root.dataset.frPage === "conference";

  function loadDraft() {
    return (
      store.get(DRAFT_KEY, null) || {
        fields: {},
        strengths: [],
        questions: [],
        bring: [],
        talk: [],
        feelings: {},
      }
    );
  }

  let draft = isConference ? loadDraft() : null;
  if (draft) {
    draft.talk ||= [];
    draft.feelings ||= {};
  }
  const saveDraft = () => {
    if (isConference && draft) store.set(DRAFT_KEY, draft);
  };

  function syncLinks(grade) {
    const meta = GRADE_META[grade] || GRADE_META["k-1"];
    for (const a of $$("[data-fr-conference-link]")) {
      a.setAttribute("href", `/access-guide/families/conference-guide/?grade=${grade}`);
    }
    for (const a of $$("[data-fr-pdf-link]")) {
      a.setAttribute("href", `/lp/assets/downloads/conference-guide-${grade}.pdf`);
    }
    for (const a of $$("[data-fr-docx-link]")) {
      a.setAttribute("href", `/lp/assets/downloads/conference-guide-${grade}.docx`);
    }
    for (const a of $$("[data-fr-hub-link]")) {
      a.setAttribute("href", `/access-guide/families/resources/?grade=${grade}`);
    }
    for (const a of $$("[data-fr-practice-link]")) {
      a.setAttribute("href", meta.practiceHref);
    }
    for (const a of $$("[data-fr-lab-link]")) {
      a.setAttribute("href", `/access-practice-lab/family-start?pick=${meta.labBand}&grades=${meta.labBand}`);
    }
    for (const el of $$("[data-fr-active-label]", root)) {
      el.textContent = meta.short;
    }
    const badge = $("[data-fr-sheet-grade]", root);
    if (badge) badge.textContent = meta.badge;
  }

  function setGrade(grade, persist = true) {
    const g = GRADE_META[grade] ? grade : "k-1";
    root.dataset.frActiveGrade = g;
    for (const btn of $$("[data-fr-grade]", root)) {
      btn.setAttribute("aria-pressed", String(btn.dataset.frGrade === g));
    }
    for (const panel of $$("[data-fr-grade-panel]", root)) {
      panel.hidden = panel.dataset.frGradePanel !== g;
    }
    syncLinks(g);
    if (persist) {
      store.set(GRADE_KEY, g);
      try {
        const url = new URL(location.href);
        url.searchParams.set("grade", g);
        history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
      } catch {
        // ignore restricted history
      }
    }
    if (isConference) updateCheckedState();
  }

  function setMode(mode, persist = true) {
    const m = ["en", "es", "bilingual"].includes(mode) ? mode : "en";
    root.dataset.frView = m;
    for (const btn of $$("[data-fr-mode]", root)) {
      btn.setAttribute("aria-pressed", String(btn.dataset.frMode === m));
    }
    if (persist) store.set(MODE_KEY, m);
  }

  function setShelf(shelfId) {
    root.dataset.frShelf = shelfId;
    for (const btn of $$("[data-fr-shelf-btn]", root)) {
      const on = btn.dataset.frShelfBtn === shelfId;
      btn.setAttribute("aria-selected", String(on));
      btn.tabIndex = on ? 0 : -1;
    }
    for (const panel of $$("[data-fr-shelf-panel]", root)) {
      panel.hidden = panel.dataset.frShelfPanel !== shelfId;
    }
  }

  root.addEventListener("keydown", (e) => {
    const current = e.target.closest("[data-fr-shelf-btn]");
    if (!current || !root.contains(current)) return;
    const tabs = $$("[data-fr-shelf-btn]", root);
    const index = tabs.indexOf(current);
    if (index < 0) return;
    let next = null;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = tabs[(index + 1) % tabs.length];
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = tabs[(index - 1 + tabs.length) % tabs.length];
    if (e.key === "Home") next = tabs[0];
    if (e.key === "End") next = tabs[tabs.length - 1];
    if (!next) return;
    e.preventDefault();
    setShelf(next.dataset.frShelfBtn);
    next.focus();
  });

  function setStep(step) {
    const s = ["1", "2", "3", "4"].includes(String(step)) ? String(step) : "1";
    root.dataset.frStep = s;
    for (const btn of $$(".fr-stepper [data-fr-step-btn]", root)) {
      btn.setAttribute("aria-current", btn.dataset.frStepBtn === s ? "step" : "false");
    }
    const sheet = $(".fr-sheet", root);
    if (sheet) sheet.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function updateCheckedState() {
    if (!isConference) return;
    const activePanel = $(`[data-fr-step-pane="2"] [data-fr-grade-panel="${root.dataset.frActiveGrade}"]`, root);
    let count = 0;
    if (activePanel) {
      for (const item of $$("[data-fr-q-item]", activePanel)) {
        const cb = $("input[type='checkbox']", item);
        const on = Boolean(cb?.checked);
        item.classList.toggle("is-checked", on);
        if (on) count++;
      }
      for (const subj of $$("[data-fr-subject]", activePanel)) {
        const anyChecked = $$("[data-fr-q-item] input:checked", subj).length > 0;
        const noteEl = $("textarea", subj);
        const hasNote = Boolean(noteEl?.value.trim());
        subj.classList.toggle("has-checked", anyChecked || hasNote);
      }
    }
    for (const counter of $$("[data-fr-checked-count]", root)) {
      counter.textContent = String(count);
    }
    const activeTalk = $(`[data-fr-step-pane="3"] [data-fr-grade-panel="${root.dataset.frActiveGrade}"]`, root);
    const talkDone = activeTalk ? $$("[data-fr-talk]:checked", activeTalk).length : 0;
    for (const counter of $$("[data-fr-talk-count]", root)) {
      counter.textContent = String(talkDone);
    }
    for (const card of $$(".fr-talk-card", root)) {
      card.classList.toggle("is-done", Boolean($("input[data-fr-talk]", card)?.checked));
    }
  }

  function updateMessageTemplates() {
    const teacher = $("[data-fr-msg-var='teacher']", root)?.value.trim() || "";
    const child = $("[data-fr-msg-var='child']", root)?.value.trim() || "";
    for (const p of $$("[data-fr-msg-tpl-en]", root)) {
      let text = p.dataset.frMsgTplEn || "";
      if (teacher) text = text.replaceAll("[Teacher Name]", teacher);
      if (child) text = text.replaceAll("[Child's Name]", child);
      p.textContent = text;
    }
    for (const p of $$("[data-fr-msg-tpl-es]", root)) {
      let text = p.dataset.frMsgTplEs || "";
      if (teacher) text = text.replaceAll("[Nombre del maestro]", teacher);
      if (child) text = text.replaceAll("[Nombre del estudiante]", child);
      p.textContent = text;
    }
  }

  function updateRoutineDone(gradeId) {
    const boxes = $$(`[data-fr-routine^="${gradeId}-"]`, root);
    const allChecked = boxes.length > 0 && boxes.every((b) => b.checked);
    const doneEl = $(`[data-fr-routine-done="${gradeId}"]`, root);
    if (doneEl) doneEl.hidden = !allChecked;
  }

  function restoreConferenceForm() {
    if (!isConference || !draft) return;
    for (const el of $$("[data-fr-field]", root)) {
      const k = el.dataset.frField;
      if (draft.fields?.[k] != null) el.value = draft.fields[k];
    }
    const strengthSet = new Set(draft.strengths || []);
    for (const cb of $$("[data-fr-strength]", root)) {
      cb.checked = strengthSet.has(cb.dataset.frStrength);
      cb.closest(".fr-check-chip")?.classList.toggle("is-checked", cb.checked);
    }
    const qSet = new Set(draft.questions || []);
    for (const cb of $$("[data-fr-q]", root)) {
      cb.checked = qSet.has(cb.dataset.frQ);
    }
    const talkSet = new Set(draft.talk || []);
    for (const cb of $$("[data-fr-talk]", root)) {
      cb.checked = talkSet.has(cb.dataset.frTalk);
    }
    for (const rb of $$("[data-fr-feeling]", root)) {
      rb.checked = draft.feelings?.[rb.dataset.frFeeling] === rb.value;
    }
    const bringSet = new Set(draft.bring || []);
    for (const cb of $$("[data-fr-bring]", root)) {
      cb.checked = bringSet.has(cb.dataset.frBring);
    }
    updateCheckedState();
  }

  root.addEventListener("click", async (e) => {
    const openShelfBtn = e.target.closest("[data-fr-open-shelf]");
    if (openShelfBtn) {
      const shelfId = openShelfBtn.dataset.frOpenShelf;
      setShelf(shelfId);
      $(".fr-shelves", root)?.scrollIntoView({ block: "start" });
      $(`[data-fr-shelf-btn="${shelfId}"]`, root)?.focus({ preventScroll: true });
      return;
    }
    const gradeBtn = e.target.closest("[data-fr-grade]");
    if (gradeBtn) {
      setGrade(gradeBtn.dataset.frGrade);
      return;
    }
    const modeBtn = e.target.closest("[data-fr-mode]");
    if (modeBtn) {
      setMode(modeBtn.dataset.frMode);
      return;
    }
    const shelfBtn = e.target.closest("[data-fr-shelf-btn]");
    if (shelfBtn) {
      setShelf(shelfBtn.dataset.frShelfBtn);
      return;
    }
    const stepBtn = e.target.closest("[data-fr-step-btn]");
    if (stepBtn && isConference) {
      setStep(stepBtn.dataset.frStepBtn);
      return;
    }
    const copyCardBtn = e.target.closest("[data-fr-copy-card]");
    if (copyCardBtn) {
      const card = copyCardBtn.closest(".fr-msg-card");
      const lang = copyCardBtn.dataset.frCopyCard;
      const target = card?.querySelector(lang === "es" ? "[data-fr-msg-tpl-es]" : "[data-fr-msg-tpl-en]");
      if (target) await copyString(target.textContent || "");
      return;
    }
    const clearBtn = e.target.closest("[data-fr-clear]");
    if (clearBtn && isConference) {
      draft = { fields: {}, strengths: [], questions: [], bring: [], talk: [], feelings: {} };
      store.remove(DRAFT_KEY);
      for (const el of $$("[data-fr-field]", root)) el.value = "";
      for (const cb of $$("input[type='checkbox'], input[type='radio']", root)) {
        cb.checked = false;
        cb.closest(".fr-check-chip")?.classList.remove("is-checked");
      }
      updateCheckedState();
      toast(tr("fr.cleared", "Form cleared on this device."));
    }
  });

  root.addEventListener("input", (e) => {
    if (e.target.closest("[data-fr-msg-var]")) {
      updateMessageTemplates();
      return;
    }
    const field = e.target.closest("[data-fr-field]");
    if (field && isConference) {
      draft.fields[field.dataset.frField] = field.value;
      saveDraft();
      updateCheckedState();
    }
  });

  root.addEventListener("change", (e) => {
    const routineCb = e.target.closest("[data-fr-routine]");
    if (routineCb) {
      routineCb.closest(".fr-step-check")?.classList.toggle("is-checked", routineCb.checked);
      const gradeId = routineCb.dataset.frRoutine.replace(/-\d+$/, "");
      updateRoutineDone(gradeId);
      return;
    }
    if (!isConference) return;
    const sCb = e.target.closest("[data-fr-strength]");
    if (sCb) {
      sCb.closest(".fr-check-chip")?.classList.toggle("is-checked", sCb.checked);
      draft.strengths = $$("[data-fr-strength]:checked", root).map((c) => c.dataset.frStrength);
      saveDraft();
      return;
    }
    const qCb = e.target.closest("[data-fr-q]");
    if (qCb) {
      draft.questions = $$("[data-fr-q]:checked", root).map((c) => c.dataset.frQ);
      saveDraft();
      updateCheckedState();
      return;
    }
    const tCb = e.target.closest("[data-fr-talk]");
    if (tCb) {
      draft.talk = $$("[data-fr-talk]:checked", root).map((c) => c.dataset.frTalk);
      saveDraft();
      updateCheckedState();
      return;
    }
    const fRb = e.target.closest("[data-fr-feeling]");
    if (fRb) {
      draft.feelings[fRb.dataset.frFeeling] = fRb.value;
      saveDraft();
      return;
    }
    const bCb = e.target.closest("[data-fr-bring]");
    if (bCb) {
      draft.bring = $$("[data-fr-bring]:checked", root).map((c) => c.dataset.frBring);
      saveDraft();
    }
  });

  document.addEventListener("lp:lang", (e) => {
    const lang = e.detail?.lang;
    if (lang === "es" && root.dataset.frView === "en") setMode("es", false);
    if (lang === "en" && root.dataset.frView === "es") setMode("en", false);
  });

  const params = new URLSearchParams(location.search);
  const initialGrade =
    normalizeGrade(params.get("grade") || params.get("grades")) ||
    normalizeGrade(store.get(GRADE_KEY, null)) ||
    "k-1";
  const savedMode = store.get(MODE_KEY, null);
  const siteLang = uiLang();
  const initialMode = savedMode || (siteLang === "es" ? "es" : "en");

  setGrade(initialGrade, false);
  setMode(initialMode, false);
  if (!isConference) setShelf(root.dataset.frShelf || "learn");
  restoreConferenceForm();
}
