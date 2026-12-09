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
import { BASE, announce, ensureStylesheet, html, icon, toHtml } from "../util.js";
import { evaluateResponse, evaluateTransfer, normalize, parseLanguageActions, runSimulationModel } from "../future-language/action-engine.js";
import { ALL_MISSIONS, missionById, missionsForBand, systemMeta } from "../future-language/catalog.js";
import { cardArtSVG } from "../future-language/card-art.js";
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
import { simStageHTML, worldStatusText } from "../future-language/world-stage.js";
import { renderSimWorldSVG } from "../future-language/world-scenes.js";
import { speakAsCharacter, startPartnerRive } from "../future-language/partner-rive.js";
import { engineValues, labProgress } from "../future-language/engine-progress.js";
import { startEngineRive } from "../future-language/engine-rive.js";
import { startWetlandRive } from "../future-language/wetland-rive.js";
import {
  dropWord,
  echoHTML,
  fillFrame,
  forgeHTML,
  scanHTML,
  scanRounds,
  TIME_LABELS,
  timeMachineHTML,
  timelineFrames,
  voiceBtnHTML,
} from "../future-language/power-tools.js";
import { cancelDictation, dictating, toggleDictation } from "../dictation-ui.js";

// Ephemeral in-memory UI state per mounted session (persisted drafts live in localStorage via state.js)
const ui = {
  tab: "explore", // "explore" | "mission" | "passport"
  systemFilter: "all",
  verbFilter: "all", // Key Language Use chosen on the hub ("all" | "Explain" | ...)
  showAllCards: false,
  prevDraft: {}, // missionId -> the draft tested before the latest one (for "What you changed")
  lastDraft: {}, // missionId -> the draft tested most recently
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
  lastTiles: {}, // missionId -> true when the draft last tested was built from Word Tiles
  transferBank: {}, // missionId -> true once a transfer word-bank tile was tapped (counts as supported work)
  inputMode: {}, // missionId -> "tiles" | "write" (Word Tiles is the easy default way in)
  forgeVals: {}, // missionId -> string[] (one per blank in the tier-1 frame)
  forgeFocus: {}, // missionId -> index of the blank a tapped word goes into
  scan: {}, // missionId -> { round, wrong, open }
  echo: {}, // missionId -> { idx, said, open }
  timeAt: {}, // missionId -> Time Machine slider position
  dictBase: "", // draft text that was there when dictation started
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

// Plain words for the four Key Language Uses: what a student DOES in the mission.
const VERBS = Object.freeze({
  Explain: { icon: "bulb", en: "Explain how or why", es: "Explicar cómo o por qué" },
  Inform: { icon: "words", en: "Teach or give directions", es: "Enseñar o dar instrucciones" },
  Argue: { icon: "conversation", en: "Convince someone", es: "Convencer a alguien" },
  Narrate: { icon: "writing", en: "Tell a story", es: "Contar una historia" },
});
const VERB_ORDER = ["Explain", "Inform", "Argue", "Narrate"];
// How many cards show before "Show all": a short first screen instead of the whole catalogue.
const FIRST_CARDS = 6;

function missionStatus(state, mission) {
  if (state.evidence.some((e) => e.missionId === mission.id && e.transferred)) return "done";
  if (state.activeDrafts[mission.id]?.draft) return "started";
  return "new";
}

/** The one mission the hub offers first: the newest unfinished draft in this grade band, else a recommended start. */
function featuredMission(state, band) {
  const drafts = missionsForBand(band)
    .filter((m) => missionStatus(state, m) === "started")
    .sort((a, b) => String(state.activeDrafts[b.id]?.updatedAt || "").localeCompare(String(state.activeDrafts[a.id]?.updatedAt || "")));
  if (drafts.length) return { mission: drafts[0], kind: "continue" };
  const rec = recommendNextMission(state, band, ALL_MISSIONS);
  if (!rec) return null;
  const anyDone = state.evidence.some((e) => e.band === band && e.transferred);
  return { mission: rec.mission, kind: anyDone ? "next" : "first" };
}

function missionCardHTML(I, m, state) {
  const sys = systemMeta(m.system);
  const verb = VERBS[m.keyLanguageUse];
  const status = missionStatus(state, m);
  const statusText = status === "done" ? I.T("Finished", "Terminada") : status === "started" ? I.T("Keep going", "Sigue") : "";
  return html`<li class="fl-mcard fl-tone--${sys.tone}${status === "done" ? " is-done" : ""}" data-fl-card-system="${m.system}" data-fl-card-verb="${m.keyLanguageUse}">
    <div class="fl-mcard-art">${cardArtSVG(m)}${statusText ? html`<span class="fl-mcard-status is-${status}">${status === "done" ? "✓ " : ""}${statusText}</span>` : ""}</div>
    <div class="fl-mcard-body">
      <p class="fl-mcard-verb">${icon(verb.icon)} ${I.T(verb.en, verb.es)}</p>
      <h3><button type="button" class="fl-mcard-open" data-fl-open="${m.id}">${I.T(m.title.en, m.title.es)}</button></h3>
      <p class="fl-mcard-do">${I.T(m.purpose.en, m.purpose.es)}</p>
      <p class="fl-mcard-lab">${I.T(sys.en, sys.es)}</p>
    </div>
  </li>`;
}

function exploreViewHTML(I, band, state) {
  const bandMissions = missionsForBand(band);
  const profile = BAND_PROFILE[band] || BAND_PROFILE["3-5"];
  const picker = BAND_INFO[band]?.picker || band;
  const featured = featuredMission(state, band);
  const verbs = VERB_ORDER.filter((v) => bandMissions.some((m) => m.keyLanguageUse === v));
  if (ui.verbFilter !== "all" && !verbs.includes(ui.verbFilter)) ui.verbFilter = "all";
  const statusRank = { started: 0, new: 1, done: 2 };
  const shown = bandMissions
    .filter((m) => ui.systemFilter === "all" || m.system === ui.systemFilter)
    .filter((m) => ui.verbFilter === "all" || m.keyLanguageUse === ui.verbFilter)
    .map((m, i) => ({ m, i, r: statusRank[missionStatus(state, m)] }))
    .sort((a, b) => a.r - b.r || a.i - b.i)
    .map((x) => x.m);
  const limited = !ui.showAllCards && shown.length > FIRST_CARDS + 2;
  const cards = limited ? shown.slice(0, FIRST_CARDS) : shown;
  const lab = ui.systemFilter !== "all" ? systemMeta(ui.systemFilter) : null;
  const fm = featured?.mission;
  const fmSys = fm ? systemMeta(fm.system) : null;
  const fmVerb = fm ? VERBS[fm.keyLanguageUse] : null;

  return html`<div class="fl-explore">
    ${
      fm
        ? html`<section class="fl-feature fl-tone--${fmSys.tone}" aria-labelledby="flFeatureTitle">
            <div class="fl-feature-art">${cardArtSVG(fm)}</div>
            <div class="fl-feature-copy">
              <p class="fl-kicker">${
                featured.kind === "continue"
                  ? I.T("Pick up where you left off", "Sigue donde lo dejaste")
                  : featured.kind === "next"
                    ? I.T("Try this next", "Prueba esta después")
                    : I.T("New here? Start with this one", "¿Eres nuevo? Empieza con esta")
              }</p>
              <h2 id="flFeatureTitle">${I.T(fm.title.en, fm.title.es)}</h2>
              <p>${I.T(fm.purpose.en, fm.purpose.es)}</p>
              <p class="fl-feature-verb">${icon(fmVerb.icon)} ${I.T(fmVerb.en, fmVerb.es)}</p>
              <button type="button" class="fl-primary-btn fl-feature-go" data-fl-open="${fm.id}">
                ${featured.kind === "continue" ? I.T("Keep going", "Continuar") : I.T("Start mission", "Empezar misión")} ${icon("arrow-right")}
              </button>
            </div>
          </section>`
        : ""
    }

    ${
      profile.audioFirst
        ? html`<p class="fl-early-note">${icon("volume")} ${I.T("Every mission can read to you. Tap the speaker buttons to listen.", "Cada misión te lee en voz alta. Toca los botones de bocina para escuchar.")}</p>`
        : ""
    }

    <section class="fl-picker" aria-labelledby="flPickTitle">
      <header class="fl-section-head">
        <h2 id="flPickTitle">${I.T("Pick a mission", "Elige una misión")}</h2>
        <p>${I.T("What do you want to do with your words?", "¿Qué quieres hacer con tus palabras?")}</p>
      </header>
      <div class="fl-verb-row" role="group" aria-label="${I.S("What do you want to do?", "¿Qué quieres hacer?")}">
        <button type="button" class="fl-verb${ui.verbFilter === "all" ? " is-on" : ""}" data-fl-verb="all" aria-pressed="${ui.verbFilter === "all" ? "true" : "false"}">
          ${I.T("Show me everything", "Mostrar todo")} <span class="fl-verb-n">${bandMissions.length}</span>
        </button>
        ${verbs.map((v) => {
          const on = ui.verbFilter === v;
          const n = bandMissions.filter((m) => m.keyLanguageUse === v).length;
          return html`<button type="button" class="fl-verb${on ? " is-on" : ""}" data-fl-verb="${v}" aria-pressed="${on ? "true" : "false"}">
            ${icon(VERBS[v].icon)} ${I.T(VERBS[v].en, VERBS[v].es)} <span class="fl-verb-n">${n}</span>
          </button>`;
        })}
      </div>
      ${
        lab
          ? html`<p class="fl-lab-filter-note">${I.T(`Showing the ${lab.en} lab only.`, `Solo el laboratorio ${lab.es}.`)}
              <button type="button" class="fl-link-btn" data-fl-filter="all">${I.T("Show every lab", "Ver todos")}</button></p>`
          : ""
      }
      <p class="visually-hidden" aria-live="polite">${I.S(`${shown.length} missions`, `${shown.length} misiones`)}</p>
      ${
        shown.length
          ? html`<ul class="fl-card-grid" role="list">${cards.map((m) => missionCardHTML(I, m, state))}</ul>`
          : html`<p class="fl-empty-pick">${I.T("No missions match both choices.", "Ninguna misión coincide.")}
              <button type="button" class="fl-link-btn" data-fl-reset-pick>${I.T("Show every mission", "Ver todas")}</button></p>`
      }
      ${
        limited
          ? html`<div class="fl-more-row"><button type="button" class="fl-secondary-btn" data-fl-show-all>${I.T(`Show all ${shown.length} missions`, `Ver las ${shown.length} misiones`)}</button></div>`
          : ""
      }
    </section>

    <nav class="fl-also" aria-label="${I.S("More to explore", "Más para explorar")}">
      <a class="fl-also-link" href="${BASE}/museum?grades=${picker}">${icon("worlds")} <span><strong>${I.T("Language Museum", "Museo del Lenguaje")}</strong> ${I.T("Four short rooms to explore.", "Cuatro salas breves.")}</span></a>
      <button type="button" class="fl-also-link" data-fl-tab="passport">${icon("growth")} <span><strong>${I.T("My Language Passport", "Mi Pasaporte")}</strong> ${I.T("See the missions you finished.", "Mira las misiones terminadas.")}</span></button>
    </nav>

    <details class="fl-educator-fold">
      <summary>${I.T("For teachers: goals, WIDA alignment and privacy", "Para docentes: metas, alineación WIDA y privacidad")}</summary>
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
      <div class="fl-teacher-table-wrap">
        <table class="fl-teacher-table">
          <caption>${I.T(`Missions for ${profile.labelEn}`, `Misiones para ${profile.labelEs}`)}</caption>
          <thead><tr><th scope="col">${I.T("Mission", "Misión")}</th><th scope="col">${I.T("Lab", "Laboratorio")}</th><th scope="col">${I.T("Key language use", "Uso clave")}</th><th scope="col">WIDA</th><th scope="col">${I.T("Language goal", "Meta de lenguaje")}</th></tr></thead>
          <tbody>${bandMissions.map(
            (m) => html`<tr><th scope="row">${I.T(m.title.en, m.title.es)}</th><td>${I.T(systemMeta(m.system).en, systemMeta(m.system).es)}</td><td>${m.keyLanguageUse}</td><td><code>${m.widaStandard}</code></td><td>${I.T(m.languageObjective.en, m.languageObjective.es)}</td></tr>`,
          )}</tbody>
        </table>
      </div>
      <p class="fl-privacy-note">
        ${I.T(
          "Local-first privacy: All drafts, voice recordings, and Language Passport entries stay strictly in this browser. The lab uploads nothing and needs no accounts. If a student presses Say it, the browser itself turns speech into words, on the device when it can and otherwise with the browser maker's speech service. Typing and word tiles never use it. Future Language Lab never claims to generate an official WIDA ACCESS score.",
          "Privacidad local: Todos los borradores, grabaciones y el Pasaporte se quedan en este navegador. El laboratorio no sube nada ni requiere cuentas. Si un estudiante presiona Dilo, el propio navegador convierte la voz en palabras, en el dispositivo si puede y, si no, con el servicio de voz de su fabricante. Escribir y las fichas nunca lo usan.",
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

// ── Guided mission flow ──────────────────────────────────────────────────────────────
// Five plain steps every mission walks: look, write or say, test, make it stronger, try a new challenge.
const STEPS = [
  ["look", "Look", "Mira"],
  ["write", "Write or say", "Escribe o di"],
  ["test", "Test it", "Pruébalo"],
  ["revise", "Make it stronger", "Mejóralo"],
  ["transfer", "New challenge", "Nuevo reto"],
];

function stepState(mission, savedDraft, evalRes) {
  const transferDone = Boolean(ui.transferResult[mission.id]?.passed);
  const seen = (ui.discoveredClues[mission.id] || []).length > 0 || Boolean(ui.worldChoice[mission.id] ?? savedDraft.worldChoice);
  const wrote = String(savedDraft.draft || "").trim().length > 0;
  const done = {
    look: seen || wrote || Boolean(evalRes),
    write: wrote || Boolean(evalRes),
    test: Boolean(evalRes),
    revise: Boolean(evalRes?.readyForTransfer),
    transfer: transferDone,
  };
  const current = STEPS.find(([id]) => !done[id])?.[0] || "done";
  return { done, current };
}

function stepTrackerHTML(I, steps) {
  return html`<ol class="fl-steps" aria-label="${I.S("Mission steps", "Pasos de la misión")}">
    ${STEPS.map(([id, en, es], i) => {
      const isDone = steps.done[id];
      const isNow = steps.current === id;
      return html`<li class="fl-step${isDone ? " is-done" : ""}${isNow ? " is-now" : ""}" ${isNow ? 'aria-current="step"' : ""}>
        <span class="fl-step-dot" aria-hidden="true">${isDone ? "✓" : i + 1}</span>
        <span class="fl-step-name">${I.T(en, es)}</span>
        ${isDone ? html`<span class="visually-hidden">${I.S("(done)", "(hecho)")}</span>` : ""}
      </li>`;
    })}
  </ol>`;
}

const lowerFirst = (t) => String(t || "").replace(/^\p{Lu}(?=\p{Ll})/u, (c) => c.toLowerCase());
// A partner's question reads as a goal without its speaker tag ("Mateo asks: ...").
const goalText = (t) => String(t || "").replace(/^[^:.?!]{1,40}\s(asks|says|pregunta|dice):\s*/i, "");

/** What the student's words still need, read live from the draft with the same matcher the engine scores with. */
function liveGoals(mission, text) {
  const a = parseLanguageActions(text, mission);
  const hitC = new Set(a.triggeredActions.map((x) => x.id));
  const hitF = new Set(a.matchedFeatures.map((x) => x.id));
  const minWords = (BAND_PROFILE[mission.gradeBand] || BAND_PROFILE["3-5"]).minWords;
  return {
    concepts: mission.rubric.contentConcepts.map((c) => ({ id: c.id, hit: hitC.has(c.id) })),
    features: mission.rubric.languageFeatures.map((f) => ({ id: f.id, hit: hitF.has(f.id) })),
    words: a.wordCount,
    minWords,
    usedVocab: a.usedVocab,
  };
}

function goalChecklistHTML(I, mission, text) {
  const g = liveGoals(mission, text);
  const met = g.concepts.filter((c) => c.hit).length + g.features.filter((f) => f.hit).length + (g.words >= g.minWords ? 1 : 0);
  const total = g.concepts.length + g.features.length + 1;
  const speakList = [
    ...mission.rubric.contentConcepts.map((c) => (c.concernPrompt || c.hint).en),
    ...mission.rubric.languageFeatures.map((f) => f.modelCue.en),
  ].join(" ");
  const next = nextGoal(I, mission, g);
  return html`<div class="fl-goals" data-fl-goals style="--fl-sig:${Math.round((met / total) * 100)}%">
    <div class="fl-goals-head">
      <span class="fl-goals-ring" aria-hidden="true"></span>
      <span class="fl-goals-count" data-fl-goals-count>${I.T(`${met} of ${total}`, `${met} de ${total}`)}</span>
      <p class="fl-goal-next" data-fl-goal-next aria-live="polite">${next}</p>
      <button type="button" class="fl-mini-btn" data-fl-speak="${speakList}">${icon("volume")}<span class="visually-hidden">${I.S("Listen to the goals", "Escuchar las metas")}</span></button>
    </div>
    <details class="fl-goals-all">
    <summary>${I.T(`See all ${total} goals`, `Ver las ${total} metas`)}</summary>
    <ul class="fl-goal-list">
      ${mission.rubric.contentConcepts.map((c, i) => {
        const hit = g.concepts[i].hit;
        return html`<li class="fl-goal${hit ? " is-hit" : ""}" data-fl-goal="c:${c.id}">
          <span class="fl-goal-box" aria-hidden="true">${hit ? "✓" : ""}</span>
          <span>${I.T(goalText((c.concernPrompt || c.hint).en), goalText((c.concernPrompt || c.hint).es))}</span>
          <span class="visually-hidden" data-fl-goal-sr>${hit ? I.S("(done)", "(hecho)") : I.S("(not yet)", "(todavía no)")}</span>
        </li>`;
      })}
      ${mission.rubric.languageFeatures.map((f, i) => {
        const hit = g.features[i].hit;
        return html`<li class="fl-goal fl-goal--lang${hit ? " is-hit" : ""}" data-fl-goal="f:${f.id}">
          <span class="fl-goal-box" aria-hidden="true">${hit ? "✓" : ""}</span>
          <span>${I.T(`Use ${lowerFirst(f.label.en)}`, `Usa ${lowerFirst(f.label.es)}`)}</span>
          <span class="visually-hidden" data-fl-goal-sr>${hit ? I.S("(done)", "(hecho)") : I.S("(not yet)", "(todavía no)")}</span>
        </li>`;
      })}
      <li class="fl-goal fl-goal--len${g.words >= g.minWords ? " is-hit" : ""}" data-fl-goal="len">
        <span class="fl-goal-box" aria-hidden="true">${g.words >= g.minWords ? "✓" : ""}</span>
        <span>${I.T(`Use at least ${g.minWords} words`, `Usa al menos ${g.minWords} palabras`)} <span class="fl-goal-words" data-fl-words>(${I.T(`${g.words} so far`, `${g.words} hasta ahora`)})</span></span>
        <span class="visually-hidden" data-fl-goal-sr>${g.words >= g.minWords ? I.S("(done)", "(hecho)") : I.S("(not yet)", "(todavía no)")}</span>
      </li>
    </ul>
    </details>
  </div>`;
}

/** One goal at a time: the first thing the words still need, in plain words. */
function nextGoal(I, mission, g) {
  const c = mission.rubric.contentConcepts.find((_, i) => !g.concepts[i].hit);
  if (c) return I.S(`Next: ${goalText((c.concernPrompt || c.hint).en)}`, `Siguiente: ${goalText((c.concernPrompt || c.hint).es)}`);
  const f = mission.rubric.languageFeatures.find((_, i) => !g.features[i].hit);
  if (f) return I.S(`Next: use ${lowerFirst(f.label.en)}`, `Siguiente: usa ${lowerFirst(f.label.es)}`);
  if (g.words < g.minWords) return I.S(`Next: add a few more words (${g.words} of ${g.minWords})`, `Siguiente: agrega unas palabras más (${g.words} de ${g.minWords})`);
  return I.S("Ready! Press Test my idea.", "¡Listo! Presiona Probar mi idea.");
}

/** Updates the checklist in place while typing (no rerender, so the cursor never jumps). */
function refreshGoals(mission, text, I) {
  const root = document.querySelector("[data-fl-goals]");
  if (!root) return;
  const g = liveGoals(mission, text);
  const mark = (sel, hit) => {
    const li = root.querySelector(sel);
    if (!li) return;
    li.classList.toggle("is-hit", hit);
    li.querySelector(".fl-goal-box").textContent = hit ? "✓" : "";
    li.querySelector("[data-fl-goal-sr]").textContent = hit ? I.S("(done)", "(hecho)") : I.S("(not yet)", "(todavía no)");
  };
  for (const c of g.concepts) mark(`[data-fl-goal="c:${c.id}"]`, c.hit);
  for (const f of g.features) mark(`[data-fl-goal="f:${f.id}"]`, f.hit);
  mark('[data-fl-goal="len"]', g.words >= g.minWords);
  const w = root.querySelector("[data-fl-words]");
  if (w) w.textContent = `(${I.S(`${g.words} so far`, `${g.words} hasta ahora`)})`;
  const met = g.concepts.filter((c) => c.hit).length + g.features.filter((f) => f.hit).length + (g.words >= g.minWords ? 1 : 0);
  const total = g.concepts.length + g.features.length + 1;
  const count = root.querySelector("[data-fl-goals-count]");
  if (count) count.textContent = I.S(`${met} of ${total}`, `${met} de ${total}`);
  root.style.setProperty("--fl-sig", `${Math.round((met / total) * 100)}%`);
  const next = root.querySelector("[data-fl-goal-next]");
  const nextText = nextGoal(I, mission, g);
  if (next && next.textContent !== nextText) next.textContent = nextText;
  // Mission words the student has used glow in the word list.
  const used = new Set(g.usedVocab.map((w) => String(w).toLowerCase()));
  for (const pill of document.querySelectorAll("[data-fl-vocab]")) pill.classList.toggle("is-used", used.has(String(pill.dataset.flVocab).toLowerCase()));
}

/** Words in `now` that were not in `before`, marked so a student sees exactly what their revision added. */
function revisionDiffHTML(before, now) {
  const seen = new Map();
  for (const w of normalize(before).split(" ").filter(Boolean)) seen.set(w, (seen.get(w) || 0) + 1);
  const parts = String(now || "").split(/(\s+)/);
  return parts.map((tok) => {
    const n = normalize(tok);
    if (!n || /^\s+$/.test(tok)) return tok;
    if (seen.get(n)) {
      seen.set(n, seen.get(n) - 1);
      return tok;
    }
    return html`<mark>${tok}</mark>`;
  });
}

function meterHTML(label, value) {
  return html`<div class="fl-meter-bar">
    <span class="fl-meter-label">${label}</span>
    <span class="fl-meter-track" role="img" aria-label="${label}: ${value}%"><span class="fl-meter-fill" style="inline-size:${value}%"></span></span>
    <span class="fl-meter-val">${value}%</span>
  </div>`;
}

function feedbackPanelHTML(I, evalRes, mission, state) {
  if (!evalRes) return "";
  const prevDraft = ui.prevDraft[mission.id];
  const curDraft = ui.lastDraft[mission.id] || "";
  const effects = (evalRes.actions?.triggeredActions || []).filter((a) => a.worldEffect);
  const headline =
    evalRes.status === "strong"
      ? I.T("Your words worked!", "¡Tus palabras funcionaron!")
      : evalRes.status === "needs-content-repair"
        ? I.T("The world pushed back. Check one idea.", "El mundo no está de acuerdo. Revisa una idea.")
        : evalRes.status === "empty"
          ? I.T("Write your first idea to begin.", "Escribe tu primera idea para empezar.")
          : I.T("Good start. Make it stronger.", "Buen comienzo. Hazlo más fuerte.");
  return html`<section class="fl-feedback fl-fb--${evalRes.status}" aria-live="polite" aria-labelledby="flFbTitle">
    <div class="fl-fb-head">
      <div>
        <p class="fl-kicker">${I.T("What your words did", "Lo que hicieron tus palabras")}</p>
        <h3 id="flFbTitle">${headline}</h3>
      </div>
      <div class="fl-fb-meters">
        ${meterHTML(I.S("Ideas", "Ideas"), evalRes.contentScore)}
        ${meterHTML(I.S("Language", "Lenguaje"), evalRes.languageScore)}
      </div>
    </div>
    ${
      effects.length
        ? html`<ul class="fl-fb-effects">${effects.map((a) => html`<li>${icon("sparkle")} ${I.T(a.worldEffect.en, a.worldEffect.es)}</li>`)}</ul>`
        : ""
    }
    ${
      evalRes.strengths.length
        ? html`<ul class="fl-fb-list fl-fb-strengths">${evalRes.strengths.map((s) => html`<li>✓ ${I.T(s.en, s.es)}</li>`)}</ul>`
        : ""
    }
    ${
      prevDraft && curDraft && prevDraft !== curDraft
        ? html`<div class="fl-fb-diff">
            <strong>${I.T("What you changed", "Lo que cambiaste")}</strong>
            <p class="fl-diff-old"><span>${I.T("Before:", "Antes:")}</span> ${prevDraft}</p>
            <p class="fl-diff-new"><span>${I.T("Now:", "Ahora:")}</span> ${revisionDiffHTML(prevDraft, curDraft)}</p>
          </div>`
        : ""
    }
    ${
      evalRes.nextMoves.length
        ? html`<div class="fl-fb-next">
            <strong>${I.T("Try this next:", "Prueba esto:")}</strong>
            <ul class="fl-fb-list">${evalRes.nextMoves.map((m) => html`<li>→ ${I.T(m.en, m.es)} <button type="button" class="fl-mini-btn" data-fl-speak="${m.en}">${icon("volume")}<span class="visually-hidden">${I.S("Listen", "Escuchar")}</span></button></li>`)}</ul>
            <button type="button" class="fl-secondary-btn" data-fl-focus-draft>${I.T("Edit my words", "Editar mis palabras")}</button>
          </div>`
        : html`<p class="fl-fb-ready"><strong>${I.T("Strong communication! One last step: use the same skill in a brand-new situation.", "¡Excelente comunicación! Último paso: usa la misma destreza en una situación nueva.")}</strong></p>`
    }
    ${
      ui.lastTiles[mission.id]
        ? html`<div class="fl-sense">
            <p><strong>${I.T("Read it back:", "Léela otra vez:")}</strong> “${curDraft}”<br />${I.T("Does it sound right? If a word does not fit, tap a blank and pick a different word.", "¿Suena bien? Si una palabra no encaja, toca un espacio y elige otra palabra.")}</p>
            <div class="fl-action-row">
              <button type="button" class="fl-mini-btn" data-fl-hear-draft>${icon("volume")} ${I.T("Hear it", "Escúchala")}</button>
              <button type="button" class="fl-mini-btn" data-fl-focus-draft>${I.T("Change a word", "Cambiar una palabra")}</button>
            </div>
          </div>`
        : ""
    }
    ${echoHTML(I, mission, ui.echo[mission.id])}
    ${
      ui.transferResult[mission.id]?.passed
        ? completeCardHTML(I, mission, state)
        : evalRes.readyForTransfer
        ? html`<div class="fl-transfer-box">
            <h4>${icon("growth")} ${I.T("New challenge: same skill, new place", "Nuevo reto: misma destreza, otro lugar")}</h4>
            <p>${I.T(mission.transferTask.prompt.en, mission.transferTask.prompt.es)} <button type="button" class="fl-mini-btn" data-fl-speak="${mission.transferTask.prompt.en}">${icon("volume")} ${I.T("Listen", "Escuchar")}</button></p>
            <label class="visually-hidden" for="flTransferInput">${I.S("Your answer to the new challenge", "Tu respuesta al nuevo reto")}</label>
            <div class="fl-forge-tiles" role="group" aria-label="${I.S("Word bank for the new challenge", "Banco de palabras para el nuevo reto")}">
              <span class="fl-ws-label">${I.T("Word bank:", "Banco de palabras:")}</span>
              ${(mission.transferTask.expectedKeywords || []).slice(0, 5).map((w) => html`<button type="button" class="fl-tile" data-fl-transfer-word="${w}">${w}</button>`)}
            </div>
            <textarea id="flTransferInput" class="fl-textarea" rows="3" data-fl-transfer-input placeholder="${I.S("Use what you just practiced here...", "Usa aquí lo que acabas de practicar...")}">${ui.transferDraft || ""}</textarea>
            <div class="fl-action-row">
              <button type="button" class="fl-primary-btn" data-fl-submit-transfer>${I.T("Finish and save to my Passport", "Terminar y guardar en mi Pasaporte")}</button>
              ${voiceBtnHTML(I, "fl-transfer")}
            </div>
            ${
              ui.transferResult[mission.id] && !ui.transferResult[mission.id].passed
                ? html`<p class="fl-transfer-msg" role="status">${I.T(ui.transferResult[mission.id].feedback.en, ui.transferResult[mission.id].feedback.es)}</p>`
                : ""
            }
          </div>`
        : ""
    }
  </section>`;
}

/** The next mission to offer after finishing one: the lab's own recommendation, never the mission just finished. */
function nextMissionAfter(state, mission) {
  const band = mission.gradeBand;
  const rec = recommendNextMission({ ...state, activeMissionId: "" }, band, ALL_MISSIONS)?.mission;
  if (rec && rec.id !== mission.id) return rec;
  const done = new Set(state.evidence.filter((e) => e.transferred).map((e) => e.missionId));
  const list = missionsForBand(band);
  const at = list.findIndex((m) => m.id === mission.id);
  return [...list.slice(at + 1), ...list.slice(0, at)].find((m) => !done.has(m.id)) || null;
}

function completeCardHTML(I, mission, state) {
  const tr = ui.transferResult[mission.id];
  if (!tr?.passed) return "";
  const next = nextMissionAfter(state, mission);
  const frames = timelineFrames(state.activeDrafts[mission.id] || {}, ui.transferDraft || "");
  return html`<section class="fl-complete" role="status" aria-labelledby="flDoneTitle">
    <div class="fl-complete-stamp" aria-hidden="true">${icon("medal")}</div>
    <div class="fl-complete-copy">
      <p class="fl-kicker">${I.T("Mission complete", "Misión completa")}</p>
      <h3 id="flDoneTitle">${I.T(`You finished ${mission.title.en}!`, `¡Terminaste ${mission.title.es}!`)}</h3>
      <p>${I.T(tr.feedback.en, tr.feedback.es)}</p>
      ${timeMachineHTML(I, frames, ui.timeAt[mission.id] ?? frames.length - 1)}
      <div class="fl-action-row">
        ${
          next
            ? html`<button type="button" class="fl-primary-btn" data-fl-open="${next.id}">${I.T(`Next: ${next.title.en}`, `Siguiente: ${next.title.es}`)} ${icon("arrow-right")}</button>`
            : ""
        }
        <button type="button" class="fl-secondary-btn" data-fl-tab="explore">${I.T("Choose another mission", "Elegir otra misión")}</button>
        <button type="button" class="fl-secondary-btn" data-fl-tab="passport">${I.T("See my Passport", "Ver mi Pasaporte")}</button>
      </div>
    </div>
  </section>`;
}

function activeMissionViewHTML(I, mission, state) {
  const sys = systemMeta(mission.system);
  const verb = VERBS[mission.keyLanguageUse];
  const savedDraft = state.activeDrafts[mission.id] || {};
  const evalRes = ui.lastEval[mission.id] || null;
  const supportTier = ui.supportTierOverride[mission.id] || savedDraft.supportTier || recommendedSupportTier(state, mission.gradeBand, mission.keyLanguageUse);
  const modality = ui.modality[mission.id] || "written";
  const recKey = `fl-${mission.id}`;
  const takes = rec.takesFor(recKey);
  const steps = stepState(mission, savedDraft, evalRes);
  const tilesOK = mission.system !== "director" && (mission.scaffolds?.tier1?.en || "").includes("__");
  const mode = tilesOK ? inputModeFor(mission, savedDraft, supportTier) : "write";

  return html`<article class="fl-mission-shell" aria-labelledby="flMissionTitle">
    <header class="fl-mission-header">
      <div class="fl-mission-head-top">
        <div>
          <p class="fl-kicker">${I.T(sys.en, sys.es)} · <span class="fl-mission-verb-inline">${icon(verb.icon)} ${I.T(verb.en, verb.es)}</span></p>
          <h2 id="flMissionTitle">${I.T(mission.title.en, mission.title.es)}</h2>
        </div>
        <button type="button" class="fl-mini-btn fl-listen-btn" data-fl-speak="${mission.title.en}. ${mission.intro.en}">${icon("volume")} ${I.T("Read aloud", "Escuchar")}</button>
      </div>
      <p class="fl-mission-intro">${I.T(mission.intro.en, mission.intro.es)}</p>
      <p class="fl-mission-goal"><strong>${I.T("Your mission:", "Tu misión:")}</strong> ${I.T(mission.purpose.en, mission.purpose.es)}</p>
      ${stepTrackerHTML(I, steps)}
      <details class="fl-teacher-meta">
        <summary>${I.T("For teachers", "Para docentes")} · ${mission.keyLanguageUse} · ${mission.widaStandard}</summary>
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
                ? I.T("Your story script", "Tu guion de historia")
                : I.T("Your turn: write or say your idea", "Tu turno: escribe o di tu idea")
            }</h3>
            <span class="fl-attempt-pill">${I.T(`Try ${(ui.attemptCount[mission.id] || 0) + 1}`, `Intento ${(ui.attemptCount[mission.id] || 0) + 1}`)}</span>
          </div>
          ${goalChecklistHTML(I, mission, savedDraft.draft || "")}
          ${
            tilesOK
              ? html`<div class="fl-mode-switch" role="group" aria-label="${I.S("How do you want to answer?", "¿Cómo quieres responder?")}">
                  <button type="button" class="fl-mode-btn${mode === "tiles" ? " is-on" : ""}" data-fl-mode="tiles" aria-pressed="${mode === "tiles" ? "true" : "false"}">${icon("words")} ${I.T("Build with word tiles", "Construir con fichas")}</button>
                  <button type="button" class="fl-mode-btn${mode === "write" ? " is-on" : ""}" data-fl-mode="write" aria-pressed="${mode === "write" ? "true" : "false"}">${icon("writing")} ${I.T("Write my own way", "Escribir a mi manera")}</button>
                </div>`
              : ""
          }
          ${mode === "tiles" ? forgeHTML(I, mission, forgeValues(mission, savedDraft)) : ""}
          ${
            mode === "tiles"
              ? html`<div class="fl-forge-check">
                  <p class="fl-forge-preview" data-fl-forge-preview aria-live="polite"><span>${I.T("Your sentence:", "Tu oración:")}</span> ${savedDraft.draft || "…"}</p>
                  <button type="button" class="fl-mini-btn" data-fl-hear-draft>${icon("volume")} ${I.T("Hear it: does it make sense?", "Escúchala: ¿tiene sentido?")}</button>
                </div>`
              : ""
          }
          <label class="visually-hidden" for="flMainInput">${I.S("Write or revise your response", "Escribe o revisa tu respuesta")}</label>
          <textarea
            id="flMainInput"
            class="fl-textarea"
            rows="4"
            data-fl-draft
            ${mode === "tiles" ? "hidden" : ""}
            placeholder="${I.S("Type your idea here, or press Say it and talk...", "Escribe tu idea aquí o presiona Dilo y habla...")}"
          >${savedDraft.draft || ""}</textarea>
          <div class="fl-action-row">
            <button type="button" class="fl-primary-btn fl-test-btn" data-fl-evaluate>
              ${icon("sparkle")} ${evalRes ? I.T("Test my new version", "Probar mi nueva versión") : I.T("Test my idea", "Probar mi idea")}
            </button>
            ${voiceBtnHTML(I, "fl-draft")}
            <button type="button" class="fl-secondary-btn" data-fl-hear-draft>${icon("volume")} ${I.T("Hear my words", "Oír mis palabras")}</button>
            <button type="button" class="fl-secondary-btn fl-quiet-btn" data-fl-clear-draft>${I.T("Start over", "Empezar de nuevo")}</button>
          </div>
        </section>

        ${feedbackPanelHTML(I, evalRes, mission, state)}
      </div>

      <div class="fl-side">
      ${scanHTML(I, mission, ui.scan[mission.id])}
      ${workspaceHTML(mission, {
        I,
        usedVocab: liveGoals(mission, savedDraft.draft || "").usedVocab,
        supportTier,
        activeVocab: ui.activeVocab,
        brainstorm: savedDraft.brainstorm || "",
        canRecord: rec.canRecord(),
        isRecording: rec.isRecording(recKey),
        takes,
        modality,
      })}
      </div>
    </div>
  </article>`;
}

/** Word Tiles is the easy default way in, until the student writes freely or works at the independent level. */
function inputModeFor(mission, savedDraft, supportTier) {
  if (ui.inputMode[mission.id]) return ui.inputMode[mission.id];
  if (savedDraft.inputMode) return savedDraft.inputMode;
  if (supportTier === 3) return "write";
  return savedDraft.draft && !savedDraft.forge ? "write" : "tiles";
}

function forgeValues(mission, savedDraft) {
  if (!ui.forgeVals[mission.id]) ui.forgeVals[mission.id] = Array.isArray(savedDraft?.forge) ? [...savedDraft.forge] : [];
  return ui.forgeVals[mission.id];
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
          <span class="fl-klu-status">${k.status === "unassessed" ? I.T("Not tried yet", "Sin probar") : k.status === "independent" ? I.T("Independent", "Independiente") : I.T("Growing", "En crecimiento")}</span>
          <h3>${I.T(VERBS[klu]?.en || klu, VERBS[klu]?.es || klu)}</h3>
          <p>${
            k.count
              ? I.T(`${k.count} mission(s) · Ideas ${k.avgContent}% · Language ${k.avgLanguage}%`, `${k.count} misión(es) · Ideas ${k.avgContent}% · Lenguaje ${k.avgLanguage}%`)
              : I.T("Try a mission of this kind to fill this in.", "Prueba una misión de este tipo para completarlo.")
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
                    <span class="fl-tag">${I.T(`Help level ${e.supportTier}`, `Nivel de ayuda ${e.supportTier}`)}</span>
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
                <button type="button" role="tab" class="fl-tab" aria-selected="false" data-fl-tab="explore">${I.T("All missions", "Todas las misiones")}</button>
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
                    "Pick a mission. Write or say your idea, and watch the world change because of your words.",
                    "Elige una misión. Escribe o di tu idea y mira cómo cambia el mundo con tus palabras.",
                  )}</p>
                </div>
                ${engineHeroHTML(I, band, state)}
              </div>
              <div class="fl-hero-nav">
                ${bandPickerHTML(I, band)}
                <div class="fl-tabs" role="tablist" aria-label="${I.S("Future Language sections", "Secciones del laboratorio")}">
                  <button type="button" role="tab" class="fl-tab${ui.tab === "explore" ? " is-active" : ""}" aria-selected="${ui.tab === "explore" ? "true" : "false"}" data-fl-tab="explore">${I.T("Missions", "Misiones")}</button>
                  <button type="button" role="tab" class="fl-tab${ui.tab === "passport" ? " is-active" : ""}" aria-selected="${ui.tab === "passport" ? "true" : "false"}" data-fl-tab="passport">${I.T("My Passport", "Mi Pasaporte")}</button>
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

/**
 * Live preview: once every blank is filled, the world shows what that sentence would do, in place and without
 * recording an attempt or any evidence. Pressing Test still runs and records it. An unfinished sentence puts the
 * stage back to the last tested state.
 */
function paintStage(mission, I, previewText) {
  const root = document.querySelector("[data-fl-ws]");
  if (!mission.interaction || !root) return;
  const choice = ui.worldChoice[mission.id] ?? loadFutureState().activeDrafts[mission.id]?.worldChoice ?? "";
  const preview = Boolean(previewText);
  const sim = preview ? simulateWorld(mission, previewText, { choice }) : ui.lastEval[mission.id]?.simulation || null;
  const status = worldStatusText(mission, sim, I);
  const vis = root.querySelector(".fl-stage-visual");
  if (vis) vis.innerHTML = toHtml(renderSimWorldSVG(mission, sim, { pick: I.S, animate: false, statusText: status }));
  const line = root.querySelector(".fl-ws-status");
  if (line) line.innerHTML = `<strong>${I.S(preview ? "Preview:" : "World:", preview ? "Vista previa:" : "Mundo:")}</strong> ${status}${preview ? ` <span class="fl-ws-preview-tag">${I.S("Press Test my idea to run it for real.", "Presiona Probar mi idea para correrlo de verdad.")}</span>` : ""}`;
  root.dataset.outcome = sim?.outcome || "idle";
  root.classList.toggle("is-preview", preview);
}

/** Word Tiles changed: rebuild the sentence, keep it as the draft, and update the page in place (no rerender). */
function syncForge(mission, I) {
  const vals = ui.forgeVals[mission.id] || [];
  const frame = mission.scaffolds.tier1.en;
  const sentence = fillFrame(frame, vals);
  const ta = document.querySelector("[data-fl-draft]");
  if (ta) ta.value = sentence;
  const preview = document.querySelector("[data-fl-forge-preview]");
  if (preview) preview.lastChild.textContent = ` ${sentence || "…"}`;
  const total = (frame.match(/_{2,}/g) || []).length;
  const filled = vals.filter((v) => String(v || "").trim()).length;
  const count = document.querySelector("[data-fl-forge-count]");
  if (count) count.textContent = I.S(`${filled} of ${total} filled`, `${filled} de ${total} completos`);
  for (const inp of document.querySelectorAll("[data-fl-forge-blank]")) {
    const v = vals[Number(inp.dataset.flForgeBlank)] || "";
    if (inp.value !== v) inp.value = v;
    inp.size = Math.max(6, v.length + 2);
    inp.classList.toggle("is-filled", Boolean(v.trim()));
  }
  saveFutureState(saveDraft(loadFutureState(), mission.id, { draft: sentence, forge: [...vals], inputMode: "tiles" }));
  refreshGoals(mission, sentence, I);
  paintStage(mission, I, total > 0 && filled === total ? sentence : "");
}

/** Speech arrives: show it in the box it belongs to, live, and keep it editable. */
async function runVoice(id, mission, ctx, I) {
  const target = id === "fl-transfer" ? "[data-fl-transfer-input]" : id === "fl-draft" ? "[data-fl-draft]" : null;
  if (id === "fl-draft" && (ui.inputMode[mission.id] || "") !== "write") {
    ui.inputMode[mission.id] = "write";
    ctx.rerender();
  }
  const box = target ? document.querySelector(target) : null;
  ui.dictBase = box ? box.value.trim() : "";
  await toggleDictation(id, {
    I,
    onText: (text) => {
      if (id === "fl-echo") {
        // One sentence, then stop on a short pause so the student does not have to find a stop button.
        clearTimeout(ui.echoTimer);
        if (text) ui.echoTimer = setTimeout(() => dictating(id) && runVoice(id, mission, ctx, I), 1400);
        return;
      }
      const el = document.querySelector(target);
      if (!el) return;
      el.value = `${ui.dictBase}${ui.dictBase && text ? " " : ""}${text}`;
      if (id === "fl-draft") refreshGoals(mission, el.value, I);
    },
    onDone: (text) => {
      if (id === "fl-echo") {
        ui.echo[mission.id] = { ...(ui.echo[mission.id] || {}), said: text, open: true };
      } else if (id === "fl-draft") {
        const el = document.querySelector(target);
        const draft = el ? el.value : `${ui.dictBase} ${text}`.trim();
        if (text) ui.modality[mission.id] = "spoken";
        saveFutureState(saveDraft(loadFutureState(), mission.id, { draft, inputMode: "write" }));
      } else {
        const el = document.querySelector(target);
        ui.transferDraft = el ? el.value : ui.transferDraft;
      }
      ctx.rerender();
    },
  });
  ctx.rerender();
}

export function onInput(e, ctx) {
  const mission = ui.activeMissionId ? missionById(ui.activeMissionId) : null;
  if (!mission) return;

  const blank = e.target.closest?.("[data-fl-forge-blank]");
  if (blank) {
    const idx = Number(blank.dataset.flForgeBlank);
    const vals = forgeValues(mission, loadFutureState().activeDrafts[mission.id]);
    vals[idx] = blank.value;
    ui.forgeFocus[mission.id] = idx;
    syncForge(mission, i18nFor(ctx));
    return;
  }

  const timeSlider = e.target.closest?.("[data-fl-time]");
  if (timeSlider) {
    const at = Number(timeSlider.value);
    ui.timeAt[mission.id] = at;
    const frames = timelineFrames(loadFutureState().activeDrafts[mission.id] || {}, ui.transferDraft || "");
    const f = frames[at];
    const I = i18nFor(ctx);
    if (f) {
      const text = document.querySelector("[data-fl-time-text]");
      if (text) text.textContent = `“${f.text}”`;
      timeSlider.setAttribute("aria-valuetext", I.S(...TIME_LABELS[f.id]));
      document.querySelectorAll(".fl-tm-ticks li").forEach((li, n) => li.classList.toggle("is-on", n === at));
    }
    return;
  }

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
    refreshGoals(mission, draftInput.value, i18nFor(ctx));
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

  const verbBtn = e.target.closest?.("[data-fl-verb]");
  if (verbBtn) {
    ui.verbFilter = verbBtn.dataset.flVerb;
    ctx.rerender();
    document.querySelector(`[data-fl-verb="${ui.verbFilter}"]`)?.focus();
    return true;
  }

  if (e.target.closest?.("[data-fl-show-all]")) {
    ui.showAllCards = true;
    const before = document.querySelectorAll(".fl-mcard").length;
    ctx.rerender();
    // Move focus to the first card that was not on screen before, so a keyboard user lands on something new.
    document.querySelectorAll(".fl-mcard-open")[before]?.focus();
    return true;
  }

  if (e.target.closest?.("[data-fl-reset-pick]")) {
    ui.verbFilter = "all";
    ui.systemFilter = "all";
    ctx.rerender();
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

  const blankClick = e.target.closest?.("[data-fl-forge-blank]");
  if (blankClick) {
    ui.forgeFocus[mission.id] = Number(blankClick.dataset.flForgeBlank);
    return true;
  }

  const modeBtn = e.target.closest?.("[data-fl-mode]");
  if (modeBtn) {
    const mode = modeBtn.dataset.flMode === "write" ? "write" : "tiles";
    ui.inputMode[mission.id] = mode;
    saveFutureState(saveDraft(loadFutureState(), mission.id, { inputMode: mode }));
    ctx.rerender();
    (mode === "write" ? document.querySelector("[data-fl-draft]") : document.querySelector("[data-fl-forge-blank]"))?.focus();
    return true;
  }

  const tile = e.target.closest?.("[data-fl-tile]");
  if (tile) {
    const vals = forgeValues(mission, loadFutureState().activeDrafts[mission.id]);
    const blanks = [...document.querySelectorAll("[data-fl-forge-blank]")];
    if (!blanks.length) return true;
    let at = ui.forgeFocus[mission.id];
    if (!(at >= 0 && at < blanks.length)) at = blanks.findIndex((_, i) => !String(vals[i] || "").trim());
    if (at < 0) at = blanks.length - 1;
    const wasEmpty = !String(vals[at] || "").trim();
    vals[at] = dropWord(vals[at], tile.dataset.flTile);
    // Fill-and-move-on: after filling an empty blank, the next tapped word goes into the next empty blank.
    const nextEmpty = blanks.findIndex((_, i) => i > at && !String(vals[i] || "").trim());
    ui.forgeFocus[mission.id] = wasEmpty && nextEmpty >= 0 ? nextEmpty : at;
    syncForge(mission, I);
    announce(I.S(`Added “${tile.dataset.flTile}” to blank ${at + 1}.`, `Se agregó “${tile.dataset.flTile}” al espacio ${at + 1}.`));
    return true;
  }

  const voiceBtn = e.target.closest?.("[data-fl-voice]");
  if (voiceBtn) {
    await runVoice(voiceBtn.dataset.flVoice, mission, ctx, I);
    return true;
  }

  const scanPick = e.target.closest?.("[data-fl-scan-pick]");
  if (scanPick) {
    const sc = ui.scan[mission.id] || { round: 0 };
    const r = scanRounds(mission)[sc.round || 0];
    if (r && scanPick.dataset.flScanPick === r.word) {
      ui.scan[mission.id] = { round: (sc.round || 0) + 1, wrong: "", open: true };
      announce(I.S(`Yes! ${r.word}.`, `¡Sí! ${r.word}.`));
    } else {
      ui.scan[mission.id] = { ...sc, wrong: scanPick.dataset.flScanPick, open: true };
    }
    ctx.rerender();
    document.querySelector(".fl-scan-choice, [data-fl-scan-restart]")?.focus();
    return true;
  }

  if (e.target.closest?.("[data-fl-scan-restart]")) {
    ui.scan[mission.id] = { round: 0, wrong: "", open: true };
    ctx.rerender();
    document.querySelector(".fl-scan-choice")?.focus();
    return true;
  }

  if (e.target.closest?.("[data-fl-echo-next]")) {
    const ec = ui.echo[mission.id] || {};
    ui.echo[mission.id] = { idx: (ec.idx || 0) + 1, said: "", open: true };
    ctx.rerender();
    return true;
  }

  const transferWord = e.target.closest?.("[data-fl-transfer-word]");
  if (transferWord) {
    const ta = document.querySelector("[data-fl-transfer-input]");
    if (ta) {
      const sep = ta.value && !ta.value.endsWith(" ") ? " " : "";
      ta.value = `${ta.value}${sep}${transferWord.dataset.flTransferWord} `;
      ui.transferDraft = ta.value;
      ui.transferBank[mission.id] = true;
      ta.focus();
    }
    return true;
  }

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

  if (e.target.closest?.("[data-fl-hear-draft]")) {
    const ta = document.querySelector("[data-fl-draft]");
    const text = ta?.value.trim();
    if (text) speak(text, { lang: "en-US", rate: ctx.prefs?.rate || 0.92 });
    else announce(I.S("Write something first, then you can hear it.", "Escribe algo primero y luego podrás oírlo."));
    return true;
  }

  if (e.target.closest?.("[data-fl-focus-draft]")) {
    const blank = document.querySelector("[data-fl-forge-blank]");
    if (blank && ui.lastTiles[mission.id]) {
      blank.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "center" });
      blank.focus({ preventScroll: true });
      return true;
    }
    const ta = document.querySelector("[data-fl-draft]");
    ta?.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "center" });
    ta?.focus({ preventScroll: true });
    return true;
  }

  if (e.target.closest?.("[data-fl-clear-draft]")) {
    delete ui.prevDraft[mission.id];
    delete ui.lastDraft[mission.id];
    delete ui.transferResult[mission.id];
    const state = loadFutureState();
    saveFutureState(saveDraft(state, mission.id, { draft: "", forge: [] }));
    ui.forgeVals[mission.id] = [];
    ui.forgeFocus[mission.id] = 0;
    delete ui.transferBank[mission.id];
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
    ui.prevDraft[mission.id] = ui.lastDraft[mission.id] || "";
    ui.lastDraft[mission.id] = text;

    let state = loadFutureState();
    const existing = state.activeDrafts[mission.id] || {};
    state = saveDraft(state, mission.id, {
      draft: text,
      initialDraft: existing.initialDraft || text,
      revisedDraft: attempt >= 2 ? text : existing.revisedDraft || "",
    });
    // A sentence built from Word Tiles is the full tier-1 frame, so it counts as the most supported work and
    // never nudges the student toward the no-frame level.
    const builtFromTiles = Boolean(document.querySelector("[data-fl-forge]"));
    ui.lastTiles[mission.id] = builtFromTiles;
    const supportTier = builtFromTiles ? 1 : ui.supportTierOverride[mission.id] || existing.supportTier || recommendedSupportTier(state, mission.gradeBand, mission.keyLanguageUse);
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
    announce(I.S(`Ideas ${result.contentScore} percent, language ${result.languageScore} percent.`, `Ideas ${result.contentScore} por ciento, lenguaje ${result.languageScore} por ciento.`));
    ctx.rerender();
    // Bring the result into view so the student sees what their words did.
    document.querySelector(".fl-feedback")?.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "nearest" });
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
      const supportTier = ui.transferBank[mission.id] ? 1 : ui.supportTierOverride[mission.id] || existing.supportTier || recommendedSupportTier(state, mission.gradeBand, mission.keyLanguageUse);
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
    if (tr.passed) {
      const card = document.querySelector(".fl-complete");
      card?.setAttribute("tabindex", "-1");
      card?.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });
      card?.focus({ preventScroll: true });
    }
    return true;
  }

  return false;
}

export function unmount() {
  cancelDictation();
  stopSpeech();
  void rec.stop();
}
