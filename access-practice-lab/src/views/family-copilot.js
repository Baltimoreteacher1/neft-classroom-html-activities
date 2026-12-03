// A shared prompt for a student and family member, with English practice and Spanish conversation questions.

import { i18nFor } from "../i18n.js";
import { speak, stop as stopSpeech } from "../speech.js";
import { announce, html, icon, safeJson, storage } from "../util.js";

export const FAMILY_STAMPS_KEY = "accessPracticeLab:v1:familyCoPilotStamps";

let copilotOpen = false;
let stamped = false;

export function familyCoPilotHTML(ctx) {
  const I = i18nFor(ctx);
  return html`<section class="panel no-print family-conversation" aria-labelledby="fcTitle">
    <div class="family-conversation-head">
      <div>
        <h2 id="fcTitle">${I.T("Talk about an English prompt at home", "Conversen en casa sobre una pregunta en inglés")}</h2> <!-- ES-REVIEW -->
        <p>${I.T("The student practices in English. A family member can use the Spanish questions to talk it through.", "El estudiante practica en inglés. Un familiar puede usar las preguntas en español para conversar sobre la actividad.")}</p> <!-- ES-REVIEW -->
      </div>
      <button type="button" class="btn btn-primary small" data-fc-toggle aria-expanded="${copilotOpen}">
        ${copilotOpen ? I.T("Hide the questions", "Ocultar las preguntas") : I.T("Show the questions", "Mostrar las preguntas")} <!-- ES-REVIEW -->
      </button>
    </div>

    ${copilotOpen ? html`<div id="familyConversationPrompts" class="family-conversation-prompts">
      <div class="card" lang="en">
        <h3>Try this prompt</h3>
        <p>Describe one change you observed in nature or your community, and explain why it happened using <strong>because</strong>.</p>
        <button type="button" class="btn small" data-fc-say="Describe one change you observed and explain why it happened using because.">${icon("volume")} Hear the prompt</button>
      </div>
      <div class="card" lang="es">
        <h3>Para la familia</h3> <!-- ES-REVIEW -->
        <p>Su estudiante está practicando cómo explicar causas y efectos en inglés usando la palabra <em lang="en">because</em> (porque).</p> <!-- ES-REVIEW -->
        <p><strong>Preguntas para conversar:</strong></p> <!-- ES-REVIEW -->
        <ul>
          <li>¿Qué cambio notaste hoy?</li>
          <li>¿Por qué crees que ocurrió ese cambio?</li>
          <li>¿Qué palabra nueva usaste?</li>
        </ul>
        <button type="button" class="btn btn-primary small" data-fc-stamp>${icon("star")} <span lang="en">Mark this conversation done</span> / <span lang="es">Marcar la conversación como terminada</span></button> <!-- ES-REVIEW -->
        ${stamped ? html`<p class="is-item-fb is-ok" role="status"><span lang="en">Conversation saved on this device.</span> <span lang="es">Conversación guardada en este dispositivo.</span></p>` : ""}
      </div>
    </div>` : ""}
  </section>`;
}

export function onFamilyCoPilotClick(e, ctx) {
  if (e.target.closest("[data-fc-toggle]")) {
    copilotOpen = !copilotOpen;
    ctx.rerender();
    return true;
  }
  const say = e.target.closest("[data-fc-say]");
  if (say) {
    stopSpeech();
    speak(say.dataset.fcSay, { rate: 0.9 });
    return true;
  }
  if (e.target.closest("[data-fc-stamp]")) {
    const stamps = safeJson(storage.get(FAMILY_STAMPS_KEY), []) || [];
    stamps.push({ at: Date.now(), label: "Family conversation" });
    storage.set(FAMILY_STAMPS_KEY, JSON.stringify(stamps.slice(-30)));
    stamped = true;
    announce(i18nFor(ctx).S("Conversation saved on this device.", "Conversación guardada en este dispositivo."));
    ctx.rerender();
    return true;
  }
  return false;
}
