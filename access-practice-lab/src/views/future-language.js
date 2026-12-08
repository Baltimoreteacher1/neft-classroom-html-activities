// Future Language Lab — Flagship Language-to-Action Learning Environment (/access-practice-lab/future-language)
// All 6 flagship systems tailored across K, Grade 1, Grades 2–3, Grades 3–5, and Grades 6–8:
//   1. Living Language Worlds       4. Voice-to-Meaning Laboratory
//   2. Language-Powered Simulations 5. Language Director Studio
//   3. Intelligent Character Encounters 6. Future Problem-Solving Council
// Centerpiece: Language-to-Action Engine — student words visibly transform worlds, test models,
// shift character decisions, direct storyboards, and persuade stakeholders.

import { BAND_INFO, normalizeBand } from "../bands.js";
import { crumbsHTML } from "../components.js";
import { i18nFor } from "../i18n.js";
import * as rec from "../recorder.js";
import { playRecording, speak, stop as stopSpeech } from "../speech.js";
import { BASE, announce, ensureStylesheet, html, icon } from "../util.js";
import { evaluateResponse, evaluateTransfer, runSimulationModel } from "../future-language/action-engine.js";
import { ALL_MISSIONS, missionById, missionsForBand, systemMeta } from "../future-language/catalog.js";
import { renderCharacterSVG, renderEngineSVG, renderSimulationSVG, renderStoryboardSVG, renderWorldSVG } from "../future-language/illustrations.js";
import { BAND_PROFILE, GRADE_BANDS, KEY_LANGUAGE_USES, SYSTEMS } from "../future-language/schema.js";
import {
  buildLearnerProfile,
  loadFutureState,
  recommendNextMission,
  recommendedSupportTier,
  recordEvidence,
  saveDraft,
  saveFutureState,
} from "../future-language/state.js";
import { workspaceHTML } from "../future-language/workspace.js";
import { simulateWorld } from "../future-language/world-sim.js";
import { simStageHTML } from "../future-language/world-stage.js";
import { speakAsCharacter, startPartnerRive } from "../future-language/partner-rive.js";
import { engineValues, labProgress } from "../future-language/engine-progress.js";
import { startEngineRive } from "../future-language/engine-rive.js";
import { startWetlandRive } from "../future-language/wetland-rive.js";

// Ephemeral in-memory UI state per mounted session (persisted drafts live in localStorage via state.js)
const ui = {
  tab: "explore", // "explore" | "mission" | "passport"
  systemFilter: "all",
  activeMissionId: "",
  activeVocab: "",
  discoveredClues: {}, // missionId -> string[]
  simVars: {}, // missionId -> { [varId]: number }
  simPredicted: {}, // missionId -> boolean
  directorSetting: {}, // missionId -> string
  directorMood: {}, // missionId -> string
  directorBeats: {}, // missionId -> [string, string, string]
  councilChoice: {}, // missionId -> string
  councilTwistShown: {}, // missionId -> boolean
  lastEval: {}, // missionId -> evalResult
  prevEval: {}, // missionId -> evalResult
  attemptCount: {}, // missionId -> number
  transferResult: {}, // missionId -> evalTransfer
  modality: {}, // missionId -> "written" | "spoken"
  recordingMission: "",
  supportTierOverride: {}, // missionId -> 1 | 2 | 3
  tierLinkApplied: "", // "<missionId>:<tier>" of the ?tier= link already applied
  copyStatus: "",
  worldChoice: {}, // missionId -> option/claim id chosen in a world-simulation mission
  simAnimate: {}, // missionId -> true only for the render right after a submitted draft
};

// The site's calm-motion setting (lp/assets/a11y-profile.js) or the OS setting: worlds change state without moving.
function reducedMotion() {
  if (typeof document !== "undefined" && document.documentElement.dataset.a11yMotion === "reduce") return true;
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const EXHIBITS = [
  {
    id: "many-ways",
    icon: "language",
    en: ["One idea, many ways in", "Students meet a shared idea through worlds, simulations, audio, models, and text—then choose how to communicate understanding."],
    es: ["Una idea, muchas formas de entrar", "Los estudiantes conocen una idea con mundos, simulaciones, audio y texto."],
  },
  {
    id: "right-support",
    icon: "growth",
    en: ["Support that fades with growth", "Sentence frames, bilingual bridges, and cues adjust automatically as students demonstrate independence."],
    es: ["Apoyos que evolucionan", "Los marcos, puentes bilingües y pistas se ajustan a medida que crece la independencia."],
  },
  {
    id: "real-audience",
    icon: "families",
    en: ["Language that changes the world", "When students explain, clarify, or argue, the environment, simulation, or character responds to their meaning."],
    es: ["Lenguaje que transforma el mundo", "Al explicar, aclarar o argumentar, el entorno y los personajes responden al significado."],
  },
  {
    id: "learner-authorship",
    icon: "writing",
    en: ["Revision and independent transfer", "Every mission pairs dual-axis feedback (content + language) with revision and an unfamiliar transfer scenario."],
    es: ["Revisión y transferencia independiente", "Cada misión combina retroalimentación de contenido y lenguaje con revisión y transferencia."],
  },
];

function currentBand(ctx) {
  return normalizeBand(ctx.band) || "3-5";
}

function getSimVars(mission, savedDraft) {
  if (!ui.simVars[mission.id]) {
    const base = {};
    for (const c of mission.controls || []) base[c.id] = c.defaultVal;
    ui.simVars[mission.id] = { ...base, ...(savedDraft?.simVars || {}) };
  }
  return ui.simVars[mission.id];
}

function getBeats(mission, savedDraft) {
  if (!ui.directorBeats[mission.id]) {
    ui.directorBeats[mission.id] = savedDraft?.beats?.length === 3 ? [...savedDraft.beats] : [...(mission.starterBeats || ["", "", ""])];
  }
  return ui.directorBeats[mission.id];
}

function bandPickerHTML(I, band) {
  return html`<nav class="fl-band-bar" aria-label="${I.S("Choose grade band", "Elige el grupo de grados")}">
    <span class="fl-band-label">${I.T("Grade band:", "Grados:")}</span>
    <div class="fl-band-pills">
      ${GRADE_BANDS.map((b) => {
        const info = BAND_PROFILE[b];
        const picker = BAND_INFO[b]?.picker || b;
        const active = b === band;
        return html`<a
          class="fl-band-pill${active ? " is-active" : ""}"
          href="${BASE}/future-language?grades=${picker}"
          data-fl-band="${b}"
          aria-current="${active ? "page" : "false"}"
        >${I.T(info.labelEn, info.labelEs)}</a>`;
      })}
    </div>
  </nav>`;
}

function exploreViewHTML(I, band, state) {
  const bandMissions = missionsForBand(band);
  const profile = BAND_PROFILE[band] || BAND_PROFILE["3-5"];
  const recNext = recommendNextMission(state, band, ALL_MISSIONS);
  const doneIds = new Set(state.evidence.filter((e) => e.transferred).map((e) => e.missionId));
  const visibleSystems = ui.systemFilter === "all" ? SYSTEMS : SYSTEMS.filter((s) => s.id === ui.systemFilter);

  return html`<div class="fl-explore">
    <section class="fl-start" aria-labelledby="flStartTitle">
      <header class="fl-section-head">
        <h2 id="flStartTitle">${I.T("Start here", "Empieza aquí")}</h2>
        <p>${I.T("Pick one way in. Your work saves on this device.", "Elige una forma de entrar. Tu trabajo se guarda en este dispositivo.")}</p>
      </header>
      <div class="fl-start-grid">
    ${
      recNext
        ? html`<section class="fl-next-card" aria-labelledby="flNextTitle">
            <div class="fl-next-copy">
              <p class="fl-kicker">${icon("road")} ${I.T("Recommended Next · Adaptive Path", "Siguiente paso recomendado")}</p>
              <h2 id="flNextTitle">${I.T(recNext.mission.title.en, recNext.mission.title.es)}</h2>
              <p class="fl-next-reason">${I.T(recNext.reasonEn, recNext.reasonEs)}</p>
              <p class="fl-meta-row">
                <span class="fl-tag">${I.T(systemMeta(recNext.mission.system).en, systemMeta(recNext.mission.system).es)}</span>
                <span class="fl-tag fl-tag--klu">${recNext.mission.keyLanguageUse}</span>
                <span class="fl-tag fl-tag--wida">${recNext.mission.widaStandard}</span>
              </p>
            </div>
            <button type="button" class="fl-primary-btn" data-fl-open="${recNext.mission.id}">
              ${I.T("Launch Experience", "Iniciar experiencia")} ${icon("arrow-right")}
            </button>
          </section>`
        : ""
    }

    <section class="fl-museum-card" aria-labelledby="flMuseumTitle">
      <img src="${BASE}/pictures/museum/observatory.svg" width="960" height="640" loading="lazy" alt="" />
      <div class="fl-museum-copy">
        <p class="fl-kicker">${I.T("A second way to begin", "Otra forma de empezar")}</p>
        <h2 id="flMuseumTitle">${I.T("Visit the Language Museum", "Visita el Museo del Lenguaje")}</h2>
        <p>${I.T("Explore four short rooms for clues, sentence building, listening, and word parts. Choose a room when you arrive; your notebook saves on this device.", "Explora cuatro salas breves: pistas, oraciones, escucha y partes de palabras. Elige una al llegar; tu cuaderno se guarda en este dispositivo.")}</p>
        <a class="fl-primary-btn" href="${BASE}/museum?grades=${BAND_INFO[band]?.picker || band}">${I.T("Choose a museum room", "Elegir una sala")}${icon("arrow-right")}</a>
      </div>
    </section>
      </div>
    </section>

    <section class="fl-browse" aria-labelledby="flBrowseTitle">
      <header class="fl-section-head">
        <h2 id="flBrowseTitle">${I.T("Choose a lab", "Elige un laboratorio")}</h2>
        <p>${I.T(`${bandMissions.length} experiences in 6 labs for ${profile.labelEn}. Each lab practices language in a different way.`, `${bandMissions.length} experiencias en 6 laboratorios para ${profile.labelEs}. Cada laboratorio practica el lenguaje de una forma distinta.`)}</p>
      </header>
      <nav class="fl-lab-index" aria-label="${I.S("Jump to a lab", "Ir a un laboratorio")}">
        ${SYSTEMS.map((s) => {
          const n = bandMissions.filter((m) => m.system === s.id).length;
          return html`<a class="fl-lab-chip fl-tone--${s.tone}" href="#sys-${s.id}" data-fl-lab-jump="${s.id}"><span aria-hidden="true">${icon(s.icon)}</span><span>${I.T(s.en, s.es)}</span><small>${I.T(`${n} experiences`, `${n} experiencias`)}</small></a>`;
        })}
      </nav>
      <div class="fl-browse-tools">
        <label for="flLabFilter">${I.T("Show", "Mostrar")}</label>
        <select id="flLabFilter" class="fl-lab-select" data-fl-filter-select>
          <option value="all"${ui.systemFilter === "all" ? " selected" : ""}>${I.T(`All 6 labs · ${bandMissions.length} experiences`, `Los 6 laboratorios · ${bandMissions.length} experiencias`)}</option>
          ${SYSTEMS.map((s) => html`<option value="${s.id}"${ui.systemFilter === s.id ? " selected" : ""}>${I.T(s.en, s.es)}</option>`)}
        </select>
      </div>
    </section>

    ${
      profile.audioFirst
        ? html`<aside class="fl-early-banner">
            ${icon("volume")}
            <div>
              <strong>${I.T(`${profile.labelEn} Listen-First Mode Active`, `Modo con audio activo para ${profile.labelEs}`)}</strong>
              <p>${I.T(profile.descriptionEn, profile.descriptionEs)}</p>
            </div>
          </aside>`
        : ""
    }

    <div class="fl-systems-grid">
      ${visibleSystems.map((sys) => {
        const list = bandMissions.filter((m) => m.system === sys.id);
        return html`<section class="fl-system-block fl-tone--${sys.tone}" aria-labelledby="sys-${sys.id}">
          <header class="fl-system-head">
            <span class="fl-sys-icon" aria-hidden="true">${icon(sys.icon)}</span>
            <div>
              <p class="fl-mech-pill">${I.T(sys.mechanismEn, sys.mechanismEs)}</p>
              <h2 id="sys-${sys.id}">${I.T(sys.en, sys.es)}</h2>
              <p>${I.T(sys.taglineEn, sys.taglineEs)}</p>
            </div>
          </header>
          <div class="fl-mission-cards">
            ${list.map((m) => {
              const isDone = doneIds.has(m.id);
              const hasDraft = Boolean(state.activeDrafts[m.id]?.draft);
              return html`<article class="fl-mission-card${isDone ? " is-done" : ""}">
                <div class="fl-mc-top">
                  <span class="fl-tag fl-tag--klu">${m.keyLanguageUse}</span>
                  <span class="fl-mc-status">${isDone ? I.T("Completed + Transferred", "Completado") : hasDraft ? I.T("In progress", "En progreso") : ""}</span>
                </div>
                <h3>${I.T(m.title.en, m.title.es)}</h3>
                <p class="fl-mc-do"><strong>${I.T("What you do:", "Qué haces:")}</strong> ${I.T(m.purpose.en, m.purpose.es)}</p>
                <p class="fl-mc-level"><span>${I.T("Level:", "Nivel:")}</span> ${I.T(m.widaCluster, m.widaCluster)} · <span class="fl-wida-code">${m.widaStandard}</span></p>
                <button type="button" class="fl-open-btn" data-fl-open="${m.id}" aria-label="${isDone ? I.S("Revisit", "Revisar") : hasDraft ? I.S("Continue", "Continuar") : I.S("Start", "Empezar")}: ${I.S(m.title.en, m.title.es)}">
                  ${isDone ? I.T("Revisit", "Revisar") : hasDraft ? I.T("Continue", "Continuar") : I.T("Start", "Empezar")} <span aria-hidden="true">→</span>
                </button>
              </article>`;
            })}
          </div>
        </section>`;
      })}
    </div>

    <details class="fl-educator-fold">
      <summary>${I.T("Educator Guide & Research Foundations (WIDA 2020 · UDL 3.0 · WCAG 2.2 AA)", "Guía docente y fundamentos de investigación")}</summary>
      <div class="fl-exhibits">
        ${EXHIBITS.map(
          (ex, i) => html`<article class="fl-exhibit">
            <div class="fl-exhibit-number" aria-hidden="true">0${i + 1}</div>
            <div class="fl-exhibit-icon" aria-hidden="true">${icon(ex.icon)}</div>
            <h3>${I.T(ex.en[0], ex.es[0])}</h3>
            <p>${I.T(ex.en[1], ex.es[1])}</p>
          </article>`,
        )}
      </div>
      <p class="fl-privacy-note">
        ${I.T(
          "Local-first privacy: All drafts, voice recordings, and Language Passport entries stay strictly in this browser. Nothing is uploaded, no accounts are required, and Future Language Lab never claims to generate an official WIDA ACCESS score.",
          "Privacidad local: Todos los borradores, grabaciones y el Pasaporte se quedan en este navegador. No se sube nada ni se requieren cuentas.",
        )}
      </p>
    </details>
  </div>`;
}

function stageForMissionHTML(mission, I, savedDraft, evalRes) {
  const triggered = evalRes?.actions?.triggeredActions?.map((a) => a.id) || [];

  // 0. WORLD SIMULATIONS (any system): the student's words run through mission.interaction (world-sim.js)
  if (mission.interaction) {
    const animate = Boolean(ui.simAnimate[mission.id]) && !reducedMotion();
    ui.simAnimate[mission.id] = false;
    return simStageHTML(mission, {
      I,
      evalRes,
      choice: ui.worldChoice[mission.id] ?? savedDraft?.worldChoice ?? "",
      animate,
      discovered: ui.discoveredClues[mission.id] || [],
    });
  }

  // 1. LIVING LANGUAGE WORLDS
  if (mission.system === "worlds") {
    const discovered = ui.discoveredClues[mission.id] || [];
    const activeClue = (mission.hotspots || []).find((h) => h.id === discovered[discovered.length - 1]);
    return html`<div class="fl-stage-card">
      <div class="fl-stage-visual">${renderWorldSVG(mission.sceneId, triggered, discovered)}</div>
      <div class="fl-hotspots" role="group" aria-label="${I.S("Explore world clues", "Explora pistas del mundo")}">
        <p class="fl-stage-hint">${I.T("Step 1 — Inspect the world clues (keyboard or click), then use language below to transform the scene:", "Paso 1 — Explora las pistas del mundo y luego usa el lenguaje para transformar la escena:")}</p>
        <div class="fl-hotspot-row">
          ${(mission.hotspots || []).map((h) => {
            const seen = discovered.includes(h.id);
            return html`<button type="button" class="fl-hotspot-btn${seen ? " is-seen" : ""}" data-fl-clue="${h.id}">
              ${seen ? "✓ " : "◎ "}${I.T(h.labelEn, h.labelEs)}
            </button>`;
          })}
        </div>
        ${
          activeClue
            ? html`<div class="fl-clue-callout" aria-live="polite">
                <strong>${I.T(activeClue.labelEn, activeClue.labelEs)}:</strong> ${I.T(activeClue.clueEn, activeClue.clueEs)}
                <button type="button" class="fl-mini-btn" data-fl-speak="${activeClue.clueEn}">${icon("volume")} ${I.T("Listen", "Oír")}</button>
              </div>`
            : ""
        }
      </div>
      ${
        mission.character
          ? html`<div class="fl-char-strip">
              ${renderCharacterSVG(mission.character.name, evalRes?.characterMood || "curious", mission.character.accent)}
              <div class="fl-char-bubble">
                <strong>${mission.character.name} · ${I.T(mission.character.roleEn, mission.character.roleEs)}</strong>
                <p>${
                  evalRes?.worldState === "resolved"
                    ? I.T("Your explanation gave us everything we needed—look how the world responded!", "¡Tu explicación nos dio todo lo necesario; mira cómo respondió el mundo!")
                    : evalRes?.nextMoves?.[0]
                      ? I.T(evalRes.nextMoves[0].en, evalRes.nextMoves[0].es)
                      : I.T(mission.purpose.en, mission.purpose.es)
                }</p>
              </div>
            </div>`
          : ""
      }
    </div>`;
  }

  // 2. LANGUAGE-POWERED SIMULATIONS
  if (mission.system === "simulations") {
    const vars = getSimVars(mission, savedDraft);
    const out = runSimulationModel(mission.modelId, vars);
    return html`<div class="fl-stage-card">
      <div class="fl-stage-visual">${renderSimulationSVG(mission.modelId, vars, out, triggered)}</div>
      <div class="fl-sim-readout" aria-live="polite">
        <strong>${I.T("Live Model Readout:", "Lectura en vivo del modelo:")}</strong> ${I.T(out.readoutEn, out.readoutEs)}
      </div>
      <div class="fl-sim-controls">
        ${(mission.controls || []).map(
          (c) => html`<label class="fl-slider-field">
            <span><strong>${I.T(c.labelEn, c.labelEs)}:</strong> <output data-fl-out="${c.id}">${vars[c.id]}</output></span>
            <input type="range" min="${c.min}" max="${c.max}" step="${c.step}" value="${vars[c.id]}" data-fl-slider="${c.id}" />
          </label>`,
        )}
      </div>
      ${
        mission.predictionPrompt
          ? html`<p class="fl-sim-predict"><strong>${I.T("Investigate & Predict:", "Investiga y predice:")}</strong> ${I.T(mission.predictionPrompt.en, mission.predictionPrompt.es)}</p>`
          : ""
      }
    </div>`;
  }

  // 3. INTELLIGENT CHARACTER ENCOUNTERS
  if (mission.system === "encounters") {
    const c = mission.character;
    const mood = evalRes?.characterMood || "curious";
    const resolved = evalRes?.worldState === "resolved";
    const partial = evalRes?.worldState === "partial";
    const replyEn = resolved ? c.resolvedEn : partial ? c.followUpEn : c.openingEn;
    const replyEs = resolved ? c.resolvedEs : partial ? c.followUpEs : c.openingEs;
    const decisionBadge = resolved
      ? I.T("Decision Changed!", "¡Decisión cambiada!")
      : partial
        ? I.T("Listening — Needs 1 More Detail", "Escuchando — falta 1 detalle")
        : I.T("Original Plan (Unchanged)", "Plan original (sin cambios)");
    return html`<div class="fl-stage-card fl-encounter-stage">
      <div class="fl-encounter-top">
        ${renderCharacterSVG(c.name, mood, c.accent)}
        <div class="fl-encounter-meta">
          <span class="fl-decision-pill${resolved ? " is-changed" : ""}">${decisionBadge}</span>
          <h3>${c.name} · ${I.T(c.roleEn, c.roleEs)}</h3>
          <blockquote class="fl-dialogue-bubble" aria-live="polite">
            <p>${I.T(replyEn, replyEs)}</p>
            <button type="button" class="fl-mini-btn" data-fl-speak="${replyEn}">${icon("volume")} ${I.T("Hear character", "Escuchar personaje")}</button>
          </blockquote>
        </div>
      </div>
    </div>`;
  }

  // 4. VOICE-TO-MEANING LABORATORY
  if (mission.system === "voice") {
    const concepts = mission.rubric.contentConcepts;
    return html`<div class="fl-stage-card">
      <div class="fl-voice-models">
        <p class="fl-stage-hint">${I.T("Step 1 — Listen to two different strong models (there is no single 'perfect' answer):", "Paso 1 — Escucha dos modelos distintos:")}</p>
        <div class="fl-model-grid">
          ${(mission.models || []).map(
            (mod) => html`<article class="fl-model-card">
              <div class="fl-model-head">
                <strong>${I.T(mod.labelEn, mod.labelEs)}</strong>
                <button type="button" class="fl-mini-btn" data-fl-speak="${mod.text}">${icon("volume")} ${I.T("Listen", "Escuchar")}</button>
              </div>
              <p>${mod.text}</p>
            </article>`,
          )}
        </div>
      </div>
      <div class="fl-meaning-radar" aria-live="polite">
        <strong>${I.T("Meaning Coverage Meter (clarity & completeness — accents are never penalized):", "Medidor de significado (claridad y precisión — nunca se penalizan acentos):")}</strong>
        <div class="fl-radar-pills">
          ${concepts.map((con) => {
            const hit = triggered.includes(con.id);
            return html`<span class="fl-radar-pill${hit ? " is-hit" : ""}">${hit ? "✓ " : "○ "}${I.T(con.label.en, con.label.es)}</span>`;
          })}
        </div>
      </div>
    </div>`;
  }

  // 5. LANGUAGE DIRECTOR STUDIO
  if (mission.system === "director") {
    const setting = ui.directorSetting[mission.id] || mission.settings?.[0] || "Stage";
    const mood = ui.directorMood[mission.id] || mission.moods?.[0] || "bright";
    const beats = getBeats(mission, savedDraft);
    return html`<div class="fl-stage-card">
      <div class="fl-stage-visual">${renderStoryboardSVG(setting, beats, mood)}</div>
      <div class="fl-director-bar">
        <label>${I.T("Setting:", "Escenario:")}
          <select data-fl-dir-setting>
            ${(mission.settings || []).map((s) => html`<option value="${s}" ${s === setting ? "selected" : ""}>${s}</option>`)}
          </select>
        </label>
        <label>${I.T("Mood:", "Ambiente:")}
          <select data-fl-dir-mood>
            ${(mission.moods || []).map((m) => html`<option value="${m}" ${m === mood ? "selected" : ""}>${m}</option>`)}
          </select>
        </label>
        <button type="button" class="fl-mini-btn" data-fl-narrate-story>${icon("volume")} ${I.T("Narrate My Story", "Narrar mi historia")}</button>
      </div>
      <p class="fl-twr-banner"><strong>${I.T(mission.twrFocus.en, mission.twrFocus.es)}</strong></p>
      <div class="fl-beats-list">
        ${beats.map(
          (b, idx) => html`<div class="fl-beat-row">
            <div class="fl-beat-head">
              <strong>${I.T(`Beat ${idx + 1}`, `Escena ${idx + 1}`)}</strong>
              <div class="fl-beat-move">
                <button type="button" class="fl-mini-btn" data-fl-beat-move="${idx}:-1" ${idx === 0 ? "disabled" : ""} aria-label="${I.S(`Move beat ${idx + 1} up`, `Subir escena ${idx + 1}`)}">↑</button>
                <button type="button" class="fl-mini-btn" data-fl-beat-move="${idx}:1" ${idx === 2 ? "disabled" : ""} aria-label="${I.S(`Move beat ${idx + 1} down`, `Bajar escena ${idx + 1}`)}">↓</button>
              </div>
            </div>
            <textarea class="fl-beat-input" rows="2" data-fl-beat="${idx}" aria-label="${I.S(`Story beat ${idx + 1}`, `Escena ${idx + 1}`)}">${b}</textarea>
          </div>`,
        )}
      </div>
    </div>`;
  }

  // 6. FUTURE PROBLEM-SOLVING COUNCIL
  const choice = ui.councilChoice[mission.id] || mission.options?.[0]?.id || "";
  const twistOpen = Boolean(ui.councilTwistShown[mission.id]);
  const draftLower = String(savedDraft?.draft || "").toLowerCase();
  return html`<div class="fl-stage-card">
    <p class="fl-stage-hint">${I.T("Multiple defensible solutions exist. Weigh the options and stakeholders, defend your choice, then adapt when new evidence arrives:", "Existen varias soluciones válidas. Evalúa las opciones, defiende tu postura y ajústala ante nuevos datos:")}</p>
    <div class="fl-council-options" role="radiogroup" aria-label="${I.S("Council proposals", "Propuestas del consejo")}">
      ${(mission.options || []).map(
        (opt) => html`<button type="button" class="fl-option-card${choice === opt.id ? " is-selected" : ""}" data-fl-council-opt="${opt.id}" aria-pressed="${choice === opt.id ? "true" : "false"}">
          <strong>${I.T(opt.labelEn, opt.labelEs)}</strong>
          <span>${I.T(opt.detailEn, opt.detailEs)}</span>
        </button>`,
      )}
    </div>
    <div class="fl-stakeholders">
      ${(mission.stakeholders || []).map((st) => {
        const addressed = st.keywords.some((kw) => draftLower.includes(kw.toLowerCase()));
        return html`<div class="fl-stakeholder-card${addressed ? " is-persuaded" : ""}">
          <div class="fl-st-head">
            <strong>${st.name}</strong>
            <span class="fl-st-meter">${addressed ? I.T("Persuaded ✓", "Convencido ✓") : I.T("Waiting for evidence", "Esperando evidencia")}</span>
          </div>
          <p>${I.T(st.concernEn, st.concernEs)}</p>
        </div>`;
      })}
    </div>
    <div class="fl-twist-box">
      ${
        twistOpen
          ? html`<div class="fl-twist-alert" role="status">
              <strong>${I.T("New Evidence Twist:", "Nueva evidencia:")}</strong> ${I.T(mission.twistEvidence.en, mission.twistEvidence.es)}
            </div>`
          : html`<button type="button" class="fl-secondary-btn" data-fl-show-twist>${I.T("Reveal New Evidence Twist & Revise Plan", "Revelar nueva evidencia y revisar plan")}</button>`
      }
    </div>
  </div>`;
}

function feedbackPanelHTML(I, evalRes, mission) {
  if (!evalRes) return "";
  return html`<section class="fl-feedback fl-fb--${evalRes.status}" aria-live="polite" aria-labelledby="flFbTitle">
    <div class="fl-fb-head">
      <h3 id="flFbTitle">${I.T("Dual-Axis Feedback (Content & Language Evaluated Separately)", "Retroalimentación dual (Contenido y Lenguaje por separado)")}</h3>
      <div class="fl-fb-meters">
        <span class="fl-meter"><strong>${I.T("Content Reasoning:", "Razonamiento:")}</strong> ${evalRes.contentScore}%</span>
        <span class="fl-meter"><strong>${I.T("Language Evidence:", "Lenguaje:")}</strong> ${evalRes.languageScore}%</span>
      </div>
    </div>
    ${
      evalRes.strengths.length
        ? html`<ul class="fl-fb-list fl-fb-strengths">${evalRes.strengths.map((s) => html`<li>✓ ${I.T(s.en, s.es)}</li>`)}</ul>`
        : ""
    }
    ${
      evalRes.nextMoves.length
        ? html`<div class="fl-fb-next">
            <strong>${I.T("Next improvement to revise:", "Siguiente mejora para revisar:")}</strong>
            <ul class="fl-fb-list">${evalRes.nextMoves.map((m) => html`<li>→ ${I.T(m.en, m.es)}</li>`)}</ul>
          </div>`
        : html`<p class="fl-fb-ready"><strong>${I.T("Strong communication! Try the unfamiliar Transfer Task below to lock this skill into your Language Passport.", "¡Excelente comunicación! Completa la tarea de transferencia abajo para guardarla en tu Pasaporte.")}</strong></p>`
    }
    ${
      evalRes.readyForTransfer
        ? html`<div class="fl-transfer-box">
            <h4>${icon("growth")} ${I.T("Independent Transfer Task (New Unfamiliar Context)", "Tarea de transferencia independiente (nuevo contexto)")}</h4>
            <p>${I.T(mission.transferTask.prompt.en, mission.transferTask.prompt.es)}</p>
            <label class="visually-hidden" for="flTransferInput">${I.S("Your transfer response", "Tu respuesta de transferencia")}</label>
            <textarea id="flTransferInput" class="fl-textarea" rows="3" data-fl-transfer-input placeholder="${I.S("Apply your language skill to this new situation...", "Aplica lo aprendido a esta nueva situación...")}">${ui.transferDraft || ""}</textarea>
            <div class="fl-action-row">
              <button type="button" class="fl-primary-btn" data-fl-submit-transfer>${I.T("Complete Transfer & Save to Passport", "Completar transferencia y guardar en Pasaporte")}</button>
            </div>
            ${
              ui.transferResult[mission.id]
                ? html`<p class="fl-transfer-msg${ui.transferResult[mission.id].passed ? " is-pass" : ""}" role="status">
                    ${I.T(ui.transferResult[mission.id].feedback.en, ui.transferResult[mission.id].feedback.es)}
                  </p>`
                : ""
            }
          </div>`
        : ""
    }
  </section>`;
}

function activeMissionViewHTML(I, mission, state) {
  const sys = systemMeta(mission.system);
  const savedDraft = state.activeDrafts[mission.id] || {};
  const evalRes = ui.lastEval[mission.id] || null;
  const supportTier = ui.supportTierOverride[mission.id] || savedDraft.supportTier || recommendedSupportTier(state, mission.gradeBand, mission.keyLanguageUse);
  const modality = ui.modality[mission.id] || "written";
  const recKey = `fl-${mission.id}`;
  const takes = rec.takesFor(recKey);

  return html`<article class="fl-mission-shell" aria-labelledby="flMissionTitle">
    <div class="fl-mission-nav">
      <button type="button" class="fl-back-btn" data-fl-tab="explore">← ${I.T("All Future Language Labs", "Todos los laboratorios")}</button>
      <div class="fl-mission-badges">
        <span class="fl-tag">${I.T(sys.en, sys.es)}</span>
        <span class="fl-tag fl-tag--klu">${mission.keyLanguageUse}</span>
        <span class="fl-tag fl-tag--wida">${mission.widaStandard}</span>
      </div>
    </div>

    <header class="fl-mission-header">
      <div class="fl-mission-head-top">
        <div>
          <p class="fl-kicker">${I.T(sys.en, sys.es)} · ${mission.keyLanguageUse}</p>
          <h2 id="flMissionTitle">${I.T(mission.title.en, mission.title.es)}</h2>
        </div>
        <button type="button" class="fl-mini-btn fl-listen-btn" data-fl-speak="${mission.title.en}. ${mission.intro.en}">${icon("volume")} ${I.T("Read aloud", "Escuchar")}</button>
      </div>
      <p class="fl-mission-intro">${I.T(mission.intro.en, mission.intro.es)}</p>
      <details class="fl-teacher-meta">
        <summary>${I.T("Teacher & WIDA Alignment", "Alineación docente y WIDA")} · ${mission.widaStandard}</summary>
        <div class="fl-obj-row">
          <p><strong>${I.T("Content Goal:", "Meta de contenido:")}</strong> ${I.T(mission.contentObjective.en, mission.contentObjective.es)}</p>
          <p><strong>${I.T("Language Goal:", "Meta de lenguaje:")}</strong> ${I.T(mission.languageObjective.en, mission.languageObjective.es)}</p>
        </div>
      </details>
    </header>

    <div class="fl-mission-layout">
      <div class="fl-mission-main">
        ${stageForMissionHTML(mission, I, savedDraft, evalRes)}

        <section class="fl-response-box" aria-labelledby="flRespTitle">
          <div class="fl-resp-head">
            <h3 id="flRespTitle">${
              mission.system === "director"
                ? I.T("Your Combined Story Script", "Tu guion de historia")
                : I.T("Your Turn: Write or Speak Your Plan", "Tu turno: escribe o di tu plan")
            }</h3>
            <span class="fl-attempt-pill">${I.T(`Draft ${(ui.attemptCount[mission.id] || 0) + 1}`, `Borrador ${(ui.attemptCount[mission.id] || 0) + 1}`)}</span>
          </div>
          <label class="visually-hidden" for="flMainInput">${I.S("Write or revise your response", "Escribe o revisa tu respuesta")}</label>
          <textarea
            id="flMainInput"
            class="fl-textarea"
            rows="4"
            data-fl-draft
            placeholder="${I.S("Type your ideas here—or tap words from the Language Workspace on the right...", "Escribe tus ideas aquí o toca palabras del Espacio de Lenguaje...")}"
          >${savedDraft.draft || ""}</textarea>
          <div class="fl-action-row">
            <button type="button" class="fl-primary-btn" data-fl-evaluate>
              ${evalRes ? I.T("Revise & Watch It Update", "Revisar y actualizar") : I.T("Test My Idea", "Probar mi idea")}
            </button>
            <button type="button" class="fl-secondary-btn" data-fl-clear-draft>${I.T("Clear draft", "Limpiar")}</button>
          </div>
        </section>

        ${feedbackPanelHTML(I, evalRes, mission)}
      </div>

      ${workspaceHTML(mission, {
        I,
        supportTier,
        activeVocab: ui.activeVocab,
        brainstorm: savedDraft.brainstorm || "",
        canRecord: rec.canRecord(),
        isRecording: rec.isRecording(recKey),
        takes,
        modality,
      })}
    </div>
  </article>`;
}

function passportViewHTML(I, band, state) {
  const prof = buildLearnerProfile(state, band);
  const bInfo = BAND_PROFILE[band] || BAND_PROFILE["3-5"];
  return html`<section class="fl-passport" aria-labelledby="flPassTitle">
    <header class="fl-pass-head">
      <div>
        <p class="fl-kicker">${I.T("Private On-Device Portfolio", "Portafolio privado en este dispositivo")}</p>
        <h2 id="flPassTitle">${I.T(`Language Passport · ${bInfo.labelEn}`, `Pasaporte del Lenguaje · ${bInfo.labelEs}`)}</h2>
        <p>${I.T("Tracks real evidence of communication, revision, and transfer. Unassessed skills stay labeled 'Unassessed'—never weak—and this is not an official WIDA score.", "Registra evidencia real de comunicación, revisión y transferencia. No es un puntaje oficial de WIDA.")}</p>
      </div>
      <div class="fl-pass-stats">
        <div class="fl-stat"><strong>${prof.completedCount}</strong><span>${I.T("Transfers", "Transferencias")}</span></div>
        <div class="fl-stat"><strong>${prof.revisionCount}</strong><span>${I.T("Revisions", "Revisiones")}</span></div>
        <div class="fl-stat"><strong>${prof.modalities.spoken}</strong><span>${I.T("Spoken", "Orales")}</span></div>
        <div class="fl-stat"><strong>${prof.modalities.written}</strong><span>${I.T("Written", "Escritos")}</span></div>
      </div>
    </header>

    <div class="fl-klu-grid">
      ${KEY_LANGUAGE_USES.map((klu) => {
        const k = prof.byKlu[klu];
        return html`<article class="fl-klu-card is-${k.status}">
          <span class="fl-klu-status">${k.status === "unassessed" ? I.T("Unassessed", "Sin evaluar") : k.status === "independent" ? I.T("Independent", "Independiente") : I.T("Growing", "En crecimiento")}</span>
          <h3>${klu}</h3>
          <p>${
            k.count
              ? I.T(`${k.count} mission(s) · Content ${k.avgContent}% · Language ${k.avgLanguage}%`, `${k.count} misión(es) · Contenido ${k.avgContent}% · Lenguaje ${k.avgLanguage}%`)
              : I.T("Try a mission with this Key Language Use to gather evidence.", "Prueba una misión con esta función del lenguaje.")
          }</p>
        </article>`;
      })}
    </div>

    <div class="fl-pass-history">
      <h3>${I.T("Evidence & Revision Log", "Registro de evidencia y revisiones")}</h3>
      ${
        prof.recent.length
          ? html`<ul class="fl-evidence-items">
              ${prof.recent.map(
                (e) => html`<li class="fl-ev-row">
                  <div class="fl-ev-top">
                    <strong>${I.T(e.titleEn, e.titleEs)}</strong>
                    <span class="fl-tag">${e.klu}</span>
                    <span class="fl-tag">${e.modality === "spoken" ? I.T("Spoken", "Oral") : I.T("Written", "Escrito")}</span>
                    <span class="fl-tag">${I.T(`Support Tier ${e.supportTier}`, `Apoyo Nivel ${e.supportTier}`)}</span>
                  </div>
                  ${e.revisedDraft ? html`<p class="fl-ev-quote"><em>${I.T("Revised:", "Revisado:")}</em> “${e.revisedDraft}”</p>` : ""}
                  ${e.transferResponse ? html`<p class="fl-ev-quote"><em>${I.T("Transfer:", "Transferencia:")}</em> “${e.transferResponse}”</p>` : ""}
                </li>`,
              )}
            </ul>`
          : html`<p class="fl-empty-pass">${I.T("Complete any mission and its transfer task to record your first Language Passport artifact.", "Completa cualquier misión y su transferencia para guardar tu primer registro.")}</p>`
      }
    </div>
  </section>`;
}

// The Language-to-Action Engine: the learner's own progress through the six labs, drawn as a constellation
// (static SVG; rive/fl-engine in motion over it) and stated in words in the legend, whose entries also filter
// the labs below.
function engineHeroHTML(I, band, state) {
  const progress = labProgress(state, band, ALL_MISSIONS);
  const focus = ui.systemFilter;
  const values = JSON.stringify(engineValues(progress, focus));
  const summary =
    progress.doneTotal === 0
      ? I.T("Finish a mission and its lab lights up.", "Termina una misión y su laboratorio se enciende.")
      : I.T(
          `${progress.labsLit} of 6 labs lit · ${progress.doneTotal} of ${progress.missionTotal} missions finished`,
          `${progress.labsLit} de 6 laboratorios encendidos · ${progress.doneTotal} de ${progress.missionTotal} misiones terminadas`,
        );
  return html`<div class="fl-hero-art">
    <figure class="fl-engine" data-fl-engine="${values}">
      ${renderEngineSVG(progress, focus)}
    </figure>
    <div class="fl-engine-legend">
      <p class="fl-engine-summary"><strong>${I.T("Your language engine", "Tu motor del lenguaje")}</strong> ${summary}</p>
      <ul class="fl-engine-labs">
        ${progress.systems.map((p) => {
          const sys = systemMeta(p.id);
          const on = focus === p.id;
          return html`<li>
            <button type="button" class="fl-engine-chip fl-engine-chip--${p.id}${on ? " is-on" : ""}" aria-pressed="${on ? "true" : "false"}" data-fl-filter="${on ? "all" : p.id}">
              <span class="fl-engine-dot" aria-hidden="true"></span>
              <span class="fl-engine-name">${I.T(sys.en, sys.es)}</span>
              <span class="fl-engine-count">${I.T(`${p.done} of ${p.total} finished`, `${p.done} de ${p.total} terminadas`)}</span>
            </button>
          </li>`;
        })}
      </ul>
    </div>
  </div>`;
}

export async function render(ctx) {
  await ensureStylesheet("future-language.css");
  startPartnerRive();
  startEngineRive();
  startWetlandRive();
  const I = i18nFor(ctx);
  const band = currentBand(ctx);
  const state = loadFutureState();

  // Deep-link support: /future-language/<system>/<missionId> or ?tab=passport
  if (ctx.route?.missionId && missionById(ctx.route.missionId)) {
    ui.activeMissionId = ctx.route.missionId;
    ui.tab = "mission";
    // ?tier=1|2|3 (a teacher's link) sets the starting support once; the learner's own tier buttons still work.
    const tier = Number(ctx.route.tier);
    const tierKey = `${ctx.route.missionId}:${tier}`;
    if ([1, 2, 3].includes(tier) && ui.tierLinkApplied !== tierKey) {
      ui.tierLinkApplied = tierKey;
      ui.supportTierOverride[ctx.route.missionId] = tier;
    }
  } else if (ctx.route?.system && SYSTEMS.some((s) => s.id === ctx.route.system)) {
    ui.systemFilter = ctx.route.system;
    if (ui.tab !== "mission") ui.tab = "explore";
  } else if (ctx.route?.tab === "passport") {
    ui.tab = "passport";
  }

  const activeMission = ui.activeMissionId ? missionById(ui.activeMissionId) : null;
  if (ui.tab === "mission" && (!activeMission || activeMission.gradeBand !== band)) {
    ui.tab = "explore";
    ui.activeMissionId = "";
  }

  const bInfo = BAND_PROFILE[band] || BAND_PROFILE["3-5"];
  const inMission = ui.tab === "mission" && Boolean(activeMission);
  return {
    title: I.S(`Future Language Lab · ${bInfo.labelEn}`, `Laboratorio de Lenguaje del Futuro · ${bInfo.labelEs}`),
    html: html`${crumbsHTML([
      [I.S("Lab", "Laboratorio"), `${BASE}/?grades=${BAND_INFO[band]?.picker || band}`],
      [I.S("Future Language Lab", "Laboratorio de Lenguaje del Futuro"), null],
    ])}
    <div class="fl-page${inMission ? " is-mission" : ""}" data-fl-root data-fl-band="${band}">
      ${
        inMission
          ? html`<header class="fl-studio-bar">
              <div class="fl-studio-left">
                <span class="fl-studio-badge">${icon("worlds")} ${I.T("Future Language Lab", "Laboratorio del Futuro")}</span>
                <span class="fl-studio-band">${I.T(bInfo.labelEn, bInfo.labelEs)}</span>
              </div>
              <div class="fl-tabs fl-tabs--light" role="tablist" aria-label="${I.S("Future Language sections", "Secciones del laboratorio")}">
                <button type="button" role="tab" class="fl-tab" aria-selected="false" data-fl-tab="explore">${I.T("All 6 Labs", "Los 6 laboratorios")}</button>
                <button type="button" role="tab" class="fl-tab is-active" aria-selected="true" data-fl-tab="mission">${I.T("Current Mission", "Misión actual")}</button>
                <button type="button" role="tab" class="fl-tab" aria-selected="false" data-fl-tab="passport">${I.T("Passport", "Pasaporte")}</button>
              </div>
            </header>`
          : html`<header class="fl-hero">
              <div class="fl-hero-grid">
                <div class="fl-hero-copy">
                  <p class="fl-eyebrow">${icon("worlds")} ${I.T("Future Language Lab", "Laboratorio de Lenguaje del Futuro")}</p>
                  <h1 tabindex="-1">${I.T("Use language to change the world.", "Usa el lenguaje para transformar el mundo.")}</h1>
                  <p>${I.T(
                    "Describe a plan and watch the scene respond. Explain a cause and test it in a live model. Revise an argument and persuade a council—tailored to your grade.",
                    "Describe un plan y mira cómo responde la escena. Explica una causa y pruébala en un modelo en vivo. Revisa un argumento y convence a un consejo, adaptado a tu grado.",
                  )}</p>
                </div>
                ${engineHeroHTML(I, band, state)}
              </div>
              <div class="fl-hero-nav">
                ${bandPickerHTML(I, band)}
                <div class="fl-tabs" role="tablist" aria-label="${I.S("Future Language sections", "Secciones del laboratorio")}">
                  <button type="button" role="tab" class="fl-tab${ui.tab === "explore" ? " is-active" : ""}" aria-selected="${ui.tab === "explore" ? "true" : "false"}" data-fl-tab="explore">${I.T("Explore 6 Labs", "Explorar 6 laboratorios")}</button>
                  <button type="button" role="tab" class="fl-tab${ui.tab === "passport" ? " is-active" : ""}" aria-selected="${ui.tab === "passport" ? "true" : "false"}" data-fl-tab="passport">${I.T("Language Passport", "Pasaporte del lenguaje")}</button>
                </div>
              </div>
            </header>`
      }

      <div class="fl-body">
        ${
          ui.tab === "mission" && activeMission
            ? activeMissionViewHTML(I, activeMission, state)
            : ui.tab === "passport"
              ? passportViewHTML(I, band, state)
              : exploreViewHTML(I, band, state)
        }
      </div>
    </div>`,
  };
}

export function onInput(e, ctx) {
  const mission = ui.activeMissionId ? missionById(ui.activeMissionId) : null;
  if (!mission) return;

  const slider = e.target.closest?.("[data-fl-slider]");
  if (slider) {
    const varId = slider.dataset.flSlider;
    const val = Number(slider.value);
    const state = loadFutureState();
    const vars = getSimVars(mission, state.activeDrafts[mission.id]);
    vars[varId] = val;
    saveFutureState(saveDraft(state, mission.id, { simVars: { ...vars } }));
    const outEl = document.querySelector(`[data-fl-out="${varId}"]`);
    if (outEl) outEl.textContent = String(val);
    const out = runSimulationModel(mission.modelId, vars);
    const readout = document.querySelector(".fl-sim-readout");
    const I = i18nFor(ctx);
    if (readout) readout.innerHTML = `<strong>${I.S("Live Model Readout:", "Lectura en vivo del modelo:")}</strong> ${I.S(out.readoutEn, out.readoutEs)}`;
    const stageVis = document.querySelector(".fl-stage-visual");
    if (stageVis) {
      const triggered = ui.lastEval[mission.id]?.actions?.triggeredActions?.map((a) => a.id) || [];
      stageVis.innerHTML = String(renderSimulationSVG(mission.modelId, vars, out, triggered)?.[Object.getOwnPropertySymbols(renderSimulationSVG(mission.modelId, vars, out, triggered))[0]] || "");
    }
    return;
  }

  const beatInput = e.target.closest?.("[data-fl-beat]");
  if (beatInput) {
    const idx = Number(beatInput.dataset.flBeat);
    const state = loadFutureState();
    const beats = getBeats(mission, state.activeDrafts[mission.id]);
    beats[idx] = beatInput.value;
    const combined = beats.filter(Boolean).join(" ");
    saveFutureState(saveDraft(state, mission.id, { beats: [...beats], draft: combined }));
    const mainInput = document.querySelector("[data-fl-draft]");
    if (mainInput) mainInput.value = combined;
    return;
  }

  const draftInput = e.target.closest?.("[data-fl-draft]");
  if (draftInput) {
    const state = loadFutureState();
    saveFutureState(saveDraft(state, mission.id, { draft: draftInput.value }));
    return;
  }

  const brainInput = e.target.closest?.("[data-fl-brainstorm]");
  if (brainInput) {
    const state = loadFutureState();
    saveFutureState(saveDraft(state, mission.id, { brainstorm: brainInput.value }));
    return;
  }

  const transferInput = e.target.closest?.("[data-fl-transfer-input]");
  if (transferInput) {
    ui.transferDraft = transferInput.value;
  }
}

export function onChange(e, ctx) {
  const labFilter = e.target.closest?.("[data-fl-filter-select]");
  if (labFilter) {
    ui.systemFilter = labFilter.value;
    ctx.rerender();
    return;
  }

  const mission = ui.activeMissionId ? missionById(ui.activeMissionId) : null;
  if (!mission) return;
  if (e.target.closest?.("[data-fl-dir-setting]")) {
    ui.directorSetting[mission.id] = e.target.value;
    ctx.rerender();
  } else if (e.target.closest?.("[data-fl-dir-mood]")) {
    ui.directorMood[mission.id] = e.target.value;
    ctx.rerender();
  }
}

export async function onClick(e, ctx) {
  const I = i18nFor(ctx);

  const labJump = e.target.closest?.("[data-fl-lab-jump]");
  if (labJump) {
    e.preventDefault();
    if (ui.systemFilter !== "all") {
      ui.systemFilter = "all";
      ctx.rerender();
    }
    const target = document.getElementById(`sys-${labJump.dataset.flLabJump}`);
    if (target) {
      target.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });
      target.closest("section")?.setAttribute("tabindex", "-1");
      target.closest("section")?.focus({ preventScroll: true });
    }
    return;
  }

  const tabBtn = e.target.closest?.("[data-fl-tab]");
  if (tabBtn) {
    ui.tab = tabBtn.dataset.flTab;
    ctx.rerender();
    window.scrollTo?.(0, 0);
    return true;
  }

  const filterBtn = e.target.closest?.("[data-fl-filter]");
  if (filterBtn) {
    ui.systemFilter = filterBtn.dataset.flFilter;
    ctx.rerender();
    return true;
  }

  const openBtn = e.target.closest?.("[data-fl-open]");
  if (openBtn) {
    const m = missionById(openBtn.dataset.flOpen);
    if (m) {
      ui.activeMissionId = m.id;
      ui.activeVocab = m.vocabulary[0]?.word || "";
      ui.tab = "mission";
      ui.transferDraft = "";
      ctx.rerender();
      window.scrollTo?.(0, 0);
    }
    return true;
  }

  const speakBtn = e.target.closest?.("[data-fl-speak]");
  if (speakBtn) {
    const speech = speak(speakBtn.dataset.flSpeak, { lang: "en-US", rate: ctx.prefs?.rate || 0.92 });
    // The partner's mouth moves only while its own line is really being spoken.
    speakAsCharacter(speakBtn.closest(".fl-encounter-stage, .fl-char-strip"), speech);
    return true;
  }

  const mission = ui.activeMissionId ? missionById(ui.activeMissionId) : null;
  if (!mission) return false;

  const clueBtn = e.target.closest?.("[data-fl-clue]");
  if (clueBtn) {
    const id = clueBtn.dataset.flClue;
    const list = ui.discoveredClues[mission.id] || [];
    if (!list.includes(id)) list.push(id);
    else {
      list.splice(list.indexOf(id), 1);
      list.push(id);
    }
    ui.discoveredClues[mission.id] = list;
    ctx.rerender();
    return true;
  }

  const tierBtn = e.target.closest?.("[data-fl-tier]");
  if (tierBtn) {
    const tier = Number(tierBtn.dataset.flTier);
    ui.supportTierOverride[mission.id] = tier;
    const state = loadFutureState();
    saveFutureState(saveDraft(state, mission.id, { supportTier: tier }));
    ctx.rerender();
    return true;
  }

  const vocabBtn = e.target.closest?.("[data-fl-vocab]");
  if (vocabBtn) {
    ui.activeVocab = vocabBtn.dataset.flVocab;
    ctx.rerender();
    return true;
  }

  const insertWord = e.target.closest?.("[data-fl-insert-word]");
  if (insertWord) {
    const ta = document.querySelector("[data-fl-draft]");
    if (ta) {
      const sep = ta.value && !ta.value.endsWith(" ") ? " " : "";
      ta.value = `${ta.value}${sep}${insertWord.dataset.flInsertWord} `;
      const state = loadFutureState();
      saveFutureState(saveDraft(state, mission.id, { draft: ta.value }));
      ta.focus();
    }
    return true;
  }

  const insertFrame = e.target.closest?.("[data-fl-insert-frame]");
  if (insertFrame) {
    const ta = document.querySelector("[data-fl-draft]");
    if (ta) {
      ta.value = insertFrame.dataset.flInsertFrame;
      const state = loadFutureState();
      saveFutureState(saveDraft(state, mission.id, { draft: ta.value }));
      ta.focus();
    }
    return true;
  }

  const worldChoice = e.target.closest?.("[data-fl-ws-choice]");
  if (worldChoice) {
    ui.worldChoice[mission.id] = worldChoice.dataset.flWsChoice;
    saveFutureState(saveDraft(loadFutureState(), mission.id, { worldChoice: ui.worldChoice[mission.id] }));
    ctx.rerender();
    return true;
  }

  const councilOpt = e.target.closest?.("[data-fl-council-opt]");
  if (councilOpt) {
    ui.councilChoice[mission.id] = councilOpt.dataset.flCouncilOpt;
    ctx.rerender();
    return true;
  }

  const twistBtn = e.target.closest?.("[data-fl-show-twist]");
  if (twistBtn) {
    ui.councilTwistShown[mission.id] = true;
    ctx.rerender();
    return true;
  }

  const beatMove = e.target.closest?.("[data-fl-beat-move]");
  if (beatMove) {
    const [idxStr, deltaStr] = beatMove.dataset.flBeatMove.split(":");
    const idx = Number(idxStr);
    const nextIdx = idx + Number(deltaStr);
    const state = loadFutureState();
    const beats = getBeats(mission, state.activeDrafts[mission.id]);
    if (nextIdx >= 0 && nextIdx < beats.length) {
      [beats[idx], beats[nextIdx]] = [beats[nextIdx], beats[idx]];
      const combined = beats.filter(Boolean).join(" ");
      saveFutureState(saveDraft(state, mission.id, { beats: [...beats], draft: combined }));
      ctx.rerender();
    }
    return true;
  }

  if (e.target.closest?.("[data-fl-narrate-story]")) {
    const state = loadFutureState();
    const beats = getBeats(mission, state.activeDrafts[mission.id]);
    speak(beats.join(" "), { lang: "en-US", rate: ctx.prefs?.rate || 0.92 });
    return true;
  }

  if (e.target.closest?.("[data-fl-record]")) {
    const recKey = `fl-${mission.id}`;
    if (rec.isRecording(recKey)) {
      await rec.stop();
      ui.modality[mission.id] = "spoken";
      ctx.rerender();
    } else {
      try {
        await rec.start(recKey, {
          maxSeconds: 60,
          onStop: () => {
            ui.modality[mission.id] = "spoken";
            ctx.rerender();
          },
        });
        ctx.rerender();
      } catch {
        announce(I.S("Microphone permission was denied. You can continue typing your response.", "Permiso de micrófono denegado."));
      }
    }
    return true;
  }

  const playTake = e.target.closest?.("[data-fl-play-take]");
  if (playTake) {
    const takes = rec.takesFor(`fl-${mission.id}`);
    const take = takes[Number(playTake.dataset.flPlayTake)];
    if (take?.url) playRecording(take.url);
    return true;
  }

  if (e.target.closest?.("[data-fl-clear-draft]")) {
    const state = loadFutureState();
    saveFutureState(saveDraft(state, mission.id, { draft: "" }));
    delete ui.lastEval[mission.id];
    delete ui.prevEval[mission.id];
    ui.attemptCount[mission.id] = 0;
    ctx.rerender();
    return true;
  }

  if (e.target.closest?.("[data-fl-evaluate]")) {
    const ta = document.querySelector("[data-fl-draft]");
    const text = ta ? ta.value : "";
    const attempt = (ui.attemptCount[mission.id] || 0) + 1;
    ui.attemptCount[mission.id] = attempt;
    const prev = ui.lastEval[mission.id] || null;
    ui.prevEval[mission.id] = prev;
    const modality = ui.modality[mission.id] || "written";
    const choice = ui.worldChoice[mission.id] ?? loadFutureState().activeDrafts[mission.id]?.worldChoice ?? "";
    const simulation = mission.interaction ? simulateWorld(mission, text, { choice }) : null;
    ui.simAnimate[mission.id] = Boolean(simulation);
    const result = evaluateResponse(text, mission, { attempt, previousEval: prev, modality, simulation });
    ui.lastEval[mission.id] = result;

    let state = loadFutureState();
    const existing = state.activeDrafts[mission.id] || {};
    state = saveDraft(state, mission.id, {
      draft: text,
      initialDraft: existing.initialDraft || text,
      revisedDraft: attempt >= 2 ? text : existing.revisedDraft || "",
    });
    const supportTier = ui.supportTierOverride[mission.id] || existing.supportTier || recommendedSupportTier(state, mission.gradeBand, mission.keyLanguageUse);
    state = recordEvidence(state, {
      missionId: mission.id,
      titleEn: mission.title.en,
      titleEs: mission.title.es,
      system: mission.system,
      band: mission.gradeBand,
      klu: mission.keyLanguageUse,
      modality,
      supportTier,
      contentScore: result.contentScore,
      languageScore: result.languageScore,
      revised: attempt >= 2 && result.improvedFromPrevious,
      transferred: false,
      initialDraft: existing.initialDraft || text,
      revisedDraft: attempt >= 2 ? text : "",
    });
    saveFutureState(state);
    announce(I.S(`Content ${result.contentScore} percent, Language ${result.languageScore} percent.`, `Contenido ${result.contentScore} por ciento.`));
    ctx.rerender();
    return true;
  }

  if (e.target.closest?.("[data-fl-submit-transfer]")) {
    const input = document.querySelector("[data-fl-transfer-input]");
    const text = input ? input.value : ui.transferDraft || "";
    ui.transferDraft = text;
    const tr = evaluateTransfer(text, mission);
    ui.transferResult[mission.id] = tr;
    if (tr.passed) {
      let state = loadFutureState();
      const existing = state.activeDrafts[mission.id] || {};
      const last = ui.lastEval[mission.id] || { contentScore: 80, languageScore: 75 };
      const supportTier = ui.supportTierOverride[mission.id] || existing.supportTier || recommendedSupportTier(state, mission.gradeBand, mission.keyLanguageUse);
      state = recordEvidence(state, {
        missionId: mission.id,
        titleEn: mission.title.en,
        titleEs: mission.title.es,
        system: mission.system,
        band: mission.gradeBand,
        klu: mission.keyLanguageUse,
        modality: ui.modality[mission.id] || "written",
        supportTier,
        contentScore: last.contentScore,
        languageScore: last.languageScore,
        revised: Boolean(existing.revisedDraft),
        transferred: true,
        initialDraft: existing.initialDraft || existing.draft || "",
        revisedDraft: existing.revisedDraft || existing.draft || "",
        transferResponse: text,
      });
      saveFutureState(state);
    }
    ctx.rerender();
    return true;
  }

  return false;
}

export function unmount() {
  stopSpeech();
  void rec.stop();
}
