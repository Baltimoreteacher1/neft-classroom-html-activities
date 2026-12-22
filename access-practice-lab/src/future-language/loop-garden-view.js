// The garden mission on the page (Kindergarten and Grade 1): pictures and words only. A child hears a character's need,
// picks a picture clue, then the words for the spot and the way in, and the garden does what the words say. A second
// character with a different need lets the child try a more precise message. Nothing needs typing or a microphone.

import { openingArtHTML } from "./mission-art.js";
import { BASE, html, icon, raw } from "../util.js";
import {
  claimsFor,
  factsFor,
  listen,
  missingParts,
  reactionTo,
  readValues,
  roundOf,
  whysFor,
  worldFor,
} from "./loop-engine.js";
import { GARDEN as SPEC } from "./loop-garden.js";
import { picChoicesHTML, rehearsalHTML } from "./loop-seq-parts.js";
import { GARDEN_FACE, gardenSVG } from "./loop-seq-scenes.js";

const pair = (I, t) => I.T(t.en, t.es);
const plain = (I, t) => I.S(t.en, t.es);
const speakBtn = (I, text, en = "Hear it", es = "Escúchalo") =>
  html`<button type="button" class="lp-quiet lp-hear" data-lp-say="${text}">
    ${icon("volume")} ${I.T(en, es)}
  </button>`;
const face = (id) =>
  raw(
    `<svg class="lp-face" viewBox="0 0 72 72" aria-hidden="true" focusable="false"><circle cx="36" cy="36" r="35" fill="#dff1ee"/>${GARDEN_FACE[id]}</svg>`,
  );

/** The state the picture needs, read from the same values the rules read. */
function sceneValues(msg, first, visitor) {
  const env = readValues(SPEC, msg, first);
  return {
    sunny: msg.claim ? env.insun : null,
    way: env.ramp ? "ramp" : env.steps ? "steps" : "grass",
    visitor,
    rolls: Boolean(env.ramp),
  };
}
function gardenScene(
  I,
  msg,
  { first = null, visitor = "pepita", id = "garden", animate = false } = {},
) {
  const alt = worldFor(SPEC, { ...msg, listener: visitor }, first)
    .map((f) => plain(I, f.text))
    .join(" ");
  return gardenSVG(sceneValues(msg, first, visitor), {
    id,
    animate,
    alt: `${I.S("The school garden.", "El jardín de la escuela.")} ${alt}`,
  });
}

/** What a child said, as a sentence: the spot, then the way in. */
const said = (I, msg) => {
  const way = SPEC.budget.levers.find((l) => msg.plan[l.id]);
  const claim = SPEC.claims.find((c) => c.id === msg.claim);
  return I.TARGET(`${claim.text.en} ${way.label.en}.`, `${claim.text.es} ${way.label.es}.`);
};

const speech = (I, who) =>
  html`<section
    class="lp-voice"
    aria-label="${I.S(`Message from ${who.name}`, `Mensaje de ${who.name}`)}"
  >
    ${face(who.id)}
    <div>
      <p class="lp-by"><strong>${who.name}</strong>, ${pair(I, who.role)}</p>
      <blockquote>${I.TARGET(SPEC.need[who.id].en, SPEC.need[who.id].es)}</blockquote>
      ${speakBtn(I, SPEC.need[who.id].en)}
    </div>
  </section>`;

function directionHTML(I, play, view) {
  const round = roundOf(play);
  const msg = play.now;
  const keeping = msg.decision === "defend";
  const missing = missingParts(SPEC, msg, round);
  const ways = SPEC.budget.levers.map((l) => ({ id: l.id, pic: l.pic, label: l.label }));
  const paid = SPEC.budget.levers.find((l) => msg.plan[l.id])?.id || "";
  const n = (k) => (round === 1 ? k : k - 1);
  const claimText = claimsFor(SPEC, 2).find((c) => c.id === msg.claim)?.text.en;
  const wayLabel = paid && SPEC.budget.levers.find((l) => l.id === paid).label.en;
  const saying = [claimText, wayLabel && `${wayLabel}.`].filter(Boolean).join(" ");
  return html` ${
      round === 2
        ? html`<div
            class="lp-toggle no-print"
            role="group"
            aria-label="${I.S("Change or keep", "Cambiar o mantener")}"
          >
            <button
              type="button"
              data-lp-again="revise"
              aria-pressed="${keeping ? "false" : "true"}"
            >
              ${I.T("Change my message", "Cambiar mi mensaje")}
            </button>
            <button
              type="button"
              data-lp-again="defend"
              aria-pressed="${keeping ? "true" : "false"}"
            >
              ${I.T("Keep my message", "Mantener mi mensaje")}
            </button>
          </div>`
        : ""
    }
    ${picChoicesHTML(I, { name: "fact", legend: html`<b>${n(2)}</b> ${I.T("Pick a picture clue", "Elige un dibujo pista")}`, items: factsFor(SPEC, round).map((f) => ({ id: f.id, pic: f.pic, text: f.text })), value: msg.fact })}
    ${keeping ? "" : picChoicesHTML(I, { name: "claim", legend: html`<b>${n(3)}</b> ${I.T("Say where the seed goes", "Di dónde va la semilla")}`, items: claimsFor(SPEC, round).filter((c) => round === 2 || !c.round), value: msg.claim })}
    ${keeping ? "" : picChoicesHTML(I, { name: "lever", legend: html`<b>${n(4)}</b> ${I.T("Pick the way in", "Elige el camino")}`, items: ways, value: paid })}
    ${round === 2 ? picChoicesHTML(I, { name: "why", legend: html`<b>${n(5)}</b> ${I.T("Say why", "Di por qué")}`, items: whysFor(SPEC, msg.decision || "revise").map((w) => ({ ...w, pic: w.id.endsWith("sun") ? "sun" : w.id.endsWith("try") ? "bee" : "ramp" })), value: msg.why }) : ""}
    ${
      play.held
        ? html`<section class="lp-reply is-held" aria-labelledby="lpHeld">
            ${face(msg.listener)}
            <div>
              <h3 id="lpHeld" tabindex="-1">${I.T("Not yet", "Todavía no")}</h3>
              <p class="lp-say">${pair(I, SPEC.holds[play.held])}</p>
            </div>
          </section>`
        : ""
    }
    <div class="lp-send">
      <p class="lp-saying" aria-live="polite">
        <strong>${I.T("My message:", "Mi mensaje:")}</strong>
        ${saying || I.T("Pick pictures to build it.", "Elige dibujos para armarlo.")}
      </p>
      ${saying ? speakBtn(I, saying, "Hear my message", "Escuchar mi mensaje") : ""}
      ${rehearsalHTML(I, view.rehearsal)}
      <button
        type="button"
        class="lp-primary"
        data-lp-send
        id="lpSend"
        aria-describedby="lpMissing"
      >
        ${I.T(`Tell ${SPEC.listeners.find((l) => l.id === msg.listener).name}`, `Decirle a ${SPEC.listeners.find((l) => l.id === msg.listener).name}`)}
        ${icon("arrow-right")}
      </button>
      <p class="lp-missing" id="lpMissing" role="status">
        ${missing.length ? I.T("Before you tell: pick a picture for each part.", "Antes de decir: elige un dibujo para cada parte.") : ""}
      </p>
    </div>`;
}

function replyHTML(I, msg, res, round) {
  const who = SPEC.listeners.find((l) => l.id === msg.listener);
  const spoken = [res.point?.en, res.heard.en, res.ask.en].filter(Boolean).join(" ");
  return html`<section class="lp-reply" aria-labelledby="lpReply">
    ${face(who.id)}
    <div>
      <h3 id="lpReply" tabindex="-1">
        ${I.T(`${who.name} follows your words`, `${who.name} sigue tus palabras`)}
      </h3>
      <p class="lp-say">${res.point ? html`${pair(I, res.point)} ` : ""}${pair(I, res.heard)}</p>
      <p class="lp-ask">
        <strong>${round === 1 ? I.T("Next", "Sigue") : I.T("Think", "Piensa")}</strong>
        ${pair(I, res.ask)}
      </p>
      <details class="lp-why">
        <summary>${I.T("Why did that happen?", "¿Por qué pasó eso?")}</summary>
        <p>${pair(I, res.because)}</p>
        <p class="lp-note">
          ${I.T("This character is written in advance. It is not a live AI, and it does not read your voice.", "Este personaje está escrito de antemano. No es una IA en vivo y no escucha tu voz.")}
        </p>
      </details>
      ${speakBtn(I, spoken, "Hear it", "Escúchalo")}
    </div>
  </section>`;
}

/** The whole mission. `view`: { mission, animate, rehearsal, pageLinks, legacy }. */
export function gardenMissionHTML(I, play, view) {
  const stage = play.second
    ? "done"
    : !play.first
      ? "build"
      : play.stage === "update"
        ? "again"
        : "reply";
  const res = reactionTo(SPEC, play);
  const sent = play.second || play.first;
  const roundTwo = stage === "again" || stage === "done";
  const sceneMsg = { build: play.now, reply: play.first, done: play.second, again: play.first }[
    stage
  ];
  const sceneWho = roundTwo ? "mateo" : "pepita";
  const work = {
    build: () =>
      html`<h2 id="lpStage" tabindex="-1" class="lp-sr-only">${I.T("Tell Pepita", "Dile a Pepita")}</h2>
        ${speech(I, SPEC.listeners[0])}${directionHTML(I, play, view)}`,
    reply: () =>
      html`${replyHTML(I, sent, res, 1)}
        <div class="lp-next">
          <button type="button" class="lp-primary" data-lp-update>
            ${I.T("Mateo is here", "Llegó Mateo")} ${icon("arrow-right")}
          </button>
        </div>`,
    again: () =>
      html`<h2 id="lpStage" tabindex="-1" class="lp-again">
          ${I.T("Try a more exact message", "Prueba un mensaje más exacto")}
        </h2>
        ${speech(I, SPEC.listeners[1])}${directionHTML(I, play, view)}`,
    done: () =>
      html`${replyHTML(I, sent, res, 2)}
        <section class="lp-doc lp-finish">
          <h2 id="lpStage" tabindex="-1">
            ${I.T("You told two friends what to do.", "Les dijiste a dos amigos qué hacer.")}
          </h2>
          <div class="lp-two">
            <section aria-label="${I.S("First message", "Primer mensaje")}">
              <h3>${I.T("To Pepita", "Para Pepita")}</h3><p>${said(I, play.first)}</p>
            </section>
            <section aria-label="${I.S("Second message", "Segundo mensaje")}">
              <h3>${I.T("To Mateo", "Para Mateo")}</h3><p>${said(I, play.second)}</p>
            </section>
          </div>
          <p class="lp-note">
            ${I.T("This is practice. It gives no score.", "Esto es práctica. No da puntaje.")}
          </p>
          <div class="lp-row no-print">
            <button type="button" class="lp-primary" data-lp-undo>
              ${icon("replay")} ${I.T("Try a different message", "Probar otro mensaje")}
            </button>
            <button type="button" class="lp-secondary" data-lp-restart>
              ${icon("retry")} ${I.T("Play again", "Jugar otra vez")}
            </button>
            <a class="lp-secondary" href="${BASE}/future-language?grades=${view.band}"
              >${I.T("More missions", "Más misiones")}</a
            >
          </div>
        </section>`,
  }[stage]();
  return html`<article class="lp-mission is-${stage} is-seq is-garden" aria-labelledby="lpTitle">
    <header class="lp-top">
      <p class="lp-kicker">
        ${I.T("Garden mission, about 4 minutes", "Misión del jardín, unos 4 minutos")}
      </p>
      <h1 class="lp-title" id="lpTitle" tabindex="-1">${pair(I, view.mission.title)}</h1>
      ${stage === "build" ? openingArtHTML(I, view.mission.id) : ""}
    </header>
    <div class="lp-grid">
      <aside class="lp-side" id="lpEvidence" aria-label="${I.S("The garden", "El jardín")}">
        <figure>
          ${gardenScene(I, sceneMsg, { first: stage === "done" ? play.first : null, visitor: sceneWho, animate: view.animate, id: "garden" })}
          <figcaption>
            ${stage === "build" ? I.T("The garden is waiting for your words.", "El jardín espera tus palabras.") : pair(I, worldFor(SPEC, { ...sceneMsg, listener: sceneWho }, stage === "done" ? play.first : null).find((f) => f.id === "friend").text)}
          </figcaption>
        </figure>
      </aside>
      <section class="lp-work" aria-label="${I.S("Your move", "Tu turno")}">${work}</section>
    </div>
    ${
      view.legacy
        ? html`<details class="lp-legacy">
            <summary>${I.T("What I did here before", "Lo que hice aquí antes")}</summary>
            <blockquote dir="auto">${view.legacy}</blockquote>
          </details>`
        : ""
    }
    <footer class="lp-bottom no-print">
      <button type="button" class="lp-quiet" data-lp-restart>
        ${icon("retry")} ${I.T("Start over", "Empezar de nuevo")}
      </button>
      <p>${view.pageLinks(I)}</p>
    </footer>
  </article>`;
}

