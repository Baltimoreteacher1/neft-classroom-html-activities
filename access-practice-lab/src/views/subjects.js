// Learn English in every class.
//   /subjects[?grades=]              the four subjects for a grade, with how much practice each one has
//   /subjects/<id>[?grades=]         one subject: the language of that class (WIDA key language uses and sentence
//                                    frames at three support choices), its words, every practice item the site has for
//                                    it, Math Literacy skills (math), deeper places, and "Talk about it at home" (#home)
// Nothing here is new practice: the lists come from content/subjects-index.json (tools/generate-lp-subjects.mjs) and
// every link opens a page that already exists. Authored text lives in src/subjects/model.js.
import { crumbsHTML } from "../components.js";
import { loadSubjects } from "../content.js";
import { GRADE_PICKS } from "../grade-bands.js";
import { i18nFor } from "../i18n.js";
import { DEST_BY_ID } from "../sitemap.js";
import {
  PRACTICE_KIND,
  SUBJECTS,
  SUBJECT_BY_ID,
  deeperFor,
  isEarly,
  mathGradeLabel,
  mathSkillLinks,
  orderedPractice,
  practiceHref,
} from "../subjects/model.js";
import { BASE, ensureStylesheet, html, icon } from "../util.js";

const LEVELS = [
  ["A", ["More support", "Más apoyo"]],
  ["B", ["Some support", "Algo de apoyo"]],
  ["C", ["More on my own", "Más por mi cuenta"]],
];
const PRACTICE_SHOWN = 8;
const SKILLS_SHOWN = 4;

const subjectHref = (id, band, hash = "") =>
  `${BASE}/subjects/${id}?grades=${encodeURIComponent(band)}${hash}`;
const destHref = (d, band) =>
  d.href.startsWith("/")
    ? d.href
    : `${BASE}/${d.href}${d.href.includes("?") ? "&" : "?"}grades=${encodeURIComponent(band)}`;

/** The grade chips: one per Student Hub grade pick, each opening the same page for that grade's content band. */
function gradesHTML(I, band, hrefFor) {
  return html`<nav class="sub-grades" aria-label="${I.S("Grade", "Grado")}">
    ${GRADE_PICKS.map((p) => {
      const b = p.content[0];
      return html`<a
        class="sub-grade"
        href="${hrefFor(b)}"
        aria-current="${b === band ? "true" : "false"}"
        data-subject-grade="${b}"
        >${I.T(p.name[0], p.name[1])}</a
      >`;
    })}
  </nav>`;
}

const countOf = (entry) => (entry?.practice?.length || 0) + (entry?.skills?.length || 0);

function hubHTML(I, band, data) {
  return html`<article class="sub-page" aria-labelledby="subTitle">
    ${crumbsHTML(
      [
        [I.S("Home", "Inicio"), `${BASE}/?grades=${band}`],
        [I.S("Learn in every class", "Aprende en cada clase"), null],
      ],
      { i18n: I },
    )}
    <header class="sub-head">
      <p class="sub-eyebrow">${I.T("English for every class", "Inglés para cada clase")}</p>
      <h1 id="subTitle" tabindex="-1">
        ${I.T("Learn English in every class", "Aprende inglés en cada clase")}
      </h1>
      <p class="lead">
        ${I.T(
          "Math, science, social studies and reading all have their own words and their own ways of talking. Pick a class to practice its language, use its sentence starters, and take a question home.",
          "Matemáticas, ciencias, estudios sociales y lectura tienen sus propias palabras y formas de hablar. Elige una clase para practicar su lenguaje, usar sus inicios de oración y llevar una pregunta a casa.",
        )}
      </p>
      ${gradesHTML(I, band, (b) => `${BASE}/subjects?grades=${encodeURIComponent(b)}`)}
    </header>
    <ul class="sub-cards" role="list">
      ${SUBJECTS.map((s) => {
        const n = countOf(data.bands?.[band]?.[s.id]);
        return html`<li class="sub-card is-${s.id}">
          <a href="${subjectHref(s.id, band)}" data-subject="${s.id}">
            <span class="sub-card-name">${I.T(...s.name)}</span>
            <span class="sub-card-line">${I.T(...s.line)}</span>
            <span class="sub-card-meta"
              >${n ? I.T(`${n} ways to practice`, `${n} formas de practicar`) : I.T("Sentence starters and family talk", "Inicios de oración y charla en familia")}</span
            >
            <span class="sub-go" aria-hidden="true">${icon("arrow-right")}</span>
          </a>
        </li>`;
      })}
    </ul>
    <section class="sub-why" aria-labelledby="subWhyTitle">
      <h2 id="subWhyTitle">
        ${I.T("Why language for each class?", "¿Por qué lenguaje para cada clase?")}
      </h2>
      <p>
        ${I.T(
          "Students build English by using it to learn something real. The WIDA English Language Development Standards name the language of each subject: explaining a math strategy, arguing a science claim with data, using a source in social studies, retelling and analyzing a text in language arts. Each page here follows that framework.",
          "Los estudiantes desarrollan el inglés cuando lo usan para aprender algo real. Los estándares de desarrollo del idioma inglés de WIDA nombran el lenguaje de cada materia: explicar una estrategia de matemáticas, argumentar una afirmación de ciencias con datos, usar una fuente en estudios sociales, y volver a contar y analizar un texto en artes del lenguaje. Cada página sigue ese marco.",
        )}
      </p>
      <p class="fine">
        ${I.T("Practice here is classroom practice. It does not measure a WIDA proficiency level.", "La práctica aquí es práctica de clase. No mide un nivel de dominio de WIDA.")}
      </p>
    </section>
  </article>`;
}

function framesHTML(I, subject, band) {
  const set = subject.frames[isEarly(band) ? "early" : "upper"];
  return html`<section class="sub-lang" aria-labelledby="subLangTitle">
    <h2 id="subLangTitle">${I.T("The language of this class", "El lenguaje de esta clase")}</h2>
    <p class="sub-eld">${I.T(...subject.eld)}</p>
    <ul
      class="sub-uses"
      role="list"
      aria-label="${I.S("What you do with language in this class", "Lo que haces con el lenguaje en esta clase")}"
    >
      ${subject.uses.map((u) => html`<li>${icon("conversation")} <span>${I.T(...u)}</span></li>`)}
    </ul>
    <h3 class="sub-h3">${I.T("Sentence starters", "Inicios de oración")}</h3>
    <p class="fine">
      ${I.T("Pick the help you want today. Every column asks the same thinking.", "Elige la ayuda que quieres hoy. Cada columna pide el mismo razonamiento.")}
    </p>
    <div class="sub-frames">
      ${LEVELS.map(
        ([lv, label]) =>
          html`<section class="sub-frame-col is-${lv}" aria-label="${I.S(...label)}">
            <h4>${I.T(...label)}</h4>
            <ul role="list">
              ${set[lv].map((f) => html`<li class="sub-frame">${I.TARGET(f[0], f[1])}</li>`)}
            </ul>
          </section>`,
      )}
    </div>
  </section>`;
}

function wordsHTML(I, words) {
  if (!words?.length) return "";
  return html`<section class="sub-words" aria-labelledby="subWordsTitle">
    <h2 id="subWordsTitle">${I.T("Words for this class", "Palabras para esta clase")}</h2>
    <p class="fine">
      ${I.T("These words come from the practice on this page.", "Estas palabras vienen de la práctica de esta página.")}
    </p>
    <ul class="sub-word-list" role="list">
      ${words.map((w) => html`<li class="sub-word" lang="en">${w.es ? I.TARGET(w.term, w.es) : w.term}</li>`)}
    </ul>
  </section>`;
}

function practiceItemHTML(I, item, band) {
  const k = PRACTICE_KIND[item.kind];
  const title =
    item.kind === "cycle" && item.titleEs
      ? I.T(item.title, item.titleEs)
      : html`<span lang="en">${item.title}</span>`;
  return html`<li class="sub-item is-${item.kind}">
    <a href="${practiceHref(BASE, item, band)}" data-subject-practice="${item.kind}">
      <span class="sub-item-ico" aria-hidden="true">${icon(k.icon)}</span>
      <span class="sub-item-text"
        ><strong>${title}</strong
        ><span
          >${I.T(...k.label)}${item.domain ? html` · ${item.domain}` : ""}${item.time ? html` · ${item.time}` : ""}</span
        ></span
      >
      <span class="sub-go" aria-hidden="true">${icon("chevron-right")}</span>
    </a>
  </li>`;
}

function practiceHTML(I, list, band) {
  if (!list.length) return "";
  const items = orderedPractice(list);
  const first = items.slice(0, PRACTICE_SHOWN);
  const rest = items.slice(PRACTICE_SHOWN);
  return html`<section class="sub-practice" aria-labelledby="subPracticeTitle">
    <h2 id="subPracticeTitle">${I.T("Practice for this class", "Práctica para esta clase")}</h2>
    <ul class="sub-items" role="list">
      ${first.map((it) => practiceItemHTML(I, it, band))}
    </ul>
    ${
      rest.length
        ? html`<details class="sub-more">
            <summary>${I.T(`Show ${rest.length} more`, `Mostrar ${rest.length} más`)}</summary>
            <ul class="sub-items" role="list">
              ${rest.map((it) => practiceItemHTML(I, it, band))}
            </ul>
          </details>`
        : ""
    }
  </section>`;
}

function skillsHTML(I, skills) {
  if (!skills?.length) return "";
  const grades = [...new Set(skills.map((s) => s.grade))];
  return html`<section class="sub-skills" aria-labelledby="subSkillsTitle">
    <h2 id="subSkillsTitle">
      ${I.T("Math skills, in words", "Destrezas de matemáticas, en palabras")}
    </h2>
    <p class="fine">
      ${I.T(
        "Read a word problem, build a model, and explain it. Each skill also has a family page in English and Spanish.",
        "Lee un problema, construye un modelo y explícalo. Cada destreza también tiene una página para la familia en inglés y español.",
      )}
    </p>
    ${grades.map((g) => {
      const list = skills.filter((s) => s.grade === g);
      const row = (s) => {
        const l = mathSkillLinks(BASE, s.id);
        return html`<li class="sub-skill">
          <span class="sub-skill-name" lang="en">${s.title}</span>
          <span class="sub-skill-links">
            <a href="${l.learn}" data-subject-skill="learn">${I.T("Learn", "Aprender")}</a>
            <a href="${l.play}" data-subject-skill="play">${I.T("Play", "Jugar")}</a>
            <a href="${l.family}" data-subject-skill="family"
              >${I.T("Family page", "Para la familia")}</a
            >
          </span>
        </li>`;
      };
      return html`<div class="sub-skill-grade">
        <h3 class="sub-h3">${I.T(...mathGradeLabel(g))}</h3>
        <ul class="sub-skill-list" role="list">
          ${list.slice(0, SKILLS_SHOWN).map(row)}
        </ul>
        ${
          list.length > SKILLS_SHOWN
            ? html`<details class="sub-more">
                <summary>
                  ${I.T(`Show ${list.length - SKILLS_SHOWN} more`, `Mostrar ${list.length - SKILLS_SHOWN} más`)}
                </summary>
                <ul class="sub-skill-list" role="list">
                  ${list.slice(SKILLS_SHOWN).map(row)}
                </ul>
              </details>`
            : ""
        }
      </div>`;
    })}
  </section>`;
}

function deeperHTML(I, subject, band) {
  const list = deeperFor(subject, band, DEST_BY_ID);
  if (!list.length) return "";
  return html`<section class="sub-deeper" aria-labelledby="subDeeperTitle">
    <h2 id="subDeeperTitle">${I.T("Go deeper", "Profundiza")}</h2>
    <ul class="sub-deeper-list" role="list">
      ${list.map(
        (d) =>
          html`<li>
            <a href="${destHref(d, band)}" data-subject-deeper="${d.id}"
              ><strong>${I.T(d.title[0], d.title[1])}</strong
              ><span>${I.T(d.text[0], d.text[1])}</span></a
            >
          </li>`,
      )}
    </ul>
  </section>`;
}

function homeHTML(I, subject, band) {
  return html`<section class="sub-home" id="home" aria-labelledby="subHomeTitle" tabindex="-1">
    <div class="sub-home-head">
      <span class="sub-home-ico" aria-hidden="true">${icon("families")}</span>
      <div>
        <h2 id="subHomeTitle">${I.T("Talk about it at home", "Hablen de esto en casa")}</h2>
        <p>
          ${I.T(
            "Ask in any language your family speaks. Talking about school in your home language helps your child understand the ideas, and the English words follow.",
            "Pregunten en el idioma que hablan en casa. Hablar de la escuela en su idioma ayuda a su hijo o hija a entender las ideas, y las palabras en inglés llegan después.",
          )}
        </p>
      </div>
    </div>
    <ol class="sub-home-list">
      ${subject.home.map((q) => html`<li>${I.T(q[0], q[1])}</li>`)}
    </ol>
    <p class="sub-home-more">
      <a
        class="btn"
        href="${BASE}/family-start?grades=${encodeURIComponent(band)}"
        data-subject-family
        >${icon("families")} ${I.T("More for families", "Más para familias")}</a
      >
    </p>
  </section>`;
}

function subjectHTML(I, subject, band, entry) {
  const others = SUBJECTS.filter((s) => s.id !== subject.id);
  return html`<article class="sub-page is-${subject.id}" aria-labelledby="subTitle">
    ${crumbsHTML(
      [
        [I.S("Home", "Inicio"), `${BASE}/?grades=${band}`],
        [I.S("Learn in every class", "Aprende en cada clase"), `${BASE}/subjects?grades=${band}`],
        [I.S(...subject.name), null],
      ],
      { i18n: I },
    )}
    <header class="sub-head sub-head-subject">
      <p class="sub-eyebrow">
        ${I.T("Learn English in every class", "Aprende inglés en cada clase")}
      </p>
      <h1 id="subTitle" tabindex="-1">${I.T(...subject.name)}</h1>
      <p class="lead">${I.T(...subject.line)}</p>
      ${gradesHTML(I, band, (b) => subjectHref(subject.id, b))}
      <p class="sub-jump">
        <a href="#home" data-subject-jump="home"
          >${icon("families")}
          ${I.T("Family questions for this class", "Preguntas para la familia")}</a
        >
      </p>
    </header>
    ${framesHTML(I, subject, band)} ${practiceHTML(I, entry?.practice || [], band)}
    ${skillsHTML(I, entry?.skills)} ${wordsHTML(I, entry?.words)} ${deeperHTML(I, subject, band)}
    ${homeHTML(I, subject, band)}
    <nav class="sub-others" aria-label="${I.S("Other classes", "Otras clases")}">
      ${others.map((s) => html`<a class="sub-other is-${s.id}" href="${subjectHref(s.id, band)}">${I.T(...s.name)} ${icon("arrow-right")}</a>`)}
    </nav>
  </article>`;
}

export async function render(ctx) {
  const I = i18nFor(ctx);
  const route = ctx.route || {};
  const band = ctx.band;
  const subject = route.id ? SUBJECT_BY_ID[route.id] : null;
  const [data] = await Promise.all([loadSubjects(), ensureStylesheet("subjects.css")]);
  if (route.id && !subject) {
    return {
      title: I.S("Class not found", "Clase no encontrada"),
      html: html`<article class="sub-page">
        <h1 tabindex="-1">${I.T("We could not find that class", "No encontramos esa clase")}</h1>
        <p>
          <a class="btn btn-primary" href="${BASE}/subjects?grades=${band}"
            >${I.T("See every class", "Ver todas las clases")}</a
          >
        </p>
      </article>`,
    };
  }
  if (!subject) {
    return {
      title: I.S("Learn English in every class", "Aprende inglés en cada clase"),
      html: hubHTML(I, band, data),
    };
  }
  return {
    title: I.S(
      `${subject.name[0]}: learn English in this class`,
      `${subject.name[1]}: aprende inglés en esta clase`,
    ),
    html: subjectHTML(I, subject, band, data.bands?.[band]?.[subject.id]),
  };
}

/** A family link (#home) lands on the family questions. */
export function mount(root) {
  if (location.hash === "#home") root.querySelector("#home")?.focus({ preventScroll: false });
}
