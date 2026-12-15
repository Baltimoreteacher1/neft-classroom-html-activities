// The 90-second mission (/access-practice-lab/future-language/quick): evidence, message, listener, revision on one
// screen. It opens ready to play, loads only the listen-loop modules, and keeps the run in memory: nothing here reads or
// writes the learner's mission progress (tools/future-language-loop-e2e.mjs compares storage before and after).

import { BAND_INFO } from "../bands.js";
import { i18nFor } from "../i18n.js";
import { act, newPlay, planTotal } from "../future-language/loop-engine.js";
import { calmMotion, commonClick, moveFor, paint, runMove } from "../future-language/loop-events.js";
import { faceHTML, sayBtn, scriptedNote } from "../future-language/loop-parts.js";
import { QUICK_HEAT } from "../future-language/loop-quick.js";
import { shortLoopHTML, shortStage } from "../future-language/loop-short.js";
import { stop as stopSpeech } from "../speech.js";
import { announce, BASE, ensureStylesheet, html, icon, raw, toHtml } from "../util.js";

const SPEC = QUICK_HEAT;
const COUNCIL = `${BASE}/future-language/council/c68-heat-action-council?grades=6-8`;
let play = newPlay(SPEC);
let animate = false;

function afterHTML(I, hub) {
  return html`<section class="lp-doc lp-finish">
    <h2>${I.T("You sent evidence, heard what it meant to someone, and decided again.", "Enviaste un dato, oíste lo que significó para alguien y volviste a decidir.")}</h2>
    <p>${I.T("The full mission gives you $2 million, two listeners and a map that changes the question. It is for grades 6–8 and takes about 25 minutes.", "La misión completa te da $2 millones, dos personas que escuchan y un mapa que cambia la pregunta. Es para los grados 6 a 8 y toma unos 25 minutos.")}</p>
    <div class="lp-row">
      <a class="lp-primary" href="${COUNCIL}">${I.T("Start the full mission", "Empezar la misión completa")} ${icon("arrow-right")}</a>
      <a class="lp-secondary" href="${hub}">${I.T("Find a mission for my grade", "Buscar una misión para mi grado")}</a>
      <button type="button" class="lp-secondary" data-lp-restart>${icon("retry")} ${I.T("Try a different choice", "Probar otra decisión")}</button>
    </div>
    <p class="lp-note">${I.T("This short run was not saved.", "Esta prueba corta no se guardó.")}</p>
  </section>`;
}

function viewHTML(I, hub) {
  const r = SPEC.resident;
  const moving = animate && !calmMotion();
  animate = false;
  const stage = shortStage(play);
  return html`<article class="lp-mission is-quick" aria-labelledby="lpTitle">
    <header class="lp-top">
      <div>
        <p class="lp-kicker">${I.T("90-second mission", "Misión de 90 segundos")}</p>
        <h1 class="lp-title" id="lpTitle" tabindex="-1">${I.T("Help Ms. Whitfield reach cool air", "Ayuda a la Sra. Whitfield a llegar a un lugar fresco")}</h1>
      </div>
      <a class="lp-quiet" href="${hub}">${icon("x")} ${I.T("Leave", "Salir")}</a>
    </header>
    ${
      stage === "build" || stage === "again"
        ? html`<section class="lp-voice" aria-label="${I.S("Message from a resident", "Mensaje de una residente")}">${faceHTML("ada")}<div><p class="lp-by"><strong>${r.name}</strong></p><blockquote>${I.T(r.says.en, r.says.es)}</blockquote>${sayBtn(I, r.says.en)}</div></section>`
        : ""
    }
    ${shortLoopHTML(I, SPEC, play, { map: true, animate: moving, after: afterHTML(I, hub) })}
    <footer class="lp-bottom">
      ${stage === "build" ? scriptedNote(I) : ""}
      <p class="lp-note">${I.T("Port Linden and its figures are fictional teaching data.", "Port Linden y sus cifras son datos ficticios para aprender.")}</p>
      <p><a href="${COUNCIL}">${I.T("Skip to the full council mission", "Ir a la misión completa del consejo")}</a></p>
    </footer>
  </article>`;
}

const hubFor = (ctx) => `${BASE}/future-language?grades=${BAND_INFO[ctx.band]?.picker || ctx.band}`;

export async function render(ctx) {
  await ensureStylesheet("fl-loop.css");
  const I = i18nFor(ctx);
  // ?pick= carries the choice made on the front door's map into an untouched run.
  const picked = SPEC.budget.levers.find((l) => l.id === ctx.route?.pick);
  if (picked && !planTotal(play.now.plan)) play = act(SPEC, play, { type: "plan", plan: { [picked.id]: 1 } });
  return {
    title: I.S("90-second mission · Future Language Lab", "Misión de 90 segundos · Laboratorio de Lenguaje del Futuro"),
    html: html`<div class="lp-page" data-lp-root data-lp-quick>${raw(toHtml(viewHTML(I, hubFor(ctx))))}</div>`,
  };
}

async function onEvent(e, ctx) {
  const root = e.target.closest?.("[data-lp-quick]");
  const el = root && e.target.closest("button, input");
  if (!el || el.matches("input") !== (e.type === "change")) return false;
  if (e.type === "click" && commonClick(e, ctx)) return true;
  const I = i18nFor(ctx);
  const show = (focus) => (paint(root, viewHTML(I, hubFor(ctx)), focus), true);
  if (el.matches("[data-lp-restart]")) {
    play = newPlay(SPEC);
    return show("lpTitle");
  }
  if (el.dataset.lpAgain) {
    play = act(SPEC, act(SPEC, play, { type: "update" }), { type: "pick", part: "decision", id: el.dataset.lpAgain });
    return show("lpAgain");
  }
  const move = moveFor(el, play);
  if (!move) return false;
  const ran = runMove(I, SPEC, play, move, { stageId: "", replyId: "lpShortReply" });
  play = ran.play;
  animate = Boolean(ran.animate);
  if (ran.say) {
    announce(ran.say, { tone: "warn" });
    return true;
  }
  return show(ran.focus);
}
export const onClick = onEvent;
export const onChange = onEvent;

export function unmount() {
  stopSpeech();
  play = newPlay(SPEC);
}
