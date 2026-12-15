// The grammar hub: pick a grade, see its eight lessons, and always have one obvious next step. Also the card that the
// Writing room shows. Nothing here ranks a learner; a tick only means the lesson was finished on this device.
import { crumbsHTML, ringHTML } from "../components.js";
import { BASE, html, icon } from "../util.js";
import { gradeHref, lessonHref, reviewHref } from "./lesson.js";
import { GRADES, isEarlyGrade, responsesIn } from "./model.js";
import { lessonKey, recordOf } from "./store.js";

const doneIn = (state, g) => g.lessons.filter((l) => recordOf(state, lessonKey(g, l)).done).length;

function gradesHTML(I, grade) {
  return html`<nav class="gp-grades" aria-label="${I.S("Choose a grade", "Elige un grado")}">
    <span class="gp-grades-label" aria-hidden="true">${I.T("Grade", "Grado")}</span>
    ${GRADES.map((g) => html`<a href="${gradeHref(g)}" class="${g.id === grade.id ? "is-on" : ""}" ${g.id === grade.id ? html`aria-current="page"` : ""} aria-label="${I.S(g.name[0], g.name[1])}">${g.n[0]}</a>`)}
  </nav>`;
}

function startHTML(I, grade, state) {
  const open = grade.lessons.find((l) => !recordOf(state, lessonKey(grade, l)).done);
  if (!open)
    return html`<section class="gp-start" aria-labelledby="gpStartH">
      <span class="gp-tile" aria-hidden="true">🎉</span>
      <div>
        <p class="gp-eyebrow">${I.T("Every lesson is finished", "Terminaste todas las lecciones")}</p>
        <h2 id="gpStartH">${I.T("Keep it fresh with a mixed review", "Sigue practicando con un repaso mixto")}</h2>
        <p>${I.T("Ten new questions from all eight lessons.", "Diez preguntas nuevas de las ocho lecciones.")}</p>
      </div>
      <a class="btn btn-primary" href="${reviewHref(grade)}">${I.T("Start the review", "Empezar el repaso")} ${icon("arrow-right")}</a>
    </section>`;
  const rec = recordOf(state, lessonKey(grade, open));
  return html`<section class="gp-start" aria-labelledby="gpStartH">
    <span class="gp-tile" aria-hidden="true">${open.e}</span>
    <div>
      <p class="gp-eyebrow">${rec.at ? I.T("Keep going", "Sigue") : I.T("Start here", "Empieza aquí")}</p>
      <h2 id="gpStartH">${I.T(open.t[0], open.t[1])}</h2>
      <p>${I.T(open.can[0], open.can[1])}</p>
    </div>
    <a class="btn btn-primary" href="${lessonHref(grade, open)}">${rec.at ? I.T("Continue", "Continuar") : I.T("Start", "Empezar")} ${icon("arrow-right")}</a>
  </section>`;
}

function cardHTML(I, grade, lesson, n, state) {
  const rec = recordOf(state, lessonKey(grade, lesson));
  const status = rec.done
    ? html`<span class="gp-card-done">${icon("check")} ${I.T("Finished", "Terminada")}</span>`
    : rec.at
      ? html`<span class="gp-card-now">${I.T("In progress", "En progreso")}</span>`
      : "";
  return html`<li class="gp-card ${rec.done ? "is-done" : ""}">
    <a href="${lessonHref(grade, lesson)}">
      <span class="gp-tile" aria-hidden="true">${lesson.e}</span>
      <span class="gp-card-n">${I.T(`Lesson ${n}`, `Lección ${n}`)} ${status}</span>
      <strong>${I.T(lesson.t[0], lesson.t[1])}</strong>
      <span class="gp-card-can">${I.T(lesson.can[0], lesson.can[1])}</span>
    </a>
  </li>`;
}

function aboutHTML(I, grade) {
  return html`<section class="gp-about" id="grammar-about" data-fold aria-labelledby="gpAboutH">
    <h2 id="gpAboutH">${I.T("For teachers and families", "Para docentes y familias")}</h2>
    <p>${I.T(
      "Each lesson has four steps: learn, try it, practice and write. Plan 15 to 20 minutes, or split it over two days. The program follows the Common Core Language standards, eight lessons per grade. Where a grade has few new grammar standards, a lesson reviews a hard one from an earlier grade.",
      "Cada lección tiene cuatro pasos: aprender, intentar, practicar y escribir. Planea de 15 a 20 minutos, o divídela en dos días. El programa sigue los estándares de lenguaje Common Core, ocho lecciones por grado. Cuando un grado tiene pocos estándares nuevos de gramática, una lección repasa uno difícil de un grado anterior.",
    )}</p>
    <ul>
      <li>${I.T("Support: Starter keeps fewer choices on screen. Core adds typing. Stretch hides the sentence frames until the student asks.", "Apoyo: Inicial muestra menos opciones. Intermedio pide escribir. Avanzado oculta los marcos de oración hasta que el estudiante los pide.")}</li>
      <li>${I.T("Languages: directions appear in English, Spanish or both. Practice sentences stay in English.", "Idiomas: las instrucciones aparecen en inglés, español o ambos. Las oraciones de práctica quedan en inglés.")}</li>
      <li>${I.T("Progress stays on this device. A finished lesson means the student completed it. It does not measure mastery.", "El progreso queda en este dispositivo. Una lección terminada significa que el estudiante la completó. No mide dominio.")}</li>
    </ul>
    <h3>${I.T("Lessons and standards", "Lecciones y estándares")}: ${I.T(grade.name[0], grade.name[1])}</h3>
    <ol class="gp-scope">
      ${grade.lessons.map((l) => html`<li><span>${I.T(l.t[0], l.t[1])}</span> <span>${l.std}</span></li>`)}
    </ol>
    <p class="gp-about-go">
      <button type="button" class="btn" data-gp-scope>${icon("print")} ${I.T("Print the K to 8 plan", "Imprimir el plan de K a 8")}</button>
      <button type="button" class="btn" data-gp-key>${icon("print")} ${I.T("Print this grade's answer key", "Imprimir las respuestas de este grado")}</button>
    </p>
  </section>`;
}

export function hubHTML(I, grade, state) {
  const done = doneIn(state, grade);
  const total = grade.lessons.length;
  const answers = Math.floor(grade.lessons.reduce((n, l) => n + responsesIn(l), 0) / 10) * 10;
  return html`${crumbsHTML([
      [I.S("Lab", "Laboratorio"), `${BASE}/?grades=${grade.picker}`],
      [I.S("Writing", "Escritura"), `${BASE}/Writing?grades=${grade.picker}`],
      [I.S("Grammar", "Gramática"), null],
    ])}
    <div class="gp gp-hub d-writing ${isEarlyGrade(grade) ? "is-early" : ""}">
      <header class="gp-hero">
        <div>
          <p class="gp-eyebrow">${icon("writing")} ${I.T("Writing", "Escritura")}</p>
          <h1 tabindex="-1">${I.T("Grammar", "Gramática")}</h1>
          <p class="gp-lede">${I.T("Short lessons that help you build strong sentences. See how it works, practice, then write your own.", "Lecciones cortas para armar buenas oraciones. Mira cómo funciona, practica y escribe la tuya.")}</p>
        </div>
        ${gradesHTML(I, grade)}
      </header>
      ${startHTML(I, grade, state)}
      <section aria-labelledby="gpListH">
        <div class="gp-list-head">
          <h2 id="gpListH">${I.T(`${grade.name[0]} lessons`, `Lecciones de ${grade.name[1]}`)}</h2>
          <p>${ringHTML(done, total, { size: 40, label: I.S(`${done} of ${total} lessons finished`, `${done} de ${total} lecciones terminadas`) })}
            <span>${I.T(`${done} of ${total} finished. More than ${answers} practice answers.`, `${done} de ${total} terminadas. Más de ${answers} respuestas de práctica.`)}</span></p>
        </div>
        <ol class="gp-cards">
          ${grade.lessons.map((l, i) => cardHTML(I, grade, l, i + 1, state))}
        </ol>
      </section>
      <section class="gp-more" aria-labelledby="gpMoreH">
        <h2 id="gpMoreH">${I.T("More practice", "Más práctica")}</h2>
        <ul>
          <li><a href="${reviewHref(grade)}"><span class="gp-tile" aria-hidden="true">🔀</span><span><strong>${I.T("Mixed review", "Repaso mixto")}</strong>${I.T("Ten questions from every lesson. New each time.", "Diez preguntas de todas las lecciones. Nuevas cada vez.")}</span></a></li>
          ${
            isEarlyGrade(grade)
              ? ""
              : html`<li><a href="${BASE}/grammar/check-in?grades=${grade.picker}"><span class="gp-tile" aria-hidden="true">🧭</span><span><strong>${I.T("Not sure where to start?", "¿No sabes por dónde empezar?")}</strong>${I.T("A 14-question check-in picks short packs on seven patterns that English learners often practice.", "Un chequeo de 14 preguntas elige paquetes cortos sobre siete patrones que suelen practicar quienes aprenden inglés.")}</span></a></li>
                <li><a href="${BASE}/detective?grades=${grade.picker}"><span class="gp-tile" aria-hidden="true">🕵️</span><span><strong>${I.T("Error Detective", "Detective de errores")}</strong>${I.T("Find and fix mistakes in your own writing.", "Encuentra y corrige errores en tu propia escritura.")}</span></a></li>`
          }
        </ul>
      </section>
      ${aboutHTML(I, grade)}
    </div>`;
}
