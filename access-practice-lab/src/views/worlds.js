// Interactive world selector and mission console for the four Language Worlds:
// Signal Station (Listening), Evidence City (Reading), Conversation Quest (Speaking), StoryWorks (Writing).
// Each world features 8 substantive, consequential missions per grade band with independent transfer.
import { crumbsHTML } from "../components.js";
import { bandDomains, loadDomain, loadStudioIndex, loadWorlds, ordered } from "../content.js";
import { WORLD_MISSIONS } from "../content/world-missions.js";
import { loadStudio } from "../lang/studio.js";
import { activityStatus } from "../practice-plan.js";
import { loadRecord } from "../store.js";
import { BASE, DOMAIN_META, ensureStylesheet, html, icon, safeJson, storage } from "../util.js";
import { recordEvent } from "../lab/store.js";
import { appendEntry, loadLedger, saveLedger } from "../lang/ledger.js";
import { i18nFor, makeI18n } from "../i18n.js";
import { activityHref } from "./room.js";
import * as scienceLab from "./science-lab.js";
import { scienceLabCardHTML, scienceLabStyles } from "./science-lab-hub.js";
import { connectedWorldHTML, connectedWorldsHTML } from "../journey/worlds-portal.js";
import { SoundEngine } from "../game-core/SoundEngine.js";
import { recordRoundOutcome, unlockWorldBadge } from "../game-core/ProgressionStore.js";

const PROGRESS_KEY = "accessPracticeLab:v1:world-missions";
const SCIENCE_LAB = "science-lab";
let WORLDS = [];
let I = makeI18n("en");

function loadMissionProgress() {
  return safeJson(storage.get(PROGRESS_KEY), {}) || {};
}

function saveMissionProgress(data) {
  storage.set(PROGRESS_KEY, JSON.stringify(data));
}

const text = (value) => String(value || "");
const missionText = (item, key) => I.T(item?.[key] || "", item?.[`${key}Es`]);
const missionPlain = (item, key) => I.S(item?.[key] || "", item?.[`${key}Es`]);
const choicesFor = (mission) =>
  mission.choices.map((choice, i) => I.T(choice, mission.choicesEs?.[i]));
const href = (id, band) => `${BASE}/worlds/${id}?grades=${band}`;
const domainClass = (domain) => `d-${String(domain).toLowerCase()}`;
const glyph = (domain) => icon(DOMAIN_META[domain]?.icon || "worlds");
const isDone = (progress, band, worldId, baseId) => Boolean(progress[`${band}:${worldId}:${baseId}`]);
const missionsOf = (worldId, band) => WORLD_MISSIONS[worldId]?.bands?.[band] || [];
const minutesLabel = (v) => (/^\d+$/.test(String(v)) ? `${v} min` : String(v));
const humanize = (v) => String(v || "").replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
const doneCount = (progress, band, worldId) =>
  missionsOf(worldId, band).filter((m) => isDone(progress, band, worldId, m.baseId)).length;
const MECHANIC_LABEL = {
  dispatch: "Dispatch: listen, then decide",
  evidence: "Evidence: read, then decide",
  dialogue: "Dialogue: choose how to reply",
  publishing: "Publishing: draft for a reader",
};
const MECHANIC_ES = {
  dispatch: { label: "Mensaje de audio: escucha y luego decide", noun: "mensaje de audio" },
  evidence: { label: "Evidencia: lee y luego decide", noun: "evidencia" },
  dialogue: { label: "Diálogo: elige cómo responder", noun: "diálogo" },
  publishing: { label: "Publicación: escribe para un lector", noun: "publicación" },
};
const HOW_IT_WORKS = [
  ["Take in the source", "Listen to a dispatch, read a report, or hear a message.", "Recibe la fuente", "Escucha un mensaje de audio, lee un informe u oye un mensaje."],
  ["Decide with evidence", "Choose the response the source supports, or draft your own.", "Decide con evidencia", "Elige la respuesta que respalda la fuente o escribe la tuya."],
  ["Explain it", "Use a language frame to say why, in your own words.", "Explícalo", "Usa una estructura de oración para decir por qué, con tus propias palabras."],
  ["Try it alone", "Carry the skill to a new situation without supports.", "Inténtalo por tu cuenta", "Lleva la destreza a una situación nueva sin apoyos."],
];
const domT = (d) => (DOMAIN_META[d] ? I.T(DOMAIN_META[d].name, DOMAIN_META[d].es) : d);
const domEs = (d) => (DOMAIN_META[d]?.es || d).toLowerCase();
const mechNoun = (m) => I.T(m, MECHANIC_ES[m]?.noun);
const crumbLab = () => I.T("Lab", "Laboratorio");
const crumbWorlds = () => I.T("Language Worlds", "Mundos lingüísticos");

/** The correct answer sits at position 0 in every authored mission, so show the choices in a stable shuffled order. */
function displayOrder(mission) {
  const n = mission.choices.length;
  let seed = 0;
  for (const ch of mission.id) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const order = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  if (order[0] === mission.answer && n > 1) [order[0], order[1]] = [order[1], order[0]];
  return order;
}

function tile(world, band, progress) {
  const total = missionsOf(world.id, band).length;
  const done = doneCount(progress, band, world.id);
  return html`<a class="world-tile ${domainClass(world.domain)}" href="${href(world.id, band)}">
    <span class="world-art"><img src="${BASE}/pictures/worlds/${world.art}" alt="" width="640" height="360" loading="lazy" /></span>
    <span class="wd-body">
      <span class="lx-pill">${glyph(world.domain)} ${domT(world.domain)}</span>
      <strong class="world-name">${world.name}</strong>
      <span class="world-focus">${world.focus}</span>
      <span class="world-progress">
        <span class="bar" aria-hidden="true"><i style="width:${total ? Math.round((done / total) * 100) : 0}%"></i></span>
        <small>${I.T(`${done} of ${total} missions completed`, `${done} de ${total} misiones completadas`)}</small>
      </span>
    </span>
    <span class="world-open">${I.T("Enter world", "Entrar al mundo")} ${icon("arrow-right")}</span>
  </a>`;
}

async function activitiesFor(world, band) {
  const domainMap = await bandDomains(band);
  const domain = domainMap[world.domain];
  if (!domain) return [];
  const levels = Object.entries(domain.levels || {});
  const data = await loadDomain(band, world.domain);
  const all = [];
  const records = new Map();
  for (const [level] of levels) {
    const record = loadRecord(band, world.domain, level);
    records.set(level, record);
    for (const a of ordered(data.levels[level])) all.push({ ...a, level });
  }
  const terms = /sequence|evidence|explain|purpose|compare|infer|cause|detail|idea|reason|organ|process|direction/i;
  const prioritized = [...all].sort((a, b) => Number(terms.test(b.skill || b.title)) - Number(terms.test(a.skill || a.title)));
  return prioritized.slice(0, 8).map((a) => ({ ...a, done: activityStatus(records.get(a.level), a.id) === "done" }));
}

// In-memory UI state for active mission gameplay
const missionSession = {
  key: "",
  selectedChoice: null,
  checked: false,
  draftText: "",
  showTranscript: false,
  transferDone: false,
  emptyDraft: false,
  repairDraft: "",
  repairPlan: "",
  repairDone: false,
  repairModelOpen: false,
  transferDraft: "",
  transferPlan: "",
  reflection: {},
  emptyRepair: false,
  emptyTransfer: false,
};

function resetSession(key) {
  Object.assign(missionSession, { key, selectedChoice: null, checked: false, draftText: "", showTranscript: false, transferDone: false, emptyDraft: false, repairDraft: "", repairPlan: "", repairDone: false, repairModelOpen: false, transferDraft: "", transferPlan: "", reflection: {}, emptyRepair: false, emptyTransfer: false });
}

const connectedCard = (m, band, state) =>
  html`<a class="card task-card" href="${BASE}/missions/${m.id}?grades=${band}">
    <span class="lx-pill">${icon("mission")} ${state?.done ? I.T("Mission complete", "Misión completa") : state?.started ? I.T("Continue mission", "Continuar misión") : m.contentArea}</span>
    <strong>${m.title}</strong>
    <span class="fine">${state?.done || state?.started ? `${m.contentArea} · ` : ""}${m.minutes} min</span>
    <span class="tc-summary">${m.summary}</span>
  </a>`;

function hubHTML(ctx, index, progress) {
  const band = ctx.band;
  const total = WORLDS.reduce((n, w) => n + missionsOf(w.id, band).length, 0);
  const done = WORLDS.reduce((n, w) => n + doneCount(progress, band, w.id), 0);
  const bridge = index.missions.filter((m) => m.band === band || m.band === "Both");
  return html`${crumbsHTML([[crumbLab(), `${BASE}/?grades=${band}`], [crumbWorlds(), null]], { i18n: I })}
    <section class="wd-hero">
      <div class="wd-hero-copy">
        <p class="eyebrow">${icon("worlds")} ${I.T(`Explore · Grades ${band.replace("-", "–")}`, `Explorar · Grados ${band.replace("-", "–")}`)}</p>
        <h1 tabindex="-1">${I.T("Explore language worlds. Follow your growth.", "Explora mundos de lenguaje. Sigue tu crecimiento.")}</h1>
        <p class="lead">${I.T("Start a connected mission in a place where language matters. Explore, listen, read, build, communicate, revise, and apply what you learned.", "Comienza una misión conectada en un lugar donde importa el lenguaje. Explora, escucha, lee, construye, comunica, revisa y aplica lo aprendido.")}</p>
        <p class="wd-hero-count">${I.T(`${done} of ${total} missions completed on this device`, `${done} de ${total} misiones completadas en este dispositivo`)}</p>
        <p class="wd-note">${icon("lock")} ${I.T("Private to this browser. These original learning simulations develop academic language; they do not calculate or predict official WIDA scores.", "Privado en este navegador. Estas simulaciones de aprendizaje originales desarrollan el lenguaje académico; no calculan ni predicen puntajes oficiales de WIDA.")}</p>
      </div>
      <aside class="wd-how" aria-labelledby="wd-how-title">
        <h2 id="wd-how-title">${I.T("How a mission works", "Cómo funciona una misión")}</h2>
        <ol>${HOW_IT_WORKS.map(([title, body, titleEs, bodyEs]) => html`<li><strong>${I.T(title, titleEs)}</strong><span>${I.T(body, bodyEs)}</span></li>`)}</ol>
      </aside>
    </section>
    ${connectedWorldsHTML(I, band)}
    <section class="cw-classic" data-fold aria-labelledby="cw-classic-title"><h2 id="cw-classic-title">${I.T("More domain worlds", "Más mundos por destreza")}</h2><p>${I.T("Try focused listening, reading, speaking, and writing scenarios.", "Prueba situaciones enfocadas de comprensión auditiva, lectura, expresión oral y escritura.")}</p>
    <nav class="world-grid" aria-label="${I.S("Choose a domain world", "Elige un mundo por destreza")}">${WORLDS.map((w) => tile(w, band, progress))}</nav></section>
    ${scienceLabCardHTML(I, band)}
    <section class="panel world-bridge" data-fold>
      <h2>${I.T("Connected language missions", "Misiones de lenguaje conectadas")}</h2>
      <p>${I.T("Listen, read, collect evidence, discuss, and write through a complete investigation.", "Escucha, lee, reúne evidencia, conversa y escribe en una investigación completa.")}</p>
      <div class="task-grid world-bridge-grid">${bridge.map((m) => connectedCard(m, band, null))}</div>
    </section>`;
}

function stimulusHTML(world, mission, def) {
  if (world.id === "signal-station")
    return html`<div class="ms-dispatch">
      <div class="ms-dispatch-bar">
        <button type="button" class="btn btn-primary btn-domain" data-say="${mission.stimulus}" aria-label="${I.S("Play original listening dispatch", "Reproducir el mensaje de audio original")}">${icon("play")} ${I.T("Play dispatch audio", "Reproducir el audio del mensaje")}</button>
        <button type="button" class="btn" data-stop-audio>${icon("stop")} ${I.T("Stop", "Detener")}</button>
        <button type="button" class="btn" data-world-toggle-transcript aria-expanded="${missionSession.showTranscript}">
          ${missionSession.showTranscript ? I.T("Hide text", "Ocultar el texto") : I.T("Show text preview", "Ver vista previa del texto")}
        </button>
      </div>
      <p class="fine">${I.T("Listen first, then decide. A built-in computer voice reads this original script; replay as often as you like.", "Primero escucha y luego decide. Una voz de computadora integrada lee este guion original; repítelo las veces que quieras.")}</p>
      ${missionSession.showTranscript ? html`<blockquote class="ms-quote">${mission.stimulus}</blockquote>` : ""}
    </div>`;
  const label = def.mechanic === "dialogue" ? I.T("Message", "Mensaje") : def.mechanic === "publishing" ? I.T("Writing brief", "Instrucciones de escritura") : I.T("Source file", "Archivo de la fuente");
  return html`<figure class="ms-source">
    <figcaption>${glyph(world.domain)} ${label}</figcaption>
    <blockquote class="ms-quote">${missionText(mission, "stimulus")}</blockquote>
  </figure>`;
}

function choicesHTML(mission, def, isCorrect) {
  const choices = choicesFor(mission);
  const order = displayOrder(mission);
  return html`<div class="choices ms-choices" role="radiogroup" aria-label="${I.S("Possible decisions", "Decisiones posibles")}">
      ${order.map((original, pos) => {
        const picked = missionSession.selectedChoice === original;
        const state = !missionSession.checked || !picked ? "" : isCorrect ? "is-right" : "is-wrong";
        return html`<label class="choice ${picked && !state ? "is-on" : ""} ${state}">
          <input type="radio" name="missionChoice" value="${original}" ${picked ? "checked" : ""} ${missionSession.checked ? "disabled" : ""} data-world-choice="${original}" />
          <span class="choice-letter">${String.fromCharCode(65 + pos)}</span>
          <span>${choices[original]}</span>
        </label>`;
      })}
    </div>
    ${
      missionSession.checked
        ? html`<div class="feedback ${isCorrect ? "is-right" : "is-hint"}" role="status">
            <p class="fb-title">${icon(isCorrect ? "check" : "bulb")} ${isCorrect ? I.T("Coherent and supported by the source.", "Coherente y respaldada por la fuente.") : I.T("Consider the evidence again.", "Piensa otra vez en la evidencia.")}</p>
            <p>${isCorrect ? missionText(mission, "feedback") : I.T("Check the exact relationships in the source message before deciding.", "Revisa las relaciones exactas en el mensaje de la fuente antes de decidir.")}</p>
            ${isCorrect && mission.frame ? frameHTML(I.T("Language frame for explaining your decision", "Estructura de oración para explicar tu decisión"), missionText(mission, "frame")) : ""}
            ${isCorrect ? "" : html`<button type="button" class="btn btn-primary" data-world-retry>${icon("retry")} ${I.T("Try again", "Intentar de nuevo")}</button>`}
          </div>`
        : html`<div class="ms-actions"><button type="button" class="btn btn-primary btn-domain btn-big" data-world-check ${missionSession.selectedChoice === null ? "disabled" : ""}>${I.T(`Confirm ${def.mechanic} decision`, `Confirmar decisión de ${MECHANIC_ES[def.mechanic]?.noun || def.mechanic}`)}</button></div>`
    }`;
}

const frameHTML = (label, frame) =>
  html`<div class="ms-frame"><strong>${icon("writing")} ${label}</strong><p>${frame}</p></div>`;

function draftHTML(mission) {
  return html`<div class="ms-draft">
    <div class="ms-criteria"><strong>${icon("check")} ${I.T("Success criteria", "Criterios de éxito")}</strong><p>${mission.successCriteria}</p></div>
    <div class="ms-actions"><button type="button" class="btn" data-world-insert-frame="${text(mission.frame)}">${I.T("Insert sentence frame", "Insertar estructura de oración")}</button></div>
    <label for="missionDraft" class="visually-hidden">${I.T("Draft your response", "Escribe tu respuesta")}</label>
    <textarea id="missionDraft" rows="6" placeholder="${I.S("Draft your recommendation or explanation here...", "Escribe aquí tu recomendación o explicación...")}" data-world-draft>${missionSession.draftText}</textarea>
    <div class="ms-actions"><button type="button" class="btn btn-primary btn-domain btn-big" data-world-check-writing ${missionSession.checked ? "disabled" : ""}>${I.T("Review draft with success criteria", "Revisar el borrador con los criterios de éxito")}</button></div>
    ${
      missionSession.emptyDraft && !missionSession.checked
        ? html`<p class="feedback is-hint" role="alert">${icon("bulb")} ${I.T("Write at least one sentence first, then review your draft.", "Primero escribe al menos una oración y luego revisa tu borrador.")}</p>`
        : ""
    }
    ${
      missionSession.checked
        ? html`<div class="feedback is-right" role="status">
            <p class="fb-title">${icon("check")} ${I.T("Draft review", "Revisión del borrador")}</p>
            <p>${mission.feedback || I.T("Reread your draft against the success criteria above, revise one sentence, then compare with the target language pattern.", "Vuelve a leer tu borrador con los criterios de éxito de arriba, revisa una oración y compárala con el patrón de lenguaje meta.")}</p>
            ${frameHTML(I.T("Target language pattern", "Patrón de lenguaje meta"), mission.frame)}
          </div>`
        : ""
    }
  </div>`;
}

function repairHTML(mission) {
  const repair = mission.repair;
  if (!repair) return "";
  return html`<section class="ms-repair panel" aria-labelledby="msRepairTitle">
    <p class="eyebrow">${icon("conversation")} ${I.T("Misunderstanding simulator · open response", "Simulador de malentendidos · respuesta abierta")}</p>
    <h2 id="msRepairTitle">${I.T("Help your partner rethink the idea", "Ayuda a tu compañero a reconsiderar la idea")}</h2>
    <blockquote class="ms-quote">${missionText(repair, "peer")}</blockquote>
    <p>${missionText(repair, "prompt")}</p>
    <label class="ms-plan-label" for="msRepairPlan">${I.T("Plan in any language (optional)", "Planifica en cualquier idioma (opcional)")}</label>
    <textarea id="msRepairPlan" rows="2" maxlength="500" data-world-repair-plan placeholder="${I.S("Write a few key words here, or sketch on paper. You do not need to translate your idea.", "Escribe algunas palabras clave aquí o haz un dibujo en papel. No tienes que traducir tu idea.")}">${missionSession.repairPlan}</textarea>
    <label class="ms-plan-label" for="msRepairResponse">${I.T("What would you say? Use your own words.", "¿Qué dirías? Usa tus propias palabras.")}</label>
    <textarea id="msRepairResponse" rows="3" maxlength="1200" data-world-repair placeholder="${I.S("Write a reply you could say to your partner...", "Escribe una respuesta que podrías decirle a tu compañero...")}">${missionSession.repairDraft}</textarea>
    ${missionSession.emptyRepair ? html`<p role="alert" class="feedback is-hint">${I.T("Add a sentence or a few key words before moving on.", "Añade una oración o algunas palabras clave antes de continuar.")}</p>` : ""}
    ${missionSession.repairModelOpen ? html`<div class="ms-repair-model" role="note"><strong>${I.T("One possible way to explain it", "Una manera posible de explicarlo")}</strong><p>${missionText(repair, "model")}</p><p class="fine">${I.T("Use this as a thinking aid, then make the idea your own.", "Úsalo como apoyo para pensar y luego expresa la idea a tu manera.")}</p></div>` : ""}
    <div class="ms-actions">
      <button type="button" class="btn" data-world-repair-model aria-expanded="${missionSession.repairModelOpen}">${missionSession.repairModelOpen ? I.T("Hide one possible explanation", "Ocultar una explicación posible") : I.T("See one possible explanation", "Ver una explicación posible")}</button>
      <button type="button" class="btn btn-primary btn-domain" data-world-repair-submit>${I.T("Continue to a new example", "Continuar a un ejemplo nuevo")} ${icon("arrow-right")}</button>
    </div>
    <p class="fine">${I.T("Your notes are saved in this browser. No translation is required, and your words are not machine-scored.", "Tus notas se guardan en este navegador. No tienes que traducir, y tus palabras no reciben una puntuación automática.")}</p>
  </section>`;
}

function transferHTML(world, band, mission, list, idx, completed) {
  const next = list[idx + 1];
  return html`<section class="ms-transfer" aria-label="${I.S("Independent transfer", "Transferencia independiente")}">
    <p class="eyebrow">${icon("flag")} ${I.T("New context · show what transfers", "Contexto nuevo · demuestra lo que transfieres")}</p>
    <h2>${I.T("Carry the skill to a new situation", "Lleva la destreza a una situación nueva")}</h2>
    <p>${missionText(mission, "independent")}</p>
    ${
      missionSession.transferDone
        ? html`<p class="ms-recorded" role="status">${icon("check")} ${I.T("Response saved on this device.", "Respuesta guardada en este dispositivo.")}</p>
            <blockquote class="ms-transfer-answer">${missionSession.transferDraft}</blockquote>
            ${missionSession.transferPlan ? html`<details class="ms-saved-plan"><summary>${I.T("View my planning notes", "Ver mis notas para planificar")}</summary><p>${missionSession.transferPlan}</p></details>` : ""}
            <p class="fine">${missionSession.transferPlan ? I.T("Evidence recorded as supported because you used your plan.", "La evidencia se registró como trabajo con apoyo porque usaste tu plan.") : I.T("Evidence recorded as an independent attempt.", "La evidencia se registró como un intento independiente.")}</p>
            <p class="ms-actions"><button type="button" class="btn" data-world-new-attempt>${icon("retry")} ${I.T("Try the new-context task again", "Reintentar la tarea del contexto nuevo")}</button><button type="button" class="btn" data-world-book="${world.id}:${mission.baseId}">${icon("bookmark")} ${I.T("Add this work to Book Studio", "Añadir este trabajo a Book Studio")}</button></p>`
        : html`<label class="ms-plan-label" for="msTransferPlan">${I.T("Plan in any language (optional)", "Planifica en cualquier idioma (opcional)")}</label>
            <textarea id="msTransferPlan" rows="2" maxlength="500" data-world-transfer-plan placeholder="${I.S("Write a few key words here, or sketch on paper. You do not need to translate your idea.", "Escribe algunas palabras clave aquí o haz un dibujo en papel. No tienes que traducir tu idea.")}">${missionSession.transferPlan}</textarea>
            <label class="ms-plan-label" for="msTransferResponse">${I.T("Explain your thinking in your own words", "Explica tu razonamiento con tus propias palabras")}</label>
            <textarea id="msTransferResponse" rows="4" maxlength="1600" data-world-transfer placeholder="${I.S("Type your response or use voice typing...", "Escribe tu respuesta o usa el dictado por voz...")}">${missionSession.transferDraft}</textarea>
            <fieldset class="ms-reflection"><legend>${I.T("Check your own communication (optional)", "Revisa tu comunicación (opcional)")}</legend>
              <label><input type="checkbox" data-world-reflection="meaning" ${missionSession.reflection?.meaning ? "checked" : ""} /> ${I.T("I named the relationship or evidence.", "Nombré la relación o la evidencia.")}</label>
              <label><input type="checkbox" data-world-reflection="why" ${missionSession.reflection?.why ? "checked" : ""} /> ${I.T("I explained why it supports my idea.", "Expliqué por qué respalda mi idea.")}</label>
            </fieldset>
            ${missionSession.emptyTransfer ? html`<p role="alert" class="feedback is-hint">${I.T("Add a sentence or a few key words before saving this attempt.", "Añade una oración o algunas palabras clave antes de guardar este intento.")}</p>` : ""}
            <div class="ms-actions"><button type="button" class="btn btn-primary btn-domain" data-world-complete="${world.id}:${mission.baseId}">${icon("check")} ${completed ? I.T("Save another transfer attempt", "Guardar otro intento de transferencia") : I.T("Save my transfer response", "Guardar mi respuesta de transferencia")}</button></div>
            <p class="fine">${I.T("Your response and notes are saved in this browser. The growth record stores only word count and which support you used.", "Tu respuesta y tus notas se guardan en este navegador. El registro de crecimiento guarda solo el conteo de palabras y el apoyo que usaste.")}</p>`
    }
    <div class="ms-actions">
      ${next && (completed || missionSession.transferDone) ? html`<a class="btn btn-primary" href="${BASE}/worlds/${world.id}/${next.baseId}?grades=${band}">${I.T(`Next mission: ${next.title}`, `Siguiente misión: ${next.title}`)} ${icon("arrow-right")}</a>` : ""}
      <a class="btn" href="${BASE}/worlds/${world.id}?grades=${band}">${icon("arrow-left")} ${I.T(`Return to ${world.name} board`, `Volver al tablero de ${world.name}`)}</a>
    </div>
  </section>`;
}

function missionHTML(ctx, world, mission, progress) {
  const band = ctx.band;
  const def = WORLD_MISSIONS[world.id];
  const list = missionsOf(world.id, band);
  const idx = list.findIndex((m) => m.baseId === mission.baseId);
  const completed = isDone(progress, band, world.id, mission.baseId);
  const isStoryWorks = world.id === "storyworks";
  const isCorrect = missionSession.checked && missionSession.selectedChoice === mission.answer;
  const showTransfer = missionSession.checked && (isStoryWorks || isCorrect) && (!mission.repair || missionSession.repairDone);
  return html`${crumbsHTML([
      [crumbLab(), `${BASE}/?grades=${band}`],
      [crumbWorlds(), `${BASE}/worlds?grades=${band}`],
      [world.name, `${BASE}/worlds/${world.id}?grades=${band}`],
      [missionText(mission, "title"), null],
    ], { i18n: I })}
    <article class="mission-console ${domainClass(world.domain)}">
      <header class="ms-head">
        <div class="ms-head-bar">
          <span class="lx-pill">${glyph(world.domain)} ${world.name} · ${mechNoun(def.mechanic)}</span>
          <span class="ms-count">${I.T(`Mission ${idx + 1} of ${list.length}`, `Misión ${idx + 1} de ${list.length}`)}
            <span class="ms-pips" aria-hidden="true">${list.map((m, i) => html`<i class="${isDone(progress, band, world.id, m.baseId) ? "is-done" : ""} ${i === idx ? "is-here" : ""}"></i>`)}</span>
          </span>
        </div>
        <h1 tabindex="-1">${missionText(mission, "title")}</h1>
        ${mission.curriculum ? html`<p class="ms-alignment">${missionText(mission, "curriculum")}</p>` : ""}
        <p class="ms-context">${missionText(mission, "context")}</p>
      </header>
      <div class="ms-grid">
        <section class="ms-panel ms-source-panel" aria-label="${I.S("Mission source materials", "Materiales de la fuente de la misión")}">
          <h2 class="workbook-heading"><span aria-hidden="true">1</span> ${I.T("Mission source", "Fuente de la misión")}</h2>
          ${stimulusHTML(world, mission, def)}
          <img class="ms-art" src="${BASE}/pictures/worlds/${world.art}" alt="" width="640" height="360" loading="lazy" />
        </section>
        <section class="ms-panel ms-work-panel" aria-label="${I.S("Mission investigation", "Investigación de la misión")}">
          <h2 class="workbook-heading"><span aria-hidden="true">2</span> ${isStoryWorks ? I.T("Draft and review", "Escribir y revisar") : I.T("Decide", "Decidir")}</h2>
          <p class="ms-prompt">${missionText(mission, "prompt")}</p>
          ${isStoryWorks ? draftHTML(mission) : choicesHTML(mission, def, isCorrect)}
        </section>
      </div>
      ${isCorrect && mission.repair && !missionSession.repairDone ? repairHTML(mission) : ""}
      ${
        showTransfer
          ? transferHTML(world, band, mission, list, idx, completed)
          : html`<div class="ms-actions"><a class="btn" href="${BASE}/worlds/${world.id}?grades=${band}">${icon("arrow-left")} ${I.T(`Back to ${world.name} missions`, `Volver a las misiones de ${world.name}`)}</a></div>`
      }
    </article>`;
}

function missionCard(m, idx, world, band, progress, nextIdx) {
  const done = isDone(progress, band, world.id, m.baseId);
  const status = done ? html`${icon("check")} ${I.T("Completed", "Completada")}` : idx === nextIdx ? html`${icon("flag")} ${I.T("Up next", "Sigue ahora")}` : I.T("Not started", "Sin empezar");
  return html`<a class="world-mission-card ${done ? "is-done" : ""} ${idx === nextIdx ? "is-next" : ""}" href="${BASE}/worlds/${world.id}/${m.baseId}?grades=${band}">
    <span class="wm-top"><span class="wm-status">${status}</span><span class="wm-num">${String(idx + 1).padStart(2, "0")}</span></span>
    <strong>${missionText(m, "title")}</strong>
    ${m.curriculum ? html`<span class="wm-alignment">${missionText(m, "curriculum")}</span>` : ""}
    <span class="wm-context">${missionText(m, "context")}</span>
    <span class="wm-go">${done ? I.T("Review mission", "Repasar la misión") : I.T("Launch mission", "Empezar la misión")} ${icon("arrow-right")}</span>
  </a>`;
}

function missionGroupsHTML(list, world, band, progress, nextIdx) {
  const groups = [
    {
      key: "core",
      label: I.T("Conversation Quest · everyday situations", "Misión de conversación · situaciones cotidianas"),
      note: I.T("Practice clear, respectful discussion moves.", "Practica formas claras y respetuosas de conversar."),
      items: list.map((m, i) => ({ m, i })).filter(({ m }) => !m.curriculum),
    },
    {
      key: "bcpss",
      label: I.T("Baltimore City · Grade 6 Math Talk", "Baltimore City · conversación matemática de 6.º grado"),
      note: I.T("Ten missions link language practice to the district's Grade 6 math sequence. Each includes a peer misconception and a new-context transfer.", "Diez misiones conectan la práctica del lenguaje con la secuencia distrital de matemáticas de 6.º grado. Cada una incluye una idea equivocada de un compañero y una transferencia a un contexto nuevo."),
      items: list.map((m, i) => ({ m, i })).filter(({ m }) => Boolean(m.curriculum)),
    },
  ];
  return html`${groups.filter((group) => group.items.length).map((group) => html`<section class="wm-group" aria-labelledby="wm-group-${group.key}">
    <div class="wm-group-head"><div><h3 id="wm-group-${group.key}">${group.label}</h3><p>${group.note}</p></div><span class="lx-pill">${group.items.length} ${I.T("missions", "misiones")}</span></div>
    <div class="world-mission-grid">${group.items.map(({ m, i }) => missionCard(m, i, world, band, progress, nextIdx))}</div>
  </section>`)}`;
}

async function worldHTML(ctx, world, index, studio, progress) {
  const band = ctx.band;
  const def = WORLD_MISSIONS[world.id];
  const list = missionsOf(world.id, band);
  const done = doneCount(progress, band, world.id);
  const nextIdx = list.findIndex((m) => !isDone(progress, band, world.id, m.baseId));
  const tasks = await activitiesFor(world, band);
  const missionPattern = new RegExp(world.missionHints.join("|"), "i");
  const missions = index.missions.filter((m) => (m.band === band || m.band === "Both") && missionPattern.test(`${m.title} ${m.summary}`));
  const fallback = missions.length ? missions : index.missions.filter((m) => m.band === band || m.band === "Both");
  const stations = [
    ["01", I.T("Domain studio", "Estudio de la destreza"), I.T(`Open ${world.domain} activities`, `Abrir actividades de ${domEs(world.domain)}`), `${BASE}/${world.domain}?grades=${band}`],
    ["02", I.T("Connected mission", "Misión conectada"), I.T("Investigate across domains", "Investiga entre destrezas"), fallback[0] ? `${BASE}/missions/${fallback[0].id}?grades=${band}` : `${BASE}/missions?grades=${band}`],
    ["03", I.T("Growth map", "Mapa de crecimiento"), I.T("Review evidence & progress", "Revisa la evidencia y el progreso"), `${BASE}/growth?grades=${band}`],
  ];
  return html`${crumbsHTML([[crumbLab(), `${BASE}/?grades=${band}`], [crumbWorlds(), `${BASE}/worlds?grades=${band}`], [world.name, null]], { i18n: I })}
    <div class="${domainClass(world.domain)}">
    <section class="world-detail">
      <div class="wd-detail-copy">
        <p class="eyebrow"><span class="lx-pill">${glyph(world.domain)} ${domT(world.domain)} · ${I.T(`Grades ${band.replace("-", "–")}`, `Grados ${band.replace("-", "–")}`)}</span></p>
        <h1 tabindex="-1">${world.name}</h1>
        <p class="lead">${world.description}</p>
        <dl class="wd-facts">
          <div><dt>${I.T("Language focus", "Enfoque del lenguaje")}</dt><dd>${world.focus}</dd></div>
          <div><dt>${I.T("Mechanic", "Mecánica")}</dt><dd>${MECHANIC_LABEL[def?.mechanic] ? I.T(MECHANIC_LABEL[def.mechanic], MECHANIC_ES[def.mechanic]?.label) : I.T("Simulation", "Simulación")}</dd></div>
          <div><dt>${I.T("Key Language Uses", "Usos clave del lenguaje")}</dt><dd>${world.keyUses.join(", ")}</dd></div>
        </dl>
        <p class="wd-progress"><span class="bar" aria-hidden="true"><i style="width:${list.length ? Math.round((done / list.length) * 100) : 0}%"></i></span><span>${I.T(`${done} of ${list.length} missions completed`, `${done} de ${list.length} misiones completadas`)}</span></p>
      </div>
      <div class="wd-detail-art"><img src="${BASE}/pictures/worlds/${world.art}" alt="" width="640" height="360" /></div>
    </section>

    <section class="panel world-missions-section">
      <div class="world-section-head">
        <div>
          <p class="eyebrow">${I.T(`${list.length} original scenarios`, `${list.length} escenarios originales`)}</p>
          <h2>${I.T(`${world.name} Mission Board`, `Tablero de misiones de ${world.name}`)}</h2>
          <p>${I.T("Every mission presents a real situation with observable evidence, focused language moves, and independent transfer.", "Cada misión presenta una situación real con evidencia observable, movimientos de lenguaje enfocados y transferencia independiente.")}</p>
        </div>
        <span class="lx-pill">${I.T(`${done} of ${list.length} completed`, `${done} de ${list.length} completadas`)}</span>
      </div>
      ${missionGroupsHTML(list, world, band, progress, nextIdx)}
    </section>

    <section class="world-map panel">
      <div>
        <p class="eyebrow">${I.T("Language learning path", "Ruta de aprendizaje del lenguaje")}</p>
        <h2>${I.T("Practice across the lab", "Practica en todo el laboratorio")}</h2>
        <p>${I.T("Carry skills between interactive game worlds, focused domain studios, and connected missions.", "Lleva tus destrezas entre mundos de juego interactivos, estudios de destreza y misiones conectadas.")}</p>
      </div>
      <ol class="world-stations">
        ${stations.map(([n, title, sub, to]) => html`<li><a href="${to}"><span class="ws-num">${n}</span><strong>${title}</strong><span>${sub}</span></a></li>`)}
      </ol>
    </section>

    <section class="panel">
      <div class="world-section-head">
        <div>
          <p class="eyebrow">${I.T(`${world.domain} tasks`, `Tareas de ${domEs(world.domain)}`)}</p>
          <h2>${I.T("Field practice activities", "Actividades de práctica de campo")}</h2>
          <p>${I.T("Try standard practice tasks or explore the complete curriculum room.", "Prueba tareas de práctica estándar o explora toda la sala del currículo.")}</p>
        </div>
        <a class="btn" href="${BASE}/${world.domain}?grades=${band}">${I.T("Open studio", "Abrir estudio")} ${icon("arrow-right")}</a>
      </div>
      <div class="task-grid world-task-grid">
        ${tasks.map((a) => html`<a class="card task-card" href="${activityHref(world.domain, a.level, a.id)}?grades=${band}">
          <span class="wt-status ${a.done ? "is-done" : ""}">${a.done ? html`${icon("check")} ${I.T("Practiced", "Practicada")}` : I.T("Ready to explore", "Lista para explorar")}</span>
          <strong>${text(a.title)}</strong>
          <span>${text(a.skill)}</span>
          <span class="fine">${minutesLabel(a.minutes || a.time || 5)} · ${humanize(a.type)}</span>
        </a>`)}
      </div>
    </section>

    ${
      fallback.length
        ? html`<section class="panel">
            <h2>${I.T("Go deeper together", "Profundiza más")}</h2>
            <p>${I.T("These connected missions carry evidence between activities and change what you explore next.", "Estas misiones conectadas llevan evidencia entre actividades y cambian lo que exploras después.")}</p>
            <div class="task-grid">${fallback.slice(0, 4).map((m) => connectedCard(m, band, studio.missions[m.id]))}</div>
          </section>`
        : ""
    }
    <p class="disclaimer">${I.T("Learning activities provide scaffolds and feedback. Independent responses are tracked separately. Practice evidence is not an official proficiency score.", "Las actividades de aprendizaje ofrecen apoyos y comentarios. Las respuestas independientes se registran por separado. La evidencia de práctica no es un puntaje oficial de dominio.")}</p>
    </div>`;
}

export async function render(ctx) {
  // Science Lab sheets first: they preceded worlds.css in the shell cascade.
  await Promise.all([scienceLabStyles(), ensureStylesheet("worlds.css")]);
  I = i18nFor(ctx);
  if (!WORLDS.length) WORLDS = (await loadWorlds()).worlds || [];
  const band = ctx.band;
  const worldId = ctx.route.worldId || ctx.route.id || "";
  const missionId = ctx.route.missionId || "";
  if (worldId === "connected" && missionId) {
    const page = connectedWorldHTML(I, band, missionId);
    if (page) return page;
  }
  if (worldId === SCIENCE_LAB) return scienceLab.render(ctx);
  const world = WORLDS.find((w) => w.id === worldId);
  const index = await loadStudioIndex();
  const progress = loadMissionProgress();

  if (!world) return { title: I.S("Language Worlds", "Mundos lingüísticos"), html: hubHTML(ctx, index, progress) };

  if (missionId) {
    const mission = missionsOf(world.id, band).find((m) => m.baseId === missionId || m.id === missionId);
    if (mission) {
      const key = `${band}:${world.id}:${mission.baseId}`;
      if (missionSession.key !== key) {
        resetSession(key);
        const saved = progress[key] || {};
        missionSession.repairDraft = saved.repairResponse || saved.drafts?.repair || "";
        missionSession.repairPlan = saved.repairPlan || saved.drafts?.repairPlan || "";
        missionSession.repairDone = Boolean(saved.repairDone);
        missionSession.transferDraft = saved.transferResponse || saved.drafts?.transfer || "";
        missionSession.transferPlan = saved.transferPlan || saved.drafts?.transferPlan || "";
        missionSession.reflection = saved.reflection || saved.drafts?.reflection || {};
        missionSession.transferDone = Boolean(saved.completed);
        if (saved.completed) {
          missionSession.checked = true;
          missionSession.selectedChoice = mission.answer;
          missionSession.repairDone = true;
        }
      }
      return { title: `${missionPlain(mission, "title")} · ${world.name}`, html: missionHTML(ctx, world, mission, progress) };
    }
  }

  return { title: `${world.name} · ${I.S("Language Worlds", "Mundos lingüísticos")}`, html: await worldHTML(ctx, world, index, loadStudio(), progress) };
}

// The Science Investigation Lab lives at /worlds/science-lab but is not a fifth world tile (content/worlds.json stays at four).
const isScienceLab = (ctx) => ctx.route?.worldId === SCIENCE_LAB;
export const onInput = (e, ctx) => (isScienceLab(ctx) ? scienceLab.onInput(e, ctx) : onWorldInput(e, ctx));
export const unmount = () => scienceLab.unmount();

export function onClick(e, ctx) {
  return isScienceLab(ctx) ? scienceLab.onClick(e, ctx) : onWorldClick(e, ctx);
}

export function onChange(e, ctx) {
  return isScienceLab(ctx) ? scienceLab.onChange(e, ctx) : onWorldChange(e, ctx);
}

function persistMissionDraft() {
  const [band, worldId, baseId] = missionSession.key.split(":");
  if (!band || !worldId || !baseId) return;
  const progress = loadMissionProgress();
  const key = `${band}:${worldId}:${baseId}`;
  const saved = progress[key] || {};
  progress[key] = {
    ...saved,
    drafts: {
      repair: missionSession.repairDraft,
      repairPlan: missionSession.repairPlan,
      transfer: missionSession.transferDraft,
      transferPlan: missionSession.transferPlan,
      reflection: missionSession.reflection,
    },
    repairDone: missionSession.repairDone,
  };
  saveMissionProgress(progress);
}

function onWorldInput(e) {
  const target = e.target;
  if (target.matches("[data-world-repair]")) missionSession.repairDraft = target.value;
  else if (target.matches("[data-world-repair-plan]")) missionSession.repairPlan = target.value;
  else if (target.matches("[data-world-transfer]")) missionSession.transferDraft = target.value;
  else if (target.matches("[data-world-transfer-plan]")) missionSession.transferPlan = target.value;
  else return undefined;
  persistMissionDraft();
  return true;
}

async function onWorldClick(e, ctx) {
  const button = e.target.closest("button");
  if (!button) return false;
  if (button.hasAttribute("data-say") || button.hasAttribute("data-stop-audio")) return false;

  if (button.hasAttribute("data-world-toggle-transcript")) {
    missionSession.showTranscript = !missionSession.showTranscript;
    ctx.rerender();
    return true;
  }

  if (button.hasAttribute("data-world-check")) {
    missionSession.checked = true;
    try {
      const worldId = ctx.route?.worldId || ctx.route?.id || "";
      const missionId = ctx.route?.missionId || "";
      const world = WORLDS.find((w) => w.id === worldId);
      const mission = missionsOf(worldId, ctx.band).find((m) => m.baseId === missionId || m.id === missionId);
      if (mission) {
        const isCorrect = missionSession.selectedChoice === mission.answer;
        SoundEngine.unlock();
        if (isCorrect) SoundEngine.playCorrect(1);
        else SoundEngine.playError();
        recordRoundOutcome({
          gameId: `world:${worldId}`,
          band: ctx.band,
          itemId: mission.baseId,
          skill: world?.domain || "Integrated",
          ok: isCorrect,
          first: isCorrect,
          prompt: mission.title,
        });
      }
    } catch {}
    ctx.rerender();
    return true;
  }

  if (button.hasAttribute("data-world-retry")) {
    missionSession.checked = false;
    missionSession.selectedChoice = null;
    ctx.rerender();
    return true;
  }

  if (button.hasAttribute("data-world-insert-frame")) {
    const frame = button.dataset.worldInsertFrame;
    const textarea = document.querySelector("[data-world-draft]");
    if (textarea) {
      textarea.value = frame;
      missionSession.draftText = frame;
    }
    return true;
  }

  if (button.hasAttribute("data-world-check-writing")) {
    const textarea = document.querySelector("[data-world-draft]");
    if (textarea) missionSession.draftText = textarea.value;
    missionSession.emptyDraft = !missionSession.draftText.trim();
    missionSession.checked = !missionSession.emptyDraft;
    ctx.rerender();
    return true;
  }

  if (button.hasAttribute("data-world-repair-model")) {
    missionSession.repairModelOpen = !missionSession.repairModelOpen;
    ctx.rerender();
    return true;
  }

  if (button.hasAttribute("data-world-repair-submit")) {
    missionSession.repairDraft = document.querySelector("[data-world-repair]")?.value || missionSession.repairDraft;
    missionSession.repairPlan = document.querySelector("[data-world-repair-plan]")?.value || missionSession.repairPlan;
    missionSession.emptyRepair = missionSession.repairDraft.trim().length < 8;
    if (!missionSession.emptyRepair) missionSession.repairDone = true;
    persistMissionDraft();
    ctx.rerender();
    return true;
  }

  if (button.hasAttribute("data-world-new-attempt")) {
    missionSession.transferDone = false;
    missionSession.transferDraft = "";
    missionSession.transferPlan = "";
    missionSession.reflection = {};
    missionSession.emptyTransfer = false;
    const [band, worldId, baseId] = missionSession.key.split(":");
    const progress = loadMissionProgress();
    const saved = progress[`${band}:${worldId}:${baseId}`] || {};
    progress[`${band}:${worldId}:${baseId}`] = { ...saved, completed: false, transferResponse: "", transferPlan: "", reflection: {} };
    saveMissionProgress(progress);
    persistMissionDraft();
    ctx.rerender();
    return true;
  }

  if (button.hasAttribute("data-world-book")) {
    // The finished mission becomes a mission-report book with the learner's own conclusion (src/book/handoff.js).
    const [worldId, baseId] = button.dataset.worldBook.split(":");
    const mission = missionsOf(worldId, ctx.band).find((m) => m.baseId === baseId);
    if (!mission) return true;
    button.disabled = true;
    const pages = [{ heading: I.S("The mission", "La misión"), text: [mission.title, mission.contentArea].filter(Boolean).join(" · "), art: "obj-map" }];
    if (missionSession.draftText?.trim()) pages.push({ heading: I.S("What I concluded and why", "Qué concluí y por qué"), text: missionSession.draftText.trim() });
    if (missionSession.repairDraft?.trim()) pages.push({ heading: I.S("How I repaired the misunderstanding", "Cómo aclaré el malentendido"), text: [missionSession.repairPlan, missionSession.repairDraft].filter(Boolean).join("\n\n") });
    if (missionSession.transferDraft?.trim()) pages.push({ heading: I.S("My new-context response", "Mi respuesta en un contexto nuevo"), text: [missionSession.transferPlan, missionSession.transferDraft].filter(Boolean).join("\n\n") });
    if (mission.independent) pages.push({ heading: I.S("Carrying it further", "Llevarlo más lejos"), text: "", prompt: { en: `Transfer challenge: ${mission.independent}`, es: `Reto de transferencia: ${mission.independentEs || mission.independent}` } });
    import("../book/handoff.js")
      .then(({ openInBookStudio }) => openInBookStudio({ source: { kind: "world", id: `${worldId}:${baseId}`, label: mission.title }, title: `${I.S("Mission report", "Informe de misión")}: ${mission.title}`.slice(0, 80), templateId: "mission-report", band: ctx.band, pages }, (url) => ctx.navigate(url)))
      .catch(() => {
        button.disabled = false;
      });
    return true;
  }

  if (button.hasAttribute("data-world-complete")) {
    const key = button.dataset.worldComplete;
    missionSession.transferDraft = document.querySelector("[data-world-transfer]")?.value || missionSession.transferDraft;
    missionSession.transferPlan = document.querySelector("[data-world-transfer-plan]")?.value || missionSession.transferPlan;
    const checks = [...document.querySelectorAll("[data-world-reflection]")];
    missionSession.reflection = Object.fromEntries(checks.map((input) => [input.dataset.worldReflection, input.checked]));
    missionSession.emptyTransfer = missionSession.transferDraft.trim().length < 8;
    if (missionSession.emptyTransfer) {
      ctx.rerender();
      return true;
    }
    const progress = loadMissionProgress();
    const [worldId, baseId] = key.split(":");
    const planUsed = Boolean(missionSession.transferPlan.trim());
    const previous = progress[`${ctx.band}:${key}`] || {};
    progress[`${ctx.band}:${key}`] = {
      ...previous,
      completed: true,
      timestamp: Date.now(),
      repairResponse: missionSession.repairDraft,
      repairPlan: missionSession.repairPlan,
      repairDone: missionSession.repairDone,
      transferResponse: missionSession.transferDraft,
      transferPlan: missionSession.transferPlan,
      reflection: missionSession.reflection,
      transferStage: planUsed ? "supported" : "independent",
    };
    saveMissionProgress(progress);
    const mission = missionsOf(worldId, ctx.band).find((item) => item.baseId === baseId);
    const words = missionSession.transferDraft.trim().split(/\s+/u).filter(Boolean).length;
    const ledger = loadLedger();
    appendEntry(ledger, {
      src: "mission",
      task: `${worldId}:${baseId}`,
      attempt: `transfer-${Date.now()}`,
      band: ctx.band,
      domain: WORLDS.find((world) => world.id === worldId)?.domain || "Speaking",
      use: "Explain",
      kind: "transfer",
      stage: planUsed ? "supported" : "independent",
      supports: { l1: planUsed },
      m: { words },
    });
    saveLedger(ledger);
    // Feed the lab's versioned store: Language World ids are the domain worlds (signal-station = Listening, ...).
    recordEvent({ kind: "mission", gameId: `world:${worldId}`, gradeBand: ctx.band, scaffoldTier: planUsed ? "guided" : "independent", ok: true });
    missionSession.transferDone = true;
    missionSession.emptyTransfer = false;
    try {
      SoundEngine.unlock();
      SoundEngine.playLevelUp();
      unlockWorldBadge(`world:${ctx.band}:${key}`);
    } catch {}
    ctx.rerender();
    return true;
  }

  return false;
}

async function onWorldChange(e, ctx) {
  if (e.target.matches("[data-world-choice]")) {
    missionSession.selectedChoice = Number(e.target.value);
    missionSession.checked = false;
    ctx.rerender();
    return true;
  }
  if (e.target.matches("[data-world-draft]")) {
    missionSession.draftText = e.target.value;
    return true;
  }
  if (e.target.matches("[data-world-reflection]")) {
    missionSession.reflection = { ...(missionSession.reflection || {}), [e.target.dataset.worldReflection]: e.target.checked };
    persistMissionDraft();
    return true;
  }
  return false;
}
