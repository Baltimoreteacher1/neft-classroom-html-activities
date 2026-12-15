// A short listen-loop on one screen: choose, send, hear what was understood, then change it or keep it.
// Used by the 90-second mission (views/future-quick.js) and by the council's transfer task.

import { html, icon } from "../util.js";
import { factsFor, missingParts, reactionTo, roundOf, whysFor } from "./loop-engine.js";
import { choicesHTML, compareHTML, heldHTML, letterHTML, mapHTML, missingText, replyHTML } from "./loop-parts.js";

const levers = (spec) => spec.budget.levers.map((l) => ({ ...l, text: l.label }));

function buildHTML(I, spec, play, n) {
  const round = roundOf(play);
  const paid = spec.budget.levers.find((l) => play.now.plan[l.id])?.id || "";
  const missing = missingParts(spec, play.now, round);
  const who = spec.listeners[0].name;
  const keeping = play.now.decision === "defend";
  return html`${
    keeping
      ? choicesHTML(I, {
          name: "why",
          legend: I.T("Why do you keep it?", "¿Por qué la mantienes?"),
          items: whysFor(spec, "defend"),
          value: play.now.why,
        })
      : html`${choicesHTML(I, {
          name: "lever",
          legend: html`<b>${n}</b> ${I.T("What should the money pay for?", "¿Qué debe pagar el dinero?")}`,
          items: levers(spec),
          value: paid,
          cls: "is-row",
        })}
        ${choicesHTML(I, {
          name: "fact",
          legend: html`<b>${n + 1}</b> ${I.T("Which fact backs up your choice?", "¿Qué dato apoya tu decisión?")}`,
          items: factsFor(spec, round),
          value: play.now.fact,
        })}`
  }
  ${play.held ? heldHTML(I, spec, play) : ""}
  <div class="lp-send">
    ${letterHTML(I, spec, play.now, { round })}
    <button type="button" class="lp-primary" data-lp-send id="lpSend" aria-describedby="lpMissing">
      ${round === 1 ? I.T(`Send to ${who}`, `Enviar a ${who}`) : I.T("Send it again", "Enviar otra vez")} ${icon("arrow-right")}
    </button>
    <p class="lp-missing" id="lpMissing" role="status">${missingText(I, missing, spec.budget.units)}</p>
  </div>`;
}

/**
 * `stage`: "build" | "reply" | "again" | "done", read from the play. `map`: draw Port Linden beside it.
 * `after` is the HTML that follows a finished run.
 */
export function shortStage(play) {
  if (play.second) return "done";
  if (!play.first) return "build";
  return play.stage === "update" ? "again" : "reply";
}

export function shortLoopHTML(I, spec, play, { map = false, after = "", animate = false } = {}) {
  const stage = shortStage(play);
  const res = reactionTo(spec, play);
  const sent = play.second || play.first;
  const work = {
    build: () => buildHTML(I, spec, play, 1),
    reply: () => html`${replyHTML(I, spec, sent, res, { heading: "lpShortReply" })}
      <div class="lp-next">
        <p>${I.T("What will you do?", "¿Qué vas a hacer?")}</p>
        <button type="button" class="lp-primary" data-lp-again="revise">${I.T("Change my plan", "Cambiar mi plan")}</button>
        <button type="button" class="lp-secondary" data-lp-again="defend">${I.T("Keep it and say why", "Mantenerlo y decir por qué")}</button>
      </div>`,
    again: () => html`<h2 class="lp-again" id="lpAgain" tabindex="-1">${play.now.decision === "defend" ? I.T("Keep your plan", "Mantén tu plan") : I.T("Change your plan", "Cambia tu plan")}</h2>${buildHTML(I, spec, play, 1)}`,
    done: () => html`${replyHTML(I, spec, sent, res, { round: 2, heading: "lpShortReply" })}${map ? compareHTML(I, spec, play.first, play.second, { animate }) : ""}${after}`,
  }[stage]();
  return html`<div class="lp-short is-${stage}">
    ${map && stage !== "done" ? html`<div class="lp-side">${mapHTML(I, spec, stage === "reply" ? sent : play.now, { id: "quick", animate })}</div>` : ""}
    <div class="lp-work">${work}</div>
  </div>`;
}
