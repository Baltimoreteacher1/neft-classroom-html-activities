// Family Resources (/access-guide/families/resources/): one grade picker, four ways in, then folded topics.
// The Conference Kit page (conference-page.mjs) shares the grade picker. Reading language follows the site header.
// All interactive logic lives in lp/assets/family-resources.js (CSP script-src 'self', zero inline JS/CSS).
import { icon } from "./icons.mjs";
import { onPageDisclaimer } from "./practice.mjs";
import { html, raw } from "./util.mjs";

const bi = (en, es) =>
  html`<span class="fr-bi"><span class="fr-en" lang="en">${en}</span><span class="fr-es" lang="es">${es}</span></span>`;

const biObj = (obj) => bi(obj.en, obj.es);

// Grade buttons show only the numbers, so they read the same in English and Spanish.
const GRADE_NUM = {
  "k-1": "K–1",
  "2-3": "2–3",
  "4-5": "4–5",
  "6-8": "6–8",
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
    { t: "Family", k: "fr.h1a" },
    { t: "help", em: true, k: "fr.h1b" },
    { t: "for every grade.", k: "fr.h1c" },
  ],
  lede: {
    t: "Choose your child's grade. Then choose one thing to do today.",
    k: "fr.lede",
  },
  mini: true,
});

// Kept for the AI help page, which still has its own reading-language bar (ai-support-page.mjs).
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

/** The one grade picker on both family pages: four short buttons, read from ?grade= by family-resources.js. */
export function gradePicker(grades, idPrefix) {
  return html`<section class="fr-grade-strip no-print" aria-labelledby="${idPrefix}-grade-h" data-luma-target="fr-grade">
    <h2 id="${idPrefix}-grade-h" class="fr-grade-title">${bi("Your child's grade", "Grado de su hijo o hija")}</h2>
    <div class="fr-grade-row" role="group" aria-labelledby="${idPrefix}-grade-h">
      ${grades.map(
        (g, idx) =>
          html`<button type="button" class="fr-grade-pill" data-fr-grade="${g.id}" aria-pressed="${idx === 0 ? "true" : "false"}"><span class="fr-grade-num" aria-hidden="true">${GRADE_NUM[g.id] || g.short}</span><span class="visually-hidden">${biObj(g.label)}</span></button>`,
      )}
    </div>
  </section>`;
}

// One way in to each kind of help. The conference kit gets exactly one link here (the Family Hub promotes it too).
const START_CARDS = [
  {
    cls: "meeting",
    icon: "teacher",
    href: "/access-guide/families/conference-guide/?grade=k-1",
    attr: "data-fr-conference-link",
    title: ["Get ready for a school meeting", "Prepárese para una reunión escolar"],
    text: [
      "Choose questions for the teacher and note i-Ready scores and grades. Print or save.",
      "Elija preguntas para el maestro y anote los puntajes de i-Ready y las calificaciones. Imprima o guarde.",
    ],
    action: ["Open the Conference Kit", "Abrir el Kit para la conferencia"],
  },
  {
    cls: "practice",
    icon: "practice",
    href: "/access-practice-lab/family-start?pick=K&grades=K",
    attr: "data-fr-lab-link",
    luma: "fr-practice",
    title: ["Practice together", "Practiquen juntos"],
    text: [
      "Short activities for your child's grade. It is practice, not a test.",
      "Actividades cortas para el grado de su hijo o hija. Es práctica, no un examen.",
    ],
    action: ["Choose an activity", "Elegir una actividad"],
  },
  {
    cls: "message",
    icon: "cards",
    href: "#fr-sec-messages",
    attr: 'data-fr-open="fr-sec-messages"',
    title: ["Write to the teacher", "Escribir al maestro"],
    text: [
      "Short messages in English and Spanish, ready to copy.",
      "Mensajes cortos en inglés y español, listos para copiar.",
    ],
    action: ["See the messages", "Ver los mensajes"],
  },
  {
    cls: "ai",
    icon: "bulb",
    href: "/access-guide/families/ai-help/",
    attr: "",
    title: ["Homework help with AI", "Ayuda con la tarea usando IA"],
    text: [
      "A safe way to use AI for homework in any subject.",
      "Una forma segura de usar la IA con la tarea de cualquier materia.",
    ],
    action: ["See how it works", "Ver cómo funciona"],
  },
];

const startCard = (c) => html`<li${c.luma ? raw(` data-luma-target="${c.luma}"`) : ""}>
  <a class="fr-start-card fr-start-card--${c.cls}" href="${c.href}"${c.attr ? raw(` ${c.attr}`) : ""}>
    <span class="fr-start-icon">${raw(icon(c.icon, { cls: "fr-start-glyph" }))}</span>
    <span class="fr-start-copy">
      <strong>${bi(...c.title)}</strong>
      <span>${bi(...c.text)}</span>
      <span class="fr-start-action">${bi(...c.action)}</span>
    </span>
  </a>
</li>`;

// A folded topic: closed by default so the page stays short; family-resources.js opens it from a link or #hash.
const fold = (id, title, text, body, luma = "") => html`<details class="fr-fold" id="${id}">
  <summary${luma ? raw(` data-luma-target="${luma}"`) : ""}><span class="fr-fold-title">${bi(...title)}</span><span class="fr-fold-text">${bi(...text)}</span></summary>
  <div class="fr-fold-body">${body}</div>
</details>`;

const subjectFold = (s) => html`<details class="fr-subj-fold fr-card--${SUBJ_TONE[s.id] || "teal"}">
  <summary>${biObj(s.name)}</summary>
  <p class="fr-card-focus"><strong>${bi("In class:", "En clase:")}</strong> ${biObj(s.focus)}</p>
  <p class="fr-card-home"><strong>${bi("Try at home:", "Pruebe en casa:")}</strong> ${biObj(s.atHome)}</p>
  <p class="fr-card-q"><strong>${bi("Questions for the teacher:", "Preguntas para el maestro:")}</strong></p>
  <ul>${s.questions.map((q) => html`<li>${bi(q.en, q.es)}</li>`)}</ul>
</details>`;

export function familyResourcesPage(data) {
  const fr = data.familyResources;
  const learn = fr.grades.map(
    (
      g,
      idx,
    ) => html`<div class="fr-grade-panel" data-fr-grade-panel="${g.id}"${idx > 0 ? raw(" hidden") : ""}>
      <p class="fr-grade-callout"><strong>${biObj(g.label)}</strong> ${biObj(g.summary)}</p>
      <div class="fr-subj-folds">${g.subjects.map(subjectFold)}</div>
    </div>`,
  );
  const routines = html`      ${fr.grades.map(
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
      </section>`;
  const messages = html`      <div class="fr-msg-fill no-print">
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
      </div>`;
  const rights = html`      <div class="fr-subblock">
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
      </div>`;
  const printables = html`<div class="fr-printables">      <div class="fr-printables-intro">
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
      </div></div>`;
  return html`<div class="wrap at-main fr-root" data-fr-page="hub" data-fr-view="en" data-fr-active-grade="k-1">
  <div class="fr-grade-dock no-print">${gradePicker(fr.grades, "hub")}</div>

  <section class="fr-quick-starts fr-quick-starts--featured" aria-labelledby="fr-quick-starts-title">
    <h2 id="fr-quick-starts-title">${bi("What do you need today?", "¿Qué necesita hoy?")}</h2>
    <ul class="fr-quick-start-grid" role="list">${START_CARDS.map(startCard)}</ul>
    <p class="fr-more-practice">${bi("More practice:", "Más práctica:")} <a href="/practice/early-primary/" data-fr-practice-link>${bi("Practice sets for this grade", "Prácticas para este grado")}</a> <a href="/math/fluency-lab/family/">${bi("Math Fluency Lab (K–8)", "Laboratorio de matemáticas (K–8)")}</a></p>
  </section>

  <section class="fr-more" aria-labelledby="fr-more-h" data-luma-target="fr-tabs">
    <h2 id="fr-more-h">${bi("More help, by topic", "Más ayuda, por tema")}</h2>
    <p class="fr-hint">${bi("Tap a topic to open it.", "Toque un tema para abrirlo.")}</p>
    ${fold("fr-sec-learn", ["What your child learns", "Lo que aprende su hijo o hija"], ["Each subject, with an idea for home", "Cada materia, con una idea para la casa"], learn)}
    ${fold("fr-sec-home", ["Calm evenings at home", "Tardes tranquilas en casa"], ["A simple routine, reading questions, and homework help", "Una rutina sencilla, preguntas para leer y ayuda con la tarea"], routines)}
    ${fold("fr-sec-messages", ["Messages for the teacher", "Mensajes para el maestro"], ["Ready to copy in English and Spanish", "Listos para copiar en inglés y español"], messages, "fr-messages")}
    ${fold("fr-sec-rights", ["School words and your rights", "Palabras escolares y sus derechos"], ["A free interpreter, plain meanings of school words", "Intérprete gratis y significado sencillo de palabras escolares"], rights, "fr-rights")}
    ${fold("fr-sec-print", ["Guides to print or save", "Guías para imprimir o guardar"], ["PDF or Word, free, no account", "PDF o Word, gratis, sin cuenta"], printables)}
  </section>

  <p class="muted fr-draft-note">${bi(
    "Spanish on this page is a draft awaiting review by a native speaker.",
    "El español de esta página es un borrador pendiente de revisión por un hablante nativo.",
  )}</p>
  ${onPageDisclaimer()}
</div>`;
}
