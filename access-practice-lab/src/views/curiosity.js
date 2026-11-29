// Curiosity Practice Loop (/curiosity, /curiosity/<missionId>, /curiosity/preview?fixture=<id>, /curiosity/teacher).
// K-8 developmentally differentiated language-learning system:
//   * Kindergarten: Picture Discovery (illustrated scenes, audio-first, tap-to-explore, no reading/typing/dragging/mic required)
//   * Grades 1-2: Discovery Adventures (illustrated story scenes, visual word banks, sentence/sequence manipulatives, oral/text retell)
//   * Grades 3-5: Investigation Studio (informational texts, diagrams/data tables, evidence boards, TWR frames, revision, transfer)
//   * Grades 6-8: Curiosity Practice Loop pilot (River Garden, Neighborhood Plan, Headline Check)
//   * Teacher View (/curiosity/teacher): filter by grade/domain/KLU/topic, preview, copy assign link, print companion
import { crumbsHTML } from "../components.js";
import { checkWithCoaching, observeOpenResponse, requestMoreCoaching } from "../curiosity/coach.js";
import {
  curiosityCategoryChipsHTML,
  investigationVisualHTML,
  tapSentenceChoicesHTML,
  visualDiscoverySceneHTML,
} from "../curiosity/components.js";
import { sceneIllustrationSVG } from "../curiosity/illustrations.js";
import {
  CURIOSITY_MISSIONS,
  curiosityMissionById,
  curiosityMissionsFor,
} from "../curiosity/missions.js";
import { experienceModeFor, validateCuriosityMission } from "../curiosity/schema.js";
import {
  dismissRecommendation,
  ensureSession,
  isStorageDegraded,
  loadCuriosityState,
  recordCompletionOnce,
  resetMissionSession,
  saveCuriosityState,
  setInterestPreference,
} from "../curiosity/store.js";
import { onTeacherPanelClick, teacherCatalogHTML } from "../curiosity/educator-panel.js";
import { i18nFor } from "../i18n.js";
import { curiosityReviewPool, recommendCuriosityMove } from "../journey/recommend.js";
import { appendEntry, loadLedger, saveLedger } from "../lang/ledger.js";
import { skillProgressionFor } from "../lang/skill-graph.js";
import * as rec from "../recorder.js";
import { playRecording, speak, stop as stopSpeech } from "../speech.js";
import { allRecords } from "../store.js";
import { BASE, announce, html, icon, raw } from "../util.js";

const STEPS = [
  ["source", "1. Explore", "1. Explorar"],
  ["decide", "2. Decide", "2. Decidir"],
  ["build", "3. Build", "3. Construir"],
  ["explain", "4. Share", "4. Compartir"],
  ["revise", "5. Improve", "5. Mejorar"],
  ["transfer", "6. New Try", "6. Nuevo intento"],
  ["finish", "7. Finish", "7. Terminar"],
];

const GRADE_TABS = [
  ["K", "Kindergarten", "Kínder"],
  ["1", "Grade 1", "Grado 1"],
  ["2", "Grade 2", "Grado 2"],
  ["3", "Grade 3", "Grado 3"],
  ["4", "Grade 4", "Grado 4"],
  ["5", "Grade 5", "Grado 5"],
  ["6-8", "Grades 6–8", "Grados 6–8"],
];

const MODE_META = {
  "picture-discovery": {
    eyebrow: ["Kindergarten · Picture Discovery", "Kínder · Descubrimiento con imágenes"],
    heading: ["Tap a Picture to Explore & Talk!", "¡Toca una imagen para explorar y hablar!"],
    lead: [
      "Listen to the short story, tap objects in the scene, and share what you notice. No typing or microphone needed.",
      "Escucha la historia corta, toca objetos en la escena y comparte lo que notas. No necesitas escribir ni usar micrófono.",
    ],
  },
  "discovery-adventure": {
    eyebrow: ["Grades 1–2 · Discovery Adventures", "Grados 1–2 · Aventuras de descubrimiento"],
    heading: ["Pick an Adventure to Solve & Share", "Elige una aventura para resolver y compartir"],
    lead: [
      "Explore an illustrated story, build ideas with picture and word supports, and explain what you discovered.",
      "Explora una historia ilustrada, construye ideas con apoyos visuales y de palabras, y explica lo que descubriste.",
    ],
  },
  "investigation-studio": {
    eyebrow: ["Grades 3–5 · Investigation Studio", "Grados 3–5 · Estudio de investigación"],
    heading: ["Choose an Investigation to Evidence & Explain", "Elige una investigación para probar y explicar"],
    lead: [
      "Inspect sources, diagrams, and data, build an evidence board, revise your reasoning, and test it in a new context.",
      "Inspecciona fuentes, diagramas y datos, arma un tablero de evidencia, revisa tu razonamiento y pruébalo en un nuevo contexto.",
    ],
  },
  "curiosity-loop": {
    eyebrow: ["Grades 6–8 · Curiosity Practice Loop", "Grados 6–8 · Práctica por curiosidad"],
    heading: ["Start with a Question You Want to Investigate", "Empieza con una pregunta que quieras investigar"],
    lead: [
      "Pick a topic or curiosity question below, or continue without setting preferences. Your topic choice is local and optional — it never changes your evidence.",
      "Elige un tema o una pregunta de curiosidad abajo, o continúa sin elegir preferencias. Tu elección es local y opcional: nunca cambia tu evidencia.",
    ],
  },
};

const ROOT = `${BASE}/curiosity`;
const missionHref = (id, band, extra = "") => `${ROOT}/${id}?grades=${encodeURIComponent(band)}${extra}`;

const teacherFilters = { grade: "all", domain: "all", keyUse: "all", q: "", support: "supported" };

function defaultGradeForBand(band, qGrade = "", savedGrade = "") {
  if (qGrade && GRADE_TABS.some(([id]) => id === qGrade)) return qGrade;
  if (savedGrade && GRADE_TABS.some(([id]) => id === savedGrade)) return savedGrade;
  if (band === "K") return "K";
  if (band === "1") return "1";
  if (band === "2-3") return "2";
  if (band === "3-5") return "3";
  return "6-8";
}

function modeForGrade(grade) {
  if (grade === "K") return "picture-discovery";
  if (grade === "1" || grade === "2") return "discovery-adventure";
  if (grade === "3" || grade === "4" || grade === "5") return "investigation-studio";
  return "curiosity-loop";
}

function readRecordsForBand(band) {
  try {
    return Object.fromEntries(
      allRecords()
        .filter((r) => r.band === band && ["Listening", "Reading"].includes(r.domain))
        .map((r) => [
          `${r.band === "3-5" ? "g3-5:" : ""}${r.domain}:${r.level}`,
          { domain: r.domain, results: r.record.results },
        ]),
    );
  } catch {
    return {};
  }
}

function logLedger(mission, session, { domain, kind, extraM = {} }) {
  try {
    const ledger = loadLedger();
    appendEntry(ledger, {
      src: "curiosity",
      task: `${mission.id}:${kind}`,
      band: mission.band,
      domain,
      use: mission.keyUse,
      stage: session.supported ? "supported" : "independent",
      kind,
      attempt: session.attemptId,
      supports: { ...session.supports },
      m: extraM,
    });
    saveLedger(ledger);
  } catch {
    // Storage may be blocked; session still runs in memory.
  }
}

function storageNoticeHTML(I) {
  if (!isStorageDegraded()) return "";
  return html`<div class="cur-banner is-warn" role="status" data-cur-storage-notice>
    <strong>${I.T("Local storage is unavailable right now.", "El almacenamiento local no está disponible ahora.")}</strong>
    ${I.T(
      "You can finish this full session without saving, and nothing is sent to a server.",
      "Puedes terminar toda esta sesión sin guardar, y nada se envía a un servidor.",
    )}
  </div>`;
}

function skillBuildsOnHTML(I, mission, band) {
  const prog = skillProgressionFor(mission.skillId);
  if (!prog) return "";
  return html`<section class="cur-panel" aria-labelledby="curSkillProgH">
    <p class="eyebrow">${icon("growth")} ${I.T("What this skill builds on", "En qué se apoya esta destreza")}</p>
    <h2 id="curSkillProgH">${I.T("Skill connection (no graph required)", "Conexión de destrezas")}</h2>
    <p>${I.T(...mission.skillRationale)}</p>
    <div class="cur-progression" role="list">
      ${
        prog.prior
          ? html`<div class="cur-prog-step" role="listitem">
              <p class="fine"><strong>${I.T("Builds on (Prior skill)", "Se apoya en (Destreza previa)")}</strong></p>
              <p lang="en"><strong>${prog.prior.name}</strong> (${prog.prior.domain})</p>
              ${mission.activityLinks?.prior ? html`<a href="${BASE}/${mission.activityLinks.prior.href}?grades=${encodeURIComponent(band)}">${I.T(...mission.activityLinks.prior.label)}</a>` : ""}
            </div>`
          : ""
      }
      <div class="cur-prog-step is-current" role="listitem">
        <p class="fine"><strong>${I.T("Practicing now", "Practicando ahora")}</strong></p>
        <p lang="en"><strong>${prog.current.name}</strong> (${prog.current.domain})</p>
        <p class="fine" lang="en">${mission.wida.interpretiveId} · ${mission.wida.expressiveId}</p>
      </div>
      ${
        prog.next
          ? html`<div class="cur-prog-step" role="listitem">
              <p class="fine"><strong>${I.T("Next use (Transfer)", "Siguiente uso (Transferencia)")}</strong></p>
              <p lang="en"><strong>${prog.next.name}</strong> (${prog.next.domain})</p>
              ${mission.activityLinks?.next ? html`<a href="${BASE}/${mission.activityLinks.next.href}?grades=${encodeURIComponent(band)}">${I.T(...mission.activityLinks.next.label)}</a>` : ""}
            </div>`
          : ""
      }
    </div>
    <p class="fine">
      <a href="${BASE}/path?grades=${encodeURIComponent(band)}">${I.T("See this on My Language Path", "Ver esto en Mi camino del lenguaje")}</a>
    </p>
  </section>`;
}

function chooserHTML(ctx, I, state, recMove, activeGrade, missions) {
  const band = ctx.band || "6-8";
  const mode = modeForGrade(activeGrade);
  const meta = MODE_META[mode] || MODE_META["curiosity-loop"];
  const interest = state.preferences.interestTopic;
  const chip = state.preferences.curiosityChip;
  const support = ctx.prefs?.supportOverride || state.preferences.supportChoice || "own";

  return html`<section class="cur-page is-${mode}" data-experience-mode="${mode}" aria-labelledby="curTitle">
    ${crumbsHTML([[I.S("Home", "Inicio"), `${BASE}/?grades=${encodeURIComponent(band)}`], [I.S("Curiosity Practice", "Práctica por curiosidad"), null]])}
    ${storageNoticeHTML(I)}
    <header class="cur-hero">
      <p class="eyebrow">${icon("sparkle")} ${I.T(...meta.eyebrow)}</p>
      <h1 id="curTitle" tabindex="-1">${I.T(...meta.heading)}</h1>
      <p class="lead">${I.T(...meta.lead)}</p>

      <nav class="cur-grade-tabs" aria-label="${I.S("Choose grade level", "Elige el grado")}">
        ${GRADE_TABS.map(
          ([gId, en, es]) => html`<button
            type="button"
            class="cur-grade-tab ${activeGrade === gId ? "is-active" : ""}"
            data-cur-grade-tab="${gId}"
            aria-pressed="${activeGrade === gId ? "true" : "false"}"
          >
            ${I.T(en, es)}
          </button>`,
        )}
      </nav>

      <div class="cur-support-bar" role="group" aria-label="${I.S("Choose support level", "Elige nivel de apoyo")}">
        <span><strong>${I.T("Support choice:", "Nivel de apoyo:")}</strong></span>
        <button type="button" class="cur-support-btn" data-cur-default-support="own" aria-pressed="${support === "own" || support === "independent" ? "true" : "false"}">
          ${I.T("On my own", "Por mi cuenta")}
        </button>
        <button type="button" class="cur-support-btn" data-cur-default-support="supported" aria-pressed="${support !== "own" && support !== "independent" ? "true" : "false"}">
          ${I.T("With frames & word bank", "Con marcos y banco de palabras")}
        </button>
      </div>

      ${curiosityCategoryChipsHTML(I, mode, chip, missions)}

      <div class="cur-actions">
        <a class="btn btn-primary" data-cur-continue-no-pref href="${missionHref(recMove.missionId || missions[0]?.id || "river-garden", band)}">
          ${I.T("Continue without preferences", "Continuar sin preferencias")} ${icon("arrow-right")}
        </a>
        <a class="btn" href="${ROOT}/guide?grades=${encodeURIComponent(band)}">${icon("teacher")} ${I.T("Teacher Finder & Assign", "Buscador docente")}</a>
        <a class="btn" href="${BASE}/path?grades=${encodeURIComponent(band)}">${I.T("My Language Path", "Mi camino del lenguaje")}</a>
        <a class="btn" href="${BASE}/family?grades=${encodeURIComponent(band)}#curFamilyRecap">${I.T("Family Recap", "Resumen familiar")}</a>
      </div>
    </header>

    ${
      recMove.available && recMove.mission
        ? html`<section class="cur-rec-card" aria-labelledby="curRecH" data-cur-rec-kind="${recMove.kind}">
            <p class="eyebrow">${icon("road")} ${I.T("Suggested Next Move", "Siguiente paso sugerido")}</p>
            <h2 id="curRecH">${I.T(...recMove.mission.title)}</h2>
            <p data-cur-rec-reason>${I.T(...recMove.reason)}</p>
            ${
              recMove.alternative
                ? html`<p class="fine" data-cur-rec-alt>
                    <strong>${I.T("Alternative:", "Alternativa:")}</strong>
                    <a href="${missionHref(recMove.alternative.missionId, recMove.mission.band)}">${I.T(...recMove.alternative.title)}</a>
                    — ${I.T(...recMove.alternative.reason)}
                  </p>`
                : ""
            }
            <div class="cur-actions">
              <a class="btn btn-primary" data-cur-rec-go href="${missionHref(recMove.mission.id, recMove.mission.band)}">
                ${I.T("Start suggested mission", "Empezar misión sugerida")} ${icon("arrow-right")}
              </a>
              <button type="button" class="btn" data-cur-rec-dismiss="${recMove.mission.id}">
                ${I.T("Dismiss suggestion", "Descartar sugerencia")}
              </button>
            </div>
          </section>`
        : ""
    }

    <section aria-labelledby="curTopicsH">
      <h2 id="curTopicsH">
        ${I.T(`Choose a Mission (${missions.length} available)`, `Elige una misión (${missions.length} disponibles)`)}
      </h2>
      <ul class="cur-topic-grid">
        ${missions.map(
          (m) => html`<li class="cur-topic-card ${interest === m.id ? "is-selected" : ""}">
            <div>
              ${
                m.sceneArt && mode !== "curiosity-loop"
                  ? html`<div class="cur-card-art">${sceneIllustrationSVG(m.sceneArt, { title: I.S(...m.topicTitle), mode })}</div>`
                  : ""
              }
              <div class="cur-meta-row">
                ${m.domains.map((d) => html`<span class="cur-tag">${d}</span>`)}
                <span class="cur-tag">${m.keyUse}</span>
              </div>
              <h3>${I.T(...m.topicTitle)}</h3>
              <p>${I.T(...m.tagline)}</p>
              <p class="fine"><strong>${I.T("Audience:", "Audiencia:")}</strong> ${I.T(...m.audience)}</p>
            </div>
            <div class="cur-actions">
              <button type="button" class="btn ${interest === m.id ? "btn-primary" : ""}" data-cur-pick-topic="${m.id}">
                ${interest === m.id ? I.T("Selected — Open Mission", "Seleccionado — Abrir misión") : I.T("Explore this topic", "Explorar este tema")}
              </button>
            </div>
          </li>`,
        )}
      </ul>
    </section>

    <p class="fine">
      ${I.T("Authoring fixture preview:", "Vista previa de autoría:")}
      ${missions.slice(0, 3).map(
        (m, idx) => html`${idx ? " · " : ""}<a href="${ROOT}/preview?fixture=${m.id}&grades=${encodeURIComponent(m.band)}">${I.T(...m.topicTitle)}</a>`,
      )}
    </p>
  </section>`;
}

function audienceStateLine(I, mission, session) {
  if (session.step === "finish" || session.explain.firstSubmitted) return I.T(...mission.audienceStates.explain);
  if (session.build.ok) return I.T(...mission.audienceStates.build);
  if (session.decide.ok) return I.T(...mission.audienceStates.decide);
  if (session.inspectedClues.length > 0) return I.T(...mission.audienceStates.clues);
  return I.T(...mission.audienceStates.start);
}

function coachPanelHTML(I, stepSpec, stepState, stepKey) {
  if (!stepState.tries && !stepState.coachLevel) return "";
  if (stepState.ok) {
    return html`<div class="cur-coach is-ok" role="status" data-cur-feedback="${stepKey}">
      <strong>${I.T("Checked — your evidence fits!", "¡Verificado: tu evidencia encaja!")}</strong>
    </div>`;
  }
  const lvl = stepState.coachLevel || 1;
  const mis =
    stepKey === "decide" || stepKey === "transfer"
      ? stepSpec.checkRule?.misconceptions?.[stepState.choice]?.thinking || null
      : null;
  return html`<div class="cur-coach" role="status" data-cur-feedback="${stepKey}" data-coach-level="${lvl}">
    <p><strong>${I.T("Not yet — let's check the clues together.", "Todavía no: revisemos las pistas juntos.")}</strong></p>
    ${mis ? html`<p data-cur-misconception>${I.T(...mis)}</p>` : ""}
    <p data-cur-notice><strong>${I.T("What did you notice?", "¿Qué notaste?")}</strong> ${I.T(...stepSpec.coach.noticePrompt)}</p>
    ${lvl >= 2 ? html`<p data-cur-hint><strong>${I.T("Next-step hint:", "Pista:")}</strong> ${I.T(...stepSpec.coach.hint)}</p>` : ""}
    ${lvl >= 3 ? html`<p data-cur-scaffold><strong>${I.T("Stronger scaffold:", "Apoyo más fuerte:")}</strong> ${I.T(...stepSpec.coach.scaffold)}</p>` : ""}
    ${lvl >= 4 ? html`<p data-cur-contrast><strong>${I.T("Worked contrast:", "Contraste guiado:")}</strong> ${I.T(...stepSpec.coach.workedContrast)}</p>` : ""}
    <div class="cur-actions">
      ${
        lvl < 4
          ? html`<button type="button" class="btn" data-cur-more-coach="${stepKey}">
              ${lvl < 2 ? I.T("Show a hint", "Ver una pista") : lvl === 2 ? I.T("Open stronger scaffold", "Abrir apoyo más fuerte") : I.T("See worked contrast", "Ver contraste guiado")}
            </button>`
          : ""
      }
      <button type="button" class="btn" data-cur-skip-step="${stepKey}">
        ${I.T("Skip for now and come back", "Saltar por ahora y volver luego")}
      </button>
    </div>
  </div>`;
}

function sourceStepHTML(I, mission, session, mode) {
  const s = mission.source;
  const clues = s.clues || [];
  const hasAudio = Boolean(s.audioScript);

  if (mode === "picture-discovery" || mode === "discovery-adventure") {
    return html`<section class="cur-panel" aria-labelledby="curStepH">
      <h2 id="curStepH">${I.T(...s.heading)}</h2>
      <p>${I.T(...s.intro)}</p>
      ${
        hasAudio
          ? html`<div class="cur-actions">
              <button type="button" class="btn btn-primary" data-cur-play-audio>
                ${icon("play")} ${I.T("Listen to the story", "Escuchar la historia")}
              </button>
              <button type="button" class="btn" data-cur-stop-audio>${I.T("Stop audio", "Detener audio")}</button>
              <button type="button" class="btn" data-cur-toggle-transcript aria-expanded="${session.supports.transcript ? "true" : "false"}">
                ${session.supports.transcript ? I.T("Hide text", "Ocultar texto") : I.T("Read words", "Leer palabras")}
              </button>
            </div>
            ${session.supports.transcript ? html`<div class="cur-passage" lang="en" data-cur-transcript-box><p>${s.audioScript}</p></div>` : ""}`
          : ""
      }
      ${visualDiscoverySceneHTML(I, mission, session)}
      ${
        s.passages?.length
          ? html`<div class="cur-passage-grid">
              ${s.passages.map((p) => html`<article class="cur-passage" lang="en"><h3>${p.title}</h3><p>${p.text}</p></article>`)}
            </div>`
          : ""
      }
      <div class="cur-actions">
        <button type="button" class="btn btn-primary" data-cur-go="decide">
          ${I.T("Next: Make a Choice", "Siguiente: Elegir")} ${icon("arrow-right")}
        </button>
      </div>
    </section>`;
  }

  return html`<section class="cur-panel" aria-labelledby="curStepH">
    <h2 id="curStepH">${I.T(...s.heading)}</h2>
    <p>${I.T(...s.intro)}</p>
    ${
      hasAudio
        ? html`<div class="cur-actions">
            <button type="button" class="btn btn-primary" data-cur-play-audio>
              ${icon("play")} ${I.T("Listen to field notes", "Escuchar notas de campo")}
            </button>
            <button type="button" class="btn" data-cur-stop-audio>${I.T("Stop audio", "Detener audio")}</button>
            <button type="button" class="btn" data-cur-toggle-transcript aria-expanded="${session.supports.transcript ? "true" : "false"}">
              ${session.supports.transcript ? I.T("Hide transcript", "Ocultar transcripción") : I.T("Read transcript", "Leer transcripción")}
            </button>
          </div>
          ${session.supports.transcript ? html`<div class="cur-passage" lang="en" data-cur-transcript-box><p>${s.audioScript}</p></div>` : ""}`
        : ""
    }
    ${mode === "investigation-studio" ? investigationVisualHTML(I, mission, session) : ""}
    ${s.headline ? html`<div class="cur-headline-box" lang="en">${s.headline}</div>` : ""}
    ${
      s.passages?.length && mode !== "investigation-studio"
        ? html`<div class="cur-passage-grid">
            ${s.passages.map(
              (p) => html`<article class="cur-passage" lang="en">
                <h3>${p.title}</h3>
                <p>${p.text}</p>
              </article>`,
            )}
          </div>`
        : ""
    }
    <h3>${I.T("Inspect clues (click or press Enter on at least 2)", "Inspecciona pistas (haz clic o presiona Enter en al menos 2)")}</h3>
    <div class="cur-clue-list">
      ${clues.map((c) => {
        const opened = session.inspectedClues.includes(c.id);
        return html`<button type="button" class="cur-clue-btn" data-cur-clue="${c.id}" aria-pressed="${opened ? "true" : "false"}">
          <strong lang="en">${opened ? "✓ " : ""}${c.label}</strong>
          ${opened ? html`<span lang="en">${c.detail}</span>` : html`<span class="fine">${I.T("Inspect this clue", "Inspeccionar esta pista")}</span>`}
        </button>`;
      })}
    </div>
    <div class="cur-actions">
      <button type="button" class="btn btn-primary" data-cur-go="decide">
        ${I.T("Next: Make a Decision", "Siguiente: Tomar una decisión")} ${icon("arrow-right")}
      </button>
    </div>
  </section>`;
}

function decideStepHTML(I, mission, session) {
  const d = mission.decide;
  return html`<section class="cur-panel" aria-labelledby="curStepH">
    <h2 id="curStepH">${I.T("Step 2: Prediction or Decision", "Paso 2: Predicción o decisión")}</h2>
    <p>${I.T(...d.prompt)}</p>
    <div class="cur-options" role="group" aria-label="${I.S("Decision choices", "Opciones de decisión")}">
      ${d.options.map(
        (o) => html`<button
          type="button"
          class="cur-option-btn"
          data-cur-decide-opt="${o.id}"
          aria-pressed="${session.decide.choice === o.id ? "true" : "false"}"
          lang="en"
        >
          ${o.text}
        </button>`,
      )}
    </div>
    ${coachPanelHTML(I, d, session.decide, "decide")}
    <div class="cur-actions">
      <button type="button" class="btn" data-cur-go="source">${icon("arrow-left")} ${I.T("Back", "Atrás")}</button>
      <button type="button" class="btn btn-primary" data-cur-decide-check ${session.decide.choice ? "" : raw("disabled")}>
        ${I.T("Check decision", "Verificar decisión")}
      </button>
      ${
        session.decide.ok || session.decide.skipped
          ? html`<button type="button" class="btn btn-primary" data-cur-go="build">
              ${I.T("Next: Build", "Siguiente: Construir")} ${icon("arrow-right")}
            </button>`
          : ""
      }
    </div>
  </section>`;
}

function buildStepHTML(I, mission, session) {
  const b = mission.build;
  const slots = session.build.slots || {};
  const picked = session.build.selectedItem || "";
  const allPlaced = b.items.every((it) => Boolean(slots[it.id]));
  return html`<section class="cur-panel" aria-labelledby="curStepH">
    <h2 id="curStepH">${I.T("Step 3: Build Your Representation", "Paso 3: Construye tu representación")}</h2>
    <p>${I.T(...b.prompt)}</p>
    <p class="fine">${I.T(...mission.textAlternative)}</p>
    <div class="cur-board-items">
      ${b.items.map((it) => {
        const currentSlot = slots[it.id] || "";
        return html`<div class="cur-board-item ${picked === it.id ? "is-picked" : ""}">
          <button
            type="button"
            class="btn"
            data-cur-pick-item="${it.id}"
            aria-pressed="${picked === it.id ? "true" : "false"}"
            lang="en"
          >
            ${it.text}
          </button>
          <label class="fine">
            <span>${I.T("Place in:", "Colocar en:")}</span>
            <select data-cur-slot-select="${it.id}" aria-label="${it.text}">
              <option value="">${I.S("Choose a slot...", "Elige un espacio...")}</option>
              ${b.slots.map(
                (sl) =>
                  html`<option value="${sl.id}" ${currentSlot === sl.id ? raw("selected") : ""}>
                    ${I.S(...sl.label)}
                  </option>`,
              )}
            </select>
          </label>
        </div>`;
      })}
    </div>
    <div class="cur-slot-columns" aria-live="polite">
      ${b.slots.map((sl) => {
        const placed = b.items.filter((it) => slots[it.id] === sl.id);
        return html`<div class="cur-slot-col">
          <h4>${I.T(...sl.label)}</h4>
          ${
            picked
              ? html`<button type="button" class="btn" data-cur-place-slot="${sl.id}">
                  ${I.T("Place selected item here", "Colocar tarjeta aquí")}
                </button>`
              : ""
          }
          ${
            placed.length
              ? html`<ul>
                  ${placed.map((p) => html`<li lang="en">${p.text}</li>`)}
                </ul>`
              : html`<p class="fine">${I.T("No items placed yet.", "Sin tarjetas todavía.")}</p>`
          }
        </div>`;
      })}
    </div>
    ${coachPanelHTML(I, b, session.build, "build")}
    <div class="cur-actions">
      <button type="button" class="btn" data-cur-go="decide">${icon("arrow-left")} ${I.T("Back", "Atrás")}</button>
      <button type="button" class="btn btn-primary" data-cur-build-check ${allPlaced ? "" : raw("disabled")}>
        ${I.T("Check board", "Verificar tablero")}
      </button>
      ${
        session.build.ok || session.build.skipped
          ? html`<button type="button" class="btn btn-primary" data-cur-go="explain">
              ${I.T("Next: Share Your Idea", "Siguiente: Compartir tu idea")} ${icon("arrow-right")}
            </button>`
          : ""
      }
    </div>
  </section>`;
}

function explainStepHTML(I, mission, session, mode) {
  const ex = mission.explain;
  const wantsAudio = ex.mode === "speak" || ex.mode === "both";
  const recKey = `cur:${mission.id}`;
  const takes = rec.takesFor(recKey);
  const recordingNow = rec.isRecording(recKey);
  const showSupports = session.supports.frames || session.supports.bank;
  const obs = session.explain.feedbackShown ? observeOpenResponse(mission, session.explain.text, session.explain.checks) : null;
  const isK = mode === "picture-discovery";

  return html`<section class="cur-panel" aria-labelledby="curStepH">
    <h2 id="curStepH">${I.T("Step 4: Explain for Your Audience", "Paso 4: Explica para tu audiencia")}</h2>
    <p><strong>${I.T("Audience:", "Audiencia:")}</strong> ${I.T(...mission.audience)}</p>
    <p>${I.T(...ex.prompt)}</p>

    ${isK ? tapSentenceChoicesHTML(I, mission, session) : ""}

    <div class="cur-actions">
      <button type="button" class="btn" data-cur-toggle-scaffolds aria-expanded="${showSupports ? "true" : "false"}">
        ${showSupports ? I.T("Hide sentence frames & word bank", "Ocultar marcos y banco de palabras") : I.T("Open sentence frames & word bank", "Abrir marcos de oración y banco de palabras")}
      </button>
    </div>

    ${
      showSupports
        ? html`<div class="cur-scaffolds" data-cur-scaffolds-box>
            <h3>${I.T("Optional Supports (English target + Spanish directions)", "Apoyos opcionales (Meta en inglés + guía en español)")}</h3>
            <ul>
              ${ex.scaffolds.frames.map(
                (f, idx) => html`<li>
                  <span lang="en">${f}</span>
                  ${ex.scaffolds.framesEs?.[idx] ? html`<br /><span class="fine" lang="es">${ex.scaffolds.framesEs[idx]}</span>` : ""}
                </li>`,
              )}
            </ul>
            <p class="fine"><strong>${I.T("Word bank:", "Banco de palabras:")}</strong> <span lang="en">${ex.scaffolds.wordBank.join(" · ")}</span></p>
          </div>`
        : ""
    }

    ${
      wantsAudio
        ? html`<div class="cur-speaking-bar" data-cur-mic-panel>
            <strong>${icon("speaking")} ${I.T("Local Speaking Recorder (optional)", "Grabadora local de voz (opcional)")}</strong>
            ${
              recordingNow
                ? html`<button type="button" class="btn btn-primary" data-cur-mic-stop>${I.T("Stop recording", "Detener grabación")}</button>`
                : html`<button type="button" class="btn btn-primary" data-cur-mic-start>${I.T("Record explanation", "Grabar explicación")}</button>`
            }
            ${
              takes.length
                ? html`<button type="button" class="btn" data-cur-mic-play>${I.T("Play latest take", "Escuchar última toma")}</button>`
                : ""
            }
            <button type="button" class="btn" data-cur-mic-decline>
              ${I.T("Use text / self-check instead", "Usar texto / autoevaluación")}
            </button>
            <span class="fine" role="status" data-cur-mic-status>
              ${
                session.explain.micStatus === "denied"
                  ? I.T("Microphone was denied. Use the choices or text box below — full credit for practice.", "El micrófono fue denegado. Usa las opciones o el cuadro de texto abajo.")
                  : session.explain.micStatus === "unsupported"
                    ? I.T("Microphone recording is unavailable in this browser. Use the choices or text box below.", "La grabación no está disponible en este navegador. Usa las opciones o el cuadro de texto abajo.")
                    : session.explain.micStatus === "declined"
                      ? I.T("Using text and self-check mode (no microphone needed).", "Usando modo de texto y autoevaluación (no se necesita micrófono).")
                      : takes.length
                        ? I.T(`Saved locally in this tab (${takes.length} take${takes.length === 1 ? "" : "s"}). Never uploaded.`, `Guardado solo en esta pestaña (${takes.length} toma${takes.length === 1 ? "" : "s"}). Nunca se sube.`)
                        : I.T("Audio stays on this device only. No pronunciation score.", "El audio queda solo en este dispositivo. Sin puntaje de pronunciación.")
              }
            </span>
          </div>`
        : ""
    }

    <label for="curExplainText">
      <strong>
        ${isK ? I.T("Optional: add or edit your sentence (not required for Kindergarten):", "Opcional: agrega o edita tu oración (no es obligatorio en Kínder):") : I.T("Your explanation (type or summarize what you said):", "Tu explicación (escribe o resume lo que dijiste):")}
      </strong>
    </label>
    <textarea
      id="curExplainText"
      class="cur-textarea"
      data-cur-explain-text
      placeholder="${I.S("Write or tap a sentence using clues from the scene...", "Escribe o elige una oración usando pistas de la escena...")}"
    >${session.explain.text}</textarea>

    <h3>${I.T("Learner Self-Check Checklist", "Lista de autoevaluación")}</h3>
    <ul class="cur-checklist">
      ${ex.checklist.map(
        (item, idx) => html`<li>
          <label>
            <input type="checkbox" data-cur-check="${idx}" ${session.explain.checks[idx] ? raw("checked") : ""} />
            <span>${I.T(...item)}</span>
          </label>
        </li>`,
      )}
    </ul>

    ${
      obs
        ? html`<div class="cur-coach is-ok" role="status" data-cur-explain-feedback>
            <p><strong>${I.T("Criterion-based feedback", "Retroalimentación basada en criterios")}</strong></p>
            ${obs.strengths.map((s) => html`<p>✓ ${I.T(...s)}</p>`)}
            ${obs.nextMoves.map((n) => html`<p>→ ${I.T(...n)}</p>`)}
            <p class="fine">${I.T(...obs.note)}</p>
          </div>`
        : ""
    }

    <div class="cur-actions">
      <button type="button" class="btn" data-cur-go="build">${icon("arrow-left")} ${I.T("Back", "Atrás")}</button>
      <button type="button" class="btn btn-primary" data-cur-explain-submit>
        ${I.T("Check criteria & save draft", "Revisar criterios y guardar borrador")}
      </button>
      ${
        session.explain.firstSubmitted
          ? html`<button type="button" class="btn btn-primary" data-cur-go="revise">
              ${I.T("Next: Revise", "Siguiente: Revisar")} ${icon("arrow-right")}
            </button>`
          : ""
      }
    </div>
  </section>`;
}

function reviseStepHTML(I, mission, session) {
  const b = mission.build;
  const slots = session.build.slots || {};
  return html`<section class="cur-panel" aria-labelledby="curStepH">
    <h2 id="curStepH">${I.T("Step 5: Revise Your Explanation", "Paso 5: Revisa tu explicación")}</h2>
    <p>${I.T(...mission.revise.prompt)}</p>
    <div class="cur-passage">
      <p class="fine"><strong>${I.T("Your evidence board:", "Tu tablero de evidencia:")}</strong></p>
      <ul>
        ${b.items.map(
          (it) => html`<li lang="en">${it.text} <em>(${slots[it.id] || "unplaced"})</em></li>`,
        )}
      </ul>
      <p class="fine"><strong>${I.T("Your first draft:", "Tu primer borrador:")}</strong></p>
      <p lang="en">${session.explain.firstText || session.explain.text || I.S("(No text draft yet)", "(Sin borrador de texto aún)")}</p>
    </div>
    <label for="curReviseText"><strong>${I.T("Revised explanation:", "Explicación revisada:")}</strong></label>
    <textarea id="curReviseText" class="cur-textarea" data-cur-revise-text>${session.revise.text || session.explain.text}</textarea>
    ${
      session.revise.revised
        ? html`<p class="cur-coach is-ok" role="status">${I.T("Revision saved! Your updated explanation is carried into your session artifact.", "¡Revisión guardada! Tu explicación actualizada pasa a tu artefacto de sesión.")}</p>`
        : ""
    }
    <div class="cur-actions">
      <button type="button" class="btn" data-cur-go="explain">${icon("arrow-left")} ${I.T("Back", "Atrás")}</button>
      <button type="button" class="btn btn-primary" data-cur-revise-save>
        ${I.T("Save revision & continue", "Guardar revisión y continuar")} ${icon("arrow-right")}
      </button>
      <button type="button" class="btn" data-cur-go="transfer">
        ${I.T("Continue without editing", "Continuar sin editar")}
      </button>
    </div>
  </section>`;
}

function transferStepHTML(I, mission, session) {
  const tr = mission.transfer;
  return html`<section class="cur-panel" aria-labelledby="curStepH">
    <p class="eyebrow">${I.T("Independent New-Context Check", "Verificación independiente en nuevo contexto")}</p>
    <h2 id="curStepH">${I.T(...tr.title)}</h2>
    <div class="cur-passage" lang="en"><p>${tr.passage}</p></div>
    <p>${I.T(...tr.prompt)}</p>
    <div class="cur-options" role="group" aria-label="${I.S("New-context choices", "Opciones en nuevo contexto")}">
      ${tr.options.map(
        (o) => html`<button
          type="button"
          class="cur-option-btn"
          data-cur-transfer-opt="${o.id}"
          aria-pressed="${session.transfer.choice === o.id ? "true" : "false"}"
          lang="en"
        >
          ${o.text}
        </button>`,
      )}
    </div>
    ${coachPanelHTML(I, tr, session.transfer, "transfer")}
    <div class="cur-actions">
      <button type="button" class="btn" data-cur-go="revise">${icon("arrow-left")} ${I.T("Back", "Atrás")}</button>
      <button type="button" class="btn btn-primary" data-cur-transfer-check ${session.transfer.choice ? "" : raw("disabled")}>
        ${I.T("Check new-context answer", "Verificar respuesta")}
      </button>
      ${
        session.transfer.ok || session.transfer.skipped
          ? html`<button type="button" class="btn btn-primary" data-cur-finish>
              ${I.T("Finish mission", "Terminar misión")} ${icon("flag")}
            </button>`
          : ""
      }
    </div>
  </section>`;
}

function finishStepHTML(ctx, I, mission, session, state, recMove) {
  const band = ctx.band || mission.band;
  const ledger = loadLedger();
  const reviewPool = curiosityReviewPool(ledger.entries, Date.now(), {
    records: readRecordsForBand(band),
    max: 3,
    missions: CURIOSITY_MISSIONS,
  });
  const finalText = session.revise.text || session.explain.text;
  const b = mission.build;
  const slots = session.build.slots || {};

  return html`<section class="cur-panel" aria-labelledby="curFinishH" data-cur-finish-screen>
    <p class="eyebrow">${icon("flag")} ${I.T("Mission Complete", "Misión completa")}</p>
    <h2 id="curFinishH">${I.T(...mission.title)}</h2>
    <p>
      ${I.T(
        "Your in-session artifact is shown below for your own review. It stays on this device and is never included in the Family Recap export.",
        "Tu artefacto de sesión aparece abajo para tu propia revisión. Queda en este dispositivo y nunca se incluye en la exportación del Resumen familiar.",
      )}
    </p>
    <article class="cur-passage" data-cur-artifact>
      <h3>${I.T("Your In-Session Artifact", "Tu artefacto de sesión")}</h3>
      <p class="fine">
        ${session.supported ? I.T("Mode: With supports", "Modo: Con apoyos") : I.T("Mode: On my own", "Modo: Por mi cuenta")}
        · ${session.revise.revised ? I.T("Revised", "Revisado") : I.T("First draft", "Primer borrador")}
      </p>
      <ul>
        ${b.items.map((it) => html`<li lang="en">${it.text} — <strong>${slots[it.id] || "unplaced"}</strong></li>`)}
      </ul>
      ${finalText ? html`<blockquote lang="en">${finalText}</blockquote>` : ""}
    </article>

    ${
      reviewPool.length
        ? html`<section class="cur-panel" aria-labelledby="curReviewH" data-cur-review-pool>
            <h3 id="curReviewH">${I.T(`Optional Quick Review (${reviewPool.length} of up to 3)`, `Repaso rápido opcional (${reviewPool.length} de hasta 3)`)}</h3>
            <p class="fine">${I.T("From your spaced review schedule. You can check these or finish without review.", "De tu calendario de repaso. Puedes verlos o terminar sin repaso.")}</p>
            <ul>
              ${reviewPool.map(
                (r) => html`<li>
                  <strong lang="en">${r.name}</strong> — ${I.T(...r.reason)}
                  <a href="${missionHref(r.missionId, band)}">${I.T("Open", "Abrir")}</a>
                </li>`,
              )}
            </ul>
            <button type="button" class="btn" data-cur-finish-no-review>
              ${I.T("Finish without review", "Terminar sin repaso")}
            </button>
          </section>`
        : ""
    }

    ${
      recMove.available && recMove.mission
        ? html`<section class="cur-rec-card" aria-labelledby="curNextH" data-cur-rec-kind="${recMove.kind}">
            <p class="eyebrow">${I.T("Recommended Next Move", "Siguiente paso recomendado")}</p>
            <h3 id="curNextH">${I.T(...recMove.mission.title)}</h3>
            <p data-cur-rec-reason>${I.T(...recMove.reason)}</p>
            ${
              recMove.alternative
                ? html`<p class="fine" data-cur-rec-alt>
                    <strong>${I.T("Alternative:", "Alternativa:")}</strong>
                    <a href="${missionHref(recMove.alternative.missionId, recMove.mission.band)}">${I.T(...recMove.alternative.title)}</a>
                  </p>`
                : ""
            }
            <div class="cur-actions">
              <a class="btn btn-primary" href="${missionHref(recMove.mission.id, recMove.mission.band)}">
                ${I.T("Go to next mission", "Ir a la siguiente misión")} ${icon("arrow-right")}
              </a>
              <button type="button" class="btn" data-cur-rec-dismiss="${recMove.mission.id}">
                ${I.T("Dismiss", "Descartar")}
              </button>
            </div>
          </section>`
        : ""
    }

    <div class="cur-actions">
      <a class="btn btn-primary" href="${BASE}/family?grades=${encodeURIComponent(band)}#curFamilyRecap">
        ${icon("families")} ${I.T("Open Family Conversation Recap", "Abrir resumen para conversar en familia")}
      </a>
      <button type="button" class="btn" data-cur-retry="${mission.id}">
        ${icon("replay")} ${I.T("Retry mission", "Reintentar misión")}
      </button>
      <a class="btn" href="${ROOT}?grades=${encodeURIComponent(band)}">${I.T("Change topic", "Cambiar de tema")}</a>
      <a class="btn" href="${BASE}/?grades=${encodeURIComponent(band)}">${I.T("Back to Home", "Volver al inicio")}</a>
    </div>
  </section>`;
}

function missionRunnerHTML(ctx, I, mission, session, state, recMove, { assigned = false, isPreview = false } = {}) {
  const band = ctx.band || mission.band;
  const mode = experienceModeFor(mission);
  const step = session.step || "source";
  return html`<article class="cur-page is-${mode}" data-experience-mode="${mode}" aria-labelledby="curMissionH">
    ${crumbsHTML([
      [I.S("Home", "Inicio"), `${BASE}/?grades=${encodeURIComponent(band)}`],
      [I.S("Curiosity Practice", "Práctica por curiosidad"), `${ROOT}?grades=${encodeURIComponent(band)}`],
      [I.S(...mission.topicTitle), null],
    ])}
    ${storageNoticeHTML(I)}
    ${
      isPreview
        ? html`<div class="cur-banner" role="status" data-cur-preview-banner>
            <strong>${I.T("Authoring Fixture Preview", "Vista previa de ficha de autoría")}</strong> —
            <span lang="en">schema=${mission.schema} · mode=${mode} · validation=${validateCuriosityMission(mission).ok ? "PASS" : "FAIL"}</span>
          </div>`
        : ""
    }
    ${
      assigned
        ? html`<div class="cur-banner" role="status" data-cur-assigned-banner>
            <strong>${I.T("Assigned Mission", "Misión asignada")}:</strong>
            ${I.T("This link opened directly to your assigned task.", "Este enlace abrió directamente tu tarea asignada.")}
          </div>`
        : ""
    }
    <header class="cur-hero">
      <p class="eyebrow">${I.T(...mission.topicTitle)} · ${mission.domains.join(" + ")} · ${mission.keyUse}</p>
      <h1 id="curMissionH" tabindex="-1">${I.T(...mission.title)}</h1>
      <p class="lead">${I.T(...mission.tagline)}</p>
      <div class="cur-support-bar">
        <span><strong>${I.T("Support:", "Apoyo:")}</strong></span>
        <button type="button" class="cur-support-btn" data-cur-session-support="own" aria-pressed="${!session.supported ? "true" : "false"}">
          ${I.T("On my own", "Por mi cuenta")}
        </button>
        <button type="button" class="cur-support-btn" data-cur-session-support="supported" aria-pressed="${session.supported ? "true" : "false"}">
          ${I.T("With help", "Con ayuda")}
        </button>
        <button type="button" class="btn" data-cur-retry="${mission.id}">${I.T("Reset mission", "Reiniciar misión")}</button>
        <a class="btn" href="${ROOT}?grades=${encodeURIComponent(band)}">${I.T("Change topic", "Cambiar tema")}</a>
      </div>
      <ol class="cur-step-rail" aria-label="${I.S("Mission steps", "Pasos de la misión")}">
        ${STEPS.map(([id, en, es]) => {
          const isDone =
            (id === "source" && session.inspectedClues.length >= 2) ||
            (id === "decide" && session.decide.ok) ||
            (id === "build" && session.build.ok) ||
            (id === "explain" && session.explain.firstSubmitted) ||
            (id === "revise" && session.revise.revised) ||
            (id === "transfer" && session.transfer.ok) ||
            (id === "finish" && session.completionRecorded);
          return html`<li>
            <button
              type="button"
              class="cur-step-pill ${step === id ? "is-active" : isDone ? "is-done" : ""}"
              data-cur-go="${id}"
              aria-current="${step === id ? "step" : "false"}"
            >
              ${I.T(en, es)}
            </button>
          </li>`;
        })}
      </ol>
    </header>

    <div class="cur-audience-state" role="status" aria-live="polite" data-cur-audience-state>
      <strong>${I.T("Live Scenario State:", "Estado del escenario:")}</strong> ${audienceStateLine(I, mission, session)}
    </div>

    ${
      step === "source"
        ? sourceStepHTML(I, mission, session, mode)
        : step === "decide"
          ? decideStepHTML(I, mission, session)
          : step === "build"
            ? buildStepHTML(I, mission, session)
            : step === "explain"
              ? explainStepHTML(I, mission, session, mode)
              : step === "revise"
                ? reviseStepHTML(I, mission, session)
                : step === "transfer"
                  ? transferStepHTML(I, mission, session)
                  : finishStepHTML(ctx, I, mission, session, state, recMove)
    }

    ${skillBuildsOnHTML(I, mission, band)}
  </article>`;
}

export async function render(ctx) {
  if (typeof document !== "undefined" && !document.querySelector('link[href*="/curiosity.css"]')) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = `${BASE}/curiosity.css`;
    document.head.appendChild(link);
  }
  const I = i18nFor(ctx);
  const band = ctx.band || "6-8";
  const q = ctx.route.q || {};

  if (ctx.route.id === "guide" || q.view === "guide") {
    return {
      title: I.S("Curiosity Missions — Teacher Finder", "Misiones por curiosidad — Docentes"),
      html: teacherCatalogHTML(I, CURIOSITY_MISSIONS, teacherFilters),
    };
  }

  const state = loadCuriosityState();
  const isPreview = ctx.route.id === "preview";
  const assigned = q.assigned === "1";
  const requestedId = isPreview ? q.fixture || CURIOSITY_MISSIONS[0].id : ctx.route.id || "";
  const mission = requestedId ? curiosityMissionById(requestedId) : null;
  const activeGrade = defaultGradeForBand(band, q.grade, state.preferences.gradeTab);
  const missions = curiosityMissionsFor(band, activeGrade);
  const ledger = loadLedger();
  const records = readRecordsForBand(band);

  const recMove = recommendCuriosityMove({
    band: mission ? mission.band : band,
    grade: mission ? mission.grades[0] : activeGrade,
    gradeFocus: ctx.prefs?.gradeFocus || "",
    assignedMissionId: assigned && mission ? mission.id : "",
    supportChoice: q.support || state.preferences.supportChoice || "",
    prefs: ctx.prefs,
    curiosityState: state,
    ledger,
    records,
    missions: CURIOSITY_MISSIONS,
  });

  if (!mission) {
    return {
      title: I.S("Curiosity Practice Loop", "Práctica por curiosidad"),
      html: chooserHTML(ctx, I, state, recMove, activeGrade, missions),
    };
  }

  const defaultSupport = q.support || ctx.prefs?.supportOverride || state.preferences.supportChoice || "own";
  const session = ensureSession(state, mission.id, defaultSupport);
  saveCuriosityState(state);

  return {
    title: I.S(...mission.title),
    html: missionRunnerHTML(ctx, I, mission, session, state, recMove, { assigned, isPreview }),
  };
}

export function unmount() {
  stopSpeech();
  rec.stopActive?.().catch?.(() => {});
}

function activeMission(ctx) {
  const q = ctx.route.q || {};
  const id = ctx.route.id === "preview" ? q.fixture || CURIOSITY_MISSIONS[0].id : ctx.route.id || "";
  return curiosityMissionById(id);
}

export function onInput(e, ctx) {
  if (e.target.matches?.("[data-cur-t-search]")) {
    teacherFilters.q = e.target.value;
    ctx.rerender();
    return;
  }
  const mission = activeMission(ctx);
  if (!mission) return;
  const state = loadCuriosityState();
  const session = ensureSession(state, mission.id);
  if (e.target.matches?.("[data-cur-explain-text]")) {
    session.explain.text = e.target.value.slice(0, 4000);
    session.updatedAt = new Date().toISOString();
    saveCuriosityState(state);
  } else if (e.target.matches?.("[data-cur-revise-text]")) {
    session.revise.text = e.target.value.slice(0, 4000);
    session.updatedAt = new Date().toISOString();
    saveCuriosityState(state);
  }
}

export function onChange(e, ctx) {
  const tf = e.target.closest?.("[data-cur-t-filter]");
  if (tf) {
    teacherFilters[tf.dataset.curTFilter] = tf.value;
    ctx.rerender();
    return;
  }
  const mission = activeMission(ctx);
  if (!mission) return;
  const state = loadCuriosityState();
  const session = ensureSession(state, mission.id);
  const sel = e.target.closest?.("[data-cur-slot-select]");
  if (sel) {
    const itemId = sel.dataset.curSlotSelect;
    session.build.slots[itemId] = sel.value;
    session.build.selectedItem = "";
    saveCuriosityState(state);
    ctx.rerender();
    return;
  }
  const chk = e.target.closest?.("[data-cur-check]");
  if (chk) {
    const idx = Number(chk.dataset.curCheck);
    session.explain.checks[idx] = chk.checked;
    saveCuriosityState(state);
    ctx.rerender();
  }
}

export async function onClick(e, ctx) {
  const I = i18nFor(ctx);
  if (await onTeacherPanelClick(e, I)) return true;

  const btn = e.target.closest?.("button");
  if (!btn) return false;
  const ds = btn.dataset;
  const state = loadCuriosityState();

  if (ds.curSpeakText) {
    speak(ds.curSpeakText, { rate: ctx.prefs?.rate || 0.85 });
    return true;
  }
  if (ds.curGradeTab) {
    state.preferences.gradeTab = ds.curGradeTab;
    saveCuriosityState(state);
    ctx.rerender();
    return true;
  }
  if (ds.curDefaultSupport) {
    state.preferences.supportChoice = ds.curDefaultSupport;
    saveCuriosityState(state);
    ctx.rerender();
    return true;
  }
  if (ds.curChip) {
    setInterestPreference(state, "", ds.curChip);
    saveCuriosityState(state);
    ctx.rerender();
    return true;
  }
  if (ds.curPickTopic) {
    const chosen = curiosityMissionById(ds.curPickTopic);
    setInterestPreference(state, ds.curPickTopic);
    saveCuriosityState(state);
    ctx.navigate(missionHref(ds.curPickTopic, chosen?.band || ctx.band));
    return true;
  }
  if (ds.curRecDismiss) {
    dismissRecommendation(state, ds.curRecDismiss);
    saveCuriosityState(state);
    ctx.rerender();
    return true;
  }

  const mission = activeMission(ctx);
  if (!mission) return false;
  const session = ensureSession(state, mission.id);

  if (ds.curTapSentence) {
    session.explain.text = ds.curTapSentence;
    session.updatedAt = new Date().toISOString();
    saveCuriosityState(state);
    speak(ds.curTapSentence, { rate: ctx.prefs?.rate || 0.85 });
    ctx.rerender();
    return true;
  }
  if (ds.curRetry) {
    resetMissionSession(state, mission.id, session.supportChoice || "own");
    saveCuriosityState(state);
    ctx.rerender();
    return true;
  }
  if (ds.curSessionSupport) {
    const sup = ds.curSessionSupport !== "own";
    session.supportChoice = ds.curSessionSupport;
    if (sup) {
      session.supported = true;
      session.supports.frames = true;
      session.supports.bank = true;
    }
    saveCuriosityState(state);
    ctx.rerender();
    return true;
  }
  if (ds.curGo) {
    session.step = ds.curGo;
    saveCuriosityState(state);
    ctx.rerender();
    return true;
  }
  if (btn.hasAttribute("data-cur-play-audio")) {
    speak(mission.source.audioScript || "", { rate: ctx.prefs?.rate || 0.9 });
    return true;
  }
  if (btn.hasAttribute("data-cur-stop-audio")) {
    stopSpeech();
    return true;
  }
  if (btn.hasAttribute("data-cur-toggle-transcript")) {
    session.supports.transcript = !session.supports.transcript;
    saveCuriosityState(state);
    ctx.rerender();
    return true;
  }
  if (ds.curClue) {
    if (!session.inspectedClues.includes(ds.curClue)) session.inspectedClues.push(ds.curClue);
    saveCuriosityState(state);
    ctx.rerender();
    return true;
  }
  if (ds.curDecideOpt) {
    session.decide.choice = ds.curDecideOpt;
    saveCuriosityState(state);
    ctx.rerender();
    return true;
  }
  if (btn.hasAttribute("data-cur-decide-check")) {
    checkWithCoaching(mission.decide, session.decide, session.decide.choice);
    saveCuriosityState(state);
    ctx.rerender();
    return true;
  }
  if (ds.curPickItem) {
    session.build.selectedItem = session.build.selectedItem === ds.curPickItem ? "" : ds.curPickItem;
    saveCuriosityState(state);
    ctx.rerender();
    return true;
  }
  if (ds.curPlaceSlot && session.build.selectedItem) {
    session.build.slots[session.build.selectedItem] = ds.curPlaceSlot;
    session.build.selectedItem = "";
    saveCuriosityState(state);
    ctx.rerender();
    return true;
  }
  if (btn.hasAttribute("data-cur-build-check")) {
    checkWithCoaching(mission.build, session.build, session.build.slots);
    saveCuriosityState(state);
    ctx.rerender();
    return true;
  }
  if (ds.curMoreCoach) {
    const target = ds.curMoreCoach === "decide" ? session.decide : ds.curMoreCoach === "build" ? session.build : session.transfer;
    const res = requestMoreCoaching(target);
    if (res.usedSupport) {
      session.supported = true;
      session.supports.hint = true;
      if (res.level >= 3) session.supports.coach = true;
    }
    saveCuriosityState(state);
    ctx.rerender();
    return true;
  }
  if (ds.curSkipStep) {
    if (ds.curSkipStep === "decide") {
      session.decide.skipped = true;
      session.step = "build";
    } else if (ds.curSkipStep === "build") {
      session.build.skipped = true;
      session.step = "explain";
    } else if (ds.curSkipStep === "transfer") {
      session.transfer.skipped = true;
      session.step = "finish";
      recordCompletionOnce(state, mission, session);
    }
    saveCuriosityState(state);
    ctx.rerender();
    return true;
  }
  if (btn.hasAttribute("data-cur-toggle-scaffolds")) {
    const open = !(session.supports.frames || session.supports.bank);
    session.supports.frames = open;
    session.supports.bank = open;
    if (open) session.supported = true;
    saveCuriosityState(state);
    ctx.rerender();
    return true;
  }
  if (btn.hasAttribute("data-cur-mic-decline")) {
    session.explain.micStatus = "declined";
    saveCuriosityState(state);
    ctx.rerender();
    return true;
  }
  if (btn.hasAttribute("data-cur-mic-start")) {
    if (!rec.canRecord()) {
      session.explain.micStatus = "unsupported";
      saveCuriosityState(state);
      ctx.rerender();
      return true;
    }
    try {
      session.explain.micStatus = "recording";
      saveCuriosityState(state);
      await rec.start(`cur:${mission.id}`, {
        onStop: () => {
          const st = loadCuriosityState();
          const ses = ensureSession(st, mission.id);
          ses.explain.audioRecorded = true;
          ses.explain.micStatus = "recorded";
          saveCuriosityState(st);
          ctx.rerender();
        },
      });
      ctx.rerender();
    } catch {
      session.explain.micStatus = "denied";
      saveCuriosityState(state);
      ctx.rerender();
    }
    return true;
  }
  if (btn.hasAttribute("data-cur-mic-stop")) {
    await rec.stopActive?.();
    ctx.rerender();
    return true;
  }
  if (btn.hasAttribute("data-cur-mic-play")) {
    const takes = rec.takesFor(`cur:${mission.id}`);
    if (takes.length) playRecording(takes.at(-1).url);
    return true;
  }
  if (btn.hasAttribute("data-cur-explain-submit")) {
    const obs = observeOpenResponse(mission, session.explain.text, session.explain.checks);
    session.explain.feedbackShown = true;
    if (!session.explain.firstSubmitted) {
      session.explain.firstSubmitted = true;
      session.explain.firstText = session.explain.text;
      logLedger(mission, session, {
        domain: mission.primaryMode === "speak" ? "Speaking" : "Writing",
        kind: "first",
        extraM: {
          words: obs.words,
          link: obs.connectorsFound.length,
          cites: obs.evidenceFound.length,
          moves: { explanation: obs.words >= 4 ? 1 : 0, evidence: obs.evidenceFound.length ? 1 : 0 },
        },
      });
    }
    saveCuriosityState(state);
    ctx.rerender();
    return true;
  }
  if (btn.hasAttribute("data-cur-revise-save")) {
    const nextText = (session.revise.text || session.explain.text || "").trim();
    const changed = nextText.length > 0 && nextText !== (session.explain.firstText || "").trim();
    if (changed && !session.revise.revised) {
      session.revise.revised = true;
      const obs = observeOpenResponse(mission, nextText, session.explain.checks);
      logLedger(mission, session, {
        domain: mission.primaryMode === "speak" ? "Speaking" : "Writing",
        kind: "revision",
        extraM: {
          words: obs.words,
          link: obs.connectorsFound.length,
          cites: obs.evidenceFound.length,
        },
      });
    }
    session.step = "transfer";
    saveCuriosityState(state);
    ctx.rerender();
    return true;
  }
  if (ds.curTransferOpt) {
    session.transfer.choice = ds.curTransferOpt;
    saveCuriosityState(state);
    ctx.rerender();
    return true;
  }
  if (btn.hasAttribute("data-cur-transfer-check")) {
    const res = checkWithCoaching(mission.transfer, session.transfer, session.transfer.choice);
    if (session.transfer.tries === 1) {
      logLedger(mission, session, {
        domain: mission.domains[0] || "Reading",
        kind: "transfer",
        extraM: {
          questions: [{ skill: mission.skillId, ok: res.ok }],
        },
      });
    }
    saveCuriosityState(state);
    ctx.rerender();
    return true;
  }
  if (btn.hasAttribute("data-cur-finish")) {
    session.step = "finish";
    recordCompletionOnce(state, mission, session);
    saveCuriosityState(state);
    ctx.rerender();
    return true;
  }
  if (btn.hasAttribute("data-cur-finish-no-review")) {
    announce(I.S("Finished without review.", "Terminado sin repaso."));
    ctx.navigate(`${ROOT}?grades=${encodeURIComponent(ctx.band)}`);
    return true;
  }

  return false;
}
