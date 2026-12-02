// The short front page of the Learning Cycle: four developed lessons and the six steps they share.
import { reviewMark } from "../../review/mark.js";
import { html } from "../../util.js";
import { STAGES, STAGE_COPY } from "../model.js";
import { CYCLE, disciplineTag, reviewNoteHTML, t, target } from "./common.js";

export function hubHTML({ I, lessons }) {
  return html`<header class="cy-head cy-hub-head">
      <h1>${I.T("Learn it, say it, show it", "Apréndelo, dilo, demuéstralo")}</h1>
      <p>
        ${I.T("Four lessons that teach the subject and the language together: explain, get one next step, improve, try a new problem, then do it on your own.", "Cuatro lecciones que enseñan la materia y el lenguaje a la vez: explica, recibe un siguiente paso, mejora, prueba un problema nuevo y hazlo por tu cuenta.")}
      </p>
    </header>
    <ul class="cy-cards">
      ${lessons.map(
        (lesson) =>
          html`<li class="cy-card cy-${lesson.discipline}">
            ${disciplineTag(I, lesson)}
            <h2><a href="${CYCLE}/${lesson.id}">${target(I, lesson.title)}</a></h2>
            <p>${target(I, lesson.summary)}</p>
            <p class="fine">${reviewMark(I, `lp:cycle:${lesson.id}`)}</p>
            <p class="fine">
              ${lesson.curriculum.program} ·
              ${lesson.curriculum.lesson ? `${lesson.curriculum.lesson.id} ${lesson.curriculum.lesson.title}` : lesson.curriculum.unit.title}
              · ${I.T(`about ${lesson.minutes} minutes`, `unos ${lesson.minutes} minutos`)}
            </p>
            <p class="cy-card-links">
              <a class="btn btn-primary" href="${CYCLE}/${lesson.id}"
                >${I.T("Student", "Estudiante")}</a
              >
              <a class="btn" href="${CYCLE}/${lesson.id}/teacher">${I.T("Teacher", "Docente")}</a>
              <a class="btn" href="${CYCLE}/${lesson.id}/family">${I.T("Family", "Familia")}</a>
            </p>
          </li>`,
      )}
    </ul>
    <section class="cy-six" aria-labelledby="cy-six-h">
      <h2 id="cy-six-h">${I.T("The six steps", "Los seis pasos")}</h2>
      <ol>
        ${STAGES.map((id) => html`<li><strong>${t(I, STAGE_COPY[id])}</strong> <span>${t(I, STAGE_COPY[id].why)}</span></li>`)}
      </ol>
    </section>
    <p>
      <a href="${CYCLE}/demo"
        >${I.T("See a demonstration with made-up learner data", "Ver una demostración con datos inventados")}</a
      >
    </p>
    ${reviewNoteHTML(I)}`;
}
