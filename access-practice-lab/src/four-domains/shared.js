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
    "Play the message, or read the words. Answer the question. Then tap the important words you heard.",
    "Reproduce el mensaje o lee las palabras. Responde la pregunta. Luego toca las palabras importantes que escuchaste.",
  ],
  speak: [
    "Read your partner's question. Build your answer with a sentence starter and your satchel words. Then say it out loud.",
    "Lee la pregunta de tu compañero. Arma tu respuesta con un inicio de oración y las palabras de tu bolsa. Luego dila en voz alta.",
  ],
  read: [
    "Read the text. Tap the sentences that answer the question. They go on your evidence board.",
    "Lee el texto. Toca las oraciones que responden la pregunta. Van a tu tablero de evidencia.",
  ],
  write: [
    "First, plan your sentences. Next, write your own paragraph. Then make it a poster.",
    "Primero, planea tus oraciones. Luego, escribe tu propio párrafo. Después, hazlo un póster.",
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
            ${I.T("Your satchel is empty. Go to the Listening Studio to catch words.", "Tu bolsa está vacía. Ve al Estudio de escuchar para atrapar palabras.")}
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
