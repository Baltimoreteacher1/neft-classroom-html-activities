// Shared pieces of the Learning Cycle screens. Interface copy follows the lab language setting; lesson English is the
// language being practised, so Spanish is added beside it and never replaces it.
import { BASE, html, icon } from "../../util.js";
import { lessonTargets } from "../../../../shared/lp-review/targets.mjs";
import { reviewMark } from "../../review/mark.js";
import { DISCIPLINES, LEVELS, LEVEL_COPY, STAGE_COPY } from "../model.js";

export const CYCLE = `${BASE}/learn-cycle`;
export const CONTENT = `${BASE}/content/cycle`;

const cache = new Map();
export async function loadJSON(file, read = (url) => fetch(url)) {
  if (!cache.has(file)) {
    cache.set(
      file,
      Promise.resolve(read(`${CONTENT}/${file}`)).then((r) => {
        if (!r.ok) throw new Error(`${file}: ${r.status}`);
        return r.json();
      }),
    );
  }
  try {
    return await cache.get(file);
  } catch (error) {
    cache.delete(file);
    throw error;
  }
}

/** Interface text: `t(I, {en, es})`. */
export const t = (I, pair) => (pair ? I.T(pair.en, pair.es) : "");
/** Lesson text: English stays, Spanish is added in ES and EN+ES. */
export const target = (I, pair) =>
  typeof pair === "string" ? pair : pair ? I.TARGET(pair.en, pair.es) : "";
export const plainText = (I, pair) =>
  typeof pair === "string" ? pair : pair ? I.S(pair.en, pair.es) : "";

export const hearHTML = (I, pair, { small = true } = {}) => {
  const en = typeof pair === "string" ? pair : pair?.en;
  const es = typeof pair === "string" ? "" : pair?.es;
  return html`<span class="cy-hear">
    <button
      type="button"
      class="ghost${small ? " small" : ""}"
      data-say="${en}"
      aria-label="${I.S(`Hear in English: ${en}`, `Escuchar en inglés: ${en}`)}"
    >
      ${icon("volume")}<span>${I.T("Hear", "Escuchar")}</span>
    </button>
    ${es && I.mode !== "en" ? html`<button type="button" class="ghost${small ? " small" : ""}" data-say-es="${es}" aria-label="${I.S(`Hear in Spanish: ${es}`, `Escuchar en español: ${es}`)}">${icon("volume")}<span lang="es">Oír en español</span></button>` : ""}
  </span>`;
};

export const promptHTML = (I, pair, tag = "p") =>
  tag === "h2"
    ? html`<div class="cy-prompt">
        <h2>${target(I, pair)}</h2>
        ${hearHTML(I, pair)}
      </div>`
    : html`<div class="cy-prompt">
        <p>${target(I, pair)}</p>
        ${hearHTML(I, pair)}
      </div>`;

export function vocabularyHTML(I, lesson, { open = false } = {}) {
  return html`<details class="cy-vocab" ${open ? "open" : ""} data-cy-fold="vocab">
    <summary>${icon("list")} ${I.T("Words for this lesson", "Palabras de esta lección")}</summary>
    <dl class="cy-words">
      ${lesson.vocabulary.map(
        (v) =>
          html`<div class="cy-word">
            <dt><strong>${v.term}</strong> <span lang="es" class="cy-es">${v.es}</span></dt>
            <dd>
              ${target(I, v.meaning)}
              <span class="cy-example">${v.example}</span>
              ${hearHTML(I, { en: `${v.term}. ${v.meaning.en}`, es: `${v.es}. ${v.meaning.es}` })}
            </dd>
          </div>`,
      )}
    </dl>
  </details>`;
}

/** The language-help choice. The suggestion and its reason are visible; every level stays one press away. */
export function levelPickerHTML(I, level, suggestion, { locked = false } = {}) {
  if (locked)
    return html`<p class="cy-locked" role="note">
      ${icon("list")}
      ${I.T("This task is on your own: sentence frames and word banks are put away. Read-aloud, Spanish directions and the model stay on.", "Esta tarea es por tu cuenta: los marcos y bancos de palabras se guardan. La lectura en voz alta, las instrucciones en español y el modelo siguen activos.")}
    </p>`;
  return html`<fieldset class="cy-levels">
    <legend>${I.T("Language help", "Ayuda de lenguaje")}</legend>
    <div class="cy-level-row">
      ${LEVELS.map(
        (id) =>
          html`<button
            type="button"
            class="cy-level"
            data-cy="level:${id}"
            aria-pressed="${String(id === level)}"
          >
            <strong>${t(I, LEVEL_COPY[id])}</strong>
            <span>${t(I, LEVEL_COPY[id].detail)}</span>
            ${suggestion?.level === id ? html`<em class="cy-suggested">${I.T("Suggested", "Sugerido")}</em>` : ""}
          </button>`,
      )}
    </div>
    ${suggestion ? html`<p class="fine">${t(I, suggestion.why)}</p>` : ""}
  </fieldset>`;
}

export function supportsHTML(I, lesson, task, level) {
  if (level === "independent") return "";
  const frames = task.frames?.[level] || [];
  const bank = task.wordBank?.[level] || [];
  const example = level === "substantial" ? task.example : null;
  if (!frames.length && !bank.length && !example) return "";
  return html`<div class="cy-supports">
    ${
      frames.length
        ? html`<section>
            <h3>${I.T("Sentence frames", "Marcos de oración")}</h3>
            <ul class="cy-frames">
              ${frames.map((f, i) => html`<li><button type="button" class="cy-frame" data-cy="frame:${task.id}:${i}">${f}</button></li>`)}
            </ul>
          </section>`
        : ""
    }
    ${
      bank.length
        ? html`<section>
            <h3>${I.T("Word bank", "Banco de palabras")}</h3>
            <ul class="cy-bank">
              ${bank.map((w, i) => html`<li><button type="button" class="cy-chip" data-cy="word:${task.id}:${i}">${w}</button></li>`)}
            </ul>
          </section>`
        : ""
    }
    ${
      example
        ? html`<details class="cy-model-answer" data-cy-fold="example">
            <summary>
              ${I.T("See an example on another question", "Ver un ejemplo con otra pregunta")}
            </summary>
            <p>${target(I, example)}</p>
            ${hearHTML(I, example)}
          </details>`
        : ""
    }
  </div>`;
}

export function stageRailHTML(I, stages, current, done) {
  return html`<nav
    class="cy-rail"
    aria-label="${I.S("Steps of this lesson", "Pasos de esta lección")}"
  >
    <ol>
      ${stages.map(
        (id, i) =>
          html`<li>
            <button
              type="button"
              data-cy="stage:${id}"
              ${id === current ? 'aria-current="step"' : ""}
              class="${done.has(id) ? "is-done" : ""}"
            >
              <span class="cy-num" aria-hidden="true">${done.has(id) ? "✓" : i + 1}</span>
              <span>${t(I, STAGE_COPY[id])}</span>
              ${done.has(id) ? html`<span class="visually-hidden">${I.S(", done", ", listo")}</span>` : ""}
            </button>
          </li>`,
      )}
    </ol>
  </nav>`;
}

export const disciplineTag = (I, lesson) =>
  html`<span class="cy-tag cy-${lesson.discipline}"
    >${t(I, DISCIPLINES[lesson.discipline])} ·
    ${I.T(`Grade ${lesson.grade}`, `Grado ${lesson.grade}`)}</span
  >`;

/**
 * What a person has reviewed, per check. Each mark starts as "pending review" and only src/review/status.js can change it,
 * and only when a human record exists for this exact lesson text. Without a lesson it is the general note (the hub).
 */
export const reviewNoteHTML = (I, lesson, { only } = {}) =>
  lesson
    ? html`<div class="fine cy-review-note">
        <p>${I.T("Written with AI assistance and checked automatically. Review by a person:", "Escrito con ayuda de IA y revisado automáticamente. Revisión por una persona:")}</p>
        <ul class="lp-rv-list">
          ${(only || lessonTargets(lesson.discipline).map((t) => t.dimension)).map((dimension) => html`<li>${reviewMark(I, `lp:cycle:${lesson.id}`, dimension)}</li>`)}
        </ul>
      </div>`
    : html`<p class="fine cy-review-note">
        ${I.T("Written with AI assistance and checked automatically. Each lesson shows below what a person has reviewed.", "Escrito con ayuda de IA y revisado automáticamente. Cada lección muestra abajo lo que ha revisado una persona.")}
      </p>`;
