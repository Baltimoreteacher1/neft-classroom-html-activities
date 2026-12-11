import { html, icon } from "../util.js";
import { evidencePlate } from "./evidence-plates.js";
import { evidencePrompts } from "./evidence-prompts.js";

// Practice state lives only in this tab, apart from drafts, scoring and passports.
const choices = new Map();
const opened = new Set();
const moves = {
  Inform: ["Tell someone that detail in your own words.", "Cuenta ese detalle con tus propias palabras."],
  Explain: ["Use that detail to explain how or why it happened.", "Usa ese detalle para explicar cómo o por qué sucedió."],
  Argue: ["Use that detail to give a reason for your choice.", "Usa ese detalle para dar una razón que apoye tu elección."],
  Narrate: ["Tell that part of the story. What happens next?", "Cuenta esa parte de la historia. ¿Qué sucede después?"],
};

export function evidenceCheckHTML(m, I) {
  const entry = evidencePrompts[m.id];
  if (!entry) return "";
  const [answer, question, pregunta, hint, pista] = entry;
  const selected = choices.get(m.id);
  const practice = m.vocabulary.map((word) => word.example);
  const message = selected === undefined ? "" : selected === answer ? "match" : "retry";
  return html`<details class="fl-evidence" data-evidence-id="${m.id}"${opened.has(m.id) ? " open" : ""}>
    <summary>${icon("reading")} ${I.T("Find the clue", "Encuentra la pista")}</summary>
    <div class="fl-evidence-body">
      ${evidencePlate(m, I)}
      <fieldset><legend>${I.T(question, pregunta)}</legend>
        <button type="button" class="fl-mini-btn fl-evidence-listen" data-fl-speak="${[question, ...practice.map((s) => s.en)].join(" ")}">${icon("volume")} ${I.T("Hear the choices in English", "Escuchar las opciones en inglés")}</button>
        ${practice.map((s, i) => html`<label class="fl-evidence-option">
          <input type="radio" name="fl-evidence-${m.id}" value="${i}"${selected === i ? " checked" : ""}/>
          <span>${I.TARGET ? I.TARGET(s.en, s.es) : I.T(s.en, s.es)}</span></label>`)}
      </fieldset>
      <div class="fl-evidence-feedback" role="status" aria-live="polite" aria-atomic="true">
        <p data-evidence-result="retry"${message === "retry" ? "" : " hidden"}>${I.T("Try another line.", "Prueba con otra frase.")} ${I.T(hint, pista)}</p>
        <p data-evidence-result="match"${message === "match" ? "" : " hidden"}><strong>${I.T("That detail fits.", "Ese detalle responde a la pregunta.")}</strong> ${I.T(...moves[m.keyLanguageUse])}</p>
      </div>
    </div></details>`;
}

export function bindEvidenceCheck() {
  if (typeof document === "undefined" || bindEvidenceCheck.bound) return;
  bindEvidenceCheck.bound = true;
  document.addEventListener("toggle", (event) => {
    const id = event.target.dataset?.evidenceId;
    if (!id || !event.target.isConnected) return;
    if (event.target.open) opened.add(id);
    else opened.delete(id);
  }, true);
  document.addEventListener("change", (event) => {
    const card = event.target.closest?.("[data-evidence-id]");
    if (!card || !event.target.matches('input[type="radio"]')) return;
    const id = card.dataset.evidenceId;
    const picked = Number(event.target.value);
    choices.set(id, picked);
    const result = picked === evidencePrompts[id][0] ? "match" : "retry";
    for (const note of card.querySelectorAll("[data-evidence-result]")) note.hidden = note.dataset.evidenceResult !== result;
  });
}
