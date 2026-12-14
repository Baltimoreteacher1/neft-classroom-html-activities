// Conference Kit extras (markup only): document scans, readiness meter, listen buttons and the big-screen
// "Show my teacher" view. Behaviour lives in lp/assets/conference-extras.js. Photos stay on the device (IndexedDB).
import { html } from "./util.mjs";

const bi = (o) =>
  html`<span class="fr-bi"><span class="fr-en" lang="en">${o.en}</span><span class="fr-es" lang="es">${o.es}</span></span>`;
const b = (en, es) => bi({ en, es });

// The five things that make a family "ready". The script counts these from the saved draft.
export const READY_STEPS = [
  { id: "topic", en: "Pick what is on your mind", es: "Elija qué le preocupa" },
  { id: "questions", en: "Choose your questions", es: "Elija sus preguntas" },
  { id: "child", en: "Talk with your child", es: "Hable con su hijo(a)" },
  { id: "notes", en: "Take notes at the meeting", es: "Tome notas en la reunión" },
  { id: "plan", en: "Make a plan together", es: "Hagan un plan juntos" },
];

export const readinessBar =
  () => html`<section class="cx-ready no-print" aria-labelledby="cx-ready-h">
  <h3 id="cx-ready-h" class="cx-ready-h">${b("Your progress", "Su progreso")}</h3>
  <ol class="cx-ready-list">
    ${READY_STEPS.map((s) => html`<li class="cx-ready-item" data-cx-ready="${s.id}"><span class="cx-ready-dot" aria-hidden="true"></span><span class="cx-ready-text">${bi(s)}</span></li>`)}
  </ol>
  <div class="cx-ready-bar" role="progressbar" aria-labelledby="cx-ready-h" aria-valuemin="0" aria-valuemax="5" aria-valuenow="0" data-cx-ready-bar><span class="cx-ready-fill" data-cx-ready-fill></span></div>
  <p class="cx-ready-msg" role="status" aria-live="polite" data-cx-ready-msg></p>
</section>`;

const scanTools = () => html`<div class="cx-scan-actions no-print">
  <label class="btn btn-primary cx-scan-btn">${b("Scan with camera", "Escanear con la cámara")}<input type="file" accept="image/*" capture="environment" class="cx-file" data-cx-file multiple></label>
  <label class="btn secondary cx-scan-btn">${b("Choose a photo", "Elegir una foto")}<input type="file" accept="image/*" class="cx-file" data-cx-file multiple></label>
</div>`;

// Step 1: add and manage documents.
export const scansBlock =
  () => html`<section class="fr-sheet-block cx-scans" aria-labelledby="cx-scans-h" data-cx-scans="manage">
  <h3 id="cx-scans-h">${b("My documents", "Mis documentos")}</h3>
  <p class="fr-hint no-print">${b("Take a photo of a report card, a test, or a note from school. Hold the paper flat in good light. Tap what it is.", "Tome una foto de una boleta de calificaciones, un examen o una nota de la escuela. Sostenga el papel plano y con buena luz. Toque qué es.")}</p>
  ${scanTools()}
  <p class="cx-scan-status fr-hint" role="status" aria-live="polite" data-cx-scan-status></p>
  <ul class="cx-scan-list" data-cx-scan-list></ul>
  <p class="cx-scan-empty fr-hint" data-cx-scan-empty>${b("No documents yet. This is optional.", "Todavía no hay documentos. Esto es opcional.")}</p>
  <p class="fr-hint no-print cx-private">${b("Photos stay on this phone. They are not uploaded or sent to the school. “Start over” erases them.", "Las fotos se quedan en este teléfono. No se suben ni se envían a la escuela. “Empezar de nuevo” las borra.")}</p>
</section>`;

// Step 4: the same documents, ready to show the teacher; plus the big-screen button.
export const scansShowBlock =
  () => html`<section class="fr-sheet-block cx-scans cx-scans--show" aria-labelledby="cx-show-h" data-cx-scans="show">
  <h3 id="cx-show-h">${b("Show the teacher", "Muéstrele al maestro")}</h3>
  <div class="cx-show-actions no-print">
    <button type="button" class="btn btn-primary" data-cx-show-open>${b("Show my questions big", "Mostrar mis preguntas en grande")}</button>
    ${scanTools()}
  </div>
  <ul class="cx-scan-list" data-cx-scan-list></ul>
  <p class="cx-scan-empty fr-hint" data-cx-scan-empty>${b("No documents added. You can add one in step 1 or here.", "No agregó documentos. Puede agregar uno en el paso 1 o aquí.")}</p>
</section>`;

// A hidden copy that only appears on paper, so the printed kit carries the scans.
export const scansPrint = () =>
  html`<section class="cx-print-scans fr-print-only" aria-hidden="true" data-cx-print-scans></section>`;

// Full-screen viewer (one document) and the big-screen question card.
export const dialogs =
  () => html`<dialog class="cx-viewer no-print" data-cx-viewer aria-labelledby="cx-viewer-title">
  <div class="cx-viewer-bar">
    <strong id="cx-viewer-title" data-cx-viewer-title></strong>
    <button type="button" class="btn secondary" data-cx-viewer-close>${b("Close", "Cerrar")}</button>
  </div>
  <div class="cx-viewer-stage"><img alt="" data-cx-viewer-img></div>
  <div class="cx-viewer-nav">
    <button type="button" class="btn secondary" data-cx-viewer-prev>← ${b("Back", "Anterior")}</button>
    <button type="button" class="btn secondary" data-cx-viewer-turn>${b("Turn", "Girar")}</button>
    <button type="button" class="btn secondary" data-cx-viewer-next>${b("Next", "Siguiente")} →</button>
  </div>
</dialog>
<dialog class="cx-big no-print" data-cx-big aria-labelledby="cx-big-title">
  <div class="cx-viewer-bar">
    <strong id="cx-big-title">${b("My questions for you", "Mis preguntas para usted")}</strong>
    <button type="button" class="btn secondary" data-cx-big-close>${b("Close", "Cerrar")}</button>
  </div>
  <ol class="cx-big-list" data-cx-big-list></ol>
</dialog>`;

// Listen buttons that sit beside (not inside) a question's label, so tapping them never checks the box.
export const sayButtons = (q) => html`<span class="cx-say no-print">
  <button type="button" class="cx-say-btn" data-say="${q.en}" aria-label="Listen in English: ${q.en}">🔊 EN</button>
  <button type="button" class="cx-say-btn" data-say="${q.es}" data-say-lang="es" aria-label="Escuchar en español: ${q.es}">🔊 ES</button>
</span>`;
