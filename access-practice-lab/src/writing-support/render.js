// Markup for the writing helpers: picture, plan boxes, build-a-sentence, helper panels, checklist, connecting words
// and the finished card. Every string is bilingual through the page's I.T. Events live in events.js.
import { html, icon, raw } from "../util.js";
import { bankKey, bankWordsUsed } from "../lang/analyze.js";
import { wordBank } from "../learning.js";
import { organizerFor } from "./organizers.js";
import { writingPicture } from "./scene-map.js";
import { buildPlan, isInOrder, sentenceOf } from "./sentence-builder.js";
import { wsState } from "./state.js";
import { SENSES, exampleFor, hintLadder, wordCards } from "./support-data.js";
import { CHECKS, checklist, connectorCounts, markConnectors } from "./text-marks.js";

const TOOLS = [
  ["starters", "Starters", "Inicios", "bulb"],
  ["words", "Words", "Palabras", "words"],
  ["example", "Example", "Ejemplo", "text-size"],
  ["stuck", "Stuck?", "¿Atascado?", "help"],
  ["detail", "More detail", "Más detalle", "sparkle"],
];

/** A picture for a task that has none of its own (tasks with a picture show it through media.js). */
export function writingSceneHTML(a, I) {
  const pic = writingPicture(a, I.spanish ? "es" : "en");
  if (!pic) return "";
  return html`<figure class="wsp-scene" data-scene="${pic.id}">${raw(pic.svg)}</figure>`;
}

function organizerHTML(a, I, record) {
  const org = organizerFor(a);
  const values = record.organizer?.[a.id] || {};
  return html`<p class="wsp-lead">${I.T(org.title.en, org.title.es)}. ${I.T("Write a few words in each box.", "Escribe unas palabras en cada cuadro.")}</p>
    <div class="wsp-boxes" data-organizer="${org.id}">
      ${org.boxes.map(
        (b, i) => html`<div class="wsp-box">
          <label for="wsorg-${a.id}-${b.key}"><span class="wsp-num" aria-hidden="true">${i + 1}</span> ${I.T(b.label.en, b.label.es)}</label>
          <p class="wsp-hint" id="wsorg-h-${a.id}-${b.key}">${I.T(b.hint.en, b.hint.es)}</p>
          <textarea id="wsorg-${a.id}-${b.key}" rows="1" data-ws-org="${b.key}" aria-describedby="wsorg-h-${a.id}-${b.key}" data-nsr-ignore>${values[b.key] || ""}</textarea>
        </div>`,
      )}
    </div>
    <button type="button" class="btn small" data-ws-org-use>${I.T("Add my plan to my writing", "Agregar mi plan a mi escritura")}</button>`;
}

/** The build-a-sentence widget body; events re-render only this part. */
export function buildInnerHTML(a, I, plan) {
  const ids = wsState.built.get(a.id) || [];
  const byId = new Map(plan.chips.map((c) => [c.id, c]));
  const done = isInOrder(plan, ids);
  const full = ids.length === plan.chips.length;
  return html`<div class="wsp-line" aria-label="${I.S("My sentence", "Mi oración")}">
      ${ids.length ? ids.map((id) => html`<button type="button" class="wsp-chip is-placed" data-ws-chip-back="${id}" aria-label="${I.S("Take back", "Quitar")}: ${byId.get(id).text}">${byId.get(id).text}</button>`) : html`<span class="wsp-empty">${I.T("Tap the words below.", "Toca las palabras de abajo.")}</span>`}
    </div>
    <ul class="wsp-pool" aria-label="${I.S("Words to use", "Palabras para usar")}">
      ${plan.chips.filter((c) => !ids.includes(c.id)).map((c) => html`<li><button type="button" class="wsp-chip" data-ws-chip="${c.id}">${c.text}</button></li>`)}
    </ul>
    <p class="wsp-status" role="status">${done ? html`<span class="wsp-star-sm" aria-hidden="true">⭐</span> ${I.T("You built the sentence. Listen to it.", "Armaste la oración. Escúchala.")}` : full ? I.T("Try another order. Tap a word to take it back.", "Prueba otro orden. Toca una palabra para quitarla.") : ""}</p>
    <div class="row-actions">
      <button type="button" class="btn small" data-ws-undo ${ids.length ? "" : raw("disabled")}>${I.T("Undo", "Deshacer")}</button>
      <button type="button" class="btn small" data-ws-clear ${ids.length ? "" : raw("disabled")}>${I.T("Start over", "Empezar de nuevo")}</button>
      ${done ? html`<button type="button" class="btn small btn-primary" data-ws-use-sentence>${I.T("Add it to my writing", "Agregar a mi escritura")}</button>
        <button type="button" class="ghost small" data-say="${sentenceOf(plan, ids)}">${icon("volume")} ${I.T("Hear it", "Escucharla")}</button>` : ""}
    </div>`;
}

export function planFor(a, level) {
  return buildPlan(a, level);
}

function buildHTML(a, I, level) {
  const plan = buildPlan(a, level);
  if (!plan) return "";
  return html`<details class="wsp-card" data-ws-card="build">
    <summary>${I.T("Warm up: build a sentence", "Calentamiento: arma una oración")}</summary>
    <p class="wsp-lead">${I.T("Put the words in order to make one sentence. Then write your own.", "Ordena las palabras para formar una oración. Luego escribe la tuya.")}</p>
    <div data-ws-build>${buildInnerHTML(a, I, plan)}</div>
  </details>`;
}

const WORDS_SHOWN = 8;

function wordPanel(a, I, text = "") {
  const used = new Set(bankWordsUsed(text, wordBank(a)).map(bankKey));
  const cards = wordCards(a);
  if (!cards.length) return html`<p class="fine">${I.T("This task has no word list.", "Esta tarea no tiene lista de palabras.")}</p>`;
  return html`<ul class="wsp-words">${cards.map(
    (w, i) => html`<li class="wsp-word${used.has(w.word) ? " is-used" : ""}" data-word="${w.word}" ${i < WORDS_SHOWN ? "" : raw("hidden data-ws-extra")}>
      <span class="wsp-emoji${w.emoji ? "" : " is-letter"}" aria-hidden="true">${w.emoji || w.letter}</span>
      <span class="wsp-word-body">
        <button type="button" class="wsp-word-btn" data-ws-insert="${w.word}" lang="en">${w.word}</button>
        <span class="wsp-def">${I.T(w.def, w.defEs)}</span>
        ${w.es ? html`<span class="wsp-es" lang="es">${w.es}</span>` : ""}
        ${w.cognate ? html`<span class="wsp-flag">${I.T("Looks like English", "Se parece al inglés")}</span>` : ""}
      </span>
      <button type="button" class="ghost small wsp-hear" data-say="${w.word}" aria-label="${I.S("Hear", "Escuchar")}: ${w.word}">${icon("volume")}</button>
    </li>`,
  )}</ul>
  ${cards.length > WORDS_SHOWN ? html`<button type="button" class="btn small" data-ws-more aria-expanded="false">${I.T("Show more words", "Mostrar más palabras")} (${cards.length - WORDS_SHOWN})</button>` : ""}`;
}

function stuckPanel(a, I, org) {
  const ladder = hintLadder(a, org);
  const shown = Math.min(wsState.hints.get(a.id) || 0, ladder.length);
  return html`<ol class="wsp-ladder">${ladder.slice(0, shown).map((h) => html`<li>${I.T(h.en, h.es || h.en)}</li>`)}</ol>
    ${shown < ladder.length ? html`<button type="button" class="btn small" data-ws-hint>${shown ? I.T("Another hint", "Otra pista") : I.T("Give me a hint", "Dame una pista")} (${shown + 1} / ${ladder.length})</button>` : html`<p class="fine">${I.T("That is every hint. Ask a friend or your teacher.", "Esas son todas las pistas. Pregunta a un compañero o a tu docente.")}</p>`}`;
}

function detailPanel(I) {
  return html`<p class="wsp-lead">${I.T("Look at the picture again. What else can you tell?", "Mira la imagen otra vez. ¿Qué más puedes decir?")}</p>
    <ul class="wsp-senses">${SENSES.map((s) => html`<li><button type="button" class="btn small" data-ws-insert="${s.frame}"><span aria-hidden="true">${s.emoji}</span> ${I.T(s.en, s.es)}: <span lang="en">${s.frame}</span></button></li>`)}</ul>`;
}

export function panelBody(name, a, I, org, level, text = "") {
  if (name === "starters") return html`<ul class="wsp-starters">${(a.frames || []).map((f) => html`<li><button type="button" class="btn small" data-ws-insert="${f}" lang="en">${f}</button></li>`)}</ul>`;
  if (name === "words") return wordPanel(a, I, text);
  if (name === "example") {
    const model = exampleFor(a, level);
    return model ? html`<details class="wsp-example"><summary>${I.T("Show an example answer", "Mostrar una respuesta de ejemplo")}</summary><blockquote lang="en">${model}</blockquote><p class="fine">${I.T("Use it to get ideas. Write your own words.", "Úsala para tener ideas. Escribe con tus propias palabras.")}</p></details>` : html`<p class="fine">${I.T("This task has no example.", "Esta tarea no tiene ejemplo.")}</p>`;
  }
  if (name === "stuck") return stuckPanel(a, I, org);
  return detailPanel(I);
}

/** Plan, warm-up and helper panels for "Learn with help". Replaces the old "Writing starters" fold. */
export function writingSupportHTML({ a, I, level, record, text, bank }) {
  const org = organizerFor(a);
  const open = wsState.tool.get(a.id) || "";
  const tools = TOOLS.filter(([n]) => n !== "starters" || (a.frames || []).length);
  return html`<section class="wsp" aria-labelledby="wsp-h-${a.id}">
    <h3 id="wsp-h-${a.id}" class="wsp-h">${I.T("Plan and write with help", "Planifica y escribe con ayuda")}</h3>
    <details class="wsp-card" data-ws-card="plan" ${text.trim() ? "" : raw("open")}><summary>${I.T("Plan: fill the boxes", "Plan: llena los cuadros")}</summary>${organizerHTML(a, I, record)}</details>
    ${buildHTML(a, I, level)}
    <div class="wsp-tools" role="group" aria-label="${I.S("Writing helpers", "Ayudas para escribir")}">
      ${tools.map(([n, en, es, ic]) => html`<button type="button" class="wsp-tool" data-ws-tool="${n}" aria-expanded="${String(open === n)}" aria-controls="wsp-p-${a.id}-${n}">${icon(ic)} ${I.T(en, es)}</button>`)}
    </div>
    ${tools.map(([n]) => html`<div class="wsp-panel" id="wsp-p-${a.id}-${n}" data-ws-panel="${n}" ${n === "stuck" ? raw('aria-live="polite"') : ""} ${open === n ? "" : raw("hidden")}>${panelBody(n, a, I, org, level, text)}</div>`)}
  </section>`;
}

export function checklistInnerHTML(I, text) {
  const met = checklist(text);
  return CHECKS.map((c) => html`<li class="${met[c.id] ? "is-met" : ""}"><span class="wsp-tick" aria-hidden="true">${met[c.id] ? icon("check") : ""}</span><span class="visually-hidden">${met[c.id] ? I.S("Done:", "Hecho:") : I.S("Not yet:", "Todavía no:")} </span>${I.T(c.en, c.es)}</li>`);
}

/** The words the learner used to connect ideas, as real text: each is wrapped in <mark> and named in a list. */
export function marksInnerHTML(I, text) {
  if (!text.trim()) return html`<p class="fine">${I.T("Write something first.", "Primero escribe algo.")}</p>`;
  const counts = connectorCounts(text);
  return html`<p class="wsp-marked" lang="en">${markConnectors(text).map((s) => (s.word ? html`<mark class="wsp-conn">${s.text}</mark>` : s.text))}</p>
    <p class="fine">${counts.length ? html`${I.T("Connecting words you used:", "Palabras de conexión que usaste:")} ${counts.map((c) => `${c.word} (${c.n})`).join(", ")}.` : I.T("No connecting words yet. Try because, and or but.", "Todavía no hay palabras de conexión. Prueba because, and o but.")}</p>`;
}

/** Checklist and the connecting-words check, shown under the word counter. */
export function writingCheckHTML({ a, I, text, supported }) {
  return html`<section class="wsp-check" aria-labelledby="wsp-c-${a.id}">
    <h3 id="wsp-c-${a.id}" class="wsp-h">${I.T("Check my writing myself", "Reviso mi escritura yo mismo")}</h3>
    ${supported ? html`<ul class="wsp-checklist" data-ws-checklist>${checklistInnerHTML(I, text)}</ul>` : ""}
    <button type="button" class="btn small" data-ws-marks aria-expanded="${String(wsState.marks.has(a.id))}" aria-controls="wsp-m-${a.id}">${I.T("Show my connecting words", "Mostrar mis palabras de conexión")}</button>
    <div id="wsp-m-${a.id}" data-ws-marks-out ${wsState.marks.has(a.id) ? "" : raw("hidden")}>${wsState.marks.has(a.id) ? marksInnerHTML(I, text) : ""}</div>
  </section>`;
}

/** The calm card after the learner saves reviewed writing: a star kept on this device, no score. */
export function finishedCardHTML({ a, I }) {
  return html`<section class="wsp-finished" aria-labelledby="wsp-f-${a.id}">
    <span class="wsp-star" aria-hidden="true">⭐</span>
    <div>
      <h3 id="wsp-f-${a.id}">${I.T("You finished your writing.", "Terminaste tu escritura.")}</h3>
      <p>${I.T("A star is saved on this device. You can keep a copy.", "Se guardó una estrella en este dispositivo. Puedes guardar una copia.")}</p>
      <div class="row-actions">
        <button type="button" class="btn small" data-ws-download>${icon("download")} ${I.T("Download my writing", "Descargar mi escritura")}</button>
        <button type="button" class="btn small" data-ws-print>${icon("print")} ${I.T("Print my writing", "Imprimir mi escritura")}</button>
      </div>
    </div>
  </section>`;
}
