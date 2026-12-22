// The council mission on the page: six short stages over the listen-loop engine. One workspace with the active move,
// one place for the map and the evidence. Everything here is drawn from the saved play; nothing is decided here.

import { openingArtHTML } from "./mission-art.js";
import { BASE, html, icon, raw } from "../util.js";
import { claimsFor, compare, factsFor, listen, missingParts, reactionTo, STAGES, whysFor } from "./loop-engine.js";
import { HEAT_COUNCIL } from "./loop-heat-council.js";
import {
  budgetHTML,
  choicesHTML,
  compareHTML,
  faceHTML,
  heldHTML,
  letterHTML,
  mapHTML,
  missingText,
  replyHTML,
  sayBtn,
  sourceHTML,
} from "./loop-parts.js";
import { LIBRARY_HOURS } from "./loop-quick.js";
import { shortLoopHTML } from "./loop-short.js";

const SPEC = HEAT_COUNCIL;
const pair = (I, t) => I.T(t.en, t.es);

const STAGE_NAME = {
  hear: ["Hear", "Escucha"],
  plan: ["Plan", "Plan"],
  message: ["Message", "Mensaje"],
  heard: ["Reply", "Respuesta"],
  update: ["New evidence", "Dato nuevo"],
  brief: ["Your brief", "Tu informe"],
};

/** Stages the saved work can open. Once a first message is sent it stays as sent, so the building stages close. */
export const openStages = (play) =>
  play.second ? ["heard", "brief"] : play.first ? ["heard", "update"] : ["hear", "plan", "message"];

function railHTML(I, play) {
  const open = openStages(play);
  return html`<nav class="lp-rail no-print" aria-label="${I.S("Mission stages", "Etapas de la misión")}">
    <ol>
      ${STAGES.map((s, i) => {
        const now = s === play.stage;
        return html`<li>
          <button type="button" data-lp-go="${s}" ${now ? raw('aria-current="step"') : ""} ${open.includes(s) ? "" : raw("disabled")}>
            <b aria-hidden="true">${i + 1}</b><span>${I.T(...STAGE_NAME[s])}</span>
          </button>
        </li>`;
      })}
    </ol>
  </nav>`;
}

const stageHead = (I, en, es, lead = "") =>
  html`<header class="lp-head"><h2 id="lpStage" tabindex="-1">${I.T(en, es)}</h2>${lead ? html`<p>${lead}</p>` : ""}</header>`;
const goBtn = (stage, label, primary = true) =>
  html`<button type="button" class="${primary ? "lp-primary" : "lp-secondary"}" data-lp-go="${stage}">${label} ${primary ? icon("arrow-right") : ""}</button>`;

// ── Evidence side: the sources, and the fact a learner chose ────────────────────────────────────────────────
function factOptions(I, play, source, round) {
  const items = factsFor(SPEC, round).filter((f) => f.source === source.id);
  return html`<div class="lp-options">
    ${items.map(
      (f) => html`<label class="lp-option is-fact">
        <input type="radio" name="lp-fact" id="lp-fact-${f.id}" value="${f.id}" data-lp-pick="fact" ${play.now.fact === f.id ? raw("checked") : ""} />
        <span><strong>${I.TARGET(f.text.en, f.text.es)}</strong></span>
      </label>`,
    )}
  </div>`;
}

const sources = (round) => SPEC.sources.filter((s) => factsFor(SPEC, round).some((f) => f.source === s.id));

const evidenceHTML = (I, play, round) =>
  html`<fieldset class="lp-choices">
    <legend>${round === 1 ? I.T("Which evidence matters most to you?", "¿Qué dato te importa más?") : I.T("Name the new evidence you are using", "Elige el dato nuevo que vas a usar")}</legend>
    <p class="lp-hint">${I.T("Choose one. You can change it later.", "Elige uno. Puedes cambiarlo después.")}</p>
    <div class="lp-sources">${sources(round).map((s) => sourceHTML(I, s, factOptions(I, play, s, round)))}</div>
  </fieldset>`;

// ── Stages ──────────────────────────────────────────────────────────────────────────────────────────────────
function hearHTML(I, play) {
  const r = SPEC.resident;
  return html`${stageHead(I, "Ms. Whitfield cannot get to the cool library", "La Sra. Whitfield no puede llegar a la biblioteca fresca")}
    <section class="lp-voice" aria-label="${I.S("Message from a resident", "Mensaje de una residente")}">
      ${faceHTML("ada")}
      <div>
        <p class="lp-by"><strong>${r.name}</strong> ${pair(I, r.where)}</p>
        <blockquote>${pair(I, r.says)}</blockquote>
        <div class="lp-row">
          ${sayBtn(I, r.says.en, ["Hear her message", "Escuchar su mensaje"])}
          <details data-lp-support="brief">
            <summary>${I.T("Read it as three short facts", "Leerlo en tres datos cortos")}</summary>
            <ul>${r.brief.map((b) => html`<li>${pair(I, b)}</li>`)}</ul>
          </details>
        </div>
      </div>
    </section>
    <p class="lp-task">${I.T("The city has $2 million for summer heat. You will recommend how to spend it. Start with two sources. They measure different things.", "La ciudad tiene $2 millones para el calor del verano. Vas a recomendar cómo gastarlos. Empieza con dos fuentes. Miden cosas diferentes.")}</p>
    ${evidenceHTML(I, play, 1)}
    <div class="lp-foot">${goBtn("plan", I.T("Plan the budget", "Planear el presupuesto"))}</div>`;
}

function planHTML(I, play) {
  return html`${stageHead(I, "Spend $2 million", "Gasta $2 millones", I.T("You have 10 units. Each unit is $200,000. Watch the map as you move them.", "Tienes 10 unidades. Cada una vale $200,000. Mira el mapa mientras las mueves."))}
    ${budgetHTML(I, SPEC, play.now.plan)}
    <details class="lp-presets" data-lp-support="preset">
      <summary>${I.T("Start from a proposal", "Empezar con una propuesta")}</summary>
      <p>${I.T("Three groups sent these to the council. Load one, then change it.", "Tres grupos enviaron estas al consejo. Carga una y cámbiala.")}</p>
      <div class="lp-row">${SPEC.budget.presets.map((p) => html`<button type="button" class="lp-secondary" data-lp-preset="${p.id}">${pair(I, p.label)}</button>`)}</div>
    </details>
    <div class="lp-foot">${goBtn("message", I.T("Write my message", "Escribir mi mensaje"))}${goBtn("hear", I.T("Back", "Atrás"), false)}</div>`;
}

function glossaryHTML(I, mission, open) {
  return html`<details class="lp-words" data-lp-support="words" ${open ? raw("open") : ""}>
    <summary>${I.T("Words that help", "Palabras que ayudan")}</summary>
    <dl>${mission.vocabulary.map((v) => html`<div><dt>${v.word}${v.cognate ? html` <span lang="es">${v.cognate}</span>` : ""}</dt><dd>${pair(I, v.def)}</dd></div>`)}</dl>
  </details>`;
}

function ownWordsHTML(I, play, { rehearsal, tier }) {
  return html`<details class="lp-ownbox" ${play.now.words || tier === 3 ? raw("open") : ""}>
      <summary>${I.T("Add it in your own words (optional)", "Agrégalo con tus palabras (opcional)")}</summary>
      <label for="lpWords">${I.T("Write in any language. It goes with your brief for you and your teacher.", "Escribe en cualquier idioma. Va con tu informe, para ti y tu docente.")}</label>
      <textarea id="lpWords" rows="4" data-lp-words dir="auto">${play.now.words}</textarea>
    </details>
    <details class="lp-ownbox" data-lp-support="rehearsal" ${rehearsal.open ? raw("open") : ""}>
      <summary>${I.T("Practice saying it (optional)", "Practicar en voz alta (opcional)")}</summary>
      <p>${I.T("Your voice stays on this device and is gone when you leave the page. Nobody scores it.", "Tu voz se queda en este dispositivo y se borra al salir de la página. Nadie la califica.")}</p>
      <div class="lp-row">
        ${rehearsal.can ? html`<button type="button" class="lp-secondary" data-lp-record aria-pressed="${rehearsal.recording ? "true" : "false"}">${icon(rehearsal.recording ? "stop" : "mic")} ${rehearsal.recording ? I.T("Stop", "Parar") : I.T("Record", "Grabar")}</button>` : html`<p>${I.T("This browser cannot record. Say it to a partner.", "Este navegador no puede grabar. Díselo a una pareja.")}</p>`}
        ${rehearsal.takes.map((take, i) => html`<audio controls src="${take.url}" aria-label="${I.S(`Try ${i + 1}`, `Intento ${i + 1}`)}"></audio>`)}
      </div>
      ${rehearsal.denied ? html`<p role="status">${I.T("The microphone is off. You can finish the whole mission without it.", "El micrófono está apagado. Puedes terminar toda la misión sin él.")}</p>` : ""}
    </details>`;
}

function listenerHTML(I, play) {
  return choicesHTML(I, {
    name: "listener",
    legend: I.T("Who should hear it first?", "¿Quién debe escucharlo primero?"),
    items: SPEC.listeners.map((l) => ({ id: l.id, text: { en: `${l.name}, ${l.role.en}`, es: `${l.name}, ${l.role.es}` }, detail: l.cares })),
    value: play.now.listener,
    english: false,
    cls: "is-row",
  });
}

function sendHTML(I, play, round, label) {
  return html`${play.held ? heldHTML(I, SPEC, play) : ""}
    <div class="lp-send">
      <details class="lp-more"><summary>${I.T("See my message", "Ver mi mensaje")}</summary>${letterHTML(I, SPEC, play.now, { round })}</details>
      <button type="button" class="lp-primary" data-lp-send id="lpSend" aria-describedby="lpMissing">${label} ${icon("arrow-right")}</button>
      <p class="lp-missing" id="lpMissing" role="status">${missingText(I, missingParts(SPEC, play.now, round))}</p>
    </div>`;
}

function messageHTML(I, play, view) {
  const who = SPEC.listeners.find((l) => l.id === play.now.listener);
  const round = 1;
  return html`${stageHead(I, "Build your message", "Construye tu mensaje", I.T("Your plan and evidence are in the letter. Add your point and the reason that connects them.", "Tu plan y tu dato ya están en la carta. Agrega tu idea y la razón que los conecta."))}
    ${listenerHTML(I, play)}
    ${choicesHTML(I, { name: "claim", legend: I.T("What is your point?", "¿Cuál es tu idea?"), items: claimsFor(SPEC, round), value: play.now.claim })}
    ${play.now.claim ? choicesHTML(I, { name: "reason", legend: I.T("Why does your evidence matter?", "¿Por qué importa tu dato?"), items: SPEC.reasons, value: play.now.reason }) : ""}
    ${glossaryHTML(I, view.mission, view.tier === 1)}
    ${ownWordsHTML(I, play, view)}
    ${sendHTML(I, play, round, I.T(`Send to ${who.name}`, `Enviar a ${who.name}`))}
    <div class="lp-foot">${goBtn("hear", I.T("Change my evidence", "Cambiar mi dato"), false)}${goBtn("plan", I.T("Change my budget", "Cambiar mi presupuesto"), false)}</div>`;
}

function heardHTML(I, play) {
  const res = listen(SPEC, play.first);
  const who = SPEC.listeners.find((l) => l.id === play.first.listener);
  const reply = res.replies.find((r) => r.id === play.reply);
  return html`${stageHead(I, "Your message arrived", "Tu mensaje llegó")}
    ${replyHTML(I, SPEC, play.first, res)}
    ${choicesHTML(I, { name: "reply", legend: I.T(`What will you tell ${who.name}?`, `¿Qué le dirás a ${who.name}?`), hint: I.T("Each answer can be defended.", "Cada respuesta se puede defender."), items: res.replies, value: play.reply })}
    ${reply ? html`<p class="lp-ack" role="status"><strong>${who.name}:</strong> ${pair(I, reply.ack)}</p>` : ""}
    <div class="lp-foot"><button type="button" class="lp-primary" data-lp-update>${I.T("A new map just arrived", "Acaba de llegar un mapa nuevo")} ${icon("arrow-right")}</button></div>`;
}

function updateHTML(I, play, view) {
  const { decision } = play.now;
  const round = 2;
  return html`${stageHead(I, "New evidence: the three hottest blocks", "Dato nuevo: las tres cuadras más calurosas")}
    <p class="lp-bulletin">${pair(I, SPEC.update)}</p>
    ${evidenceHTML(I, play, round)}
    ${choicesHTML(I, {
      name: "decision",
      legend: I.T("What will you do with your plan?", "¿Qué harás con tu plan?"),
      hint: I.T("A strong answer can do either one.", "Una buena respuesta puede hacer cualquiera de las dos."),
      items: [
        { id: "revise", text: { en: "Revise it", es: "Revisarlo" }, detail: { en: "Move units or change who goes first", es: "Mover unidades o cambiar quién va primero" } },
        { id: "defend", text: { en: "Defend it", es: "Defenderlo" }, detail: { en: "Keep the units and say what you accept", es: "Mantener las unidades y decir qué aceptas" } },
      ],
      value: decision,
      english: false,
      cls: "is-row",
    })}
    ${
      decision === "revise"
        ? html`${budgetHTML(I, SPEC, play.now.plan, { first: play.first.plan })}
            <label class="lp-check"><input type="checkbox" id="lpTarget" data-lp-target ${play.now.target === "hot" ? raw("checked") : ""} /> <span>${pair(I, SPEC.targets[0].label)}</span></label>`
        : ""
    }
    ${
      decision
        ? html`${choicesHTML(I, { name: "why", legend: decision === "revise" ? I.T("Explain the change", "Explica el cambio") : I.T("Explain what you are keeping", "Explica lo que mantienes"), items: whysFor(SPEC, decision), value: play.now.why })}
            ${choicesHTML(I, { name: "claim", legend: I.T("Is this still your point?", "¿Sigue siendo tu idea?"), items: claimsFor(SPEC, round), value: play.now.claim })}
            ${choicesHTML(I, { name: "reason", legend: I.T("Is this still your reason?", "¿Sigue siendo tu razón?"), items: SPEC.reasons, value: play.now.reason })}
            ${ownWordsHTML(I, play, view)}
            ${sendHTML(I, play, round, I.T("Send my new brief", "Enviar mi nuevo informe"))}`
        : ""
    }`;
}

const SUPPORT_NAME = {
  brief: ["Short version of the resident's message", "Versión corta del mensaje de la residente"],
  preset: ["Started from a proposal", "Empezó con una propuesta"],
  words: ["Word help", "Ayuda con palabras"],
  rehearsal: ["Practiced out loud", "Practicó en voz alta"],
  audio: ["Read-aloud", "Lectura en voz alta"],
  spanish: ["Spanish beside the English", "Español junto al inglés"],
};

/** The finished brief as rows of text: the page, the printout and the saved file all use this. */
export function supportsUsed(I, play) {
  const names = play.supports.filter((s) => SUPPORT_NAME[s]).map((s) => I.S(...SUPPORT_NAME[s]));
  return [I.S("Sentence choices", "Oraciones para elegir"), ...names];
}

function briefHTML(I, play, view) {
  const res = reactionTo(SPEC, play);
  const transfer = view.transfer;
  return html`${stageHead(I, "What your words changed", "Lo que cambiaron tus palabras")}
    ${replyHTML(I, SPEC, play.second, res, { round: 2 })}
    <div class="lp-toggle no-print" role="group" aria-label="${I.S("When", "Cuándo")}">
      <button type="button" data-lp-later="0" aria-pressed="${view.later ? "false" : "true"}">${I.T("This July", "Este julio")}</button>
      <button type="button" data-lp-later="1" aria-pressed="${view.later ? "true" : "false"}">${I.T("In five years", "En cinco años")}</button>
    </div>
    ${view.later ? html`<p class="lp-note">${I.T("Trees have grown. Sites and shuttles were paid for one summer, so they are gone unless the city pays again.", "Los árboles crecieron. Los centros y los autobuses se pagaron por un verano, así que ya no están si la ciudad no vuelve a pagar.")}</p>` : ""}
    ${compareHTML(I, SPEC, play.first, play.second, { equity: true, later: view.later, animate: view.animate })}
    <section class="lp-doc" aria-labelledby="lpDoc">
      <h3 id="lpDoc">${I.T("My council brief", "Mi informe para el consejo")}</h3>
      <div class="lp-two">
        ${letterHTML(I, SPEC, play.first, { title: I.T("First brief", "Primer informe") })}
        ${letterHTML(I, SPEC, play.second, { round: 2, title: I.T("After the new map", "Después del mapa nuevo") })}
      </div>
      <p class="lp-used"><strong>${I.T("Supports I used:", "Apoyos que usé:")}</strong> ${supportsUsed(I, play).join(", ")}.</p>
      <label for="lpReflect"><strong>${pair(I, SPEC.reflect)}</strong></label>
      <textarea id="lpReflect" rows="3" data-lp-reflect dir="auto">${play.reflection}</textarea>
      <p class="lp-note">${I.T("This is practice. It gives no score and says nothing about your English level. All figures are fictional teaching data.", "Esto es práctica. No da puntaje ni dice nada sobre tu nivel de inglés. Todas las cifras son datos ficticios para aprender.")}</p>
      <div class="lp-row no-print">
        <button type="button" class="lp-primary" data-lp-export>${icon("download")} ${I.T("Save a copy", "Guardar una copia")}</button>
        <button type="button" class="lp-secondary" data-lp-print>${icon("print")} ${I.T("Print", "Imprimir")}</button>
        <button type="button" class="lp-secondary" data-lp-undo>${icon("replay")} ${I.T("Undo and decide again", "Deshacer y decidir otra vez")}</button>
        <a class="lp-secondary" href="${BASE}/future-language?grades=6-8&amp;tab=passport">${I.T("Open my Passport", "Abrir mi Pasaporte")}</a>
      </div>
    </section>
    <section class="lp-transfer no-print" aria-labelledby="lpTransfer">
      <h3 id="lpTransfer" tabindex="-1">${I.T("Try the same move somewhere new (optional)", "Prueba lo mismo en otra situación (opcional)")}</h3>
      ${
        transfer
          ? html`<p>${pair(I, LIBRARY_HOURS.scene)}</p>
              ${shortLoopHTML(I, LIBRARY_HOURS, transfer, {
                after: html`<div class="lp-send">${letterHTML(I, LIBRARY_HOURS, transfer.second || transfer.now, { round: 2, title: I.T("What you sent", "Lo que enviaste") })}<p class="lp-note">${I.T("You did this one without word help. It is in your Passport too.", "Hiciste esta sin ayuda de palabras. También está en tu Pasaporte.")}</p></div>`,
              })}`
          : html`<p>${I.T("A school library, different evidence, one listener. About 5 minutes.", "Una biblioteca escolar, otros datos, una persona que escucha. Unos 5 minutos.")}</p>
              <button type="button" class="lp-secondary" data-lp-transfer>${I.T("Start", "Empezar")} ${icon("arrow-right")}</button>`
      }
    </section>`;
}

/** The whole mission. `view`: { mission, tier, transfer, later, animate, rehearsal, legacy }. */
export function councilMissionHTML(I, play, view) {
  const stage = play.stage;
  const work = { hear: hearHTML, plan: planHTML, message: messageHTML, heard: heardHTML, update: updateHTML, brief: briefHTML }[stage](I, play, view);
  const shown = stage === "heard" ? play.first : play.now;
  const equity = stage === "update";
  const chosen = factsFor(SPEC, 1).find((f) => f.id === (play.first || play.now).fact);
  const link = (tab, en, es) =>
    html`<a href="${BASE}/future-language/council/${view.mission.id}?grades=6-8&amp;tab=${tab}">${I.T(en, es)}</a>`;
  return html`<article class="lp-mission is-${stage}" aria-labelledby="lpTitle">
    <header class="lp-top">
      <p class="lp-kicker">${I.T("Council mission, grades 6–8, about 25 minutes", "Misión del consejo, grados 6 a 8, unos 25 minutos")}</p>
      <h1 class="lp-title" id="lpTitle" tabindex="-1">${pair(I, view.mission.title)}</h1>
      ${stage === "hear" ? openingArtHTML(I, view.mission.id) : ""}
    </header>
    ${railHTML(I, play)}
    ${stage === "brief" ? "" : html`<button type="button" class="lp-peek no-print" data-lp-jump="lpEvidence">${icon("worlds")} ${I.T("See the map and evidence", "Ver el mapa y los datos")}</button>`}
    <div class="lp-grid">
      <section class="lp-work" aria-labelledby="lpStage">
        ${work}
      </section>
      ${
        stage === "brief"
          ? ""
          : html`<aside class="lp-side" id="lpEvidence" tabindex="-1" aria-label="${I.S("Map and evidence", "Mapa y datos")}">
              ${
                stage === "update"
                  ? html`<div class="lp-two is-stack">
                      ${mapHTML(I, SPEC, play.first, { id: "first", title: I.T("First plan", "Primer plan"), equity })}
                      ${mapHTML(I, SPEC, play.now, { first: play.first, id: "now", title: I.T("New plan", "Plan nuevo"), equity, animate: view.animate, changed: compare(SPEC, play.first, play.now).features })}
                    </div>`
                  : mapHTML(I, SPEC, shown, { id: "now", title: stage === "heard" ? I.T("What your plan does this July", "Lo que hace tu plan este julio") : I.T("Port Linden this July", "Port Linden este julio"), animate: view.animate })
              }
              ${stage === "hear" || !chosen ? "" : html`<p class="lp-chosen"><strong>${stage === "update" ? I.T("Your first evidence", "Tu primer dato") : I.T("Your evidence", "Tu dato")}</strong> ${I.TARGET(chosen.text.en, chosen.text.es)}</p>`}
              ${stage === "hear" ? "" : html`<details class="lp-reopen"><summary>${I.T("Open both sources again", "Abrir las dos fuentes otra vez")}</summary><div class="lp-sources">${sources(1).map((s) => sourceHTML(I, s))}</div></details>`}
              <p class="lp-note">${I.T("Port Linden and all its figures are fictional teaching data.", "Port Linden y todas sus cifras son datos ficticios para aprender.")}</p>
              <button type="button" class="lp-quiet lp-back-up" data-lp-jump="lpStage">${I.T("Back to my move", "Volver a mi paso")}</button>
            </aside>`
      }
    </div>
    ${view.legacy ? html`<details class="lp-legacy"><summary>${I.T("What I wrote here before", "Lo que escribí aquí antes")}</summary><blockquote dir="auto">${view.legacy}</blockquote></details>` : ""}
    <footer class="lp-bottom no-print">
      <button type="button" class="lp-quiet" data-lp-restart>${icon("retry")} ${I.T("Start the mission over", "Empezar la misión de nuevo")}</button>
      <p>${link("debrief", "Teacher page", "Página docente")} ${link("family", "Family page", "Página para familias")}</p>
    </footer>
  </article>`;
}
