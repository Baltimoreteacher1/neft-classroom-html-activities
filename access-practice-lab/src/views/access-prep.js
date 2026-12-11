// WIDA Access Prep Hub: original four-domain practice for every content band.
// Organizes practice across Listening, Reading, Speaking, and Writing, with direct launch routes.
import { crumbsHTML, recorderHTML } from "../components.js";
import { loadIndex, loadPrep } from "../content.js";
import { i18nFor } from "../i18n.js";
import { isRecording } from "../recorder.js";
import { loadRecord } from "../store.js";
import { STUDIOS, studioPath } from "../studios.js";
import { clusterForBand } from "../wida/store.js";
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
// A domain opens with a short preview of each tier group; ONE "Show all" control per domain expands both groups.
// A search shows every match.
const PREVIEW_PER_TIER = 3;
const expanded = new Set();

const showAllFor = (domain, total) =>
  Boolean(searchQuery.trim()) || expanded.has(domain) || total <= PREVIEW_PER_TIER * 2;

function tierGridHTML(list, all, I) {
  const shown = all ? list : list.slice(0, PREVIEW_PER_TIER);
  return html`<div class="prep-act-grid">${shown.map((act) => activityRowHTML(act, I))}</div>`;
}

function showAllButtonHTML(domain, total, I) {
  const name = DOMAIN_META[domain]?.name || domain;
  const nameEs = DOMAIN_META[domain]?.es || domain;
  return html`<p class="prep-more">
    <button type="button" class="btn small" data-prep-more="${domain}">
      ${I.T(`Show all ${total} ${name} activities`, `Mostrar las ${total} actividades de ${nameEs}`)} ${icon("chevron-down")}
    </button>
  </p>`;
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

  return html`<section class="prep-live-workbench prep-more-group" id="prep-workbench" aria-labelledby="prepWbH">
    <div class="prep-wb-header">
      <div>
        <p class="prep-eyebrow">${icon("sparkle")} ${I.T("Interactive Live Practice Stage", "Escenario interactivo de práctica en vivo")}</p>
        <h3 id="prepWbH">${I.T("Try a Skill Path or the Speaking Lab right here", "Prueba una Ruta de destrezas o el Estudio oral aquí mismo")}</h3>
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

// Short, student-facing lines for the four domain cards (Grades 3–8). ES-REVIEW
const STUDENT_DOMAIN_BLURBS = {
  Listening: ["Follow directions, catch key details, and understand what you hear.", "Sigue instrucciones, encuentra detalles clave y comprende lo que escuchas."],
  Reading: ["Read short texts, find evidence, and explain the main idea.", "Lee textos breves, encuentra evidencia y explica la idea principal."],
  Speaking: ["Plan what you will say, record it, and listen back.", "Planea lo que vas a decir, grábalo y escúchalo de nuevo."],
  Writing: ["Build sentences and paragraphs with words and frames you choose.", "Forma oraciones y párrafos con las palabras y estructuras que elijas."],
};

const isEarlyBand = (band) => ["K", "1", "2-3"].includes(band);

/** "Start here": the next unfinished Micro-Drill set (Grades 3–8) or the next unfinished activity (K–3). */
function todaysPractice(I, band, duoSets, activitiesByDomain) {
  if (!isEarlyBand(band) && duoSets.length) {
    const next = duoSets.find((s) => !isDone("daily-drill", s.id)) || duoSets[0];
    return {
      href: `${BASE}/access-prep/daily-drill/${next.id}?grades=${band}`,
      title: I.T(next.title, next.titleEs || next.title),
      note: I.T("A 5-step Micro-Drill: words, listening, and one strong sentence.", "Un microejercicio de 5 pasos: palabras, escucha y una oración sólida."), // ES-REVIEW
    };
  }
  const ordered = CORE_DOMAINS.flatMap((d) => [...(activitiesByDomain[d]?.A || []), ...(activitiesByDomain[d]?.BC || [])]);
  const next = ordered.find((a) => !a.done) || ordered[0];
  if (!next) return null;
  return {
    href: next.href,
    title: next.title,
    note: I.T(`${DOMAIN_META[next.domain]?.name || next.domain} · ${next.minutes} min`, `${DOMAIN_META[next.domain]?.es || next.domain} · ${next.minutes} min`),
  };
}

/** The four domains as big, clear choices. Early grades open their first activity; older grades open the domain room. */
function domainChoicesHTML(I, band, defaultPicker, activitiesByDomain, domainCount) {
  const early = isEarlyBand(band);
  return html`<section class="prep-domain-choices" aria-labelledby="prepDomainsH">
    <h2 id="prepDomainsH">${early ? I.T("Start with a short practice", "Empieza con una práctica breve") : I.T("Choose a skill", "Elige una destreza")}</h2>
    ${early
      ? html`<p class="prep-section-lede">${I.T(
          band === "K"
            ? "A grown-up can read aloud and help you tap, point, speak, draw, or write. Go at your own pace."
            : "Choose one skill. Hear directions again whenever you need to, and use a pencil for writing tasks.",
          band === "K"
            ? "Una persona adulta puede leer en voz alta y ayudarte a tocar, señalar, hablar, dibujar o escribir. Avanza a tu ritmo."
            : "Elige una destreza. Vuelve a escuchar las instrucciones cuando lo necesites y usa lápiz para escribir.",
        )}</p>`
      : ""}
    <ul class="prep-domain-cards">
      ${CORE_DOMAINS.map((domain) => {
        const first = activitiesByDomain[domain]?.A?.[0] || activitiesByDomain[domain]?.BC?.[0];
        const blurb = early ? EARLY_DOMAIN_DESCRIPTIONS[domain] : STUDENT_DOMAIN_BLURBS[domain];
        const href = early ? first?.href || `${BASE}/${domain}?grades=${band}` : `${BASE}/${domain}?grades=${defaultPicker}`;
        return html`<li>
          <a class="prep-domain-card" href="${href}" data-domain="${domain}">
            <span class="prep-domain-card-ico">${icon(DOMAIN_ICONS[domain])}</span>
            <span class="prep-domain-card-name">${I.T(DOMAIN_META[domain]?.name || domain, DOMAIN_META[domain]?.es || domain)}</span>
            <span class="prep-domain-card-blurb">${I.T(blurb[0], blurb[1])}</span>
            <span class="prep-domain-card-go">
              ${early && first ? I.T(first.title, first.title) : I.T(`${domainCount(domain)} activities`, `${domainCount(domain)} actividades`)}
              ${icon("arrow-right")}
            </span>
          </a>
        </li>`;
      })}
      <li>
        <a class="prep-domain-card is-wida" href="${BASE}/wida-tests${clusterForBand(band) ? `?cluster=${clusterForBand(band)}` : ""}" data-domain="wida-tests">
          <span class="prep-domain-card-ico">${icon("tests")}</span>
          <span class="prep-domain-card-name">${I.T("WIDA ACCESS Practice Tests", "Pruebas de práctica WIDA ACCESS")}</span>
          <span class="prep-domain-card-blurb">${I.T("Take a full practice test in the ACCESS order: Listening, Reading, Speaking, then Writing.", "Haz una prueba de práctica completa en el orden de ACCESS: comprensión auditiva, lectura, expresión oral y escritura.")}</span>
          <span class="prep-domain-card-go">${I.T("Start a practice test", "Empezar una prueba de práctica")} ${icon("arrow-right")}</span>
        </a>
      </li>
    </ul>
  </section>`;
}

/** Everything secondary, in one folded section: tests, paths for teachers and families, skill builders, the live
 *  practice stage, and the classroom studios. Every link stays reachable; nothing here is on the student's first path. */
function moreToolsHTML(I, band, defaultPicker, duoSets = [], extSets = []) {
  const cardHTML = (s) => html`<li class="prep-builder-card">
    <a href="${BASE}/access-prep/${s.slug}?grades=${band}">
      <span class="prep-builder-ico">${icon(s.icon)}</span>
      <span class="prep-builder-domain">${I.T(s.domainLabel[0], s.domainLabel[1])}</span>
      <span class="prep-builder-title">${I.T(s.title, s.titleEs)}</span>
      <span class="prep-builder-blurb">${I.T(s.blurb[0], s.blurb[1])}</span>
      <span class="prep-builder-go">${I.T("Start", "Empezar")} ${icon("arrow-right")}</span>
    </a>
  </li>`;
  return html`<section class="prep-more-tools" aria-labelledby="prepMoreH">
    <h2 id="prepMoreH">${I.T("More practice and teacher tools", "Más práctica y herramientas docentes")}</h2>
    <details class="lp-disclosure prep-more-fold" id="prep-more-tools">
      <summary>
        <span>
          <strong>${I.T("Skill builders, practice tests, studios, and paths for teachers and families", "Constructores de destrezas, pruebas de práctica, estudios y rutas para docentes y familias")}</strong>
        </span>
      </summary>
      <div class="lp-disclosure-body">
        <div class="prep-more-group">
          <h3>${I.T("Simulated Testing", "Pruebas simuladas")}</h3>
          <p class="prep-section-lede">${I.T("Full-length simulated test sittings with timing.", "Sesiones completas de examen con temporizador.")}</p>
          <p class="row-actions">
            <a class="btn small" href="${BASE}/tests?grades=${defaultPicker}">${I.T("Practice Tests", "Pruebas de práctica")}</a>
            <a class="btn small" href="${BASE}/assess?grades=${defaultPicker}">${I.T("Assessment Simulator", "Simulador de evaluación")}</a>
            <a class="btn small" href="/language-adventures/">${icon("worlds")} ${I.T("Language Adventures", "Aventuras del lenguaje")}</a>
          </p>
        </div>
        <div class="prep-more-group prep-builders">
          <h3 id="prepBuildersH">${I.T("Skill builders & interactive labs", "Constructores de destrezas y laboratorios interactivos")}</h3>
          <p class="prep-builders-lede">${I.T("Short, guided practice for the moves ACCESS tasks reward — including our Micro-Drills and Speaking Lab. Untimed, with help at every step.", "Práctica corta y guiada para las destrezas que premian las tareas de ACCESS, incluyendo nuestros Microejercicios y el Laboratorio oral. Sin tiempo y con ayuda en cada paso.")}</p>
          <ul class="prep-builder-cards">${PREP_SKILL_LIST.map((s) => cardHTML(s))}</ul>
        </div>
        <div class="prep-more-group">
          <h3>${I.T("Paths for students, teachers, and families", "Rutas para estudiantes, docentes y familias")}</h3>
          ${audienceStripHTML(I, band)}
        </div>
        ${liveWorkbenchHTML(I, band, duoSets, extSets)}
        <div class="prep-more-group prep-studios-section" id="prep-studios">
          <h3>${I.T("Integrated WIDA Practice Studios", "Estudios integrados de práctica WIDA")} (${STUDIOS.length})</h3>
          <p class="prep-section-lede">${I.T("Projector-ready studios for whole-group instruction, small-group intervention, and fluency.", "Estudios listos para proyector para instrucción grupal, intervención focalizada y fluidez.")}</p>
          <ul class="prep-studio-list">
            ${STUDIOS.map(
              (s) => html`<li>
                <a href="${studioPath(s.slug)}">
                  <span class="prep-studio-skill">${icon(DOMAIN_ICONS[s.skill] || "sparkle")} ${s.skill}</span>
                  <strong>${I.T(s.title, s.titleEs)}</strong>
                  <span class="fine">${I.T(s.blurb, s.blurbEs)}</span>
                </a>
              </li>`,
            )}
          </ul>
        </div>
      </div>
    </details>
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
  const early = isEarlyBand(currentBandSelection);
  const today = todaysPractice(I, currentBandSelection, duoSets, activitiesByDomain);

  const tierHeaderHTML = (tier, count) => {
    const isA = tier === "A";
    const label =
      currentBandSelection === "K"
        ? isA ? I.T("Starting support", "Apoyo inicial") : I.T("Growing support", "Apoyo para avanzar")
        : isA ? "Tier A · Entering / Emerging" : "Tier B/C · Developing / Expanding / Bridging";
    const note = isA
      ? I.T("Visual choices, audio models, and sentence frames", "Opciones visuales, modelos de audio y estructuras de oración")
      : early
      ? I.T("More details, longer answers, and connected ideas", "Más detalles, respuestas más largas e ideas conectadas")
      : I.T("Complex texts, multi-step explanations, and paragraph synthesis", "Textos complejos, explicaciones de varios pasos y síntesis de párrafos");
    return html`<div class="prep-tier-head">
      <span class="prep-tier-badge ${isA ? "tier-a" : "tier-bc"}">${label}</span>
      <span class="prep-tier-note">${note}</span>
      <span class="prep-tier-count">${count} ${I.T("tasks", "tareas")}</span>
    </div>`;
  };

  return {
    title: I.S(
      `WIDA ACCESS Prep Hub (${activeMeta.label}) · The Language Page`,
      `Preparación WIDA ACCESS (${activeMeta.labelEs}) · The Language Page`,
    ),
    html: html`
      <div class="access-prep-hub">
        <nav class="prep-crumbs-bar">
          ${crumbsHTML([
            [I.S("Home", "Inicio"), `${BASE}/?grades=${activeMeta.defaultPicker}`],
            [I.S("ACCESS Prep Hub", "Centro de Preparación ACCESS"), null],
          ])}
        </nav>

        <!-- 1. What this is, and one obvious place to start. -->
        <header class="prep-hero-panel">
          <h1>${I.T("WIDA ACCESS Prep Hub", "Centro de Preparación WIDA ACCESS")}</h1>
          <p class="prep-hero-lede">
            ${early
              ? I.T(
                  `Practice for ${activeMeta.label} in Listening, Reading, Speaking, and Writing. Pictures, read-aloud directions, and short tasks help you begin. This is original practice, not an official test.`,
                  `Práctica para ${activeMeta.labelEs} en comprensión auditiva, lectura, expresión oral y escritura. Las imágenes, las instrucciones leídas en voz alta y las tareas breves te ayudan a empezar. Es práctica original, no una prueba oficial.`,
                )
              : I.T(
                  `Practice for ${activeMeta.label}. Work in every domain with ACCESS-style prompt formats, tiered scaffolds, and classroom studios. This is original practice, not an official test.`,
                  `Práctica para ${activeMeta.labelEs}. Trabaja en todos los dominios con formatos de tareas al estilo de ACCESS, apoyos graduados y estudios de aula. Es práctica original, no una prueba oficial.`,
                )}
          </p>
          ${today
            ? html`<a class="prep-today" href="${today.href}">
                <span class="prep-today-kicker">${icon("sparkle")} ${I.T("Start here · Today's practice", "Empieza aquí · Práctica de hoy")}</span>
                <span class="prep-today-title">${today.title}</span>
                <span class="prep-today-note">${today.note}</span>
                <span class="prep-today-go">${I.T("Start", "Empezar")} ${icon("arrow-right")}</span>
              </a>`
            : ""}
        </header>

        <!-- 2. The four domains as big choices. -->
        ${domainChoicesHTML(I, currentBandSelection, activeMeta.defaultPicker, activitiesByDomain, domainCount)}

        <!-- 3. Grade band (teachers set it once; students usually arrive with it set). Same ctx.setBand path as the header. -->
        <section class="prep-band-selector-section" aria-labelledby="prepBandTitle">
          <h2 id="prepBandTitle">${I.T("Grade band", "Banda de grados")}</h2>
          <div class="prep-band-pills" role="group" aria-label="${I.S("Grade band", "Banda de grados")}">
            ${["K", "1", "2-3", "3-5", "6-8"].map((b) => {
              const on = currentBandSelection === b;
              const meta = BAND_META[b];
              return html`<button
                type="button"
                class="btn small prep-band-btn ${on ? "btn-primary is-active" : "btn-outline"}"
                data-prep-band="${b}"
                aria-pressed="${String(on)}"
              >
                ${on ? icon("check") : ""}
                <span>${I.T(meta.label, meta.labelEs)}</span>
              </button>`;
            })}
          </div>
          <p class="prep-band-note"><strong>${I.T(activeMeta.sub, activeMeta.subEs)}:</strong> ${I.T(activeMeta.tagline, activeMeta.taglineEs)}</p>
        </section>

        <!-- 4. Every activity, folded by domain: a short preview per tier and one "Show all" per domain. -->
        <section class="prep-all-activities" aria-labelledby="prepAllH">
          <h2 id="prepAllH">${I.T(`All activities (${totalActivitiesInBand})`, `Todas las actividades (${totalActivitiesInBand})`)}</h2>
          <div class="prep-filter-bar">
            <div class="prep-domain-filters lp-tabs" role="tablist" aria-label="${I.S("Filter by language domain", "Filtrar por dominio lingüístico")}">
              <button type="button" role="tab" aria-selected="${String(currentDomainFilter === "all")}" data-prep-domain="all">
                ${I.T("All Domains", "Todos")} (${totalActivitiesInBand})
              </button>
              ${availableDomains.map(
                (d) => html`<button type="button" role="tab" aria-selected="${String(currentDomainFilter === d)}" data-prep-domain="${d}">
                  ${icon(DOMAIN_ICONS[d] || "sparkle")}
                  <span>${I.T(DOMAIN_META[d]?.name || d, DOMAIN_META[d]?.es || d)}</span>
                  <span class="prep-filter-count">(${domainCount(d)})</span>
                </button>`,
              )}
            </div>
            <div class="prep-filter-tools">
              ${currentBandSelection === "K"
                ? ""
                : html`<div class="prep-tier-filters">
                    ${[
                      ["all", I.T("All Tiers", "Todos los niveles")],
                      ["A", "Tier A"],
                      ["BC", "Tier B/C"],
                    ].map(
                      ([key, label]) => html`<button
                        type="button"
                        class="btn btn-sm ${currentTierFilter === key ? "btn-outline is-active" : "btn-ghost"}"
                        data-prep-tier="${key}"
                        aria-pressed="${String(currentTierFilter === key)}"
                      >${label}</button>`,
                    )}
                  </div>`}
              <input
                type="search"
                id="prepSearchInput"
                class="lp-control prep-search"
                aria-label="${I.S("Search skills or titles", "Buscar destrezas o títulos")}"
                placeholder="${I.T("Search skills or titles…", "Buscar destrezas o títulos…")}"
                value="${searchQuery}"
              />
            </div>
          </div>

          <div class="prep-domains-container">
            ${availableDomains
              .filter((d) => currentDomainFilter === "all" || currentDomainFilter === d)
              .map((d) => {
                const listA = filterList(activitiesByDomain[d]?.A || []);
                const listBC = filterList(activitiesByDomain[d]?.BC || []);
                const total = listA.length + listBC.length;
                const isOpen = currentDomainFilter !== "all" || Boolean(searchQuery.trim()) || expanded.has(d);
                const all = showAllFor(d, total);
                const domainName = DOMAIN_META[d]?.name || d;
                const domainNameEs = DOMAIN_META[d]?.es || d;
                const descriptions = early ? EARLY_DOMAIN_DESCRIPTIONS : DOMAIN_DESCRIPTIONS;
                const hidden = all ? 0 : Math.max(0, listA.length - PREVIEW_PER_TIER) + Math.max(0, listBC.length - PREVIEW_PER_TIER);
                return html`<details class="lp-disclosure prep-domain-block" id="prep-domain-${d}" data-domain="${d}" ${isOpen ? raw("open") : ""}>
                  <summary>
                    <span class="prep-domain-sum">
                      <span class="prep-domain-sum-ico">${icon(DOMAIN_ICONS[d] || "sparkle")}</span>
                      <span>
                        <strong>${I.T(domainName, domainNameEs)}</strong>
                        <span class="prep-domain-sum-count">(${total} ${I.T("activities", "actividades")})</span>
                        <span class="fine">${I.T(descriptions[d]?.[0] || "", descriptions[d]?.[1] || "")}</span>
                      </span>
                    </span>
                  </summary>
                  <div class="lp-disclosure-body">
                    ${d !== "Model-Test"
                      ? html`<p class="prep-room-link">
                          <a class="btn btn-sm btn-outline" href="${BASE}/${d}?grades=${activeMeta.defaultPicker}">
                            <span>${I.T(`Open ${domainName} Room`, `Abrir sala de ${domainNameEs}`)}</span>
                            ${icon("arrow-right")}
                          </a>
                        </p>`
                      : ""}
                    ${total === 0
                      ? html`<div class="lp-empty-state">
                          <p>${I.T("No activities match your current search or filter.", "No hay actividades que coincidan con la búsqueda o filtro.")}</p>
                        </div>`
                      : html`
                          ${listA.length ? html`<div class="prep-tier-group">${tierHeaderHTML("A", listA.length)}${tierGridHTML(listA, all, I)}</div>` : ""}
                          ${listBC.length ? html`<div class="prep-tier-group">${tierHeaderHTML("BC", listBC.length)}${tierGridHTML(listBC, all, I)}</div>` : ""}
                          ${hidden ? showAllButtonHTML(d, total, I) : ""}
                        `}
                  </div>
                </details>`;
              })}
          </div>
        </section>

        <!-- 5. Secondary tools, folded under one heading (Grades 3–8 only, as before). -->
        ${early ? "" : moreToolsHTML(I, currentBandSelection, activeMeta.defaultPicker, duoSets, extSets)}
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
