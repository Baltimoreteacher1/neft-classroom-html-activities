// Publisher-grade Family Resources Hub (/access-guide/families/resources/). The Conference Kit page lives in
// conference-page.mjs; both share the grade picker and language bar below.
// All interactive logic lives in lp/assets/family-resources.js (CSP script-src 'self', zero inline JS/CSS).
import { art } from "./atlas.mjs";
import { icon } from "./icons.mjs";
import { onPageDisclaimer } from "./practice.mjs";
import { hashFile, html, raw } from "./util.mjs";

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

export function langBar(idPrefix) {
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

export function gradeCardGrid(grades, idPrefix) {
  return html`<section class="fr-grade-strip no-print" aria-labelledby="${idPrefix}-grade-h" data-luma-target="fr-grade">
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

function familyPathwaysHTML(fr) {
  const assets = ["css", "js", "svg"].map((ext) =>
    hashFile(new URL(`../../../lp/assets/family-pathways.${ext}`, import.meta.url)),
  );
  return html`<link rel="stylesheet" href="/lp/assets/family-pathways.css?v=${assets[0]}">
  <section class="fp-workshop" aria-labelledby="fp-title" data-family-pathways>
    <div class="fp-intro"><div class="fp-intro-copy"><p class="fp-label">${bi("A little time together", "Un ratito juntos")}</p><h2 id="fp-title">${bi("One idea for today. A place to keep it.", "Una idea para hoy. Un lugar para guardarla.")}</h2><p>${bi("You do not need to teach a lesson. Choose a way to connect, try something together, or find the question you want to ask at school.", "No necesita dar una lección. Elija una forma de conectar, prueben algo juntos o encuentre la pregunta que quiere hacer en la escuela.")}</p><p class="fp-intro-note">${bi("Use the language your family knows best. You can stop after one idea.", "Usen el idioma que mejor conoce su familia. Pueden parar después de una idea.")}</p></div><img src="/lp/assets/family-pathways.svg?v=${assets[2]}" width="720" height="520" loading="lazy" alt=""/></div>
    <div class="fp-controls" role="group" aria-label="Choose a family moment / Elija un momento en familia">
      <button type="button" data-fp-kind="connect" aria-pressed="true">${raw(icon("book", { cls: "fp-icon" }))}${bi("Start a conversation", "Empezar una conversación")}</button>
      <button type="button" data-fp-kind="try" aria-pressed="false">${raw(icon("practice", { cls: "fp-icon" }))}${bi("Try something together", "Probar algo juntos")}</button>
      <button type="button" data-fp-kind="ask" aria-pressed="false">${raw(icon("teacher", { cls: "fp-icon" }))}${bi("Find a school question", "Buscar una pregunta para la escuela")}</button>
    </div>
    <div class="fp-desk">
      <div class="fp-idea-space">
        ${fr.grades.map(
          (
            g,
            n,
          ) => html`<div class="fp-grade" data-fr-grade-panel="${g.id}"${n ? raw(" hidden") : ""}>
          <p class="fp-grade-label">${biObj(g.label)}</p>
          <div class="fp-idea" data-fp-panel="connect"><h3>${bi("Let your child lead the story", "Deje que su hijo o hija cuente la historia")}</h3><p class="fp-prompt" data-fp-prompt>${bi(g.readingPrompts[0].en, g.readingPrompts[0].es)}</p><details><summary>${bi("A gentle follow-up", "Una pregunta para seguir")}</summary><p>${bi(g.readingPrompts[1].en, g.readingPrompts[1].es)}</p></details></div>
          <div class="fp-idea" data-fp-panel="try" hidden><label for="fp-subject-${g.id}">${bi("Choose a subject", "Elija una materia")}</label><select id="fp-subject-${g.id}" data-fp-subject>${g.subjects.map((s, i) => html`<option value="${i}">${s.name.en} / ${s.name.es}</option>`)}</select>${g.subjects.map((s, i) => html`<div class="fp-subject-idea" data-fp-subject-idea="${i}"${i ? raw(" hidden") : ""}><h3>${biObj(s.name)}</h3><p class="fp-prompt" data-fp-prompt>${biObj(s.atHome)}</p><details><summary>${bi("Connect it to school", "Relacionarlo con la escuela")}</summary><p>${biObj(s.focus)}</p></details></div>`)}</div>
          <div class="fp-idea" data-fp-panel="ask" hidden><h3>${bi("Bring one question that matters to you", "Lleve una pregunta importante para usted")}</h3><p class="fp-prompt" data-fp-prompt>${biObj(g.subjects[0].questions[0])}</p><p>${bi("This can be the start of a conversation. The Conference Kit helps you choose more questions and make a plan.", "Puede ser el inicio de una conversación. El Kit para conferencias le ayuda a elegir más preguntas y hacer un plan.")}</p><a class="fp-text-link" href="/access-guide/families/conference-guide/?grade=${g.id}">${bi("Prepare for the conference", "Prepararse para la conferencia")}</a></div>
        </div>`,
        )}
        <div class="fp-actions"><button type="button" class="btn btn-primary" data-fp-save>${bi("Keep this idea", "Guardar esta idea")}</button><button type="button" class="btn secondary" data-fp-copy>${bi("Copy this idea", "Copiar esta idea")}</button><p class="fp-status" data-fp-status role="status" aria-live="polite"></p></div>
      </div>
      <aside class="fp-pocket" aria-labelledby="fp-pocket-title"><span class="fp-pocket-tab" aria-hidden="true"></span><h3 id="fp-pocket-title">${bi("Your family pocket", "Su bolsillo familiar")}</h3><p>${bi("Keep a few ideas for the grade you selected. They stay on this device.", "Guarde algunas ideas para el grado que eligió. Quedan en este dispositivo.")}</p><ul class="fp-saved-list" data-fp-saved-list></ul><p class="fp-empty" data-fp-empty>${bi("An idea you save will appear here.", "Aquí aparecerá una idea que guarde.")}</p><button type="button" class="btn secondary" data-fp-download>${bi("Download my ideas", "Descargar mis ideas")}</button></aside>
    </div>
    <p class="fp-storage" data-fp-storage>${bi("No account needed. Download your ideas if you want to keep a copy elsewhere.", "No necesita cuenta. Descargue sus ideas si quiere guardar una copia en otro lugar.")}</p>
  </section><script type="module" src="/lp/assets/family-pathways.js?v=${assets[1]}"></script>`;
}

export function familyResourcesPage(data) {
  const fr = data.familyResources;
  return html`<div class="wrap at-main fr-root" data-fr-page="hub" data-fr-view="en" data-fr-active-grade="k-1" data-fr-shelf="learn">
  ${gradeCardGrid(fr.grades, "hub")}
  ${familyPathwaysHTML(fr)}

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
          <span class="fr-start-action">${bi("Open the Conference Kit", "Abrir el Kit para conferencias")}</span>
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
      <a class="fr-start-card fr-start-card--ai fr-start-card--wide" href="/access-guide/families/ai-help/">
        <span class="fr-start-icon">${raw(icon("bulb", { cls: "fr-start-glyph" }))}</span>
        <span class="fr-start-copy">
          <strong>${bi("Supporting your student with AI", "Apoyar a su estudiante con IA")}</strong>
          <span>${bi("A simple way to use AI for homework in any subject, with a ready-to-copy prompt and quick checks.", "Una forma sencilla de usar la IA con la tarea en cualquier materia, con un mensaje listo para copiar y revisiones rápidas.")}</span>
          <span class="fr-start-action">${bi("See how it works", "Ver cómo funciona")}</span>
        </span>
      </a>
    </div>
  </section>

  <section class="fr-feature" aria-labelledby="fr-spot-title">
    <div class="fr-feature-art" aria-hidden="true">${art("aud-family", { cls: "fr-feature-svg", eager: true })}</div>
    <div class="fr-feature-body">
      <p class="fr-kicker-pill">${bi("Featured Family Support · Updated for", "Apoyo destacado · Listo para")} <strong data-fr-active-label>K–1</strong></p>
      <h2 id="fr-spot-title">${bi("Family–Teacher Conference Kit", "Kit para Conferencia Familia–Maestro")}</h2>
      <p class="fr-feature-lead">${bi(
        "Walk into your next school conference feeling calm, heard, and prepared. See the steps in pictures, pick your questions, and talk with your child before and after.",
        "Llegue a su próxima conferencia escolar con tranquilidad y preparación. Vea los pasos en imágenes, elija sus preguntas y converse con su hijo o hija antes y después.",
      )}</p>
      <div class="fr-format-row">
        <a class="btn btn-primary fr-cta-main" href="/access-guide/families/conference-guide/?grade=k-1" data-fr-conference-link>
          <span>${bi("Open the Conference Kit", "Abrir el Kit para conferencias")}</span>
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
        "Free and private: nothing leaves your device. Includes picture steps, questions for the teacher, and grade-level questions to ask your child.",
        "Gratis y privado: nada sale de su dispositivo. Incluye pasos con imágenes, preguntas para el maestro y preguntas por grado para hacer a su hijo o hija.",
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
    <div class="fr-shelf-tabs" role="tablist" data-luma-target="fr-tabs" aria-label="Family resource categories">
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
      <button type="button" role="tab" class="fr-shelf-tab" id="tab-messages" data-luma-target="fr-messages" aria-controls="panel-messages" aria-selected="false" data-fr-shelf-btn="messages">
        <span class="fr-tab-num" aria-hidden="true">03</span>
        <strong>${bi("Message the Teacher", "Mensajes al maestro")}</strong>
        <span class="fr-tab-sub">${bi("Auto-filled templates to copy", "Plantillas listas para copiar")}</span>
      </button>
      <button type="button" role="tab" class="fr-shelf-tab" id="tab-rights" data-luma-target="fr-rights" aria-controls="panel-rights" aria-selected="false" data-fr-shelf-btn="rights">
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
            <a class="btn btn-primary" href="/access-guide/families/conference-guide/?grade=${g.id}">${bi(`Open my ${g.short} Conference Kit`, `Abrir mi Kit para conferencias (${g.short})`)} <span aria-hidden="true">→</span></a>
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
          <div class="fr-family-drawing" data-family-drawing data-grade="${g.id}"></div>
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
      <section class="fr-talk-studio" aria-labelledby="fr-talk-title" data-fr-talk-studio="family">
        <div class="fr-talk-art" aria-hidden="true">${art("aud-family", { cls: "fr-talk-illustration" })}</div>
        <div class="fr-talk-content">
          <p class="fr-step-tag">${bi("Talk · notice · make", "Conversen · observen · creen")}</p>
          <h3 id="fr-talk-title">${bi("A little conversation can open a big idea", "Una charla breve puede abrir una gran idea")}</h3>
          <p>${bi("Choose a topic, then let your child choose how to share: talk it through, sketch it, or act it out. Any home language is welcome.", "Elija un tema y deje que su hijo o hija decida cómo compartirlo: conversarlo, dibujarlo o representarlo. Puede usar cualquier idioma del hogar.")}</p>
          <div class="fr-talk-topics" role="group" aria-label="Choose a conversation topic">
            <button type="button" class="fr-talk-topic" data-fr-talk-topic="notice" aria-pressed="true"><span class="fr-talk-symbol" aria-hidden="true">◉</span><span>${bi("Notice", "Observar")}</span></button>
            <button type="button" class="fr-talk-topic" data-fr-talk-topic="wonder" aria-pressed="false"><span class="fr-talk-symbol" aria-hidden="true">✳</span><span>${bi("Wonder", "Preguntarse")}</span></button>
            <button type="button" class="fr-talk-topic" data-fr-talk-topic="connect" aria-pressed="false"><span class="fr-talk-symbol" aria-hidden="true">↗</span><span>${bi("Connect", "Relacionar")}</span></button>
          </div>
          <div class="fr-talk-prompt-card" aria-live="polite" aria-atomic="true" data-fr-talk-prompt>
            <span class="fr-talk-label">${bi("Your conversation starter", "Una idea para comenzar")}</span>
            <p data-fr-talk-question>${bi("What is one small thing you noticed today? What made you notice it?", "¿Qué detalle pequeño notaste hoy? ¿Qué te ayudó a notarlo?")}</p>
            <p class="fr-talk-followup" data-fr-talk-followup>${bi("Try it: point to a detail, sketch it, or show it with a gesture.", "Pruébenlo: señalen un detalle, dibújenlo o represéntenlo con un gesto.")}</p>
          </div>
          <div class="fr-talk-actions no-print">
            <button type="button" class="btn secondary" data-fr-talk-another>${bi("Give us another idea", "Danos otra idea")}</button>
            <label class="fr-talk-note-label" for="fr-talk-note">${bi("Our idea to remember (optional)", "Una idea para recordar (opcional)")}</label>
            <textarea id="fr-talk-note" rows="2" data-fr-talk-note="family" placeholder="A thought, sketch idea, or question… / Una idea, dibujo o pregunta…"></textarea>
            <span class="fr-talk-privacy">${bi("Saved only on this device.", "Se guarda solo en este dispositivo.")}</span>
          </div>
        </div>
      </section>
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
      <h2 id="fr-practice-h" data-luma-target="fr-practice">${bi("Free 5-minute practice you can do together", "Práctica gratuita de 5 minutos para hacer juntos")}</h2>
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
