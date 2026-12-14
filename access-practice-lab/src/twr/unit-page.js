// TWR for one BCPSS unit: /twr/unit/<unitId>. The unit's six sets (content/twr/units/<unitId>.json, built from the
// unit's own Writing Lab by tools/build-twr-unit-sets.mjs) in learning order, and the unit's lessons with the sets
// that practise each one, so a teacher can pick the set for today's lesson. Pure HTML from the pack; progress is
// read from this device only (model.js isDone).
import { html, icon } from "../util.js";
import {
  MIN_FOCUS_ITEMS,
  SUBJECT_ES,
  gradeName,
  gradeNameEs,
  lessonItemCount,
  withQuery,
} from "./focus.js";
import { lensHref } from "./hub-extras.js";
import { isDone } from "./model.js";
import { STAGES, STRATEGIES } from "./registry.js";
import { LEVELS } from "./support.js";

const stageOf = (slug) => STAGES.find((s) => s.id === STRATEGIES[slug]?.stage);

function teacherHTML(I, pack, band, lens, first) {
  if (!lens.teacher) return "";
  const student = lensHref(`/unit/${pack.unit.id}`, band, { ...lens, teacher: false });
  return html`<section class="twr-teacher" aria-labelledby="twrUnitTeacherH">
    <div>
      <h2 id="twrUnitTeacherH">${icon("teacher")} ${I.T("Teacher view", "Vista docente")}</h2>
      <p>
        ${I.T("Every sentence in these sets comes from this unit's lessons. Project the set that matches today's lesson as a warm-up, or share the link so students practice on their own. Work saves on each student's device.", "Cada oración de estos conjuntos viene de las lecciones de esta unidad. Proyecte el conjunto de la lección de hoy como calentamiento o comparta el enlace para práctica independiente. El trabajo se guarda en el dispositivo de cada estudiante.")}
      </p>
    </div>
    <div class="twr-teacher-actions">
      ${first ? html`<a class="btn btn-primary" href="${first}">${icon("launch")} ${I.T("Project the first set", "Proyectar el primer conjunto")}</a>` : ""}
      <button type="button" class="btn" data-twr-copy="${student}">
        ${icon("copy")} ${I.T("Copy student link", "Copiar enlace para estudiantes")}
      </button>
    </div>
    <div class="twr-teacher-levels">
      <p>
        <strong>${I.T("Differentiate:", "Diferenciar:")}</strong>
        ${I.T("each link opens this unit with a starting support level. Students can change it, and supports step back on their own as students answer correctly on the first try.", "cada enlace abre esta unidad con un nivel de apoyo inicial. Los estudiantes pueden cambiarlo, y los apoyos se reducen solos cuando aciertan al primer intento.")}
      </p>
      <p class="twr-teacher-level-btns">
        ${LEVELS.map(
          (l) => html`<button
            type="button"
            class="btn small"
            data-twr-copy="${withQuery(student, { support: l.level })}"
          >
            ${icon("copy")} ${I.T(l.name[0], l.name[1])}
          </button>`,
        )}
      </p>
      <p class="fine">
        ${I.T("Full supports often fit WIDA levels 1–2, some supports levels 3–4, and on my own + stretch levels 5–6 and fluent writers. Use what you see in class, not the label.", "Todos los apoyos suelen servir para los niveles WIDA 1–2, algunos apoyos para 3–4 y por mi cuenta + reto para 5–6 y escritores con fluidez. Guíese por lo que ve en clase, no por la etiqueta.")}
      </p>
    </div>
    <p class="fine twr-teacher-status" role="status" aria-live="polite" data-twr-copy-status></p>
  </section>`;
}

/** Today's lesson, one tap to practice: every skill that practises it opens on its questions (?lesson=&go=practice),
 *  showing only that lesson's questions when the set has at least MIN_FOCUS_ITEMS of them (focus.js). */
function lessonsHTML(I, pack, band) {
  const bySlug = new Map(pack.sets.map((s) => [s.slug, s]));
  return html`<section class="twr-unit-lessons" aria-labelledby="twrUnitLessonsH">
    <h2 id="twrUnitLessonsH">${I.T("Practice by lesson", "Práctica por lección")}</h2>
    <p class="fine">
      ${I.T("Pick today's lesson. Each skill opens straight to the questions, using sentences from that lesson.", "Elige la lección de hoy. Cada destreza abre directo en las preguntas, con oraciones de esa lección.")}
    </p>
    <ol class="twr-lesson-cards">
      ${pack.lessons.map((l, i) => {
        const sets = l.sets.map((slug) => bySlug.get(slug)).filter(Boolean);
        const link = (s) =>
          withQuery(lensHref(`/${s.slug}/${s.id}`, band), { lesson: i + 1, go: "practice" });
        return html`<li class="twr-lesson-card">
          <h3>${icon("bookmark")} <span lang="en">${l.title}</span></h3>
          <ul class="twr-lesson-skills">
            ${sets.map((s) => {
              const n = lessonItemCount(s, l.title);
              const own = n >= MIN_FOCUS_ITEMS;
              const done = isDone(own ? `${s.id}~l${i + 1}` : s.id);
              return html`<li>
                <a class="twr-lesson-skill ${done ? "is-done" : ""}" href="${link(s)}">
                  <span class="twr-lesson-skill-t"
                    >${done ? icon("check") : icon("play")}
                    ${I.T(STRATEGIES[s.slug].title[0], STRATEGIES[s.slug].title[1])}</span
                  >
                  <span class="twr-lesson-skill-m"
                    >${own ? I.T(`${n} questions from this lesson`, `${n} preguntas de esta lección`) : I.T("Whole-unit set, mixed lessons", "Conjunto de toda la unidad, lecciones mezcladas")}</span
                  >
                </a>
              </li>`;
            })}
          </ul>
        </li>`;
      })}
    </ol>
  </section>`;
}

/** The unit page body. `lens` is the hub lens (teacher bar on with ?from=teacher). */
export function unitPageHTML(I, pack, lens) {
  const { unit } = pack;
  const band = unit.band;
  const done = pack.sets.filter((s) => isDone(s.id)).length;
  const next = pack.sets.find((s) => !isDone(s.id)) || pack.sets[0];
  const first = next ? lensHref(`/${next.slug}/${next.id}`, band) : "";
  return html`<section class="prep-picker twr-strategy twr-unit" aria-labelledby="twrUnitH">
      <header class="prep-skill-head">
        <p class="prep-eyebrow">
          ${icon("writing")} TWR ·
          ${I.T(`${gradeName(unit.grade)} ${unit.subject}`, `${gradeNameEs(unit.grade)} · ${SUBJECT_ES[unit.subject] || unit.subject}`)}
          · ${I.T(`Unit ${unit.number}`, `Unidad ${unit.number}`)}${unit.curriculum ? html` · <span lang="en">${unit.curriculum}</span>` : ""}
        </p>
        <h1 id="twrUnitH" tabindex="-1" lang="en">${unit.title}</h1>
        <p class="prep-lede">
          ${I.T(`Writing practice built from this unit's lessons. Six short sets move from strong sentences to a full paragraph: "${unit.writing}"`, `Práctica de escritura hecha con las lecciones de esta unidad. Seis conjuntos cortos van de oraciones fuertes a un párrafo completo: "${unit.writing}"`)}
        </p>
        <div class="prep-path-bar">
          <span class="prep-path-stat"
            >${icon("medal")}
            ${I.T(`${done} of ${pack.sets.length} sets finished on this device`, `${done} de ${pack.sets.length} conjuntos terminados en este dispositivo`)}</span
          >
          ${first ? html`<a class="btn btn-primary small" href="${first}">${done > 0 && done < pack.sets.length ? I.T("Continue", "Continuar") : I.T("Start", "Empezar")} ${icon("arrow-right")}</a>` : ""}
        </div>
      </header>
    ${teacherHTML(I, pack, band, lens, first)} ${lessonsHTML(I, pack, band)}
    <h2 class="twr-sets-h">
      ${I.T("The whole unit, skill by skill", "Toda la unidad, destreza por destreza")}
      <span
        >${I.T("In learning order: sentence skills first, then a paragraph.", "En orden de aprendizaje: primero las oraciones y luego un párrafo.")}</span
      >
    </h2>
    <ul class="prep-sets twr-sets twr-unit-sets">
      ${pack.sets.map((s, i) => {
        const isOn = isDone(s.id);
        const stage = stageOf(s.slug);
        return html`<li class="prep-set ${isOn ? "is-done" : ""}">
          <a href="${lensHref(`/${s.slug}/${s.id}`, band)}">
            <span class="prep-set-step"
              ><span class="prep-set-node" aria-hidden="true">${isOn ? icon("check") : i + 1}</span
              ><span class="prep-set-title"
                >${I.T(STRATEGIES[s.slug].title[0], STRATEGIES[s.slug].title[1])}</span
              ></span
            >
            <span class="prep-set-meta"
              >${stage ? I.T(stage.title[0], stage.title[1]) : ""} ·
              ${I.T(`about ${s.minutes} min`, `unos ${s.minutes} min`)}</span
            >
            ${s.lessons?.length ? html`<span class="twr-unit-set-lessons"><span>${I.T("Lessons:", "Lecciones:")}</span> <span lang="en">${s.lessons.join(" · ")}</span></span>` : ""}
            ${isOn ? html`<span class="prep-set-done">${icon("check")} ${I.T("Done on this device", "Hecho en este dispositivo")}</span>` : ""}
            <span class="prep-set-go"
              >${isOn ? I.T("Practice again", "Practicar otra vez") : I.T("Start", "Empezar")}
              ${icon("arrow-right")}</span
            >
          </a>
          <a class="twr-quick" href="${withQuery(lensHref(`/${s.slug}/${s.id}`, band), { go: "practice" })}"
            >${icon("play")}
            ${I.T(`Practice now: ${STRATEGIES[s.slug].title[0]}`, `Practicar ya: ${STRATEGIES[s.slug].title[1]}`)}</a
          >
        </li>`;
      })}
    </ul>
    </section>`;
}
