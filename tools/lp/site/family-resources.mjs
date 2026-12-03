// Family Resources Hub (/access-guide/families/resources/) and
// Grade-Level Family–Teacher Conference Support Sheet (/access-guide/families/conference-guide/).
// All interactive behavior lives in lp/assets/family-resources.js (CSP script-src 'self', zero inline JS/CSS).
import { onPageDisclaimer } from "./practice.mjs";
import { html, raw } from "./util.mjs";

const bi = (en, es) =>
  html`<span class="fr-bi"><span class="fr-en" lang="en">${en}</span><span class="fr-es" lang="es">${es}</span></span>`;

const biObj = (obj) => bi(obj.en, obj.es);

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
  eyebrow: { t: "Family Resources · Printable & Phone-Ready", k: "fr.conf.eyebrow" },
  title: [
    { t: "Family–Teacher", k: "fr.conf.h1a" },
    { t: "Conference", em: true, k: "fr.conf.h1b" },
    { t: "Reference Sheet.", k: "fr.conf.h1c" },
  ],
  lede: {
    t: "Pick your child's grade, check the questions you want to ask by subject, add your own notes, and print or bring it on your phone. Everything stays private on your device.",
    k: "fr.conf.lede",
  },
  mini: true,
});

function gradePicker(grades, idPrefix) {
  return html`<div class="fr-control-group" role="group" aria-labelledby="${idPrefix}-grade-label">
    <p class="fr-control-label" id="${idPrefix}-grade-label">${bi("1. Choose your child's grade", "1. Elija el grado de su hijo o hija")}</p>
    <div class="fr-pill-row">
      ${grades.map(
        (g, idx) =>
          html`<button type="button" class="fr-pill" data-fr-grade="${g.id}" aria-pressed="${idx === 0 ? "true" : "false"}">
            <strong>${g.short}</strong>
            <span class="fr-pill-sub">${biObj(g.label)}</span>
          </button>`,
      )}
    </div>
  </div>`;
}

function viewModePicker(idPrefix, defaultMode = "bilingual") {
  const modes = [
    { id: "en", label: "English" },
    { id: "es", label: "Español" },
    { id: "bilingual", label: "English + Español" },
  ];
  return html`<div class="fr-control-group" role="group" aria-labelledby="${idPrefix}-lang-label">
    <p class="fr-control-label" id="${idPrefix}-lang-label">${bi("2. Choose reading view", "2. Elija cómo leerlo")}</p>
    <div class="fr-pill-row fr-pill-row--compact">
      ${modes.map(
        (m) =>
          html`<button type="button" class="fr-pill fr-pill--sm" data-fr-mode="${m.id}" aria-pressed="${m.id === defaultMode ? "true" : "false"}">${m.label}</button>`,
      )}
    </div>
  </div>`;
}

export function familyResourcesPage(data) {
  const fr = data.familyResources;
  return html`<div class="wrap at-main fr-root" data-fr-page="hub" data-fr-view="bilingual" data-fr-active-grade="k-1">
  <section class="fr-toolbar no-print" aria-label="Grade and language filters">
    ${gradePicker(fr.grades, "hub")}
    ${viewModePicker("hub", "bilingual")}
  </section>

  <section class="fr-spotlight" aria-labelledby="fr-spot-title">
    <div class="fr-spotlight-copy">
      <p class="fr-badge">${bi("Most popular · Ready to print or use on your phone", "Más útil · Listo para imprimir o usar en su teléfono")}</p>
      <h2 id="fr-spot-title">${bi("Family–Teacher Conference Reference Sheet", "Hoja de Referencia para Conferencia Familia–Maestro")}</h2>
      <p>${bi(
        "Walk into your next school conference feeling calm and prepared. Choose your child's grade, check the questions you want to ask by subject (Reading, Math, Science, Social Studies, ESOL, and Well-Being), add private notes, and print a clean bilingual reference sheet to bring with you.",
        "Llegue a su próxima conferencia escolar con tranquilidad y preparación. Elija el grado de su hijo o hija, marque las preguntas por materia (Lectura, Matemáticas, Ciencias, Estudios Sociales, ESOL y Bienestar), agregue notas privadas e imprima una hoja bilingüe limpia para llevar.",
      )}</p>
      <div class="fr-btn-row">
        <a class="btn btn-primary" href="/access-guide/families/conference-guide/" data-fr-conference-link>${bi("Open Conference Reference Sheet", "Abrir hoja para conferencias")} <span aria-hidden="true">→</span></a>
        <a class="btn secondary" href="#fr-messages">${bi("Request a free interpreter", "Pedir un intérprete gratuito")}</a>
      </div>
    </div>
    <ul class="fr-spot-highlights" aria-label="What is included">
      <li>${bi("Tailored for K–1, 2–3, 4–5, and 6–8", "Adaptado para K–1, 2–3, 4–5 y 6–8")}</li>
      <li>${bi("English, Spanish, or side-by-side bilingual print", "Impresión en inglés, español o bilingüe lado a lado")}</li>
      <li>${bi("100% private — nothing leaves your device", "100 % privado: nada sale de su dispositivo")}</li>
    </ul>
  </section>

  <nav class="fr-jump no-print" aria-label="Resource topics">
    <span class="fr-jump-label">${bi("Jump to:", "Ir a:")}</span>
    <a class="fr-jump-chip" href="#fr-subjects">${bi("What my child learns", "Qué aprende mi hijo(a)")}</a>
    <a class="fr-jump-chip" href="#fr-routines">${bi("Calm home routines", "Rutinas en casa")}</a>
    <a class="fr-jump-chip" href="#fr-messages">${bi("Message templates", "Mensajes al maestro")}</a>
    <a class="fr-jump-chip" href="#fr-terms">${bi("School terms & scores", "Términos escolares")}</a>
    <a class="fr-jump-chip" href="#fr-rights">${bi("Your rights & practice", "Sus derechos y práctica")}</a>
  </nav>

  <section class="fr-section" id="fr-subjects" aria-labelledby="fr-subjects-h">
    <div class="fr-section-head">
      <h2 id="fr-subjects-h">${bi("What your child is learning this year", "Lo que aprende su hijo o hija este año")}</h2>
      <p class="muted">${bi("Plain-language overview by subject for the grade you selected above.", "Resumen en palabras sencillas por materia para el grado que eligió arriba.")}</p>
    </div>
    ${fr.grades.map(
      (
        g,
        idx,
      ) => html`<div class="fr-grade-panel" data-fr-grade-panel="${g.id}"${idx > 0 ? raw(" hidden") : ""}>
        <p class="fr-grade-banner"><strong>${biObj(g.label)}:</strong> ${biObj(g.summary)}</p>
        <div class="fr-card-grid">
          ${g.subjects.map(
            (s) => html`<article class="fr-card">
              <h3>${biObj(s.name)}</h3>
              <p class="fr-card-focus"><strong>${bi("In class:", "En clase:")}</strong> ${biObj(s.focus)}</p>
              <p class="fr-card-home"><strong>${bi("At home:", "En casa:")}</strong> ${biObj(s.atHome)}</p>
              <details class="fr-details">
                <summary>${bi("Questions to ask at a conference", "Preguntas para la conferencia")}</summary>
                <ul>
                  ${s.questions.map((q) => html`<li>${bi(q.en, q.es)}</li>`)}
                </ul>
              </details>
            </article>`,
          )}
        </div>
        <p class="fr-section-cta">
          <a class="btn secondary" href="/access-guide/families/conference-guide/?grade=${g.id}">${bi(`Customize and print ${g.short} conference sheet`, `Personalizar e imprimir hoja de conferencia (${g.short})`)} <span aria-hidden="true">→</span></a>
        </p>
      </div>`,
    )}
  </section>

  <section class="fr-section" id="fr-routines" aria-labelledby="fr-routines-h">
    <div class="fr-section-head">
      <h2 id="fr-routines-h">${bi("Calm home routines (10–15 minutes)", "Rutinas tranquilas en casa (10–15 minutos)")}</h2>
      <p class="muted">${bi("Short, steady habits beat long homework battles. No timers, no pressure, and every language counts.", "Hábitos cortos y constantes funcionan mejor que largas batallas con la tarea. Sin cronómetros, sin presión y todos los idiomas valen.")}</p>
    </div>
    ${fr.grades.map(
      (
        g,
        idx,
      ) => html`<div class="fr-grade-panel" data-fr-grade-panel="${g.id}"${idx > 0 ? raw(" hidden") : ""}>
        <div class="fr-two-col">
          <div class="fr-panel">
            <h3>${biObj(g.homeRoutine.title)}</h3>
            <ol class="fr-steps">
              ${g.homeRoutine.steps.map(
                (st) =>
                  html`<li><span class="fr-step-time">${st.minutes}</span><div>${bi(st.en, st.es)}</div></li>`,
              )}
            </ol>
          </div>
          <div class="fr-panel">
            <h3>${bi("Reading together in any language", "Leer juntos en cualquier idioma")}</h3>
            <ul class="fr-prompt-list">
              ${g.readingPrompts.map(
                (rp) => html`<li><strong>${biObj(rp.phase)}:</strong> ${bi(rp.en, rp.es)}</li>`,
              )}
            </ul>
          </div>
        </div>
      </div>`,
    )}
    <details class="fr-accordion" open>
      <summary>${bi("4 helpful homework questions (without giving the answer)", "4 preguntas útiles para la tarea (sin dar la respuesta)")}</summary>
      <div class="fr-card-grid fr-card-grid--2">
        ${fr.homeworkCoaching.map(
          (item) => html`<div class="fr-mini-card">
            <p class="fr-quote">${biObj(item.question)}</p>
            <p class="muted">${biObj(item.why)}</p>
          </div>`,
        )}
      </div>
    </details>
  </section>

  <section class="fr-section" id="fr-messages" aria-labelledby="fr-messages-h">
    <div class="fr-section-head">
      <h2 id="fr-messages-h">${bi("Ready-to-send messages for your child's teacher", "Mensajes listos para enviar al maestro")}</h2>
      <p class="muted">${bi("Copy, fill in the brackets, and send by text, school app, or email.", "Copie el mensaje, llene los espacios entre corchetes y envíelo por texto, aplicación escolar o correo.")}</p>
    </div>
    <div class="fr-card-grid fr-card-grid--2">
      ${fr.messageTemplates.map(
        (m) => html`<article class="fr-card fr-msg-card">
          <h3>${biObj(m.title)}</h3>
          <div class="fr-msg-body">
            <p class="fr-en" lang="en">${m.en}</p>
            <p class="fr-es" lang="es">${m.es}</p>
          </div>
          <div class="fr-btn-row fr-btn-row--sm no-print">
            <button type="button" class="btn secondary btn-sm" data-fr-copy="${m.en}">Copy English</button>
            <button type="button" class="btn secondary btn-sm" data-fr-copy="${m.es}" lang="es">Copiar español</button>
          </div>
        </article>`,
      )}
    </div>
  </section>

  <section class="fr-section" id="fr-terms" aria-labelledby="fr-terms-h">
    <div class="fr-section-head">
      <h2 id="fr-terms-h">${bi("School terms & score reports in plain language", "Términos escolares y puntajes en palabras sencillas")}</h2>
      <p class="muted">${bi("No one should have to guess what school abbreviations mean.", "Nadie debería tener que adivinar qué significan las abreviaturas escolares.")}</p>
    </div>
    <details class="fr-accordion">
      <summary>${bi("Open plain-language glossary (8 common school terms)", "Abrir glosario sencillo (8 términos escolares comunes)")}</summary>
      <dl class="fr-glossary">
        ${fr.schoolTerms.map(
          (item) => html`<div class="fr-glossary-item">
            <dt>${item.term}</dt>
            <dd>${bi(item.en, item.es)}</dd>
          </div>`,
        )}
      </dl>
    </details>
    <div class="fr-btn-row">
      <a class="btn secondary" href="/access-guide/scores/">${bi("How to read a WIDA ACCESS score report", "Cómo leer un reporte de puntajes WIDA ACCESS")}</a>
      <a class="btn secondary" href="/access-guide/families/">${bi("WIDA ACCESS family guide", "Guía familiar sobre WIDA ACCESS")}</a>
    </div>
  </section>

  <section class="fr-section" id="fr-rights" aria-labelledby="fr-rights-h">
    <div class="fr-section-head">
      <h2 id="fr-rights-h">${bi("Your rights as a multilingual family", "Sus derechos como familia multilingüe")}</h2>
    </div>
    <div class="fr-card-grid fr-card-grid--2">
      ${fr.familyRights.map(
        (r) => html`<article class="fr-card fr-card--warm">
          <h3>${biObj(r.title)}</h3>
          <p>${bi(r.en, r.es)}</p>
        </article>`,
      )}
    </div>
  </section>

  <section class="fr-section fr-practice-band" aria-labelledby="fr-practice-h">
    <h2 id="fr-practice-h">${bi("Free practice you can do together at home", "Práctica gratuita para hacer juntos en casa")}</h2>
    <p>${bi("No accounts, no logins, no timers — just calm practice for your child's grade.", "Sin cuentas, sin contraseñas, sin cronómetros: solo práctica tranquila para el grado de su hijo o hija.")}</p>
    <div class="fr-btn-row">
      <a class="btn btn-primary" href="/access-practice-lab/family-start" data-fr-lab-link>${bi("Open Family Practice Hub", "Abrir centro de práctica familiar")}</a>
      <a class="btn secondary" href="/practice/early-primary/" data-fr-practice-link>${bi("Practice sets for this grade", "Prácticas para este grado")}</a>
      <a class="btn secondary" href="/math/fluency-lab/family/">${bi("Math Fluency Lab for families (K–8)", "Laboratorio de matemáticas para familias (K–8)")}</a>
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
  return html`<div class="wrap at-main fr-root fr-conf-root" data-fr-page="conference" data-fr-view="bilingual" data-fr-active-grade="k-1" data-fr-filter="all">
  <div class="fr-conf-top no-print">
    <a class="fr-back-link" href="/access-guide/families/resources/" data-fr-hub-link>← ${bi("Back to Family Resources", "Volver a Recursos para familias")}</a>
    <p class="fr-privacy-pill">${bi("Private: everything you type stays on your device only.", "Privado: todo lo que escriba se queda solo en su dispositivo.")}</p>
  </div>

  <section class="fr-toolbar fr-toolbar--conf no-print" aria-label="Conference sheet controls">
    ${gradePicker(fr.grades, "conf")}
    ${viewModePicker("conf", "bilingual")}
    <div class="fr-conf-actions">
      <div class="fr-filter-toggle" role="group" aria-label="Question print filter">
        <button type="button" class="fr-pill fr-pill--sm" data-fr-filter-btn="all" aria-pressed="true">${bi("Show all questions", "Mostrar todas")}</button>
        <button type="button" class="fr-pill fr-pill--sm" data-fr-filter-btn="checked" aria-pressed="false">${bi("Only checked", "Solo marcadas")} (<span data-fr-checked-count>0</span>)</button>
      </div>
      <div class="fr-btn-row fr-btn-row--sm">
        <button type="button" class="btn btn-primary" data-print>${bi("Print / Save PDF", "Imprimir / Guardar PDF")}</button>
        <button type="button" class="btn secondary" data-fr-clear>${bi("Clear form", "Borrar formulario")}</button>
      </div>
    </div>
  </section>

  <article class="fr-sheet" aria-labelledby="fr-sheet-title">
    <header class="fr-sheet-head">
      <div>
        <p class="fr-sheet-kicker">The Language Page · ${bi("Family–Teacher Conference Reference Sheet", "Hoja de Referencia para Conferencia Familia–Maestro")}</p>
        <h2 id="fr-sheet-title">${bi("My Conference Prep & Bring-Along Sheet", "Mi hoja de preparación para la conferencia")}</h2>
      </div>
      <div class="fr-sheet-grade-badge" data-fr-sheet-grade>K–1 · Kindergarten – Grade 1</div>
    </header>

    <section class="fr-sheet-block" aria-labelledby="fr-meta-h">
      <h3 id="fr-meta-h">${bi("Conference Details", "Datos de la conferencia")}</h3>
      <div class="fr-form-grid">
        <div class="fr-field">
          <label for="fr-child">${bi("Child's first name or nickname (optional)", "Nombre o apodo de su hijo(a) (opcional)")}</label>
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
          <label for="fr-interpreter">${bi("Interpreter needed? (Language)", "¿Necesita intérprete? (Idioma)")}</label>
          <input type="text" id="fr-interpreter" data-fr-field="interpreter" autocomplete="off">
        </div>
      </div>
    </section>

    <section class="fr-sheet-block" aria-labelledby="fr-about-h">
      <h3 id="fr-about-h">${bi("About My Child (What I Want the Teacher to Know)", "Sobre mi hijo o hija (Lo que quiero que el maestro sepa)")}</h3>
      <p class="fr-hint no-print">${bi("Tap any strengths that describe your child — they will appear highlighted on your printed sheet.", "Toque las fortalezas que describen a su hijo o hija; aparecerán marcadas en su hoja impresa.")}</p>
      <div class="fr-chip-grid" role="group" aria-label="Child strengths">
        ${fr.strengthChips.map(
          (c) => html`<label class="fr-check-chip">
            <input type="checkbox" data-fr-strength="${c.id}">
            <span>${bi(c.en, c.es)}</span>
          </label>`,
        )}
      </div>
      <div class="fr-form-grid fr-form-grid--2">
        <div class="fr-field">
          <label for="fr-home-works">${bi("What works well at home / interests", "Qué funciona bien en casa / intereses")}</label>
          <textarea id="fr-home-works" rows="2" data-fr-field="homeWorks"></textarea>
        </div>
        <div class="fr-field">
          <label for="fr-top-goal">${bi("My #1 goal or question for this conference", "Mi meta o pregunta #1 para esta conferencia")}</label>
          <textarea id="fr-top-goal" rows="2" data-fr-field="topGoal"></textarea>
        </div>
      </div>
    </section>

    <section class="fr-sheet-block" aria-labelledby="fr-subj-h">
      <h3 id="fr-subj-h">${bi("Subject-by-Subject Questions & Notes", "Preguntas y notas por materia")}</h3>
      <p class="fr-hint no-print">${bi("Check the questions you most want to ask. You can print all questions or switch to 'Only checked' above for a shorter sheet.", "Marque las preguntas que más le interesa hacer. Puede imprimir todas o elegir «Solo marcadas» arriba para una hoja más corta.")}</p>

      ${fr.grades.map(
        (
          g,
          idx,
        ) => html`<div class="fr-grade-panel" data-fr-grade-panel="${g.id}"${idx > 0 ? raw(" hidden") : ""}>
          <div class="fr-subj-list">
            ${g.subjects.map(
              (s) => html`<section class="fr-subj-card" data-fr-subject="${g.id}-${s.id}">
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

    <section class="fr-sheet-block" aria-labelledby="fr-next-h">
      <h3 id="fr-next-h">${bi("Our Next-Step Plan (Fill Out Together Before Leaving)", "Nuestro plan de próximos pasos (Llenar juntos antes de salir)")}</h3>
      <div class="fr-form-grid fr-form-grid--2">
        <div class="fr-field">
          <label for="fr-plan-school">${bi("1 thing the school / teacher will do", "1 cosa que hará la escuela o el maestro")}</label>
          <textarea id="fr-plan-school" rows="2" data-fr-field="planSchool"></textarea>
        </div>
        <div class="fr-field">
          <label for="fr-plan-home">${bi("1 simple thing we will try at home (10 min)", "1 cosa sencilla que probaremos en casa (10 min)")}</label>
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
        <div>
          <h4>${bi("Helpful phrases you can read or point to", "Frases útiles que puede leer o señalar")}</h4>
          <ul class="fr-ref-list">
            ${fr.conferencePhrases.map((p) => html`<li>${bi(p.en, p.es)}</li>`)}
          </ul>
        </div>
        <div>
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
  </article>

  <div class="fr-bottom-actions no-print">
    <button type="button" class="btn btn-primary" data-print>${bi("Print / Save PDF", "Imprimir / Guardar PDF")}</button>
    <a class="btn secondary" href="/access-guide/families/resources/" data-fr-hub-link>${bi("Explore all Family Resources", "Ver todos los Recursos para familias")}</a>
  </div>

  <p class="muted fr-draft-note no-print">${bi(
    "Spanish on this page is a draft awaiting review by a native speaker.",
    "El español de esta página es un borrador pendiente de revisión por un hablante nativo.",
  )}</p>
  ${onPageDisclaimer()}
</div>`;
}
