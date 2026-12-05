// WIDA Access Prep Hub: original four-domain practice for every content band.
// Organizes practice across Listening, Reading, Speaking, and Writing, with direct launch routes.
import { crumbsHTML, recorderHTML } from "../components.js";
import { loadIndex, loadPrep } from "../content.js";
import { i18nFor } from "../i18n.js";
import { isRecording } from "../recorder.js";
import { loadRecord } from "../store.js";
import { STUDIOS, studioPath } from "../studios.js";
import { BASE, CORE_DOMAINS, DOMAIN_META, html, icon, raw } from "../util.js";
import { isDone, wordSentenceCheck } from "../prep/model.js";
import { PREP_SKILL_LIST, isPrepSkill } from "../prep/registry.js";
import { hearPairHTML } from "../prep/ui.js";

// /access-prep/<skill>[/<set>] is a skill builder (src/prep/view.js), loaded only when opened.
let prepView = null;

const DOMAIN_ICONS = {
  Listening: "listening",
  Reading: "reading",
  Speaking: "speaking",
  Writing: "writing",
  "Model-Test": "tests",
};

const DOMAIN_DESCRIPTIONS = {
  Listening: [
    "Follow spoken academic instructions, identify key details, and comprehend oral narratives and science reports.",
    "Sigue instrucciones orales académicas, identifica detalles clave y comprende narraciones y reportes de ciencias.",
  ],
  Reading: [
    "Read informational and narrative texts across science, social studies, math, and language arts with instant evidence checks.",
    "Lee textos informativos y narrativos de ciencias, estudios sociales, matemáticas y lengua con comprobación de evidencia.",
  ],
  Speaking: [
    "Listen to student audio models, structure responses with academic frames, and record spoken answers.",
    "Escucha modelos de audio de estudiantes, estructura respuestas con marcos académicos y graba tus intervenciones.",
  ],
  Writing: [
    "Construct sentences, paragraphs, and multi-paragraph reports with vocabulary banks, sentence frames, and rubrics.",
    "Construye oraciones, párrafos e informes con bancos de palabras, estructuras de oraciones y rúbricas.",
  ],
  "Model-Test": [
    "Simulate full standardized testing sessions with authentic multi-part item formats and timing.",
    "Simula sesiones completas de prueba estandarizada con formatos auténticos de ítems y control de tiempo.",
  ],
};

const EARLY_DOMAIN_DESCRIPTIONS = {
  Listening: ["Hear a short story or directions, then choose the picture or detail that fits.", "Escucha un cuento breve o instrucciones y elige la imagen o el detalle correcto."],
  Reading: ["Use pictures and short texts to find words, details, and ideas.", "Usa imágenes y textos breves para encontrar palabras, detalles e ideas."],
  Speaking: ["Look, listen, and say what you notice. Record or speak to a grown-up.", "Observa, escucha y cuenta lo que notas. Graba tu voz o habla con una persona adulta."],
  Writing: ["Draw, label, and write words or sentences. Print a page when you want to use a pencil.", "Dibuja, escribe etiquetas y forma palabras u oraciones. Imprime una página si quieres usar lápiz."],
};

const TYPE_LABELS = {
  multipleChoice: ["Choose", "Elige"],
  multiSelect: ["Choose all", "Elige todas"],
  sort: ["Sort", "Clasifica"],
  order: ["Sequence", "Ordena"],
  cloze: ["Fill in", "Completa"],
  hotText: ["Evidence", "Evidencia"],
  constructed: ["Constructed Response", "Respuesta escrita"],
  worksheet: ["Printable", "Imprimible"],
};

const BAND_META = {
  K: {
    label: "Kindergarten",
    labelEs: "Kínder",
    sub: "Kindergarten · practice with a grown-up",
    subEs: "Kínder · práctica con una persona adulta",
    contentBands: ["K"],
    defaultPicker: "K",
    tagline: "Listen to short stories, point to pictures, speak about what you notice, and draw or write with support.",
    taglineEs: "Escucha cuentos breves, señala dibujos, habla de lo que observas y dibuja o escribe con apoyo.",
  },
  1: {
    label: "Grade 1",
    labelEs: "1.º grado",
    sub: "Grade 1 · picture and story practice",
    subEs: "1.º grado · práctica con imágenes y cuentos",
    contentBands: ["1"],
    defaultPicker: "1",
    tagline: "Hear and read short texts, tell ideas aloud, and write words and sentences with a pencil.",
    taglineEs: "Escucha y lee textos breves, expresa ideas en voz alta y escribe palabras y oraciones con lápiz.",
  },
  "2-3": {
    label: "Grades 2–3",
    labelEs: "Grados 2–3",
    sub: "Early elementary multilingual learners · Grades 2 and 3",
    subEs: "Estudiantes multilingües de primaria · 2.º y 3.º grado",
    contentBands: ["2-3"],
    defaultPicker: "2-3",
    tagline: "Practice listening for details, reading short texts, explaining ideas aloud, and writing connected sentences.",
    taglineEs: "Practica escuchar detalles, leer textos breves, explicar ideas en voz alta y escribir oraciones conectadas.",
  },
  "3-5": {
    label: "Grades 3–5",
    labelEs: "Grados 3–5",
    sub: "Elementary Multilingual Learners · Grades 3, 4, and 5",
    subEs: "Estudiantes multilingües de primaria · 3.º, 4.º y 5.º grado",
    contentBands: ["3-5"],
    defaultPicker: "3-5",
    tagline: "Academic vocabulary, structured reading with visual scaffolds, audio-supported speaking, and paragraph writing.",
    taglineEs: "Vocabulario académico, lectura estructurada con apoyos visuales, expresión oral con audio y redacción de párrafos.",
  },
  "6-8": {
    label: "Grades 6–8",
    labelEs: "Grados 6–8",
    sub: "Middle School Multilingual Learners · Grades 6, 7, and 8",
    subEs: "Estudiantes multilingües de secundaria · 6.º, 7.º y 8.º grado",
    contentBands: ["6-8"],
    defaultPicker: "6-8",
    tagline: "Complex informational and literary texts, cross-disciplinary debate, multi-paragraph synthesis, and ACCESS-style practice formats.",
    taglineEs: "Textos informativos y literarios complejos, debate interdisciplinario, síntesis de múltiples párrafos y formatos de práctica al estilo de ACCESS.",
  },
};

let currentBandSelection = "6-8";
let currentDomainFilter = "all";
let currentTierFilter = "all";
let searchQuery = "";
let workbenchTab = "duo"; // "duo" | "ext"
let inlineDuoPlaced = [];
let inlineDuoChecked = null;
let inlineExtText = "";
// Each tier group opens with a short preview; "Show all" expands that one group. A search shows every match.
// Phones stack one card per row, so they preview three.
const previewSize = () => (typeof matchMedia === "function" && matchMedia("(max-width: 599px)").matches ? 3 : 6);
const expanded = new Set();

function cappedGridHTML(list, key, I) {
  const all = Boolean(searchQuery.trim()) || expanded.has(key) || list.length <= previewSize();
  const shown = all ? list : list.slice(0, previewSize());
  return html`<div class="prep-act-grid" style="display:grid; grid-template-columns:repeat(auto-fill, minmax(320px, 1fr)); gap:0.75rem;">
      ${shown.map((act) => activityRowHTML(act, I))}
    </div>
    ${all ? "" : html`<p class="prep-more"><button type="button" class="btn small" data-prep-more="${key}" aria-label="${I.S(`Show all ${list.length} activities in this group`, `Mostrar las ${list.length} actividades de este grupo`)}">${I.T(`Show all ${list.length}`, `Mostrar las ${list.length}`)} ${icon("chevron-down")}</button></p>`}`;
}

function bandFromRoute(grades) {
  const g = String(grades || "").trim();
  if (g === "K" || g === "k") return "K";
  if (g === "1") return "1";
  if (g === "2-3") return "2-3";
  if (g === "3-5" || g === "4-5" || g === "3" || g === "4" || g === "5") return "3-5";
  if (g === "6-8" || g === "6" || g === "7" || g === "8" || g === "7-8") return "6-8";
  return currentBandSelection || "6-8";
}

/** Flatten all activities for a given band grouping from index.json */
function collectBandActivities(indexData, bandKey) {
  const meta = BAND_META[bandKey] || BAND_META["6-8"];
  const domainsToInclude = bandKey === "6-8" ? [...CORE_DOMAINS, "Model-Test"] : [...CORE_DOMAINS];
  const results = {};

  for (const d of domainsToInclude) {
    results[d] = { A: [], BC: [] };
  }

  for (const cb of meta.contentBands) {
    const bandObj = indexData.bands?.[cb];
    if (!bandObj?.domains) continue;

    for (const domain of domainsToInclude) {
      const dObj = bandObj.domains[domain];
      if (!dObj?.levels) continue;

      for (const [lvl, lvlObj] of Object.entries(dObj.levels)) {
        // In Model-Test, levels are named "6-8-A" and "6-8-B"
        const isTierA = lvl === "A" || lvl === "6-8-A";
        const tierGroup = isTierA ? "A" : "BC";
        const displayLevel = lvl.includes("-") ? lvl.split("-").pop() : lvl;
        const doneSet = new Set(loadRecord(cb, domain, lvl).complete || []);

        for (const act of lvlObj.activities || []) {
          // act format: [id, title, type, skill, minutes, grades?]
          const [id, title, type, skill, minutes, grades] = act;
          const href =
            domain === "Model-Test"
              ? `${BASE}/Model-Test/6-8/${displayLevel}/${id}?grades=${cb}`
              : `${BASE}/${domain}/${lvl}/${id}?grades=${cb}`;

          results[domain][tierGroup].push({
            id,
            title,
            type: type || "multipleChoice",
            skill: skill || "",
            minutes: minutes || 5,
            level: displayLevel,
            rawLevel: lvl,
            tierGroup,
            band: cb,
            domain,
            grades: Array.isArray(grades) ? grades : [],
            done: doneSet.has(id),
            href,
          });
        }
      }
    }
  }

  return results;
}

function activityRowHTML(act, I) {
  const earlyProduction = act.type === "constructed" && ["K", "1", "2-3"].includes(act.band);
  const typeText = earlyProduction
    ? I.T(act.domain === "Speaking" ? "Speak" : "Write", act.domain === "Speaking" ? "Habla" : "Escribe")
    : TYPE_LABELS[act.type]
    ? I.T(TYPE_LABELS[act.type][0], TYPE_LABELS[act.type][1])
    : act.type;
  const isTierA = act.tierGroup === "A";

  return html`
    <div class="prep-act-item ${act.done ? "is-done" : ""}" data-prep-id="${act.id}" data-type="${act.type}">
      <div class="prep-act-main">
        <div class="prep-act-meta-row">
          <span class="prep-tier-tag ${isTierA ? "tag-tier-a" : "tag-tier-bc"}">
            ${act.band === "K"
              ? I.T(isTierA ? "Starting support" : "Growing support", isTierA ? "Apoyo inicial" : "Apoyo para avanzar")
              : isTierA ? "Tier A" : `Tier ${act.level}`}
          </span>
          <span class="prep-type-tag">${typeText}</span>
          <span class="prep-time-tag">${icon("clock")} ${act.minutes} min</span>
          ${act.done ? html`<span class="prep-done-pill">${icon("check")} ${I.T("Done", "Hecho")}</span>` : ""}
        </div>
        <h4 class="prep-act-title">
          <a href="${act.href}">${act.title}</a>
        </h4>
        ${act.skill ? html`<p class="prep-act-skill">${act.skill}</p>` : ""}
      </div>
      <div class="prep-act-action">
        <a class="btn btn-sm btn-primary prep-play-btn" href="${act.href}">
          <span>${act.done ? I.T("Review", "Repasar") : I.T("Start", "Iniciar")}</span>
          ${icon("arrow-right")}
        </a>
      </div>
    </div>
  `;
}

/** Audience & Age strip: clear starting doors for Students, Teachers, Families, and Early Learners K–2. */
function audienceStripHTML(I, band) {
  return html`<section class="prep-audience-strip" aria-label="${I.S("Paths for students, teachers, families, and early grades", "Rutas para estudiantes, docentes, familias y primeros grados")}">
    <a class="prep-audience-card" href="${BASE}/access-prep/daily-drill?grades=${band}">
      <span class="prep-audience-ico">${icon("sparkle")}</span>
      <span>
        <strong>${I.T("Students · Language Path & Micro-Drills", "Estudiantes · Ruta y microejercicios")}</strong>
        <span class="fine">${I.T("5-step interactive sets: match words, listen slow or normal, and forge sentences.", "Conjuntos interactivos de 5 pasos: une palabras, escucha lento o normal y forja oraciones.")}</span>
      </span>
    </a>
    <a class="prep-audience-card" href="${BASE}/access-prep/extempore-speak?grades=${band}">
      <span class="prep-audience-ico">${icon("speaking")}</span>
      <span>
        <strong>${I.T("Students · Speaking Lab", "Estudiantes · Laboratorio oral")}</strong>
        <span class="fine">${I.T("Hear a model student, then respond across Tier A, Tier B, and Tier C turns.", "Escucha a un estudiante modelo y responde en turnos de Nivel A, Nivel B y Nivel C.")}</span>
      </span>
    </a>
    <a class="prep-audience-card" href="${BASE}/start?grades=${band}">
      <span class="prep-audience-ico">${icon("teacher")}</span>
      <span>
        <strong>${I.T("Teachers · Tour, Lesson Builder & Class", "Docentes · Recorrido, lecciones y clase")}</strong>
        <span class="fine">${I.T("Project whole-class routines, build a lesson in one click, or review evidence.", "Proyecta rutinas de clase, crea una lección en un clic o revisa la evidencia.")}</span>
      </span>
    </a>
    <a class="prep-audience-card" href="${BASE}/family?grades=${band}">
      <span class="prep-audience-ico">${icon("families")}</span>
      <span>
        <strong>${I.T("Families & K–2 · Home Talk & Early Hub", "Familias y K–2 · Casa y primeros grados")}</strong>
        <span class="fine">${I.T("Bilingual home activities and audio-first practice for younger learners.", "Actividades bilingües para casa y práctica con audio para los más pequeños.")}</span>
      </span>
    </a>
  </section>`;
}

/** Embedded interactive Duolingo Skill Path + Speaking Workbench directly on /access-prep. */
function liveWorkbenchHTML(I, band, duoSets = [], extSets = []) {
  const duoSet = duoSets[0];
  const extSet = extSets[0];
  if (!duoSet || !extSet) return "";
  const offsets = ["is-center", "is-left", "is-center", "is-right"];
  const targetParts = duoSet.forge.parts.filter((p) => typeof p === "object").map((p) => p.answer);
  const bankTiles = duoSet.forge.parts.filter((p) => typeof p === "object").flatMap((p) => p.options);
  const lowerExt = inlineExtText.toLowerCase();

  return html`<section class="prep-live-workbench" id="prep-workbench" data-fold aria-labelledby="prepWbH">
    <div class="prep-wb-header">
      <div>
        <p class="prep-eyebrow">${icon("sparkle")} ${I.T("Interactive Live Practice Stage", "Escenario interactivo de práctica en vivo")}</p>
        <h2 id="prepWbH">${I.T("Try a Skill Path or the Speaking Lab right here", "Prueba una Ruta de destrezas o el Estudio oral aquí mismo")}</h2>
      </div>
      <div class="prep-wb-tabs" role="tablist" aria-label="${I.S("Choose live practice mode", "Elige modo de práctica en vivo")}">
        <button
          type="button"
          role="tab"
          class="btn small ${workbenchTab === "duo" ? "btn-primary" : ""}"
          data-prep-wb="duo"
          aria-selected="${String(workbenchTab === "duo")}"
        >
          ${icon("sparkle")} ${I.T("1. Skill Path & Word Bank", "1. Ruta y Banco de Palabras")}
        </button>
        <button
          type="button"
          role="tab"
          class="btn small ${workbenchTab === "ext" ? "btn-primary" : ""}"
          data-prep-wb="ext"
          aria-selected="${String(workbenchTab === "ext")}"
        >
          ${icon("speaking")} ${I.T("2. Speaking Studio", "2. Estudio oral")}
        </button>
      </div>
    </div>

    ${
      workbenchTab === "duo"
        ? html`<div class="prep-wb-grid">
            <div class="duo-unit-stage">
              <div class="duo-unit-banner">
                <div>
                  <p class="duo-unit-kicker">${I.T(`SKILL PATH · GRADES ${band.replace("-", "–")}`, `RUTA · GRADOS ${band.replace("-", "–")}`)}</p>
                  <h3 class="duo-unit-title">${I.T("Tap any stepping stone to open its 5-step lesson", "Toca cualquier piedra para abrir su lección de 5 pasos")}</h3>
                </div>
                <a class="btn small" href="${BASE}/access-prep/daily-drill?grades=${band}">
                  ${I.T("All sets", "Todos")} ${icon("arrow-right")}
                </a>
              </div>
              <ol class="duo-winding-path">
                ${duoSets.map((s, idx) => {
                  const done = isDone("daily-drill", s.id);
                  return html`<li class="duo-winding-row ${offsets[idx % offsets.length]}">
                    ${idx === 0 && !done ? html`<span class="duo-start-pill">${I.T("START", "EMPEZAR")}</span>` : ""}
                    <a
                      class="duo-stone ${done ? "is-done" : ""} ${idx === 0 ? "is-current" : ""}"
                      href="${BASE}/access-prep/daily-drill/${s.id}?grades=${band}"
                      aria-label="${I.S(s.title, s.titleEs || s.title)}"
                    >
                      <span class="duo-stone-ico">${icon(done ? "check" : "star")}</span>
                    </a>
                    <span class="duo-stone-caption">${I.T(s.title, s.titleEs || s.title)} · ${s.area}</span>
                  </li>`;
                })}
              </ol>
            </div>

            <div class="prep-wb-player">
              <div class="duo-topbar">
                <div class="duo-progress-track" aria-hidden="true">
                  <div class="duo-progress-fill" style="width:${Math.min(100, Math.max(20, Math.round((inlineDuoPlaced.length / targetParts.length) * 100)))}%">
                    <span class="duo-progress-shine"></span>
                  </div>
                </div>
                <span class="duo-step-pill">${duoSet.area} · ${duoSet.kind}</span>
              </div>
              <p class="fine"><strong>${I.T("Quick Challenge — Upgrade this everyday sentence:", "Reto rápido — Mejora esta oración cotidiana:")}</strong></p>
              <blockquote class="prep-prompt">
                <p lang="en">${duoSet.forge.starter}</p>
                ${hearPairHTML(I, duoSet.forge.starter)}
              </blockquote>
              <div class="duo-lined-tray">
                <span class="duo-tray-label">${I.T("Tap 3 clauses in order to forge the academic sentence:", "Toca 3 cláusulas en orden para forjar la oración académica:")}</span>
                <div class="duo-placed-row">
                  ${inlineDuoPlaced.length
                    ? inlineDuoPlaced.map(
                        (t, idx) =>
                          html`<button type="button" class="duo-tile3d is-placed" data-wb-duo-remove="${idx}">
                            <span class="duo-slot-badge">${idx + 1}</span>
                            <span lang="en">${t}</span>
                            <span aria-hidden="true">×</span>
                          </button>`,
                      )
                    : html`<span class="duo-empty-slot is-target">${I.T("Tap tiles below…", "Toca las fichas abajo…")}</span>`}
                </div>
              </div>
              <div class="duo-bank-grid">
                ${bankTiles.map((opt) => {
                  const used = inlineDuoPlaced.includes(opt);
                  return html`<button
                    type="button"
                    class="duo-tile3d ${used ? "is-used-tile" : ""}"
                    data-wb-duo-add="${opt}"
                    ${used ? raw("disabled") : ""}
                  >
                    <span lang="en">${opt}</span>
                  </button>`;
                })}
              </div>
              <div class="row-actions" style="margin-top:0.85rem;">
                <button
                  type="button"
                  class="btn btn-primary"
                  data-wb-duo-check
                  ${inlineDuoPlaced.length === targetParts.length ? "" : raw("disabled")}
                >
                  ${icon("check")} ${I.T("Check my sentence", "Revisar mi oración")}
                </button>
                <a class="btn" href="${BASE}/access-prep/daily-drill/${duoSet.id}?grades=${band}">
                  ${I.T("Open full 5-step lesson", "Abrir lección completa de 5 pasos")} ${icon("arrow-right")}
                </a>
              </div>
              ${
                inlineDuoChecked !== null
                  ? html`<div class="feedback ${inlineDuoChecked ? "is-right" : "is-hint"}" role="status" style="margin-top:0.75rem;">
                      <p class="fb-title">
                        ${icon(inlineDuoChecked ? "check" : "retry")}
                        ${inlineDuoChecked ? I.T("Nicely done! Academic sentence forged.", "¡Muy bien! Oración académica forjada.") : I.T("Almost! Pick the three strongest academic clauses in order.", "¡Casi! Elige las tres cláusulas académicas más sólidas en orden.")}
                      </p>
                      <p class="prep-model" lang="en">${duoSet.forge.model} ${hearPairHTML(I, duoSet.forge.model)}</p>
                    </div>`
                  : ""
              }
            </div>
          </div>`
        : html`<div class="ext-studio-split">
            <aside class="ext-left-pane">
              <div class="ext-monitor">
                <div class="ext-monitor-head">
                  <span class="ext-avatar-chip">${icon("teacher")}</span>
                  <div>
                    <strong class="ext-monitor-title">${I.T("Instructor Prompt", "Consigna docente")} · ${extSet.title}</strong>
                    <span class="fine">${extSet.area} · ${extSet.kind}</span>
                  </div>
                </div>
                <p class="ext-prompt-script" lang="en">${extSet.scene.teacherPrompt}</p>
                <div class="ext-monitor-controls">
                  ${hearPairHTML(I, extSet.scene.teacherPrompt, I.T("Play Prompt", "Escuchar consigna"))}
                </div>
              </div>
              <div class="ext-exemplar-box">
                <div class="prep-answer-h">
                  <strong>${icon("speaking")} ${I.T(`Model Student (${extSet.scene.modelStudent.name})`, `Estudiante modelo (${extSet.scene.modelStudent.name})`)}</strong>
                  ${hearPairHTML(I, extSet.scene.modelStudent.text)}
                </div>
                <p lang="en">${extSet.scene.modelStudent.text}</p>
              </div>
            </aside>
            <div class="ext-right-pane">
              <blockquote class="prep-prompt">
                <p lang="en"><strong>${extSet.turn3.prompt}</strong></p>
                ${hearPairHTML(I, extSet.turn3.prompt)}
              </blockquote>
              <div class="ext-radar-panel">
                <p class="ext-radar-title">
                  ${icon("sparkle")}
                  <strong>${I.T("Live WIDA Language Radar (tap any word or connector to add it):", "Radar de lenguaje WIDA en vivo (toca para agregar):")}</strong>
                </p>
                <div class="ext-radar-group">
                  ${extSet.turn3.words.map((w) => {
                    const hit = wordSentenceCheck(w, lowerExt).word;
                    return html`<button type="button" class="ext-radar-chip ${hit ? "is-hit" : ""}" data-wb-ext-token="${w}">
                      ${icon(hit ? "check" : "words")} <span lang="en">${w}</span>
                    </button>`;
                  })}
                  ${extSet.turn3.connectors.map((c) => {
                    const hit = lowerExt.includes(c.toLowerCase());
                    return html`<button type="button" class="ext-radar-chip ${hit ? "is-hit" : ""}" data-wb-ext-token="${c}">
                      ${icon(hit ? "check" : "bulb")} <span lang="en">${c}</span>
                    </button>`;
                  })}
                </div>
              </div>
              ${recorderHTML(`wb-ext-${extSet.id}`, { recording: isRecording(`wb-ext-${extSet.id}`) })}
              <label class="prep-write" for="wbExtInput">
                <strong>${I.T("Type or dictate your spoken response:", "Escribe o dicta tu respuesta oral:")}</strong>
              </label>
              <textarea
                id="wbExtInput"
                class="prep-textarea"
                rows="3"
                placeholder="${I.S("Speak or type here to test the live WIDA radar…", "Habla o escribe aquí para probar el radar WIDA en vivo…")}"
              >${inlineExtText}</textarea>
              <div class="row-actions" style="margin-top:0.75rem;">
                <a class="btn btn-primary" href="${BASE}/access-prep/extempore-speak/${extSet.id}?grades=${band}">
                  ${I.T("Open the full 3-turn Speaking Lab", "Abrir el Laboratorio oral completo de 3 turnos")} ${icon("arrow-right")}
                </a>
                <a class="btn" href="${BASE}/access-prep/extempore-speak?grades=${band}">
                  ${I.T("All Speaking Lab sets", "Todos los conjuntos")}
                </a>
              </div>
            </div>
          </div>`
    }
  </section>`;
}

/** The skill builders: short guided sets that teach one test move each (src/prep/). */
function skillBuildersHTML(I, band, duoSets = [], extSets = []) {
  const featured = PREP_SKILL_LIST.filter((s) => s.slug === "daily-drill" || s.slug === "extempore-speak");
  const secondary = PREP_SKILL_LIST.filter((s) => s.slug !== "daily-drill" && s.slug !== "extempore-speak");
  const cardHTML = (s, isFeatured = false) => html`<li class="prep-builder-card ${isFeatured ? "is-featured" : ""}">
    <a href="${BASE}/access-prep/${s.slug}?grades=${band}">
      <span class="prep-builder-ico">${icon(s.icon)}</span>
      <span class="prep-builder-domain">${I.T(s.domainLabel[0], s.domainLabel[1])}</span>
      <span class="prep-builder-title">${I.T(s.title, s.titleEs)}</span>
      <span class="prep-builder-blurb">${I.T(s.blurb[0], s.blurb[1])}</span>
      <span class="prep-builder-go">${I.T("Start", "Empezar")} ${icon("arrow-right")}</span>
    </a>
  </li>`;

  return html`${audienceStripHTML(I, band)}
  ${liveWorkbenchHTML(I, band, duoSets, extSets)}
  <section class="prep-builders" aria-labelledby="prepBuildersH">
    <h2 id="prepBuildersH">${I.T("Skill builders & interactive labs", "Constructores de destrezas y laboratorios interactivos")}</h2>
    <p class="prep-builders-lede">${I.T("Short, guided practice for the moves ACCESS tasks reward — including our Micro-Drills and Speaking Lab. Untimed, with help at every step.", "Práctica corta y guiada para las destrezas que premian las tareas de ACCESS, incluyendo nuestros Microejercicios y el Laboratorio oral. Sin tiempo y con ayuda en cada paso.")}</p>
    <ul class="prep-builder-cards">
      ${featured.map((s) => cardHTML(s, true))}
    </ul>
    ${
      secondary.length
        ? html`<details class="lp-disclosure prep-builders-more" style="margin-top:1rem;">
            <summary>
              ${I.T(`More skill builders (${secondary.length})`, `Más constructores de destrezas (${secondary.length})`)}
            </summary>
            <div class="lp-disclosure-body">
              <ul class="prep-builder-cards">
                ${secondary.map((s) => cardHTML(s, false))}
              </ul>
            </div>
          </details>`
        : ""
    }
  </section>`;
}

function earlyPracticePathsHTML(I, band, activitiesByDomain) {
  return html`<section class="prep-builders" aria-labelledby="prepEarlyPathsH">
    <h2 id="prepEarlyPathsH">${I.T("Start with a short practice", "Empieza con una práctica breve")}</h2>
    <p class="prep-builders-lede">${I.T(
      band === "K"
        ? "A grown-up can read aloud and help you tap, point, speak, draw, or write. Go at your own pace."
        : "Choose one skill. Hear directions again whenever you need to, and use a pencil for writing tasks.",
      band === "K"
        ? "Una persona adulta puede leer en voz alta y ayudarte a tocar, señalar, hablar, dibujar o escribir. Avanza a tu ritmo."
        : "Elige una destreza. Vuelve a escuchar las instrucciones cuando lo necesites y usa lápiz para escribir.",
    )}</p>
    <ul class="prep-builder-cards">
      ${CORE_DOMAINS.map((domain) => {
        const first = activitiesByDomain[domain]?.A?.[0] || activitiesByDomain[domain]?.BC?.[0];
        const description = EARLY_DOMAIN_DESCRIPTIONS[domain];
        return html`<li class="prep-builder-card">
          <a href="${first?.href || `${BASE}/${domain}?grades=${band}`}">
            <span class="prep-builder-ico">${icon(DOMAIN_ICONS[domain])}</span>
            <span class="prep-builder-domain">${I.T(DOMAIN_META[domain]?.name || domain, DOMAIN_META[domain]?.es || domain)}</span>
            <span class="prep-builder-title">${first ? I.T(first.title, first.title) : I.T("Open practice room", "Abrir sala de práctica")}</span>
            <span class="prep-builder-blurb">${I.T(description[0], description[1])}</span>
            <span class="prep-builder-go">${I.T("Start", "Empezar")} ${icon("arrow-right")}</span>
          </a>
        </li>`;
      })}
    </ul>
  </section>`;
}

let cachedDuoSets = [];

export async function render(ctx) {
  if (isPrepSkill(ctx.route?.id)) {
    prepView = await import("../prep/view.js");
    return prepView.render(ctx, ctx.route.id, ctx.route.setId);
  }
  prepView?.unmount();
  prepView = null;
  const I = i18nFor(ctx);
  if (ctx.route?.grades) {
    currentBandSelection = bandFromRoute(ctx.route.grades);
  } else if (ctx.band) {
    currentBandSelection = bandFromRoute(ctx.band);
  }

  const [indexData, duoAll, extAll] = await Promise.all([
    loadIndex(),
    loadPrep("daily-drill").catch(() => ({})),
    loadPrep("extempore-speak").catch(() => ({})),
  ]);
  const duoSets = duoAll[currentBandSelection] || [];
  const extSets = extAll[currentBandSelection] || [];
  cachedDuoSets = duoSets;
  const activitiesByDomain = collectBandActivities(indexData, currentBandSelection);
  const activeMeta = BAND_META[currentBandSelection] || BAND_META["6-8"];
  const availableDomains = currentBandSelection === "6-8" ? [...CORE_DOMAINS, "Model-Test"] : [...CORE_DOMAINS];

  // Filter activities based on search query and tier filter
  const query = searchQuery.trim().toLowerCase();
  const filterList = (list) => {
    let result = list;
    if (currentTierFilter === "A") {
      result = result.filter((a) => a.tierGroup === "A");
    } else if (currentTierFilter === "BC") {
      result = result.filter((a) => a.tierGroup === "BC");
    }
    if (!query) return result;
    return result.filter(
      (a) =>
        a.title.toLowerCase().includes(query) ||
        (a.skill && a.skill.toLowerCase().includes(query)) ||
        (a.type && a.type.toLowerCase().includes(query)) ||
        a.id.toLowerCase().includes(query),
    );
  };

  const domainCount = (dom) => {
    if (!activitiesByDomain[dom]) return 0;
    const a = activitiesByDomain[dom].A.length;
    const bc = activitiesByDomain[dom].BC.length;
    return a + bc;
  };

  const totalActivitiesInBand = availableDomains.reduce((acc, d) => acc + domainCount(d), 0);

  return {
    title: I.S(
      `WIDA ACCESS Prep Hub (${activeMeta.label}) · The Language Page`,
      `Preparación WIDA ACCESS (${activeMeta.labelEs}) · The Language Page`,
    ),
    html: html`
      <div class="access-prep-hub" style="max-width:1240px; margin:0 auto; padding:1.5rem 1rem 4rem;">
        <!-- Breadcrumbs -->
        <nav class="prep-crumbs-bar" style="margin-bottom:1.25rem;">
          ${crumbsHTML([
            [I.S("The Language Page", "The Language Page"), "/language-adventures/"],
            [I.S("ACCESS Practice Lab", "Laboratorio ACCESS"), `${BASE}/?grades=${activeMeta.defaultPicker}`],
            [I.S("ACCESS Prep Hub", "Centro de Preparación ACCESS"), null],
          ])}
        </nav>

        <!-- Grade band: first thing on the page, above the hero, so a teacher sees it before any content (it was below the skill builders). -->
        <section class="prep-band-selector-section" aria-labelledby="prepBandTitle" style="margin:0 0 1.5rem; padding:1.15rem 1.25rem 1.25rem; background:#ffffff; border:2px solid #142d47; border-radius:20px; box-shadow:0 6px 18px rgba(20,45,71,0.10);">
          <div style="display:flex; flex-direction:column; gap:0.85rem;">
            <div style="display:flex; justify-content:space-between; align-items:baseline; flex-wrap:wrap; gap:0.35rem 1rem;">
              <h2 id="prepBandTitle" style="font-size:1.35rem; font-weight:800; color:#142d47; margin:0;">
                ${I.T("Choose your grade band", "Elige la banda de grados")}
              </h2>
              <span style="font-size:0.95rem; color:#3d4650;">
                ${I.T("Tap a band. Everything on this page changes to match.", "Toca una banda. Todo en esta página cambia para coincidir.")}
              </span>
              <a class="btn btn-primary small" href="#${["K", "1", "2-3"].includes(currentBandSelection) ? "prepEarlyPathsH" : "prepBuildersH"}">
                ${I.T("Start practice", "Empezar la práctica")} ${icon("arrow-right")}
              </a>
            </div>

            <div class="prep-band-pills" role="group" aria-label="${I.S("Grade band", "Banda de grados")}" style="display:grid; grid-template-columns:repeat(auto-fit, minmax(min(100%, 8.75rem), 1fr)); gap:0.75rem;">
              ${["K", "1", "2-3", "3-5", "6-8"].map((b) => {
                const on = currentBandSelection === b;
                const meta = BAND_META[b];
                return html`<button
                  type="button"
                  class="btn prep-band-btn ${on ? "btn-primary is-active" : "btn-outline"}"
                  data-prep-band="${b}"
                  aria-pressed="${String(on)}"
                  style="display:flex; align-items:center; justify-content:center; gap:0.45rem; min-height:3.5rem; padding:0.65rem 0.7rem; font-size:1rem; font-weight:800; border-radius:14px;"
                >
                  ${icon(on ? "check" : ["K", "1", "2-3", "3-5"].includes(b) ? "reading" : "sparkle")}
                  <span>${I.T(meta.label, meta.labelEs)}</span>
                </button>`;
              })}
            </div>

            <!-- Active Band Description Callout -->
            <div style="background:#faf6ee; border-left:4px solid #142d47; padding:0.85rem 1.25rem; border-radius:0 12px 12px 0;">
              <p style="margin:0; font-size:0.95rem; color:#2c3640; line-height:1.5;">
                <strong>${I.T(activeMeta.sub, activeMeta.subEs)}:</strong>
                ${I.T(activeMeta.tagline, activeMeta.taglineEs)}
              </p>
            </div>
          </div>
        </section>

        <!-- Hero Header -->
        <header class="prep-hero-panel" style="background:linear-gradient(135deg, #142d47 0%, #1e3f63 100%); color:#f5efe4; border-radius:24px; padding:2.5rem 2rem; margin-bottom:2rem; box-shadow:0 8px 32px rgba(20,45,71,0.15);">
          <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:flex-start; gap:1.5rem;">
            <div style="max-width:760px;">
              <span style="display:inline-flex; align-items:center; gap:0.5rem; background:rgba(248,213,140,0.18); color:#f8d58c; padding:0.35rem 0.85rem; border-radius:999px; font-size:0.8rem; font-weight:700; text-transform:uppercase; letter-spacing:0.08em; margin-bottom:1rem;">
                  ${icon("sparkle")} ${I.T("Original four-domain practice", "Práctica original de cuatro dominios")}
              </span>
              <h1 style="font-size:2.5rem; font-weight:900; line-height:1.15; color:#ffffff; margin:0 0 0.85rem; font-family:var(--font-display, inherit);">
                ${I.T("WIDA ACCESS Prep Hub", "Centro de Preparación WIDA ACCESS")}
              </h1>
              <p style="font-size:1.1rem; line-height:1.6; color:#d4e2ed; margin:0 0 1.25rem;">
                ${["K", "1", "2-3"].includes(currentBandSelection)
                  ? I.T(
                    `Practice for ${activeMeta.label} in Listening, Reading, Speaking, and Writing. Pictures, read-aloud directions, and short tasks help you begin. This is original practice, not an official test.`,
                    `Práctica para ${activeMeta.labelEs} en comprensión auditiva, lectura, expresión oral y escritura. Las imágenes, las instrucciones leídas en voz alta y las tareas breves te ayudan a empezar. Es práctica original, no una prueba oficial.`,
                  )
                  : I.T(
                    `Practice for ${activeMeta.label}. Work in every domain with ACCESS-style prompt formats, tiered scaffolds, and classroom studios. This is original practice, not an official test.`,
                    `Práctica para ${activeMeta.labelEs}. Trabaja en todos los dominios con formatos de tareas al estilo de ACCESS, apoyos graduados y estudios de aula. Es práctica original, no una prueba oficial.`,
                  )}
              </p>
              <div style="display:flex; flex-wrap:wrap; gap:0.75rem; font-size:0.85rem; color:#f8d58c;">
                <span style="display:inline-flex; align-items:center; gap:0.35rem;">
                  ${icon("check")} ${I.T(`${totalActivitiesInBand} Activities Total`, `${totalActivitiesInBand} Actividades en total`)}
                </span>
                <span>•</span>
                <span style="display:inline-flex; align-items:center; gap:0.35rem;">
                  ${icon("check")} ${I.T("Listening · Reading · Speaking · Writing", "Escuchar · Leer · Hablar · Escribir")}
                </span>
                <span>•</span>
                <span style="display:inline-flex; align-items:center; gap:0.35rem;">
                  ${icon("check")} ${currentBandSelection === "K"
                    ? I.T("Picture and story practice", "Práctica con imágenes y cuentos")
                    : I.T("Tier A & Tier B/C practice", "Práctica de Nivel A y Nivel B/C")}
                </span>
              </div>
            </div>

            <!-- Quick Launch to Tests & Language Adventures -->
            ${["K", "1", "2-3"].includes(currentBandSelection) ? "" : html`<div style="background:rgba(255,255,255,0.08); border:1px solid rgba(255,255,255,0.15); border-radius:18px; padding:1.25rem 1.5rem; text-align:center; min-width:240px;">
              <span style="display:block; font-size:0.8rem; font-weight:700; text-transform:uppercase; color:#f8d58c; margin-bottom:0.5rem;">
                ${I.T("Simulated Testing", "Pruebas simuladas")}
              </span>
              <p style="font-size:0.9rem; color:#ffffff; margin:0 0 1rem;">
                ${I.T("Full-length simulated test sittings with timing.", "Sesiones completas de examen con temporizador.")}
              </p>
              <div style="display:flex; flex-direction:column; gap:0.5rem;">
                <a class="btn btn-sm" style="background:#f8d58c; color:#142d47; font-weight:800; border:none;" href="${BASE}/tests?grades=${activeMeta.defaultPicker}">
                  ${I.T("Practice Tests", "Pruebas de práctica")}
                </a>
                <a class="btn btn-sm" style="background:transparent; color:#ffffff; border:1px solid rgba(255,255,255,0.3);" href="${BASE}/assess?grades=${activeMeta.defaultPicker}">
                  ${I.T("Assessment Simulator", "Simulador de evaluación")}
                </a>
                <a class="btn btn-sm" style="background:rgba(255,255,255,0.12); color:#ffffff; border:none;" href="/language-adventures/">
                  ${icon("worlds")} ${I.T("Language Adventures", "Aventuras del lenguaje")}
                </a>
              </div>
            </div>`}
          </div>
        </header>

        ${["K", "1", "2-3"].includes(currentBandSelection)
          ? earlyPracticePathsHTML(I, currentBandSelection, activitiesByDomain)
          : skillBuildersHTML(I, currentBandSelection, duoSets, extSets)}

        <!-- Controls: Domain Filters & Quick Search -->
        <section class="prep-filter-bar" style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:1rem; margin-bottom:2rem; padding:1rem; background:var(--bg-surface); border:1px solid var(--border-subtle); border-radius:var(--radius-md);">
          <!-- Domain Tabs -->
          <div class="prep-domain-filters lp-tabs" role="tablist" aria-label="${I.S("Filter by language domain", "Filtrar por dominio lingüístico")}" style="border-bottom:0;">
            <button
              type="button"
              role="tab"
              aria-selected="${String(currentDomainFilter === "all")}"
              data-prep-domain="all"
            >
              ${I.T("All Domains", "Todos")} (${totalActivitiesInBand})
            </button>
            ${availableDomains.map(
              (d) => html`
                <button
                  type="button"
                  role="tab"
                  aria-selected="${String(currentDomainFilter === d)}"
                  data-prep-domain="${d}"
                >
                  ${icon(DOMAIN_ICONS[d] || "sparkle")}
                  <span>${I.T(DOMAIN_META[d]?.name || d, DOMAIN_META[d]?.es || d)}</span>
                  <span style="color:var(--text-tertiary); font-size:0.8125rem;">(${domainCount(d)})</span>
                </button>
              `,
            )}
          </div>

          <!-- Tier Filter & Search -->
          <div style="display:flex; flex-wrap:wrap; align-items:center; gap:0.75rem; flex-grow:1; justify-content:flex-end;">
            ${currentBandSelection === "K" ? "" : html`<div class="prep-tier-filters" style="display:flex; gap:0.35rem;">
              <button
                type="button"
                class="btn btn-sm ${currentTierFilter === "all" ? "btn-outline is-active" : "btn-ghost"}"
                data-prep-tier="all"
                style="border-radius:var(--radius-sm); font-size:0.8rem; font-weight:700;"
              >
                ${I.T("All Tiers", "Todos los niveles")}
              </button>
              <button
                type="button"
                class="btn btn-sm ${currentTierFilter === "A" ? "btn-outline is-active" : "btn-ghost"}"
                data-prep-tier="A"
                style="border-radius:var(--radius-sm); font-size:0.8rem; font-weight:700;"
              >
                Tier A
              </button>
              <button
                type="button"
                class="btn btn-sm ${currentTierFilter === "BC" ? "btn-outline is-active" : "btn-ghost"}"
                data-prep-tier="BC"
                style="border-radius:var(--radius-sm); font-size:0.8rem; font-weight:700;"
              >
                Tier B/C
              </button>
            </div>`}

            <div style="min-width:min(100%, 220px); max-width:320px; flex-grow:1;">
              <input
                type="search"
                id="prepSearchInput"
                class="lp-control"
                placeholder="${I.T("Search skills or titles…", "Buscar destrezas o títulos…")}"
                value="${searchQuery}"
                style="width:100%;"
              />
            </div>
          </div>
        </section>

        <!-- Domains Display (Progressive Disclosure) -->
        <div class="prep-domains-container" style="display:flex; flex-direction:column; gap:1rem;">
          ${availableDomains
            .filter((d) => currentDomainFilter === "all" || currentDomainFilter === d)
            .map((d) => {
              const listA = filterList(activitiesByDomain[d]?.A || []);
              const listBC = filterList(activitiesByDomain[d]?.BC || []);
              const total = listA.length + listBC.length;
              const isOpen = currentDomainFilter !== "all" || Boolean(searchQuery.trim());

              const domainName = DOMAIN_META[d]?.name || d;
              const domainNameEs = DOMAIN_META[d]?.es || d;
              const descriptions = ["K", "1", "2-3"].includes(currentBandSelection) ? EARLY_DOMAIN_DESCRIPTIONS : DOMAIN_DESCRIPTIONS;
              const domainDescEn = descriptions[d]?.[0] || "";
              const domainDescEs = descriptions[d]?.[1] || "";

              return html`
                <details class="lp-disclosure prep-domain-block" id="prep-domain-${d}" data-domain="${d}" ${isOpen ? raw("open") : ""}>
                  <summary>
                    <div style="display:flex; align-items:center; gap:0.85rem; min-width:0;">
                      <span style="width:40px; height:40px; border-radius:var(--radius-md); background:var(--brand-primary); color:#f8d58c; display:inline-flex; align-items:center; justify-content:center; flex:none;">
                        ${icon(DOMAIN_ICONS[d] || "sparkle")}
                      </span>
                      <span style="min-width:0;">
                        <span style="display:flex; align-items:baseline; gap:0.5rem; flex-wrap:wrap;">
                          <strong style="font-size:1.25rem; color:var(--text-primary);">${I.T(domainName, domainNameEs)}</strong>
                          <span style="font-size:0.875rem; font-weight:600; color:var(--text-tertiary);">(${total} ${I.T("activities", "actividades")})</span>
                        </span>
                        <span class="fine" style="display:block; font-weight:400; margin-top:0.15rem;">${I.T(domainDescEn, domainDescEs)}</span>
                      </span>
                    </div>
                  </summary>
                  <div class="lp-disclosure-body">
                    ${d !== "Model-Test" ? html`
                      <p style="margin:0 0 1.25rem;">
                        <a class="btn btn-sm btn-outline" href="${BASE}/${d}?grades=${activeMeta.defaultPicker}">
                          <span>${I.T(`Open ${domainName} Room`, `Abrir sala de ${domainNameEs}`)}</span>
                          ${icon("arrow-right")}
                        </a>
                      </p>
                    ` : ""}

                  ${total === 0 ? html`
                    <div class="lp-empty-state">
                      <p>${I.T("No activities match your current search or filter.", "No hay actividades que coincidan con la búsqueda o filtro.")}</p>
                    </div>
                  ` : html`
                    <!-- Tier A Activities -->
                    ${listA.length > 0 ? html`
                      <div class="prep-tier-group" style="margin-bottom:1.75rem;">
                        <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.85rem; padding-bottom:0.4rem; border-bottom:1px solid var(--border-subtle);">
                          <div style="display:flex; align-items:center; gap:0.6rem; flex-wrap:wrap;">
                            <span class="prep-tier-badge tier-a" style="background:var(--brand-soft); color:var(--brand-primary); font-weight:700; padding:0.25rem 0.65rem; border-radius:var(--radius-sm); font-size:0.82rem;">
                              ${currentBandSelection === "K" ? I.T("Starting support", "Apoyo inicial") : "Tier A · Entering / Emerging"}
                            </span>
                            <span style="font-size:0.85rem; color:var(--text-tertiary);">
                              ${I.T("Visual choices, audio models, and sentence frames", "Opciones visuales, modelos de audio y estructuras de oración")}
                            </span>
                          </div>
                          <span style="font-size:0.82rem; font-weight:700; color:var(--brand-primary);">
                            ${listA.length} ${I.T("tasks", "tareas")}
                          </span>
                        </div>

                        ${cappedGridHTML(listA, `${d}:A`, I)}
                      </div>
                    ` : ""}

                    <!-- Tier B/C Activities -->
                    ${listBC.length > 0 ? html`
                      <div class="prep-tier-group">
                        <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.85rem; padding-bottom:0.4rem; border-bottom:1px solid var(--border-subtle);">
                          <div style="display:flex; align-items:center; gap:0.6rem; flex-wrap:wrap;">
                            <span class="prep-tier-badge tier-bc" style="background:var(--status-warning-bg); color:var(--status-warning-text); font-weight:700; padding:0.25rem 0.65rem; border-radius:var(--radius-sm); font-size:0.82rem;">
                              ${currentBandSelection === "K" ? I.T("Growing support", "Apoyo para avanzar") : "Tier B/C · Developing / Expanding / Bridging"}
                            </span>
                            <span style="font-size:0.85rem; color:var(--text-tertiary);">
                              ${["K", "1", "2-3"].includes(currentBandSelection)
                                ? I.T("More details, longer answers, and connected ideas", "Más detalles, respuestas más largas e ideas conectadas")
                                : I.T("Complex texts, multi-step explanations, and paragraph synthesis", "Textos complejos, explicaciones de varios pasos y síntesis de párrafos")}
                            </span>
                          </div>
                          <span style="font-size:0.82rem; font-weight:700; color:var(--status-warning-text);">
                            ${listBC.length} ${I.T("tasks", "tareas")}
                          </span>
                        </div>

                        ${cappedGridHTML(listBC, `${d}:BC`, I)}
                      </div>
                    ` : ""}
                  `}
                  </div>
                </details>
              `;
            })}
        </div>

        <!-- Classroom Practice Studios Spotlight -->
        ${["K", "1", "2-3"].includes(currentBandSelection) ? "" : html`<details class="lp-disclosure prep-studios-section" id="prep-studios" style="margin-top:2rem;">
          <summary>
            <span>
              <strong style="display:block; font-size:1.2rem;">${I.T("Integrated WIDA Practice Studios", "Estudios integrados de práctica WIDA")} (${STUDIOS.length})</strong>
              <span class="fine" style="font-weight:400;">${I.T("Projector-ready studios for whole-group instruction, small-group intervention, and fluency.", "Estudios listos para proyector para instrucción grupal, intervención focalizada y fluidez.")}</span>
            </span>
          </summary>
          <div class="lp-disclosure-body">
          <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(min(100%, 260px), 1fr)); gap:1rem;">
            ${STUDIOS.map(
              (s) => html`
                <div style="background:var(--bg-surface); border-radius:var(--radius-md); padding:1.25rem; border:1px solid var(--border-subtle); display:flex; flex-direction:column; justify-content:space-between; gap:0.75rem;">
                  <div>
                    <span style="font-size:0.75rem; font-weight:700; text-transform:uppercase; color:var(--brand-accent); letter-spacing:0.06em;">
                      ${icon(DOMAIN_ICONS[s.skill] || "sparkle")} ${s.skill}
                    </span>
                    <h4 style="font-size:1.1rem; font-weight:800; color:var(--brand-primary); margin:0.35rem 0 0.4rem;">
                      ${I.T(s.title, s.titleEs)}
                    </h4>
                    <p style="font-size:0.85rem; color:var(--text-secondary); margin:0; line-height:1.4;">
                      ${I.T(s.blurb, s.blurbEs)}
                    </p>
                  </div>
                  <a class="btn btn-sm btn-outline" style="align-self:flex-start;" href="${studioPath(s.slug)}">
                    ${I.T("Open Studio", "Abrir estudio")}
                  </a>
                </div>
              `,
            )}
          </div>
          </div>
        </details>`}
      </div>
    `,
  };
}

export function onClick(e, ctx) {
  if (prepView) return prepView.onClick(e, ctx);
  const wbBtn = e.target.closest("[data-prep-wb]");
  if (wbBtn) {
    workbenchTab = wbBtn.dataset.prepWb;
    ctx.rerender();
    return true;
  }
  const addTile = e.target.closest("[data-wb-duo-add]");
  if (addTile) {
    inlineDuoPlaced = [...inlineDuoPlaced, addTile.dataset.wbDuoAdd];
    inlineDuoChecked = null;
    ctx.rerender();
    return true;
  }
  const remTile = e.target.closest("[data-wb-duo-remove]");
  if (remTile) {
    const idx = Number(remTile.dataset.wbDuoRemove);
    inlineDuoPlaced = inlineDuoPlaced.filter((_, i) => i !== idx);
    inlineDuoChecked = null;
    ctx.rerender();
    return true;
  }
  if (e.target.closest("[data-wb-duo-check]")) {
    const targetParts = (cachedDuoSets[0]?.forge?.parts || [])
      .filter((p) => typeof p === "object")
      .map((p) => p.answer);
    inlineDuoChecked =
      inlineDuoPlaced.length === targetParts.length &&
      inlineDuoPlaced.every((v, i) => v === targetParts[i]);
    ctx.rerender();
    return true;
  }
  const extToken = e.target.closest("[data-wb-ext-token]");
  if (extToken) {
    const tok = extToken.dataset.wbExtToken;
    inlineExtText = inlineExtText.trim() ? `${inlineExtText.trim()} ${tok} ` : `${tok} `;
    ctx.rerender();
    return true;
  }
  const bandBtn = e.target.closest("[data-prep-band]");
  if (bandBtn) {
    // Same path as the header grade dropdown (main.js): set the grade, then navigate, so the dropdown, the URL and
    // this page can never disagree (this used to rewrite the URL and re-render, leaving the header on the old grade).
    currentBandSelection = bandBtn.dataset.prepBand;
    currentTierFilter = "all";
    inlineDuoPlaced = [];
    inlineDuoChecked = null;
    ctx.setBand(currentBandSelection);
    ctx.navigate(`${BASE}/access-prep?grades=${encodeURIComponent(currentBandSelection)}`);
    return true;
  }

  const more = e.target.closest("[data-prep-more]");
  if (more) {
    expanded.add(more.dataset.prepMore);
    ctx.rerender();
    return true;
  }

  const domainBtn = e.target.closest("[data-prep-domain]");
  if (domainBtn) {
    currentDomainFilter = domainBtn.dataset.prepDomain;
    ctx.rerender();
    return true;
  }

  const tierBtn = e.target.closest("[data-prep-tier]");
  if (tierBtn) {
    currentTierFilter = tierBtn.dataset.prepTier;
    ctx.rerender();
    return true;
  }

  return false;
}

export function onChange(e, ctx) {
  prepView?.onChange(e, ctx);
}

export function unmount() {
  prepView?.unmount();
}

export function onInput(e, ctx) {
  if (prepView) return prepView.onInput(e, ctx);
  if (e.target.id === "prepSearchInput") {
    searchQuery = e.target.value;
    ctx.rerender();
    return true;
  }
  if (e.target.id === "wbExtInput") {
    inlineExtText = e.target.value;
    ctx.rerender({ keepFocus: true });
    return true;
  }
  return false;
}
