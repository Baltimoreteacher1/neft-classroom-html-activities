// Interactive controls for the Family Resources Hub and the Family–Teacher Conference Kit.
// Everything stays strictly on-device (localStorage via store). Zero network calls, zero native dialogs.
import { clearNotes, initConferenceNotes, meetingLines, refresh as refreshNotes, scoreLines, summaryText } from "./conference-notes.js";
import { $, $$, store, toast, tr, uiLang } from "./lib.js";

const GRADE_META = {
  "k-1": {
    short: "K–1",
    practiceHref: "/practice/early-primary/",
    labBand: "K",
  },
  "2-3": {
    short: "Grades 2–3",
    practiceHref: "/practice/grades-2-3/",
    labBand: "2-3",
  },
  "4-5": {
    short: "Grades 4–5",
    practiceHref: "/practice/grades-4-5/",
    labBand: "4-5",
  },
  "6-8": {
    short: "Grades 6–8",
    practiceHref: "/practice/grades-6-8/",
    labBand: "6-8",
  },
};

const DRAFT_KEY = "family-conference-draft-v1";
const GRADE_KEY = "family-resources-grade";
const MODE_KEY = "family-resources-mode";
// Conference Kit only: show English and Spanish together (for a copy the teacher can read). The language itself follows the header.
const BOTH_KEY = "family-resources-both";
const TALK_TOPICS = {
  notice: [
    ["What is one small thing you noticed today? What made you notice it?", "¿Qué detalle pequeño notaste hoy? ¿Qué te ayudó a notarlo?", "Try it: point to a detail, sketch it, or show it with a gesture.", "Pruébenlo: señalen un detalle, dibújenlo o represéntenlo con un gesto."],
    ["What colors, shapes, or sounds do you notice nearby? Which one stands out?", "¿Qué colores, formas o sonidos notas cerca? ¿Cuál te llama la atención?", "Try it: make a quick picture or sound map together.", "Pruébenlo: hagan juntos un dibujo rápido o un mapa de sonidos."],
    ["What changed from earlier today? How can you tell?", "¿Qué cambió desde más temprano? ¿Cómo lo sabes?", "Try it: show the change with two quick sketches or gestures.", "Pruébenlo: muestren el cambio con dos dibujos o gestos rápidos."],
  ],
  wonder: [
    ["What are you curious about right now? What could help us find out?", "¿Qué te da curiosidad ahora? ¿Qué nos ayudaría a descubrirlo?", "Try it: draw your question, then add one clue you already have.", "Pruébenlo: dibuja tu pregunta y agrega una pista que ya tengas."],
    ["If this object could talk, what might it tell us about its day?", "Si este objeto pudiera hablar, ¿qué nos contaría de su día?", "Try it: give the object a voice, or make a two-picture comic.", "Pruébenlo: inventen una voz para el objeto o hagan una historieta de dos dibujos."],
    ["What is one question you would ask someone who knows a lot about this?", "¿Qué pregunta le harías a alguien que sabe mucho de esto?", "Try it: sketch the expert and add a speech bubble with your question.", "Pruébenlo: dibuja a la persona experta y agrega un globo con tu pregunta."],
  ],
  connect: [
    ["What does this remind you of? What is similar, and what is different?", "¿Qué te recuerda esto? ¿Qué se parece y qué es diferente?", "Try it: draw two things side by side and label one connection.", "Pruébenlo: dibujen dos cosas juntas y nombren una conexión."],
    ["Where might we see this idea at home, at school, or in our community?", "¿Dónde podríamos ver esta idea en casa, en la escuela o en la comunidad?", "Try it: point to a place, act it out, or add it to a simple map.", "Pruébenlo: señalen un lugar, represéntenlo o agréguenlo a un mapa sencillo."],
    ["How might another person see this differently? What might they notice?", "¿Cómo podría otra persona verlo de otra manera? ¿Qué notaría?", "Try it: switch roles and explain the idea from each point of view.", "Pruébenlo: cambien de papel y expliquen la idea desde cada punto de vista."],
  ],
};
const TALK_NOTE_PREFIX = "family-talk-note-v1-";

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
    // The kit used to have one notes box per subject; keep anything typed there in "Other notes".
    const oldNotes = Object.entries(draft.fields || {}).filter(([k, v]) => k.startsWith("note-") && String(v).trim());
    if (oldNotes.length) {
      const moved = oldNotes.map(([k, v]) => `${k.split("-").pop()}: ${String(v).trim()}`).join("\n");
      draft.fields.meetingNotes = [draft.fields.meetingNotes, moved].filter(Boolean).join("\n");
      for (const [k] of oldNotes) delete draft.fields[k];
      store.set(DRAFT_KEY, draft);
    }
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
    if (isConference) {
      updateCheckedState();
      refreshNotes();
    }
  }

  // Pages with their own reading-language bar (the AI help page) keep it. The resources page and the Conference Kit
  // follow the site header (lp:lang, through uiLang()), plus the Conference Kit's "both languages" switch.
  const hasModeBar = $$("[data-fr-mode]", root).length > 0;
  const bothBtn = $("[data-fr-both]", root);
  const headerView = () => {
    if (bothBtn?.getAttribute("aria-pressed") === "true") return "bilingual";
    return uiLang() === "es" ? "es" : "en";
  };

  function setMode(mode, persist = true) {
    const m = ["en", "es", "bilingual"].includes(mode) ? mode : "en";
    root.dataset.frView = m;
    for (const btn of $$("[data-fr-mode]", root)) {
      btn.setAttribute("aria-pressed", String(btn.dataset.frMode === m));
    }
    if (persist && hasModeBar) store.set(MODE_KEY, m);
    document.dispatchEvent(new CustomEvent("family-resources:language", { detail: { lang: m } }));
    if (isConference) {
      refreshNotes();
      showStepOf(root.dataset.frStep || "1");
    }
    for (const studio of $$(`[data-fr-talk-studio]`, root)) {
      updateTalkStudio(studio, studio.dataset.frCurrentTopic || "notice", Number(studio.dataset.frTalkIndex || 0));
    }
  }

  function setSubjectOpen(card, open) {
    if (!card) return;
    card.classList.toggle("is-open", open);
    $("[data-fr-subj-toggle]", card)?.setAttribute("aria-expanded", String(open));
  }

  function openFold(id) {
    const fold = id && document.getElementById(id);
    if (fold?.matches?.("details.fr-fold")) fold.open = true;
  }

  const STEP_IDS = ["1", "2", "3", "4", "5"];
  const stepFromHash = () => /^#step-([1-5])$/.exec(location.hash)?.[1] || "";

  /** Show one step. `push` adds a history entry, so the browser's Back button returns to the step before. */
  function setStep(step, { push = true, move = true } = {}) {
    const s = STEP_IDS.includes(String(step)) ? String(step) : "1";
    const changed = root.dataset.frStep !== s;
    root.dataset.frStep = s;
    showStepOf(s);
    if (s === "4" || s === "5") refreshNotes();
    for (const btn of $$(".fr-stepper [data-fr-step-btn]", root)) {
      btn.setAttribute("aria-current", btn.dataset.frStepBtn === s ? "step" : "false");
    }
    if (draft && draft.step !== s) {
      draft.step = s;
      saveDraft();
    }
    if (push && changed) {
      try {
        history.pushState(null, "", `${location.pathname}${location.search}#step-${s}`);
      } catch {
        // ignore restricted history
      }
    }
    if (!move) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    $(".fr-stepper", root)?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
    $("#fr-sheet-title", root)?.focus({ preventScroll: true });
  }

  const stepName = (s) =>
    visibleText($(`.fr-stepper [data-fr-step-btn="${s}"] .fr-stepper-label`, root))
      .replace(/\s*\(\d+\)$/, "")
      .replace(/^\d+\.\s*/, "");

  /** The bar at the bottom: Back, "Step 2 of 5", how many questions are chosen, and the next step by name. */
  function updateBar() {
    const bar = $("[data-cn-bar]", root);
    if (!bar) return;
    const s = Number(root.dataset.frStep || 1);
    const es = root.dataset.frView === "es";
    const count = Number($("[data-fr-checked-count]", root)?.textContent || 0);
    $("[data-cn-bar-back]", bar).hidden = s === 1;
    $("[data-cn-bar-step]", bar).textContent = es ? `Paso ${s} de 5` : `Step ${s} of 5`;
    $("[data-cn-bar-count]", bar).textContent = count
      ? es
        ? `${count} ${count === 1 ? "pregunta elegida" : "preguntas elegidas"}`
        : `${count} ${count === 1 ? "question" : "questions"} chosen`
      : "";
    const next = $("[data-cn-bar-next]", bar);
    next.hidden = s === 5;
    if (s < 5) next.textContent = `${es ? "Siguiente" : "Next"}: ${stepName(s + 1)} →`;
    const ready = $("[data-cn-ready-qs]", root);
    if (ready) ready.hidden = !$('[data-cn-concern][aria-pressed="true"]', root) || !count;
  }

  /** A fold in step 1 that holds saved answers says so, and opens once when the family comes back. */
  function markFolds(open = false) {
    for (const d of $$("[data-cn-opt]", root)) {
      const filled =
        $$("[data-fr-field]", d).some((f) => f.value.trim()) ||
        Boolean($("input[type='checkbox']:checked, .cn-teacher, .cx-scan", d));
      const tag = $("[data-cn-opt-added]", d);
      if (tag) tag.hidden = !filled;
      if (open && filled) d.open = true;
    }
  }

  function showStepOf(s) {
    const out = $("[data-fr-step-of]", root);
    if (!out) return;
    const label = stepName(s);
    out.textContent = root.dataset.frView === "es" ? `Paso ${s} de 5 · ${label}` : `Step ${s} of 5 · ${label}`;
    updateBar();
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
    updateBar();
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

  function updateTalkStudio(studio, topic, promptIndex = 0) {
    if (!studio) return;
    const prompts = TALK_TOPICS[topic] || TALK_TOPICS.notice;
    const prompt = prompts[promptIndex % prompts.length];
    const question = $(`[data-fr-talk-question]`, studio);
    const followup = $(`[data-fr-talk-followup]`, studio);
    const language = root.dataset.frView;
    if (question) question.textContent = language === "es" ? prompt[1] : prompt[0];
    if (followup) followup.textContent = language === "es" ? prompt[3] : prompt[2];
    for (const button of $$(`[data-fr-talk-topic]`, studio)) {
      button.setAttribute("aria-pressed", String(button.dataset.frTalkTopic === topic));
    }
    studio.dataset.frCurrentTopic = topic;
    studio.dataset.frTalkIndex = String(promptIndex % prompts.length);
  }

  for (const studio of $$(`[data-fr-talk-studio]`, root)) {
    const grade = studio.dataset.frTalkStudio;
    const note = $(`[data-fr-talk-note]`, studio);
    if (note) note.value = store.get(`${TALK_NOTE_PREFIX}${grade}`, "");
    updateTalkStudio(studio, "notice", 0);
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
    const scoreSet = new Set(draft.scoreQs || []);
    for (const cb of $$("[data-fr-score-q]", root)) {
      cb.checked = scoreSet.has(cb.dataset.frScoreQ);
    }
    updateCheckedState();
    for (const card of $$("[data-fr-subject].has-checked", root)) setSubjectOpen(card, true);
  }

  function hasLocalStorage() {
    try {
      const key = "lp:conference-storage-check";
      localStorage.setItem(key, "1");
      localStorage.removeItem(key);
      return true;
    } catch {
      return false;
    }
  }

  const localDraftsAvailable = hasLocalStorage();
  function setSaveMessage(enText, esText) {
    const status = $(`[data-fr-save-status]`, root);
    if (!status) return;
    const en = $(".fr-en", status);
    const es = $(".fr-es", status);
    if (en) en.textContent = enText;
    if (es) es.textContent = esText;
  }

  function updateSaveStatus() {
    if (localDraftsAvailable) {
      setSaveMessage("Saved on this device in this browser. Nothing is sent to the site.", "Guardado en este dispositivo y navegador. No se envía al sitio.");
    } else {
      setSaveMessage("Your answers stay on this page while it is open. Your browser is blocking saved drafts.", "Sus respuestas permanecen en esta página mientras esté abierta. Su navegador bloquea los borradores guardados.");
    }
  }

  function visibleText(el) {
    if (!el) return "";
    const clone = el.cloneNode(true);
    if (root.dataset.frView === "en") clone.querySelectorAll(".fr-es").forEach((node) => node.remove());
    if (root.dataset.frView === "es") clone.querySelectorAll(".fr-en").forEach((node) => node.remove());
    return (clone.innerText || clone.textContent || "").replace(/\s+/g, " ").trim();
  }

  function collectConferenceData() {
    const grade = root.dataset.frActiveGrade;
    const details = [];
    const plan = [];
    for (const field of $$('[data-fr-field]', root)) {
      const value = field.value.trim();
      if (!value) continue;
      const key = field.dataset.frField;
      // Scores and grades get their own section (scoreLines), in the reading language.
      if (key.startsWith("iready") || key === "classGrade" || key === "scoreNotes") continue;
      if ((key.startsWith("note-") || key.startsWith("child-")) && !key.startsWith(`note-${grade}-`) && !key.startsWith(`child-${grade}-`)) continue;
      const subject = field.closest(".fr-subj-card");
      const fieldLabel = subject
        ? `${visibleText($("h4", subject))} — ${visibleText($("label", field.parentElement))}`
        : visibleText($(`label[for="${field.id}"]`, root)) || key;
      const item = { label: fieldLabel, value };
      if (key.startsWith("plan") || key === "meetingNotes") plan.push(item);
      else details.push(item);
    }

    const strengthItems = $$('[data-fr-strength]:checked', root).map((input) => ({
      label: visibleText(input.closest(".fr-check-chip")),
      value: "✓",
    }));
    if (strengthItems.length) {
      details.push({ label: "What makes my child shine", value: strengthItems.map((item) => item.label).join("; ") });
    }

    const questionPanel = $(`[data-fr-step-pane="2"] [data-fr-grade-panel="${grade}"]`, root);
    const questions = [];
    for (const input of $$('[data-fr-q]:checked', questionPanel || root)) {
      const label = visibleText($(".fr-q-text", input.closest("label")));
      if (label) questions.push({ label, value: "" });
    }
    for (const subject of $$("[data-fr-subject]", questionPanel || root)) {
      const answer = $("textarea", subject)?.value.trim();
      if (answer) questions.push({ label: `${visibleText($("h4", subject))} — teacher's answer / my notes`, value: answer });
    }

    const talkPanel = $(`[data-fr-step-pane="3"] [data-fr-grade-panel="${grade}"]`, root);
    const talk = [];
    for (const input of $$('[data-fr-talk]:checked', talkPanel || root)) {
      const label = visibleText($(".fr-talk-ask", input.closest("label")));
      if (label) talk.push({ label, value: "✓" });
    }
    const feeling = $("[data-fr-feeling]:checked", talkPanel || root);
    if (feeling) talk.push({ label: "How my child feels about school", value: visibleText(feeling.closest("label")) });

    for (const input of $$('[data-fr-bring]:checked', root)) {
      const label = visibleText(input.closest("label"));
      if (label) plan.push({ label: "What we will bring", value: label });
    }

    const gradeLabel = (GRADE_META[grade] || GRADE_META["k-1"]).short;
    const sectionTitles = root.dataset.frView === "es"
      ? ["Datos de la conferencia y notas familiares", "Preguntas para el maestro", "Conversar con mi hijo(a)", "Notas de la reunión", "Nuestro plan", "Puntajes y calificaciones"]
      : ["Conference details and family notes", "Questions for the teacher", "Talk with my child", "Notes from the meeting", "Our plan", "Scores and grades"];
    return {
      title: root.dataset.frView === "es" ? `Kit para la conferencia — ${gradeLabel}` : `Family–Teacher Conference Kit — ${gradeLabel}`,
      sections: [
        { title: sectionTitles[0], lines: details },
        { title: sectionTitles[5], lines: scoreLines() },
        { title: sectionTitles[1], lines: questions },
        { title: sectionTitles[2], lines: talk },
        { title: sectionTitles[3], lines: meetingLines() },
        { title: sectionTitles[4], lines: plan },
      ],
    };
  }

  function conferenceEmailBody(data) {
    return data.sections
      .filter((section) => section.lines.length)
      .map((section) => `${section.title}\n${section.lines.map((line) => line.value ? `• ${line.label}: ${line.value}` : `• ${line.label}`).join("\n")}`)
      .join("\n\n");
  }

  root.addEventListener("click", async (e) => {
    const openLink = e.target.closest("[data-fr-open]");
    if (openLink) {
      // The link's own #hash scrolls; open the folded topic first so there is something to see.
      openFold(openLink.dataset.frOpen);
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
    if (e.target.closest("[data-fr-both]") && bothBtn) {
      const on = bothBtn.getAttribute("aria-pressed") !== "true";
      bothBtn.setAttribute("aria-pressed", String(on));
      store.set(BOTH_KEY, on);
      setMode(headerView(), false);
      return;
    }
    const subjToggle = e.target.closest("[data-fr-subj-toggle]");
    if (subjToggle) {
      setSubjectOpen(subjToggle.closest("[data-fr-subject]"), subjToggle.getAttribute("aria-expanded") !== "true");
      return;
    }
    const stepBtn = e.target.closest("[data-fr-step-btn]");
    if (stepBtn && isConference) {
      setStep(stepBtn.dataset.frStepBtn);
      return;
    }
    if (isConference && e.target.closest("[data-cn-bar-next], [data-cn-bar-back]")) {
      setStep(Number(root.dataset.frStep || 1) + (e.target.closest("[data-cn-bar-next]") ? 1 : -1));
      return;
    }
    const onlineBtn = e.target.closest("[data-fr-open-online]");
    if (onlineBtn && isConference) {
      e.preventDefault();
      setStep("1");
      $("#fr-sheet-title", root)?.focus({ preventScroll: true });
      return;
    }
    const docxBtn = e.target.closest("[data-fr-export-docx]");
    if (docxBtn && isConference) {
      docxBtn.disabled = true;
      docxBtn.setAttribute("aria-busy", "true");
      setSaveMessage("Preparing your Word file…", "Preparando el archivo de Word…");
      let exportSucceeded = false;
      try {
        const exporter = await import("./conference-docx-export.bundle.js");
        const blob = await exporter.makeConferenceDocx(collectConferenceData());
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `family-conference-${root.dataset.frActiveGrade}-completed.docx`;
        link.className = "visually-hidden";
        document.body.append(link);
        link.click();
        link.remove();
        exportSucceeded = true;
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      } catch (error) {
        console.error("Conference Word export failed", error);
        setSaveMessage("The Word file could not be created. Please try again.", "No se pudo crear el archivo de Word. Inténtelo de nuevo.");
        toast(root.dataset.frView === "es" ? "No se pudo crear el archivo de Word. Inténtelo de nuevo." : "The Word file could not be created. Please try again.");
      } finally {
        docxBtn.disabled = false;
        docxBtn.removeAttribute("aria-busy");
        if (exportSucceeded) {
          setSaveMessage("Your Word file is ready. Your answers remain saved on this device.", "El archivo de Word está listo. Sus respuestas siguen guardadas en este dispositivo.");
        }
      }
      return;
    }
    const emailBtn = e.target.closest("[data-fr-email-submit]");
    if (emailBtn && isConference) {
      const form = emailBtn.closest("[data-fr-email-form]");
      const email = $("#fr-email-self", form);
      if (!email?.reportValidity()) return;
      const data = collectConferenceData();
      const body = summaryText() || conferenceEmailBody(data) || "I am getting ready for a family–teacher conference.";
      window.location.href = `mailto:${encodeURIComponent(email.value.trim())}?subject=${encodeURIComponent(data.title)}&body=${encodeURIComponent(body)}`;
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
    const talkTopic = e.target.closest("[data-fr-talk-topic]");
    if (talkTopic) {
      updateTalkStudio(talkTopic.closest(`[data-fr-talk-studio]`), talkTopic.dataset.frTalkTopic, 0);
      return;
    }
    const anotherTalk = e.target.closest("[data-fr-talk-another]");
    if (anotherTalk) {
      const studio = anotherTalk.closest(`[data-fr-talk-studio]`);
      const topic = studio?.dataset.frCurrentTopic || "notice";
      const current = Number(studio?.dataset.frTalkIndex || 0);
      const count = (TALK_TOPICS[topic] || TALK_TOPICS.notice).length;
      updateTalkStudio(studio, topic, (current + 1) % count);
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
      updateSaveStatus();
      clearNotes();
      setStep("1");
      toast(tr("fr.cleared", "Form cleared on this device."));
    }
  });

  root.addEventListener("input", (e) => {
    const talkNote = e.target.closest("[data-fr-talk-note]");
    if (talkNote) {
      store.set(`${TALK_NOTE_PREFIX}${talkNote.dataset.frTalkNote}`, talkNote.value);
      return;
    }
    if (e.target.closest("[data-fr-msg-var]")) {
      updateMessageTemplates();
      return;
    }
    const field = e.target.closest("[data-fr-field]");
    if (field && isConference) {
      draft.fields[field.dataset.frField] = field.value;
      saveDraft();
      updateCheckedState();
      updateSaveStatus();
    }
  });

  root.addEventListener("keydown", (e) => {
    if (e.target.id !== "fr-email-self" || e.key !== "Enter") return;
    e.preventDefault();
    $("[data-fr-email-submit]", root)?.click();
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
      updateSaveStatus();
      return;
    }
    const qCb = e.target.closest("[data-fr-q]");
    if (qCb) {
      draft.questions = $$("[data-fr-q]:checked", root).map((c) => c.dataset.frQ);
      saveDraft();
      updateCheckedState();
      updateSaveStatus();
      return;
    }
    const tCb = e.target.closest("[data-fr-talk]");
    if (tCb) {
      draft.talk = $$("[data-fr-talk]:checked", root).map((c) => c.dataset.frTalk);
      saveDraft();
      updateCheckedState();
      updateSaveStatus();
      return;
    }
    const fRb = e.target.closest("[data-fr-feeling]");
    if (fRb) {
      draft.feelings[fRb.dataset.frFeeling] = fRb.value;
      saveDraft();
      updateSaveStatus();
      return;
    }
    const scCb = e.target.closest("[data-fr-score-q]");
    if (scCb) {
      draft.scoreQs = $$("[data-fr-score-q]:checked", root).map((c) => c.dataset.frScoreQ);
      saveDraft();
      updateSaveStatus();
      return;
    }
    const bCb = e.target.closest("[data-fr-bring]");
    if (bCb) {
      draft.bring = $$("[data-fr-bring]:checked", root).map((c) => c.dataset.frBring);
      saveDraft();
      updateSaveStatus();
    }
  });

  document.addEventListener("lp:lang", (e) => {
    const lang = e.detail?.lang;
    if (!hasModeBar) setMode(headerView(), false);
    else if (lang === "es" && root.dataset.frView === "en") setMode("es", false);
    else if (lang === "en" && root.dataset.frView === "es") setMode("en", false);
    for (const studio of $$(`[data-fr-talk-studio]`, root)) {
      updateTalkStudio(studio, studio.dataset.frCurrentTopic || "notice", Number(studio.dataset.frTalkIndex || 0));
    }
  });

  const params = new URLSearchParams(location.search);
  const initialGrade =
    normalizeGrade(params.get("grade") || params.get("grades")) ||
    normalizeGrade(store.get(GRADE_KEY, null)) ||
    "k-1";
  const savedMode = store.get(MODE_KEY, null);
  const siteLang = uiLang();
  const labMode = (() => {
    try {
      return (JSON.parse(localStorage.getItem("accessPracticeLab:v1:prefs") || "{}") || {}).lang;
    } catch {
      return "";
    }
  })();
  if (bothBtn) {
    const both = store.get(BOTH_KEY, null);
    bothBtn.setAttribute("aria-pressed", String(both ?? labMode === "bi"));
  }
  const initialMode = hasModeBar
    ? savedMode || (labMode === "bi" ? "bilingual" : siteLang === "es" ? "es" : "en")
    : headerView();

  setGrade(initialGrade, false);
  setMode(initialMode, false);
  if (location.hash) openFold(location.hash.slice(1));
  window.addEventListener("hashchange", () => openFold(location.hash.slice(1)));
  if (isConference) {
    window.addEventListener("popstate", () => {
      // Other in-page links (skip to content) also change the hash; only a step link or a plain URL moves the step.
      if (stepFromHash() || !location.hash) setStep(stepFromHash() || "1", { push: false });
    });
    for (const type of ["input", "change", "click"]) root.addEventListener(type, () => setTimeout(markFolds, 60));
  }
  if (isConference) initConferenceNotes();
  restoreConferenceForm();
  if (isConference) {
    refreshNotes();
    // Come back to the step a link names (#step-3), else the step this family was on.
    setStep(stepFromHash() || draft?.step || "1", { push: false, move: false });
    updateSaveStatus();
    markFolds(true);
  }
}
