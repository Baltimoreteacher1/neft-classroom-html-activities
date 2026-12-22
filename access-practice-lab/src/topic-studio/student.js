// Topic Studio's lesson as a student lesson (src/my-lesson/): the same topic, words, meanings and Spanish in a link the
// student opens. The link is made here, on this device. Pure mapping plus the markup for the "Keep and share" part.
import { cleanLesson, encodeLesson, lessonHref } from "../my-lesson/lesson.js";
import { html, icon } from "../util.js";

/** One grade inside each Topic Studio band: it sets how the student page reads, not who may use it. */
const GRADE = { "K-1": "1", "2-3": "2", "3-5": "4", "6-8": "7" };

/** { student, board } site paths, or null until there is a topic and three words that can be shared. */
export async function studentLinks(lesson, input) {
  const { lesson: out } = cleanLesson({
    grade: GRADE[input.band],
    topic: input.topic,
    question: "",
    use: String(lesson.klu || "").toLowerCase(),
    words: lesson.words.map((w) => ({ w: w.term, m: w.def, s: w.es })),
  });
  if (!out) return null;
  const code = await encodeLesson(out);
  return { student: lessonHref(code), board: lessonHref(code, { board: true }) };
}

export function studentHTML(I, links) {
  return html`<p class="field" id="tps-student-title">${I.T("Student lesson", "Lección para estudiantes")}</p>
    ${
      links
        ? html`<p class="tps-hint">
              ${I.T("Students sort your words, map how they connect, say the answer, write it and keep a finished page. No account.", "Los estudiantes clasifican sus palabras, muestran cómo se conectan, dicen la respuesta, la escriben y guardan una página terminada. Sin cuenta.")}
            </p>
            <div class="tps-inline">
              <button type="button" class="btn btn-primary" data-ts-action="copy-student">
                ${icon("copy")} ${I.T("Copy link for students", "Copiar enlace para estudiantes")}
              </button>
              <a class="btn btn-secondary" href="${links.student}" target="_blank" rel="noopener"
                >${I.T("Try it as a student", "Probarla como estudiante")}</a
              >
              <a class="btn btn-secondary" href="${links.board}" target="_blank" rel="noopener"
                >${I.T("Show on the board", "Mostrar en la pizarra")}</a
              >
            </div>`
        : html`<p class="tps-hint">
            ${I.T("Add a topic and 3 or more words to make a lesson your students can open.", "Agregue un tema y 3 o más palabras para crear una lección que sus estudiantes puedan abrir.")}
          </p>`
    }`;
}
