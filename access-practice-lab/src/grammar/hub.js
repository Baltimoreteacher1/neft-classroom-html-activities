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
  const recent = grade.lessons.find((l) => lessonKey(grade, l) === state.recent && !recordOf(state, state.recent).done);
  const open = recent || grade.lessons.find((l) => !recordOf(state, lessonKey(grade, l)).done);
  if (!open)
    return html`<section class="gp-start" aria-labelledby="gpStartH">
      <span class="gp-tile" aria-hidden="true">🎉</span>
      <div>
        <p class="gp-eyebrow">${I.T("Every lesson is finished", "Terminaste todas las lecciones")}</p>
        <h2 id="gpStartH">${I.T("Practice a little of everything", "Practica un poco de todo")}</h2>
        <p>${I.T("Answer ten new questions from all eight lessons.", "Responde diez preguntas nuevas de las ocho lecciones.")}</p>
      </div>
      <a class="btn btn-primary" href="${reviewHref(grade)}">${I.T("Start the review", "Empezar el repaso")} ${icon("arrow-right")}</a>
    </section>`;
  const rec = recordOf(state, lessonKey(grade, open));
  return html`<section class="gp-start" aria-labelledby="gpStartH">
    <span class="gp-tile" aria-hidden="true">${open.e}</span>
    <div>
      <p class="gp-eyebrow">${(recent || rec.at || rec.tab || rec.studio?.at || rec.studio?.solved) ? I.T("Keep going", "Sigue") : I.T("Start here", "Empieza aquí")}</p>
      <h2 id="gpStartH">${I.T(open.t[0], open.t[1])}</h2>
      <p>${I.T(open.can[0], open.can[1])}</p>
    </div>
    <a class="btn btn-primary" href="${lessonHref(grade, open)}">${(recent || rec.at || rec.tab || rec.studio?.at || rec.studio?.solved) ? I.T("Continue", "Continuar") : I.T("Start", "Empezar")} ${icon("arrow-right")}</a>
  </section>`;
}

function cardHTML(I, grade, lesson, n, state) {
  const rec = recordOf(state, lessonKey(grade, lesson));
  const status = rec.done
    ? html`<span class="gp-card-done">${icon("check")} ${I.T("Finished", "Terminada")}</span>`
    : rec.at || rec.tab || rec.studio?.at || rec.studio?.solved
      ? html`<span class="gp-card-now">${I.T("In progress", "En progreso")}</span>`
      : "";
  const statusKey = rec.done ? "finished" : rec.at || rec.tab || rec.studio?.at || rec.studio?.solved ? "started" : "new";
  return html`<li class="gp-card ${rec.done ? "is-done" : ""}" data-gp-card data-status="${statusKey}"
    data-search="${[...lesson.t, ...lesson.can, ...lesson.rule, lesson.std].join(" ").toLowerCase()}">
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
      "Open any lesson to teach the rule, explore sentence changes and read for examples. Students can practice, play a review game and write independently. Each lesson includes a printable PDF and an editable Word workbook. The program follows Common Core Language standards, with eight lessons per grade.",
      "Abre cualquier lección para enseñar la regla, explorar cambios en las oraciones y leer ejemplos. Los estudiantes pueden practicar, jugar para repasar y escribir de forma independiente. Cada lección incluye un cuaderno en PDF para imprimir y otro editable en Word. El programa sigue los estándares de lenguaje Common Core, con ocho lecciones por grado.",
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
          <p class="gp-lede">${I.T("Explore how English sentences work, then use what you learn in your own writing.", "Explora cómo funcionan las oraciones en inglés y usa lo que aprendas en tus propios textos.")}</p>
        </div>
        <div class="gp-sentence-art" aria-hidden="true" lang="en">
          <span><b>The birds</b><small>${I.T("Subject", "Sujeto")}</small></span>
          <span><b>sing</b><small>${I.T("Verb", "Verbo")}</small></span>
          <span><b>softly.</b><small>${I.T("Adverb", "Adverbio")}</small></span>
        </div>
        ${gradesHTML(I, grade)}
      </header>
      ${startHTML(I, grade, state)}
      <section aria-labelledby="gpListH">
        <div class="gp-list-head">
          <h2 id="gpListH">${I.T(`${grade.name[0]} lessons`, `Lecciones de ${grade.name[1]}`)}</h2>
          <p>${ringHTML(done, total, { size: 64, label: I.S(`${done} of ${total} lessons finished`, `${done} de ${total} lecciones terminadas`) })}
            <span>${I.T(`${done} of ${total} finished. More than ${answers} practice answers.`, `${done} de ${total} terminadas. Más de ${answers} respuestas de práctica.`)}</span></p>
        </div>
        <div class="gp-filters">
          <label for="gpSearch">${I.T("Find a skill", "Busca una habilidad")}</label>
          <input id="gpSearch" type="search" data-gp-search placeholder="${I.S("Try pronouns or punctuation", "Prueba pronombres o puntuación")}" />
          <div class="gp-filter-options" role="group" aria-label="${I.S("Filter lessons", "Filtrar lecciones")}">
            ${[["all", "All", "Todas"], ["started", "In progress", "En progreso"], ["finished", "Finished", "Terminadas"]].map(([id, en, es]) => html`<button type="button" class="btn" data-gp-filter="${id}" aria-pressed="${id === "all"}">${I.T(en, es)}</button>`)}
          </div>
          <p class="gp-filter-count" data-gp-count role="status" aria-live="polite"></p>
          <p data-gp-empty hidden>${I.T("No lessons match. Try another word or choose All.", "No hay lecciones que coincidan. Prueba otra palabra o elige Todas.")}</p>
        </div>
        <ol class="gp-cards">
          ${grade.lessons.map((l, i) => cardHTML(I, grade, l, i + 1, state))}
        </ol>
      </section>
      <section class="gp-more" aria-labelledby="gpMoreH">
        <h2 id="gpMoreH">${I.T("More practice", "Más práctica")}</h2>
        <ul>
          <li><a href="${reviewHref(grade)}"><span class="gp-tile" aria-hidden="true">🔀</span><span><strong>${I.T("Mixed review", "Repaso mixto")}</strong>${I.T("Answer ten questions from all the lessons. You get new ones each time.", "Responde diez preguntas de todas las lecciones. Cada vez son nuevas.")}</span></a></li>
          ${
            isEarlyGrade(grade)
              ? ""
              : html`<li><a href="${BASE}/grammar/check-in?grades=${grade.picker}"><span class="gp-tile" aria-hidden="true">🧭</span><span><strong>${I.T("Not sure where to start?", "¿No sabes por dónde empezar?")}</strong>${I.T("Answer 14 questions. Then you see which short packs to practice.", "Responde 14 preguntas. Luego verás qué paquetes cortos practicar.")}</span></a></li>
                <li><a href="${BASE}/detective?grades=${grade.picker}"><span class="gp-tile" aria-hidden="true">🕵️</span><span><strong>${I.T("Error Detective", "Detective de errores")}</strong>${I.T("Find mistakes in your own writing. Then fix them.", "Encuentra errores en tu propia escritura. Luego corrígelos.")}</span></a></li>`
          }
        </ul>
      </section>
      ${aboutHTML(I, grade)}
    </div>`;
}

const normalizeSearch = (value) => String(value).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
export function filterHub(root, I) {
  const search = root.querySelector("[data-gp-search]");
  if (!search) return;
  const selected = root.querySelector('[data-gp-filter][aria-pressed="true"]')?.dataset.gpFilter || "all";
  const terms = normalizeSearch(search.value).split(/\s+/).filter(Boolean);
  let count = 0;
  for (const card of root.querySelectorAll("[data-gp-card]")) {
    const matches = (selected === "all" || card.dataset.status === selected) && terms.every((term) => normalizeSearch(card.dataset.search).includes(term));
    card.hidden = !matches;
    if (matches) count++;
  }
  root.querySelector("[data-gp-empty]").hidden = count > 0;
  root.querySelector("[data-gp-count]").textContent = I.S(`${count} lessons shown`, `${count} lecciones visibles`);
}
export function selectHubFilter(button, I) {
  const root = button.closest(".gp-hub");
  for (const b of root.querySelectorAll("[data-gp-filter]")) b.setAttribute("aria-pressed", String(b === button));
  filterHub(root, I);
}
