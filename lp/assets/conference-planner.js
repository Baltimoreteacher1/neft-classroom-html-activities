// A meeting desk built from the questions and plan already selected in the Conference Kit.
// No network, messaging, account, student records, or automatic calendar actions.
import { escapeHtml, store } from "./lib.js";

const CONFIG = Object.freeze({ key: "family-conference-meeting-v1", maxText: 1600 });
function init() {
  const root = document.querySelector('[data-fr-page="conference"]');
  const desk = root?.querySelector("[data-conference-desk]");
  if (!desk || desk.dataset.ready) return;
  desk.dataset.ready = "true";
  let saved = store.get(CONFIG.key, {});
  if (!saved || typeof saved !== "object" || Array.isArray(saved)) saved = {};
  let phase = "prepare";
  const grade = () => root.dataset.frActiveGrade || "k-1";
  const mode = () => root.dataset.frView || "en";
  const text = (en, es) => mode() === "es" ? es : mode() === "bilingual" ? `${en} / ${es}` : en;
  const pair = (en, es) => `<span class="fr-bi"><span class="fr-en" lang="en">${escapeHtml(en)}</span><span class="fr-es" lang="es">${escapeHtml(es)}</span></span>`;
  const state = () => {
    const g = grade();
    const old = saved[g];
    if (!old || typeof old !== "object" || Array.isArray(old)) saved[g] = {};
    const value = saved[g];
    value.order = Array.isArray(value.order) ? value.order.filter((id) => typeof id === "string") : [];
    value.answers = value.answers && typeof value.answers === "object" && !Array.isArray(value.answers) ? value.answers : {};
    value.reflection = typeof value.reflection === "string" ? value.reflection.slice(0, CONFIG.maxText) : "";
    return value;
  };
  const announce = (en, es) => { desk.querySelector("[data-cd-status]").textContent = text(en, es); };
  function save() {
    store.set(CONFIG.key, saved);
    try {
      if (localStorage.getItem(`lp:${CONFIG.key}`) !== JSON.stringify(saved)) throw new Error("not persisted");
      announce("Saved on this device.", "Guardado en este dispositivo.");
    } catch {
      announce("Storage is unavailable. Download your plan before leaving this page.", "El almacenamiento no está disponible. Descargue su plan antes de salir.");
    }
  }
  const field = (key) => root.querySelector(`[data-fr-field="${key}"]`)?.value.trim() || "";
  const questions = () => [...root.querySelectorAll(`[data-fr-step-pane="2"] [data-fr-grade-panel="${grade()}"] [data-fr-q]:checked`)].map((cb) => ({
    id: cb.dataset.frQ,
    en: cb.parentElement.querySelector(".fr-en")?.textContent.trim() || "",
    es: cb.parentElement.querySelector(".fr-es")?.textContent.trim() || "",
  }));
  function orderedQuestions() {
    const available = questions();
    const local = state();
    const ids = available.map((q) => q.id);
    local.order = [...new Set([...local.order.filter((id) => ids.includes(id)), ...ids])];
    return local.order.map((id) => available.find((q) => q.id === id));
  }
  function renderAgenda() {
    const list = desk.querySelector("[data-cd-agenda]");
    list.setAttribute("aria-label", text("My conference agenda", "Mi agenda para la conferencia"));
    desk.querySelector(".cd-phase-buttons").setAttribute("aria-label", text("Conference companion view", "Vista del acompañante para la conferencia"));
    const items = orderedQuestions();
    const local = state();
    list.innerHTML = items.length ? items.map((q, index) => `<li class="cd-agenda-item"><div class="cd-agenda-top"><span class="cd-agenda-number" aria-hidden="true">${index + 1}</span><h4>${pair(q.en, q.es)}</h4></div><div class="cd-agenda-tools no-print"><button type="button" data-cd-move="${escapeHtml(q.id)}" data-direction="up" ${index === 0 ? "disabled" : ""} aria-label="${escapeHtml(text(`Move question ${index + 1} up`, `Subir la pregunta ${index + 1}`))}">${pair("Move up", "Subir")}</button><button type="button" data-cd-move="${escapeHtml(q.id)}" data-direction="down" ${index === items.length - 1 ? "disabled" : ""} aria-label="${escapeHtml(text(`Move question ${index + 1} down`, `Bajar la pregunta ${index + 1}`))}">${pair("Move down", "Bajar")}</button></div><label for="cd-answer-${index}">${pair("What we heard / next question", "Lo que escuchamos / próxima pregunta")}</label><textarea id="cd-answer-${index}" data-cd-answer="${escapeHtml(q.id)}" rows="2" maxlength="${CONFIG.maxText}">${escapeHtml(local.answers[q.id] || "")}</textarea></li>`).join("") : `<li class="cd-empty">${pair("Choose your questions in step 2. They will appear here, ready for the meeting.", "Elija sus preguntas en el paso 2. Aparecerán aquí, listas para la reunión.")}</li>`;
    desk.querySelector("[data-cd-question-count]").textContent = String(items.length);
    desk.querySelector("[data-cd-strength-count]").textContent = String(root.querySelectorAll("[data-fr-strength]:checked").length);
  }
  function renderPlan() {
    const values = [
      ["planSchool", "The school will", "La escuela hará"],
      ["planHome", "At home, we will try", "En casa, probaremos"],
      ["planContact", "How we will keep in touch", "Cómo nos comunicaremos"],
      ["planFollowup", "We will check in", "Haremos seguimiento"],
    ];
    desk.querySelector("[data-cd-plan]").innerHTML = values.map(([key, en, es]) => `<div><dt>${pair(en, es)}</dt><dd>${field(key) ? escapeHtml(field(key)) : pair("Add this together in step 4.", "Añadan esto juntos en el paso 4.")}</dd></div>`).join("");
    const ready = values.filter(([key]) => field(key)).length;
    desk.querySelector("[data-cd-plan-count]").textContent = `${ready}/4`;
    desk.querySelector("[data-cd-followup-text]").textContent = followupMessage();
    desk.querySelector("[data-cd-reflection]").value = state().reflection;
  }
  function followupMessage() {
    const lines = [text("Thank you for meeting with me.", "Gracias por reunirse conmigo.")];
    if (field("planHome")) lines.push(text("At home, we will try: ", "En casa, probaremos: ") + field("planHome"));
    if (field("planSchool")) lines.push(text("The school plan is: ", "El plan de la escuela es: ") + field("planSchool"));
    if (field("planFollowup")) lines.push(text("We agreed to check in: ", "Acordamos hacer seguimiento: ") + field("planFollowup"));
    lines.push(text("Please let me know if I missed anything.", "Por favor, avíseme si me faltó algo."));
    return lines.join("\n\n");
  }
  function setPhase(next, moveFocus = false) {
    phase = ["prepare", "meeting", "followup"].includes(next) ? next : "prepare";
    desk.dataset.cdPhase = phase;
    for (const b of desk.querySelectorAll("[data-cd-phase]")) b.setAttribute("aria-pressed", String(b.dataset.cdPhase === phase));
    for (const panel of desk.querySelectorAll("[data-cd-panel]")) panel.hidden = panel.dataset.cdPanel !== phase;
    if (moveFocus) desk.querySelector(`[data-cd-panel="${phase}"] h3`)?.focus({ preventScroll: true });
  }
  const exportText = () => {
    const lines = [text("My family conference plan", "Mi plan para la conferencia familiar"), text(`Grade group: ${grade()}`, `Grados: ${grade()}`), ""];
    if (field("topGoal")) lines.push(text("My main question", "Mi pregunta principal"), field("topGoal"), "");
    for (const [i, q] of orderedQuestions().entries()) lines.push(`${i + 1}. ${text(q.en, q.es)}`, state().answers[q.id] || text("Notes: ", "Notas: "), "");
    const strengths = [...root.querySelectorAll("[data-fr-strength]:checked")].map((cb) => cb.parentElement.querySelector(mode() === "es" ? ".fr-es" : ".fr-en")?.textContent.trim()).filter(Boolean);
    if (strengths.length) lines.push(text("Strengths we shared: ", "Fortalezas que compartimos: ") + strengths.join(", "), "");
    for (const [key, en, es] of [["planSchool", "The school will", "La escuela hará"], ["planHome", "At home, we will try", "En casa, probaremos"], ["planContact", "How we will keep in touch", "Cómo nos comunicaremos"], ["planFollowup", "We will check in", "Haremos seguimiento"]]) {
      lines.push(text(en, es), field(key) || text("To be agreed together", "Por acordar juntos"), "");
    }
    lines.push(text("Follow-up message", "Mensaje de seguimiento"), followupMessage(), "", text("After our follow-up", "Después del seguimiento"), state().reflection);
    return lines.join("\n");
  };
  root.addEventListener("change", (event) => {
    if (event.target.matches("[data-fr-q], [data-fr-strength]")) renderAgenda();
  });
  root.addEventListener("input", (event) => {
    if (event.target.matches("[data-fr-field]")) renderPlan();
  });
  root.addEventListener("click", (event) => {
    if (event.target.closest("[data-fr-clear]")) {
      saved = {}; store.remove(CONFIG.key); renderAgenda(); renderPlan();
    }
  });
  desk.addEventListener("input", (event) => {
    if (event.target.matches("[data-cd-answer]")) { state().answers[event.target.dataset.cdAnswer] = event.target.value.slice(0, CONFIG.maxText); save(); }
    if (event.target.matches("[data-cd-reflection]")) { state().reflection = event.target.value.slice(0, CONFIG.maxText); save(); }
  });
  desk.addEventListener("click", async (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.hasAttribute("data-cd-phase")) { setPhase(button.dataset.cdPhase, true); return; }
    if (button.hasAttribute("data-cd-move")) {
      const order = state().order;
      const from = order.indexOf(button.dataset.cdMove);
      const to = from + (button.dataset.direction === "up" ? -1 : 1);
      if (to < 0 || to >= order.length) return;
      [order[from], order[to]] = [order[to], order[from]];
      save(); renderAgenda();
      const row = [...desk.querySelectorAll(".cd-agenda-item")].find((item) => item.querySelector("[data-cd-answer]")?.dataset.cdAnswer === button.dataset.cdMove);
      (row?.querySelector(`[data-cd-move][data-direction="${button.dataset.direction}"]:not(:disabled)`) || row?.querySelector("[data-cd-move]:not(:disabled)") || row?.querySelector("textarea"))?.focus({ preventScroll: true });
      return;
    }
    if (button.hasAttribute("data-cd-copy")) {
      try { await navigator.clipboard.writeText(followupMessage()); announce("Message copied. You choose whether and where to send it.", "Mensaje copiado. Usted decide si lo envía y adónde."); }
      catch { announce("Copy is unavailable. Select the message text or download your plan.", "No se puede copiar. Seleccione el texto del mensaje o descargue su plan."); }
      return;
    }
    if (button.hasAttribute("data-cd-download")) {
      const url = URL.createObjectURL(new Blob([exportText()], { type: "text/plain;charset=utf-8" }));
      const a = document.createElement("a"); a.href = url; a.download = "family-conference-plan.txt"; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
      announce("Your plan was downloaded.", "Su plan se ha descargado.");
    }
    if (button.hasAttribute("data-cd-print")) { document.body.classList.add("cd-print-desk"); window.print(); }
  });
  window.addEventListener("afterprint", () => document.body.classList.remove("cd-print-desk"));
  new MutationObserver(() => { renderAgenda(); renderPlan(); setPhase(phase); }).observe(root, { attributes: true, attributeFilter: ["data-fr-active-grade", "data-fr-view"] });
  renderAgenda(); renderPlan(); setPhase(phase);
}
window.addEventListener("DOMContentLoaded", init, { once: true });
if (document.readyState === "complete") init();
