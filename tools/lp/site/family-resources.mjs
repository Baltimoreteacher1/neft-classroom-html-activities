// Publisher-grade Family Resources Hub (/access-guide/families/resources/) and
// Interactive Family–Teacher Conference Prep & Bring-Along Sheet (/access-guide/families/conference-guide/).
// Supports interactive HTML use on any device, print-to-PDF, and direct .pdf + .docx downloads per grade band.
// All interactive logic lives in lp/assets/family-resources.js (CSP script-src 'self', zero inline JS/CSS).
import { art } from "./atlas.mjs";
import { icon } from "./icons.mjs";
import { onPageDisclaimer } from "./practice.mjs";
import { html, raw } from "./util.mjs";

const bi = (en, es) =>
  html`<span class="fr-bi"><span class="fr-en" lang="en">${en}</span><span class="fr-es" lang="es">${es}</span></span>`;

const biObj = (obj) => bi(obj.en, obj.es);

const GRADE_ART = {
  "k-1": "grade-k-1",
  "2-3": "grade-2-3",
  "4-5": "grade-4-5",
  "6-8": "grade-6-8",
};

const SUBJ_TONE = {
  ela: "teal",
  math: "navy",
  science: "green",
  social: "amber",
  esol: "teal",
  sel: "coral",
};

export const familyResourcesHero = () => ({
  size: "lg",
  eyebrow: { t: "For families · K–8", k: "fr.eyebrow" },
  title: [
    { t: "Clear, helpful", k: "fr.h1a" },
    { t: "Family Resources", em: true, k: "fr.h1b" },
    { t: "for every grade.", k: "fr.h1c" },
  ],
  lede: {
    t: "Practical tools for school conferences, understanding what your child is learning, calm home routines, and knowing your rights — organized by grade so it is never overwhelming.",
    k: "fr.lede",
  },
  scene: "scene-families",
});

export const conferenceGuideHero = () => ({
  size: "lg",
  eyebrow: { t: "Family Resources · Interactive HTML, PDF & Word", k: "fr.conf.eyebrow" },
  title: [
    { t: "Family–Teacher", k: "fr.conf.h1a" },
    { t: "Conference", em: true, k: "fr.conf.h1b" },
    { t: "Reference Sheet.", k: "fr.conf.h1c" },
  ],
  lede: {
    t: "Pick your child's grade, tap the questions you want to ask, and bring it on your phone — or download a print-ready PDF or editable Word (.docx) sheet. Private on your device.",
    k: "fr.conf.lede",
  },
  mini: true,
});

function langBar(idPrefix) {
  const modes = [
    { id: "en", label: "English" },
    { id: "es", label: "Español" },
    { id: "bilingual", label: "Both · Ambos" },
  ];
  return html`<div class="fr-lang-bar no-print" role="group" aria-labelledby="${idPrefix}-lang-label">
    <span class="fr-lang-title" id="${idPrefix}-lang-label">${bi("Reading language:", "Idioma:")}</span>
    <div class="fr-seg">
      ${modes.map(
        (m) =>
          html`<button type="button" class="fr-seg-btn" data-fr-mode="${m.id}" aria-pressed="${m.id === "en" ? "true" : "false"}">${m.label}</button>`,
      )}
    </div>
  </div>`;
}

function gradeCardGrid(grades, idPrefix) {
  return html`<section class="fr-grade-strip no-print" aria-labelledby="${idPrefix}-grade-h">
    <div class="fr-strip-head">
      <div>
        <p class="fr-step-tag">${bi("Step 1", "Paso 1")}</p>
        <h2 id="${idPrefix}-grade-h">${bi("Choose your child's grade", "Elija el grado de su hijo o hija")}</h2>
      </div>
      ${langBar(idPrefix)}
    </div>
    <div class="fr-grade-cards" role="group" aria-labelledby="${idPrefix}-grade-h">
      ${grades.map(
        (g, idx) =>
          html`<button type="button" class="fr-grade-card" data-fr-grade="${g.id}" aria-pressed="${idx === 0 ? "true" : "false"}">
            <span class="fr-grade-art" aria-hidden="true">${art(GRADE_ART[g.id] || "grade-k-1", { cls: "fr-grade-svg" })}</span>
            <span class="fr-grade-meta">
              <strong class="fr-grade-short">${g.short}</strong>
              <span class="fr-grade-name">${biObj(g.label)}</span>
            </span>
          </button>`,
      )}
    </div>
  </section>`;
}

export function familyResourcesPage(data) {
  const fr = data.familyResources;
  return html`<div class="wrap at-main fr-root" data-fr-page="hub" data-fr-view="en" data-fr-active-grade="k-1" data-fr-shelf="learn">
  ${gradeCardGrid(fr.grades, "hub")}

  <section class="fr-quick-starts" aria-labelledby="fr-quick-starts-title">
    <div class="fr-quick-starts-heading">
      <div>
        <h2 id="fr-quick-starts-title">${bi("Where would you like to start?", "¿Por dónde le gustaría empezar?")}</h2>
        <p>${bi("Choose one small step. You can come back to the rest later.", "Elija un paso pequeño. Puede volver a lo demás después.")}</p>
      </div>
      <span class="fr-quick-starts-note">${bi("Free · No account · Your language", "Gratis · Sin cuenta · En su idioma")}</span>
    </div>
    <div class="fr-quick-start-grid">
      <a class="fr-start-card fr-start-card--meeting" href="/access-guide/families/conference-guide/?grade=k-1" data-fr-conference-link>
        <span class="fr-start-icon">${raw(icon("teacher", { cls: "fr-start-glyph" }))}</span>
        <span class="fr-start-copy">
          <strong>${bi("Prepare for a school meeting", "Prepárese para una reunión escolar")}</strong>
          <span>${bi("Choose questions and keep private notes on your device.", "Elija preguntas y guarde notas privadas en su dispositivo.")}</span>
          <span class="fr-start-action">${bi("Open the conference planner", "Abrir el planificador de reuniones")}</span>
        </span>
      </a>
      <a class="fr-start-card fr-start-card--practice" href="/access-practice-lab/family-start?pick=K&grades=K" data-fr-lab-link>
        <span class="fr-start-icon">${raw(icon("practice", { cls: "fr-start-glyph" }))}</span>
        <span class="fr-start-copy">
          <strong>${bi("Practice something together", "Practiquen algo juntos")}</strong>
          <span>${bi("Find a short activity matched to your child's grade.", "Encuentre una actividad breve para el grado de su hijo o hija.")}</span>
          <span class="fr-start-action">${bi("Choose an activity", "Elegir una actividad")}</span>
        </span>
      </a>
      <button class="fr-start-card fr-start-card--routine" type="button" data-fr-open-shelf="routines">
        <span class="fr-start-icon">${raw(icon("sunrise", { cls: "fr-start-glyph" }))}</span>
        <span class="fr-start-copy">
          <strong>${bi("Make tonight a little easier", "Haga que esta noche sea más sencilla")}</strong>
          <span>${bi("Try a flexible home routine. No timers or pressure.", "Pruebe una rutina flexible en casa, sin cronómetros ni presión.")}</span>
          <span class="fr-start-action">${bi("See the home routine", "Ver la rutina para casa")}</span>
        </span>
      </button>
      <button class="fr-start-card fr-start-card--print" type="button" data-fr-open-shelf="printables">
        <span class="fr-start-icon">${raw(icon("print", { cls: "fr-start-glyph" }))}</span>
        <span class="fr-start-copy">
          <strong>${bi("Get a guide to keep", "Lleve una guía consigo")}</strong>
          <span>${bi("Find a printable guide for your child's grade or your next meeting.", "Busque una guía para el grado de su hijo o hija o para su próxima reunión.")}</span>
          <span class="fr-start-action">${bi("Browse family guides", "Ver las guías para familias")}</span>
        </span>
      </button>
    </div>
  </section>

  <section class="fr-feature" aria-labelledby="fr-spot-title">
    <div class="fr-feature-art" aria-hidden="true">${art("aud-family", { cls: "fr-feature-svg", eager: true })}</div>
    <div class="fr-feature-body">
      <p class="fr-kicker-pill">${bi("Featured Family Support · Updated for", "Apoyo destacado · Listo para")} <strong data-fr-active-label>K–1</strong></p>
      <h2 id="fr-spot-title">${bi("Family–Teacher Conference Kit", "Kit para Conferencia Familia–Maestro")}</h2>
      <p class="fr-feature-lead">${bi(
        "Walk into your next school conference feeling calm, heard, and prepared. Pick your questions by subject, add private notes on your phone, or grab a ready-to-print sheet.",
        "Llegue a su próxima conferencia escolar con tranquilidad y preparación. Elija preguntas por materia, agregue notas en su teléfono o descargue una hoja lista para imprimir.",
      )}</p>
      <div class="fr-format-row">
        <a class="btn btn-primary fr-cta-main" href="/access-guide/families/conference-guide/?grade=k-1" data-fr-conference-link>
          <span>${bi("Open Interactive Form (On Your Device)", "Abrir formulario interactivo (en su dispositivo)")}</span>
          <span aria-hidden="true">→</span>
        </a>
        <a class="btn secondary fr-dl-btn" href="/lp/assets/downloads/conference-guide-k-1.pdf" download data-fr-pdf-link>
          <span class="fr-dl-tag">PDF</span>
          <span>${bi("Download PDF", "Descargar PDF")}</span>
        </a>
        <a class="btn secondary fr-dl-btn" href="/lp/assets/downloads/conference-guide-k-1.docx" download data-fr-docx-link>
          <span class="fr-dl-tag fr-dl-tag--doc">DOCX</span>
          <span>${bi("Download Word", "Descargar Word")}</span>
        </a>
      </div>
      <p class="fr-trust-line">${bi(
        "✓ Free & private — nothing leaves your device · Includes Reading, Math, Science, Social Studies, ESOL & Well-Being",
        "✓ Gratis y privado — nada sale de su dispositivo · Incluye Lectura, Matemáticas, Ciencias, Estudios Sociales, ESOL y Bienestar",
      )}</p>
    </div>
  </section>

  <section class="fr-shelves" aria-labelledby="fr-shelf-h">
    <div class="fr-strip-head">
      <div>
        <p class="fr-step-tag">${bi("Step 2", "Paso 2")}</p>
        <h2 id="fr-shelf-h">${bi("Pick what you need today", "Elija lo que necesita hoy")}</h2>
      </div>
    </div>
    <div class="fr-shelf-tabs" role="tablist" aria-label="Family resource categories">
      <button type="button" role="tab" class="fr-shelf-tab" id="tab-learn" aria-controls="panel-learn" aria-selected="true" data-fr-shelf-btn="learn">
        <span class="fr-tab-num" aria-hidden="true">01</span>
        <strong>${bi("What My Child Learns", "Qué aprende mi hijo(a)")}</strong>
        <span class="fr-tab-sub">${bi("6 subjects & at-home tips", "6 materias e ideas en casa")}</span>
      </button>
      <button type="button" role="tab" class="fr-shelf-tab" id="tab-routines" aria-controls="panel-routines" aria-selected="false" data-fr-shelf-btn="routines">
        <span class="fr-tab-num" aria-hidden="true">02</span>
        <strong>${bi("10-Min Home Helpers", "Ayudas de 10 min")}</strong>
        <span class="fr-tab-sub">${bi("Interactive routine & reading", "Rutina interactiva y lectura")}</span>
      </button>
      <button type="button" role="tab" class="fr-shelf-tab" id="tab-messages" aria-controls="panel-messages" aria-selected="false" data-fr-shelf-btn="messages">
        <span class="fr-tab-num" aria-hidden="true">03</span>
        <strong>${bi("Message the Teacher", "Mensajes al maestro")}</strong>
        <span class="fr-tab-sub">${bi("Auto-filled templates to copy", "Plantillas listas para copiar")}</span>
      </button>
      <button type="button" role="tab" class="fr-shelf-tab" id="tab-rights" aria-controls="panel-rights" aria-selected="false" data-fr-shelf-btn="rights">
        <span class="fr-tab-num" aria-hidden="true">04</span>
        <strong>${bi("School Terms & Rights", "Términos y derechos")}</strong>
        <span class="fr-tab-sub">${bi("Plain glossary & free interpreter", "Glosario e intérprete gratis")}</span>
      </button>
      <button type="button" role="tab" class="fr-shelf-tab" id="tab-printables" aria-controls="panel-printables" aria-selected="false" data-fr-shelf-btn="printables">
        <span class="fr-tab-num" aria-hidden="true">05</span>
        <strong>${bi("Take-Home Printables", "Guías para llevar a casa")}</strong>
        <span class="fr-tab-sub">${bi("Grade guides, routines & ready-to-send letters", "Guías por grado, rutinas y cartas listas")}</span>
      </button>
    </div>

    <div class="fr-shelf-panel" id="panel-learn" role="tabpanel" aria-labelledby="tab-learn" data-fr-shelf-panel="learn">
      ${fr.grades.map(
        (
          g,
          idx,
        ) => html`<div class="fr-grade-panel" data-fr-grade-panel="${g.id}"${idx > 0 ? raw(" hidden") : ""}>
          <div class="fr-grade-callout">
            <strong>${biObj(g.label)}</strong>
            <p>${biObj(g.summary)}</p>
          </div>
          <div class="fr-card-grid">
            ${g.subjects.map(
              (s) => html`<article class="fr-card fr-card--${SUBJ_TONE[s.id] || "teal"}">
                <h3>${biObj(s.name)}</h3>
                <p class="fr-card-focus"><strong>${bi("In class:", "En clase:")}</strong> ${biObj(s.focus)}</p>
                <p class="fr-card-home"><strong>${bi("Try at home:", "Pruebe en casa:")}</strong> ${biObj(s.atHome)}</p>
                <details class="fr-details">
                  <summary>${bi("Conference questions", "Preguntas para la conferencia")}</summary>
                  <ul>
                    ${s.questions.map((q) => html`<li>${bi(q.en, q.es)}</li>`)}
                  </ul>
                </details>
              </article>`,
            )}
          </div>
          <div class="fr-panel-foot">
            <a class="btn btn-primary" href="/access-guide/families/conference-guide/?grade=${g.id}">${bi(`Build my ${g.short} Conference Sheet`, `Armar mi hoja de conferencia (${g.short})`)} <span aria-hidden="true">→</span></a>
            <a class="btn secondary" href="/lp/assets/downloads/conference-guide-${g.id}.pdf" download>${bi(`Download ${g.short} PDF`, `Descargar PDF (${g.short})`)}</a>
            <a class="btn secondary" href="/lp/assets/downloads/conference-guide-${g.id}.docx" download>${bi(`Download ${g.short} Word`, `Descargar Word (${g.short})`)}</a>
          </div>
        </div>`,
      )}
    </div>

    <div class="fr-shelf-panel" id="panel-routines" role="tabpanel" aria-labelledby="tab-routines" data-fr-shelf-panel="routines" hidden>
      ${fr.grades.map(
        (
          g,
          idx,
        ) => html`<div class="fr-grade-panel" data-fr-grade-panel="${g.id}"${idx > 0 ? raw(" hidden") : ""}>
          <div class="fr-two-col">
            <div class="fr-panel fr-routine-card">
              <div class="fr-routine-head">
                <h3>${biObj(g.homeRoutine.title)}</h3>
                <p class="muted">${bi("Tap each step as you do it tonight — no timers, no rush.", "Toque cada paso al hacerlo hoy — sin cronómetros ni prisa.")}</p>
              </div>
              <ol class="fr-check-steps">
                ${g.homeRoutine.steps.map(
                  (st, sIdx) => html`<li>
                    <label class="fr-step-check">
                      <input type="checkbox" data-fr-routine="${g.id}-${sIdx}">
                      <span class="fr-step-time">${st.minutes}</span>
                      <span class="fr-step-body">${bi(st.en, st.es)}</span>
                    </label>
                  </li>`,
                )}
              </ol>
              <p class="fr-routine-done" data-fr-routine-done="${g.id}" hidden>${bi("Wonderful job tonight! Short, calm moments build lasting confidence.", "¡Excelente trabajo hoy! Los momentos cortos y tranquilos construyen confianza duradera.")}</p>
            </div>
            <div class="fr-panel">
              <h3>${bi("Reading together in any language", "Leer juntos en cualquier idioma")}</h3>
              <p class="muted">${bi("Talking about a story in your home language strengthens English reading too.", "Hablar sobre una historia en su idioma del hogar también fortalece la lectura en inglés.")}</p>
              <ul class="fr-prompt-cards">
                ${g.readingPrompts.map(
                  (rp) => html`<li>
                    <span class="fr-phase-pill">${biObj(rp.phase)}</span>
                    <span>${bi(rp.en, rp.es)}</span>
                  </li>`,
                )}
              </ul>
            </div>
          </div>
        </div>`,
      )}
      <div class="fr-subblock">
        <h3>${bi("4 helpful homework questions (without giving the answer)", "4 preguntas útiles para la tarea (sin dar la respuesta)")}</h3>
        <div class="fr-card-grid fr-card-grid--2">
          ${fr.homeworkCoaching.map(
            (item) => html`<div class="fr-mini-card">
              <p class="fr-quote">${biObj(item.question)}</p>
              <p class="muted">${biObj(item.why)}</p>
            </div>`,
          )}
        </div>
      </div>
    </div>

    <div class="fr-shelf-panel" id="panel-messages" role="tabpanel" aria-labelledby="tab-messages" data-fr-shelf-panel="messages" hidden>
      <div class="fr-msg-fill no-print">
        <p class="fr-msg-fill-title">${bi("Optional: type names once to auto-fill all 4 messages below (stays on your device)", "Opcional: escriba los nombres una vez para llenar los 4 mensajes abajo (se queda en su dispositivo)")}</p>
        <div class="fr-form-grid">
          <div class="fr-field">
            <label for="fr-msg-teacher">${bi("Teacher's name", "Nombre del maestro")}</label>
            <input type="text" id="fr-msg-teacher" placeholder="e.g., Ms. Rivera" data-fr-msg-var="teacher" autocomplete="off">
          </div>
          <div class="fr-field">
            <label for="fr-msg-child">${bi("Child's name", "Nombre de su hijo(a)")}</label>
            <input type="text" id="fr-msg-child" placeholder="e.g., Mateo" data-fr-msg-var="child" autocomplete="off">
          </div>
        </div>
      </div>
      <div class="fr-card-grid fr-card-grid--2">
        ${fr.messageTemplates.map(
          (m) => html`<article class="fr-card fr-msg-card">
            <h3>${biObj(m.title)}</h3>
            <div class="fr-msg-body">
              <p class="fr-en" lang="en" data-fr-msg-tpl-en="${m.en}">${m.en}</p>
              <p class="fr-es" lang="es" data-fr-msg-tpl-es="${m.es}">${m.es}</p>
            </div>
            <div class="fr-btn-row fr-btn-row--sm no-print">
              <button type="button" class="btn btn-primary btn-sm" data-fr-copy-card="en">${bi("Copy English", "Copiar inglés")}</button>
              <button type="button" class="btn secondary btn-sm" data-fr-copy-card="es" lang="es">${bi("Copy Spanish", "Copiar español")}</button>
            </div>
          </article>`,
        )}
      </div>
    </div>

    <div class="fr-shelf-panel" id="panel-rights" role="tabpanel" aria-labelledby="tab-rights" data-fr-shelf-panel="rights" hidden>
      <div class="fr-subblock">
        <h3>${bi("Your rights as a multilingual family", "Sus derechos como familia multilingüe")}</h3>
        <div class="fr-card-grid fr-card-grid--2">
          ${fr.familyRights.map(
            (r) => html`<article class="fr-card fr-card--warm">
              <h3>${biObj(r.title)}</h3>
              <p>${bi(r.en, r.es)}</p>
            </article>`,
          )}
        </div>
      </div>
      <div class="fr-subblock">
        <h3>${bi("Plain-language school glossary", "Glosario escolar en palabras sencillas")}</h3>
        <dl class="fr-glossary">
          ${fr.schoolTerms.map(
            (item) => html`<div class="fr-glossary-item">
              <dt>${item.term}</dt>
              <dd>${bi(item.en, item.es)}</dd>
            </div>`,
          )}
        </dl>
        <div class="fr-btn-row">
          <a class="btn secondary" href="/access-guide/scores/">${bi("How to read WIDA ACCESS scores", "Cómo leer los puntajes WIDA ACCESS")}</a>
          <a class="btn secondary" href="/access-guide/families/">${bi("WIDA ACCESS family guide", "Guía familiar sobre WIDA ACCESS")}</a>
        </div>
      </div>
    </div>

    <div class="fr-shelf-panel fr-printables" id="panel-printables" role="tabpanel" aria-labelledby="tab-printables" data-fr-shelf-panel="printables" hidden>
      <div class="fr-printables-intro">
        <div>
          <p class="fr-step-tag">${bi("Keep or share", "Guarde o comparta")}</p>
          <h3>${bi("Useful guides, ready when you need them", "Guías útiles, listas cuando las necesite")}</h3>
          <p>${bi("Choose a print-ready PDF or an editable Word file. These are free to use at home and do not require an account.", "Elija un PDF listo para imprimir o un archivo Word editable. Son gratis para usar en casa y no requieren una cuenta.")}</p>
        </div>
        <span class="fr-printables-stamp" aria-hidden="true">PDF<br>DOCX</span>
      </div>

      ${fr.grades.map(
        (
          g,
          idx,
        ) => html`<div class="fr-grade-panel" data-fr-grade-panel="${g.id}"${idx > 0 ? raw(" hidden") : ""}>
          <h4 class="fr-printables-grade">${bi("For", "Para")} ${biObj(g.label)}</h4>
          <div class="fr-card-grid fr-card-grid--2">
            <article class="fr-card fr-printable-card fr-card--teal">
              <span class="fr-printable-icon">${raw(icon("book", { cls: "fr-printable-glyph" }))}</span>
              <h3>${bi("Grade Guide for Families", "Guía del grado para familias")}</h3>
              <p>${bi("See what your child is learning, ways to help at home, useful math moves, matching English–Spanish words, and sentence starters.", "Vea qué aprende su hijo o hija, cómo apoyarle en casa, estrategias de matemáticas, palabras parecidas en inglés y español e inicios de oración.")}</p>
              <div class="fr-btn-row fr-btn-row--sm">
                <a class="btn btn-primary btn-sm" href="/lp/assets/downloads/grade-guide-${g.id}.pdf" download>${bi("PDF to print", "PDF para imprimir")}</a>
                <a class="btn secondary btn-sm" href="/lp/assets/downloads/grade-guide-${g.id}.docx" download>${bi("Editable Word", "Word editable")}</a>
              </div>
            </article>
            <article class="fr-card fr-printable-card fr-card--warm">
              <span class="fr-printable-icon fr-printable-icon--warm">${raw(icon("sunrise", { cls: "fr-printable-glyph" }))}</span>
              <h3>${bi("Calm Home Routine Kit", "Kit de rutinas tranquilas en casa")}</h3>
              <p>${bi("A flexible routine, a simple week plan, conversation prompts, and homework questions that help without giving answers. No timers or pressure.", "Una rutina flexible, un plan semanal sencillo, ideas para conversar y preguntas para apoyar la tarea sin dar las respuestas. Sin cronómetros ni presión.")}</p>
              <div class="fr-btn-row fr-btn-row--sm">
                <a class="btn btn-primary btn-sm" href="/lp/assets/downloads/home-routine-${g.id}.pdf" download>${bi("PDF to print", "PDF para imprimir")}</a>
                <a class="btn secondary btn-sm" href="/lp/assets/downloads/home-routine-${g.id}.docx" download>${bi("Editable Word", "Word editable")}</a>
              </div>
            </article>
          </div>
        </div>`,
      )}

      <div class="fr-subblock fr-all-family-guides">
        <h4>${bi("Helpful at every grade", "Útiles en todos los grados")}</h4>
        <div class="fr-card-grid fr-card-grid--3">
          <article class="fr-card fr-printable-card fr-card--navy">
            <span class="fr-printable-icon fr-printable-icon--navy">${raw(icon("score", { cls: "fr-printable-glyph" }))}</span>
            <h3>${bi("Understand an ACCESS score", "Entender un puntaje ACCESS")}</h3>
            <p>${bi("A plain-language guide to the six English-development levels, the four skills, and helpful questions for the school.", "Una guía clara de los seis niveles de desarrollo del inglés, las cuatro destrezas y preguntas útiles para la escuela.")}</p>
            <div class="fr-btn-row fr-btn-row--sm">
              <a class="btn btn-primary btn-sm" href="/lp/assets/downloads/score-decoder.pdf" download>${bi("PDF to print", "PDF para imprimir")}</a>
              <a class="btn secondary btn-sm" href="/lp/assets/downloads/score-decoder.docx" download>${bi("Editable Word", "Word editable")}</a>
            </div>
          </article>
          <article class="fr-card fr-printable-card fr-card--warm">
            <span class="fr-printable-icon fr-printable-icon--warm">${raw(icon("guide", { cls: "fr-printable-glyph" }))}</span>
            <h3>${bi("School Terms & Family Rights", "Términos escolares y derechos")}</h3>
            <p>${bi("A family-friendly glossary, clear explanations of school supports, and a reminder about free interpretation.", "Un glosario para familias, explicaciones claras de los apoyos escolares y un recordatorio sobre la interpretación gratuita.")}</p>
            <div class="fr-btn-row fr-btn-row--sm">
              <a class="btn btn-primary btn-sm" href="/lp/assets/downloads/school-terms-rights.pdf" download>${bi("PDF to print", "PDF para imprimir")}</a>
              <a class="btn secondary btn-sm" href="/lp/assets/downloads/school-terms-rights.docx" download>${bi("Editable Word", "Word editable")}</a>
            </div>
          </article>
          <article class="fr-card fr-printable-card fr-card--coral">
            <span class="fr-printable-icon fr-printable-icon--coral">${raw(icon("cards", { cls: "fr-printable-glyph" }))}</span>
            <h3>${bi("Letters & Messages to School", "Cartas y mensajes para la escuela")}</h3>
            <p>${bi("Ready-to-personalize English and Spanish messages for interpreter requests, meetings, extra support, and more.", "Mensajes en inglés y español para personalizar: pedir intérprete, reuniones, apoyo adicional y más.")}</p>
            <div class="fr-btn-row fr-btn-row--sm">
              <a class="btn btn-primary btn-sm" href="/lp/assets/downloads/teacher-letters.pdf" download>${bi("PDF to print", "PDF para imprimir")}</a>
              <a class="btn secondary btn-sm" href="/lp/assets/downloads/teacher-letters.docx" download>${bi("Editable Word", "Word editable")}</a>
            </div>
          </article>
        </div>
      </div>
    </div>
  </section>

  <section class="fr-practice-band" aria-labelledby="fr-practice-h">
    <div>
      <h2 id="fr-practice-h">${bi("Free 5-minute practice you can do together", "Práctica gratuita de 5 minutos para hacer juntos")}</h2>
      <p>${bi("No accounts, no logins, no timers — just calm practice matched to your child's grade.", "Sin cuentas, sin contraseñas, sin cronómetros: solo práctica tranquila para el grado de su hijo o hija.")}</p>
    </div>
    <div class="fr-btn-row">
      <a class="btn btn-primary" href="/access-practice-lab/family-start" data-fr-lab-link>${bi("Open Family Practice Hub", "Abrir centro de práctica familiar")}</a>
      <a class="btn secondary" href="/practice/early-primary/" data-fr-practice-link>${bi("Grade-level practice sets", "Prácticas para este grado")}</a>
      <a class="btn secondary" href="/math/fluency-lab/family/">${bi("Math Fluency Lab (K–8)", "Laboratorio de matemáticas (K–8)")}</a>
    </div>
  </section>

  <p class="muted fr-draft-note">${bi(
    "Spanish on this page is a draft awaiting review by a native speaker.",
    "El español de esta página es un borrador pendiente de revisión por un hablante nativo.",
  )}</p>
  ${onPageDisclaimer()}
</div>`;
}

export function conferenceGuidePage(data) {
  const fr = data.familyResources;
  return html`<div class="wrap at-main fr-root fr-conf-root" data-fr-page="conference" data-fr-view="en" data-fr-active-grade="k-1" data-fr-filter="all" data-fr-step="1" data-fr-layout="guided">
  <div class="fr-conf-top no-print">
    <a class="fr-back-link" href="/access-guide/families/resources/" data-fr-hub-link>← ${bi("Back to Family Resources", "Volver a Recursos para familias")}</a>
    <p class="fr-privacy-pill">${bi("100% Private — saved only on your device", "100 % Privado — guardado solo en su dispositivo")}</p>
  </div>

  ${gradeCardGrid(fr.grades, "conf")}

  <section class="fr-download-bar no-print" aria-label="Download and view options">
    <div class="fr-dl-group">
      <button type="button" class="btn btn-primary" data-print>${bi("Print / Save My Filled Sheet (PDF)", "Imprimir / Guardar mi hoja llena (PDF)")}</button>
      <a class="btn secondary fr-dl-btn" href="/lp/assets/downloads/conference-guide-k-1.pdf" download data-fr-pdf-link>
        <span class="fr-dl-tag">PDF</span>
        <span>${bi("Download Blank PDF", "Descargar PDF")}</span>
      </a>
      <a class="btn secondary fr-dl-btn" href="/lp/assets/downloads/conference-guide-k-1.docx" download data-fr-docx-link>
        <span class="fr-dl-tag fr-dl-tag--doc">DOCX</span>
        <span>${bi("Download Word (.docx)", "Descargar Word (.docx)")}</span>
      </a>
    </div>
    <div class="fr-view-toggles">
      <div class="fr-seg" role="group" aria-label="Layout mode">
        <button type="button" class="fr-seg-btn" data-fr-layout-btn="guided" aria-pressed="true">${bi("Guided Steps", "Paso a paso")}</button>
        <button type="button" class="fr-seg-btn" data-fr-layout-btn="full" aria-pressed="false">${bi("Full Sheet", "Hoja completa")}</button>
      </div>
      <div class="fr-seg" role="group" aria-label="Question filter">
        <button type="button" class="fr-seg-btn" data-fr-filter-btn="all" aria-pressed="true">${bi("All questions", "Todas")}</button>
        <button type="button" class="fr-seg-btn" data-fr-filter-btn="checked" aria-pressed="false">${bi("Picked", "Elegidas")} (<span data-fr-checked-count>0</span>)</button>
      </div>
      <button type="button" class="btn secondary btn-sm" data-fr-clear>${bi("Reset", "Reiniciar")}</button>
    </div>
  </section>

  <nav class="fr-stepper no-print" aria-label="Conference builder steps">
    <button type="button" class="fr-stepper-btn" data-fr-step-btn="1" aria-current="step">
      <span class="fr-stepper-num">1</span>
      <span>${bi("About My Child", "Sobre mi hijo(a)")}</span>
    </button>
    <button type="button" class="fr-stepper-btn" data-fr-step-btn="2" aria-current="false">
      <span class="fr-stepper-num">2</span>
      <span>${bi("Pick Questions", "Elegir preguntas")} (<span data-fr-checked-count-2>0</span>)</span>
    </button>
    <button type="button" class="fr-stepper-btn" data-fr-step-btn="3" aria-current="false">
      <span class="fr-stepper-num">3</span>
      <span>${bi("Next Steps & Bring", "Plan y llevar")}</span>
    </button>
  </nav>

  <article class="fr-sheet" aria-labelledby="fr-sheet-title">
    <header class="fr-sheet-head">
      <div>
        <p class="fr-sheet-kicker">The Language Page · ${bi("Family–Teacher Conference Reference Sheet", "Hoja de Referencia para Conferencia Familia–Maestro")}</p>
        <h2 id="fr-sheet-title">${bi("My Conference Prep & Bring-Along Sheet", "Mi hoja de preparación para la conferencia")}</h2>
      </div>
      <div class="fr-sheet-grade-badge" data-fr-sheet-grade>K–1 · Kindergarten – Grade 1</div>
    </header>

    <div class="fr-step-pane" data-fr-step-pane="1">
      <section class="fr-sheet-block" aria-labelledby="fr-meta-h">
        <h3 id="fr-meta-h">${bi("Conference Details", "Datos de la conferencia")}</h3>
        <div class="fr-form-grid">
          <div class="fr-field">
            <label for="fr-child">${bi("Child's first name or nickname (optional)", "Nombre o apodo (opcional)")}</label>
            <input type="text" id="fr-child" data-fr-field="child" autocomplete="off">
          </div>
          <div class="fr-field">
            <label for="fr-teacher">${bi("Teacher(s)", "Maestro(s)")}</label>
            <input type="text" id="fr-teacher" data-fr-field="teacher" autocomplete="off">
          </div>
          <div class="fr-field">
            <label for="fr-date">${bi("Date & time", "Fecha y hora")}</label>
            <input type="text" id="fr-date" data-fr-field="date" autocomplete="off">
          </div>
          <div class="fr-field">
            <label for="fr-interpreter">${bi("Free interpreter needed? (Language)", "¿Necesita intérprete gratuito? (Idioma)")}</label>
            <input type="text" id="fr-interpreter" data-fr-field="interpreter" autocomplete="off">
          </div>
        </div>
      </section>

      <section class="fr-sheet-block" aria-labelledby="fr-about-h">
        <h3 id="fr-about-h">${bi("About My Child (Share What Makes Them Shine)", "Sobre mi hijo o hija (Comparta sus fortalezas)")}</h3>
        <p class="fr-hint no-print">${bi("Tap any strengths that fit your child — they highlight automatically on your sheet.", "Toque las fortalezas que describen a su hijo o hija; se marcarán automáticamente en su hoja.")}</p>
        <div class="fr-chip-grid" role="group" aria-label="Child strengths">
          ${fr.strengthChips.map(
            (c) => html`<label class="fr-check-chip">
              <input type="checkbox" data-fr-strength="${c.id}">
              <span>${bi(c.en, c.es)}</span>
            </label>`,
          )}
        </div>
        <div class="fr-form-grid">
          <div class="fr-field">
            <label for="fr-home-works">${bi("What works well at home / interests", "Qué funciona bien en casa / intereses")}</label>
            <textarea id="fr-home-works" rows="2" data-fr-field="homeWorks"></textarea>
          </div>
          <div class="fr-field">
            <label for="fr-top-goal">${bi("My #1 goal or question today", "Mi meta o pregunta #1 hoy")}</label>
            <textarea id="fr-top-goal" rows="2" data-fr-field="topGoal"></textarea>
          </div>
        </div>
      </section>
      <div class="fr-step-nav no-print">
        <button type="button" class="btn btn-primary" data-fr-step-btn="2">${bi("Next: Pick Subject Questions", "Siguiente: Elegir preguntas")} →</button>
      </div>
    </div>

    <div class="fr-step-pane" data-fr-step-pane="2">
      <section class="fr-sheet-block" aria-labelledby="fr-subj-h">
        <h3 id="fr-subj-h">${bi("Subject-by-Subject Questions & Notes", "Preguntas y notas por materia")}</h3>
        <p class="fr-hint no-print">${bi("Tip: Pick 3–5 questions that matter most to you today — you never need to ask them all! Switch to 'Picked' above to make a short 1-page sheet.", "Consejo: Elija 3 a 5 preguntas que más le importen hoy. Cambie a «Elegidas» arriba para una hoja corta de 1 página.")}</p>

        ${fr.grades.map(
          (
            g,
            idx,
          ) => html`<div class="fr-grade-panel" data-fr-grade-panel="${g.id}"${idx > 0 ? raw(" hidden") : ""}>
            <div class="fr-subj-list">
              ${g.subjects.map(
                (
                  s,
                ) => html`<section class="fr-subj-card fr-subj-card--${SUBJ_TONE[s.id] || "teal"}" data-fr-subject="${g.id}-${s.id}">
                  <div class="fr-subj-head">
                    <h4>${biObj(s.name)}</h4>
                    <p class="fr-subj-focus">${biObj(s.focus)}</p>
                  </div>
                  <ul class="fr-q-list">
                    ${s.questions.map(
                      (q) => html`<li class="fr-q-item" data-fr-q-item>
                        <label class="fr-q-label">
                          <input type="checkbox" data-fr-q="${q.id}">
                          <span class="fr-q-text">${bi(q.en, q.es)}</span>
                        </label>
                      </li>`,
                    )}
                  </ul>
                  <div class="fr-notes-row">
                    <label for="fr-note-${g.id}-${s.id}">${bi("Teacher's answer / my notes:", "Respuesta del maestro / mis notas:")}</label>
                    <textarea id="fr-note-${g.id}-${s.id}" rows="2" data-fr-field="note-${g.id}-${s.id}"></textarea>
                  </div>
                </section>`,
              )}
            </div>
          </div>`,
        )}
      </section>
      <div class="fr-step-nav no-print">
        <button type="button" class="btn secondary" data-fr-step-btn="1">← ${bi("Back: About My Child", "Atrás: Sobre mi hijo(a)")}</button>
        <button type="button" class="btn btn-primary" data-fr-step-btn="3">${bi("Next: Next Steps & Print/Download", "Siguiente: Plan e imprimir")} →</button>
      </div>
    </div>

    <div class="fr-step-pane" data-fr-step-pane="3">
      <section class="fr-sheet-block" aria-labelledby="fr-next-h">
        <h3 id="fr-next-h">${bi("Our Next-Step Plan (Fill Out Together Before Leaving)", "Nuestro plan de próximos pasos (Llenar juntos antes de salir)")}</h3>
        <div class="fr-form-grid">
          <div class="fr-field">
            <label for="fr-plan-school">${bi("1 thing the school / teacher will do", "1 cosa que hará la escuela o el maestro")}</label>
            <textarea id="fr-plan-school" rows="2" data-fr-field="planSchool"></textarea>
          </div>
          <div class="fr-field">
            <label for="fr-plan-home">${bi("1 simple thing we'll try at home (10 min)", "1 cosa sencilla que probaremos en casa (10 min)")}</label>
            <textarea id="fr-plan-home" rows="2" data-fr-field="planHome"></textarea>
          </div>
          <div class="fr-field">
            <label for="fr-plan-contact">${bi("Best way to stay in touch (app, text, phone, email)", "Mejor forma de comunicarnos (app, texto, teléfono, correo)")}</label>
            <input type="text" id="fr-plan-contact" data-fr-field="planContact" autocomplete="off">
          </div>
          <div class="fr-field">
            <label for="fr-plan-followup">${bi("Follow-up check-in date", "Fecha de seguimiento")}</label>
            <input type="text" id="fr-plan-followup" data-fr-field="planFollowup" autocomplete="off">
          </div>
        </div>
      </section>

      <section class="fr-sheet-block fr-sheet-block--ref" aria-labelledby="fr-ref-h">
        <h3 id="fr-ref-h">${bi("Quick Reference During the Meeting", "Referencia rápida durante la reunión")}</h3>
        <div class="fr-two-col">
          <div class="fr-ref-box fr-ref-box--teal">
            <h4>${bi("Helpful phrases you can read or point to", "Frases útiles que puede leer o señalar")}</h4>
            <ul class="fr-ref-list">
              ${fr.conferencePhrases.map((p) => html`<li>${bi(p.en, p.es)}</li>`)}
            </ul>
          </div>
          <div class="fr-ref-box fr-ref-box--amber">
            <h4>${bi("What to bring checklist", "Lista de qué llevar")}</h4>
            <ul class="fr-bring-list">
              ${fr.bringChecklist.map(
                (b, i) => html`<li>
                  <label class="fr-q-label">
                    <input type="checkbox" data-fr-bring="b-${i}">
                    <span>${bi(b.en, b.es)}</span>
                  </label>
                </li>`,
              )}
            </ul>
          </div>
        </div>
      </section>
      <div class="fr-step-nav no-print">
        <button type="button" class="btn secondary" data-fr-step-btn="2">← ${bi("Back: Questions", "Atrás: Preguntas")}</button>
        <button type="button" class="btn btn-primary" data-print>${bi("Print / Save My Filled Sheet (PDF)", "Imprimir / Guardar mi hoja llena (PDF)")}</button>
        <button type="button" class="btn secondary" data-fr-layout-btn="full">${bi("View Full Sheet on Phone", "Ver hoja completa en teléfono")}</button>
      </div>
    </div>
  </article>

  <p class="muted fr-draft-note no-print">${bi(
    "Spanish on this page is a draft awaiting review by a native speaker.",
    "El español de esta página es un borrador pendiente de revisión por un hablante nativo.",
  )}</p>
  ${onPageDisclaimer()}
</div>`;
}
