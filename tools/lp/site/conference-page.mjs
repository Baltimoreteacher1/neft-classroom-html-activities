// Family–Teacher Conference Kit page (/access-guide/families/conference-guide/).
// Four steps on any device: About my child · Ask the teacher · Talk with your child · Our plan.
// Reads the same per-grade models as the PDF and Word downloads (tools/lp/conference-kit/model.mjs), so the page,
// the PDF and the Word file always carry the same questions and pictures. Interactive logic is in
// lp/assets/family-resources.js (CSP script-src 'self', no inline JS or CSS). Everything stays on the device.
import { buildConferenceModels } from "../conference-kit/model.mjs";
import { svg } from "./conference-art.mjs";
import { gradeCardGrid } from "./family-resources.mjs";
import { onPageDisclaimer } from "./practice.mjs";
import { hashFile, html, raw } from "./util.mjs";

const bi = (o) =>
  html`<span class="fr-bi"><span class="fr-en" lang="en">${o.en}</span><span class="fr-es" lang="es">${o.es}</span></span>`;
const ico = (name, cls = "fr-ico") => raw(svg(name, { size: 64, cls }));
const SUBJ_TONE = {
  ela: "coral",
  math: "navy",
  science: "teal",
  social: "amber",
  esol: "teal",
  sel: "coral",
};

export const conferenceGuideHero = () => ({
  size: "lg",
  eyebrow: { t: "Family Resources · Phone, print, or Word", k: "fr.conf.eyebrow" },
  title: [
    { t: "Family–Teacher", k: "fr.conf.h1a" },
    { t: "Conference", em: true, k: "fr.conf.h1b" },
    { t: "Kit.", k: "fr.conf.h1c" },
  ],
  lede: {
    t: "Pick your child's grade. Get ready, ask the teacher, talk with your child, and make a plan together. Use it on your phone, or print it or download it for Word. Everything stays private on your device.",
    k: "fr.conf.lede",
  },
  mini: true,
});

const flowStrip = (m) => html`<section class="fr-flow-wrap no-print" aria-labelledby="fr-flow-h">
  <h2 id="fr-flow-h" class="fr-flow-title">${bi({ en: "Your conference in 4 steps", es: "Su conferencia en 4 pasos" })}</h2>
  <ol class="fr-flow">
    ${m.flow.map(
      (f, i) => html`<li class="fr-flow-step">
        <span class="fr-flow-ico">${ico(f.icon)}</span>
        <span class="fr-flow-n" aria-hidden="true">${i + 1}</span>
        <strong>${bi(f.title)}</strong>
        <span class="fr-flow-text">${bi(f.text)}</span>
      </li>`,
    )}
  </ol>
</section>`;

const takeWithYou = () => html`<section class="fr-take no-print" aria-labelledby="fr-take-h">
  <div>
    <h2 id="fr-take-h">${bi({ en: "Take it with you", es: "Llévelo consigo" })}</h2>
    <p class="fr-hint">${bi({ en: "Fill it in online, print or save a PDF, or download a blank copy.", es: "Llénelo en línea, imprímalo o guárdelo como PDF, o descargue una copia en blanco." })}</p>
  </div>
  <div class="fr-take-actions">
    <a class="btn fr-online-btn" href="#fr-sheet-title" data-fr-open-online><span class="fr-online-mark" aria-hidden="true">✎</span><span>${bi({ en: "Fill it in online", es: "Llenar en línea" })}</span></a>
    <button type="button" class="btn btn-primary" data-print>${bi({ en: "Print my sheet", es: "Imprimir mi hoja" })}</button>
    <button type="button" class="btn secondary" data-fr-export-docx>${bi({ en: "Download completed Word (.docx)", es: "Descargar Word completado (.docx)" })}</button>
    <button type="button" class="btn secondary btn-sm" data-fr-clear>${bi({ en: "Start over", es: "Empezar de nuevo" })}</button>
    <details class="fr-blank-downloads no-print">
      <summary>${bi({ en: "Blank copies", es: "Copias en blanco" })}</summary>
      <div class="fr-blank-links">
        <a class="btn secondary fr-dl-btn" href="/lp/assets/downloads/conference-guide-k-1.pdf" download data-fr-pdf-link><span class="fr-dl-tag">PDF</span><span>${bi({ en: "Blank PDF", es: "PDF en blanco" })}</span></a>
        <a class="btn secondary fr-dl-btn" href="/lp/assets/downloads/conference-guide-k-1.docx" download data-fr-docx-link><span class="fr-dl-tag fr-dl-tag--doc">DOCX</span><span>${bi({ en: "Blank Word file", es: "Archivo Word en blanco" })}</span></a>
      </div>
    </details>
  </div>
  <p class="fr-hint fr-pdf-help">${bi({ en: "To download a filled PDF, choose “Save as PDF” in the print window.", es: "Para descargar un PDF completado, elija “Guardar como PDF” en la ventana de impresión." })}</p>
  <div class="fr-online-tools">
    <p class="fr-save-status" role="status" aria-live="polite" data-fr-save-status>${bi({ en: "Your answers stay in this browser while you work. Nothing is sent to the site.", es: "Sus respuestas permanecen en este navegador mientras trabaja. No se envían al sitio." })}</p>
    <details class="fr-email-details no-print">
      <summary>${bi({ en: "Email a copy to yourself", es: "Envíese una copia por correo" })}</summary>
      <div class="fr-email-form" data-fr-email-form role="group" aria-labelledby="fr-email-self-label">
        <label id="fr-email-self-label" for="fr-email-self">${bi({ en: "Your email address", es: "Su dirección de correo" })}</label>
        <div class="fr-email-row"><input id="fr-email-self" type="email" autocomplete="email" placeholder="you@example.com" required><button type="button" class="btn secondary" data-fr-email-submit>${bi({ en: "Open email draft", es: "Preparar correo" })}</button></div>
        <p class="fr-hint">${bi({ en: "Your email app opens with your answers. Review the message and send it there; this site does not send or store email.", es: "Su aplicación de correo abrirá un mensaje con sus respuestas. Revíselo y envíelo allí; este sitio no envía ni guarda correos." })}</p>
      </div>
    </details>
  </div>
</section>`;

// This desk carries families' own priorities into the meeting and the follow-up.
// The existing four-step kit remains the source of questions and agreed actions.
const meetingDesk =
  () => html`<section class="fr-conference-desk" data-conference-desk aria-labelledby="cd-title">
  <div class="cd-desk-head"><div class="cd-desk-intro"><p>${bi({ en: "Your conference companion", es: "Su acompañante para la conferencia" })}</p><h2 id="cd-title">${bi({ en: "Keep what matters in front of you.", es: "Tenga a mano lo que más importa." })}</h2><p>${bi({ en: "Choose your questions below. Bring them into the meeting, keep the answers, and leave with one shared plan.", es: "Elija sus preguntas abajo. Llévelas a la reunión, guarde las respuestas y salga con un plan compartido." })}</p></div>
  <div class="cd-desk-art" aria-hidden="true">${raw(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400"><rect x="27" y="28" width="586" height="338" rx="120" fill="#247b83"/><path d="M76 331Q310 237 567 330" fill="none" stroke="#75b7a1" stroke-width="2"/><rect x="160" y="236" width="333" height="23" rx="11" fill="#f2c15b"/><path d="M188 259v90m278-90v90" stroke="#f7f4ec" stroke-width="12"/><path d="m278 206 100-7 12 47-100 7Z" fill="#f7f4ec"/><path d="m298 220 57-4m-54 16 45-4" stroke="#247b83" stroke-width="5"/><circle cx="160" cy="155" r="31" fill="#f2c15b"/><path d="M117 239v-30a43 43 0 0 1 86 0v30" fill="#b6e9df"/><path d="m145 238 2 71 37 35m3-108 39 28 26-19" stroke="#b6e9df" stroke-width="17" fill="none" stroke-linecap="round"/><circle cx="492" cy="155" r="31" fill="#b6e9df"/><path d="M450 239v-30a43 43 0 0 1 86 0v30" fill="#f7f4ec"/><path d="m478 239-8 70-38 35m48-108-47 27-26-18" stroke="#f7f4ec" stroke-width="17" fill="none" stroke-linecap="round"/><path d="M226 71h97a17 17 0 0 1 17 17v36a17 17 0 0 1-17 17h-62l-25 19v-19h-10a17 17 0 0 1-17-17V88a17 17 0 0 1 17-17Z" fill="#f7f4ec"/><path d="M367 84h81a17 17 0 0 1 17 17v31a17 17 0 0 1-17 17h-5v19l-25-19h-51a17 17 0 0 1-17-17v-31a17 17 0 0 1 17-17Z" fill="#f2c15b"/><path d="m232 105 12 12 25-26m99 25h56m-56 12h38" fill="none" stroke="#17324d" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="566" cy="82" r="8" fill="#f2c15b"/><circle cx="83" cy="97" r="5" fill="#b6e9df"/></svg>`)}</div></div>
  <div class="cd-desk-controls no-print"><div class="cd-phase-buttons" role="group" aria-label="Conference companion view"><button type="button" data-cd-phase="prepare" aria-pressed="true">${bi({ en: "Before", es: "Antes" })}</button><button type="button" data-cd-phase="meeting" aria-pressed="false">${bi({ en: "In the meeting", es: "En la reunión" })}</button><button type="button" data-cd-phase="followup" aria-pressed="false">${bi({ en: "After", es: "Después" })}</button></div><p class="cd-desk-save" data-cd-status role="status">${bi({ en: "Your notes stay on this device.", es: "Sus notas quedan en este dispositivo." })}</p></div>
  <div class="cd-panel cd-prepare" data-cd-panel="prepare"><h3 tabindex="-1">${bi({ en: "A little preparation, on your terms", es: "Un poco de preparación, a su manera" })}</h3><p>${bi({ en: "You know your child in ways the school may not. Start with what you want the teacher to know, then choose the questions you want to ask.", es: "Usted conoce a su hijo o hija de formas que quizá la escuela no conozca. Empiece por lo que quiere que sepa el maestro y luego elija sus preguntas." })}</p><div class="cd-readiness"><div><strong data-cd-strength-count>0</strong><span>${bi({ en: "strengths to share", es: "fortalezas para compartir" })}</span></div><div><strong data-cd-question-count>0</strong><span>${bi({ en: "questions on your agenda", es: "preguntas en su agenda" })}</span></div><div><strong data-cd-plan-count>0/4</strong><span>${bi({ en: "parts of your shared plan", es: "partes de su plan compartido" })}</span></div></div><ol class="cd-prepare-routine"><li><strong>${bi({ en: "Share one strength.", es: "Comparta una fortaleza." })}</strong><p>${bi({ en: "An interest, a language, a home routine, or something your child is proud of is a useful place to begin.", es: "Puede empezar por un interés, un idioma, una rutina en casa o algo que le enorgullezca a su hijo o hija." })}</p></li><li><strong>${bi({ en: "Choose a few questions.", es: "Elija algunas preguntas." })}</strong><p>${bi({ en: "Start with the questions that matter most to you. You can reorder them in the meeting view.", es: "Empiece por las preguntas que más le importan. Puede ordenarlas en la vista de la reunión." })}</p></li><li><strong>${bi({ en: "Agree on the next step together.", es: "Acuerden juntos el siguiente paso." })}</strong><p>${bi({ en: "Ask what the school will do, what is realistic at home, and when you will talk again.", es: "Pregunte qué hará la escuela, qué es posible hacer en casa y cuándo volverán a conversar." })}</p></li></ol><div class="cd-desk-actions"><button type="button" class="btn btn-primary" data-fr-step-btn="1">${bi({ en: "Start with my child's strengths", es: "Empezar por las fortalezas de mi hijo(a)" })}</button><button type="button" class="btn secondary" data-fr-step-btn="2">${bi({ en: "Choose my questions", es: "Elegir mis preguntas" })}</button></div></div>
  <div class="cd-panel" data-cd-panel="meeting" hidden><h3 tabindex="-1">${bi({ en: "Your questions, in your order", es: "Sus preguntas, en su orden" })}</h3><p>${bi({ en: "Move your most important question to the top. Keep notes under each question. If time is short, ask how to continue the conversation.", es: "Suba su pregunta más importante al primer lugar. Guarde notas debajo de cada pregunta. Si falta tiempo, pregunte cómo continuar la conversación." })}</p><ol class="cd-agenda" data-cd-agenda aria-label="My conference agenda"></ol><div class="cd-meeting-reminder">${bi({ en: "A phrase to keep handy: Could you show me an example and explain what it tells us?", es: "Una frase útil: ¿Podría mostrarme un ejemplo y explicar qué nos dice?" })}</div><div class="cd-desk-actions no-print"><button type="button" class="btn secondary" data-fr-step-btn="2">${bi({ en: "Add or change questions", es: "Añadir o cambiar preguntas" })}</button><button type="button" class="btn btn-primary" data-fr-step-btn="4">${bi({ en: "Make our plan together", es: "Hacer nuestro plan juntos" })}</button></div></div>
  <div class="cd-panel" data-cd-panel="followup" hidden><h3 tabindex="-1">${bi({ en: "Leave knowing what happens next", es: "Salga sabiendo qué sigue" })}</h3><p>${bi({ en: "This is the plan you write together in step 4. Come back after your check-in to note what changed.", es: "Este es el plan que escriben juntos en el paso 4. Vuelva después del seguimiento para anotar qué cambió." })}</p><dl class="cd-plan-summary" data-cd-plan></dl><div class="cd-desk-actions no-print"><button type="button" class="btn secondary" data-fr-step-btn="4">${bi({ en: "Write or update our plan", es: "Escribir o actualizar nuestro plan" })}</button></div><section class="cd-followup-message"><h4>${bi({ en: "A follow-up message you can use", es: "Un mensaje de seguimiento que puede usar" })}</h4><p class="cd-message-text" data-cd-followup-text></p><button type="button" class="btn secondary no-print" data-cd-copy>${bi({ en: "Copy message", es: "Copiar mensaje" })}</button><p class="fr-hint no-print">${bi({ en: "Nothing is sent. Edit the message before sharing it through your school's usual channel.", es: "No se envía nada. Edite el mensaje antes de compartirlo por el medio habitual de su escuela." })}</p></section><div class="cd-reflection"><label for="cd-reflection">${bi({ en: "After our follow-up: what changed?", es: "Después del seguimiento: ¿qué cambió?" })}</label><p>${bi({ en: "Keep a small example, what helped, or the next question you want to ask.", es: "Guarde un ejemplo breve, qué ayudó o la próxima pregunta que quiera hacer." })}</p><textarea id="cd-reflection" data-cd-reflection rows="3" maxlength="1600"></textarea></div></div>
  <div class="cd-panel cd-export no-print"><div class="cd-desk-actions"><button type="button" class="btn btn-primary" data-cd-download>${bi({ en: "Download my meeting plan", es: "Descargar mi plan para la reunión" })}</button><button type="button" class="btn secondary" data-cd-print>${bi({ en: "Print my meeting plan", es: "Imprimir mi plan para la reunión" })}</button></div></div><p class="cd-trust-note">${bi({ en: "Use a nickname if you prefer. Your answers and notes stay on this device. Download or print a copy to keep it elsewhere.", es: "Puede usar un apodo. Sus respuestas y notas quedan en este dispositivo. Descargue o imprima una copia para guardarla en otro lugar." })}</p>
</section>`;

const STEPS = [
  { n: 1, icon: "ready", label: { en: "About my child", es: "Mi hijo(a)" } },
  {
    n: 2,
    icon: "share",
    label: { en: "Ask the teacher", es: "Preguntar" },
    counter: "data-fr-checked-count",
  },
  {
    n: 3,
    icon: "faces",
    label: { en: "Talk with my child", es: "Conversar" },
    counter: "data-fr-talk-count",
  },
  { n: 4, icon: "plan", label: { en: "Our plan", es: "Nuestro plan" } },
];

const stepper = () => html`<nav class="fr-stepper no-print" aria-label="Conference kit steps">
  ${STEPS.map(
    (
      s,
    ) => html`<button type="button" class="fr-stepper-btn" data-fr-step-btn="${s.n}" aria-current="${s.n === 1 ? "step" : "false"}">
      <span class="fr-stepper-ico" aria-hidden="true">${ico(s.icon, "fr-ico")}</span>
      <span class="fr-stepper-label">${bi(s.label)}${s.counter ? html` <span class="fr-count">(<span ${raw(s.counter)}>0</span>)</span>` : ""}</span>
    </button>`,
  )}
</nav>`;

const field = (id, key, en, es, { area = false, rows = 2 } = {}) => html`<div class="fr-field">
  <label for="${id}">${bi({ en, es })}</label>
  ${area ? html`<textarea id="${id}" rows="${rows}" data-fr-field="${key}"></textarea>` : html`<input type="text" id="${id}" data-fr-field="${key}" autocomplete="off">`}
</div>`;

const stepNav = (back, next) => html`<div class="fr-step-nav no-print">
  ${back ? html`<button type="button" class="btn secondary" data-fr-step-btn="${back.n}">← ${bi(back.label)}</button>` : html`<span></span>`}
  ${next ? html`<button type="button" class="btn btn-primary" data-fr-step-btn="${next.n}">${bi(next.label)} →</button>` : ""}
</div>`;

const subjectCard = (
  g,
  s,
) => html`<section class="fr-subj-card fr-subj-card--${SUBJ_TONE[s.id] || "teal"}" data-fr-subject="${g}-${s.id}">
  <div class="fr-subj-head">
    ${ico(s.id, "fr-ico fr-ico--lg")}
    <div><h4>${bi(s.name)}</h4><p class="fr-subj-focus">${bi(s.focus)}</p></div>
  </div>
  <ul class="fr-q-list">
    ${s.questions.map(
      (q) => html`<li class="fr-q-item" data-fr-q-item>
        <label class="fr-q-label"><input type="checkbox" data-fr-q="${q.id}"><span class="fr-q-text">${bi(q)}</span></label>
      </li>`,
    )}
  </ul>
  <div class="fr-notes-row">
    <label for="fr-note-${g}-${s.id}">${bi({ en: "Teacher's answer / my notes", es: "Respuesta del maestro / mis notas" })}</label>
    <textarea id="fr-note-${g}-${s.id}" rows="2" data-fr-field="note-${g}-${s.id}"></textarea>
  </div>
</section>`;

const talkCard = (m, key, q) => html`<li><label class="fr-talk-card">
  <input type="checkbox" data-fr-talk="${m.grade.id}-${key}">
  <span class="fr-talk-ico">${ico(q.icon)}</span>
  <span class="fr-talk-body">
    <strong class="fr-talk-ask">${bi(q.ask)}</strong>
    ${q.try ? html`<span class="fr-talk-try"><b>${bi(m.labels.try)}</b> ${bi(q.try)}</span>` : ""}
  </span>
  <span class="fr-talk-done">${bi({ en: "We talked about this", es: "Ya conversamos" })}</span>
</label></li>`;

const talkSubject = (m, t) => {
  const s = m.subjects.find((x) => x.id === t.subject);
  return html`<li><label class="fr-talk-card fr-talk-card--subject">
    <input type="checkbox" data-fr-talk="${m.grade.id}-s-${t.subject}">
    <span class="fr-talk-ico">${ico(t.subject)}</span>
    <span class="fr-talk-body">
      <span class="fr-talk-subj">${bi(s.name)}</span>
      <strong class="fr-talk-ask">${bi(t.ask)}</strong>
      <span class="fr-talk-listen"><b>${bi(m.labels.listen)}</b> ${bi(t.listen)}</span>
    </span>
    <span class="fr-talk-done">${bi({ en: "We talked about this", es: "Ya conversamos" })}</span>
  </label></li>`;
};

const childPage = (
  m,
) => html`<section class="fr-child-card" aria-labelledby="fr-child-${m.grade.id}">
  <div class="fr-child-head">${ico("star", "fr-ico fr-ico--lg")}<div><h3 id="fr-child-${m.grade.id}">${bi(m.child.title)}</h3><p class="fr-hint">${bi(m.child.intro)}</p></div></div>
  <fieldset class="fr-feelings">
    <legend>${bi(m.child.feelingAsk)}</legend>
    <div class="fr-feel-row">
      ${m.feelings.map(
        (f) =>
          html`<label class="fr-feel"><input type="radio" name="fr-feel-${m.grade.id}" value="${f.id}" data-fr-feeling="${m.grade.id}"><span class="fr-feel-face">${ico(`face-${f.id}`, "fr-ico fr-ico--face")}</span><span class="fr-feel-text">${bi(f)}</span></label>`,
      )}
    </div>
  </fieldset>
  ${m.child.draw ? html`<p class="fr-hint fr-draw-hint">${bi(m.child.draw)} <span class="no-print">${bi({ en: "Print this page so your child can draw.", es: "Imprima esta página para que su hijo o hija dibuje." })}</span></p><div class="fr-draw-box fr-print-only" aria-hidden="true"></div>` : ""}
  ${m.child.starters.map((s, i) => field(`fr-child-${m.grade.id}-${i}`, `child-${m.grade.id}-${i}`, s.en, s.es))}
</section>`;

export function conferenceGuidePage(data) {
  const models = buildConferenceModels({ fr: data.familyResources, kit: data.conferenceKit });
  const first = models[0];
  const panels = (render) =>
    models.map(
      (m, idx) =>
        html`<div class="fr-grade-panel" data-fr-grade-panel="${m.grade.id}"${idx > 0 ? raw(" hidden") : ""}>${render(m)}</div>`,
    );

  const plannerCss = hashFile(
    new URL("../../../lp/assets/conference-planner.css", import.meta.url),
  );
  const plannerJs = hashFile(new URL("../../../lp/assets/conference-planner.js", import.meta.url));
  return html`<link rel="stylesheet" href="/lp/assets/conference-planner.css?v=${plannerCss}"><div class="wrap at-main fr-root fr-conf-root" data-fr-page="conference" data-fr-view="en" data-fr-active-grade="k-1" data-fr-step="1">
  <div class="fr-conf-top no-print">
    <a class="fr-back-link" href="/access-guide/families/resources/" data-fr-hub-link>← ${bi({ en: "Back to Family Resources", es: "Volver a Recursos para familias" })}</a>
    <p class="fr-privacy-pill">${bi({ en: "Private: saved only on your device", es: "Privado: guardado solo en su dispositivo" })}</p>
  </div>

  ${gradeCardGrid(data.familyResources.grades, "conf")}
  ${flowStrip(first)}
  ${takeWithYou()}
  ${meetingDesk()}
  ${stepper()}

  <article class="fr-sheet" aria-labelledby="fr-sheet-title">
    <header class="fr-sheet-head">
      <div>
        <p class="fr-sheet-kicker">The Language Page · ${bi(first.title)}</p>
        <h2 id="fr-sheet-title" tabindex="-1">${bi({ en: "My conference kit", es: "Mi kit para la conferencia" })}</h2>
      </div>
      <div class="fr-sheet-grade-badge" data-fr-sheet-grade>K–1 · Kindergarten – Grade 1</div>
    </header>

    <div class="fr-step-pane" data-fr-step-pane="1">
      <section class="fr-sheet-block" aria-labelledby="fr-meta-h">
        <h3 id="fr-meta-h">${bi({ en: "Conference details", es: "Datos de la conferencia" })}</h3>
        <div class="fr-form-grid">
          ${field("fr-child", "child", "Child's first name or nickname (optional)", "Nombre o apodo (opcional)")}
          ${field("fr-teacher", "teacher", "Teacher(s)", "Maestro(s)")}
          ${field("fr-date", "date", "Date & time", "Fecha y hora")}
          ${field("fr-interpreter", "interpreter", "Free interpreter needed? Which language?", "¿Necesita intérprete gratuito? ¿Qué idioma?")}
        </div>
      </section>
      <section class="fr-sheet-block" aria-labelledby="fr-about-h">
        <h3 id="fr-about-h">${bi({ en: "What makes my child shine", es: "Lo que hace brillar a mi hijo o hija" })}</h3>
        <p class="fr-hint no-print">${bi({ en: "Tap what fits. These show up on your sheet.", es: "Toque lo que corresponda. Aparecerá en su hoja." })}</p>
        <div class="fr-chip-grid" role="group" aria-label="Child strengths">
          ${first.strengths.map((c) => html`<label class="fr-check-chip"><input type="checkbox" data-fr-strength="${c.id}"><span>${bi(c)}</span></label>`)}
        </div>
        <div class="fr-form-grid">
          ${field("fr-home-works", "homeWorks", "What works well at home / interests", "Qué funciona bien en casa / intereses", { area: true })}
          ${field("fr-top-goal", "topGoal", "My #1 goal or question today", "Mi meta o pregunta #1 hoy", { area: true })}
        </div>
      </section>
      ${stepNav(null, STEPS[1])}
    </div>

    <div class="fr-step-pane" data-fr-step-pane="2">
      <section class="fr-sheet-block" aria-labelledby="fr-subj-h">
        <h3 id="fr-subj-h">${bi({ en: "Ask the teacher", es: "Pregunte al maestro" })}</h3>
        <p class="fr-hint no-print">${bi({ en: "Check 3 to 5 questions that matter most. You do not need to ask them all.", es: "Marque de 3 a 5 preguntas que más le importen. No necesita hacerlas todas." })}</p>
        ${panels((m) => html`<div class="fr-subj-list">${m.subjects.map((s) => subjectCard(m.grade.id, s))}</div>`)}
      </section>
      ${stepNav(STEPS[0], STEPS[2])}
    </div>

    <div class="fr-step-pane" data-fr-step-pane="3">
      <section class="fr-sheet-block" aria-labelledby="fr-talk-h">
        <h3 id="fr-talk-h">${bi(first.labels.title)}</h3>
        ${panels(
          (m) => html`<p class="fr-hint">${bi(m.talk.intro)}</p>
          <h4 class="fr-talk-h">${bi(m.labels.before)}</h4>
          <ul class="fr-talk-list">${m.talk.before.map((q, i) => talkCard(m, `b${i}`, q))}</ul>
          <h4 class="fr-talk-h">${bi(m.labels.subjects)}</h4>
          <ul class="fr-talk-list">${m.talk.subjects.map((t) => talkSubject(m, t))}</ul>
          <h4 class="fr-talk-h">${bi(m.labels.after)}</h4>
          <ul class="fr-talk-list">${m.talk.after.map((q, i) => talkCard(m, `a${i}`, q))}</ul>
          ${childPage(m)}`,
        )}
      </section>
      ${stepNav(STEPS[1], STEPS[3])}
    </div>

    <div class="fr-step-pane" data-fr-step-pane="4">
      <section class="fr-sheet-block" aria-labelledby="fr-next-h">
        <h3 id="fr-next-h">${bi({ en: "Our plan: fill it out together before you leave", es: "Nuestro plan: llénenlo juntos antes de salir" })}</h3>
        <div class="fr-form-grid">
          ${field("fr-plan-school", "planSchool", "1 thing the school or teacher will do", "1 cosa que hará la escuela o el maestro", { area: true })}
          ${field("fr-plan-home", "planHome", "1 simple thing we will try at home (10 min)", "1 cosa sencilla que probaremos en casa (10 min)", { area: true })}
          ${field("fr-plan-contact", "planContact", "Best way to stay in touch (app, text, phone, email)", "Mejor forma de comunicarnos (app, texto, teléfono, correo)")}
          ${field("fr-plan-followup", "planFollowup", "Follow-up date", "Fecha de seguimiento")}
          ${field("fr-meeting-notes", "meetingNotes", "Notes from our meeting (optional)", "Notas de nuestra reunión (opcional)", { area: true, rows: 4 })}
        </div>
      </section>
      <section class="fr-sheet-block fr-sheet-block--ref" aria-labelledby="fr-ref-h">
        <h3 id="fr-ref-h">${bi({ en: "During the meeting", es: "Durante la reunión" })}</h3>
        <div class="fr-two-col">
          <div class="fr-ref-box fr-ref-box--teal">
            <h4>${bi({ en: "Phrases you can read or point to", es: "Frases que puede leer o señalar" })}</h4>
            <ul class="fr-ref-list">${first.phrases.map((p) => html`<li>${bi(p)}</li>`)}</ul>
          </div>
          <div class="fr-ref-box fr-ref-box--amber">
            <h4>${bi({ en: "What to bring", es: "Qué llevar" })}</h4>
            <ul class="fr-bring-list">${first.bring.map((b, i) => html`<li><label class="fr-q-label"><input type="checkbox" data-fr-bring="b-${i}"><span>${bi(b)}</span></label></li>`)}</ul>
          </div>
        </div>
        <div class="fr-ref-box">
          <h4>${bi({ en: "Your rights", es: "Sus derechos" })}</h4>
          <ul class="fr-ref-list">${first.rights.map((r) => html`<li>${bi(r.title)}</li>`)}</ul>
          <p class="fr-hint no-print"><a href="/access-guide/families/resources/">${bi({ en: "Read about your rights in full", es: "Lea sus derechos completos" })}</a></p>
        </div>
      </section>
      ${stepNav(STEPS[2], null)}
    </div>
  </article>

  <p class="muted fr-draft-note no-print">${bi({
    en: "Spanish on this page is a draft awaiting review by a native speaker.",
    es: "El español de esta página es un borrador pendiente de revisión por un hablante nativo.",
  })}</p>
  ${onPageDisclaimer()}
</div><script type="module" src="/lp/assets/conference-planner.js?v=${plannerJs}"></script>`;
}
