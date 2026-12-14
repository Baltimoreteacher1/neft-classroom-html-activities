// Four-Domain Quest: names, hrefs and the chrome every studio shares (word satchel, path nav, studio header).
// Drawn by src/views/four-domains.js; rules live in model.js.
import * as M from "../four-domains/model.js";
import { speak } from "../speech.js";
import { BASE, html, icon, raw } from "../util.js";
import { motif } from "./art.js";

export const STAGE_NAMES = {
  listen: ["Listen", "Escuchar", "Listening Studio", "Estudio de escuchar"],
  speak: ["Speak", "Hablar", "Speaking Studio", "Estudio de hablar"],
  read: ["Read", "Leer", "Reading Studio", "Estudio de leer"],
  write: ["Write", "Escribir", "Writing Studio", "Estudio de escribir"],
};
export const KLU_ES = { Narrate: "Narrar", Inform: "Informar", Explain: "Explicar", Argue: "Argumentar" };
export const STAGE_JOB = {
  listen: [
    "Play the message (or read the words), answer the question, then catch the key words you heard.",
    "Reproduce el mensaje (o lee las palabras), responde la pregunta y atrapa las palabras clave que escuchaste.",
  ],
  speak: [
    "Answer your partner one turn at a time. Build each answer with a frame and your satchel words, then say it aloud.",
    "Responde a tu compañero un turno a la vez. Arma cada respuesta con un marco y las palabras de tu bolsa, y dila en voz alta.",
  ],
  read: [
    "Read the text. Pin the sentences that answer the question to your evidence board.",
    "Lee el texto. Fija en tu tablero de evidencia las oraciones que responden la pregunta.",
  ],
  write: [
    "Plan with a sentence move, then write your own paragraph. Publish it as a poster.",
    "Planea con una estrategia de oraciones y luego escribe tu propio párrafo. Publícalo como un póster.",
  ],
};
export const fdHref = (id, stage) =>
  `${BASE}/four-domains${id ? `/${encodeURIComponent(id)}` : ""}${stage ? `/${stage}` : ""}`;
export const stageName = (I, s) => I.T(STAGE_NAMES[s][0], STAGE_NAMES[s][1]);
export const studioName = (I, s) => I.T(STAGE_NAMES[s][2], STAGE_NAMES[s][3]);
export const seedLevel = (ctx) => M.levelForTier(ctx.prefs?.tiers?.Speaking);

export function satchelHTML(I, quest, state) {
  const cards = M.satchel(quest, state);
  const gloss = I.mode !== "en" || M.tierOf(state.support) === "starting";
  return html`<section class="fd-satchel" aria-labelledby="fd-satchel-h">
    <h2 id="fd-satchel-h" class="fd-satchel-h">
      <span class="fd-bag" aria-hidden="true"></span>${I.T("Word satchel", "Bolsa de palabras")}
      <span class="fd-count">${cards.length}</span>
    </h2>
    ${
      cards.length
        ? html`<ul class="fd-words">
            ${cards.map(
              (c) =>
                html`<li class="fd-word">
                  <strong>${c.w}</strong>
                  <button
                    type="button"
                    class="ghost small fd-say"
                    data-say="${c.w}"
                    aria-label="${I.S(`Hear ${c.w}`, `Escuchar ${c.w}`)}"
                  >
                    ${icon("volume")}
                  </button>
                  <span class="fd-mean"
                    >${c.meaning}${gloss ? html` <span class="fd-es" lang="es">· ${c.es}</span>` : ""}</span
                  >
                </li>`,
            )}
          </ul>`
        : html`<p class="fine">
            ${I.T("Empty for now. Catch words in the Listening Studio to fill it.", "Vacía por ahora. Atrapa palabras en el Estudio de escuchar para llenarla.")}
          </p>`
    }
  </section>`;
}

export function pathNavHTML(I, quest, state, stage) {
  return html`<nav class="fd-pathnav" aria-label="${I.S("Quest studios", "Estudios de la misión")}">
    <ol>
      ${M.STAGES.map((s, i) => {
        const done = M.stageDone(state, s);
        const open = M.stageUnlocked(state, s);
        const label = html`<span class="fd-pn-dot">${done ? "✓" : i + 1}</span
          >${motif(s, "small")}<span>${stageName(I, s)}</span
          ><span class="visually-hidden"
            >${done ? I.S("(done)", "(hecho)") : open ? "" : I.S("(locked)", "(bloqueado)")}</span
          >`;
        return html`<li
          class="fd-pn fd-s-${s} ${done ? "is-done" : ""} ${s === stage ? "is-here" : ""}"
        >
          ${open ? html`<a href="${fdHref(quest.id, s)}" ${s === stage ? raw('aria-current="step"') : ""}>${label}</a>` : html`<span class="is-locked">${label}</span>`}
        </li>`;
      })}
    </ol>
  </nav>`;
}

export function stageHeadHTML(I, quest, stage) {
  const i = M.STAGES.indexOf(stage);
  return html`<header class="fd-stagehead fd-s-${stage}" data-fd-parallax>
    <div class="fd-layers" aria-hidden="true">
      <i class="fd-l1">${motif(stage)}</i><i class="fd-l2">${motif(stage)}</i><i class="fd-l3"></i>
    </div>
    <div class="fd-stagehead-copy">
      <p class="eyebrow">
        ${I.T(`Studio ${i + 1} of 4`, `Estudio ${i + 1} de 4`)} · ${I.T(quest.area, quest.areaEs)} ·
        ${I.T(`Key use: ${quest.klu}`, `Uso clave: ${KLU_ES[quest.klu]}`)}
      </p>
      <h1 tabindex="-1">${studioName(I, stage)}</h1>
      <p class="fd-quest-name">${I.T(quest.title, quest.titleEs)}</p>
    </div>
  </header>`;
}

export const nextLink = (I, quest, stage) => {
  const next = M.STAGES[M.STAGES.indexOf(stage) + 1];
  return next
    ? html`<p class="fd-next">
        <a class="btn btn-primary fd-go" href="${fdHref(quest.id, next)}" data-fd-next
          >${I.T(`Go to the ${STAGE_NAMES[next][2]}`, `Ir al ${STAGE_NAMES[next][3]}`)}
          ${icon("arrow-right")}</a
        >
      </p>`
    : "";
};
