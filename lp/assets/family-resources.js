// Interactive controls for Family Resources Hub and Family–Teacher Conference Reference Sheet.
// Everything stays strictly on-device (localStorage via store). Zero network calls, zero native dialogs.
import { $, $$, store, toast, tr } from "./lib.js";

const GRADE_META = {
  "k-1": {
    badge: "K–1 · Kindergarten – Grade 1 · Kínder – 1.º",
    practiceHref: "/practice/early-primary/",
    labBand: "K",
  },
  "2-3": {
    badge: "Grades 2–3 · Grados 2.º–3.º",
    practiceHref: "/practice/grades-2-3/",
    labBand: "2-3",
  },
  "4-5": {
    badge: "Grades 4–5 · Grados 4.º–5.º",
    practiceHref: "/practice/grades-4-5/",
    labBand: "4-5",
  },
  "6-8": {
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
      }
    );
  }

  let draft = isConference ? loadDraft() : null;
  const saveDraft = () => {
    if (isConference && draft) store.set(DRAFT_KEY, draft);
  };

  function syncLinks(grade) {
    const meta = GRADE_META[grade] || GRADE_META["k-1"];
    for (const a of $$("[data-fr-conference-link]")) {
      a.setAttribute("href", `/access-guide/families/conference-guide/?grade=${grade}`);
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
        // ignore history errors in restricted frames
      }
    }
    if (isConference) updateCheckedState();
  }

  function setMode(mode, persist = true) {
    const m = ["en", "es", "bilingual"].includes(mode) ? mode : "bilingual";
    root.dataset.frView = m;
    for (const btn of $$("[data-fr-mode]", root)) {
      btn.setAttribute("aria-pressed", String(btn.dataset.frMode === m));
    }
    if (persist) store.set(MODE_KEY, m);
  }

  function updateCheckedState() {
    if (!isConference) return;
    const activePanel = $(`[data-fr-grade-panel="${root.dataset.frActiveGrade}"]`, root);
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
    const counter = $("[data-fr-checked-count]", root);
    if (counter) counter.textContent = String(count);
  }

  function setFilter(mode) {
    const f = mode === "checked" ? "checked" : "all";
    root.dataset.frFilter = f;
    for (const btn of $$("[data-fr-filter-btn]", root)) {
      btn.setAttribute("aria-pressed", String(btn.dataset.frFilterBtn === f));
    }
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
    const bringSet = new Set(draft.bring || []);
    for (const cb of $$("[data-fr-bring]", root)) {
      cb.checked = bringSet.has(cb.dataset.frBring);
    }
    updateCheckedState();
  }

  // Event delegation
  root.addEventListener("click", async (e) => {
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
    const filterBtn = e.target.closest("[data-fr-filter-btn]");
    if (filterBtn) {
      setFilter(filterBtn.dataset.frFilterBtn);
      return;
    }
    const copyBtn = e.target.closest("[data-fr-copy]");
    if (copyBtn) {
      const text = copyBtn.dataset.frCopy || "";
      try {
        await navigator.clipboard.writeText(text);
        toast(tr("fr.copied", "Copied to clipboard."));
      } catch {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.className = "visually-hidden";
        document.body.append(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
        toast(tr("fr.copied", "Copied to clipboard."));
      }
      return;
    }
    const clearBtn = e.target.closest("[data-fr-clear]");
    if (clearBtn && isConference) {
      draft = { fields: {}, strengths: [], questions: [], bring: [] };
      store.remove(DRAFT_KEY);
      for (const el of $$("[data-fr-field]", root)) el.value = "";
      for (const cb of $$("input[type='checkbox']", root)) {
        cb.checked = false;
        cb.closest(".fr-check-chip")?.classList.remove("is-checked");
      }
      setFilter("all");
      updateCheckedState();
      toast(tr("fr.cleared", "Form cleared on this device."));
    }
  });

  if (isConference) {
    root.addEventListener("input", (e) => {
      const field = e.target.closest("[data-fr-field]");
      if (!field) return;
      draft.fields[field.dataset.frField] = field.value;
      saveDraft();
      updateCheckedState();
    });
    root.addEventListener("change", (e) => {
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
      const bCb = e.target.closest("[data-fr-bring]");
      if (bCb) {
        draft.bring = $$("[data-fr-bring]:checked", root).map((c) => c.dataset.frBring);
        saveDraft();
      }
    });
  }

  // Sync if user toggles top-bar site language and hasn't locked bilingual mode explicitly
  document.addEventListener("lp:lang", (e) => {
    const lang = e.detail?.lang;
    if (lang === "es" && root.dataset.frView === "en") setMode("es", false);
    if (lang === "en" && root.dataset.frView === "es") setMode("en", false);
  });

  // Initial state from URL ?grade= or saved preference
  const params = new URLSearchParams(location.search);
  const initialGrade =
    normalizeGrade(params.get("grade") || params.get("grades")) ||
    normalizeGrade(store.get(GRADE_KEY, null)) ||
    "k-1";
  const savedMode = store.get(MODE_KEY, null);
  const initialMode = savedMode || "bilingual";

  setGrade(initialGrade, false);
  setMode(initialMode, false);
  restoreConferenceForm();
}
