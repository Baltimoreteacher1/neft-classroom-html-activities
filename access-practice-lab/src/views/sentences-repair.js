// Sentence Lab repair task markup (/sentences/repair): the broken sentence, a builder made of radios and selects,
// a typed alternative, the live preview, and the result. State lives in src/views/sentences-revise.js; checking is
// src/lang/craft-sentence-repair.js.
import {
  BUILDER_MARKS,
  BUILDER_WORDS,
  CHECK_LIMIT,
  METHOD,
  assembleRepair,
  checkRepair,
  methodsIn,
} from "../lang/craft-sentence-repair.js";
import { canSpeak } from "../speech.js";
import { html, icon, raw } from "../util.js";
import { MAPS_FOR, connectorMapHTML } from "./sentences-map.js";

export const sayBtn = (I, text) =>
  canSpeak()
    ? html`<button type="button" class="ghost" data-rv-say="${text}">
        ${icon("volume")} ${I.T("Read aloud", "Leer en voz alta")}
      </button>`
    : "";
export const statusHTML = (I, fix) =>
  fix ? html`<p class="cs-next">${icon("arrow-right")} ${I.TO(fix)}</p>` : "";

// ── repair ───────────────────────────────────────────────────────────────────
export function repairBody(I, task, band, level, rui) {
  const solved = rui.result?.ok;
  const built = assembleRepair(task, rui);
  const words = BUILDER_WORDS[band];
  const marks = BUILDER_MARKS[band];
  const markName = {
    ".": I.S("period (.) - two sentences", "punto (.) - dos oraciones"),
    ",": I.S("comma (,)", "coma (,)"),
    ";": I.S("semicolon (;)", "punto y coma (;)"),
    "": I.S("no mark", "ningún signo"),
  };
  const dis = solved ? raw("disabled") : "";
  const radio = (name, value, label, checked) =>
    html`<label class="cs-radio"
      ><input
        type="radio"
        name="${name}"
        value="${value}"
        data-rv-${raw(name)}="${value}"
        ${checked ? raw("checked") : ""}
        ${dis}
      />
      <span>${label}</span></label
    >`;
  const showMap = rui.hint || level === "A";
  return html`<p class="cs-prompt">
      <strong
        >${I.T("Fix this sentence. Choose how to fix it.", "Arregla esta oración. Elige cómo arreglarla.")}</strong
      >
    </p>
    <p class="cs-wrong-s" lang="en">${task.given}</p>
    <p class="fine">${icon("info")} ${I.TO(CHECK_LIMIT)}</p>
    <fieldset class="cs-build" ${dis}>
      <legend>${I.T("Build your new sentence", "Forma tu oración nueva")}</legend>
      <div
        class="cs-build-row"
        role="radiogroup"
        aria-label="${I.S("Which idea comes first?", "¿Qué idea va primero?")}"
      >
        <span class="cs-build-q">${I.T("Which idea comes first?", "¿Qué idea va primero?")}</span>
        ${radio("order", "AB", html`<span lang="en">${task.a}</span>`, rui.order === "AB")}
        ${radio("order", "BA", html`<span lang="en">${task.b}</span>`, rui.order === "BA")}
      </div>
      <label class="cs-build-row"
        ><span class="cs-build-q">${I.T("Joining word", "Palabra que une")}</span>
        <select data-rv-word lang="en">
          <option value="" ${rui.word ? "" : raw("selected")}>${I.S("(none)", "(ninguna)")}</option>
          ${words.map((w) => html`<option value="${w}" ${rui.word === w ? raw("selected") : ""}>${w}</option>`)}
        </select></label
      >
      <div
        class="cs-build-row"
        role="radiogroup"
        aria-label="${I.S("Where does the joining word go?", "¿Dónde va la palabra que une?")}"
      >
        <span class="cs-build-q"
          >${I.T("Where does the joining word go?", "¿Dónde va la palabra que une?")}</span
        >
        ${radio("place", "mid", I.T("between the ideas", "entre las ideas"), rui.place !== "front")}
        ${radio("place", "front", I.T("at the start", "al principio"), rui.place === "front")}
      </div>
      <label class="cs-build-row"
        ><span class="cs-build-q">${I.T("Mark between the ideas", "Signo entre las ideas")}</span>
        <select data-rv-mark>
          ${marks.map((m) => html`<option value="${m}" ${rui.mark === m ? raw("selected") : ""}>${markName[m]}</option>`)}
        </select></label
      >
    </fieldset>
    <p class="cs-preview" aria-live="polite">
      ${I.T("Your sentence:", "Tu oración:")}
      <strong lang="en">${rui.typed.trim() || built}</strong>
    </p>
    <details class="studio-disc" ${rui.typed ? raw("open") : ""}>
      <summary>
        ${icon("writing")} ${I.T("Or type your own sentence", "O escribe tu propia oración")}
      </summary>
      <div class="disc-body">
        <label class="cs-build-row"
          ><span class="fine"
            >${I.T("If you type here, we check your typed sentence. Keep the words from both ideas. Change the punctuation and joining words.", "Si escribes aquí, revisamos la oración que escribiste. Deja las palabras de las dos ideas. Cambia la puntuación y las palabras de unión.")}</span
          >
          <textarea data-rv-text rows="3" lang="en" ${dis}>${rui.typed}</textarea>
        </label>
      </div>
    </details>
    <p class="row-actions no-print">
      <button type="button" class="btn btn-primary" data-rv-check ${dis}>
        ${icon("check")} ${I.T("Check", "Revisar")}
      </button>
      ${sayBtn(I, rui.typed.trim() || built)}
      <button type="button" class="ghost" data-rv-hint aria-expanded="${showMap}">
        ${icon("bulb")}
        ${I.T("Show me how joining words work", "Muéstrame cómo funcionan las palabras que unen")}
      </button>
    </p>
    ${showMap ? html`<div class="cs-map-hint">${(MAPS_FOR[task.rel.split(":")[0]] || []).map((w) => connectorMapHTML(I, w))}</div>` : ""}`;
}

export function repairResult(I, task, rui) {
  const r = rui.result;
  if (!r) return "";
  if (!r.ok) return statusHTML(I, r.fix);
  const methods = methodsIn(task);
  const others = task.accept.filter((t) => checkRepair(task, t).method !== r.method);
  return html`<div class="cs-result">
    <p class="cs-win">
      ${icon("check")} ${I.T("This sentence works:", "Esta oración funciona:")}
      ${I.TO(METHOD[r.method])}.
    </p>
    ${r.note ? html`<p class="fine">${I.TO(r.note)}</p>` : ""}
    ${
      methods.length > 1 || others.length
        ? html`<p>
              ${I.T("There are other ways to fix it. For example:", "Hay otras maneras de arreglarla. Por ejemplo:")}
            </p>
            <ul class="cs-from" lang="en">
              ${others.slice(0, 3).map((t) => html`<li>${t}</li>`)}
            </ul>`
        : ""
    }
  </div>`;
}
