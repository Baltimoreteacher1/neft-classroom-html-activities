// Four-Domain Quest studios 1-2: Listen (play, answer, catch words) and Speak (frames + satchel words with a scripted partner).
// Drawn by src/views/four-domains.js; rules live in model.js.
import { feedbackPanelHTML, hintLadderHTML } from "../activity-kit.js";
import { listenPlayerHTML, recorderHTML } from "../components.js";
import * as M from "../four-domains/model.js";
import { renderCharacterSVG } from "../future-language/illustrations.js";
import { isRecording, takesFor } from "../recorder.js";
import { speak } from "../speech.js";
import { characterStatusHTML, stateForReply } from "../ui/character-state.js";
import { html, icon, raw } from "../util.js";
import { nextLink, satchelHTML } from "./shared.js";
import { sceneSVG } from "./art.js";

// ── Listen ──────────────────────────────────────────────────────────────────────
export function listenHTML(ctx, I, quest, state) {
  const L = quest.listen;
  const l = state.listen;
  const ready = M.canAnswerListen(state);
  const opt = L.options.find((o) => o.id === l.pick);
  let fb = "";
  if (opt && l.solved)
    fb = feedbackPanelHTML(I, {
      status: "right",
      why: I.S("That is what the message says.", "Eso es lo que dice el mensaje."),
      next: I.S(
        "Now tap the important words you heard.",
        "Ahora toca las palabras importantes que escuchaste.",
      ),
    });
  else if (opt)
    fb = feedbackPanelHTML(I, {
      status: "notyet",
      why: I.S(...opt.feedback),
      next: I.S("Listen again, then choose.", "Escucha otra vez y luego elige."),
    });
  const lastMiss = l.missed[l.missed.length - 1];
  return html`<div class="fd-grid">
    <div class="fd-main">
      <section class="fd-panel fd-listen" aria-labelledby="fd-l-h">
        <h2 id="fd-l-h">${I.T(`1. Listen: ${L.speaker[0]}`, `1. Escucha: ${L.speaker[1]}`)}</h2>
        <div class="fd-scene-wrap" data-fd-scene>${sceneSVG(I, quest)}</div>
        ${listenPlayerHTML(`fd-${quest.id}`, L.script, { label: I.S("Play the message", "Reproducir el mensaje"), rate: ctx.prefs.rate || 0.9, i18n: I })}
        <p>
          <button
            type="button"
            class="btn btn-secondary"
            data-fd-transcript
            aria-expanded="${l.transcript}"
            aria-controls="fd-transcript"
          >
            ${icon("list")}
            ${l.transcript ? I.T("Hide the words", "Ocultar las palabras") : I.T("No sound? Read the words", "¿Sin sonido? Lee las palabras")}
          </button>
        </p>
        <div id="fd-transcript" class="fd-transcript" ${l.transcript ? "" : raw("hidden")}>
          ${L.script.map((s) => html`<p>${s}</p>`)}
        </div>
      </section>
      <section class="fd-panel" aria-labelledby="fd-q-h">
        <h2 id="fd-q-h">${I.T("2. Answer", "2. Responde")}</h2>
        ${ready ? "" : html`<p class="fd-note" role="note">${I.T("First, play the message or read the words.", "Primero reproduce el mensaje o lee las palabras.")}</p>`}
        <fieldset class="fd-choices">
          <legend>${I.TARGET(...L.question)}</legend>
          ${L.options.map((o) => html`<button type="button" class="btn fd-choice ${o.id === l.pick ? (l.solved ? "is-right" : "is-wrong") : ""}" data-fd-pick="${o.id}" aria-pressed="${o.id === l.pick}" ${!ready || l.solved ? raw("disabled") : ""}>${I.TARGET(o.text, o.es)}</button>`)}
        </fieldset>
        <div class="fd-feedback" tabindex="-1" data-fd-feedback>${fb}</div>
        ${
          l.tries > 0 && !l.solved
            ? hintLadderHTML(
                I,
                L.hints.map((h) => I.S(...h)),
                { id: `fd-hints-${quest.id}-l` },
              )
            : ""
        }
      </section>
      ${l.solved ? catchHTML(I, quest, state, lastMiss) : ""}
      ${l.done ? nextLink(I, quest, "listen") : ""}
    </div>
    <aside class="fd-side">${satchelHTML(I, quest, state)}</aside>
  </div>`;
}

export function catchHTML(I, quest, state, lastMiss) {
  const l = state.listen;
  const need = M.minCatch(quest);
  return html`<section class="fd-panel fd-catch" aria-labelledby="fd-c-h">
    <h2 id="fd-c-h" tabindex="-1">${I.T("3. Catch the important words", "3. Atrapa las palabras importantes")}</h2>
    <p>
      ${I.T(`Tap each word you heard in the message. Catch ${need} or more. Some words were NOT in the message.`, `Toca cada palabra que escuchaste en el mensaje. Atrapa ${need} o más. Algunas palabras NO estaban en el mensaje.`)}
    </p>
    <p class="fd-meter" data-fd-meter>
      ${I.T(`You caught ${l.caught.length}. You need ${need} or more.`, `Atrapaste ${l.caught.length}. Necesitas ${need} o más.`)}
    </p>
    <ul class="fd-catchlist">
      ${quest.listen.catch.map((c) => {
        const caught = l.caught.includes(c.w);
        const missed = l.missed.includes(c.w);
        return html`<li>
          <button
            type="button"
            class="fd-catchbtn ${caught ? "is-caught" : ""} ${missed ? "is-missed" : ""}"
            data-fd-catch="${c.w}"
            aria-pressed="${caught}"
          >
            ${caught ? "✓ " : missed ? "✗ " : ""}${c.w}${missed ? html` <span class="fd-tag">${I.T("not said", "no se dijo")}</span>` : ""}
          </button>
        </li>`;
      })}
    </ul>
    <div class="fd-feedback" data-fd-catchfb>
      ${lastMiss ? html`<p class="fd-note">${I.T(`"${lastMiss}" is not in the message. Listen again, or read the words. Then try another word.`, `"${lastMiss}" no está en el mensaje. Escucha otra vez o lee las palabras. Luego prueba otra palabra.`)}</p>` : ""}
    </div>
  </section>`;
}

// ── Speak ───────────────────────────────────────────────────────────────────────
export function speakHTML(I, quest, state) {
  const S = quest.speak;
  const sp = state.speak;
  const n = Math.min(sp.turn, S.turns.length - 1);
  const turn = S.turns[n];
  const t = sp.turns[n] || {};
  const cards = M.satchel(quest, state);
  const a = t.sends ? M.analyzeTurn(turn, t.text, cards) : null;
  const tier = M.tierOf(state.support);
  const charState = sp.done
    ? "conclude"
    : a
      ? stateForReply(a.quality)
      : n === 0
        ? "greet"
        : "listen";
  const history = S.turns.slice(0, sp.done ? S.turns.length : n).map((p, i) => {
    const pt = sp.turns[i] || {};
    const r = M.partnerReply(p, M.analyzeTurn(p, pt.text, cards));
    return html`<li>
      <p class="fd-b fd-b-them"><strong>${S.partner.name}:</strong> ${I.TARGET(...p.ask)}</p>
      <p class="fd-b fd-b-you"><strong>${I.T("You:", "Tú:")}</strong> ${pt.text}</p>
      <p class="fd-b fd-b-them"><strong>${S.partner.name}:</strong> ${I.T(...r)}</p>
    </li>`;
  });
  const partner = html`<div class="fd-partner" data-fd-partner>
    <div class="fd-partner-art">
      ${renderCharacterSVG(S.partner.name, M.partnerMood(a?.quality ?? null, sp.done), S.partner.accent)}
    </div>
    <div>
      <p class="fd-partner-name"><strong>${S.partner.name}</strong>, ${I.T(...S.partner.role)}</p>
      <p class="fine">${I.T(...S.setting)}</p>
      ${characterStatusHTML(I, S.partner.name, charState)}
    </div>
  </div>`;
  const historyBlock = history.length
    ? html`<ol
        class="fd-history"
        aria-label="${I.S("Your conversation so far", "Tu conversación hasta ahora")}"
      >
        ${history}
      </ol>`
    : "";
  if (sp.done)
    return html`<div class="fd-grid">
      <div class="fd-main">
        ${partner}${historyBlock}
        ${feedbackPanelHTML(I, { status: "right", title: I.S("Conversation finished", "Conversación terminada"), why: I.S(`You answered all ${S.turns.length} questions from ${S.partner.name}.`, `Respondiste las ${S.turns.length} preguntas de ${S.partner.name}.`), next: I.S("Next, read to find evidence.", "Ahora lee para encontrar evidencia.") })}
        ${nextLink(I, quest, "speak")}
      </div>
      <aside class="fd-side">${satchelHTML(I, quest, state)}</aside>
    </div>`;
  const frames =
    tier === "expanding"
      ? ""
      : html`<div
          class="fd-frames"
          role="group"
          aria-label="${I.S("Sentence starters", "Inicios de oración")}"
        >
          <p class="fd-label">${I.T("Choose a sentence starter", "Elige un inicio de oración")}</p>
          ${turn.frames.map((f, i) => html`<button type="button" class="fd-frame" data-fd-frame="${i}">${f.text}</button>`)}
        </div>`;
  const model =
    tier === "starting"
      ? html`<p class="fd-model">
          <span class="fd-label">${I.T("Example answer", "Respuesta de ejemplo")}</span>
          ${I.TARGET(turn.model, turn.modelEs)}
        </p>`
      : tier === "growing"
        ? html`<details class="fd-model" data-fd-model ${t.modelOpened ? raw("open") : ""}>
            <summary>${I.T("Show me an example answer", "Muéstrame una respuesta de ejemplo")}</summary>
            <p>${I.TARGET(turn.model, turn.modelEs)}</p>
          </details>`
        : "";
  return html`<div class="fd-grid">
    <div class="fd-main">
      ${partner}${historyBlock}
      <section class="fd-panel fd-turn" aria-labelledby="fd-t-h">
        <h2 id="fd-t-h">
          ${I.T(`Turn ${n + 1} of ${S.turns.length}`, `Turno ${n + 1} de ${S.turns.length}`)}
        </h2>
        <blockquote class="fd-ask">${I.TARGET(...turn.ask)}</blockquote>
        <button type="button" class="btn small" data-fd-partner-say="${n}">
          ${icon("volume")} ${I.T(`Hear ${S.partner.name}`, `Escuchar a ${S.partner.name}`)}
        </button>
        ${model}${frames}
        <label class="fd-field"
          ><span class="fd-label"
            >${I.T("Your answer (you can change any word)", "Tu respuesta (puedes cambiar cualquier palabra)")}</span
          >
          <textarea class="lp-control" rows="3" data-fd-turn-text="${n}" spellcheck="true">
${t.text || ""}</textarea>
        </label>
        <div class="fd-chiprow" role="group" aria-label="${I.S("Satchel words", "Palabras de la bolsa")}">
          <p class="fine">${I.T("Tap a satchel word to put it in the blank (___).", "Toca una palabra de tu bolsa para ponerla en el espacio (___).")}</p>
          ${cards.map((c) => html`<button type="button" class="fd-chip" data-fd-word="${c.w}" aria-label="${I.S(`Add the word ${c.w}`, `Agregar la palabra ${c.w}`)}">+ ${c.w}</button>`)}
        </div>
        <div class="fd-say-row">
          <button type="button" class="btn btn-secondary" data-fd-hear-mine>
            ${icon("volume")} ${I.T("Hear my sentence", "Escuchar mi oración")}
          </button>
          <button
            type="button"
            class="btn btn-secondary"
            data-fd-aloud="${n}"
            aria-pressed="${t.aloud === true}"
          >
            ${t.aloud ? "✓ " : ""}${I.T("I said it aloud", "Lo dije en voz alta")}
          </button>
        </div>
        <details class="fd-rec" ${isRecording(`fd-${quest.id}-t${n}`) || takesFor(`fd-${quest.id}-t${n}`).length ? raw("open") : ""}>
          <summary>
            ${icon("mic")} ${I.T("Record yourself (optional)", "Grábate (opcional)")}
          </summary>
          ${recorderHTML(`fd-${quest.id}-t${n}`, { recording: isRecording(`fd-${quest.id}-t${n}`), i18n: I })}
        </details>
        <div class="fd-actions">
          <button type="button" class="btn btn-primary" data-fd-send="${n}">
            ${icon("speaking")} ${I.T(`Tell ${S.partner.name}`, `Decírselo a ${S.partner.name}`)}
          </button>
        </div>
        <div class="fd-feedback" tabindex="-1" data-fd-feedback>
          ${a ? replyHTML(I, quest, turn, t, a) : ""}
        </div>
      </section>
    </div>
    <aside class="fd-side">${satchelHTML(I, quest, state)}</aside>
  </div>`;
}

export function replyHTML(I, quest, turn, t, a) {
  const name = quest.speak.partner.name;
  const reply = M.partnerReply(turn, a);
  const last = quest.speak.turns.indexOf(turn) === quest.speak.turns.length - 1;
  const noticed = [...new Set([...a.targets, ...a.fromSatchel])];
  return html`<div class="fd-reply is-q${a.quality}">
    <p class="fd-b fd-b-them"><strong>${name}:</strong> ${I.T(...reply)}</p>
    <p class="fine">
      ${noticed.length ? I.T(`${name} noticed: ${noticed.join(", ")}${a.frame ? " · and your sentence starter" : ""}.`, `${name} notó: ${noticed.join(", ")}${a.frame ? " · y tu inicio de oración" : ""}.`) : I.T("Add a satchel word or a sentence starter. Then tell your partner again.", "Añade una palabra de tu bolsa o un inicio de oración. Luego díselo otra vez a tu compañero.")}
    </p>
    ${M.turnCanMove(t) ? html`<button type="button" class="btn btn-primary" data-fd-next-turn="${quest.speak.turns.indexOf(turn)}">${last ? I.T("Finish the conversation", "Terminar la conversación") : I.T("Next question", "Siguiente pregunta")} ${icon("arrow-right")}</button>` : ""}
  </div>`;
}
