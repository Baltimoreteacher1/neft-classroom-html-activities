// One practice activity (also the playlist player at /play?ids=…).
import { trackActivity } from "../../../shared/signals/client.js";
import {
  crumbsHTML,
  listenPlayerHTML,
  listeningStrategyHTML,
  listeningTrapHTML,
  playCount,
  modelLadderHTML,
  recorderHTML,
  renderPassageSentences,
  speakingChecksHTML,
  transcriptHTML,
  vocabHTML,
} from "../components.js";
import * as early from "../early/player.js";
import { onWritingClick, onWritingInput, syncWritingLive } from "../writing-support/events.js";
import { finishedCardHTML, writingCheckHTML, writingSceneHTML, writingSupportHTML } from "../writing-support/render.js";
import { resetWritingState } from "../writing-support/state.js";
import { CONTENT_BANDS } from "../bands.js";
import { findActivity, loadDomain, loadEsGuide, loadEsStrings, loadFamilyCoach, loadInteractions, loadLessonLearn, loadShared, ordered } from "../content.js";
import { buildCoaching } from "../family/coach.js";
import { copilotHTML } from "../family/copilot.js";
import { listenAttempt, mountListenPad } from "../family/listen-pad.js";
import { disposeMyTools, helpForLevel, mountMyTools, myLevel, saveLevel, textPicturesHTML, toolsSlot } from "../my-tools.js";
import { ensureTermPictures } from "../term-pictures.js";
import { getFamily } from "../family/state.js";
import { award, getEngagement, saveEngagement } from "../engagement.js";
import { i18nFor, makeI18n } from "../i18n.js";
import { activityGlossary, closeGloss, glossInline, glossList, glossListHTML, openGloss } from "../glossary.js";
import {
  SPEAKING_CHECKS,
  band,
  correctAnswerText,
  isAnswered,
  isCorrect,
  missNotes,
  practiceBand,
  practiceCopy,
  writingPracticeScore,
  wordGoal,
} from "../grade.js";
import {
  clearListenNotes,
  diagnoseListening,
  evidenceLabel,
  listeningPurpose,
  listeningSegments,
  loadListenNotes,
  purposeOf,
  saveListenNotes,
  taskCriteria,
  wordBank,
} from "../learning.js";
import { choiceTarget, inputHTML, reduceAnswer, seedAnswer, setItemsI18n } from "../items.js";
import { visualsHTML } from "../media.js";
import { hasScene } from "../scene-stage/registry.js";
import "../scene-stage/text-items.js";
import { mountSpeakStage, speakStageHTML } from "../speak-stage.js";
import { keyWarmupHTML } from "./key-warmup.js";
import { isRecording, takesFor } from "../recorder.js";
import { answerOf, loadRecord, saveRecord } from "../store.js";
import { invalidateActivity, startIndependentAttempt, updateActivityAnswer } from "../attempts.js";
import { analyzeResponse, bankKey, bankWordsUsed, compareDrafts } from "../lang/analyze.js";
import { appendEntry, loadLedger, saveLedger } from "../lang/ledger.js";
import { noteWords, trackedWordsIn } from "../lang/word-encounters.js";
import { pathwayBannerHTML } from "../pathways/banner.js";
import { SURE, normalizeSure, sureFlag } from "../lang/calibration.js";
import { retellHTML, toggleRetellCheck } from "./retell.js";
import { feedbackHTML as coachCardHTML } from "../studio-ui.js";
import { activeGradeFocus, byGradeFocus } from "../grade-focus.js";
import { dataPoints, itemsFrom, loadNotebook, passageSentences, pinItem, pinnedIndex, tagLabel } from "../lang/evidence-notebook.js";
import { dataPickHTML, organizerHTML, tagBarHTML } from "../evidence-ui.js";
import { canSpeak, playRecording, speak, stop as stopSpeech, usesRecordedVoice } from "../speech.js";
import {
  ART,
  BASE,
  DOMAIN_META,
  TIERS,
  announce,
  asList,
  bandLabel,
  ensureStylesheet,
  html,
  icon,
  raw,
  wordCount,
  storage,
} from "../util.js";
import { activityHref, roomHref } from "./room.js";
import { downloadMenuHTML, onDownloadClick } from "../download/menu.js";
import {
  decodeCustomSheetFromHash,
  onInteractiveSheetClick,
  onInteractiveSheetInput,
  renderInteractiveSheet,
} from "./interactive-sheet.js";
import { onThermostatClick, thermostatHTML } from "../lang/thermostat.js";
import { COUNTRIES, stopSlices } from "../journey.js";
import { esPreviewHTML } from "./es-preview.js";
import { assignedStripHTML } from "./students-assigned.js";
import { listLoops, loadIntel, nextStage as loopStage } from "../intel/loop.js";
import { loopPanelHTML, onLoopClick, onLoopInput, startTextLoop } from "../intel/ui.js";
import { taskCardHTML } from "../task-steps.js";
import { familyFor, learnPanelHTML } from "../lesson-learn.js";
import { keepInView } from "../keep-in-view.js";
import {
  MARKS,
  annotateBarHTML,
  flowStep,
  feedbackBodyHTML,
  goalHTML,
  keyWordsHTML,
  keyWords,
  loadFrame,
  minutesOf,
  nextStepHTML,
  partialCredit,
  printFootHTML,
  printHeadHTML,
  railHTML,
  reflectionHTML,
  saveFrame,
  seenKey,
  storyPrintHTML,
  wellOnMiss,
} from "../lesson-frame.js";
import { fadeOffer } from "../practice-fade.js";
import { engageFlags } from "../engage/flags.js";

const IGN = raw("data-nsr-ignore");
// Transient per-visit check state: id → { ok, attempt, reveal }
const checked = new Map();
const sureNow = new Map(); // id → 1|2|3, the learner's optional "how sure" before checking
const writingChecks = new Map();
const tries = new Map(); // id → checks this visit (2nd miss reveals the answer)
const helpUsed = new Set();
let glossary = null; // tap-a-word help; only offered in supported mode
let mode = "supported";
let validation = "";
let renderGeneration = 0;
let loading = false;
let notFound = false; // the last render was the "We could not find that activity" page; there is nothing to mount on it
let earlyActive = false; // the audio-first player owns this activity (src/early/player.js)
let cur = null; // { band, domain, level, activity, list, index, record, playlist }
// Evidence Notebook on a Reading passage: pin mode turns sentences into select buttons; `picked` is the
// selected sentence index or data-point key. Gist notes are Learn-with-help scaffolds kept for this visit only.
let pinMode = false;
let picked = null;
const gists = new Map(); // activity id → string[]
let coachFeedback = null;
// Lesson frame: per-skill mini-lessons (content/lesson-learn.json), what was seen/what helped (one small key),
// whether the Learn panel is open this visit, and the pen tool and marks on a Reading passage (visit only).
let lessonLearn = null;
let esText = {}; // Spanish for feedback and focus tags (es-strings.json), keyed by the English string

/** An activity's own English guidance in the page's language: Spanish in Español, both in English + Español. The
 * English words being practiced stay English inside the Spanish (es-strings.json keeps them). */
const tx = (en) => (typeof en === "string" && esText[en] && (I.spanish || I.bilingual) ? I.T(en, esText[en]) : en);
let curFamily = null; // the skill family of the open activity (null until the data loads)
let frame = { seen: {}, reflect: {} };
const learnOpen = new Map(); // seenKey → boolean, once the learner opens or closes the panel this visit
let markTool = "";
const marks = new Map(); // activity id → Map(sentence index → tool)
// Listening Strategy Lab (Learn with help only): signal-word tags are UI state for this attempt.
const listenTags = new Map(); // id → Set("part:index")
// "Helpful words and starters" stays as the learner left it; it never opens by itself above the answer after Check.
const helpersOpen = new Set(); // ids
const modelBorrows = new Map(); // id → chosen technique id
/** A diagnosed listening miss holds the answer back until the learner replays the targeted part. */
const revealHeld = (c) => Boolean(c && !c.ok && c.reveal === "full" && c.diag && !c.replayed && canSpeak());

// A scratchpad for the current practice item. Never submit rehearsal text as an answer.
let rehearsal = ["", ""];
let rehearsing = false;
let listenLabOpen = false;
let helpRowOpen = false;
let retrying = false;
// The engagement layer (src/engage/shell.js), loaded only while its flag is on. null = the page as it always was.
let shell = null;
let toolbarOpen = false;
let stopShell = () => {};
// Richer interactions (src/engage/items/), loaded only while engage_interactions is on: { map, present, karaoke, compare }.
let rich = null;
let karaokeOpen = false;
let stopPresent = () => {};
const kinds = (a) => (rich ? rich.present.kindsFor(a, rich.map) : []);
/** Is there an answer to check? A richer interaction may know better; with none (or no opinion) the normal rule decides. */
const canCheck = (a, answer) => (presentKind(a) ? rich.present.presentReady(presentKind(a), a, answer) : null) ?? isAnswered(a, answer ?? seedAnswer(a));
const presentKind = (a) => (rich ? rich.present.presentFor(a, rich.map) : "");
const rehearsalPrompts = {
  Reading: [
    ["Explain your answer", "Explica tu respuesta"],
    ["What do you think?", "¿Qué piensas?"],
    ["Which detail supports it?", "¿Qué detalle lo apoya?"],
    "because",
  ],
  Listening: [
    ["Connect what you heard", "Relaciona lo que escuchaste"],
    ["What words stood out?", "¿Qué palabras te llamaron la atención?"],
    ["What do they tell you?", "¿Qué te dicen?"],
    "so",
  ],
  Speaking: [
    ["Rehearse before you speak", "Ensaya antes de hablar"],
    ["What do you want to say?", "¿Qué quieres decir?"],
    ["Give a reason or example.", "Da una razón o un ejemplo."],
    "because",
  ],
  Writing: [
    ["Build a sentence", "Construye una oración"],
    ["Write your main idea.", "Escribe tu idea principal."],
    ["Add a reason.", "Agrega una razón."],
    "because",
  ],
};

function rehearsalText() {
  const [idea, detail] = rehearsal.map((s) => s.trim());
  if (!idea || !detail) return idea || detail;
  const link = rehearsalPrompts[cur.domain][3];
  return `${idea.replace(/[.]$/, "")} ${link} ${detail}${/[.!?]$/.test(detail) ? "" : "."}`;
}

function rehearsalHTML() {
  const prompts = rehearsalPrompts[cur.domain];
  if (!prompts) return "";
  const text = rehearsalText();
  return html`<details class="strategy rehearsal" data-help ${rehearsing ? raw("open") : ""}>
    <summary>${icon("bulb")} ${I.T(...prompts[0])}</summary>
    <div class="rehearsal-body">
      <p>${I.T("Say or write two ideas in English. Listen. Then make one better. Your notes stay here until you leave.", "Di o escribe dos ideas en inglés. Escucha. Luego mejora una. Tus notas se quedan aquí hasta que salgas.")}</p>
      ${rehearsal.map((value, i) => html`<label>${I.T(...prompts[i + 1])}
        <input data-rehearse="${i}" lang="en" maxlength="180" value="${value}" autocomplete="off" ${IGN} />
      </label>`)}
      <p class="rehearsal-preview" lang="en">${text || `… ${prompts[3]} …`}</p>
      <button type="button" class="btn small" data-hear-draft data-say="${text}" ${text ? "" : raw("disabled")}>${icon("volume")} ${I.T("Hear my sentence", "Escuchar mi oración")}</button>
    </div>
  </details>`;
}

async function resolve(ctx) {
  const r = ctx.route;
  if (r.view === "play") {
    const ids = r.ids;
    const index = Math.min(Math.max(0, r.index), Math.max(0, ids.length - 1));
    const found = ids.length ? await findActivity(ids[index]) : null;
    if (!found) return null;
    return {
      ...found,
      index: found.list.indexOf(found.activity),
      playlist: { ids, index, title: r.title, sessionId: r.sessionId, set: r.set },
    };
  }
  const data = await loadDomain(ctx.band, r.domain).catch(() => null);
  const L = data?.levels?.[r.level];
  if (!L) {
    const found = await findActivity(r.id, { domain: r.domain });
    return found ? { ...found, index: found.list.indexOf(found.activity) } : null;
  }
  const list = ordered(L);
  // Numeric links (/Listening/A/3) predate strand ordering and counted in file order.
  const wanted = /^\d+$/.test(r.id)
    ? L.activities[Math.min(Number(r.id), L.activities.length - 1)]?.id
    : r.id;
  let index = list.findIndex((a) => a.id === wanted);
  if (index < 0) {
    const found = await findActivity(r.id, { domain: r.domain });
    if (found) return { ...found, index: found.list.indexOf(found.activity) };
    index = 0;
  }
  return {
    band: ctx.band,
    domain: r.domain,
    level: r.level,
    data,
    list,
    index,
    activity: list[index],
  };
}

const KLU = { inform: "Inform", narrate: "Narrate", explain: "Explain", argue: "Argue" };
const keyUseOf = (a) => KLU[purposeOf(a)] || "Inform";
const coachOptions = (a) => ({ keyUse: keyUseOf(a), modality: cur.domain === "Speaking" ? "speaking" : "writing", wordBank: wordBank(a), stage: mode === "independent" ? "independent" : "supported", expected: { minWords: Math.round(wordGoal(cur.level) * 0.6), maxWords: wordGoal(cur.level) * 2 } });

// learning.js returns these learner-facing sentences in English; the Spanish is looked up here by the
// English text and falls back to English for anything not listed.
const ES_LEARNING = {
  "Correct without opened help": "Correcto sin abrir la ayuda",
  "Correct after help or a retry": "Correcto después de ayuda o de un reintento",
  "Answer attempted · revisit": "Respuesta intentada · vuelve a verla",
  "Draft changed · review needed": "Borrador cambiado · falta revisar",
  "Written response · self-reviewed": "Respuesta escrita · revisada por ti",
  "Writing revised · improvement described": "Escritura corregida · mejora descrita",
  "Speaking practiced · self-reported": "Habla practicada · lo indicaste tú",
  "Speaking practiced · recording made in this tab": "Habla practicada · grabación hecha en esta pestaña",
  "Paper practice · self-reported": "Práctica en papel · lo indicaste tú",
  "Earlier practice · support use not recorded": "Práctica anterior · no se registró el uso de ayuda",
  "Listen for the main message first. Then listen again for the detail the question asks about.": "Escucha primero el mensaje principal. Luego escucha otra vez el detalle que pregunta la pregunta.",
  "Read the question, then find the part of the text that helps you answer. Check your choice against it.": "Lee la pregunta y busca la parte del texto que te ayuda a responder. Comprueba tu elección con ella.",
  "Plan your main idea. Say it aloud, add one useful detail, and listen to your explanation.": "Planea tu idea principal. Dila en voz alta, agrega un detalle útil y escucha tu explicación.",
  "Say your idea first. Write it, then reread it with the question beside you.": "Di tu idea primero. Escríbela y vuelve a leerla con la pregunta al lado.",
  "Read the directions, try one step, then check your work.": "Lee las instrucciones, prueba un paso y revisa tu trabajo.",
  "Name the person, object, or idea you are describing.": "Nombra la persona, el objeto o la idea que describes.",
  "Add a specific action, fact, or detail from the task.": "Agrega una acción, un dato o un detalle específico de la tarea.",
  "Tell the important events in an order the reader can follow.": "Cuenta los sucesos importantes en un orden que el lector pueda seguir.",
  "Add a detail that helps the reader understand what happened.": "Agrega un detalle que ayude al lector a entender lo que pasó.",
  "Describe what happened or how something works.": "Describe lo que pasó o cómo funciona algo.",
  "Explain why, using a detail or result from the task.": "Explica por qué, con un detalle o resultado de la tarea.",
  "State your claim or choice clearly.": "Di con claridad tu afirmación o tu elección.",
  "Support it with a reason and specific evidence from the task.": "Apóyala con una razón y evidencia específica de la tarea.",
};
/** Markup-safe text: English from learning.js, plus Spanish in Español and bilingual modes. */
const learnCopy = (en) => I.T(en, ES_LEARNING[en]);
const TAG_ES = { Claim: "Afirmación", Evidence: "Evidencia", Example: "Ejemplo" };

const isListening = (domain, a) => domain === "Listening" || a.listening;
/** Tap-a-word help is a support, so "on my own" never gets it. */
const wordHelp = () => (mode === "supported" ? glossary : null);
/** Opening any help counts as help used, so an independent result can never be contaminated. */
function noteHelp(id) {
  helpUsed.add(id);
  cur.record.supportUsed ||= {};
  cur.record.supportUsed[id] = true;
  save();
  signal?.v.hint();
}
/** Anonymous activity counts (shared/signals/client.js): one open visit per activity, never for writing or custom sheets. */
let signal = null;
function endSignal() {
  signal?.v.end();
  signal = null;
}
function signalActivity() {
  const id = cur?.activity?.id;
  if (!id || cur.domain === "Writing" || id.startsWith("custom:")) return endSignal();
  if (signal?.id === id) return;
  endSignal();
  signal = { id, v: trackActivity(`lab:${id}`), baseline: cur.record.results?.[id]?.date };
}
const save = () => saveRecord(cur.band, cur.domain, cur.level, cur.record);

/** The sketch pad and the Listening Strategy Lab (Learn with help only) sit in the Help row. */
function listenExtrasHTML(a) {
  const c = checked.get(a.id);
  const answeredOnce = Boolean(c) || cur.record.complete.includes(a.id);
  return html`${listeningStrategyHTML(a.id, { purpose: listeningPurpose(a), parts: listeningSegments(a.script), played: playCount(a.id) > 0 || answeredOnce, notes: loadListenNotes(storage, a.id), open: listenLabOpen })}`;
}

function stimulusHTML(a, ctx, glossed) {
  const listening = isListening(cur.domain, a);
  const c = checked.get(a.id);
  const answeredOnce = Boolean(c) || cur.record.complete.includes(a.id);
  const hasPassage = !listening && asList(a.passage).length > 0;
  // Learn with help adds the Listening Strategy Lab and an interactive transcript; "on my own" keeps
  // only the player (play, stop, speed) and, after an answer, the plain transcript.
  const lab = listening && a.script && mode === "supported";
  const karaoke = listening && a.script && mode === "supported" && !answeredOnce && kinds(a).includes("karaoke-listen");
  return html`${listening && a.script ? listenPlayerHTML(a.id, a.script, { rate: ctx.prefs.rate }) : ""}${karaoke ? rich.karaoke.karaokeHTML(I, a, { open: karaokeOpen }) : ""}
  ${listening && a.script && answeredOnce ? transcriptHTML(a.id, a.script, lab ? { interactive: true, tags: listenTags.get(a.id), target: c?.diag && !c.ok ? c.diag.segment : null } : {}) : ""} ${cur.domain === "Speaking" && a.type === "constructed" ? html`${speakStageHTML(a, I)}${visualsHTML({ ...a, picture: undefined })}` : visualsHTML(a)}
  ${cur.domain === "Writing" && a.type === "constructed" ? writingSceneHTML(a, I) : ""}
  ${
    hasPassage
      ? html`
        <details class="reading-toolbox" ${pinMode || markTool ? "open" : ""}>
          <summary>${I.T("Mark text or pin evidence", "Marcar texto o fijar evidencia")}</summary>
        <div class="act-reading-tools" role="group" aria-label="${I.S("Reading tools", "Herramientas de lectura")}">
          ${evidencePinHTML(a)}
          ${pinMode ? "" : annotateBarHTML(I, { tool: markTool, count: marks.get(a.id)?.size || 0 })}
        </div>
        </details>
        <article class="passage lf-passage" data-reading-passage="${a.id}">
          ${a.passageTitle ? html`<h3>${a.passageTitle}</h3>` : ""}
          ${renderPassageSentences(asList(a.passage), {
            glossary: pinMode ? null : wordHelp(),
            seen: glossed,
            tagMode: pinMode,
            pickKey: a.id,
            picked: typeof picked === "number" ? picked : -1,
            pinned: pinnedIndex(loadNotebook(storage), a.id, passageSentences(a.passage).map((x) => x.text)),
            gist: mode === "supported" ? gists.get(a.id) || [] : null,
          })}
        </article>
        ${pinMode && points(a).length ? html`<section aria-labelledby="nbData-${a.id}"><h3 id="nbData-${a.id}" class="helper-title">${I.T("Pin a data point", "Fija un dato")}</h3><ul class="chips" role="list">${points(a).map((t, i) => dataPickHTML(`${a.id}|d${i}`, t, { picked: picked === `d${i}`, tag: itemsFrom(loadNotebook(storage), a.id).find((x) => x.text === t)?.tag }))}</ul></section>` : ""}
        ${mode === "supported" ? html`<details class="helpers nb-organizer-wrap"><summary>${icon("grid")} ${I.T("Graphic organizer: Claim · Evidence · Example", "Organizador gráfico: Afirmación · Evidencia · Ejemplo")}</summary><div class="helper-body">${organizerHTML(itemsFrom(loadNotebook(storage), a.id))}<p class="fine">${I.T("Turn on “Pin evidence” and tag sentences to fill it.", "Activa “Fijar evidencia” y etiqueta oraciones para llenarlo.")} <a href="${BASE}/evidence?grades=${cur.band}#notebook">${I.T("Open my Evidence Notebook", "Abrir mi Cuaderno de evidencia")}</a></p></div></details>` : ""}`
      : ""
  }
  ${
    a.prompt && !hasPassage
      ? html`<div class="prompt">
          <p class="prompt-text">${wordHelp() ? glossInline(a.prompt, wordHelp(), glossed) : a.prompt}</p>
          ${cur.domain !== "Reading" || mode === "supported" ? html`<button type="button" class="ghost small" data-say="${a.prompt}">${icon("volume")} ${I.T("Hear question", "Escuchar la pregunta")}</button>` : ""}
        </div>`
      : ""
  }
  ${wordHelp() ? glossListHTML(glossList([...asList(a.passage), a.prompt || ""], wordHelp())) : ""}`;
}

/** Data points of a Reading activity's chart or table, as pinnable text. */
const points = (a) => dataPoints(a.chart, a.table);
/** Text for the current selection (a sentence index or a data-point key "d<n>"). */
function pickedText(a) {
  if (typeof picked === "number") return passageSentences(a.passage)[picked]?.text || "";
  if (typeof picked === "string") return points(a)[Number(picked.slice(1))] || "";
  return "";
}

/** Pin-evidence toggle and, while it is on, the tag bar for the selected sentence or data point. */
function evidencePinHTML(a) {
  const text = pinMode ? pickedText(a) : "";
  return html`<div class="nb-pin-tools">
    <button type="button" class="btn small" data-nb-pin-mode aria-pressed="${String(pinMode)}">${icon("pin")} ${pinMode ? I.T("Done pinning", "Terminar de fijar") : I.T("Pin evidence", "Fijar evidencia")}</button>
    ${pinMode ? tagBarHTML(text ? { text } : null) : ""}
  </div>`;
}

const lookBack = () => I.T("Look back at the sentence, table, or chart that supports your answer.", "Vuelve a la oración, la tabla o la gráfica que apoya tu respuesta.");

function sureHTML(a) {
  const now = sureNow.get(a.id) ?? null;
  return html`<details class="sure-fold" ${now ? raw("open") : ""}>
    <summary>${I.T("How sure are you? (optional)", "¿Qué tan seguro o segura estás? (opcional)")}</summary>
    <div class="sure-row" role="group" aria-label="${I.S("How sure are you? (optional)", "¿Qué tan seguro o segura estás? (opcional)")}">
      ${SURE.map((s) => html`<button type="button" class="cat-chip" data-sure="${s.id}" aria-pressed="${now === s.id}">${I.T(s.en, s.es)}</button>`)}
    </div>
  </details>`;
}

function sureNoteHTML(c) {
  const note = c?.sure ? sureFlag(c.ok, c.sure) : null;
  return note?.flag ? html`<p class="sure-note is-${note.flag}" role="status">${icon(note.flag === "sure-wrong" ? "alert" : note.flag === "lucky" ? "retry" : "check")} ${I.T(note.en, note.es)}</p>` : "";
}

function feedbackHTML(a) {
  return html`${feedbackBody(a)}${sureNoteHTML(checked.get(a.id))}`;
}

/** Explain the wrong option a learner chose when the authored item provides a diagnosis. */
function pickedNote(a) {
  const notes = missNotes(a, answerOf(cur.record, a.id));
  if (!notes.length) return "";
  if (notes.every((n) => !n.label))
    return html`<p class="fb-why"><strong>${I.T("Why that choice does not fit:", "Por qué esa opción no encaja:")}</strong> ${notes.map((n, i) => html`${i ? " " : ""}${tx(n.note)}`)}</p>`;
  return html`<div class="fb-why"><strong>${I.T("Look again:", "Vuelve a mirar:")}</strong><ul class="fb-why-list">${notes.map((n) => html`<li><span class="fb-why-label" lang="en">${n.label}</span> ${tx(n.note)}</li>`)}</ul></div>`;
}

/** The next step right inside the result, so a finished item never needs a scroll to move on. */
function feedbackNextHTML() {
  const l = navLinks();
  if (l.next) return html`<a class="btn btn-primary small fb-next" href="${l.next}">${I.T("Next activity", "Siguiente actividad")} ${icon("arrow-right")}</a>`;
  return html`<a class="btn btn-primary small fb-next" href="${l.end}">${l.playlist ? I.T("Finish", "Terminar") : I.T("Back to the room", "Volver a la sala")} ${icon("check")}</a>`;
}

/** Folded extra help under the one-line result, so each answer shows a clear verdict and one next action. */
const moreHelp = (label, body) => html`<details class="fb-more"><summary>${label}</summary>${body}</details>`;

function feedbackBody(a) {
  const c = checked.get(a.id);
  if (!c) return "";
  if (c.ok) {
    const next = cur.domain === "Speaking" ? html`<strong>${I.T("Now say it:", "Ahora dilo:")}</strong> ${I.T("record yourself saying the best answer.", "graba tu voz diciendo la mejor respuesta.")}` : a.extension ? html`<strong>${I.T("Go further:", "Ve más allá:")}</strong> ${tx(a.extension)}` : cur.domain === "Reading" ? lookBack() : "";
    const canModel = Boolean(curFamily) && mode === "supported";
    return html`<div class="feedback is-right" role="status">
      <div class="fb-head">
        <p class="fb-title">${icon("check")} ${c.attempt === 1 ? I.T("Correct!", "¡Correcto!") : I.T("You got it!", "¡Lo lograste!")}</p>
        ${feedbackNextHTML()}
      </div>
      <p class="fb-lead">${a.correct ? tx(a.correct) : I.T("Your answer matches the task.", "Tu respuesta coincide con la tarea.")}</p>
      ${next || canModel ? moreHelp(I.T("Go further", "Ve más allá"), feedbackBodyHTML(I, { next, canModel })) : ""}
    </div>`;
  }
  if (c.diag && mode === "supported" && (c.reveal !== "full" || revealHeld(c)))
    return listeningTrapHTML(c.diag, { held: revealHeld(c), hint: tx(a.hint) });
  if (c.reveal === "full" && mode === "supported")
    return html`<div class="feedback is-shown" role="status">
      <div class="fb-head">
        <p class="fb-title">${icon("info")} ${I.T("Here is the answer", "Aquí está la respuesta")}</p>
        <button type="button" class="btn small" data-retry>${I.T("Try it again", "Inténtalo otra vez")}</button>
        ${feedbackNextHTML()}
      </div>
      <p class="fb-lead"><strong>${correctAnswerText(a)}</strong></p>
      ${moreHelp(
        I.T("Why?", "¿Por qué?"),
        html`${pickedNote(a)}${feedbackBodyHTML(I, { well: wellOnMiss(I, partialCredit(a, answerOf(cur.record, a.id))), next: tx(a.support) || (cur.domain === "Reading" ? lookBack() : ""), canModel: Boolean(curFamily) })}`,
      )}
    </div>`;
  return html`<div class="feedback is-hint" role="status">
    <div class="fb-head">
      <p class="fb-title">${icon("retry")} ${I.T("Not quite", "Todavía no")}</p>
      <button type="button" class="btn small" data-retry>${I.T("Try again", "Intentar de nuevo")}</button>
    </div>
    ${mode === "supported" && pickedNote(a) ? pickedNote(a) : ""}
    <p class="fb-lead">${a.hint && mode === "supported" ? tx(a.hint) : I.T("Review the task, then try again. Switch to Core for a clue.", "Revisa la tarea y vuelve a intentarlo. Cambia a Intermedio para ver una pista.")}</p>
    ${moreHelp(
      I.T("More help", "Más ayuda"),
      html`${feedbackBodyHTML(I, {
        well: wellOnMiss(I, partialCredit(a, answerOf(cur.record, a.id))),
        next: cur.domain === "Reading" ? lookBack() : "",
        canModel: Boolean(curFamily) && mode === "supported",
      })}`,
    )}
  </div>`;
}

function interactiveHTML(a) {
  const c = checked.get(a.id);
  const answer = answerOf(cur.record, a.id);
  const reveal = c ? (c.ok || revealHeld(c) ? "mark" : c.reveal || "mark") : "none";
  return html`${retrying && mode === "supported" && !c && a.hint ? html`<p class="retry-clue">${icon("bulb")} ${tx(a.hint)}</p>` : ""}
  ${cur.domain === "Speaking" ? html`<p class="fine warmup-note">${icon("speaking")}<span><strong>${I.T("Warm-up, not speaking evidence.", "Calentamiento, no evidencia de habla.")}</strong> ${I.T("Picking a model answer is practice with help. To show your speaking, record your own words in the", "Elegir una respuesta modelo es práctica con ayuda. Para mostrar cómo hablas, graba tus propias palabras en el")} <a href="${BASE}/speak?grades=${cur.band}">${I.T("Speaking Studio", "Estudio de habla")}</a>.</span></p>` : ""}${presentKind(a) ? rich.present.presentHTML(presentKind(a), I, a, answer, { reveal }) : inputHTML(a, answer, { reveal })}
  ${!c ? sureHTML(a) : ""}
  ${!c ? html`<button type="button" class="btn btn-primary btn-check" data-check ${canCheck(a, answer) ? "" : raw("disabled")}>${I.T("Check my answer", "Revisar mi respuesta")}</button>` : ""}
  ${shell ? shell.resultHTML(I, { result: c, done: Boolean(c?.ok), passportHref: `${BASE}/passport?grades=${cur.band}` }) : ""}${feedbackHTML(a)}
  ${["Reading", "Listening"].includes(cur.domain) && c?.ok ? retellHTML(I, { activity: a, domain: cur.domain, level: cur.level, mode, record: cur.record }) : ""}
  ${cur.domain === "Speaking" && c?.ok ? recorderHTML(a.id, { level: cur.level, recording: isRecording(a.id) }) : ""}`;
}

function speakingHTML(a) {
  const notes = cur.record.notes[a.id] || "";
  const hasTake = takesFor(a.id).length > 0 || cur.record.practiced[a.id];
  const savedChecks = cur.record.selfChecks[a.id] || {};
  const checks = {
    ...savedChecks,
    topic: savedChecks.topic ?? savedChecks.answered,
    details: savedChecks.details ?? savedChecks.words,
    thinking: savedChecks.thinking ?? savedChecks.connected,
  };
  return html`${recorderHTML(a.id, { prompt: a.prompt, level: cur.level, recording: isRecording(a.id), models: hasTake && mode === "supported" ? a.models : null, activity: a })}
    ${kinds(a).includes("speak-compare") ? rich.compare.compareHTML(I, { id: a.id, takes: takesFor(a.id), recording: isRecording(a.id), model: mode === "supported" && a.models ? a.models[cur.level] || a.models.B || a.models.A : "" }) : ""}
    ${!hasTake && a.models ? html`<p class="fine">${I.T("Record your answer, or say it to a partner. Then choose Starter or Core to hear sample answers.", "Graba tu respuesta o dila a un compañero. Luego elige Inicial o Intermedio para oír ejemplos.")}</p>` : ""}
    <details class="sp-after" ${hasTake ? raw("open") : ""}>
      <summary>${I.T("Plan and check yourself", "Planea y revisa tu respuesta")}</summary>
    <label class="field">
      <span>${a.responseLabel || I.T("Planning notes (optional)", "Notas para planear (opcional)")}</span>
      <textarea
        rows="3"
        data-note
        placeholder="${a.responsePlaceholder || I.S("Words or ideas I will say…", "Palabras o ideas que voy a decir…")}"
        ${IGN}
      >
${notes}</textarea>
    </label>
    <section class="task-criteria"><h2>${I.T("What to include", "Qué incluir")}</h2><ul>${taskCriteria(a).map((c) => html`<li>${learnCopy(c)}</li>`)}</ul></section>
    ${speakingChecksHTML(checks)}
    <label class="practiced"
      ><input
        type="checkbox"
        data-practiced
        ${cur.record.practiced[a.id] ? raw("checked") : ""}
        ${IGN}
      />
      ${I.T("I practiced out loud (with a partner or my teacher).", "Practiqué en voz alta (con un compañero o con mi docente).")}</label
    >
    </details>
    <button type="button" class="btn btn-primary" data-save-speaking>
      ${I.T("Save my speaking practice", "Guardar mi práctica de habla")}
    </button>
    ${cur.record.complete.includes(a.id) ? html`<p class="saved-note">${icon("check")} ${I.T("Your practice is saved. Your voice recording is not saved. Try again and add one detail.", "Tu práctica está guardada. La grabación de tu voz no se guarda. Inténtalo otra vez y añade un detalle.")}</p>` : ""}
    ${cur.record.results[a.id]?.total && cur.record.results[a.id]?.meaningful !== false ? html`<section class="practice-score" role="status" aria-label="${I.S("Speaking practice score", "Puntos de práctica de habla")}">
      <p class="eyebrow">${I.T(`Practice score · ${cur.record.results[a.id].score} of ${cur.record.results[a.id].total}`, `Puntos de práctica · ${cur.record.results[a.id].score} de ${cur.record.results[a.id].total}`)}</p>
      <h3>${practiceCopy(cur.record.results[a.id].band, I)}</h3>
      <p>${I.T("Use your checklist and your teacher's notes. What can you make better? This is not an official ACCESS score.", "Usa tu lista y las notas de tu docente. ¿Qué puedes mejorar? Esto no es un puntaje oficial de ACCESS.")}</p>
    </section>` : ""}`;
}

/**
 * Learning mode ("Learn with help") only: after the writing check, the Language Intelligence loop (src/intel) can
 * continue with one strength, one next step, a revision and a new task. The existing check and score stay as they
 * are. "Try independently" never shows it, so an independent attempt is not coached.
 */
let intelCtx = null;
const intelClosed = new Set();
function accessLoopHTML(a) {
  if (mode !== "supported" || !intelCtx) return "";
  const loop = listLoops(loadIntel(), { src: "access", taskId: a.id }).sort((x, y) => String(y.createdAt).localeCompare(String(x.createdAt)))[0];
  if (loop && !(loopStage(loop) === "done" && intelClosed.has(loop.id))) {
    const panel = loopPanelHTML(intelCtx, loop.id, {
      onDone: (l) => {
        intelClosed.add(l.id);
        intelCtx.rerender();
      },
    });
    if (panel) return html`<div id="act-intel">${panel}</div>`;
  }
  return html`<p class="intel-entry" id="act-intel">
    <button type="button" class="btn" data-intel-coach>${icon("growth")} ${I.T("Revise with the language coach and try a new task", "Revisar con el entrenador de lenguaje y probar una tarea nueva")}</button>
  </p>`;
}

function writingHTML(a) {
  const text = cur.record.notes[a.id] || "";
  const goal = wordGoal(cur.level);
  const bank = mode === "supported" ? wordBank(a).slice(0, 12) : [];
  const result = writingChecks.get(a.id);
  const savedResult = cur.record.results[a.id];
  const savedScore = result?.practice || (savedResult?.meaningful !== false ? savedResult?.practice : null);
  const usedWords = new Set(bankWordsUsed(text, wordBank(a)).map(bankKey));
  const wsOn = cur.domain === "Writing" && mode === "supported";
  return html`${wsOn ? writingSupportHTML({ a, I, level: cur.level, record: cur.record, text, bank: wordBank(a) }) : ""}${!wsOn && mode === "supported" && (bank.length || (a.frames || []).length) ? html`<details class="writing-starters"><summary>${I.T("Writing starters", "Ayudas para escribir")}</summary>` : ""}${
      !wsOn && bank.length
        ? html`<ul class="wordbank" aria-label="${I.S("Word bank", "Banco de palabras")}">
            ${bank.map((w) => html`<li class="${usedWords.has(String(w).split("/")[0].trim().toLowerCase()) ? "is-used" : ""}">${w}</li>`)}
          </ul>`
        : ""
    }
    ${
      !wsOn && mode === "supported" && (a.frames || []).length
        ? html`<ul class="frames inline">
            ${a.frames.map((f) => html`<li>${f}</li>`)}
          </ul>`
        : ""
    }
    ${!wsOn && mode === "supported" && (bank.length || (a.frames || []).length) ? raw("</details>") : ""}
    ${keyWarmupHTML(I, cur.band, cur.level)}
    <label class="field">
      <span>${a.responseLabel || I.T("Your writing", "Tu escritura")}</span>
      <textarea
        rows="${cur.level === "C" ? 10 : 6}"
        data-note
        spellcheck="${mode === "supported"}"
        placeholder="${a.responsePlaceholder || I.S("Write your answer here.", "Escribe tu respuesta aquí.")}"
        ${IGN}
      >
${text}</textarea>
    </label>
    <p class="fine">${I.T("Answer the question first. You do not have to reach the word goal. Good details matter more than length.", "Primero responde la pregunta. No tienes que llegar a la meta de palabras. Los buenos detalles importan más que el largo.")}</p>
    <p class="meter">
      <span class="meter-bar"
        ><span
          style="width:${Math.min(100, Math.round((wordCount(text) / goal) * 100))}%"
        ></span></span
      ><span data-meter>${I.T(`${wordCount(text)} / about ${goal} words`, `${wordCount(text)} / unas ${goal} palabras`)}</span>
    </p>
    ${cur.domain === "Writing" ? writingCheckHTML({ a, I, text, supported: mode === "supported" }) : ""}
    <div class="row-actions">
      <button type="button" class="btn btn-primary" data-check-writing>${I.T("Check my writing", "Revisar mi escritura")}</button>
      <button type="button" class="btn btn-secondary" data-ask-coach>
        ${icon("detective")} ${I.T("Language Coach", "Entrenador de lenguaje")}
      </button>
      <button type="button" class="ghost" data-read-writing data-say="${text || "Write something first."}">
        ${icon("volume")} ${I.T("Read my writing to me", "Leer mi escritura en voz alta")}
      </button>
    </div>
    ${coachFeedback ? coachCardHTML(coachFeedback, text, { patternHref: (id) => `${BASE}/detective/${id}?grades=${cur.band}` }) : ""}
    ${cur.domain === "Writing" && cur.record.complete.includes(a.id) && text.trim() ? finishedCardHTML({ a, I }) : ""}
    ${savedScore ? html`<section class="practice-score" aria-label="${I.S("Writing practice score", "Puntos de práctica de escritura")}" role="status">
      <p class="eyebrow">${I.T(`Practice score · ${savedScore.score} of ${savedScore.total}`, `Puntos de práctica · ${savedScore.score} de ${savedScore.total}`)}</p>
      <h3>${practiceCopy(savedScore.band, I)}</h3>
      <p>${I.T("The computer only looks for things it can see in your writing. It does not know what you mean. It is not a language score.", "La computadora solo busca cosas que puede ver en tu texto. No sabe lo que quieres decir. No es un puntaje de lenguaje.")}</p>
      <ul>${savedScore.checks.map((check) => html`<li class="${check.ok ? "is-met" : "is-next"}"><span aria-hidden="true">${icon(check.ok ? "check" : "x")}</span>${practiceCopy(check.label, I)}</li>`)}</ul>
      <p><strong>${I.T("Next step:", "Siguiente paso:")}</strong> ${practiceCopy(savedScore.nextStep, I)}</p>
    </section>` : ""}
    ${
      result
        ? html`<div class="feedback is-hint" role="status">
              <p class="fb-title">${I.T("Review your meaning first", "Primero revisa si tu mensaje se entiende")}</p>
              <ul>${taskCriteria(a).map((c) => html`<li>${learnCopy(c)}</li>`)}</ul>
              <p><strong>${I.T("One next step:", "Un siguiente paso:")}</strong> ${result.nextMoves[0] ? `${result.nextMoves[0].title}. ${result.nextMoves[0].ask}` : I.T("Read your answer aloud. Keep only details that help answer the question.", "Lee tu respuesta en voz alta. Deja solo los detalles que ayudan a responder la pregunta.")}</p>
              ${result.strengths.length ? html`<details><summary>${I.T("What the checker noticed", "Lo que notó el revisor")}</summary>
              <ul class="checks">${result.strengths.slice(0, 4).map((x) => html`<li class="ok">${icon("check")} ${x.text}</li>`)}</ul></details>` : ""}
              ${mode === "supported" && result.word.bankUsed.length ? html`<p class="fine">${I.T("Word-bank words you used:", "Palabras del banco que usaste:")} ${result.word.bankUsed.join(", ")}</p>` : ""}
              <p class="fine">
                ${I.T("The computer cannot check your meaning or give a score. Did you answer every part? Did you add a detail? Ask your teacher for feedback.", "La computadora no puede revisar el significado ni dar un puntaje. ¿Respondiste cada parte? ¿Añadiste un detalle? Pide comentarios a tu docente.")}
              </p>
            </div>
            <label class="field"><span>${I.T("What did you improve, or what did you check?", "¿Qué mejoraste o qué revisaste?")}</span><textarea data-reflection rows="2" data-nsr-ignore>${cur.record.reflections[a.id] || ""}</textarea></label>
            <button type="button" class="btn btn-primary" data-finish-writing>${I.T("Save my reviewed writing", "Guardar mi escritura revisada")}</button>
            ${accessLoopHTML(a)}
            <details class="draft-history"><summary>${I.T("Compare my first and current draft", "Comparar mi primer borrador con el actual")}</summary>
              <h3>${I.T("First draft", "Primer borrador")}</h3><p>${cur.record.drafts[a.id]?.first || text}</p>
              <h3>${I.T("Current draft", "Borrador actual")}</h3><p>${text}</p>
              ${
                cur.record.drafts[a.id]?.first && cur.record.drafts[a.id]?.first !== text
                  ? html`<div class="revision-coach-card card">
                      <h4>${icon("growth")} ${I.T("Revision Growth Summary", "Resumen del avance en la revisión")}</h4>
                      <ul>
                        ${compareDrafts(cur.record.drafts[a.id].first, text, coachOptions(a)).changes.map((c) => html`<li>${icon("star")} ${c.label}: ${c.from} → ${c.to}</li>`)}
                      </ul>
                    </div>`
                  : ""
              }
            </details>
            ${a.models && mode === "supported" ? modelLadderHTML(a.models, cur.level, a) : ""}`
        : ""
    }`;
}

function worksheetHTML(a) {
  return html`<div class="worksheet">
      ${(a.sheet || []).map(
        (s) =>
          html`<section>
            <h4>${s.heading}</h4>
            <ol class="ws-lines">
              ${(s.items || []).map((i) => html`<li>${i}<span class="ws-line" aria-hidden="true"></span></li>`)}
            </ol>
          </section>`,
      )}
      <p class="ws-name">${I.T("Name: ______________________ Date: ____________", "Nombre: ______________________ Fecha: ____________")}</p>
    </div>
    <div class="row-actions">
      <button type="button" class="btn btn-primary" data-print>${icon("print")} ${I.T("Print this page", "Imprimir esta página")}</button>
      <button type="button" class="ghost" data-mark-done>
        ${cur.record.complete.includes(a.id) ? html`${icon("check")} ${I.T("Done", "Hecho")}` : I.T("Mark as done", "Marcar como hecho")}
      </button>
    </div>`;
}

function answerZone(a) {
  if (a.type === "worksheet") return worksheetHTML(a);
  if (a.type === "constructed") return cur.domain === "Speaking" ? speakingHTML(a) : writingHTML(a);
  return interactiveHTML(a);
}

const familyOf = (ctx) => getFamily(ctx.prefs);

/** English directions, plus the Spanish translation in Español and bilingual modes (Spanish first in Español). */
function directionsBlocks(a, es) {
  const english = html`<div class="directions">
    ${icon("info", "directions-icon")}
    <p lang="en">${a.directions}</p>
    <button type="button" class="ghost small" data-say="${a.directions}" aria-label="${I.S("Hear directions aloud", "Escuchar en inglés: las instrucciones")}">
      ${icon("volume")} ${I.T("Hear directions", "Escuchar en inglés")}
    </button>
  </div>`;
  if (!(I.spanish || I.bilingual) || !es.directions) return english;
  const spanish = html`<div class="directions directions-es">
    ${icon("info", "directions-icon")}
    <p lang="es">${es.directions}</p>
    <button type="button" class="ghost small" data-say-es="${es.directions}" aria-label="Escuchar en español: las instrucciones">
      ${icon("volume")} Escuchar en español
    </button>
  </div>`;
  return I.spanish ? html`${spanish}${english}` : html`${english}${spanish}`;
}

/** Where Previous, Next and the last-step button go (playlist or room list, honoring the grade focus). */
function navLinks() {
  if (cur.playlist) {
    const { ids, index, title } = cur.playlist;
    const at = (i) =>
      `${BASE}/play?ids=${ids.join(",")}&i=${i}&grades=${cur.band}&mode=${mode}${title ? `&t=${encodeURIComponent(title)}` : ""}${cur.playlist.sessionId ? `&sid=${encodeURIComponent(cur.playlist.sessionId)}` : ""}${cur.playlist.set ? "&set=1" : ""}`;
    return {
      prev: index > 0 ? at(index - 1) : "",
      next: index < ids.length - 1 ? at(index + 1) : "",
      end: cur.playlist.set ? `${BASE}/set/done?v=1&ids=${ids.join(",")}${title ? `&l=${encodeURIComponent(title)}` : ""}` : cur.playlist.sessionId ? `${BASE}/session-done/${encodeURIComponent(cur.playlist.sessionId)}?grades=${cur.band}` : `${BASE}/family/progress?done=1&grades=${cur.band}`,
      count: I.T(`${index + 1} of ${ids.length}`, `${index + 1} de ${ids.length}`),
      playlist: true,
    };
  }
  // With a grade focus, Previous / Next skip activities written for other grades (the open one always counts).
  const shown = byGradeFocus(cur.list, cur.gradeFocus, (a) => (a.id === cur.activity.id ? undefined : a.grades));
  const at = shown.indexOf(cur.activity);
  const prev = shown[at - 1];
  const next = shown[at + 1];
  return {
    prev: prev ? activityHref(cur.domain, cur.level, prev.id) : "",
    next: next ? activityHref(cur.domain, cur.level, next.id) : "",
    end: roomHref(cur.domain, cur.level),
    count: I.T(`${at + 1} of ${shown.length}`, `${at + 1} de ${shown.length}`),
  };
}

function navHTML() {
  const l = navLinks();
  const label = cur.playlist ? I.S("Playlist", "Lista de actividades") : I.S("Activities", "Actividades");
  return html`<nav class="act-nav" aria-label="${label}">
    ${l.prev ? html`<a class="btn" href="${l.prev}">${icon("arrow-left")} ${I.T("Previous", "Anterior")}</a>` : html`<span></span>`}
    <span class="act-count">${l.count}</span>
    ${l.next ? html`<a class="btn btn-primary" href="${l.next}">${I.T("Next", "Siguiente")} ${icon("arrow-right")}</a>` : l.playlist ? html`<a class="btn btn-primary" href="${l.end}">${I.T("Finish", "Terminar")} ${icon("check")}</a>` : html`<a class="btn btn-primary" href="${l.end}">${I.T("Back to the room", "Volver a la sala")} ${icon("check")}</a>`}
  </nav>`;
}

/** The same link in "on my own" mode, for the next-best-step card. */
function independentLink(href) {
  if (!href) return "";
  const u = new URL(href, "https://lab.invalid");
  u.searchParams.set("mode", "independent");
  u.searchParams.set("grades", cur.band);
  return u.pathname + u.search;
}

/** Everything the lesson frame adds around the task, derived from the activity plus its skill family. */
function lessonFrameView(a, es, done) {
  curFamily = familyFor(lessonLearn, cur.domain, a.skill);
  const key = curFamily ? seenKey(cur.band, cur.domain, curFamily.id) : "";
  const c = checked.get(a.id);
  const attempted = Boolean(c || writingChecks.get(a.id) || cur.record.results[a.id]);
  const finished = done || Boolean(c && !c.ok && c.reveal === "full");
  const supportUsed = helpUsed.has(a.id) || Boolean(cur.record.supportUsed?.[a.id]);
  const learnSeen = Boolean(key && frame.seen[key]);
  // The activity comes first: the skill lesson opens only when someone asks for it (Joel, 2026-12-10).
  const open = mode === "supported" && Boolean(curFamily) && Boolean(learnOpen.get(key));
  const ans = answerOf(cur.record, a.id);
  const started = attempted || (ans !== undefined && isAnswered(a, ans)) || (isListening(cur.domain, a) && playCount(a.id) > 0) || Boolean(rehearsalText().trim());
  const step = flowStep({ started, checked: finished || attempted });
  const links = navLinks();
  const words = mode === "supported" ? keyWords(a) : [];
  const model = {
    skill: { en: a.skill || a.title, es: es.skill || a.skill || a.title },
    minutes: minutesOf(a),
    can: curFamily?.can || null,
    focus: asList(a.wida).slice(0, 2).map(tx),
  };
  return {
    rail: railHTML(I, step, cur.domain),
    goal: goalHTML(I, model),
    words: keyWordsHTML(I, words, { open: helpersOpen.has(`${a.id}:words`) }),
    hasWords: words.length > 0,
    learnOpen: open,
    learn: mode === "supported" ? learnPanelHTML(I, curFamily, { open, first: !learnSeen }) : "",
    after: finished
      ? html`<section class="lf-after" aria-label="${I.S("After the activity", "Después de la actividad")}">
          ${reflectionHTML(I, { mode, picked: frame.reflect[a.id]?.id || "" })}
          ${nextStepHTML(I, { ok: done, supportUsed, mode, fade: done && !supportUsed && fadeOffer(cur.record), nextHref: links.next, independentHref: independentLink(links.next), roomHref: links.end, hasLearn: mode === "supported" && Boolean(curFamily) })}
        </section>`
      : "",
    printHead: printHeadHTML(I, a.title),
    printFoot: printFootHTML(I),
  };
}

function sourceHeading(I, domain, listening) {
  if (listening) return I.T("Listen and notice", "Escucha y observa");
  if (domain === "Reading") return I.T("Read and notice", "Lee y observa");
  if (domain === "Writing") return I.T("Read and plan", "Lee y planifica");
  return I.T("Look and plan", "Mira y planifica");
}

function responseHeading(I, domain, type) {
  if (type === "worksheet") return I.T("Work on paper", "Trabaja en papel");
  if (domain === "Speaking")
    return type === "constructed"
      ? I.T("Speak and review", "Habla y revisa")
      : I.T("Warm up your speaking", "Prepara tu respuesta oral");
  if (domain === "Reading") return I.T("Answer from the text", "Responde con el texto");
  if (domain === "Listening") return I.T("Answer what you heard", "Responde sobre lo que escuchaste");
  if (domain === "Writing") return I.T("Write and revise", "Escribe y mejora");
  return I.T("Respond and review", "Responde y revisa");
}

let I = makeI18n("en");
let level = "l3_4";
const LEVEL_OF_MODE = { starter: "l1_2", supported: "l3_4", independent: "l5_6" };
const LEVEL_CHOICES = [
  ["starter", "l1_2", "Starter", "Inicial"],
  ["supported", "l3_4", "Core", "Intermedio"],
  ["independent", "l5_6", "Stretch", "Avanzado"],
];
const levelFieldHTML = () => html`<fieldset class="practice-mode no-print"><legend>${I.T("My level", "Mi nivel")}</legend>
          ${LEVEL_CHOICES.map(([value, id, en, es]) => html`<label><input type="radio" name="practiceMode" value="${value}" data-mode ${level === id ? raw("checked") : ""} data-nsr-ignore /> ${I.T(en, es)}</label>`)}
          ${mode === "independent" ? html`<p class="fine">${I.T("Hints stay closed until you check.", "Las pistas quedan cerradas hasta que revises.")}</p>` : ""}</fieldset>`;
/** Pictures for this text, unless the activity already has its own picture. Never in Stretch. */
const picturesFor = (a) =>
  mode === "independent" || a.picture || a.scene ? "" : textPicturesHTML(I, [...asList(a.passage), ...asList(a.script).map((s) => s?.text || s), a.prompt || ""], a.vocabulary);

async function loadRich() {
  const [map, present, karaoke, compare] = await Promise.all([loadInteractions(), import("../engage/items/present.js"), import("../engage/items/karaoke.js"), import("../engage/items/compare.js")]);
  return { map, present, karaoke, compare };
}

function toolsRowHTML(a) {
  const body = html`${levelFieldHTML()}${a.type === "worksheet" ? "" : toolsSlot()}`;
  if (!shell) return html`<div class="act-tools-row no-print">${body}</div>`;
  const [, , en, es] = LEVEL_CHOICES.find((c) => c[1] === level) || LEVEL_CHOICES[1];
  return shell.toolbarHTML(I, { body, levelName: I.T(en, es), open: toolbarOpen });
}

/** What the one big button does now: start the source, go to the answer, or move on. */
function startModel(a, listening, done) {
  const links = navLinks();
  const answer = answerOf(cur.record, a.id);
  const begun = (answer !== undefined && isAnswered(a, answer)) || (listening && playCount(a.id) > 0);
  return {
    id: a.id,
    domain: cur.domain,
    listening: listening && Boolean(a.script) && canSpeak(),
    step: done && !retrying ? "next" : begun && !["constructed", "worksheet"].includes(a.type) ? "answer" : "start",
    nextHref: links.next || links.end,
    nextLabel: links.next ? I.T("Next activity", "Siguiente actividad") : I.T("Finish", "Terminar"),
  };
}

/** Draws the page again, then lets the engagement layer react to what was just checked or finished. */
function rerenderWith(ctx, react) {
  const id = cur.activity.id;
  Promise.resolve(ctx.rerender()).then(() => {
    const root = document.querySelector(".activity, .early-player");
    if (shell && root && cur?.activity?.id === id) react(root);
  });
}

export async function render(ctx) {
  closeGloss({ restoreFocus: false });
  // Claim the generation before any await, so a later route or an unmount always supersedes this render; the
  // stylesheet loads alongside the content instead of ahead of it.
  const generation = ++renderGeneration;
  notFound = false;
  const sheet = Promise.all([ensureStylesheet("family.css"), ensureStylesheet("writing-support.css"), ensureStylesheet("speak-stage.css"), ensureStylesheet("../shared/activity-tools/activity-tools.css"), ensureTermPictures()]);
  I = i18nFor(ctx);
  intelCtx = ctx;
  setItemsI18n(I);
  loading = true;
  const snapshot = { band: ctx.band, route: { ...ctx.route }, prefs: { ...ctx.prefs } };
  const qParams = new URLSearchParams(location.search);
  const requestedMode = qParams.get("mode");
  const sheetMode = qParams.get("sheet");
  const customSheet = sheetMode === "custom" ? decodeCustomSheetFromHash() : null;
  if (customSheet) {
    await sheet;
    loading = false;
    cur = { activity: { id: `custom:${customSheet.title || "sheet"}`, title: customSheet.title || "Custom Sheet" }, band: ctx.band, domain: "Reading", level: "Expanding" };
    return {
      title: customSheet.title || "Interactive Sheet",
      html: html`${crumbsHTML([[I.S("Lab", "Laboratorio"), `${BASE}/`], [customSheet.title || I.T("Interactive Sheet", "Hoja interactiva"), null]])}${renderInteractiveSheet(ctx, null, customSheet)}`,
    };
  }
  const found = await resolve(snapshot);
  const shared = await loadShared().catch(() => null);
  const [coachData, esGuide, learnData, esStrings] = await Promise.all([loadFamilyCoach(), loadEsGuide(), loadLessonLearn(), I.spanish || I.bilingual ? loadEsStrings() : {}]); // 300 KB: only Spanish and bilingual feedback read it; a language switch re-renders the route
  esText = esStrings;
  lessonLearn = learnData;
  frame = loadFrame(storage);
  const engage = await engageFlags();
  const nextShell = engage.engage_feedback ? await import("../engage/shell.js").catch(() => null) : null;
  const nextRich = engage.engage_interactions ? await loadRich().catch(() => null) : null;
  if (nextShell || nextRich) await ensureStylesheet("engage.css");
  await sheet;
  if (generation !== renderGeneration) return { title: "", html: "" };
  shell = nextShell;
  rich = nextRich;
  loading = false;
  notFound = !found?.activity;
  if (notFound)
    return {
      title: I.S("Not found", "No se encontró"),
      html: html`<section class="panel empty-state">
        <img src="${ART}/empty.svg" width="480" height="300" alt="" />
        <h1 tabindex="-1">${I.T("We could not find that activity.", "No pudimos encontrar esa actividad.")}</h1>
        <p>${I.T("It may have moved. Choose a skill from the lab home.", "Puede que se haya movido. Elige una destreza en la página principal del laboratorio.")}</p>
        <a class="btn btn-primary" href="${BASE}/">${I.T("Go to the lab home", "Ir a la página principal del laboratorio")}</a>
      </section>`,
    };
  if (snapshot.route.sessionId) {
    const engagement = getEngagement(ctx.prefs);
    if (engagement.activeSession?.id === snapshot.route.sessionId && engagement.activeSession.index !== snapshot.route.index)
      saveEngagement(ctx, { activeSession: { ...engagement.activeSession, index: snapshot.route.index } });
  }
  const sameActivity = cur?.activity?.id === found.activity.id;
  cur = { ...found, record: loadRecord(found.band, found.domain, found.level), gradeFocus: activeGradeFocus(ctx.prefs, found.band) };
  signalActivity();
  if (!sameActivity) {
    rehearsal = ["", ""];
    listenLabOpen = rehearsing = retrying = helpRowOpen = toolbarOpen = karaokeOpen = false;
    checked.clear();
    resetWritingState();
    writingChecks.clear();
    tries.clear();
    helpUsed.clear();
    listenTags.clear();
    validation = "";
    coachFeedback = null;
    pinMode = false;
    picked = null;
  }
  const a = cur.activity;
  glossary = activityGlossary(a.vocabulary);
  if (sheetMode === "1") {
    const u = new URL(location.href);
    u.searchParams.delete("sheet");
    return {
      title: `${a.title} — ${I.S("Interactive Sheet", "Hoja interactiva")}`,
      html: html`${crumbsHTML([
          [I.S("Lab", "Laboratorio"), `${BASE}/`],
          [a.title, u.pathname + u.search],
          [I.S("Interactive Sheet", "Hoja interactiva"), null],
        ])}
        <div class="is-mode-bar no-print">
          <div class="is-mode-tabs">
            <a class="btn small" href="${u.pathname + u.search}">${I.T("Practice View", "Vista de práctica")}</a> <!-- ES-REVIEW -->
            <span class="btn small btn-primary" aria-current="page">${I.T("Interactive Sheet", "Hoja interactiva")}</span> <!-- ES-REVIEW -->
          </div>
        </div>
        ${renderInteractiveSheet(ctx, a, null)}`,
    };
  }
  const es = esGuide[a.id] || {};
  // Three levels: Starter opens the help, Core leaves it one tap away, Stretch closes it until you check. A link with
  // ?mode= decides for this activity; without one, the level saved on this device does.
  const asked = LEVEL_OF_MODE[requestedMode];
  level = asked || myLevel();
  mode = level === "l5_6" ? "independent" : "supported";
  earlyActive = early.usesAudioFirst(ctx.prefs, cur.band, a, location.search);
  const downloadMenu = downloadMenuHTML(ctx, "activity", { id: a.id, band: cur.band, domain: cur.domain, level: cur.level });
  const strip = assignedStripHTML(I, a.id);
  if (earlyActive) {
    const view = early.render(ctx, I, cur, { nav: navHTML() });
    // Teacher tools (Word, PDF, print) follow the child's task: a K-3 learner should meet the picture and the audio first.
    return {
      ...view,
      chrome: "activity",
      html: html`${strip}${view.html}
        <details class="act-more-tools no-print">
          <summary>${I.T("Teacher tools, print & sheet view", "Herramientas docentes, imprimir y hoja")}</summary>
          <div class="act-more-tools-body">
            ${downloadMenu}
            <p class="no-print"><a class="btn" href="${BASE}/teacher-experience/${encodeURIComponent(a.id)}?grades=${cur.band}&domain=${cur.domain}">${I.T("Teach + create", "Enseñar + crear")}</a></p>
          </div>
        </details>`,
    };
  }
  const meta = DOMAIN_META[cur.domain] || DOMAIN_META.Listening;
  const tier = TIERS[cur.level];
  const done = cur.record.complete.includes(a.id);
  const listening = isListening(cur.domain, a);
  const hasPassage = !listening && asList(a.passage).length > 0;
  const step = cur.playlist ? { n: cur.playlist.index + 1, total: cur.playlist.ids.length } : { n: cur.index + 1, total: cur.list.length };
  const journeyStops = stopSlices(cur.list.length);
  const journeyStop = Math.max(1, journeyStops.findIndex(([from, to]) => cur.index >= from && cur.index < to) + 1);
  const country = COUNTRIES[cur.domain]?.[cur.level];
  const lf = lessonFrameView(a, es, done);
  const glossed = new Set(); // One underline per term across the passage and its question.
  return {
    chrome: "activity",
    title: a.title,
    html: html`${crumbsHTML([
        [I.S("Lab", "Laboratorio"), `${BASE}/`],
        [meta.room, roomHref(cur.domain, cur.level)],
        [a.title, null],
      ])}
      ${pathwayBannerHTML(ctx)}
      ${strip}
      <article class="activity d-${cur.domain.toLowerCase()} ${shell ? "eg-on" : ""}">
        ${lf.printHead}
        <header class="act-head">
          <div class="act-bar">
            <p class="act-context">
              ${icon(meta.icon)}<span>${meta.name} · ${tier?.name || cur.level} · ${bandLabel(cur.band)}${cur.playlist?.title ? ` · ${cur.playlist.title}` : ""}</span>
            </p>
            ${country ? html`<p class="act-journey-label">${I.T(`${country[0]} · stop ${journeyStop} of ${journeyStops.length}`, `${country[1]} · parada ${journeyStop} de ${journeyStops.length}`)}</p>` : ""}
            <p class="act-step"><span>${I.T(`Activity ${step.n} of ${step.total}`, `Actividad ${step.n} de ${step.total}`)}</span><span class="bar" aria-hidden="true"><i style="width:${Math.round((step.n / step.total) * 100)}%"></i></span></p>
          </div>
          <h1 tabindex="-1">
            ${a.title}${done ? html` <span class="done-badge">${icon("check")} ${I.T("Done", "Hecho")}</span>` : ""}
          </h1>
          ${cur.domain === "Speaking" ? "" : taskCardHTML(I, a, cur.domain, cur.band, directionsBlocks(a, es))}
          ${shell ? shell.startHTML(I, startModel(a, listening, done)) : ""}
          ${lf.rail}
          <details class="act-help no-print" ${helpRowOpen || lf.learnOpen ? raw("open") : ""}>
            <summary>${icon("bulb")} ${I.T("Help", "Ayuda")}</summary>
            <div class="act-help-body">
              ${lf.goal}
              ${cur.band !== "6-8" && CONTENT_BANDS.includes(cur.band) && early.EARLY_TYPES.has(a.type) ? html`<button type="button" class="btn small" data-early-on aria-pressed="false">${I.T("Audio-first mode: off", "Modo de audio primero: desactivado")}</button>` : ""}
              ${mode === "supported" ? esPreviewHTML(I, a, cur.domain, es) : ""}
              ${lf.words}
              ${lf.learn}
              ${listening && a.script && mode === "supported" ? listenExtrasHTML(a) : ""}
              ${mode === "supported" ? html`${rehearsalHTML()}${cur.domain === "Writing" && a.type === "constructed" ? "" : vocabHTML(a, shared, { focused: Boolean(checked.get(a.id) || writingChecks.get(a.id)), open: helpersOpen.has(a.id), terms: !lf.hasWords })}` : ""}
            </div>
          </details>
        </header>
        ${toolsRowHTML(a)}
        ${a.type === "worksheet" ? "" : picturesFor(a)}
        <div class="activity-workspace">
        <section id="activity-source" tabindex="-1" class="stimulus ${hasPassage ? "has-passage" : ""}" aria-labelledby="sourceHeading"><h2 id="sourceHeading" class="workbook-heading"><span aria-hidden="true">1</span> ${sourceHeading(I, cur.domain, listening)}</h2>${stimulusHTML(a, ctx, glossed)}${listening ? storyPrintHTML(I, a) : ""}</section>
        <section class="response-workspace" aria-labelledby="responseHeading"><h2 id="responseHeading" class="workbook-heading"><span aria-hidden="true">2</span> ${responseHeading(I, cur.domain, a.type)}</h2>
        ${
          hasPassage && a.prompt
            ? html`<div class="prompt response-prompt">
                <p class="prompt-text">${wordHelp() ? glossInline(a.prompt, wordHelp(), glossed) : a.prompt}</p>
                ${cur.domain !== "Reading" || mode === "supported" ? html`<button type="button" class="ghost small" data-say="${a.prompt}">${icon("volume")} ${I.T("Hear question", "Escuchar la pregunta")}</button>` : ""}
              </div>`
            : ""
        }
        <p id="answerValidation" role="alert" ${validation ? "" : raw("hidden")}>${validation}</p>
        <section class="answer-zone" aria-label="${I.S("Your answer", "Tu respuesta")}">${answerZone(a)}</section>
        ${!["constructed", "worksheet"].includes(a.type) && cur.record.results[a.id] ? html`<div class="fresh-attempt"><button type="button" class="btn" data-fresh-attempt>${I.T("Start a fresh independent attempt", "Empezar un intento nuevo e independiente")}</button><p class="fine">${I.T("Your first try stays in your history.", "Tu primer intento queda en tu historial.")}</p></div>` : ""}
        </section></div>
        ${lf.after}
        <p class="save-explainer">${I.T("Writing and checklists save on this browser. Audio does not.", "La escritura y las listas se guardan en este navegador. El audio no.")} <a href="${BASE}/family/save">${I.T("Save & continue later", "Guardar y continuar después")}</a></p>
      </article>
      ${lf.printFoot}
      ${cur.record.results[a.id] ? html`<p class="practice-evidence"><strong>${I.T("Practice evidence:", "Evidencia de práctica:")}</strong> ${learnCopy(evidenceLabel(cur.record.results[a.id]))}. ${I.T("This is not a language score.", "Esto no es un puntaje de lenguaje.")}</p>` : ""}
      ${thermostatHTML(ctx, cur.domain)}
      ${familyOf(ctx).who === "independent" ? "" : copilotHTML(I, buildCoaching(a, cur.domain, coachData, es))}
        <nav class="act-return" aria-label="${I.S("Return to practice", "Volver a la práctica")}">
          <a class="btn small" href="${BASE}/students?grades=${cur.band}"><span aria-hidden="true">←</span> ${I.T("Students", "Estudiantes")}</a>
          <a class="btn small" href="${roomHref(cur.domain, cur.level)}">${I.T("Back to activity list", "Volver a la lista de actividades")}</a>
          <a class="btn small" href="${BASE}/passport?grades=${cur.band}">${I.T("My Passport", "Mi Pasaporte")}</a>
          <button type="button" class="btn small" data-print>${icon("print")} ${I.T("Print lesson sheet", "Imprimir la hoja de la lección")}</button>
        </nav>
      ${navHTML()}
      <details class="act-more-tools no-print">
        <summary>${I.T("Teacher tools, print & sheet view", "Herramientas docentes, imprimir y hoja")}</summary>
        <div class="act-more-tools-body">
          <div class="is-mode-bar no-print">
            <div class="is-mode-tabs">
              <span class="btn small btn-primary" aria-current="page">${I.T("Practice View", "Vista de práctica")}</span> <!-- ES-REVIEW -->
              <button type="button" class="btn small" data-switch-sheet="1">${I.T("Interactive Sheet", "Hoja interactiva")}</button> <!-- ES-REVIEW -->
            </div>
          </div>
          ${downloadMenu}
          <p class="no-print"><a class="btn" href="${BASE}/teacher-experience/${encodeURIComponent(a.id)}?grades=${cur.band}&domain=${cur.domain}">${I.T("Teach + create", "Enseñar + crear")}</a></p>
        </div>
      </details>`,
  };
}

// ── interactions ──────────────────────────────────────────────────────────────
function setAnswer(a, next, ctx) {
  updateActivityAnswer(cur.record, a.id, next);
  save();
  rerenderWith(ctx, (root) => shell.picked(root));
}

/** What a richer interaction asked for: save an answer or just draw again, then put focus where the learner needs it. */
function applyPresent(a, result, ctx) {
  if (result.answer) {
    updateActivityAnswer(cur.record, a.id, result.answer);
    save();
  }
  Promise.resolve(ctx.rerender()).then(() => {
    if (cur?.activity !== a) return;
    shell?.picked(document.querySelector(".activity"));
    if (result.focus) document.querySelector(result.focus)?.focus({ preventScroll: false });
  });
}

function check(a, ctx) {
  const I = i18nFor(ctx);
  const answer = answerOf(cur.record, a.id) ?? seedAnswer(a);
  if (!isAnswered(a, answer)) return;
  markLearnSeen();
  if (answer !== undefined && answerOf(cur.record, a.id) === undefined)
    cur.record.answers[a.id] = answer;
  const attempt = (cur.record.attempts[a.id] || 0) + 1;
  cur.record.attempts[a.id] = attempt;
  const ok = isCorrect(a, answer);
  const n = (tries.get(a.id) || 0) + 1;
  tries.set(a.id, n);
  signal?.v.step(5);
  // Learn with help: a wrong listening answer gets a rule-based trap diagnosis when one clearly applies.
  if (mode === "supported" && isListening(cur.domain, a)) listenAttempt(ok, n === 1, helpUsed.has(a.id));
  const diag = !ok && mode === "supported" && isListening(cur.domain, a) ? diagnoseListening(a, answer) : null;
  const sure = normalizeSure(sureNow.get(a.id));
  sureNow.delete(a.id);
  retrying = false;
  checked.set(a.id, { ok, sure, attempt: n, reveal: ok ? "mark" : n >= 2 && mode === "supported" ? "full" : "mark", diag });
  cur.record.results[a.id] = {
    ok,
    skill: a.skill || "",
    meaningful: true,
    evidence: ok ? ((helpUsed.has(a.id) || Boolean(cur.record.supportUsed?.[a.id])) || attempt > 1 ? "supported" : "independent") : "attempted",
    supportUsed: (helpUsed.has(a.id) || Boolean(cur.record.supportUsed?.[a.id])),
    mode,
    score: ok ? 1 : 0,
    total: 1,
    band: band(ok ? 1 : 0, 1),
    date: new Date().toISOString(),
    tries: n,
    ...(sure ? { sure } : {}),
  };
  const fresh = ok && !cur.record.complete.includes(a.id);
  const credit = ok ? null : partialCredit(a, answer);
  checked.get(a.id).part = Boolean(credit?.right);
  cur.record.complete = cur.record.complete.filter((id) => id !== a.id);
  if (ok) {
    cur.record.complete.push(a.id);
    signal?.v.complete();
    award(ctx, `skill-${cur.domain.toLowerCase()}:${cur.band}:${a.id}`, 0, cur.domain);
    award(ctx, `activity:${cur.band}:${cur.domain}:${cur.level}:${a.id}`, 4, "First meaningful practice");
    const activeSession = getEngagement(ctx.prefs).activeSession;
    if (cur.playlist?.title?.toLowerCase().includes("review") || activeSession?.reviewIds?.includes(a.id)) award(ctx, `review:${cur.band}:${a.id}`, 2, "Reviewed previous work");
  }
  save();
  announce(
    ok
      ? I.S("Correct!", "¡Correcto!")
      : revealHeld(checked.get(a.id))
        ? I.S("Not yet. Replay one part before you see the answer.", "Todavía no. Vuelve a escuchar una parte antes de ver la respuesta.")
        : n >= 2 && mode === "supported"
          ? I.S("Here is the answer.", "Aquí está la respuesta.")
          : diag
            ? I.S("Not yet. Check the listening trap.", "Todavía no. Revisa la trampa de escucha.")
            : I.S("Not yet. Try again.", "Todavía no. Inténtalo otra vez."),
    { toast: false },
  );
  rerenderWith(ctx, (root) => shell.checked(root, I, { id: a.id, result: { ok, part: Boolean(credit?.right), firstTry: attempt === 1, fresh } }));
}

/** Listening Strategy Lab controls (Learn with help only). Returns true when it handled the click. */
function onListeningLabClick(t, a, ctx) {
  const I = i18nFor(ctx);
  const replay = t.closest("[data-replay-seg]");
  if (replay) {
    const i = Number(String(replay.dataset.replaySeg).split(":").pop());
    const part = listeningSegments(a.script)[i];
    if (!part) return true;
    noteHelp(a.id);
    const owner = cur;
    announce(I.S(`Replaying part ${i + 1}.`, `Reproduciendo la parte ${i + 1}.`));
    speak(part.text, { rate: ctx.prefs.rate || 0.9 }).then((done) => {
      const c = checked.get(a.id);
      if (cur !== owner || !done || !c?.diag || c.diag.segment !== i || c.replayed) return;
      c.replayed = true;
      if (c.reveal === "full") announce(I.S("You replayed the key part. Here is the answer.", "Escuchaste otra vez la parte clave. Aquí está la respuesta."));
      ctx.rerender({ keepFocus: true });
    });
    return true;
  }
  const tag = t.closest("[data-tag-signal]");
  if (tag) {
    const set = listenTags.get(a.id) || new Set();
    const key = tag.dataset.tagSignal;
    set.has(key) ? set.delete(key) : set.add(key);
    listenTags.set(a.id, set);
    const word = tag.textContent.trim();
    announce(set.has(key) ? I.S(`Tagged ${word}.`, `Etiqueta puesta: ${word}.`) : I.S(`Untagged ${word}.`, `Etiqueta quitada: ${word}.`));
    ctx.rerender({ keepFocus: true });
    return true;
  }
  if (t.closest("[data-clear-listen-notes]")) {
    clearListenNotes(storage, a.id);
    for (const box of document.querySelectorAll("[data-listen-note]")) box.value = "";
    announce(I.S("Listening notes cleared.", "Notas de escucha borradas."));
    return true;
  }
  return false;
}

// ── lesson frame interactions ─────────────────────────────────────────────────
const learnKey = () => (curFamily ? seenKey(cur.band, cur.domain, curFamily.id) : "");
/** Showing the skill lesson to a learner who then answers counts as seen on this device. */
function markLearnSeen() {
  const key = learnKey();
  if (!key || frame.seen[key]) return;
  frame.seen[key] = new Date().toISOString();
  saveFrame(storage, frame);
}
const reduceMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
/** Bring a part of the page into view and move focus there (a non-interactive target takes tabindex -1). */
function goTo(selector, { focus = true } = {}) {
  const el = document.querySelector(selector);
  if (!el) return;
  keepInView(el, { smooth: !reduceMotion() }); // moves only if it is out of sight, and only as far as the nearest edge
  if (!focus) return;
  if (!el.matches("button, input, select, textarea, a[href]")) el.tabIndex = -1;
  el.focus({ preventScroll: true });
}
const firstAnswerControl = () => document.querySelector(".answer-zone input, .answer-zone textarea, .answer-zone button:not([disabled])");

/** Stamps the learner's pen marks onto the freshly rendered passage. */
function applyMarks(root) {
  const map = marks.get(cur.activity.id);
  for (const el of root.querySelectorAll("[data-reading-passage] .reading-sentence")) {
    const idx = el.dataset.sentIdx ?? el.dataset.nbPick?.split("|").pop();
    const tool = map?.get(Number(idx));
    if (tool) el.dataset.mark = tool;
    else delete el.dataset.mark;
  }
}

/** Lesson-frame controls. Returns true when it handled the click. */
function onFrameClick(t, a, ctx) {
  const key = learnKey();
  const attempted = Boolean(checked.get(a.id) || writingChecks.get(a.id) || cur.record.results[a.id]);
  const open = (next, { focusModel = false } = {}) => {
    // Re-opening a lesson the learner has already seen (or opening it after trying) is help; the first showing is instruction.
    if (next && (frame.seen[key] || attempted)) noteHelp(a.id);
    learnOpen.set(key, next);
    Promise.resolve(ctx.rerender({ keepFocus: true })).then(() => goTo(focusModel ? ".lf-learn-model" : "#lf-learn-title"));
  };
  const ready = () => {
    markLearnSeen();
    learnOpen.set(key, false);
    Promise.resolve(ctx.rerender({ keepFocus: true })).then(() => {
      goTo(".answer-zone", { focus: false });
      firstAnswerControl()?.focus({ preventScroll: true });
    });
    return true;
  };
  const go = t.closest("[data-frame-go]");
  if (go) {
    const step = go.dataset.frameGo;
    if (step === "do" && document.querySelector("#lf-learn-body")?.hidden === false) return ready();
    goTo(step === "look" ? "#activity-source" : step === "do" ? ".answer-zone" : document.querySelector("#lf-reflect") ? "#lf-reflect" : ".answer-zone");
    if (step === "do") firstAnswerControl()?.focus({ preventScroll: true });
    return true;
  }
  if (t.closest("[data-frame-learn-toggle]")) return (open(document.querySelector("#lf-learn-body")?.hidden !== false), true);
  if (t.closest("[data-frame-learn-open]")) return (open(true), true);
  if (t.closest("[data-frame-model]")) return (open(true, { focusModel: true }), true);
  if (t.closest("[data-frame-ready]")) return ready();
  const helped = t.closest("[data-frame-helped]");
  if (helped) {
    const id = helped.dataset.frameHelped;
    if (frame.reflect[a.id]?.id === id) delete frame.reflect[a.id];
    else frame.reflect[a.id] = { id, date: new Date().toISOString() };
    saveFrame(storage, frame);
    ctx.rerender({ keepFocus: true });
    return true;
  }
  const tool = t.closest("[data-frame-mark]");
  if (tool) {
    markTool = markTool === tool.dataset.frameMark ? "" : tool.dataset.frameMark;
    ctx.rerender({ keepFocus: true });
    return true;
  }
  if (t.closest("[data-frame-clear-marks]")) {
    marks.delete(a.id);
    announce(I.S("Marks cleared.", "Marcas borradas."));
    ctx.rerender({ keepFocus: true });
    return true;
  }
  const sentence = markTool && !pinMode ? t.closest("[data-reading-passage] .reading-sentence") : null;
  if (sentence) {
    const idx = Number(sentence.dataset.sentIdx);
    const map = marks.get(a.id) || new Map();
    if (map.get(idx) === markTool) map.delete(idx);
    else map.set(idx, markTool);
    marks.set(a.id, map);
    if (map.has(idx)) sentence.dataset.mark = markTool;
    else delete sentence.dataset.mark;
    const clear = document.querySelector("[data-frame-clear-marks]");
    if (clear) clear.disabled = map.size === 0;
    const label = MARKS.find((m) => m[0] === markTool);
    announce(map.has(idx) ? I.S(`${label[1]} added.`, `${label[2]}: añadido.`) : I.S("Mark removed.", "Marca quitada."));
    return true;
  }
  return false;
}

export function onClick(e, ctx) {
  if (!cur || loading) return;
  if (onThermostatClick(e, ctx)) return true;
  const sheetSwitch = e.target.closest("[data-switch-sheet]");
  if (sheetSwitch) {
    const u = new URL(location.href);
    u.searchParams.set("sheet", "1");
    ctx.navigate(u.pathname + u.search);
    return true;
  }
  const qParams = new URLSearchParams(location.search);
  const sheetMode = qParams.get("sheet");
  if (sheetMode === "1" || sheetMode === "custom") {
    const customSheet = sheetMode === "custom" ? decodeCustomSheetFromHash() : null;
    if (onInteractiveSheetClick(e, ctx, cur?.activity, customSheet)) return true;
  }
  if (onDownloadClick(e, ctx)) return true;
  if (onLoopClick(e, ctx)) return true;
  if (e.target.closest("[data-intel-coach]") && mode === "supported") {
    const act = cur.activity;
    const text = cur.record.notes[act.id] || "";
    if (!wordCount(text)) return true;
    const id = startTextLoop(ctx, {
      src: "access",
      task: { id: act.id, title: act.title, prompt: act.prompt || "", keyUse: keyUseOf(act), domain: cur.domain === "Speaking" ? "Speaking" : "Writing" },
      text,
      source: "typed",
      supports: { help: true, opened: helpUsed.has(act.id) || Boolean(cur.record.supportUsed?.[act.id]) },
    });
    intelClosed.delete(id);
    ctx.rerender();
    requestAnimationFrame(() => document.querySelector("#act-intel h3")?.focus?.());
    return true;
  }
  if (earlyActive) {
    const id = cur.activity.id;
    const before = cur.record.results?.[id]?.date;
    const was = cur.record.complete.includes(id);
    const handled = early.onClick(e, ctx, i18nFor(ctx), cur, save);
    // The audio-first player records its own result; count the attempt and the finish from what it saved.
    if (shell && cur.record.results?.[id] && cur.record.results[id].date !== before) {
      const now = cur.record.results[id];
      const done = cur.record.complete.includes(id);
      rerenderWith(ctx, (root) => (now.ok === undefined ? done && !was && shell.completed(root, I) : shell.checked(root, I, { id, result: { ok: now.ok, part: false, firstTry: !before, fresh: done && !was } })));
    }
    const result = cur.record.results?.[id];
    if (signal && result && result.date !== signal.baseline) {
      if (cur.record.complete.includes(id)) signal.v.complete();
      else signal.v.step(5);
    }
    return handled;
  }
  if (e.target.closest("[data-early-on]")) {
    ctx.setPrefs({ audioFirst: { ...(ctx.prefs.audioFirst || {}), [cur.band]: true } });
    ctx.rerender();
    return true;
  }
  const I = i18nFor(ctx);
  if (onWritingClick(e, { cur, I, save, announce })) return true;
  const a = cur.activity;
  const t = e.target;
  const shellAct = shell ? shell.onShellClick(t, I) : false;
  if (shellAct) {
    if (shellAct === "source") goTo("#activity-source");
    else if (shellAct === "answer") {
      goTo(".answer-zone", { focus: false });
      (a.type === "constructed" ? document.querySelector(cur.domain === "Speaking" ? "[data-rec-start]" : "[data-note]") : firstAnswerControl())?.focus({ preventScroll: false });
    }
    return true;
  }
  const helpersSummary = t.closest?.(".helpers > summary");
  if (helpersSummary) {
    // The click runs before the browser toggles <details>, so the next state is the opposite of the current one.
    const key = helpersSummary.parentElement.classList.contains("lf-words") ? `${a.id}:words` : a.id;
    if (helpersSummary.parentElement.open) helpersOpen.delete(key);
    else helpersOpen.add(key);
    return false;
  }
  if (onFrameClick(t, a, ctx)) return true;

  // Tap-a-word help (passage and question words, or the Word help list)
  const gloss = t.closest("[data-gloss]");
  if (gloss && wordHelp()) {
    if (openGloss(gloss.dataset.gloss, glossary, gloss)) noteHelp(a.id);
    return true;
  }

  // Reading - Evidence Notebook: pin mode, select a sentence or data point, tag it
  if (t.closest("[data-nb-pin-mode]")) {
    pinMode = !pinMode;
    picked = null;
    announce(pinMode ? I.S("Marking is on. Tap a sentence or a number to mark it.", "Las marcas están activas. Toca una oración o un dato para marcarlo.") : I.S("Pin evidence off.", "Fijar evidencia desactivado."));
    ctx.rerender({ keepFocus: true });
    return true;
  }
  const pick = t.closest("[data-nb-pick]");
  if (pick && pinMode) {
    const key = pick.dataset.nbPick.slice(a.id.length + 1);
    const next = /^d\d+$/.test(key) ? key : Number(key);
    picked = picked === next ? null : next;
    if (picked !== null) announce(I.S("Selected. Choose Claim, Evidence, or Example.", "Elegido. Elige Afirmación, Evidencia o Ejemplo."));
    Promise.resolve(ctx.rerender({ keepFocus: true })).then(() => {
      if (picked !== null) document.querySelector("[data-nb-tag]")?.focus();
    });
    return true;
  }
  if (t.closest("[data-nb-unpick]")) {
    picked = null;
    announce(I.S("Selection cleared.", "Selección borrada."));
    ctx.rerender({ keepFocus: true });
    return true;
  }
  const tagBtn = t.closest("[data-nb-tag]");
  if (tagBtn) {
    const text = pickedText(a);
    if (!text) return true;
    const isData = typeof picked === "string";
    const { status } = pinItem(storage, { tag: tagBtn.dataset.nbTag, text, source: { id: a.id, kind: isData ? "data" : "activity", title: a.passageTitle || a.title } });
    const label = tagLabel(tagBtn.dataset.nbTag);
    const labelEs = TAG_ES[label] || label;
    const back = `[data-nb-pick="${CSS.escape(`${a.id}|${picked}`)}"]`;
    picked = null;
    announce(
      status === "full"
        ? I.S("Your notebook is full. Remove a pin in the Evidence Notebook first.", "Tu cuaderno está lleno. Primero quita un dato fijado del Cuaderno de evidencia.")
        : status === "unchanged"
          ? I.S(`Already pinned as ${label}.`, `Ya está fijado como ${labelEs}.`)
          : I.S(
              `Pinned as ${label}${storage.isVolatile ? " for this tab only" : " in your Evidence Notebook"}.`,
              `Fijado como ${labelEs}${storage.isVolatile ? " solo en esta pestaña" : " en tu Cuaderno de evidencia"}.`,
            ),
    );
    Promise.resolve(ctx.rerender({ keepFocus: true })).then(() => document.querySelector(back)?.focus());
    return true;
  }

  // Writing - Ask AI Language Coach
  if (t.closest("[data-ask-coach]")) {
    const text = cur.record.notes[a.id] || "";
    if (!wordCount(text)) {
      validation = I.S("Write your answer first. Then ask the Language Coach.", "Primero escribe tu respuesta. Luego pregunta al Language Coach.");
      ctx.rerender();
      return true;
    }
    validation = "";
    coachFeedback = analyzeResponse(text, coachOptions(a));
    const ledger = loadLedger();
    const first = !ledger.entries.some((x) => x.task === a.id && x.src === "writing");
    const used = Boolean(helpUsed.has(a.id) || cur.record.supportUsed?.[a.id]);
    appendEntry(ledger, { src: "writing", task: a.id, band: cur.band, domain: cur.domain, use: keyUseOf(a), stage: mode === "independent" && !used ? "independent" : "supported", kind: first ? "first" : "revision", supports: { bank: mode !== "independent", help: used, coach: !first }, m: coachFeedback.ledger });
    saveLedger(ledger);
    void import("../bridge-city/state.js").then((m) => m.growFromWork(text, mode === "independent" && !used)).catch(() => {}); // a Bridge City word card grows here too
    // Lab academic words in the draft (words only; the draft is not kept). Used with a coach open counts as supported.
    noteWords(trackedWordsIn(text), { src: "writing", mode: "wrote", supported: !(mode === "independent" && !used) });
    ctx.rerender({ keepFocus: true });
    announce(I.S("The Language Coach looked at your draft.", "El Entrenador de lenguaje revisó tu borrador."));
    return true;
  }

  if (isListening(cur.domain, a) && mode === "supported" && onListeningLabClick(t, a, ctx)) return true;

  const choice = !checked.get(a.id) && choiceTarget(e);
  if (choice) {
    setAnswer(a, reduceAnswer(a, answerOf(cur.record, a.id), choice), ctx);
    return true;
  }
  if (presentKind(a) && !checked.get(a.id)) {
    const result = rich.present.presentClick(presentKind(a), I, a, answerOf(cur.record, a.id), t);
    if (result) return (applyPresent(a, result, ctx), true);
  }
  if (t.closest("[data-eg-play-mine]")) {
    const take = takesFor(a.id).at(-1);
    if (take) playRecording(take.url);
    return true;
  }
  if (["sort", "order", "hotText"].includes(a.type) && !checked.get(a.id)) {
    const next = reduceAnswer(a, answerOf(cur.record, a.id), t);
    if (next !== undefined && !t.matches("[data-ans-choice]")) return setAnswer(a, next, ctx);
  }
  if (t.closest("[data-fresh-attempt]")) {
    if (["constructed", "worksheet"].includes(a.type)) return;
    rehearsal = ["", ""];
    listenLabOpen = rehearsing = retrying = false;
    startIndependentAttempt(cur.record, a.id);
    checked.delete(a.id); tries.delete(a.id); helpUsed.delete(a.id); listenTags.delete(a.id); sureNow.delete(a.id);
    validation = "";
    save();
    const url = new URL(location.href);
    url.searchParams.set("mode", "independent");
    url.searchParams.set("grades", cur.band);
    ctx.navigate(url.pathname + url.search, { replace: true });
    announce(I.S("Fresh attempt started. Your previous attempt summary is in your Passport portfolio.", "Empezó un intento nuevo. El resumen de tu intento anterior está en tu portafolio del Pasaporte."));
    return;
  }
  const retellBox = t.closest("[data-retell-check]");
  if (retellBox) {
    toggleRetellCheck(cur.record, a.id, retellBox.dataset.retellCheck);
    save();
    return;
  }
  const borrowBtn = t.closest("[data-model-borrow]");
  if (borrowBtn) {
    modelBorrows.set(a.id, borrowBtn.dataset.modelBorrow);
    noteHelp(a.id);
    for (const b of document.querySelectorAll("[data-model-borrow]")) {
      const active = b.dataset.modelBorrow === borrowBtn.dataset.modelBorrow;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-pressed", String(active));
    }
    const statusEl = borrowBtn.closest(".ladder")?.querySelector(".model-borrow-status");
    if (statusEl) statusEl.hidden = false;
    return true;
  }
  const sureBtn = t.closest("[data-sure]");
  if (sureBtn) {
    const level = normalizeSure(Number(sureBtn.dataset.sure));
    if (sureNow.get(a.id) === level) sureNow.delete(a.id);
    else sureNow.set(a.id, level);
    ctx.rerender({ keepFocus: true });
    return;
  }
  if (t.closest("[data-check]")) return check(a, ctx);
  if (t.closest("[data-retry]")) {
    retrying = mode === "supported";
    checked.delete(a.id);
    ctx.rerender();
    return;
  }
  if (t.closest("[data-finish-writing]")) {
    const text = cur.record.notes[a.id] || "";
    const reflection = cur.record.reflections[a.id] || "";
    if (!wordCount(text) || !wordCount(reflection)) {
      validation = I.S("Write your answer and tell what you improved or checked first.", "Primero escribe tu respuesta y cuenta qué mejoraste o qué revisaste.");
      ctx.rerender(); return;
    }
    const revised = cur.record.drafts[a.id]?.first?.trim() !== text.trim();
    const analysis = analyzeResponse(text, coachOptions(a));
    analysis.practice = writingPracticeScore(analysis, { level: cur.level, bankAvailable: wordBank(a).length > 0 });
    writingChecks.set(a.id, analysis);
    cur.record.results[a.id] = { words: wordCount(text), meaningful: true, evidence: revised ? "revised" : "writing", mode, supportUsed: (helpUsed.has(a.id) || Boolean(cur.record.supportUsed?.[a.id])), practice: analysis.practice, practiceBand: analysis.practice.band, date: new Date().toISOString() };
    if (!cur.record.complete.includes(a.id)) cur.record.complete.push(a.id);
    validation = ""; save(); announce(storage.isVolatile ? I.S("Reviewed writing kept in this tab. Export a Passport code before leaving.", "La escritura revisada se guardó solo en esta pestaña. Exporta un código del Pasaporte antes de salir.") : I.S("Reviewed writing saved. This is practice evidence, not a score.", "Escritura revisada guardada. Es evidencia de práctica, no un puntaje.")); rerenderWith(ctx, (root) => shell.completed(root, I, { delay: 600 })); return;
  }
  if (t.closest("[data-check-writing]")) {
    const text = cur.record.notes[a.id] || "";
    if (!wordCount(text)) {
      validation = I.S("Write a word, phrase, or sentence before checking your writing.", "Escribe una palabra, una frase o una oración antes de revisar tu escritura.");
      writingChecks.delete(a.id);
      Promise.resolve(ctx.rerender()).then(() => document.querySelector("[data-note]")?.focus());
      return;
    }
    validation = "";
    markLearnSeen();
    cur.record.drafts[a.id] ||= { first: text };
    const result = analyzeResponse(text, coachOptions(a));
    result.practice = writingPracticeScore(result, { level: cur.level, bankAvailable: wordBank(a).length > 0 });
    writingChecks.set(a.id, result);
    cur.record.results[a.id] = {
      meaningful: true,
      evidence: "attempted",
      mode,
      supportUsed: (helpUsed.has(a.id) || Boolean(cur.record.supportUsed?.[a.id])),
      words: result.words,
      practice: result.practice,
      practiceBand: result.practice.band,
      date: new Date().toISOString(),
    };
    // Completion is a deliberate meaning review, never a surface-feature score.
    cur.record.complete = cur.record.complete.filter((id) => id !== a.id);
    save();
    ctx.rerender();
    return;
  }
  if (t.closest("[data-save-speaking]")) {
    const checks = cur.record.selfChecks[a.id] || {};
    const n = SPEAKING_CHECKS.filter((c) => checks[c.id]).length;
    const practiced = takesFor(a.id).length > 0 || cur.record.practiced[a.id];
    if (!practiced) { validation = I.S("Record your answer first, or say it to a partner.", "Primero graba tu respuesta o dila a un compañero."); ctx.rerender(); return; }
    validation = "";
    markLearnSeen();
    cur.record.results[a.id] = {
      meaningful: true,
      evidence: takesFor(a.id).length ? "recorded" : "speaking",
      mode,
      supportUsed: (helpUsed.has(a.id) || Boolean(cur.record.supportUsed?.[a.id])),
      score: n,
      total: SPEAKING_CHECKS.length,
      band: practiceBand(n, SPEAKING_CHECKS.length),
      practiceBand: practiceBand(n, SPEAKING_CHECKS.length),
      practiced: Boolean(practiced),
      date: new Date().toISOString(),
    };
    cur.record.complete = cur.record.complete.filter((id) => id !== a.id);
    if (practiced && n >= 2) {
      if (!cur.record.complete.includes(a.id)) cur.record.complete.push(a.id);
      signal?.v.complete();
      announce(storage.isVolatile ? I.S("Speaking practice kept in this tab. Export a Passport code before leaving.", "La práctica de habla se guardó solo en esta pestaña. Exporta un código del Pasaporte antes de salir.") : I.S("Speaking practice saved.", "Práctica de habla guardada."));
    } else
      announce(
        practiced
          ? I.S("Check at least two boxes on the checklist.", "Marca al menos dos casillas de la lista.")
          : I.S("Record your answer first, or say it out loud.", "Primero graba tu respuesta o dila en voz alta."),
      );
    save();
    if (practiced && n >= 2) rerenderWith(ctx, (root) => shell.completed(root, I, { delay: 600 }));
    else ctx.rerender();
    return;
  }
  if (t.closest("[data-mark-done]")) {
    const i = cur.record.complete.indexOf(a.id);
    i >= 0 ? cur.record.complete.splice(i, 1) : cur.record.complete.push(a.id);
    if (i < 0) cur.record.results[a.id] = { meaningful: true, evidence: "worksheet", date: new Date().toISOString() };
    else delete cur.record.results[a.id];
    save();
    if (i < 0) rerenderWith(ctx, (root) => shell.completed(root, I));
    else ctx.rerender();
  }
}

export function onChange(e, ctx) {
  if (!cur || loading) return;
  const qParams = new URLSearchParams(location.search);
  const sheetMode = qParams.get("sheet");
  if (sheetMode === "1" || sheetMode === "custom") {
    const customSheet = sheetMode === "custom" ? decodeCustomSheetFromHash() : null;
    if (onInteractiveSheetInput(e, ctx, cur?.activity, customSheet)) return true;
  }
  const I = i18nFor(ctx);
  const a = cur.activity;
  const t = e.target;
  if (t.matches("[data-eg-heard]")) {
    rich?.compare.setHeard(t.checked).then((ok) => {
      if (ok) return;
      t.checked = false;
      announce(I.S("This device cannot turn speech into words by itself, so this stays off.", "Este dispositivo no puede convertir la voz en palabras por sí solo, así que esto queda desactivado."));
    });
    return true;
  }
  if (t.matches("[data-mode]")) {
    saveLevel(LEVEL_OF_MODE[t.value]);
    const url = new URL(location.href); url.searchParams.set("mode", t.value); url.searchParams.set("grades", cur.band);
    ctx.navigate(url.pathname + url.search, { replace: true }); return;
  }
  if ((t.matches("[data-ans-choice]") || t.matches("[data-ans-cloze]")) && !checked.get(a.id)) {
    const next = reduceAnswer(a, answerOf(cur.record, a.id), t);
    if (next !== undefined) return setAnswer(a, next, ctx);
  }
  if (t.matches("[data-selfcheck]")) {
    invalidateActivity(cur.record, a.id);
    cur.record.selfChecks[a.id] = {
      ...(cur.record.selfChecks[a.id] || {}),
      [t.dataset.selfcheck]: t.checked,
    };
    save();
    ctx.rerender();
  }
  if (t.matches("[data-practiced]")) {
    invalidateActivity(cur.record, a.id);
    cur.record.practiced[a.id] = t.checked;
    save();
    ctx.rerender();
  }
}

export function onInput(e) {
  if (onLoopInput(e)) return;
  if (!cur || loading) return;
  if (e.target.matches("[data-rehearse]")) {
    rehearsal[Number(e.target.dataset.rehearse)] = e.target.value;
    const panel = e.target.closest(".rehearsal");
    const text = rehearsalText();
    panel.querySelector(".rehearsal-preview").textContent = text || `… ${rehearsalPrompts[cur.domain][3]} …`;
    const hear = panel.querySelector("[data-hear-draft]");
    hear.disabled = !text;
    hear.dataset.say = text;
    return;
  }
  if (onWritingInput(e, { cur, save })) return;
  const qParams = new URLSearchParams(location.search);
  const sheetMode = qParams.get("sheet");
  if (sheetMode === "1" || sheetMode === "custom") {
    const customSheet = sheetMode === "custom" ? decodeCustomSheetFromHash() : null;
    if (onInteractiveSheetInput(e, intelCtx, cur?.activity, customSheet)) return;
  }
  if (e.target.matches("[data-gist]")) {
    const list = [...(gists.get(cur.activity.id) || [])];
    list[Number(e.target.dataset.gist)] = e.target.value.slice(0, 200);
    gists.set(cur.activity.id, list);
    return;
  }
  if (e.target.matches("[data-listen-note]")) {
    const notes = { ...loadListenNotes(storage, cur.activity.id), [e.target.dataset.listenNote]: e.target.value };
    saveListenNotes(storage, cur.activity.id, notes);
    return;
  }
  if (e.target.matches("[data-reflection]")) {
    if (cur.record.reflections[cur.activity.id] !== e.target.value) {
      invalidateActivity(cur.record, cur.activity.id);
      document.querySelector(".done-badge")?.remove();
      const evidence = document.querySelector(".practice-evidence");
      if (evidence) evidence.textContent = I.S("You changed your notes. Check them again before you finish.", "Cambiaste tus notas. Revísalas otra vez antes de terminar.");
    }
    cur.record.reflections[cur.activity.id] = e.target.value; save(); return;
  }
  if (!e.target.matches("[data-note]")) return;
  const a = cur.activity;
  if (cur.domain !== "Speaking" && cur.record.notes[a.id] !== e.target.value) {
    invalidateActivity(cur.record, a.id);
    document.querySelector(".done-badge")?.remove();
    writingChecks.delete(a.id);
    const evidence = document.querySelector(".practice-evidence");
    if (evidence) evidence.textContent = I.S("You changed your writing. Check it again before you finish.", "Cambiaste tu texto. Revísalo otra vez antes de terminar.");
    const feedback = document.querySelector(".feedback");
    if (feedback) feedback.hidden = true;
  }
  cur.record.notes[a.id] = e.target.value;
  save();
  if (cur.domain === "Writing") syncWritingLive({ cur, I }, e.target.value);
  const readButton = document.querySelector("[data-read-writing]");
  if (readButton) readButton.dataset.say = e.target.value || "Write something first.";
  const meter = document.querySelector("[data-meter]");
  if (meter) {
    const goal = wordGoal(cur.level);
    const n = wordCount(e.target.value);
    meter.textContent = I.S(`${n} / about ${goal} words`, `${n} / unas ${goal} palabras`);
    const bar = document.querySelector(".meter-bar > span");
    if (bar) bar.style.width = `${Math.min(100, Math.round((n / goal) * 100))}%`;
    const usedWords = new Set(bankWordsUsed(e.target.value, wordBank(a)).map(bankKey));
    for (const li of document.querySelectorAll(".wordbank li"))
      li.classList.toggle("is-used", usedWords.has(li.textContent.split("/")[0].trim().toLowerCase()));
  }
}

/** The player follows along word by word when this activity uses karaoke-listen and its words are open. */
export function followListen(key) {
  const a = cur?.activity;
  if (!a || key !== a.id || !kinds(a).includes("karaoke-listen")) return null;
  return rich.karaoke.karaokeHooks(document, a.script, { recorded: usesRecordedVoice(), timing: rich.map?.timings?.[a.id] || null });
}
/** A real recording with a timing file plays instead of the speaking voice. */
export const recordingFor = (key) => (rich?.map?.timings?.[key]?.audio ? `${BASE}/${rich.map.timings[key].audio}` : "");
export const onRecordLevel = (level) => rich?.compare.drawLevel(document, level);

/** Sentences in read-aloud mode are role=button spans: Enter and Space must work like a click. */
export function onKey(e) {
  if ((e.key === "Enter" || e.key === " ") && e.target?.matches?.(".reading-sentence[role='button'], [data-eg-mark]")) {
    e.preventDefault();
    e.target.click();
  }
}

// The help Starter opens by itself. The skill lesson and the organizer stay closed: more on screen is not more help.
const STARTER_OPENS = ".helpers:not(.nb-organizer-wrap, .es-preview, .listen-strategy), .writing-starters, .gloss-list, .vocab-help";
const toolsFor = (a) => ({
  id: a.id,
  level,
  words: a.vocabulary || [],
  frames: a.frames,
  domain: isListening(cur.domain, a) ? "Listening" : cur.domain,
  picture: a.picture,
  onUse: () => noteHelp(a.id),
  omit: cur.domain === "Speaking" ? ["say"] : [],
  home: /^fam/.test(new URLSearchParams(location.search).get("intro") || ""),
});

/** The scene a learner can act out (src/scene-stage). If it cannot load, the page stays exactly as rendered. */
function mountSceneLayer(root, ctx, owner) {
  const { activity, domain } = owner;
  import("../scene-stage/index.js")
    .then((m) => m.mountScene(root, {
      activity, domain, I, solo: mode === "independent",
      hear: (text) => speak(text, { rate: ctx.prefs.rate || 0.9 }),
      onSupport: () => helpUsed.has(activity.id) || noteHelp(activity.id),
      goAnswer: () => { goTo(".answer-zone", { focus: false }); firstAnswerControl()?.focus({ preventScroll: true }); },
      alive: () => cur === owner && !loading,
    }))
    .catch(() => {});
}

export function mount(root, ctx) {
  if (notFound) return;
  mountListenPad(root);
  if (earlyActive) return early.mount(root, ctx, i18nFor(ctx), cur);
  mountMyTools(root, I, toolsFor(cur.activity));
  if (level === "l1_2") helpForLevel(root, I, cur.activity.id, { folds: STARTER_OPENS });
  const owner = cur;
  applyMarks(root);
  stopShell();
  stopShell = shell ? shell.mountShell(root, I) : () => {};
  root.querySelector("[data-eg-toolbar]")?.addEventListener("toggle", (e) => {
    if (e.target.isConnected && cur === owner) toolbarOpen = e.target.open;
  });
  stopPresent();
  const a = cur.activity;
  stopPresent = presentKind(a) && !checked.get(a.id) ? rich.present.mountPresent(presentKind(a), root, I, a, () => answerOf(cur.record, a.id), (result) => applyPresent(a, result, ctx)) : () => {};
  root.querySelector("[data-eg-karaoke]")?.addEventListener("toggle", (e) => {
    if (e.target.isConnected && cur === owner) karaokeOpen = e.target.open;
  });
  if (kinds(a).includes("speak-compare")) {
    rich.compare.followRecording(a.id, isRecording(a.id)).then((changed) => changed && cur === owner && ctx.rerender());
  }
  mountSpeakStage(root);
  if (hasScene(owner.activity.id)) mountSceneLayer(root, ctx, owner);
  for (const details of root.querySelectorAll(".helpers, .strategy, .ladder, .transcript, .writing-starters, .act-help")) {
    details.addEventListener("toggle", () => {
      if (!details.isConnected || cur !== owner) return;
      if (details.matches(".listen-strategy")) listenLabOpen = details.open;
      if (details.matches(".rehearsal")) rehearsing = details.open;
      if (details.matches(".act-help")) helpRowOpen = details.open;
      if (details.open && !helpUsed.has(cur.activity.id)) noteHelp(cur.activity.id);
    });
  }
}

export function unmount() {
  closeGloss({ restoreFocus: false });
  endSignal();
  stopShell();
  stopPresent();
  rich?.compare.followRecording("", false);
  early.unmount();
  renderGeneration++;
  loading = true;
  coachFeedback = null;
  markTool = "";
  stopSpeech();
  if (cur && hasScene(cur.activity?.id)) import("../scene-stage/index.js").then((m) => m.unmountScene()).catch(() => {});
  disposeMyTools();
}
