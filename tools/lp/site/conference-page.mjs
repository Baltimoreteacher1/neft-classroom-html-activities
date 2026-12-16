// Family–Teacher Conference Kit page (/access-guide/families/conference-guide/).
// Five steps on any device: Get ready · Questions · Talk with my child · At the meeting · Plan & share.
// Reads the same per-grade models as the PDF and Word downloads (tools/lp/conference-kit/model.mjs), so the page,
// the PDF and the Word file always carry the same questions and pictures. Interactive logic is in
// lp/assets/family-resources.js (draft, steps, export) and lp/assets/conference-notes.js (teachers, topics, meeting
// notes, own questions, summary, calendar). CSP script-src 'self': no inline JS or CSS. Everything stays on the device.
import { buildConferenceModels } from "../conference-kit/model.mjs";
import {
  NOT_SURE,
  PLACEMENTS,
  SCORE_COPY as SC,
  SCORE_FIELDS,
  SCORE_SUBJECTS,
} from "../conference-kit/scores.mjs";
import { svg } from "./conference-art.mjs";
import {
  dialogs,
  sayButtons,
  scansBlock,
  scansPrint,
  scansShowBlock,
} from "./conference-extras-page.mjs";
import { gradePicker } from "./family-resources.mjs";
import { onPageDisclaimer } from "./practice.mjs";
import { qrSvg, siteUrl } from "./qr.mjs";
import { html, raw } from "./util.mjs";

const bi = (o) =>
  html`<span class="fr-bi"><span class="fr-en" lang="en">${o.en}</span><span class="fr-es" lang="es">${o.es}</span></span>`;
const b = (en, es) => bi({ en, es });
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
    t: "Tap what is on your mind. Get good questions to ask. Take notes and leave with a plan.",
    k: "fr.conf.lede",
  },
  mini: true,
});

// The client data block: per grade, the teacher roles, note prompts, quick answers and the subject of every question.
export function conferenceGuideData(data) {
  const models = buildConferenceModels({ fr: data.familyResources, kit: data.conferenceKit });
  return Object.fromEntries(
    models.map((m) => [
      m.grade.id,
      {
        label: m.grade.label,
        roles: m.roles,
        cues: m.cues,
        quick: m.quickAnswers,
        subjects: Object.fromEntries(m.subjects.map((s) => [s.id, s.name])),
        questions: Object.fromEntries(
          m.subjects.flatMap((s) =>
            s.questions.map((q) => [q.id, { s: s.id, en: q.en, es: q.es }]),
          ),
        ),
      },
    ]),
  );
}

const STEPS = [
  {
    n: 1,
    icon: "ready",
    label: { en: "Get ready", es: "Prepárese" },
    counter: "data-cn-teacher-count",
  },
  {
    n: 2,
    icon: "share",
    label: { en: "Questions", es: "Preguntas" },
    counter: "data-fr-checked-count",
  },
  {
    n: 3,
    icon: "faces",
    label: { en: "Talk with my child", es: "Hablar con mi hijo(a)" },
    counter: "data-fr-talk-count",
  },
  {
    n: 4,
    icon: "pencil",
    label: { en: "At the meeting", es: "En la reunión" },
    counter: "data-cn-note-count",
  },
  { n: 5, icon: "plan", label: { en: "Plan & share", es: "Plan y compartir" } },
];
// What turns on each step's check mark (counted from the saved draft by lp/assets/conference-extras.js).
const READY_OF_STEP = { 1: "topic", 2: "questions", 3: "child", 4: "notes", 5: "plan" };

// Everything in step 1 except the topics is optional, so it stays folded until the family wants it. The script opens
// a fold that already holds saved answers and opens them all for print.
const fold = (
  id,
  icon,
  title,
  hint,
  body,
  cls = "",
) => html`<details class="fr-sheet-block cn-opt ${cls}" data-cn-opt>
  <summary>${ico(icon, "fr-ico cn-opt-ico")}<span class="cn-opt-text"><span class="cn-opt-title" role="heading" aria-level="3" id="${id}">${title}</span><span class="cn-opt-hint no-print">${hint}</span></span><span class="cn-opt-added no-print" data-cn-opt-added hidden>${b("Added", "Agregado")}</span></summary>
  <div class="cn-opt-body">${body}</div>
</details>`;

const stepper = () => html`<nav class="fr-stepper no-print" aria-label="Conference kit steps">
  ${STEPS.map(
    (
      s,
    ) => html`<button type="button" class="fr-stepper-btn" data-fr-step-btn="${s.n}" data-cx-ready="${READY_OF_STEP[s.n]}" aria-current="${s.n === 1 ? "step" : "false"}">
      <span class="fr-stepper-ico" aria-hidden="true">${ico(s.icon, "fr-ico")}</span>
      <span class="fr-stepper-num" aria-hidden="true">${s.n}</span>
      <span class="fr-stepper-label"><span class="fr-stepper-n">${s.n}. </span>${bi(s.label)}${s.counter ? html` <span class="fr-count">(<span ${raw(s.counter)}>0</span>)</span>` : ""}</span>
    </button>`,
  )}
</nav>`;

const field = (
  id,
  key,
  en,
  es,
  { area = false, rows = 2, type = "text", hint = null } = {},
) => html`<div class="fr-field">
  <label for="${id}">${b(en, es)}</label>
  ${hint ? html`<p class="fr-hint fr-field-hint no-print">${bi(hint)}</p>` : ""}
  ${area ? html`<textarea id="${id}" rows="${rows}" data-fr-field="${key}"></textarea>` : html`<input type="${type}" id="${id}" data-fr-field="${key}" autocomplete="off">`}
</div>`;

// One bar that stays at the bottom of the screen: back, where you are, and the next step by name.
const actionBar =
  () => html`<div class="cn-bar no-print" role="group" aria-label="Move between steps · Pasar de un paso a otro" data-cn-bar>
  <button type="button" class="btn secondary cn-bar-back" data-cn-bar-back hidden>← ${b("Back", "Atrás")}</button>
  <p class="cn-bar-status"><strong data-cn-bar-step></strong><span data-cn-bar-count></span></p>
  <button type="button" class="btn btn-primary cn-bar-next" data-cn-bar-next>${b("Next", "Siguiente")} →</button>
</div>`;

const MIC_TIP = {
  en: "Tip: tap the microphone on your phone's keyboard to talk instead of type.",
  es: "Consejo: toque el micrófono del teclado de su teléfono para hablar en vez de escribir.",
};

// Step 1 — what is on your mind (checks matching questions), who you will meet, conference details, strengths.
const concernsBlock = (
  panels,
) => html`<section class="fr-sheet-block cn-topics no-print" aria-labelledby="cn-topics-h">
  <h3 id="cn-topics-h">${b("What is on your mind?", "¿Qué le preocupa o le interesa?")}</h3>
  <p class="fr-hint">${b("Tap one or more. We check good questions for you in step 2. You can change them later.", "Toque uno o más. Marcamos buenas preguntas para usted en el paso 2. Puede cambiarlas después.")}</p>
  ${panels(
    (m) => html`<div class="cn-topic-grid" role="group" aria-labelledby="cn-topics-h">
      ${m.concerns.map(
        (c) =>
          html`<button type="button" class="cn-topic" aria-pressed="false" data-cn-concern="${m.grade.id}:${c.id}" data-cn-qs="${c.questions.join(" ")}">${ico(c.icon, "fr-ico cn-topic-ico")}<span>${bi(c)}</span><span class="cn-topic-n" aria-hidden="true">+${c.questions.length}</span></button>`,
      )}
    </div>`,
  )}
  <div class="cn-ready-qs" data-cn-ready-qs hidden>
    <p role="status" aria-live="polite" data-cn-topic-status></p>
    <div class="cn-ready-acts">
      <button type="button" class="btn btn-primary" data-fr-step-btn="2">${b("See my questions", "Ver mis preguntas")} →</button>
      <button type="button" class="btn secondary" data-cx-show-open>${b("Show the teacher now", "Mostrar al maestro ahora")}</button>
    </div>
  </div>
</section>`;

// What the summary, the step-4 recap and the Word export need to name scores in the reading language.
export const conferenceScoresData = () => ({
  title: SC.title,
  classGrade: SC.classGrade,
  teacherSaid: SC.teacherSaid,
  notSure: NOT_SURE,
  subjects: SCORE_SUBJECTS.map((s) => ({
    en: s.en,
    es: s.es,
    placement: SCORE_FIELDS.placement(s),
    score: SCORE_FIELDS.score(s),
  })),
  placements: PLACEMENTS.map((p) => ({ en: p.en, es: p.es })),
  questions: SC.questions,
  fields: { classGrade: SCORE_FIELDS.classGrade, teacherSaid: SCORE_FIELDS.teacherSaid },
});

// Step 1 — i-Ready placements and the class grade, what the placements mean, and questions to ask about them.
// Fields use data-fr-field (saved with the draft, read by the summary and the Word export).
const scoresBlock = () =>
  fold(
    "cn-scores-h",
    "plan",
    bi(SC.title),
    b("i-Ready and class grades", "i-Ready y calificaciones"),
    html`<p class="fr-hint no-print">${bi(SC.hint)}</p>
  <div class="cn-score-grid">
    ${SCORE_SUBJECTS.map((s) => {
      const pid = `cn-${SCORE_FIELDS.placement(s)}`;
      const sid = `cn-${SCORE_FIELDS.score(s)}`;
      return html`<fieldset class="cn-score-card">
        <legend>${bi(s)}</legend>
        <div class="fr-field"><label for="${pid}">${bi(SC.placement)}</label>
          <select id="${pid}" data-fr-field="${SCORE_FIELDS.placement(s)}">
            <option value="">—</option>
            ${PLACEMENTS.map((p) => html`<option value="${p.en}">${p.en} · ${p.es}</option>`)}
            <option value="${NOT_SURE.en}">${NOT_SURE.en} · ${NOT_SURE.es}</option>
          </select>
        </div>
        <div class="fr-field"><label for="${sid}">${bi(SC.score)}</label><input id="${sid}" type="text" inputmode="numeric" autocomplete="off" placeholder="512" data-fr-field="${SCORE_FIELDS.score(s)}"></div>
      </fieldset>`;
    })}
    <div class="fr-field cn-class-grade">
      <label for="cn-class-grade">${bi(SC.classGrade)}</label>
      <p class="fr-hint fr-field-hint no-print">${bi(SC.classGradeHint)}</p>
      <textarea id="cn-class-grade" rows="2" data-fr-field="${SCORE_FIELDS.classGrade}"></textarea>
    </div>
  </div>
  <details class="fr-ref-box fr-ref-box--teal cn-ref cn-score-meaning">
    <summary><h4>${bi(SC.meaningTitle)}</h4></summary>
    <ul class="cn-place-list">
      ${PLACEMENTS.map((p) => html`<li class="cn-place cn-place--${p.tone}"><span class="cn-place-dot" aria-hidden="true"></span><span><strong>${b(p.en, p.es)}</strong> ${bi(p.mean)}</span></li>`)}
    </ul>
    <ul class="fr-ref-list">${SC.facts.map((f) => html`<li>${bi(f)}</li>`)}</ul>
  </details>
  <div class="cn-score-qs">
    <h4>${bi(SC.questionsTitle)}</h4>
    <ul class="fr-q-list">
      ${SC.questions.map((q) => html`<li class="fr-q-item"><label class="fr-q-label"><input type="checkbox" data-fr-score-q="${q.id}"><span class="fr-q-text">${bi(q)}</span></label></li>`)}
    </ul>
  </div>
`,
    "cn-scores",
  );

const teachersBlock = (panels) =>
  fold(
    "cn-teachers-h",
    "faces",
    b("Who will you meet?", "¿Con quién se reunirá?"),
    b("Each teacher gets a notes page", "Cada maestro tiene su página de notas"),
    html`<p class="fr-hint no-print">${b("Add each teacher. Each one gets their own notes page in step 4.", "Agregue a cada maestro. Cada uno tendrá su propia página de notas en el paso 4.")}</p>
  <ul class="cn-teacher-list" data-cn-teacher-list aria-live="polite"></ul>
  <div class="cn-add-teacher no-print" role="group" aria-labelledby="cn-add-h">
    <h4 id="cn-add-h" class="cn-add-h">${b("Add a teacher", "Agregar un maestro")}</h4>
    <p class="cn-label" id="cn-role-label">${b("1. Tap what they teach", "1. Toque lo que enseña")}</p>
    ${panels(
      (m) => html`<div class="cn-role-row" role="radiogroup" aria-labelledby="cn-role-label">
        ${m.roles.map(
          (r, i) =>
            html`<label class="cn-role"><input type="radio" name="cn-role-${m.grade.id}" value="${r.id}" data-cn-role${i === 0 ? raw(" checked") : ""}><span>${bi(r)}</span></label>`,
        )}
      </div>`,
    )}
    <div class="cn-add-fields">
      <div class="fr-field"><label for="cn-t-name">${b("2. Name (optional)", "2. Nombre (opcional)")}</label><input id="cn-t-name" type="text" autocomplete="off" placeholder="Ms. Lee / Sra. Lee" data-cn-t-name></div>
      <div class="fr-field"><label for="cn-t-when">${b("Time or room (optional)", "Hora o salón (opcional)")}</label><input id="cn-t-when" type="text" autocomplete="off" placeholder="3:15 · Room 204" data-cn-t-when></div>
    </div>
    <button type="button" class="btn btn-primary" data-cn-add-teacher>${b("+ Add this teacher", "+ Agregar este maestro")}</button>
  </div>
`,
    "cn-teachers",
  );

const subjectCard = (
  g,
  s,
) => html`<section class="fr-subj-card fr-subj-card--${SUBJ_TONE[s.id] || "teal"}" data-fr-subject="${g}-${s.id}">
  <h4 class="fr-subj-head"><button type="button" class="fr-subj-toggle" aria-expanded="false" aria-controls="fr-subj-${g}-${s.id}" data-fr-subj-toggle>${ico(s.id, "fr-ico fr-ico--lg")}<span>${bi(s.name)}</span><span class="fr-subj-picked" data-cn-subj-picked aria-hidden="true"></span></button></h4>
  <div class="fr-subj-body" id="fr-subj-${g}-${s.id}">
    <p class="fr-subj-focus">${bi(s.focus)}</p>
    <ul class="fr-q-list" data-cn-qlist="${g}-${s.id}">
      ${s.questions.map(
        (q) => html`<li class="fr-q-item" data-fr-q-item>
          <label class="fr-q-label"><input type="checkbox" data-fr-q="${q.id}"><span class="fr-q-text">${bi(q)}</span></label>
          ${sayButtons(q)}
        </li>`,
      )}
    </ul>
    <div class="cn-own no-print">
      <label for="cn-own-${g}-${s.id}">${b("Add my own question", "Agregar mi propia pregunta")}</label>
      <div class="cn-own-row"><input id="cn-own-${g}-${s.id}" type="text" autocomplete="off" data-cn-own-input="${g}:${s.id}"><button type="button" class="btn secondary" data-cn-own-add="${g}:${s.id}">${b("Add", "Agregar")}</button></div>
    </div>
  </div>
</section>`;

const talkCard = (m, key, q) => html`<li><label class="fr-talk-card">
  <input type="checkbox" data-fr-talk="${m.grade.id}-${key}">
  <span class="fr-talk-ico">${ico(q.icon)}</span>
  <span class="fr-talk-body">
    <strong class="fr-talk-ask">${bi(q.ask)}</strong>
    ${q.try ? html`<span class="fr-talk-try"><b>${bi(m.labels.try)}</b> ${bi(q.try)}</span>` : ""}
  </span>
  <span class="fr-talk-done">${b("We talked about this", "Ya conversamos")}</span>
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
    <span class="fr-talk-done">${b("We talked about this", "Ya conversamos")}</span>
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
  ${m.child.draw ? html`<p class="fr-hint fr-draw-hint">${bi(m.child.draw)} <span class="no-print">${b("Print this page so your child can draw.", "Imprima esta página para que su hijo o hija dibuje.")}</span></p><div class="fr-draw-box fr-print-only" aria-hidden="true"></div>` : ""}
  ${m.child.starters.map((s, i) => field(`fr-child-${m.grade.id}-${i}`, `child-${m.grade.id}-${i}`, s.en, s.es))}
</section>`;

const shareActions = () => html`<section class="fr-take no-print" aria-labelledby="fr-take-h">
  <div>
    <h3 id="fr-take-h">${b("Keep it and share it", "Guárdelo y compártalo")}</h3>
    <p class="fr-hint">${b("Your summary is ready below. Copy it, text it, add the dates to your calendar, print it, or save it in Word.", "Su resumen está listo abajo. Cópielo, envíelo por mensaje, agregue las fechas a su calendario, imprímalo o guárdelo en Word.")}</p>
  </div>
  <div class="fr-take-actions">
    <button type="button" class="btn btn-primary" data-cn-copy>${b("Copy my notes", "Copiar mis notas")}</button>
    <button type="button" class="btn secondary" data-cn-share hidden>${b("Share or text", "Compartir o enviar")}</button>
    <button type="button" class="btn secondary" data-cn-ics="meeting">${b("Add meeting to calendar", "Agregar la reunión al calendario")}</button>
    <button type="button" class="btn secondary" data-cn-ics="follow">${b("Add follow-up to calendar", "Agregar el seguimiento al calendario")}</button>
    <button type="button" class="btn secondary" data-print>${b("Print", "Imprimir")}</button>
    <button type="button" class="btn secondary" data-fr-export-docx>${b("Save as Word (.docx)", "Guardar en Word (.docx)")}</button>
    <button type="button" class="btn secondary fr-both-btn" data-fr-both aria-pressed="false">${b("Show English and Spanish together", "Mostrar inglés y español juntos")}</button>
  </div>
  <p class="fr-hint fr-pdf-help">${b("To save a filled PDF, choose “Save as PDF” in the print window.", "Para guardar un PDF completado, elija “Guardar como PDF” en la ventana de impresión.")}</p>
  <div class="fr-online-tools">
    <details class="fr-email-details">
      <summary>${b("Email a copy to yourself", "Envíese una copia por correo")}</summary>
      <div class="fr-email-form" data-fr-email-form role="group" aria-labelledby="fr-email-self-label">
        <label id="fr-email-self-label" for="fr-email-self">${b("Your email address", "Su dirección de correo")}</label>
        <div class="fr-email-row"><input id="fr-email-self" type="email" autocomplete="email" placeholder="you@example.com" required><button type="button" class="btn secondary" data-fr-email-submit>${b("Open email draft", "Preparar correo")}</button></div>
        <p class="fr-hint">${b("Your email app opens with your notes. Review the message and send it there; this site does not send or store email.", "Su aplicación de correo abrirá un mensaje con sus notas. Revíselo y envíelo allí; este sitio no envía ni guarda correos.")}</p>
      </div>
    </details>
    <details class="fr-blank-downloads">
      <summary>${b("Blank copies to print", "Copias en blanco para imprimir")}</summary>
      <div class="fr-blank-links">
        <a class="btn secondary fr-dl-btn" href="/lp/assets/downloads/conference-guide-k-1.pdf" download data-fr-pdf-link><span class="fr-dl-tag">PDF</span><span>${b("Blank PDF", "PDF en blanco")}</span></a>
        <a class="btn secondary fr-dl-btn" href="/lp/assets/downloads/conference-guide-k-1.docx" download data-fr-docx-link><span class="fr-dl-tag fr-dl-tag--doc">DOCX</span><span>${b("Blank Word file", "Archivo Word en blanco")}</span></a>
      </div>
    </details>
    <button type="button" class="btn secondary btn-sm" data-fr-clear>${b("Start over (erase my notes)", "Empezar de nuevo (borrar mis notas)")}</button>
  </div>
</section>`;

// Scan-to-open card: a computer or a printout hands the kit to a phone. One code per grade (opens that grade).
const CONF_PATH = "/access-guide/families/conference-guide/";
const phoneQr = (grades) => html`<figure class="cn-qr">
  ${grades.map(
    (g, idx) =>
      html`<span class="cn-qr-code" data-fr-grade-panel="${g.id}"${idx > 0 ? raw(" hidden") : ""}>${raw(
        qrSvg(siteUrl(`${CONF_PATH}?grade=${g.id}`), {
          label: `QR code: open the ${g.label.en} conference kit on a phone`,
          size: 104,
        }),
      )}</span>`,
  )}
  <figcaption class="cn-qr-cap">${b("Scan to open this kit on your phone.", "Escanee para abrir este kit en su teléfono.")} <span class="cn-qr-url">thelanguagepage.com/access-guide/families/conference-guide/</span></figcaption>
</figure>`;

export function conferenceGuidePage(data) {
  const models = buildConferenceModels({ fr: data.familyResources, kit: data.conferenceKit });
  const first = models[0];
  const panels = (render) =>
    models.map(
      (m, idx) =>
        html`<div class="fr-grade-panel" data-fr-grade-panel="${m.grade.id}"${idx > 0 ? raw(" hidden") : ""}>${render(m)}</div>`,
    );

  return html`<div class="wrap at-main fr-root fr-conf-root" data-fr-page="conference" data-fr-view="en" data-fr-active-grade="k-1" data-fr-step="1">
  <div class="fr-grade-dock no-print">${gradePicker(data.familyResources.grades, "conf")}
    <p class="cn-save-ribbon" role="status" aria-live="polite" data-fr-save-status>${b("Saved on this phone. Nothing is sent to the school.", "Guardado en este teléfono. No se envía nada a la escuela.")}</p>
  </div>
  ${stepper()}

  <article class="fr-sheet" aria-labelledby="fr-sheet-title">
    <header class="fr-sheet-head">
      <div>
        <p class="fr-sheet-kicker fr-print-only">The Language Page · ${bi(first.title)}</p>
        <h2 id="fr-sheet-title" tabindex="-1">${b("My conference kit", "Mi kit para la conferencia")}</h2>
        <p class="fr-step-of no-print" data-fr-step-of aria-live="polite"></p>
      </div>
      <p class="fr-sheet-grade-badge">${data.familyResources.grades.map((g, idx) => html`<span data-fr-grade-panel="${g.id}"${idx > 0 ? raw(" hidden") : ""}>${bi(g.label)}</span>`)}</p>
      ${phoneQr(data.familyResources.grades)}
    </header>

    <div class="fr-step-pane" data-fr-step-pane="1">
      ${concernsBlock(panels)}
      <p class="cn-opt-lead no-print">${b("Want to add more? Everything below is optional.", "¿Quiere agregar más? Todo lo de abajo es opcional.")}</p>
      ${fold(
        "fr-meta-h",
        "ready",
        b("Conference details", "Datos de la conferencia"),
        b("Date, name, free interpreter", "Fecha, nombre, intérprete gratis"),
        html`<div class="fr-form-grid">
          ${field("fr-child", "child", "Child's first name or nickname (optional)", "Nombre o apodo de su hijo o hija (opcional)")}
          ${field("fr-date", "date", "Date and time of the meeting", "Fecha y hora de la reunión", { type: "datetime-local" })}
          ${field("fr-interpreter", "interpreter", "Do you need a free interpreter? Which language?", "¿Necesita un intérprete gratis? ¿En qué idioma?", { hint: { en: "You have the right to one. Ask the school before the meeting.", es: "Usted tiene derecho a uno. Pídalo a la escuela antes de la reunión." } })}
        </div>`,
      )}
      ${teachersBlock(panels)}
      ${fold("cx-scans-h", "share", b("My documents", "Mis documentos"), b("Photos of a report card, test or note", "Fotos de una boleta, un examen o una nota"), scansBlock(), "cx-scans")}
      ${scoresBlock()}
      ${fold(
        "fr-about-h",
        "star",
        b("What makes my child shine", "Lo que hace brillar a mi hijo o hija"),
        b("Strengths, interests, your goal", "Fortalezas, intereses, su meta"),
        html`<p class="fr-hint no-print">${b("Tap what fits. Teachers love to hear this first.", "Toque lo que corresponda. A los maestros les gusta escuchar esto primero.")}</p>
        <div class="fr-chip-grid" role="group" aria-label="Child strengths">
          ${first.strengths.map((c) => html`<label class="fr-check-chip"><input type="checkbox" data-fr-strength="${c.id}"><span>${bi(c)}</span></label>`)}
        </div>
        <div class="fr-form-grid">
          ${field("fr-home-works", "homeWorks", "What works well at home / interests", "Qué funciona bien en casa / intereses", { area: true })}
          ${field("fr-top-goal", "topGoal", "My most important goal or question today", "Mi meta o pregunta más importante de hoy", { area: true })}
        </div>`,
      )}
    </div>

    <div class="fr-step-pane" data-fr-step-pane="2">
      <section class="fr-sheet-block" aria-labelledby="fr-subj-h">
        <h3 id="fr-subj-h">${b("Questions for the teacher", "Preguntas para el maestro")}</h3>
        <p class="fr-hint no-print">${b("Tap a subject to see questions for this grade. Check the 3 to 5 that matter most. You can add your own.", "Toque una materia para ver preguntas de este grado. Marque las 3 a 5 que más le importan. Puede agregar las suyas.")}</p>
        ${panels((m) => html`<div class="fr-subj-list">${m.subjects.map((s) => subjectCard(m.grade.id, s))}</div>`)}
      </section>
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
    </div>

    <div class="fr-step-pane" data-fr-step-pane="4">
      <section class="fr-sheet-block cn-meet-block" aria-labelledby="cn-meet-h">
        <h3 id="cn-meet-h">${b("Notes at the meeting", "Notas en la reunión")}</h3>
        <p class="fr-hint no-print">${b("Open this during the meeting. For each question, tap a quick answer and add a few words if you like.", "Abra esto durante la reunión. En cada pregunta, toque una respuesta rápida y agregue unas palabras si quiere.")} <span class="cn-mic">${bi(MIC_TIP)}</span></p>
        <div class="cn-meet" data-cn-meet></div>
      </section>
      ${scansShowBlock()}
      <section class="fr-sheet-block cn-score-notes" aria-labelledby="cn-score-notes-h">
        <h3 id="cn-score-notes-h">${bi(SC.title)}</h3>
        <ul class="cn-score-recall" data-cn-score-recall aria-live="polite"></ul>
        ${field("cn-score-notes", SCORE_FIELDS.teacherSaid, SC.teacherSaid.en, SC.teacherSaid.es, { area: true, rows: 3 })}
      </section>
      <section class="fr-sheet-block fr-sheet-block--ref" aria-labelledby="fr-ref-h">
        <h3 id="fr-ref-h">${b("Help during the meeting", "Ayuda durante la reunión")}</h3>
        <div class="fr-two-col">
          <details class="fr-ref-box fr-ref-box--teal cn-ref" open>
            <summary><h4>${b("Phrases you can read or point to", "Frases que puede leer o señalar")}</h4></summary>
            <ul class="cn-phrase-list">${first.phrases.map(
              (p) => html`<li class="cn-phrase-card">
              <p>${bi(p)}</p>
              <div class="cn-phrase-acts">
                <button type="button" class="btn secondary" data-say="${p.en}">${b("Listen EN", "Escuchar EN")}</button>
                <button type="button" class="btn secondary" data-say="${p.es}" data-say-lang="es">${b("Listen ES", "Escuchar ES")}</button>
                <button type="button" class="btn secondary" data-cn-copy-en="${p.en}" data-cn-copy-es="${p.es}">${b("Copy", "Copiar")}</button>
              </div>
            </li>`,
            )}</ul>
          </details>
          <details class="fr-ref-box fr-ref-box--amber cn-ref">
            <summary><h4>${b("What to bring", "Qué llevar")}</h4></summary>
            <ul class="fr-bring-list">${first.bring.map((x, i) => html`<li><label class="fr-q-label"><input type="checkbox" data-fr-bring="b-${i}"><span>${bi(x)}</span></label></li>`)}</ul>
          </details>
        </div>
        <details class="fr-ref-box cn-ref">
          <summary><h4>${b("Your rights", "Sus derechos")}</h4></summary>
          <ul class="fr-ref-list">${first.rights.map((r) => html`<li>${bi(r.title)}</li>`)}</ul>
          <p class="fr-hint no-print"><a href="/access-guide/families/resources/">${b("Read all of your rights", "Lea todos sus derechos")}</a></p>
        </details>
      </section>
    </div>

    <div class="fr-step-pane" data-fr-step-pane="5">
      <section class="fr-sheet-block" aria-labelledby="fr-next-h">
        <h3 id="fr-next-h">${b("Our plan: fill it out together before you leave", "Nuestro plan: llénenlo juntos antes de salir")}</h3>
        <div class="fr-form-grid">
          ${field("fr-plan-school", "planSchool", "1 thing the school or teacher will do", "1 cosa que hará la escuela o el maestro", { area: true })}
          ${field("fr-plan-home", "planHome", "1 simple thing we will try at home (10 min)", "1 cosa sencilla que probaremos en casa (10 min)", { area: true })}
          ${field("fr-plan-contact", "planContact", "Best way to stay in touch (app, text, phone, email)", "Mejor forma de comunicarnos (app, texto, teléfono, correo)")}
          ${field("fr-plan-followup", "planFollowup", "Follow-up date", "Fecha de seguimiento", { type: "date" })}
          ${field("fr-meeting-notes", "meetingNotes", "Other notes (optional)", "Otras notas (opcional)", { area: true, rows: 3 })}
        </div>
      </section>
      <section class="fr-sheet-block cn-summary-block no-print" aria-labelledby="cn-sum-h">
        <h3 id="cn-sum-h">${b("My summary", "Mi resumen")}</h3>
        <pre class="cn-summary" data-cn-summary tabindex="0"></pre>
      </section>
      ${shareActions()}
    </div>
    ${scansPrint()}
  </article>
  ${actionBar()}
  ${dialogs()}

  <p class="muted fr-draft-note no-print">${b("Spanish on this page is a draft awaiting review by a native speaker.", "El español de esta página es un borrador pendiente de revisión por un hablante nativo.")}</p>
  ${onPageDisclaimer()}
</div>`;
}
