// Future Language Lab — Flagship Language-to-Action Learning Environment (/access-practice-lab/future-language)
// All 6 flagship systems tailored across K, Grade 1, Grades 2–3, Grades 3–5, and Grades 6–8:
//   1. Living Language Worlds       4. Voice-to-Meaning Laboratory
//   2. Language-Powered Simulations 5. Language Director Studio
//   3. Intelligent Character Encounters 6. Future Problem-Solving Council
// Centerpiece: Language-to-Action Engine — student words visibly transform worlds, test models,
// shift character decisions, direct storyboards, and persuade stakeholders.

import { syncCompanionBand } from "../future-language/companion-band.js";
import { BAND_INFO, normalizeBand } from "../bands.js";
import { crumbsHTML } from "../components.js";
import { doorById } from "../future-language/hub-top.js";
import { labBarHTML, labHref, onBarClick } from "../future-language/lab-bar.js";
import { i18nFor } from "../i18n.js";
import * as rec from "../recorder.js";
import { playRecording, speak, stop as stopSpeech } from "../speech.js";
import { BASE, announce, ensureStylesheet, html, icon, raw, toHtml } from "../util.js";
import {
  evaluateResponse,
  evaluateTransfer,
  normalize,
  parseLanguageActions,
  runSimulationModel,
} from "../future-language/action-engine.js";
import {
  ALL_MISSIONS,
  missionById,
  missionsForBand,
  systemMeta,
} from "../future-language/catalog.js";
import {
  appendConnector,
  calibrationHTML,
  confidenceHTML,
  stretchHTML,
} from "../future-language/boost.js";
import {
  bringBack,
  listenText,
  MIN_SENTENCE_WORDS,
  nextGapText,
  postponeComeback,
  saveComeback,
  sentenceUses,
  seedComeback,
  loadComeback,
} from "../future-language/comeback.js";
import {
  addLine,
  dropLine,
  hasLine,
  lineToKeep,
  loadLines,
  saveLines,
} from "../future-language/keep-lines.js";
import { missionHasArt, sceneHTML } from "../future-language/mission-art.js";
import { bindDepth } from "../future-language/depth.js";
import {
  curveballHTML,
  curveballPassed,
  gardenHTML,
  growGarden,
  loadGarden,
  rollCurveball,
  saveGarden,
  wordsUsed,
} from "../future-language/twist.js";
import { chooseListenerMessage, listenerCheckHTML } from "../future-language/listener-check.js";
import { renderEngineSVG } from "../future-language/illustrations.js";
import { worldStageHTML } from "../future-language/worlds-hotspots.js";
import { benchHTML, bindBench } from "../future-language/site-lab.js";
import {
  celebrateNewGoals,
  liveStageUpdate,
  sfxToggleHTML,
} from "../future-language/stage-live.js";
import {
  simulationStageHTML,
  toggleSimSnapshot,
  updateSimulationSVG,
} from "../future-language/sim-animator.js";
import { BAND_PROFILE, GRADE_BANDS, SYSTEMS } from "../future-language/schema.js";
import {
  loadFutureState,
  recommendNextMission,
  recommendedSupportTier,
  recordEvidence,
  saveDraft,
  saveFutureState,
} from "../future-language/state.js";
import { bindVocabZoneHover, workspaceHTML } from "../future-language/workspace.js";
import { levelHelpHTML } from "../future-language/level-supports.js";
import { simulateWorld } from "../future-language/world-sim.js";
import { simStageHTML, worldStatusText } from "../future-language/world-stage.js";
import { patchSimWorld } from "../future-language/world-scenes.js";
import { waxSealHTML } from "../future-language/passport-atlas.js";
import { passportViewHTML } from "../future-language/passport-view.js";
import { speakAsCharacter, startPartnerRive } from "../future-language/partner-rive.js";
import { engineValues, labProgress } from "../future-language/engine-progress.js";
import {
  VERBS,
  bandPickerHTML,
  exploreViewHTML,
  missionCoverHTML,
} from "../future-language/hub-view.js";
import {
  hasLiveArt,
  liveAnnouncement,
  liveCardHTML,
  storyLines,
  worldSummary,
} from "../future-language/live-card.js";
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
  bindTileDrag,
  timeMachineFrameHTML,
  timeMachineHTML,
  timelineFrames,
  voiceBtnHTML,
} from "../future-language/power-tools.js";
import {
  encounterStageHTML,
} from "../future-language/encounter-stage.js";
import { createVoiceRibbon, karaokeSpeak, voiceStageHTML } from "../future-language/voice-stage.js";
import {
  directorStageHTML,
  sceneBoxesHTML,
  playFilm,
  showAct,
  updateDirectorLive,
} from "../future-language/director-stage.js";
import { addTurn, talkHTML } from "../future-language/talk.js";
import { councilStageHTML } from "../future-language/council-stage.js";
import {
  bindCouncilSupports,
  councilHTML,
  isLoopMission,
  onCouncilEvent,
  onCouncilInput,
} from "../future-language/loop-council.js";
import {
  bindSeqSupports,
  isSeqMission,
  onSeqEvent,
  onSeqInput,
  seqHTML,
} from "../future-language/loop-seq.js";
import { cancelDictation, dictating, dictationMode, toggleDictation } from "../dictation-ui.js";
import {
  bindAmbientPause,
  burstCelebration,
  burstFor,
  choreographEval,
  flyToken,
  reducedMotion,
  resetCausalBeams,
} from "../future-language/stage-motion.js";
import * as sfx from "../future-language/sfx.js";
import { bindImmersion, immersionLayers } from "../future-language/immersion.js";
import { missionDomains } from "../future-language/domains.js";

// Ephemeral in-memory UI state per mounted session (persisted drafts live in localStorage via state.js)
const ui = {
  tab: "explore", // "explore" | "mission" | "passport"
  routeApplied: false,
  systemFilter: "all",
  verbFilter: "all", // Key Language Use chosen on the hub ("all" | "Explain" | ...)
  domainFilter: "all", // Language domain chosen on the hub ("all" | listening | reading | speaking | writing)
  door: "", // which list is open on the hub (hub-top.js DOORS); "" is the front page
  wsOpen: false, // the word-help panel stays open once a student opens it
  filterOpen: false, // the missions filter stays open while a student is using it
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
  directorAct: {}, // missionId -> act shown in the theater (0..2)
  worldGrow: {}, // missionId -> concept ids newly triggered by the last test (their scene parts grow in once)
  lastEval: {}, // missionId -> evalResult
  prevEval: {}, // missionId -> evalResult
  attemptCount: {}, // missionId -> number
  transferResult: {}, // missionId -> evalTransfer
  modality: {}, // missionId -> "written" | "spoken"
  recordingMission: "",
  supportTierOverride: {}, // missionId -> 1 | 2 | 3
  moreTry: {}, // missionId -> the student opened "More things to try"
  stepAt: {}, // missionId -> index of the step the student last jumped to
  tierLinkApplied: "", // "<missionId>:<tier>" of the ?tier= link already applied
  copyStatus: "",
  worldChoice: {}, // missionId -> option/claim id chosen in a world-simulation mission
  artHidden: null, // null = follow reduced motion; true/false once the student chooses
  simAnimate: {}, // missionId -> true only for the render right after a submitted draft
  lastTiles: {}, // missionId -> true when the draft last tested was built from Word Tiles
  transferBank: {}, // missionId -> true once a transfer word-bank tile was tapped (counts as supported work)
  inputMode: {}, // missionId -> "tiles" | "write" (Word Tiles is the easy default way in)
  forgeVals: {}, // missionId -> string[] (one per blank in the tier-1 frame)
  forgeFocus: {}, // missionId -> index of the blank a tapped word goes into
  scan: {}, // missionId -> { round, wrong, open }
  echo: {}, // missionId -> { idx, said, open }
  curve: {}, // missionId -> { roll, base, result } once the student rolled a Curveball
  gardenSeen: {}, // missionId -> Set of vocabulary words already grown this session
  gardenGrown: {}, // missionId -> words that grew on the latest test
  garden3d: {}, // missionId -> true once the student opened the 3D garden (it re-opens after each test)
  confAtTest: {}, // missionId -> Sure-meter value (1..3) the student gave before the latest test
  timeAt: {}, // missionId -> Time Machine slider position
  dictBase: "", // draft text that was there when dictation started
  goalHits: {}, // missionId -> Set of goal keys already met (so a goal ticks and beams once, when it is newly met)
  comebackDone: null, // { word, next } after a word came back on the hub, so the card can say what just happened
  tour: null, // { timer, pins, i, btn } while a student walks the clue markers
};

/** Is the student dictating or recording right now? (Ambient stage motion pauses while they do.) */
function composingBusy() {
  return Boolean(dictationMode()) || rec.isRecording(`fl-${ui.activeMissionId}`);
}

/**
 * A mission link carries its own grade. When the address names no grade, the mission's own band wins, so a shared link
 * always opens the mission instead of another grade's list. A grade the student picks is in the address and still wins.
 */
function currentBand(ctx) {
  const routed = ctx.route?.grades ? null : missionById(ctx.route?.missionId);
  return routed?.gradeBand || normalizeBand(ctx.band) || "3-5";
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
    ui.directorBeats[mission.id] =
      savedDraft?.beats?.length === 3
        ? [...savedDraft.beats]
        : [...(mission.starterBeats || ["", "", ""])];
  }
  return ui.directorBeats[mission.id];
}

const storyOf = (beats) => beats.filter(Boolean).join(" ").trim();

/** The scene box that help words and the microphone write into: the last one used, or the scene on screen. */
const sceneBox = (mission) =>
  document.querySelector(`[data-fl-beat="${ui.directorAct[mission.id] || 0}"]`);

/** Shows scene `idx` on the film and marks its box. */
function goToScene(mission, idx) {
  ui.directorAct[mission.id] = idx;
  showAct(document.querySelector(".fl-director-stage"), idx);
}

/** A sentence starter opens its own scene: First is scene 1, Next is scene 2, Finally is scene 3. */
function openSceneFor(mission, text) {
  const f = text.trim();
  if (/^(first|at first|one day|once)\b/i.test(f)) goToScene(mission, 0);
  else if (/^(next|then|suddenly|but)\b/i.test(f)) goToScene(mission, 1);
  else if (/^(finally|at last|in the end)\b/i.test(f)) goToScene(mission, 2);
}

/** Adds a tapped word or starter to the open answer box. In a story that is the scene in use. */
function addToAnswer(mission, text, I) {
  const isStarter = /[A-Z].*\s|,$/.test(text.trim());
  if (mission.system === "director" && isStarter) openSceneFor(mission, text);
  const scene = mission.system === "director" ? sceneBox(mission) : null;
  const box = scene || document.querySelector("[data-fl-draft]");
  if (!box) return;
  // A scene that still ends in its starter dots continues from there; an untouched starter makes way for a new one.
  const untouched =
    scene && box.value.trim() === String(mission.starterBeats?.[Number(scene.dataset.flBeat)] || "").trim();
  const before = scene
    ? isStarter && untouched
      ? ""
      : box.value.replace(/\s*(…|\.{3})\s*$/, "")
    : box.value;
  box.value = `${before}${before && !before.endsWith(" ") ? " " : ""}${text} `;
  if (scene) box.dispatchEvent(new Event("input", { bubbles: true }));
  else {
    saveFutureState(saveDraft(loadFutureState(), mission.id, { draft: box.value }));
    refreshGoals(mission, box.value, I);
  }
  box.focus();
  box.setSelectionRange(box.value.length, box.value.length);
}

/** The painted opening scene, for missions whose stage is a working model. Shown on Look; the model takes over on Write. */
function openingSceneHTML(I, mission) {
  if (mission.system === "encounters" || (mission.system === "worlds" && !mission.interaction)) return "";
  return missionHasArt(mission.id) ? html`<div class="fl-scene">${sceneHTML(mission.id, { I })}</div>` : "";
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

  // 1. LIVING LANGUAGE WORLDS — layered diorama, clue pins on the picture, field note (worlds-hotspots.js)
  if (mission.system === "worlds") {
    const grow = ui.worldGrow[mission.id] || [];
    ui.worldGrow[mission.id] = [];
    // The Field Test Bench (site-lab.js) follows the diorama for scenes that have a model (lunar, city).
    return html`${worldStageHTML(mission, {
      I,
      triggered,
      discovered: ui.discoveredClues[mission.id] || [],
      summary: `${I.S(mission.title.en, mission.title.es)}: ${worldSummary(mission, evalRes, I, {})}`,
      grow: reducedMotion() ? [] : grow,
      state: evalRes?.worldState || "initial",
    })}${raw(evalRes ? benchHTML(mission, I) : "")}`;
  }

  // 2. LANGUAGE-POWERED SIMULATIONS — sliders patch the drawing in place (sim-animator.js)
  if (mission.system === "simulations") {
    const vars = getSimVars(mission, savedDraft);
    return simulationStageHTML(mission, {
      I,
      vars,
      out: runSimulationModel(mission.modelId, vars),
      triggered,
    });
  }

  // 3. INTELLIGENT CHARACTER ENCOUNTERS — visual-novel stage (encounter-stage.js)
  if (mission.system === "encounters")
    return encounterStageHTML(mission, {
      I,
      evalRes,
      liveHits: liveHitIds(mission, savedDraft?.draft),
    });

  // 4. VOICE-TO-MEANING LABORATORY — karaoke models, meaning constellation, voice ribbon (voice-stage.js)
  if (mission.system === "voice")
    return voiceStageHTML(mission, { I, triggered, takes: rec.takesFor(`fl-${mission.id}`) });

  // 5. LANGUAGE DIRECTOR STUDIO — 16:9 animatic theater (director-stage.js)
  if (mission.system === "director") {
    return directorStageHTML(mission, {
      I,
      setting: ui.directorSetting[mission.id] || mission.settings?.[0] || "Stage",
      mood: ui.directorMood[mission.id] || mission.moods?.[0] || "bright",
      beats: getBeats(mission, savedDraft),
      act: ui.directorAct[mission.id] || 0,
    });
  }

  // 6. FUTURE PROBLEM-SOLVING COUNCIL — chamber arena (council-stage.js)
  return councilStageHTML(mission, {
    I,
    choice: ui.councilChoice[mission.id] || mission.options?.[0]?.id || "",
    twistOpen: Boolean(ui.councilTwistShown[mission.id]),
    draft: String(savedDraft?.draft || ""),
  });
}

/** Concept ids the current draft already reaches (same matcher the engine scores with). */
function liveHitIds(mission, text) {
  return text ? parseLanguageActions(text, mission).triggeredActions.map((x) => x.id) : [];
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
  const seen =
    (ui.discoveredClues[mission.id] || []).length > 0 ||
    Boolean(ui.worldChoice[mission.id] ?? savedDraft.worldChoice);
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

// Where each step lives on the page, so the rail and the next-step bar can jump straight to it.
const STEP_TARGET = Object.freeze({
  look: "flWorldStage",
  write: "flResponseBox",
  test: "flFeedback",
  revise: "flResponseBox",
  transfer: "flTransferInput",
});

function stepTrackerHTML(I, steps, at) {
  return html`<ol class="fl-steps" aria-label="${I.S("Mission steps", "Pasos de la misión")}">
    ${STEPS.map(([id, en, es], i) => {
      const isDone = steps.done[id];
      const isNow = at === i;
      return html`<li
        class="fl-step${isDone ? " is-done" : ""}${isNow ? " is-now" : ""}"
        ${isNow ? raw('aria-current="step"') : ""}
      >
        <button type="button" class="fl-step-btn" data-fl-jump="${STEP_TARGET[id]}" data-fl-step="${i}">
          <span class="fl-step-dot" aria-hidden="true">${isDone ? "✓" : i + 1}</span>
          <span class="fl-step-name">${I.T(en, es)}</span>
          ${isDone ? html`<span class="visually-hidden">${I.S("(done)", "(hecho)")}</span>` : ""}
        </button>
      </li>`;
    })}
  </ol>`;
}

// One step fills the screen at a time. The step changes only when the student moves (a step button, Back, Next or
// Test), never because a click on the picture finished a step: the page must not swap under them.
function stepAtFor(missionId, steps) {
  const current = STEPS.findIndex(([sid]) => sid === steps.current);
  if (ui.stepAt[missionId] === undefined) ui.stepAt[missionId] = current < 0 ? STEPS.length - 1 : current;
  // Steps 3 to 5 need a tested answer, and the new challenge opens when the answer is ready for it.
  const last = !steps.done.test ? 1 : steps.done.revise || steps.done.transfer ? 4 : 3;
  return Math.min(ui.stepAt[missionId], last);
}

/** Show one step of the open mission in place: no re-render, so typed words, sound and focus are safe. */
function showStep(I, mission, at) {
  ui.stepAt[mission.id] = at;
  const draft = loadFutureState().activeDrafts[mission.id] || {};
  const steps = stepState(mission, draft, ui.lastEval[mission.id] || null);
  const now = stepAtFor(mission.id, steps);
  document.querySelector(".fl-mission-shell")?.setAttribute("data-fl-view", STEPS[now][0]);
  const bar = document.getElementById("flNextBar");
  if (bar) bar.outerHTML = toHtml(nextStepBarHTML(I, steps, mission.id));
  const rail = document.querySelector(".fl-mission-shell .fl-steps");
  if (rail) rail.outerHTML = toHtml(stepTrackerHTML(I, steps, now));
  return now;
}

/** The answer box is on two steps; from anywhere else, go to the one that fits. */
function showAnswerStep(I, mission) {
  const view = document.querySelector(".fl-mission-shell")?.dataset.flView;
  if (view !== "write" && view !== "revise") showStep(I, mission, ui.lastEval[mission.id] ? 3 : 1);
}

/** The bar under the task: Back, then the one thing to do now. On the two writing steps that is Test. */
function nextStepBarHTML(I, steps, missionId) {
  const at = stepAtFor(missionId, steps);
  const id = STEPS[at][0];
  const prev = at > 0 ? STEPS[at - 1] : null;
  const writing = id === "write" || id === "revise";
  const open = at === 0 || (at >= 2 && at < (steps.done.revise ? 4 : 3));
  // An answer that already works goes straight on; "Make it stronger" stays one tap away in the step list.
  const to = at === 2 && steps.done.revise ? 4 : at + 1;
  const next = open ? STEPS[to] : null;
  return html`<div class="fl-nextstep no-print" id="flNextBar" role="group" aria-label="${I.S("Move through the mission", "Avanzar en la misión")}">
    ${
      prev
        ? html`<button type="button" class="fl-secondary-btn fl-nextstep-back" data-fl-jump="${STEP_TARGET[prev[0]]}" data-fl-step="${at - 1}">
            ${icon("arrow-left")} ${I.T("Back", "Atrás")}
          </button>`
        : ""
    }
    <span class="fl-nextstep-gap"></span>
    ${
      next
        ? html`<button type="button" class="fl-primary-btn fl-nextstep-go" data-fl-jump="${STEP_TARGET[next[0]]}" data-fl-step="${to}">
            ${NEXT_LABEL[next[0]] ? I.T(...NEXT_LABEL[next[0]]) : I.T(next[1], next[2])} ${icon("arrow-right")}
          </button>`
        : ""
    }
    <button type="button" class="${writing && next ? "fl-secondary-btn" : "fl-primary-btn"} fl-test-btn" id="flTestBtn" data-fl-evaluate ${writing ? "" : raw("hidden")}>
      ${icon("sparkle")}
      ${steps.done.test ? I.T("Test again", "Probar otra vez") : I.T("Test my idea", "Probar mi idea")}
    </button>
  </div>`;
}

// What the forward button says: the thing the student is about to do.
const NEXT_LABEL = Object.freeze({
  write: ["Answer", "Responder"],
  revise: ["Make it stronger", "Mejorarlo"],
  transfer: ["New challenge", "Nuevo reto"],
});

/**
 * The picture is shown unless the student hid it. Calm motion quiets the animation (stage-motion.js and the CSS), it does not
 * remove the scene: the Look step's clues sit on that picture, and hiding it left an empty box with invisible buttons.
 */
function artIsHidden() {
  return ui.artHidden === true;
}

const lowerFirst = (t) => String(t || "").replace(/^\p{Lu}(?=\p{Ll})/u, (c) => c.toLowerCase());
// A partner's question reads as a goal without its speaker tag ("Mateo asks: ...").
const goalText = (t) =>
  String(t || "").replace(/^[^:?!]{1,40}\s(asks|says|pregunta|dice):\s*/i, "");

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
  const met =
    g.concepts.filter((c) => c.hit).length +
    g.features.filter((f) => f.hit).length +
    (g.words >= g.minWords ? 1 : 0);
  const total = g.concepts.length + g.features.length + 1;
  const speakList = [
    ...mission.rubric.contentConcepts.map((c) => (c.concernPrompt || c.hint).en),
    ...mission.rubric.languageFeatures.map((f) => f.modelCue.en),
  ].join(" ");
  const next = nextGoal(I, mission, g);
  return html`<div
    class="fl-goals"
    data-fl-goals
    style="--fl-sig:${Math.round((met / total) * 100)}%"
  >
    <div class="fl-goals-head">
      <span class="fl-goals-ring" aria-hidden="true"></span>
      <span class="fl-goals-count" data-fl-goals-count
        >${I.T(`${met} of ${total}`, `${met} de ${total}`)}</span
      >
      <p class="fl-goal-next" data-fl-goal-next aria-live="polite">${next}</p>
      <button type="button" class="fl-mini-btn" data-fl-speak="${speakList}">
        ${icon("volume")}<span class="visually-hidden"
          >${I.S("Listen to the goals", "Escuchar las metas")}</span
        >
      </button>
    </div>
    <details class="fl-goals-all">
      <summary>${I.T(`See all ${total} goals`, `Ver las ${total} metas`)}</summary>
      <ul class="fl-goal-list">
        ${mission.rubric.contentConcepts.map((c, i) => {
          const hit = g.concepts[i].hit;
          return html`<li class="fl-goal${hit ? " is-hit" : ""}" data-fl-goal="c:${c.id}">
            <span class="fl-goal-box" aria-hidden="true">${hit ? "✓" : ""}</span>
            <span
              >${I.T(goalText((c.concernPrompt || c.hint).en), goalText((c.concernPrompt || c.hint).es))}</span
            >
            <span class="visually-hidden" data-fl-goal-sr
              >${hit ? I.S("(done)", "(hecho)") : I.S("(not yet)", "(todavía no)")}</span
            >
          </li>`;
        })}
        ${mission.rubric.languageFeatures.map((f, i) => {
          const hit = g.features[i].hit;
          return html`<li
            class="fl-goal fl-goal--lang${hit ? " is-hit" : ""}"
            data-fl-goal="f:${f.id}"
          >
            <span class="fl-goal-box" aria-hidden="true">${hit ? "✓" : ""}</span>
            <span>${I.T(`Use ${lowerFirst(f.label.en)}`, `Usa ${lowerFirst(f.label.es)}`)}</span>
            <span class="visually-hidden" data-fl-goal-sr
              >${hit ? I.S("(done)", "(hecho)") : I.S("(not yet)", "(todavía no)")}</span
            >
          </li>`;
        })}
        <li
          class="fl-goal fl-goal--len${g.words >= g.minWords ? " is-hit" : ""}"
          data-fl-goal="len"
        >
          <span class="fl-goal-box" aria-hidden="true">${g.words >= g.minWords ? "✓" : ""}</span>
          <span
            >${I.T(`Use at least ${g.minWords} words`, `Usa al menos ${g.minWords} palabras`)}
            <span class="fl-goal-words" data-fl-words
              >(${I.T(`${g.words} so far`, `${g.words} hasta ahora`)})</span
            ></span
          >
          <span class="visually-hidden" data-fl-goal-sr
            >${g.words >= g.minWords ? I.S("(done)", "(hecho)") : I.S("(not yet)", "(todavía no)")}</span
          >
        </li>
      </ul>
    </details>
  </div>`;
}

/** One goal at a time: the first thing the words still need, in plain words. */
function nextGoal(I, mission, g) {
  const c = mission.rubric.contentConcepts.find((_, i) => !g.concepts[i].hit);
  if (c)
    return I.S(
      `Next: ${goalText((c.concernPrompt || c.hint).en)}`,
      `Siguiente: ${goalText((c.concernPrompt || c.hint).es)}`,
    );
  const f = mission.rubric.languageFeatures.find((_, i) => !g.features[i].hit);
  if (f)
    return I.S(`Next: use ${lowerFirst(f.label.en)}`, `Siguiente: usa ${lowerFirst(f.label.es)}`);
  if (g.words < g.minWords)
    return I.S(
      `Next: add a few more words (${g.words} of ${g.minWords})`,
      `Siguiente: agrega unas palabras más (${g.words} de ${g.minWords})`,
    );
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
    li.querySelector("[data-fl-goal-sr]").textContent = hit
      ? I.S("(done)", "(hecho)")
      : I.S("(not yet)", "(todavía no)");
  };
  for (const c of g.concepts) mark(`[data-fl-goal="c:${c.id}"]`, c.hit);
  for (const f of g.features) mark(`[data-fl-goal="f:${f.id}"]`, f.hit);
  mark('[data-fl-goal="len"]', g.words >= g.minWords);
  const w = root.querySelector("[data-fl-words]");
  if (w) w.textContent = `(${I.S(`${g.words} so far`, `${g.words} hasta ahora`)})`;
  const met =
    g.concepts.filter((c) => c.hit).length +
    g.features.filter((f) => f.hit).length +
    (g.words >= g.minWords ? 1 : 0);
  const total = g.concepts.length + g.features.length + 1;
  const count = root.querySelector("[data-fl-goals-count]");
  if (count) count.textContent = I.S(`${met} of ${total}`, `${met} de ${total}`);
  root.style.setProperty("--fl-sig", `${Math.round((met / total) * 100)}%`);
  const next = root.querySelector("[data-fl-goal-next]");
  const nextText = nextGoal(I, mission, g);
  if (next && next.textContent !== nextText) next.textContent = nextText;
  // Mission words the student has used glow in the word list.
  const used = new Set(g.usedVocab.map((w) => String(w).toLowerCase()));
  for (const pill of document.querySelectorAll("[data-fl-vocab]"))
    pill.classList.toggle("is-used", used.has(String(pill.dataset.flVocab).toLowerCase()));
  celebrateNewGoals(mission, g, root, ui.goalHits);
  liveStageUpdate(mission, text, g, ui.lastEval[mission.id]);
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

/** The listener's answer arrives one sentence at a time (instant under calm motion; the words are already on the page). */
function revealReply(el) {
  if (!el || reducedMotion() || typeof el.animate !== "function") return;
  el.querySelectorAll(".fl-say").forEach((line, i) =>
    line.animate(
      [
        // A tint that fades, never the text itself: the words stay fully readable from the first frame.
        { backgroundColor: "#ffe9ad", boxShadow: "0 0 0 4px #ffe9ad" },
        { backgroundColor: "transparent", boxShadow: "0 0 0 4px transparent" },
      ],
      { duration: 1100, delay: i * 500, easing: "ease-out" },
    ),
  );
}

function meterHTML(label, value) {
  return html`<div class="fl-meter-bar">
    <span class="fl-meter-label">${label}</span>
    <span class="fl-meter-track" role="img" aria-label="${label}: ${value}%"
      ><span class="fl-meter-fill" style="inline-size:${value}%"></span
    ></span>
    <span class="fl-meter-val">${value}%</span>
  </div>`;
}

function feedbackPanelHTML(I, evalRes, mission, state) {
  if (!evalRes) return "";
  const prevDraft = ui.prevDraft[mission.id];
  const curDraft = ui.lastDraft[mission.id] || "";
  // The listener already says which idea is still missing (talk.js), so this panel adds only what the listener does not:
  // how the language is doing. A mission that needs no more ideas shows its remaining moves here.
  const moves = evalRes.nextMoves.filter((m) => !["content-misconception", "missing-evidence", "simulation"].includes(m.kind));
  const strengths = evalRes.strengths.filter((x) => x.kind !== "ideas");
  const headline =
    evalRes.status === "strong"
      ? I.T("Your words worked!", "¡Tus palabras funcionaron!")
      : evalRes.status === "needs-content-repair"
        ? I.T(
            "Almost. Check one idea.",
            "Casi. Revisa una idea.",
          )
        : evalRes.status === "empty"
          ? I.T("Write your first idea to begin.", "Escribe tu primera idea para empezar.")
          : I.T("Good start. Make it stronger.", "Buen comienzo. Hazlo más fuerte.");
  return html`<section
    id="flFeedback"
    class="fl-feedback fl-fb--${evalRes.status}"
    aria-live="polite"
    aria-labelledby="flFbTitle"
  >
    <div class="fl-fb-head">
      <div>
        <h3 id="flFbTitle">${headline}</h3>
      </div>
      <div class="fl-fb-meters">
        ${meterHTML(I.S("Ideas", "Ideas"), evalRes.contentScore)}
        ${meterHTML(I.S("Language", "Lenguaje"), evalRes.languageScore)}
      </div>
    </div>
    ${
      strengths.length
        ? html`<ul class="fl-fb-list fl-fb-strengths">
            ${strengths.map((s) => html`<li>✓ ${I.T(s.en, s.es)}</li>`)}
          </ul>`
        : ""
    }
    ${
      prevDraft && curDraft && prevDraft !== curDraft
        ? html`<div class="fl-fb-diff">
            <strong>${I.T("What you changed", "Lo que cambiaste")}</strong>
            <p class="fl-diff-old"><span>${I.T("Before:", "Antes:")}</span> ${prevDraft}</p>
            <p class="fl-diff-new">
              <span>${I.T("Now:", "Ahora:")}</span> ${revisionDiffHTML(prevDraft, curDraft)}
            </p>
          </div>`
        : ""
    }
    ${
      moves.length
        ? html`<div class="fl-fb-next">
            <strong>${I.T("Language tip", "Consejo de lenguaje")}</strong>
            <ul class="fl-fb-list">
              ${moves.map(
                (m) =>
                  html`<li>
                    ${I.T(m.en, m.es)}
                    <button type="button" class="fl-mini-btn" data-fl-speak="${m.en}">
                      ${icon("volume")}<span class="visually-hidden"
                        >${I.S("Listen", "Escuchar")}</span
                      >
                    </button>
                  </li>`,
              )}
            </ul>
          </div>`
        : evalRes.nextMoves.length
          ? ""
          : html`<p class="fl-fb-ready">
            <strong
              >${I.T("Great work! One last step: use the same skill in a new place.", "¡Buen trabajo! Último paso: usa la misma destreza en un lugar nuevo.")}</strong
            >
          </p>`
    }
    ${
      ui.lastTiles[mission.id]
        ? html`<div class="fl-sense">
            <p>
              <strong>${I.T("Read it back:", "Léela otra vez:")}</strong>
              “${curDraft}”<br />${I.T("Does it sound right? If a word does not fit, tap a blank and pick a different word.", "¿Suena bien? Si una palabra no encaja, toca un espacio y elige otra palabra.")}
            </p>
            <div class="fl-action-row">
              <button type="button" class="fl-mini-btn" data-fl-hear-draft>
                ${icon("volume")} ${I.T("Hear it", "Escúchala")}
              </button>
              <button type="button" class="fl-mini-btn" data-fl-focus-draft>
                ${I.T("Change a word", "Cambiar una palabra")}
              </button>
            </div>
          </div>`
        : ""
    }
    ${calibrationHTML(I, ui.confAtTest[mission.id], evalRes)}
    <details class="fl-more-try" ${ui.moreTry[mission.id] ? raw("open") : ""}>
      <summary data-fl-more-try>${I.T("More things to try", "Más cosas para probar")}</summary>
    ${evalRes.status !== "empty" ? curveballHTML(I, mission, ui.curve[mission.id], curDraft) : ""}
    ${evalRes.status !== "empty" ? gardenHTML(I, mission, loadGarden(), ui.gardenGrown[mission.id] || []) : ""}
    ${evalRes.status !== "empty" && !ui.transferResult[mission.id]?.passed ? listenerCheckHTML(I, mission) : ""}
    ${echoHTML(I, mission, ui.echo[mission.id])}
    </details>
    ${evalRes.status !== "empty" && !ui.lastTiles[mission.id] && !ui.transferResult[mission.id]?.passed ? stretchHTML(I, mission, curDraft) : ""}
    ${
      ui.transferResult[mission.id]?.passed
        ? completeCardHTML(I, mission, state)
        : evalRes.readyForTransfer
          ? html`<div class="fl-transfer-box">
              <h4>
                ${icon("growth")}
                ${I.T("New challenge: same skill, new place", "Nuevo reto: misma destreza, otro lugar")}
              </h4>
              <p>
                ${I.T(mission.transferTask.prompt.en, mission.transferTask.prompt.es)}
                <button
                  type="button"
                  class="fl-mini-btn"
                  data-fl-speak="${mission.transferTask.prompt.en}"
                >
                  ${icon("volume")} ${I.T("Listen", "Escuchar")}
                </button>
              </p>
              <label class="visually-hidden" for="flTransferInput"
                >${I.S("Your answer to the new challenge", "Tu respuesta al nuevo reto")}</label
              >
              <div
                class="fl-forge-tiles"
                role="group"
                aria-label="${I.S("Word bank for the new challenge", "Banco de palabras para el nuevo reto")}"
              >
                <span class="fl-ws-label">${I.T("Word bank:", "Banco de palabras:")}</span>
                ${(mission.transferTask.expectedKeywords || []).slice(0, 5).map((w) => html`<button type="button" class="fl-tile" data-fl-transfer-word="${w}">${w}</button>`)}
              </div>
              <textarea
                id="flTransferInput"
                class="fl-textarea"
                rows="3"
                data-fl-transfer-input
                placeholder="${I.S("Use what you just practiced here...", "Usa aquí lo que acabas de practicar...")}"
              >
${ui.transferDraft || ""}</textarea>
              <div class="fl-action-row">
                <button type="button" class="fl-primary-btn" data-fl-submit-transfer>
                  ${I.T("Finish and save to my Passport", "Terminar y guardar en mi Pasaporte")}
                </button>
                ${voiceBtnHTML(I, "fl-transfer")}
              </div>
              ${
                ui.transferResult[mission.id] && !ui.transferResult[mission.id].passed
                  ? html`<p class="fl-transfer-msg" role="status">
                      ${I.T(ui.transferResult[mission.id].feedback.en, ui.transferResult[mission.id].feedback.es)}
                    </p>`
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
  const keepText = lineToKeep(state.activeDrafts[mission.id] || {}, ui.transferDraft || "");
  const kept = keepText ? hasLine(loadLines(), keepText) : false;
  return html`<section class="fl-complete" role="status" aria-labelledby="flDoneTitle">
    <div class="fl-complete-stamp">${waxSealHTML(I, mission)}</div>
    <div class="fl-complete-copy">
      <p class="fl-kicker">${I.T("Mission complete", "Misión completa")}</p>
      <h3 id="flDoneTitle">
        ${I.T(`You finished ${mission.title.en}!`, `¡Terminaste ${mission.title.es}!`)}
      </h3>
      <p>${I.T(tr.feedback.en, tr.feedback.es)}</p>
      ${timeMachineHTML(I, frames, ui.timeAt[mission.id] ?? frames.length - 1, { mission, choice: ui.worldChoice[mission.id] ?? state.activeDrafts[mission.id]?.worldChoice ?? "" })}
      <div class="fl-action-row">
        ${
          next
            ? html`<button type="button" class="fl-primary-btn" data-fl-open="${next.id}">
                ${I.T(`Next: ${next.title.en}`, `Siguiente: ${next.title.es}`)}
                ${icon("arrow-right")}
              </button>`
            : ""
        }
        ${
          keepText
            ? html`<button
                type="button"
                class="fl-secondary-btn fl-keep-btn"
                data-fl-keep-line
                aria-pressed="${kept ? "true" : "false"}"
              >
                ${icon("writing")}
                ${kept ? I.T("Kept in my Passport", "Guardada en mi Pasaporte") : I.T("Keep this line", "Guardar esta línea")}
              </button>`
            : ""
        }
        <button type="button" class="fl-secondary-btn" data-fl-tab="explore">
          ${I.T("Choose another mission", "Elegir otra misión")}
        </button>
        <button type="button" class="fl-secondary-btn" data-fl-tab="passport">
          ${I.T("See my Passport", "Ver mi Pasaporte")}
        </button>
      </div>
    </div>
  </section>`;
}

function activeMissionViewHTML(I, mission, state) {
  const sys = systemMeta(mission.system);
  const verb = VERBS[mission.keyLanguageUse];
  const savedDraft = state.activeDrafts[mission.id] || {};
  const evalRes = ui.lastEval[mission.id] || null;
  const supportTier =
    ui.supportTierOverride[mission.id] ||
    savedDraft.supportTier ||
    recommendedSupportTier(state, mission.gradeBand, mission.keyLanguageUse);
  const modality = ui.modality[mission.id] || "written";
  const recKey = `fl-${mission.id}`;
  const takes = rec.takesFor(recKey);
  const steps = stepState(mission, savedDraft, evalRes);
  const stepAt = stepAtFor(mission.id, steps);
  const tilesOK =
    mission.system !== "director" && (mission.scaffolds?.tier1?.en || "").includes("__");
  const mode = tilesOK ? inputModeFor(mission, savedDraft, supportTier) : "write";
  const artOn = !artIsHidden();
  const simVars =
    mission.system === "simulations" && !mission.interaction
      ? getSimVars(mission, savedDraft)
      : null;
  const simOut = simVars ? runSimulationModel(mission.modelId, simVars) : null;
  const dirBeats = mission.system === "director" ? getBeats(mission, savedDraft) : [];
  // A story is written in its scenes. The one long box shows only for older work that was typed there.
  const inScenes = dirBeats.length > 0 && [storyOf(dirBeats), ""].includes(String(savedDraft.draft || "").trim());
  // A mission the student has already tested, opened again: their last sentence comes back to them in one line,
  // and steps aside as soon as they test a new version.
  const recall =
    !evalRes && state.evidence.some((e) => e.missionId === mission.id)
      ? String(savedDraft.revisedDraft || savedDraft.initialDraft || savedDraft.draft || "")
          .trim()
          .slice(0, 320)
      : "";

  return html`<article
    class="fl-mission-shell"
    data-fl-system="${mission.interaction ? "world-sim" : mission.system}"
    aria-labelledby="flMissionTitle"
    data-fl-art="${artOn ? "on" : "off"}"
    data-fl-view="${STEPS[stepAt][0]}"
  >
    ${raw(immersionLayers(mission, "shell"))}
    <header class="fl-mission-header">
      <h1 id="flMissionTitle" tabindex="-1">${I.T(mission.title.en, mission.title.es)}</h1>
      ${stepTrackerHTML(I, steps, stepAt)}
    </header>

    <div class="fl-stage-row">
      ${openingSceneHTML(I, mission)}${stageForMissionHTML(mission, I, savedDraft, evalRes)}
    </div>

    <div class="fl-mission-layout">
      <div class="fl-mission-main">
        <section class="fl-brief" aria-label="${I.S("Your mission", "Tu misión")}">
          <p class="fl-mission-intro">
            ${I.T(mission.intro.en, mission.intro.es)}
            <button type="button" class="fl-turn-hear fl-listen-btn" data-fl-speak="${mission.title.en}. ${mission.intro.en}">
              ${icon("volume")}<span class="visually-hidden">${I.S("Read aloud", "Escuchar")}</span>
            </button>
          </p>
          <p class="fl-mission-goal">
            <strong>${I.T("Your mission:", "Tu misión:")}</strong>
            ${I.T(mission.purpose.en, mission.purpose.es)}
          </p>
          ${
            recall
              ? html`<p class="fl-recall">
                  <span class="fl-recall-label"
                    >${I.T("Welcome back. When you left, you wrote:", "Te damos la bienvenida otra vez. Cuando te fuiste, escribiste:")}</span
                  >
                  <q dir="auto">${recall}</q>
                </p>`
              : ""
          }
        </section>
        ${talkHTML(mission, {
          I,
          evalRes,
          turns: evalRes ? savedDraft.turns || [ui.lastDraft[mission.id] || ""] : [],
        })}
        ${liveCardHTML(mission, {
          I,
          evalRes,
          artOn,
          readout: simOut ? I.S(simOut.readoutEn, simOut.readoutEs) : "",
          storyLines: dirBeats.length
            ? storyLines(
                I,
                ui.directorSetting[mission.id] || mission.settings?.[0] || "Stage",
                ui.directorMood[mission.id] || mission.moods?.[0] || "bright",
                dirBeats,
              )
            : [],
        })}

        <section class="fl-response-box" id="flResponseBox" aria-labelledby="flRespTitle">
          <h2 id="flRespTitle" class="fl-resp-title">
            ${
              mission.system === "director"
                ? I.T("Your story", "Tu historia")
                : evalRes
                  ? I.T("Make your answer stronger", "Mejora tu respuesta")
                  : I.T("Your answer", "Tu respuesta")
            }
          </h2>
          ${goalChecklistHTML(I, mission, savedDraft.draft || "")}
          ${
            tilesOK
              ? html`<div
                  class="fl-mode-switch"
                  role="group"
                  aria-label="${I.S("How do you want to answer?", "¿Cómo quieres responder?")}"
                >
                  <button
                    type="button"
                    class="fl-mode-btn${mode === "tiles" ? " is-on" : ""}"
                    data-fl-mode="tiles"
                    aria-pressed="${mode === "tiles" ? "true" : "false"}"
                  >
                    ${icon("words")} ${I.T("Build with word tiles", "Construir con fichas")}
                  </button>
                  <button
                    type="button"
                    class="fl-mode-btn${mode === "write" ? " is-on" : ""}"
                    data-fl-mode="write"
                    aria-pressed="${mode === "write" ? "true" : "false"}"
                  >
                    ${icon("writing")} ${I.T("Write my own way", "Escribir a mi manera")}
                  </button>
                </div>`
              : ""
          }
          ${mode === "tiles" ? forgeHTML(I, mission, forgeValues(mission, savedDraft)) : ""}
          ${
            mode === "tiles"
              ? html`<p class="visually-hidden" data-fl-forge-preview aria-live="polite">
                  <span>${I.T("Your sentence:", "Tu oración:")}</span> ${savedDraft.draft || "…"}
                </p>`
              : ""
          }
          ${inScenes ? sceneBoxesHTML({ I, beats: dirBeats, act: ui.directorAct[mission.id] || 0 }) : ""}
          <label class="visually-hidden" for="flMainInput"
            >${I.S("Write your answer here", "Escribe tu respuesta aquí")}</label
          >
          <textarea
            id="flMainInput"
            class="fl-textarea"
            rows="4"
            data-fl-draft
            ${mode === "tiles" || inScenes ? "hidden" : ""}
            placeholder="${I.S("Type your answer here.", "Escribe tu respuesta aquí.")}"
          >
${savedDraft.draft || ""}</textarea>
          <div class="fl-action-row fl-answer-tools">
            ${voiceBtnHTML(I, "fl-draft")}
            <button type="button" class="fl-secondary-btn" data-fl-hear-draft>
              ${icon("volume")} ${I.T("Hear my words", "Oír mis palabras")}
            </button>
            <button type="button" class="fl-secondary-btn fl-quiet-btn" data-fl-clear-draft>
              ${I.T("Start over", "Empezar de nuevo")}
            </button>
          </div>
          ${confidenceHTML(I, savedDraft.confidence)}
        </section>

        ${feedbackPanelHTML(I, evalRes, mission, state)}
        <div class="fl-side">
          ${workspaceHTML(mission, {
            I,
            levels: levelHelpHTML(I, mission, supportTier, { canInsert: mode !== "tiles" }),
            warmup: scanHTML(I, mission, ui.scan[mission.id]),
            usedVocab: liveGoals(mission, savedDraft.draft || "").usedVocab,
            supportTier,
            open: ui.wsOpen,
            activeVocab: ui.activeVocab,
            brainstorm: savedDraft.brainstorm || "",
            canRecord: rec.canRecord(),
            isRecording: rec.isRecording(recKey),
            takes,
            modality,
          })}
        </div>
      </div>
    </div>
    ${nextStepBarHTML(I, steps, mission.id)}
    <details class="fl-teacher-meta">
      <summary>
        ${I.T("For teachers", "Para docentes")}
      </summary>
      <div class="fl-obj-row">
        <p>
          <strong>${I.T(sys.en, sys.es)}</strong> · ${I.T(verb.en, verb.es)} · ${mission.keyLanguageUse} · ${mission.widaStandard}
        </p>
        <p>
          <strong>${I.T("Language skills:", "Destrezas de lenguaje:")}</strong>
          ${missionDomains(mission).map((d, i) => html`${i ? ", " : ""}${I.T(d.en, d.es)}`)}
        </p>
        <p>
          <strong>${I.T("Content Goal:", "Meta de contenido:")}</strong>
          ${I.T(mission.contentObjective.en, mission.contentObjective.es)}
        </p>
        <p>
          <strong>${I.T("Language Goal:", "Meta de lenguaje:")}</strong>
          ${I.T(mission.languageObjective.en, mission.languageObjective.es)}
        </p>
      </div>
    </details>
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
  if (!ui.forgeVals[mission.id])
    ui.forgeVals[mission.id] = Array.isArray(savedDraft?.forge) ? [...savedDraft.forge] : [];
  return ui.forgeVals[mission.id];
}

// The language engine drawing: decoration only. The six labs are the real cards in the hub (hub-top.js).
function engineThumbHTML(band, state) {
  const progress = labProgress(state, band, ALL_MISSIONS);
  const values = JSON.stringify(engineValues(progress, ui.systemFilter));
  return html`<div class="fl-hero-art" aria-hidden="true">
    <figure class="fl-engine" data-fl-engine="${values}">
      ${renderEngineSVG(progress, ui.systemFilter)}
    </figure>
  </div>`;
}

/** Sheets and scene engines for the lab's own pages. A listen-loop mission needs none of them. */
async function startLab() {
  await Promise.all(
    [
      "future-language.css",
      "fl-worlds-sims.css",
      "fl-stages-b.css",
      "fl-worldsim-hub.css",
      "fl-evidence.css",
      "fl-listener.css",
      "fl-boost.css",
      "fl-twist.css",
      "fl-depth.css",
      "fl-mission-discovery.css",
      "fl-bench.css",
      "fl-immersion.css",
      "fl-loop.css",
      "fl-front.css",
      "fl-player.css",
    ].map((f) => ensureStylesheet(f)),
  );
  startPartnerRive();
  startEngineRive();
  startWetlandRive();
  bindAmbientPause(composingBusy);
  bindDepth();
}

export async function render(ctx) {
  const routed = missionById(ctx.route?.missionId);
  await ensureStylesheet("fl-bar.css");
  if (!isLoopMission(routed) && !isSeqMission(routed)) await startLab();
  ui.ctx = ctx;
  bindForgeDrag();
  bindVocabZoneHover((word) => {
    const m = ui.activeMissionId ? missionById(ui.activeMissionId) : null;
    return m ? parseLanguageActions(word, m).triggeredActions.map((x) => x.id) : [];
  });
  const I = i18nFor(ctx);
  bindBench(I, missionById);
  const band = currentBand(ctx);
  syncCompanionBand(band);
  const state = loadFutureState();

  if (!ui.routeApplied) {
    ui.routeApplied = true;
    ui.transferDraft = "";
    ui.tierLinkApplied = "";
    ui.systemFilter = "all";
    ui.domainFilter = "all";
    ui.verbFilter = "all";
    ui.filterOpen = false;
    ui.door = doorById(ctx.route?.door) ? ctx.route.door : "";
    // Deep-link support: /future-language/<system>/<missionId> or ?tab=explore|passport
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
      ui.tab = "explore";
      ui.door = "missions";
    } else if (ctx.route?.tab === "passport") {
      ui.tab = "passport";
    } else {
      ui.tab = "explore";
    }
  }

  const activeMission = ui.activeMissionId ? missionById(ui.activeMissionId) : null;
  if (ui.tab === "mission" && (!activeMission || activeMission.gradeBand !== band)) {
    ui.tab = "explore";
    ui.activeMissionId = "";
    ui.door = "missions";
  }

  const bInfo = BAND_PROFILE[band] || BAND_PROFILE["3-5"];
  const inMission = ui.tab === "mission" && Boolean(activeMission);
  // A listen-loop link that ends up on the mission list still needs the lab's sheets.
  if (!inMission && (isLoopMission(routed) || isSeqMission(routed))) await startLab();
  // Listen-loop missions (loop-engine.js) draw their own page in place, at the same address and in the same saved state.
  const labCrumb = [I.S("Future Language Lab", "Laboratorio de Lenguaje del Futuro"), labHref(band)];
  const trailTo = (name) => [[I.S("Lab", "Laboratorio"), `${BASE}/?grades=${BAND_INFO[band]?.picker || band}`], labCrumb, [name, null]];
  const passportLink = html`<a href="${labHref(band)}&tab=passport">${I.T("My Passport", "Mi Pasaporte")}</a>`;
  const missionBar = (extra = "") =>
    labBarHTML(I, {
      back: { href: labHref(band, "missions"), en: "All missions", es: "Todas las misiones" },
      trail: trailTo(I.S(activeMission.title.en, activeMission.title.es)),
      tools: html`${passportLink}${extra}`,
    });
  if (inMission && isLoopMission(activeMission))
    return {
      title: `${I.S(activeMission.title.en, activeMission.title.es)} · Future Language Lab`,
      html: html`${missionBar()}${await councilHTML(I, activeMission, ctx.route)}`,
    };
  // Step-based listen-loop missions (loop-seq.js) draw their own page the same way.
  if (inMission && isSeqMission(activeMission))
    return {
      title: `${I.S(activeMission.title.en, activeMission.title.es)} · Future Language Lab`,
      html: html`${missionBar()}${await seqHTML(I, activeMission, ctx.route)}`,
    };
  const door = ui.tab === "explore" ? doorById(ui.door) : null;
  const heroNav = html`<div class="fl-hero-nav fl-hero-nav--bar">
    ${bandPickerHTML(I, band)}
    <div
      class="fl-tabs"
      role="tablist"
      aria-label="${I.S("Future Language sections", "Secciones del laboratorio")}"
    >
      <button
        type="button"
        role="tab"
        class="fl-tab${ui.tab === "explore" ? " is-active" : ""}"
        aria-selected="${ui.tab === "explore" ? "true" : "false"}"
        data-fl-tab="explore"
      >
        ${I.T("Missions", "Misiones")}
      </button>
      <button
        type="button"
        role="tab"
        class="fl-tab${ui.tab === "passport" ? " is-active" : ""}"
        aria-selected="${ui.tab === "passport" ? "true" : "false"}"
        data-fl-tab="passport"
      >
        ${I.T("My Passport", "Mi Pasaporte")}
      </button>
    </div>
  </div>`;
  return {
    title: `${door ? `${I.S(...door.name)} · ` : ""}${I.S(
      `Future Language Lab · ${bInfo.labelEn}`,
      `Laboratorio de Lenguaje del Futuro · ${bInfo.labelEs}`,
    )}`,
    html: html`${
      inMission
        ? missionBar(sfxToggleHTML(I))
        : door
          ? labBarHTML(I, { back: { href: labHref(band), en: "Back to the lab", es: "Volver al laboratorio" }, trail: trailTo(I.S(...door.name)) })
          : ui.tab === "passport"
            ? labBarHTML(I, { back: { href: labHref(band), en: "Back to the lab", es: "Volver al laboratorio" }, trail: trailTo(I.S("My Passport", "Mi Pasaporte")) })
            : crumbsHTML([trailTo("")[0], [labCrumb[0], null]])
    }
      <div class="fl-page${inMission ? " is-mission" : ""}" data-fl-root data-fl-band="${band}">
        ${
          inMission || door
            ? ""
            : ui.tab === "explore"
              ? missionCoverHTML(I, band, state)
              : html`<header class="fl-hero">
                  <div class="fl-hero-grid">
                    <div class="fl-hero-copy">
                      <div class="fl-eyebrow-row">
                        <p class="fl-eyebrow">
                          ${icon("worlds")}
                          ${I.T("Future Language Lab", "Laboratorio de Lenguaje del Futuro")}
                        </p>
                        ${sfxToggleHTML(I)}
                      </div>
                      <h1 tabindex="-1">
                        ${I.T("My Passport", "Mi Pasaporte")}
                      </h1>
                      <p>
                        ${I.T(
                          "Your missions, your words and your stamps are all here.",
                          "Aquí están tus misiones, tus palabras y tus sellos.",
                        )}
                      </p>
                    </div>
                    ${engineThumbHTML(band, state)}
                  </div>
                  ${heroNav}
                </header>`
        }

        <div class="fl-body">
          ${
            ui.tab === "mission" && activeMission
              ? activeMissionViewHTML(I, activeMission, state)
              : ui.tab === "passport"
                ? passportViewHTML(I, band, state)
                : exploreViewHTML(I, band, state, ui)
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
/**
 * Put a word tile into forge blank `at` (tap or drag). Fill-and-move-on: after filling an empty blank, the next tapped
 * word goes into the next empty blank. A drag already shows the tile travelling, so only a tap flies a token.
 */
function placeTile(mission, I, tile, at, { fly }) {
  const vals = forgeValues(mission, loadFutureState().activeDrafts[mission.id]);
  const blanks = [...document.querySelectorAll("[data-fl-forge-blank]")];
  if (!blanks[at]) return;
  const word = tile.dataset.flTile;
  const wasEmpty = !String(vals[at] || "").trim();
  vals[at] = dropWord(vals[at], word);
  const nextEmpty = blanks.findIndex((_, i) => i > at && !String(vals[i] || "").trim());
  ui.forgeFocus[mission.id] = wasEmpty && nextEmpty >= 0 ? nextEmpty : at;
  syncForge(mission, I);
  sfx.tileSnap(vals.filter((v) => String(v || "").trim()).length - 1);
  if (fly)
    flyToken(tile, blanks[at], word, tile.dataset.role === "connector" ? "#c98f1c" : "#0d7a74");
  announce(I.S(`Added “${word}” to blank ${at + 1}.`, `Se agregó “${word}” al espacio ${at + 1}.`));
}

/** Drag a tile onto a blank (pointer, or arrows + Enter on a focused tile). Bound once; reads the open mission. */
function bindForgeDrag() {
  if (ui.dragBound) return;
  ui.dragBound = true;
  const lang = () => i18nFor(ui.ctx);
  bindTileDrag(document.documentElement, {
    I: { S: (en, es) => lang().S(en, es) },
    onDrop(_word, idx, tile) {
      const m = ui.activeMissionId ? missionById(ui.activeMissionId) : null;
      if (m) placeTile(m, lang(), tile, idx, { fly: false });
    },
  });
}

function paintStage(mission, I, previewText) {
  const root = document.querySelector("[data-fl-ws]");
  if (!mission.interaction || !root) return;
  const choice =
    ui.worldChoice[mission.id] ?? loadFutureState().activeDrafts[mission.id]?.worldChoice ?? "";
  const preview = Boolean(previewText);
  const sim = preview
    ? simulateWorld(mission, previewText, { choice })
    : ui.lastEval[mission.id]?.simulation || null;
  const status = worldStatusText(mission, sim, I);
  const vis = root.querySelector(".fl-stage-visual");
  if (vis) patchSimWorld(vis, mission, sim, { pick: I.S, statusText: status });
  const line = root.querySelector(".fl-ws-status");
  if (line)
    line.innerHTML = `<strong>${I.S(preview ? "Preview:" : "World:", preview ? "Vista previa:" : "Mundo:")}</strong> ${status}${preview ? ` <span class="fl-ws-preview-tag">${I.S("Press Test my idea to see what happens.", "Presiona Probar mi idea para ver qué pasa.")}</span>` : ""}`;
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
  if (count)
    count.textContent = I.S(`${filled} of ${total} filled`, `${filled} de ${total} completos`);
  for (const inp of document.querySelectorAll("[data-fl-forge-blank]")) {
    const v = vals[Number(inp.dataset.flForgeBlank)] || "";
    if (inp.value !== v) inp.value = v;
    inp.size = Math.max(6, v.length + 2);
    inp.classList.toggle("is-filled", Boolean(v.trim()));
  }
  saveFutureState(
    saveDraft(loadFutureState(), mission.id, {
      draft: sentence,
      forge: [...vals],
      inputMode: "tiles",
    }),
  );
  refreshGoals(mission, sentence, I);
  paintStage(mission, I, total > 0 && filled === total ? sentence : "");
}

/** Speech arrives: show it in the box it belongs to, live, and keep it editable. */
async function runVoice(id, mission, ctx, I) {
  const scene = id === "fl-draft" && mission.system === "director" ? sceneBox(mission) : null;
  const target =
    id === "fl-transfer"
      ? "[data-fl-transfer-input]"
      : id === "fl-draft"
        ? scene
          ? `[data-fl-beat="${scene.dataset.flBeat}"]`
          : "[data-fl-draft]"
        : null;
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
        if (text)
          ui.echoTimer = setTimeout(() => dictating(id) && runVoice(id, mission, ctx, I), 1400);
        return;
      }
      const el = document.querySelector(target);
      if (!el) return;
      el.value = `${ui.dictBase}${ui.dictBase && text ? " " : ""}${text}`;
      if (scene) el.dispatchEvent(new Event("input", { bubbles: true }));
      else if (id === "fl-draft") refreshGoals(mission, el.value, I);
    },
    onDone: (text) => {
      if (id === "fl-echo") {
        ui.echo[mission.id] = { ...(ui.echo[mission.id] || {}), said: text, open: true };
      } else if (scene) {
        if (text) ui.modality[mission.id] = "spoken";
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
  bindAmbientPause(composingBusy)();
}
const escapeText = (t) =>
  String(t).replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );

/** Stops a clue walkthrough and puts the button back. Safe to call when nothing is running. */
function stopTour() {
  if (ui.tour?.timer) clearTimeout(ui.tour.timer);
  ui.tour = null;
  document
    .querySelectorAll(".fl-pin.is-touring")
    .forEach((pin) => pin.classList.remove("is-touring"));
  const btn = document.querySelector("[data-fl-tour]");
  if (!btn) return;
  btn.setAttribute("aria-pressed", "false");
  if (!ui.ctx) return;
  const I = i18nFor(ui.ctx);
  btn.textContent = I.S("Show me where to look", "Muéstrame dónde mirar");
}

const loopMission = () => {
  const m = ui.tab === "mission" && ui.activeMissionId ? missionById(ui.activeMissionId) : null;
  return isLoopMission(m) ? m : null;
};

const seqMission = () => {
  const m = ui.tab === "mission" && ui.activeMissionId ? missionById(ui.activeMissionId) : null;
  return isSeqMission(m) ? m : null;
};

export function onInput(e, ctx) {
  if (seqMission()) return onSeqInput(e, seqMission());
  if (loopMission()) return onCouncilInput(e, loopMission());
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
    const frames = timelineFrames(
      loadFutureState().activeDrafts[mission.id] || {},
      ui.transferDraft || "",
    );
    const f = frames[at];
    const I = i18nFor(ctx);
    if (f) {
      const frame = document.querySelector("[data-fl-tm-frame]");
      const choice =
        ui.worldChoice[mission.id] ?? loadFutureState().activeDrafts[mission.id]?.worldChoice ?? "";
      if (frame) frame.outerHTML = toHtml(timeMachineFrameHTML(I, frames, at, { mission, choice }));
      timeSlider.setAttribute("aria-valuetext", I.S(...TIME_LABELS[f.id]));
      document
        .querySelectorAll(".fl-tm-ticks li")
        .forEach((li, n) => li.classList.toggle("is-on", n === at));
    }
    return;
  }

  const slider = e.target.closest?.("[data-fl-slider]");
  if (slider) {
    const varId = slider.dataset.flSlider;
    const val = Number(slider.value);
    sfx.sliderTick(
      (val - Number(slider.min || 0)) /
        Math.max(1, Number(slider.max || 100) - Number(slider.min || 0)),
    );
    const state = loadFutureState();
    const vars = getSimVars(mission, state.activeDrafts[mission.id]);
    vars[varId] = val;
    saveFutureState(saveDraft(state, mission.id, { simVars: { ...vars } }));
    const outEl = document.querySelector(`[data-fl-out="${varId}"]`);
    if (outEl) outEl.textContent = String(val);
    const out = runSimulationModel(mission.modelId, vars);
    const readout = document.querySelector(".fl-sim-readout");
    const I = i18nFor(ctx);
    if (readout) readout.innerHTML = `<li>${escapeText(I.S(out.readoutEn, out.readoutEs))}</li>`;
    const stageVis = document.querySelector(".fl-stage-visual");
    if (stageVis) {
      stageVis.setAttribute(
        "aria-label",
        `${I.S(mission.title.en, mission.title.es)}: ${I.S(out.readoutEn, out.readoutEs)}`,
      );
      const triggered = ui.lastEval[mission.id]?.actions?.triggeredActions?.map((a) => a.id) || [];
      // Patch the drawing in place (no innerHTML), so CSS transitions carry the change; re-render only if the
      // drawing on the page is not this model's.
      if (
        !updateSimulationSVG(stageVis.querySelector("svg"), mission.modelId, vars, out, triggered)
      )
        ctx.rerender();
    }
    return;
  }

  const beatInput = e.target.closest?.("[data-fl-beat]");
  if (beatInput) {
    const idx = Number(beatInput.dataset.flBeat);
    const state = loadFutureState();
    const beats = getBeats(mission, state.activeDrafts[mission.id]);
    beats[idx] = beatInput.value;
    if ((ui.directorAct[mission.id] || 0) !== idx) goToScene(mission, idx);
    const combined = beats.filter(Boolean).join(" ");
    saveFutureState(saveDraft(state, mission.id, { beats: [...beats], draft: combined }));
    const mainInput = document.querySelector("[data-fl-draft]");
    if (mainInput) mainInput.value = combined;
    updateDirectorLive(document.querySelector(".fl-director-stage"), beats);
    refreshGoals(mission, combined, i18nFor(ctx));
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

export async function onChange(e, ctx) {
  if (seqMission() && (await onSeqEvent(e, ctx, seqMission()))) return true;
  if (loopMission() && (await onCouncilEvent(e, ctx, loopMission()))) return true;
  const labFilter = e.target.closest?.("[data-fl-filter-select]");
  if (labFilter) {
    ui.filterOpen = true;
    ui.systemFilter = labFilter.value;
    await ctx.rerender();
    document.querySelector("[data-fl-filter-select]")?.focus({ preventScroll: true });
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

/** Mounts the lit 3D garden into the feedback panel. Falls back to the flat garden (always on the page) with a note. */
async function openGarden3D(mission, ctx, I) {
  const host = document.querySelector("[data-fl-garden3d]");
  if (!host) return;
  ui.garden3d[mission.id] = true;
  host.textContent = I.S("Growing your 3D garden…", "Creciendo tu jardín en 3D…");
  const garden = loadGarden();
  const plants = (mission.vocabulary || []).map((v) => ({
    word: v.word,
    stage: garden.words[v.word] || 0,
  }));
  const { mountGarden3D } = await import("../future-language/garden3d.js");
  const mounted = await mountGarden3D(host, plants, {
    grown: ui.gardenGrown[mission.id] || [],
    calm: reducedMotion(),
    label: I.S("Your word garden in 3D", "Tu jardín de palabras en 3D"),
    onPick: (word) => {
      announce(word);
      speak(word, { lang: "en-US", rate: ctx.prefs?.rate || 0.92 });
    },
  });
  if (!mounted) {
    ui.garden3d[mission.id] = false;
    host.textContent = I.S(
      "3D is not available on this device. Your flat garden above still grows.",
      "El 3D no está disponible en este dispositivo. Tu jardín de arriba sigue creciendo.",
    );
  }
}

export async function onClick(e, ctx) {
  if (onBarClick(e)) return true;
  if (seqMission() && (await onSeqEvent(e, ctx, seqMission()))) return true;
  if (loopMission() && (await onCouncilEvent(e, ctx, loopMission()))) return true;
  const I = i18nFor(ctx);

  // Case Files card (assets/casefile/): opens an evidence board in place. Practice, not an assessment; nothing is stored.
  const caseBtn = e.target.closest?.("[data-fl-casefile]");
  if (caseBtn) {
    const host = caseBtn.closest("section")?.querySelector("[data-cf-board-host]");
    if (!host) return true;
    if (host.firstChild) {
      host.textContent = "";
      caseBtn.setAttribute("aria-expanded", "false");
      return true;
    }
    caseBtn.setAttribute("aria-expanded", "true");
    try {
      const [{ mountCaseBoard }] = await Promise.all([
        import("/assets/casefile/case-board.js"),
        import("/assets/casefile/boot.js").then((m) => m.ensureCaseFileCss()),
      ]);
      mountCaseBoard(host, "wilted-plant", {
        lang: ctx.prefs?.lang === "es" ? "es" : "en",
        audioBase: "/assets/casefile/audio",
      });
    } catch {
      caseBtn.setAttribute("aria-expanded", "false"); // a failed load leaves the card closed, not open and empty
    }
    return true;
  }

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

  // Passport atlas: a lab on the map opens Explore filtered to that lab's missions, with focus on their heading.
  const atlasBtn = e.target.closest?.("[data-fl-atlas-lab]");
  if (atlasBtn) {
    const at = new URL(labHref(currentBand(ctx), "missions"), location.origin);
    await ctx.navigate(`${at.pathname}/${atlasBtn.dataset.flAtlasLab}${at.search}`);
    return true;
  }

  const tabBtn = e.target.closest?.("[data-fl-tab]");
  if (tabBtn) {
    const tab = tabBtn.dataset.flTab;
    if (tab === ui.tab) return true;
    const band = currentBand(ctx);
    await ctx.navigate(tab === "passport" ? `${labHref(band)}&tab=passport` : labHref(band, "missions"));
    return true;
  }

  const domainBtn = e.target.closest?.("[data-fl-domain]");
  if (domainBtn) {
    ui.filterOpen = true;
    ui.domainFilter = domainBtn.dataset.flDomain;
    ctx.rerender();
    document.querySelector(`[data-fl-domain="${ui.domainFilter}"]`)?.focus({ preventScroll: true });
    return true;
  }

  const verbBtn = e.target.closest?.("[data-fl-verb]");
  if (verbBtn) {
    ui.filterOpen = true;
    ui.verbFilter = verbBtn.dataset.flVerb;
    ctx.rerender();
    document.querySelector(`[data-fl-verb="${ui.verbFilter}"]`)?.focus();
    return true;
  }

  if (e.target.closest?.("[data-fl-show-all]")) {
    ui.showAllCards = true;
    ui.filterOpen = document.querySelector("[data-fl-filter-fold]")?.open ?? false;
    const before = document.querySelectorAll(".fl-mcard").length;
    ctx.rerender();
    // Move focus to the first card that was not on screen before, so a keyboard user lands on something new.
    document.querySelectorAll(".fl-mcard-open")[before]?.focus();
    return true;
  }

  if (e.target.closest?.("[data-fl-reset-pick]")) {
    ui.verbFilter = "all";
    ui.domainFilter = "all";
    ui.systemFilter = "all";
    ctx.rerender();
    return true;
  }

  const filterBtn = e.target.closest?.("[data-fl-filter]");
  if (filterBtn) {
    ui.filterOpen = true;
    ui.systemFilter = filterBtn.dataset.flFilter;
    await ctx.rerender();
    // Choosing a lab jumps to its missions and puts keyboard focus there; the way back keeps focus on its lab card.
    if (ui.systemFilter !== "all") {
      const head = document.getElementById("flDoorTitle");
      head?.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });
      head?.focus({ preventScroll: true });
    } else document.querySelector("[data-fl-filter-select]")?.focus({ preventScroll: true });
    return true;
  }

  const openBtn = e.target.closest?.("[data-fl-open]");
  if (openBtn) {
    const m = missionById(openBtn.dataset.flOpen);
    if (m) {
      ui.activeMissionId = m.id;
      resetCausalBeams();
      ui.activeVocab = m.vocabulary[0]?.word || "";
      ui.tab = "mission";
      const picker = BAND_INFO[m.gradeBand]?.picker || m.gradeBand;
      await ctx.navigate(`${BASE}/future-language/${m.system}/${m.id}?grades=${picker}`);
    }
    return true;
  }

  const sfxBtn = e.target.closest?.("[data-fl-sfx]");
  if (sfxBtn) {
    const on = sfx.setSfxEnabled(sfxBtn.getAttribute("aria-pressed") !== "true");
    for (const b of document.querySelectorAll("[data-fl-sfx]")) {
      b.setAttribute("aria-pressed", on ? "true" : "false");
      const label = b.querySelector("span");
      if (label)
        label.textContent = on ? I.S("Sound on", "Sonido sí") : I.S("Sound off", "Sonido no");
    }
    if (on) sfx.tilePick();
    announce(
      on
        ? I.S("Sound effects on.", "Efectos de sonido activados.")
        : I.S("Sound effects off.", "Efectos de sonido desactivados."),
    );
    return true;
  }

  const speakBtn = e.target.closest?.("[data-fl-speak]");
  if (speakBtn) {
    const text = speakBtn.dataset.flSpeak;
    const say = (t, opts = {}) =>
      speak(t, { lang: "en-US", rate: ctx.prefs?.rate || 0.92, ...opts });
    const card = speakBtn.closest(".fl-model-card");
    // Model cards light each word as it is spoken (karaoke); everything else just speaks.
    const speech = card ? karaokeSpeak(card, text, say) : say(text);
    // The partner's mouth moves only while its own line is really being spoken.
    if (speakBtn.closest("[data-fl-talk]")) speakAsCharacter(speakBtn.closest(".fl-mission-shell"), speech);
    return true;
  }

  // ── Words that come back (comeback.js): hear a due word, bring it back in a sentence, or let it wait ───────
  const cbHear = e.target.closest?.("[data-fl-cb-hear]");
  if (cbHear) {
    const record = Object.values(loadComeback().words).find(
      (w) => w.word === cbHear.dataset.flCbHear,
    );
    const source = record ? missionById(record.missionId) : null;
    const vocab = source?.vocabulary.find((v) => v.word === record.word);
    speak(vocab ? listenText(vocab) : cbHear.dataset.flCbHear, {
      lang: "en-US",
      rate: ctx.prefs?.rate || 0.92,
    });
    return true;
  }

  const cbCheck = e.target.closest?.("[data-fl-cb-check]");
  if (cbCheck) {
    const key = cbCheck.dataset.flCbCheck;
    const store = loadComeback();
    const record = store.words[key];
    if (!record) return true;
    const source = missionById(record.missionId);
    const vocab = source?.vocabulary.find((v) => v.word === record.word) || { word: record.word };
    const input = document.querySelector("[data-fl-cb-input]");
    const text = input ? input.value : "";
    const res = sentenceUses(text, vocab);
    // An unfinished sentence gets said back, not a red cross: name what is missing and keep the words typed.
    if (!res.used || !res.long) {
      const message = !res.used
        ? I.S(
            `Use the word “${record.word}” in your sentence.`,
            `Usa la palabra «${record.word}» en tu oración.`,
          )
        : I.S(
            `Add ${Math.max(1, MIN_SENTENCE_WORDS - res.words)} more ${MIN_SENTENCE_WORDS - res.words === 1 ? "word" : "words"} so it is a full sentence.`,
            `Agrega ${Math.max(1, MIN_SENTENCE_WORDS - res.words)} ${MIN_SENTENCE_WORDS - res.words === 1 ? "palabra más" : "palabras más"} para que sea una oración completa.`,
          );
      const msg = document.querySelector("[data-fl-cb-msg]");
      if (msg) msg.textContent = message;
      input?.focus();
      return true;
    }
    saveComeback(bringBack(store, key));
    const stage = Math.min(3, (record.stage || 0) + 1);
    ui.comebackDone = { word: record.word, next: nextGapText(stage, I) };
    sfx.tileSnap(1);
    await ctx.rerender();
    document.querySelector("[data-fl-comeback]")?.focus?.({ preventScroll: true });
    announce(
      I.S(
        `“${record.word}” came back. It will return ${nextGapText(stage, I)}.`,
        `«${record.word}» volvió. Regresará ${nextGapText(stage, I)}.`,
      ),
    );
    return true;
  }

  const cbLater = e.target.closest?.("[data-fl-cb-later]");
  if (cbLater) {
    saveComeback(postponeComeback(loadComeback(), cbLater.dataset.flCbLater));
    ui.comebackDone = null;
    await ctx.rerender();
    announce(
      I.S(
        "Okay. That word will wait five minutes.",
        "Está bien. Esa palabra esperará cinco minutos.",
      ),
    );
    return true;
  }

  const dropKept = e.target.closest?.("[data-fl-drop-line]");
  if (dropKept) {
    saveLines(dropLine(loadLines(), dropKept.dataset.flDropLine));
    await ctx.rerender();
    document.getElementById("flKeptTitle")?.focus?.({ preventScroll: true });
    announce(I.S("Removed from my Passport.", "Se quitó de mi Pasaporte."));
    return true;
  }

  const mission = ui.activeMissionId ? missionById(ui.activeMissionId) : null;
  if (!mission) return false;

  // Keep one line: the student's own sentence goes to the Passport, read back any time, on this device only.
  if (e.target.closest?.("[data-fl-keep-line]")) {
    const text = lineToKeep(
      loadFutureState().activeDrafts[mission.id] || {},
      ui.transferDraft || "",
    );
    if (text) {
      saveLines(addLine(loadLines(), { missionId: mission.id, text }));
      sfx.tilePick();
      await ctx.rerender();
      document.querySelector("[data-fl-keep-line]")?.focus({ preventScroll: true });
      announce(
        I.S(
          "Saved to my Passport. You can read it any time.",
          "Guardada en mi Pasaporte. Puedes leerla cuando quieras.",
        ),
      );
    }
    return true;
  }

  const sureBtn = e.target.closest?.("[data-fl-sure]");
  if (sureBtn) {
    const value = Number(sureBtn.dataset.flSure);
    for (const b of sureBtn.parentElement.querySelectorAll("[data-fl-sure]")) {
      const on = b === sureBtn;
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-pressed", String(on));
    }
    saveFutureState(saveDraft(loadFutureState(), mission.id, { confidence: value }));
    return true;
  }

  if (e.target.closest?.("[data-fl-garden-3d]")) {
    await openGarden3D(mission, ctx, I);
    return true;
  }

  if (e.target.closest?.("[data-fl-curve-roll]")) {
    ui.curve[mission.id] = { roll: 0, base: ui.lastDraft[mission.id] || "", result: null };
    await ctx.rerender();
    document
      .querySelector(".fl-curve")
      ?.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "nearest" });
    announce(
      I.S(
        "A surprise! Change your answer to fit it.",
        "¡Una sorpresa! Cambia tu respuesta para que vaya con ella.",
      ),
    );
    return true;
  }

  const stretchBtn = e.target.closest?.("[data-fl-stretch]");
  if (stretchBtn) {
    showAnswerStep(I, mission);
    if (mission.system === "director" && sceneBox(mission)) {
      addToAnswer(mission, stretchBtn.dataset.flStretch, I);
      return true;
    }
    const ta = document.querySelector("[data-fl-draft]");
    if (ta) {
      ta.hidden = false;
      ta.value = appendConnector(ta.value, stretchBtn.dataset.flStretch);
      saveFutureState(
        saveDraft(loadFutureState(), mission.id, { draft: ta.value, inputMode: "write" }),
      );
      ta.focus();
      ta.setSelectionRange(ta.value.length, ta.value.length);
      ta.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "center" });
      announce(
        I.S(
          `Added ${stretchBtn.dataset.flStretch}. Now finish your idea.`,
          `Se añadió ${stretchBtn.dataset.flStretch}. Ahora termina tu idea.`,
        ),
      );
    }
    return true;
  }

  const listenerPick = e.target.closest?.("[data-fl-listener-pick]");
  if (listenerPick) {
    chooseListenerMessage(listenerPick, I, mission);
    return true;
  }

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
    (mode === "write"
      ? document.querySelector("[data-fl-draft]")
      : document.querySelector("[data-fl-forge-blank]")
    )?.focus();
    return true;
  }

  const tile = e.target.closest?.("[data-fl-tile]");
  if (tile) {
    const vals = forgeValues(mission, loadFutureState().activeDrafts[mission.id]);
    const blanks = [...document.querySelectorAll("[data-fl-forge-blank]")];
    if (!blanks.length) return true;
    let at = ui.forgeFocus[mission.id];
    if (!(at >= 0 && at < blanks.length))
      at = blanks.findIndex((_, i) => !String(vals[i] || "").trim());
    if (at < 0) at = blanks.length - 1;
    placeTile(mission, I, tile, at, { fly: true });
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

  const artBtn = e.target.closest?.("[data-fl-art-toggle]");
  if (artBtn) {
    ui.artHidden = artBtn.getAttribute("aria-pressed") === "true";
    artBtn.setAttribute("aria-pressed", ui.artHidden ? "false" : "true");
    document
      .querySelector(".fl-mission-shell")
      ?.setAttribute("data-fl-art", ui.artHidden ? "off" : "on");
    return true;
  }

  const jumpBtn = e.target.closest?.("[data-fl-jump]");
  if (jumpBtn) {
    const m = ui.activeMissionId ? missionById(ui.activeMissionId) : null;
    let targetId = jumpBtn.dataset.flJump;
    if (targetId === "flWorkspace") {
      ui.wsOpen = true;
      document.querySelector(".fl-ws-fold")?.setAttribute("open", "");
    }
    if (m && jumpBtn.dataset.flStep !== undefined) {
      const asked = Number(jumpBtn.dataset.flStep);
      const now = showStep(I, m, asked);
      if (now !== asked) {
        targetId = STEP_TARGET[STEPS[now][0]];
        announce(I.S("Test your idea first. Then this step opens.", "Prueba tu idea primero. Luego se abre este paso."));
      }
    } else if (m) showAnswerStep(I, m);
    const target = document.getElementById(targetId) || document.querySelector(".fl-stage-row");
    if (target) {
      if (!target.matches("textarea, input, button")) target.setAttribute("tabindex", "-1");
      // A panel taller than the screen starts at its top; a short one is centred.
      const tall = target.getBoundingClientRect().height > window.innerHeight * 0.8;
      target.scrollIntoView({
        behavior: reducedMotion() ? "auto" : "smooth",
        block: tall ? "start" : "center",
      });
      target.focus({ preventScroll: true });
    }
    return true;
  }

  if (e.target.closest?.("[data-fl-ws-fold]")) {
    ui.wsOpen = !e.target.closest("details").open; // the browser flips it right after this click
    return false;
  }

  if (e.target.closest?.("[data-fl-more-try]")) {
    const id = ui.activeMissionId;
    ui.moreTry[id] = !e.target.closest("details").open; // the browser flips it right after this click
    return false;
  }

  const snapBtn = e.target.closest?.("[data-fl-sim-snapshot]");
  if (snapBtn) {
    const on = toggleSimSnapshot(snapBtn);
    announce(
      on
        ? I.S(
            "Snapshot saved. Move a slider to compare with the faded picture.",
            "Foto guardada. Mueve un control para comparar con la imagen tenue.",
          )
        : I.S("Snapshot cleared.", "Foto borrada."),
    );
    return true;
  }

  const clueNote = e.target.closest?.("[data-fl-clue-note]");
  if (clueNote) {
    // Looking turns into writing: the clue goes into the student's own notes, not into their answer.
    showAnswerStep(I, mission);
    const box = document.querySelector("[data-fl-brainstorm]");
    if (box) {
      const line = String(clueNote.dataset.flClueNote || "").trim();
      box.value = box.value.trim() ? `${box.value.trimEnd()} ${line}` : line;
      box.dispatchEvent(new Event("input", { bubbles: true }));
      box.closest("details")?.setAttribute("open", "");
      box.focus();
      announce(I.S("Clue added to your notes.", "Pista agregada a tus notas."));
    }
    return true;
  }

  const tourBtn = e.target.closest?.("[data-fl-tour]");
  if (tourBtn) {
    stopTour();
    // Highlight each clue marker in reading order without marking it found: the student still taps to inspect.
    const pins = [...document.querySelectorAll("[data-fl-clue]")];
    if (!pins.length) return true;
    tourBtn.setAttribute("aria-pressed", "true");
    tourBtn.textContent = I.S("Stop the walkthrough", "Detener el recorrido");
    const wait = reducedMotion() ? 700 : 1500;
    const step = (i) => {
      pins.forEach((pin) => pin.classList.remove("is-touring"));
      if (i >= pins.length) {
        stopTour();
        announce(
          I.S(
            "End of the walkthrough. Tap any marker to read its clue.",
            "Fin del recorrido. Toca cualquier marcador para leer su pista.",
          ),
        );
        pins[0]?.focus({ preventScroll: true });
        return;
      }
      const pin = pins[i];
      pin.classList.add("is-touring");
      const label =
        pin.querySelector(".fl-pin-label")?.textContent || pin.getAttribute("aria-label") || "";
      announce(I.S(`Look here: ${label}`, `Mira aquí: ${label}`));
      pin.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "nearest" });
      ui.tour = { timer: setTimeout(() => step(i + 1), wait), pins, i, btn: tourBtn };
    };
    step(0);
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
    sfx.clueDiscover();
    await ctx.rerender();
    document.querySelector(`[data-fl-clue="${CSS.escape(id)}"]`)?.focus({ preventScroll: true });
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
    addToAnswer(mission, insertWord.dataset.flInsertWord, I);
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
    saveFutureState(
      saveDraft(loadFutureState(), mission.id, { worldChoice: ui.worldChoice[mission.id] }),
    );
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
    sfx.twistAlert();
    await ctx.rerender();
    document
      .querySelector(".fl-twist-alert, [data-fl-twist-banner]")
      ?.focus?.({ preventScroll: true });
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
    // Play my film: a second press stops it. Each beat is spoken with its subtitle; any other key or click stops it.
    if (ui.film) {
      ui.film.stop();
      ui.film = null;
      return true;
    }
    const beats = getBeats(mission, loadFutureState().activeDrafts[mission.id]);
    ui.film = playFilm(e.target.closest(".fl-director-stage"), beats, {
      speak: (t, opts = {}) => speak(t, { lang: "en-US", rate: ctx.prefs?.rate || 0.92, ...opts }),
      stopSpeech,
    });
    ui.film.done?.finally?.(() => {
      ui.film = null;
    });
    return true;
  }

  const filmAct = e.target.closest?.("[data-fl-film-act]");
  if (filmAct) {
    goToScene(mission, Number(filmAct.dataset.flFilmAct) || 0);
    return true;
  }
  const sceneAt = e.target.closest?.("[data-fl-beat]");
  if (sceneAt) {
    goToScene(mission, Number(sceneAt.dataset.flBeat) || 0);
    return true;
  }

  if (e.target.closest?.("[data-fl-record]")) {
    const recKey = `fl-${mission.id}`;
    if (rec.isRecording(recKey)) {
      await rec.stop();
      ui.modality[mission.id] = "spoken";
      ctx.rerender();
      bindAmbientPause(composingBusy)();
    } else {
      try {
        const canvas = document.querySelector(".fl-voice-ribbon");
        ui.ribbon?.stop();
        ui.ribbon = canvas ? createVoiceRibbon(canvas) : null;
        await rec.start(recKey, {
          maxSeconds: 60,
          onLevel: (level) => ui.ribbon?.push(level),
          onStop: () => {
            ui.modality[mission.id] = "spoken";
            ctx.rerender();
          },
        });
        ctx.rerender();
        bindAmbientPause(composingBusy)();
      } catch {
        announce(
          I.S(
            "The microphone is off. You can type your answer.",
            "El micrófono está apagado. Puedes escribir tu respuesta.",
          ),
        );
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
    const text = (ta?.value.trim() || [...document.querySelectorAll("[data-fl-beat]")].map((b) => b.value).join(" ")).trim();
    if (text) speak(text, { lang: "en-US", rate: ctx.prefs?.rate || 0.92 });
    else
      announce(
        I.S(
          "Write something first, then you can hear it.",
          "Escribe algo primero y luego podrás oírlo.",
        ),
      );
    return true;
  }

  if (e.target.closest?.("[data-fl-focus-draft]")) {
    showAnswerStep(I, mission);
    const blank = document.querySelector("[data-fl-forge-blank]");
    if (blank && document.querySelector("[data-fl-draft]")?.hidden) {
      blank.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "center" });
      blank.focus({ preventScroll: true });
      return true;
    }
    const ta = document.querySelector("[data-fl-draft]");
    const box = ta?.hidden ? document.querySelector("[data-fl-beat]") : ta;
    box?.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "center" });
    box?.focus({ preventScroll: true });
    return true;
  }

  if (e.target.closest?.("[data-fl-clear-draft]")) {
    delete ui.prevDraft[mission.id];
    delete ui.lastDraft[mission.id];
    delete ui.transferResult[mission.id];
    const state = loadFutureState();
    saveFutureState(saveDraft(state, mission.id, { draft: "", beats: null, forge: [], turns: [] }));
    ui.forgeVals[mission.id] = [];
    ui.forgeFocus[mission.id] = 0;
    delete ui.directorBeats[mission.id];
    delete ui.directorAct[mission.id];
    delete ui.transferBank[mission.id];
    delete ui.lastEval[mission.id];
    ui.stepAt[mission.id] = 1;
    delete ui.prevEval[mission.id];
    delete ui.goalHits[mission.id];
    resetCausalBeams();
    ui.attemptCount[mission.id] = 0;
    ctx.rerender();
    return true;
  }

  if (e.target.closest?.("[data-fl-evaluate]")) {
    const ta = document.querySelector("[data-fl-draft]");
    const text = ta ? ta.value : "";
    if (!text.trim()) {
      const input = document.querySelector("[data-fl-forge-blank], [data-fl-beat]") || ta;
      input?.focus();
      announce(
        I.S("Add words to your message, then test it.", "Añade palabras a tu mensaje y pruébalo."),
      );
      return true;
    }
    const attempt = (ui.attemptCount[mission.id] || 0) + 1;
    ui.attemptCount[mission.id] = attempt;
    const prev = ui.lastEval[mission.id] || null;
    ui.prevEval[mission.id] = prev;
    const modality = ui.modality[mission.id] || "written";
    const choice =
      ui.worldChoice[mission.id] ?? loadFutureState().activeDrafts[mission.id]?.worldChoice ?? "";
    const simulation = mission.interaction ? simulateWorld(mission, text, { choice }) : null;
    ui.simAnimate[mission.id] = Boolean(simulation);
    const result = evaluateResponse(text, mission, {
      attempt,
      previousEval: prev,
      modality,
      simulation,
    });
    ui.lastEval[mission.id] = result;
    const before = new Set((prev?.actions?.triggeredActions || []).map((a) => a.id));
    ui.worldGrow[mission.id] = (result.actions?.triggeredActions || [])
      .map((a) => a.id)
      .filter((id) => !before.has(id));
    ui.prevDraft[mission.id] = ui.lastDraft[mission.id] || "";
    ui.lastDraft[mission.id] = text;
    // Curveball: the revised answer must meet the twist. Word Garden: each mission word used grows one stage.
    let garden = loadGarden();
    const curve = ui.curve[mission.id];
    if (curve && !curve.result?.passed && text.trim() !== curve.base.trim()) {
      curve.result = curveballPassed(rollCurveball(mission, curve.roll).kind, curve.base, text);
      if (curve.result.passed) garden = { ...garden, curveballs: garden.curveballs + 1 };
    }
    const seen = (ui.gardenSeen[mission.id] ||= new Set());
    const grew = growGarden(garden, wordsUsed(mission, text), seen);
    ui.gardenGrown[mission.id] = grew.grown;
    saveGarden(grew.garden);

    let state = loadFutureState();
    const existing = state.activeDrafts[mission.id] || {};
    ui.confAtTest[mission.id] = existing.confidence || 0;
    const initialDraft = existing.initialDraft || text;
    const revisedDraft = initialDraft.trim() !== text.trim() ? text : "";
    state = saveDraft(state, mission.id, {
      draft: text,
      initialDraft,
      revisedDraft,
      confidence: 0,
      turns: addTurn(existing.turns, text),
    });
    // A sentence built from Word Tiles is the full tier-1 frame, so it counts as the most supported work and
    // never nudges the student toward the no-frame level.
    const builtFromTiles = Boolean(document.querySelector("[data-fl-forge]"));
    ui.lastTiles[mission.id] = builtFromTiles;
    const supportTier = builtFromTiles
      ? 1
      : ui.supportTierOverride[mission.id] ||
        existing.supportTier ||
        recommendedSupportTier(state, mission.gradeBand, mission.keyLanguageUse);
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
      revised: Boolean(revisedDraft),
      transferred: false,
      initialDraft,
      revisedDraft,
    });
    saveFutureState(state);
    // The mission's words join the comeback queue: each returns after a short gap, then a day, three days and a week.
    saveComeback(seedComeback(loadComeback(), mission));
    ui.stepAt[mission.id] = 2; // the Test step: the picture, what changed and the feedback
    await ctx.rerender();
    if (ui.garden3d[mission.id]) await openGarden3D(mission, ctx, I);
    // Scan, world, partner and meters: 1.2 s, interruptible, presentation only (the result is already on the page).
    const shell = document.querySelector(".fl-mission-shell");
    choreographEval(shell, result, prev, {
      onWorld: () => {
        const worked = result.status === "strong" || result.worldState === "resolved";
        if (simulation?.outcome === "blocked" || result.status === "needs-content-repair")
          sfx.worldPushback();
        else if ((result.actions?.triggeredActions || []).length) sfx.worldTransform();
        if (worked)
          burstCelebration(shell?.querySelector(".fl-stage-card, [data-fl-ws]"), burstFor(mission));
      },
    });
    revealReply(document.querySelector("[data-fl-reply]"));
    // The picture changed: say so in words (the region is replaced on re-render, so announce it explicitly).
    announce(
      `${liveAnnouncement(mission, result, I, {})} ${I.S(`Ideas ${result.contentScore} percent, language ${result.languageScore} percent.`, `Ideas ${result.contentScore} por ciento, lenguaje ${result.languageScore} por ciento.`)}`,
      { toast: false }, // the same words are on the Test step, so nothing pops up over the picture
    );
    // Bring the result into view. Side by side, the picture follows the page by itself, so go to the student's message and
    // the answer to it; stacked on a phone, start at the picture.
    const picture = document.querySelector(".fl-stage-row");
    const mine = [...document.querySelectorAll("[data-fl-talk] > .fl-turns > .is-me")].at(-1);
    const beside = mine && mine.getBoundingClientRect().left >= (picture?.getBoundingClientRect().right ?? Infinity);
    (beside ? mine : picture)?.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });
    return true;
  }

  if (e.target.closest?.("[data-fl-submit-transfer]")) {
    const input = document.querySelector("[data-fl-transfer-input]");
    const text = input ? input.value : ui.transferDraft || "";
    ui.transferDraft = text;
    const tr = evaluateTransfer(text, mission);
    ui.transferResult[mission.id] = tr;
    ui.stepAt[mission.id] = 4;
    if (tr.passed) {
      let state = loadFutureState();
      const existing = state.activeDrafts[mission.id] || {};
      const last = ui.lastEval[mission.id] || { contentScore: 80, languageScore: 75 };
      const supportTier = ui.transferBank[mission.id]
        ? 1
        : ui.supportTierOverride[mission.id] ||
          existing.supportTier ||
          recommendedSupportTier(state, mission.gradeBand, mission.keyLanguageUse);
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
        revisedDraft: existing.revisedDraft || "",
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
      sfx.stampComplete();
      burstCelebration(card, burstFor(mission));
    }
    return true;
  }

  return false;
}

/** After the page is on screen: attach the scene parallax to the layers render() just drew. */
export function mount() {
  bindImmersion();
  if (loopMission()) bindCouncilSupports(loopMission());
  if (seqMission()) bindSeqSupports(seqMission());
}

export function unmount() {
  stopTour();
  ui.routeApplied = false;
  ui.film?.stop();
  ui.film = null;
  ui.ribbon?.stop();
  cancelDictation();
  stopSpeech();
  void rec.stop();
}
