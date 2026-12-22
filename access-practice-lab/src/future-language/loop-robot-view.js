// Robot Repair Lab on the page: read two readouts, send ordered steps, watch what Bolt really does, then replace the vague
// step with a particular action and a reason. Drawn from the saved play; nothing is decided here (rules: loop-engine.js).

import { openingArtHTML } from "./mission-art.js";
import { BASE, html, icon, raw } from "../util.js";
import {
  compare,
  factsFor,
  listen,
  missingParts,
  reactionTo,
  roundOf,
  runSteps,
  whysFor,
  worldFor,
} from "./loop-engine.js";
import { choicesHTML, heldHTML, missingText, replyHTML } from "./loop-parts.js";
import { ROBOT_LAB as SPEC } from "./loop-robot.js";
import { rehearsalHTML, runTableHTML, seqLetterHTML, stepsEditorHTML } from "./loop-seq-parts.js";
import { robotSVG } from "./loop-seq-scenes.js";

const pair = (I, t) => I.T(t.en, t.es);
const plain = (I, t) => I.S(t.en, t.es);

export const ROBOT_STAGES = [
  ["hear", "Read", "Lee"],
  ["message", "Send steps", "Envía pasos"],
  ["heard", "Watch Bolt", "Mira a Bolt"],
  ["update", "New evidence", "Dato nuevo"],
  ["brief", "Your brief", "Tu informe"],
];
export const robotOpenStages = (play) =>
  play.second ? ["heard", "brief"] : play.first ? ["heard", "update"] : ["hear", "message"];

const boltScene = (I, msg, { id, animate, first = null }) => {
  const text = worldFor(SPEC, msg, first)
    .map((f) => plain(I, f.text))
    .join(" ");
  return robotSVG(runSteps(SPEC, msg.steps).end, {
    id,
    animate,
    alt: `${I.S("Bolt's workshop.", "El taller de Bolt.")} ${text}`,
  });
};

const railHTML = (I, play) =>
  html`<nav class="lp-rail no-print" aria-label="${I.S("Mission stages", "Etapas de la misión")}">
    <ol>
      ${ROBOT_STAGES.map(
        ([s, en, es], i) =>
          html`<li>
            <button
              type="button"
              data-lp-go="${s}"
              ${play.stage === s ? raw('aria-current="step"') : ""}
              ${robotOpenStages(play).includes(s) ? "" : raw("disabled")}
            >
              <b aria-hidden="true">${i + 1}</b><span>${I.T(en, es)}</span>
            </button>
          </li>`,
      )}
    </ol>
  </nav>`;

const stageHead = (I, en, es, lead = "") =>
  html`<header class="lp-head">
    <h2 id="lpStage" tabindex="-1">${I.T(en, es)}</h2>
    ${lead ? html`<p>${lead}</p>` : ""}
  </header>`;

function readoutsHTML(I) {
  const [today, friday] = SPEC.sources;
  const differs = (i) => today.readings[i][1].en !== friday.readings[i][1].en;
  return html`<div class="lp-two lp-readouts">
    ${[today, friday].map(
      (src) =>
        html`<section class="lp-source" aria-label="${plain(I, src.name)}">
          <p class="lp-source-name">
            <strong>${pair(I, src.name)}</strong> <span>${pair(I, src.by)}</span>
          </p>
          <table class="lp-readout">
            <caption class="lp-sr-only">
              ${pair(I, src.name)}
            </caption>
            <tbody>
              ${src.readings.map(
                ([label, value], i) =>
                  html`<tr class="${differs(i) ? "is-changed" : ""}">
                    <th scope="row">${pair(I, label)}</th>
                    <td>
                      ${pair(I, value)}${differs(i) ? html` <em>${I.T("Different", "Distinto")}</em>` : ""}
                    </td>
                  </tr>`,
              )}
            </tbody>
          </table>
        </section>`,
    )}
  </div>`;
}

const factItems = (round) =>
  factsFor(SPEC, round).map((f) => ({
    ...f,
    detail: SPEC.sources.find((s) => s.id === f.source)?.name,
  }));

function buildHTML(I, play, view) {
  const round = roundOf(play);
  const msg = play.now;
  const missing = missingParts(SPEC, msg, round);
  const keeping = msg.decision === "defend";
  const whys = round === 2 ? whysFor(SPEC, msg.decision || "revise") : [];
  return html` ${
      round === 2
        ? html`<div
            class="lp-toggle no-print"
            role="group"
            aria-label="${I.S("Revise or defend", "Revisar o defender")}"
          >
            <button
              type="button"
              data-lp-again="revise"
              aria-pressed="${keeping ? "false" : "true"}"
            >
              ${I.T("Change my steps", "Cambiar mis pasos")}
            </button>
            <button
              type="button"
              data-lp-again="defend"
              aria-pressed="${keeping ? "true" : "false"}"
            >
              ${I.T("Keep my steps", "Mantener mis pasos")}
            </button>
          </div>`
        : html`${choicesHTML(I, { name: "claim", legend: html`<b>1</b> ${I.T("What do you think is wrong?", "¿Qué crees que está mal?")}`, items: SPEC.claims, value: msg.claim })}`
    }
    ${round === 1 && !msg.claim ? "" : choicesHTML(I, { name: "fact", legend: html`<b>${round === 1 ? 2 : 1}</b> ${round === 1 ? I.T("Which reading backs up your idea?", "¿Qué lectura apoya tu idea?") : I.T("Which new evidence helps you decide?", "¿Qué dato nuevo te ayuda a decidir?")}`, items: factItems(round), value: msg.fact })}
    ${round === 1 && msg.fact ? choicesHTML(I, { name: "reason", legend: html`<b>3</b> ${I.T("Why does that reading matter?", "¿Por qué importa esa lectura?")}`, items: SPEC.reasons, value: msg.reason }) : ""}
    ${round === 1 && !msg.reason ? "" : html`<section class="lp-choices">
      <h3>
        <b>${round === 1 ? 4 : 2}</b>
        ${keeping ? I.T("Your steps stay the same", "Tus pasos quedan igual") : I.T("Tell Bolt what to do, in order", "Dile a Bolt qué hacer, en orden")}
      </h3>
      ${stepsEditorHTML(I, SPEC, msg.steps, { locked: keeping })}
    </section>`}
    ${round === 2 ? choicesHTML(I, { name: "why", legend: html`<b>3</b> ${keeping ? I.T("Why do you keep them?", "¿Por qué los mantienes?") : I.T("Which action did you choose, and why?", "¿Qué acción elegiste y por qué?")}`, items: whys, value: msg.why }) : ""}
    ${play.held ? heldHTML(I, SPEC, play) : ""}
    <div class="lp-send">
      <details class="lp-more">
        <summary>${I.T("See my message or add my own words", "Ver mi mensaje o añadir mis palabras")}</summary>
        ${seqLetterHTML(I, SPEC, msg, { round })}
        <label for="lpWords" class="lp-wordslabel">${I.T("In my own words (optional)", "Con mis palabras (opcional)")}</label>
        <textarea id="lpWords" rows="2" data-lp-words dir="auto">${msg.words}</textarea>
        <p class="lp-hint">${I.T("The page saves your words with your brief. It never reads them.", "La página guarda tus palabras con tu informe. Nunca las lee.")}</p>
        ${rehearsalHTML(I, view.rehearsal)}
      </details>
      <button
        type="button"
        class="lp-primary"
        data-lp-send
        id="lpSend"
        aria-describedby="lpMissing"
      >
        ${round === 1 ? I.T("Send to Dr. Okafor", "Enviar a la Dra. Okafor") : I.T("Send it again", "Enviar otra vez")}
        ${icon("arrow-right")}
      </button>
      <p class="lp-missing" id="lpMissing" role="status">${missingText(I, missing)}</p>
    </div>`;
}

function watchHTML(I, play) {
  const res = reactionTo(SPEC, play);
  return html`${stageHead(I, "What Bolt really did", "Lo que Bolt hizo de verdad", I.T("Bolt follows your steps in order, exactly as written.", "Bolt sigue tus pasos en orden, tal como están escritos."))}
    ${runTableHTML(I, SPEC, play.first.steps, { id: "lpRun1" })}
    ${replyHTML(I, SPEC, play.first, res, { heading: "lpReply" })}
    <div class="lp-next">
      <p>${I.T("What will you do?", "¿Qué vas a hacer?")}</p>
      <button type="button" class="lp-primary" data-lp-update>
        ${I.T("See the new evidence", "Ver el dato nuevo")} ${icon("arrow-right")}
      </button>
    </div>`;
}

function updateHTML(I, play, view) {
  return html`${stageHead(I, "New evidence", "Dato nuevo", pair(I, SPEC.update))}
    ${buildHTML(I, play, view)}`;
}

function briefHTML(I, play) {
  const res = reactionTo(SPEC, play);
  const diff = compare(SPEC, play.first, play.second);
  const changed = diff.features.filter((f) => f.changed);
  return html`${stageHead(I, "What your steps changed", "Lo que cambiaron tus pasos")}
    ${replyHTML(I, SPEC, play.second, res, { round: 2, heading: "lpReply" })}
    <section class="lp-compare" aria-labelledby="lpCompare">
      <h3 id="lpCompare">${I.T("First steps and new steps", "Primeros pasos y pasos nuevos")}</h3>
      <div class="lp-two">
        <figure>
          ${boltScene(I, play.first, { id: "before" })}
          <figcaption>${I.T("First steps", "Primeros pasos")}</figcaption>
        </figure>
        <figure>
          ${boltScene(I, play.second, { id: "after", animate: true })}
          <figcaption>${I.T("New steps", "Pasos nuevos")}</figcaption>
        </figure>
      </div>
      <details class="lp-more">
        <summary>${I.T("See each step Bolt did", "Ver cada paso de Bolt")}</summary>
        <div class="lp-two">
          ${runTableHTML(I, SPEC, play.first.steps, { id: "lpRunA", title: I.T("First run", "Primera ejecución") })}${runTableHTML(I, SPEC, play.second.steps, { id: "lpRunB", title: I.T("New run", "Nueva ejecución") })}
        </div>
      </details>
      <div class="lp-changes">
        <h4>
          ${changed.length ? I.T("What changed, and why", "Qué cambió y por qué") : I.T("Bolt does the same thing", "Bolt hace lo mismo")}
        </h4>
        ${
          changed.length
            ? html`<ul>
                ${changed.map((f) => html`<li><strong>${pair(I, f.label)}</strong><span class="lp-from">${I.T("Before:", "Antes:")} ${pair(I, f.was)}</span><span class="lp-now">${I.T("Now:", "Ahora:")} ${pair(I, f.text)}</span></li>`)}
              </ul>`
            : html`<p>
                ${I.T("You kept your steps, so Bolt does what it did the first time.", "Mantuviste tus pasos, así que Bolt hace lo mismo que la primera vez.")}
              </p>`
        }
      </div>
    </section>
    <section class="lp-doc" aria-labelledby="lpDoc">
      <h3 id="lpDoc">${I.T("My repair brief", "Mi informe de reparación")}</h3>
      <details class="lp-more">
        <summary>${I.T("Read both briefs", "Leer los dos informes")}</summary>
        <div class="lp-two">
          ${seqLetterHTML(I, SPEC, play.first, { title: I.T("First brief", "Primer informe") })}${seqLetterHTML(I, SPEC, play.second, { round: 2, title: I.T("After the new evidence", "Con el dato nuevo") })}
        </div>
      </details>
      <label for="lpReflect"><strong>${pair(I, SPEC.reflect)}</strong></label>
      <textarea id="lpReflect" rows="3" data-lp-reflect dir="auto">${play.reflection}</textarea>
      <p class="lp-note">
        ${I.T("This is practice. It gives no score and says nothing about your English level. The readings are made-up teaching data.", "Esto es práctica. No da puntaje ni dice nada sobre tu nivel de inglés. Las lecturas son datos inventados para aprender.")}
      </p>
      <div class="lp-row no-print">
        <button type="button" class="lp-primary" data-lp-export>
          ${icon("download")} ${I.T("Save a copy", "Guardar una copia")}
        </button>
        <button type="button" class="lp-secondary" data-lp-print>
          ${icon("print")} ${I.T("Print", "Imprimir")}
        </button>
        <button type="button" class="lp-secondary" data-lp-undo>
          ${icon("replay")} ${I.T("Undo and decide again", "Deshacer y decidir otra vez")}
        </button>
        <a class="lp-secondary" href="${BASE}/future-language?grades=3-5&amp;tab=passport"
          >${I.T("Open my Passport", "Abrir mi Pasaporte")}</a
        >
      </div>
    </section>`;
}

/** The whole mission. `view`: { mission, animate, rehearsal, legacy, pageLinks }. */
export function robotMissionHTML(I, play, view) {
  const stage = play.stage;
  const work = {
    hear: () =>
      html`${stageHead(I, "Read and compare two readouts", "Lee y compara dos informes", pair(I, SPEC.scene))}${readoutsHTML(I)}
        <p class="lp-hint">
          ${I.T("Look for the reading marked Different.", "Busca la lectura marcada como Distinto.")}
        </p>
        <button type="button" class="lp-primary" data-lp-go="message">
          ${I.T("Tell Bolt what to do", "Dile a Bolt qué hacer")} ${icon("arrow-right")}
        </button>`,
    message: () =>
      html`${stageHead(I, "Send ordered steps", "Envía pasos en orden")}${buildHTML(I, play, view)}`,
    heard: () => watchHTML(I, play),
    update: () => updateHTML(I, play, view),
    brief: () => briefHTML(I, play),
  }[stage]();
  const shown = stage === "heard" ? play.first : stage === "update" ? play.first : play.now;
  const side =
    stage === "brief"
      ? ""
      : html`<aside
          class="lp-side"
          id="lpEvidence"
          tabindex="-1"
          aria-label="${I.S("Bolt and the readouts", "Bolt y los informes")}"
        >
          <figure>
            ${boltScene(I, stage === "message" || stage === "hear" ? { ...play.now, steps: [] } : shown, { id: "now", animate: view.animate })}
            <figcaption>
              ${stage === "heard" || stage === "update" ? I.T("Bolt after your steps", "Bolt después de tus pasos") : I.T("Bolt before any repair", "Bolt antes de cualquier reparación")}
            </figcaption>
          </figure>
          ${
            stage === "hear"
              ? ""
              : html`<details class="lp-reopen">
                  <summary>
                    ${I.T("Open both readouts again", "Abrir los dos informes otra vez")}
                  </summary>
                  ${readoutsHTML(I)}
                </details>`
          }
          <p class="lp-note">
            ${I.T("Bolt and its readings are made-up teaching data.", "Bolt y sus lecturas son datos inventados para aprender.")}
          </p>
        </aside>`;
  return html`<article class="lp-mission is-${stage} is-seq" aria-labelledby="lpTitle">
    <header class="lp-top">
      <p class="lp-kicker">
        ${I.T("Robot lab, grades 3–5, about 15 minutes", "Laboratorio de robots, grados 3 a 5, unos 15 minutos")}
      </p>
      <h1 class="lp-title" id="lpTitle" tabindex="-1">${pair(I, view.mission.title)}</h1>
      ${stage === "hear" ? openingArtHTML(I, view.mission.id) : ""}
    </header>
    ${railHTML(I, play)}
    ${stage === "brief" ? "" : html`<button type="button" class="lp-peek no-print" data-lp-jump="lpEvidence">${icon("worlds")} ${I.T("See Bolt and the readouts", "Ver a Bolt y los informes")}</button>`}
    <div class="lp-grid">
      <section class="lp-work" aria-labelledby="lpStage">${work}</section>
      ${side}
    </div>
    ${
      view.legacy
        ? html`<details class="lp-legacy">
            <summary>${I.T("What I wrote here before", "Lo que escribí aquí antes")}</summary>
            <blockquote dir="auto">${view.legacy}</blockquote>
          </details>`
        : ""
    }
    <footer class="lp-bottom no-print">
      <button type="button" class="lp-quiet" data-lp-restart>
        ${icon("retry")} ${I.T("Start the mission over", "Empezar la misión de nuevo")}
      </button>
      <p>${view.pageLinks(I)}</p>
    </footer>
  </article>`;
}

