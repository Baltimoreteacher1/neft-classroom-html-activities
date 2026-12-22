// Topic Studio form, preview and keep-and-share markup. view.js owns state and events; it binds the current i18n,
// state and helpers here once per render (bindUi) so these builders stay plain functions.
import { html, icon } from "../util.js";
import { BANDS, KLUS, MAX_WORDS, SAMPLES, SUBJECT_IDS } from "./model.js";
import { lessonHTML, sourcesHTML } from "./parts.js";
import { studentHTML } from "./student.js";

let I;
let state;
let subjectName;
let ready;
let shareUrl;
let readStore;
let hrefFor;
let kindLabel;
let unitHref;

/** Bind the view's i18n, state and helpers. */
export function bindUi(v) {
  ({ I, state, subjectName, ready, shareUrl, readStore, hrefFor, kindLabel, unitHref } = v);
}

// ── markup ────────────────────────────────────────────────────────────────────
export function matchHTML(lesson) {
  if (!state.input.topic)
    return I.T(
      "Type a topic to see what we have for it.",
      "Escriba un tema para ver lo que tenemos.",
    );
  const via = lesson.match.via;
  if (lesson.subject) {
    const name = subjectName(lesson.subject);
    const how = state.input.subject
      ? I.S("you chose", "usted eligió")
      : via === "topic"
        ? I.S("matched", "coincide")
        : I.S("best guess", "mejor opción");
    return html`${icon("check")} <strong>${I.T(name.en, name.es)}</strong> (${how})`;
  }
  return I.T(
    "No match in our library. Your lesson uses templates and your words.",
    "No hay coincidencias en nuestra biblioteca. Su lección usa plantillas y sus palabras.",
  );
}

export function stepBarHTML() {
  const current = !state.input.topic ? 1 : state.input.words.length < 3 ? 2 : 3;
  const steps = [I.T("Topic", "Tema"), I.T("Words", "Palabras"), I.T("Your lesson", "Su lección")];
  return steps.map(
    (label, i) =>
      html`<li
        class="${i + 1 === current ? "is-current" : i + 1 < current ? "is-done" : ""}"
        ${i + 1 === current ? 'aria-current="step"' : ""}
      >
        <span class="lp-step-num" aria-hidden="true">${i + 1}</span>${label}
      </li>`,
  );
}

export function suggestHTML(lesson) {
  const have = new Set(state.input.words.map((w) => w.term.toLowerCase()));
  const fresh = lesson.suggestions.filter((w) => !have.has(w.term.toLowerCase()));
  if (!fresh.length) return "";
  return html`<div class="tps-suggest">
    <p>
      ${I.T("Words from our library for this topic:", "Palabras de nuestra biblioteca para este tema:")}
      <span lang="en">${fresh.map((w) => w.term).join(", ")}</span>
    </p>
    <button type="button" class="btn btn-secondary" data-ts-action="suggest">
      ${icon("words")} ${I.T("Add these words", "Agregar estas palabras")}
    </button>
  </div>`;
}

export function toolbarHTML(lesson) {
  return html`<div
    class="tps-toolbar"
    role="group"
    aria-label="${I.S("Lesson tools", "Herramientas de la lección")}"
  >
    <button type="button" class="btn btn-primary btn-big tps-teach" data-ts-action="teach">
      ${icon("play")} ${I.T("Teach it now", "Enseñar ahora")}
    </button>
    <button
      type="button"
      class="btn btn-secondary"
      data-ts-action="edit"
      aria-pressed="${state.edit}"
    >
      ${icon("highlighter")} ${I.T("Edit text", "Editar texto")}
    </button>
    <button type="button" class="btn btn-secondary" data-ts-action="print">
      ${icon("print")} ${I.T("Print", "Imprimir")}
    </button>
    ${
      lesson.edited
        ? html`<button type="button" class="btn ghost" data-ts-action="reset-edits">
            ${I.T(`Undo my ${lesson.edited} edits`, `Deshacer mis ${lesson.edited} cambios`)}
          </button>`
        : ""
    }
  </div>`;
}

export function previewHTML() {
  if (!ready())
    return html`<div class="lp-empty-state tps-empty">
      <p>
        <strong
          >${I.T("Your lesson builds here as you type.", "Su lección se crea aquí mientras escribe.")}</strong
        >
      </p>
      <p>
        ${I.T("Type a topic in step 1, or tap one of the samples to see a whole lesson.", "Escriba un tema en el paso 1 o toque uno de los ejemplos para ver una lección completa.")}
      </p>
    </div>`;
  const lesson = state.lesson;
  const band = BANDS.find((b) => b.id === lesson.input.band);
  const kluName = state.data.templates.klus[lesson.klu].name;
  return html`<div class="tps-lesson-head">
      <p class="eyebrow">${I.T(band.en, band.es)} · ${I.T(kluName.en, kluName.es)}</p>
      <p class="tps-lesson-title">
        <span class="tps-topic" lang="en"
          >${lesson.input.topic || I.S("Your topic", "Su tema")}</span
        >
      </p>
    </div>
    ${toolbarHTML(lesson)}
    ${
      state.edit
        ? html`<p class="tps-hint">
            ${I.T("Edit any line. Your changes stay in this lesson until you undo them. Editing an English line hides its Spanish help.", "Edite cualquier línea. Sus cambios se quedan en esta lección hasta que los deshaga. Al editar una línea en inglés se oculta su ayuda en español.")}
          </p>`
        : ""
    }
    ${sourcesHTML(I, lesson, subjectName(lesson.subject))}
    ${lessonHTML(I, lesson, { edit: state.edit, hrefFor, kindLabel, unitHref, templates: state.data.templates })}`;
}

export function kluHTML(lesson) {
  const T = state.data.templates.klus;
  return html`<fieldset class="tps-klu">
    <legend>
      ${I.T("Language goal (WIDA Key Language Use)", "Meta de lenguaje (uso clave del lenguaje de WIDA)")}
    </legend>
    <div class="tps-klu-row">
      ${KLUS.map(
        (k) =>
          html`<label class="tps-choice"
            ><input
              type="radio"
              name="tps-klu"
              value="${k}"
              data-ts-field="klu"
              ${lesson.klu === k ? "checked" : ""}
            /><span
              ><strong>${I.T(T[k].name.en, T[k].name.es)}</strong
              ><small>${I.T(T[k].kid.en, T[k].kid.es)}</small></span
            ></label
          >`,
      )}
    </div>
    <p class="tps-hint" data-ts-klu-hint>${kluHintHTML(lesson)}</p>
  </fieldset>`;
}
export function kluHintHTML(lesson) {
  const s = state.data.templates.klus[lesson.suggestedKlu].name;
  return html`${I.T("Suggested for this topic:", "Sugerido para este tema:")}
    <strong>${I.T(s.en, s.es)}</strong> ${
      state.input.klu && state.input.klu !== lesson.suggestedKlu
        ? html`<button type="button" class="btn ghost small" data-ts-action="auto-klu">
            ${I.T("Use the suggestion", "Usar la sugerencia")}
          </button>`
        : ""
    }`;
}

export function formHTML(lesson) {
  return html`<section class="panel tps-step" aria-labelledby="tps-step1-title">
      <h2 id="tps-step1-title">
        <span class="tps-step-n" aria-hidden="true">1</span>${I.T("Topic", "Tema")}
      </h2>
      <label class="field" for="tps-topic"
        >${I.T("What are you teaching this week?", "¿Qué enseña esta semana?")}</label
      >
      <input
        id="tps-topic"
        class="tps-topic-input"
        type="text"
        maxlength="80"
        autocomplete="off"
        value="${state.input.topic}"
        data-ts-field="topic"
        placeholder="${I.S("e.g. photosynthesis", "p. ej., photosynthesis")}"
        aria-describedby="tps-match"
      />
      <p id="tps-match" class="tps-match" data-ts-match>${matchHTML(lesson)}</p>
      <div class="tps-try">
        <p class="tps-try-label" id="tps-try-label">${I.T("Try one:", "Pruebe uno:")}</p>
        <div class="tps-try-row" role="group" aria-labelledby="tps-try-label">
          ${SAMPLES.map(
            (s, i) =>
              html`<button type="button" class="chip" data-ts-action="try" data-ts-sample="${i}">
                <span lang="en">${s.topic}</span>
                <small>${BANDS.find((b) => b.id === s.band).en.replace("Grades ", "")}</small>
              </button>`,
          )}
        </div>
      </div>
      <fieldset class="tps-bands">
        <legend>${I.T("Grade band", "Nivel de grados")}</legend>
        <div class="tps-band-row">
          ${BANDS.map(
            (b) =>
              html`<label class="tps-choice tps-band"
                ><input
                  type="radio"
                  name="tps-band"
                  value="${b.id}"
                  data-ts-field="band"
                  ${state.input.band === b.id ? "checked" : ""}
                /><span><strong>${I.T(b.en, b.es)}</strong></span></label
              >`,
          )}
        </div>
      </fieldset>
    </section>
    <section class="panel tps-step" aria-labelledby="tps-step2-title">
      <h2 id="tps-step2-title">
        <span class="tps-step-n" aria-hidden="true">2</span>${I.T("Words", "Palabras")}
      </h2>
      <label class="field" for="tps-words"
        >${I.T(`Key words (3 to ${MAX_WORDS}), one per line`, `Palabras clave (de 3 a ${MAX_WORDS}), una por línea`)}</label
      >
      <p class="tps-hint" id="tps-words-hint">
        ${I.T("Add Spanish after an equals sign if you like: chlorophyll = clorofila. We fill in meanings and Spanish from our glossary when we have them.", "Si quiere, agregue el español después de un signo igual: chlorophyll = clorofila. Completamos significados y español con nuestro glosario cuando los tenemos.")}
      </p>
      <textarea
        id="tps-words"
        rows="6"
        data-ts-field="words"
        aria-describedby="tps-words-hint tps-words-count"
        spellcheck="true"
      >
${state.wordsText}</textarea>
      <p class="tps-hint" id="tps-words-count" data-ts-count>${countText()}</p>
      <div data-ts-suggest>${suggestHTML(lesson)}</div>
      ${kluHTML(lesson)}
      <label class="field" for="tps-subject">${I.T("Subject", "Materia")}</label>
      <select id="tps-subject" data-ts-field="subject">
        <option value="" ${state.input.subject ? "" : "selected"}>
          ${I.S("Find it from my topic", "Según mi tema")}
        </option>
        ${SUBJECT_IDS.map((id) => html`<option value="${id}" ${state.input.subject === id ? "selected" : ""}>${I.S(subjectName(id).en, subjectName(id).es)}</option>`)}
      </select>
    </section>`;
}
export const countText = () => {
  const n = state.input.words.length;
  return n >= 3
    ? I.S(`${n} words`, `${n} palabras`)
    : I.S(`${n} of at least 3 words`, `${n} de al menos 3 palabras`);
};

export function saveHTML() {
  const saved = Object.keys(readStore().saved);
  return html`<section class="tps-keep" aria-labelledby="tps-keep-title">
    <h3 id="tps-keep-title">${I.T("Keep and share", "Guardar y compartir")}</h3>
    <div class="tps-keep-row" data-ts-student role="group" aria-labelledby="tps-student-title">${studentHTML(I, state.student)}</div>
    <div class="tps-keep-row">
      <label class="field" for="tps-share">${I.T("Link to this plan, for teachers", "Enlace a este plan, para docentes")}</label>
      <div class="tps-inline">
        <input id="tps-share" type="url" readonly value="${shareUrl()}" data-ts-share />
        <button type="button" class="btn btn-secondary" data-ts-action="copy">
          ${icon("copy")} ${I.T("Copy link", "Copiar enlace")}
        </button>
      </div>
      <p class="tps-hint">
        ${I.T("The link holds only the topic, grade band, language goal and words. Your edits are not in it; save the lesson to keep them.", "El enlace contiene solo el tema, el nivel de grados, la meta de lenguaje y las palabras. Sus cambios no van en el enlace; guarde la lección para conservarlos.")}
      </p>
    </div>
    <div class="tps-keep-row">
      <label class="field" for="tps-save-name">${I.T("Lesson name", "Nombre de la lección")}</label>
      <div class="tps-inline">
        <input
          id="tps-save-name"
          type="text"
          maxlength="60"
          value="${state.saveName}"
          data-ts-field="save-name"
          placeholder="${I.S("e.g. Week 12 science", "p. ej., Ciencias semana 12")}"
        />
        <button type="button" class="btn btn-secondary" data-ts-action="save">
          ${icon("save")} ${I.T("Save in this browser", "Guardar en este navegador")}
        </button>
      </div>
    </div>
    ${
      saved.length
        ? html`<div class="tps-keep-row">
            <label class="field" for="tps-saved"
              >${I.T("Saved lessons", "Lecciones guardadas")}</label
            >
            <div class="tps-inline">
              <select id="tps-saved" data-ts-field="saved">
                ${saved.map((n) => html`<option value="${n}" ${n === state.savePick ? "selected" : ""}>${n}</option>`)}
              </select>
              <button type="button" class="btn btn-secondary" data-ts-action="load">
                ${I.T("Open", "Abrir")}
              </button>
              <button type="button" class="btn ghost" data-ts-action="delete">
                ${I.T("Delete", "Eliminar")}
              </button>
            </div>
          </div>`
        : ""
    }
  </section>`;
}

