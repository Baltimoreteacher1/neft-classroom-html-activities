// Markup for Picture to Sentence (/early/picture-writing). Pure functions of (task, work, flags, I): no storage, no
// events. src/early/picture-writing.js owns state and events; picture-writing-check.js owns the feedback.
import { BAND_INFO } from "../bands.js";
import { LEVEL_NOTE } from "../lang/write-level.js";
import { BASE, html, icon, raw } from "../util.js";
import { STAGE_ASK, SUPPORT, TOPICS, ladderFor, taskLink } from "./picture-writing-model.js";
import { bankHTML, buildHTML, detailHTML, sayHTML, writeHTML } from "./picture-writing-stages.js";
import { sceneSVG } from "./scenes.js";

export const SPANISH_DRAFT = [
  "The Spanish here is a draft. It has not been reviewed by a native speaker.",
  "El español de esta página es un borrador. Todavía no lo ha revisado un hablante nativo.",
];
const FAMILY_LINE = [
  "For families: look at the picture together and let your child say the sentence out loud before writing. Any spelling your child tries is fine; praise the sounds they hear. The writing stays on this device.",
  "Para las familias: miren juntos el dibujo y dejen que su niño diga la oración en voz alta antes de escribir. Cualquier forma de escribir que intente está bien; feliciten los sonidos que oye. La escritura se queda en este dispositivo.",
];

const pageUrl = (band, extra = "") =>
  `${BASE}/early/picture-writing?grades=${encodeURIComponent(band)}${extra}`;
/** The built tile sentence, as the student arranged it. */
export const builtText = (task, work) => {
  const words = (work.built || [])
    .map(([g, i]) => task.tiles?.[g]?.[i])
    .filter(Boolean)
    .join(" ");
  return words ? `${words}${work.end || ""}` : "";
};
/** The writing a stage holds. The build and detail stages hold tiles and a label, the others typed text. */
export const stageText = (task, work, stageId) =>
  stageId === "build"
    ? builtText(task, work)
    : stageId === "detail"
      ? work.label || ""
      : work.text?.[stageId] || "";
/** The finished piece: the last stage's writing. */
export const pieceText = (task, work) =>
  stageText(task, work, ladderFor(task.band).at(-1).id).trim();

function pictureHTML(task, I, { small = false } = {}) {
  const lang = I.mode === "es" ? "es" : "en";
  return html`<figure class="pw-picture ${small ? "is-small" : ""}">
    ${raw(sceneSVG(task.scene, lang))}
  </figure>`;
}

/** The chooser: this band's tasks, by topic, with where each one stands on this device. */
export function chooserHTML(ctx, I, tasks, store) {
  const band = ctx.band;
  const info = BAND_INFO[band] || {};
  const mine = tasks.filter((t) => t.band === band);
  const bookCount = store.book.length;
  return html`<article class="early-pw" aria-labelledby="pwTitle">
    <header class="early-head">
      <p class="eyebrow">
        ${I.T("Writing & speaking", "Escribir y hablar")} ·
        ${I.T(info.label || "", info.labelEs || "")}
      </p>
      <h1 id="pwTitle" tabindex="-1">${I.T("Picture to Sentence", "Del dibujo a la oración")}</h1>
      <p>
        ${I.T(
          "Pick a picture. Say your idea out loud, build it, and write it. Every finished piece goes in your writing book on this device.",
          "Escoge un dibujo. Di tu idea en voz alta, constrúyela y escríbela. Cada escrito terminado va a tu libro de escritura en este dispositivo.",
        )}
      </p>
      <p class="early-switch">
        <a class="btn small" href="${BASE}/early?grades=${info.picker || band}"
          >${I.T("My practice home", "Mi página de práctica")}</a
        >
        <a class="btn small" href="${pageUrl(band, "&view=book")}"
          >${icon("library")}
          ${I.T(`My writing book (${bookCount})`, `Mi libro de escritura (${bookCount})`)}</a
        >
      </p>
    </header>
    <ul class="pw-tasks" role="list">
      ${mine.map((t) => {
        const w = store.work[t.id];
        const status = w?.done
          ? I.T("In my book", "En mi libro")
          : w
            ? I.T("Keep going", "Sigue")
            : I.T("New", "Nuevo");
        return html`<li class="pw-task-card">
          <a href="${pageUrl(band, `&task=${t.id}`)}" class="pw-task-link">
            ${pictureHTML(t, I, { small: true })}
            <span class="pw-task-title">${I.T(t.title[0], t.title[1])}</span>
            <span class="early-chip">${I.T(...(TOPICS[t.topic] || ["", ""]))}</span>
            <span class="pw-task-status">${status}</span>
          </a>
        </li>`;
      })}
    </ul>
    <p class="fine pw-family">${I.T(...FAMILY_LINE)}</p>
    ${I.spanish || I.bilingual ? html`<p class="fine">${I.T(...SPANISH_DRAFT)}</p>` : ""}
  </article>`;
}

function stepperHTML(task, work, I) {
  return html`<ol class="pw-steps" aria-label="${I.S("Writing steps", "Pasos de escritura")}">
    ${ladderFor(task.band).map(
      (s, i) =>
        html`<li>
          <button
            type="button"
            class="btn pw-step ${i === work.stage ? "is-current" : ""}"
            data-pw-stage="${i}"
            aria-current="${i === work.stage ? "step" : "false"}"
          >
            <span class="pw-step-n" aria-hidden="true">${i + 1}</span>
            ${I.T(s.title[0], s.title[1])}
          </button>
        </li>`,
    )}
  </ol>`;
}

function supportHTML(work, I) {
  return html`<div
    class="pw-support"
    role="group"
    aria-label="${I.S("How much help", "Cuánta ayuda")}"
  >
    ${[1, 2, 3].map(
      (n) =>
        html`<button
          type="button"
          class="btn small"
          data-pw-support="${n}"
          aria-pressed="${work.support === n}"
        >
          ${I.T(...SUPPORT[n])}
        </button>`,
    )}
  </div>`;
}

/** The feedback card. Kind words, one next step, what is working, and what the check can and cannot see. */
export function feedbackHTML(result, I) {
  if (!result) return "";
  return html`<div class="pw-feedback">
    ${
      result.next
        ? html`<p class="pw-next">
            ${icon("sparkle")}
            <strong>${I.T("Next step", "Siguiente paso")}:</strong>
            ${I.T(result.next.en, result.next.es)}
          </p>`
        : html`<p class="pw-next">
            ${icon("star")}
            <strong
              >${I.T("Every check for this step is met. Read it out loud to hear how it sounds.", "Cumpliste cada revisión de este paso. Léelo en voz alta para escuchar cómo suena.")}</strong
            >
          </p>`
    }
    ${
      result.working.length
        ? html`<ul class="pw-working">
            ${result.working.map((w) => html`<li>${icon("check")} ${I.T(w.en, w.es)}</li>`)}
          </ul>`
        : ""
    }
    <details class="pw-limits">
      <summary>
        ${I.T("What this check can and cannot see", "Qué puede ver y qué no puede ver esta revisión")}
      </summary>
      <p>${I.T(...result.limits)}</p>
    </details>
  </div>`;
}

/** Model sentences for the stage the student is on. */
export function stageModels(task, stage) {
  const m = task.models || [];
  if (task.band === "K") return [stage.id === "detail" ? m[1] || m[0] : m[0]];
  if (task.band === "1") return [m[stage.frame] || m[0]];
  if (stage.id === "because") return m.filter((s) => /\b(because|but|so)\b/i.test(s)).slice(0, 1);
  if (stage.id === "sequence") return m.filter((s) => /^(first|next|then|last|finally)\b/i.test(s));
  return m;
}

function helpHTML(task, work, stage, I, flags) {
  const hints = task.hints.slice(0, work.hint || 0);
  const models = stageModels(task, stage);
  return html`<section class="pw-help" aria-label="${I.S("Help", "Ayuda")}">
    ${
      hints.length
        ? html`<ol class="pw-hints">
            ${hints.map((h) => html`<li lang="en">${h}</li>`)}
          </ol>`
        : ""
    }
    <p class="early-actions">
      ${
        (work.hint || 0) < task.hints.length
          ? html`<button type="button" class="btn" data-pw-hint>
              ${icon("bulb")} ${I.T("I need a hint", "Necesito una pista")}
            </button>`
          : ""
      }
      ${
        flags.tried && stage.id !== "say"
          ? html`<button
              type="button"
              class="btn"
              data-pw-model
              aria-expanded="${Boolean(flags.showModel)}"
            >
              ${icon("bookmark")} ${I.T("See a model", "Ver un modelo")}
            </button>`
          : ""
      }
    </p>
    ${
      flags.showModel && flags.tried
        ? html`<div class="pw-model">
            <p class="fine">
              ${I.T("One way to write it. Yours can be different.", "Una forma de escribirlo. La tuya puede ser diferente.")}
            </p>
            ${models.map((s) => html`<p lang="en">${s}</p>`)}
          </div>`
        : ""
    }
  </section>`;
}

function teacherHTML(ctx, task, I) {
  const origin = typeof location !== "undefined" ? location.origin : "";
  return html`<details class="pw-teacher">
    <summary>
      ${I.T("For teachers: share this task", "Para docentes: compartir esta tarea")}
    </summary>
    <p class="fine">${I.T(...LEVEL_NOTE)}</p>
    <ul class="pw-links" role="list">
      ${[1, 2, 3].map((n) => {
        const link = taskLink(origin, BASE, task.band, task.id, n);
        return html`<li>
          <label for="pwLink${n}">${I.T(...SUPPORT[n])}</label>
          <input id="pwLink${n}" type="text" readonly value="${link}" />
          <button type="button" class="btn small" data-pw-copy="${link}">
            ${icon("copy")} ${I.T("Copy link", "Copiar enlace")}
          </button>
        </li>`;
      })}
    </ul>
    <p class="fine">
      ${I.T("The link opens this picture with that much help. Students can still change the help. Nothing is sent back to you: ask students to read or print their page.", "El enlace abre este dibujo con esa ayuda. Los estudiantes pueden cambiarla. No se le envía nada: pida a sus estudiantes que lean o impriman su página.")}
    </p>
  </details>`;
}

/** The printable page: the picture, the student's own sentences, and lines to write on. */
export function paperHTML(task, text, I) {
  const lines = task.band === "2-3" ? 6 : 3;
  return html`<section class="early-paper pw-paper" aria-hidden="true">
    <p>Name: ____________________ &nbsp; Date: __________</p>
    <h2>${task.title[0]}</h2>
    ${raw(sceneSVG(task.scene, "en"))}
    ${text ? html`<p class="pw-paper-text" lang="en">${text}</p>` : ""}
    ${Array.from({ length: lines }, () => html`<div class="early-paper-line"></div>`)}
  </section>`;
}

/** One task, on the stage the student is on. */
export function taskHTML(ctx, I, task, work, flags) {
  const ladder = ladderFor(task.band);
  const stage = ladder[work.stage] || ladder[0];
  const prevStage = ladder[work.stage - 1];
  const prevText = prevStage && prevStage.id !== "say" ? stageText(task, work, prevStage.id) : "";
  const isLast = work.stage === ladder.length - 1;
  const body =
    stage.id === "say"
      ? sayHTML(task, work, I, flags)
      : stage.id === "build"
        ? buildHTML(task, work, I)
        : stage.id === "detail"
          ? detailHTML(task, work, I)
          : writeHTML(task, work, stage, I, prevText);
  return html`<article class="early-pw" aria-labelledby="pwTitle">
    <header class="early-head">
      <p class="eyebrow">
        ${I.T("Picture to Sentence", "Del dibujo a la oración")} ·
        ${I.T(...(TOPICS[task.topic] || ["", ""]))}
      </p>
      <h1 id="pwTitle" tabindex="-1">${I.T(task.title[0], task.title[1])}</h1>
      <p class="early-switch">
        <a class="btn small" href="${pageUrl(task.band)}"
          >${icon("arrow-left")} ${I.T("All pictures", "Todos los dibujos")}</a
        >
        <a class="btn small" href="${pageUrl(task.band, "&view=book")}"
          >${icon("library")} ${I.T("My writing book", "Mi libro de escritura")}</a
        >
      </p>
      ${stepperHTML(task, work, I)} ${supportHTML(work, I)}
    </header>
    <div class="pw-stage">
      <div class="pw-look">
        ${pictureHTML(task, I)}
        <p class="pw-prompt">${I.T(task.say[0], task.say[1])}</p>
        <button type="button" class="btn early-big" data-pw-hear-prompt>
          ${icon("volume")} ${I.T("Hear it", "Escuchar")}
        </button>
      </div>
      <section class="pw-work" aria-labelledby="pwStageTitle">
        <h2 id="pwStageTitle">
          ${I.T(`Step ${work.stage + 1}: ${stage.title[0]}`, `Paso ${work.stage + 1}: ${stage.title[1]}`)}
        </h2>
        ${stage.id !== "say" ? html`<p>${I.T(...STAGE_ASK[stage.id])}</p>` : ""} ${body}
        ${
          stage.id !== "say"
            ? html`<p class="early-actions">
                <button type="button" class="btn early-big" data-pw-read>
                  ${icon("volume")} ${I.T("Read my writing", "Leer mi escritura")}
                </button>
                ${stage.id !== "detail" ? html`<button type="button" class="btn btn-primary early-big" data-pw-check>${icon("check")} ${I.T("Check my writing", "Revisar mi escritura")}</button>` : ""}
              </p>`
            : ""
        }
        <div class="pw-feedback-region" role="status" aria-live="polite">
          ${flags.feedback ? feedbackHTML(flags.feedback, I) : ""}
        </div>
        ${helpHTML(task, work, stage, I, flags)}
        <nav class="pw-nav" aria-label="${I.S("Steps", "Pasos")}">
          ${work.stage > 0 ? html`<button type="button" class="btn early-big" data-pw-go="-1">${icon("arrow-left")} ${I.T("Back", "Atrás")}</button>` : ""}
          ${
            isLast
              ? html`<button type="button" class="btn btn-primary early-big" data-pw-finish>
                  ${icon("library")}
                  ${I.T("Put it in my writing book", "Ponerlo en mi libro de escritura")}
                </button>`
              : html`<button type="button" class="btn btn-primary early-big" data-pw-go="1">
                  ${I.T("Next step", "Siguiente paso")} ${icon("arrow-right")}
                </button>`
          }
          <button type="button" class="btn early-big" data-pw-print>
            ${icon("print")} ${I.T("Print my page", "Imprimir mi página")}
          </button>
        </nav>
        ${
          flags.finished
            ? html`<p class="pw-done" role="status">
                ${icon("star")}
                ${I.T("It is in your writing book. You can read it, print it or add another picture.", "Ya está en tu libro de escritura. Puedes leerlo, imprimirlo o escoger otro dibujo.")}
              </p>`
            : ""
        }
      </section>
      ${stage.id === "say" || stage.id === "build" ? "" : bankHTML(task, I, { canAdd: true })}
      ${stage.id === "say" ? bankHTML(task, I, { canAdd: false }) : ""}
    </div>
    <p class="fine pw-family">${I.T(...FAMILY_LINE)}</p>
    ${I.spanish || I.bilingual ? html`<p class="fine">${I.T(...SPANISH_DRAFT)}</p>` : ""}
    ${teacherHTML(ctx, task, I)}
    ${paperHTML(task, pieceText(task, work) || stageText(task, work, stage.id), I)}
  </article>`;
}

/** My writing book: finished pieces on this device, newest first. */
export function bookHTML(ctx, I, tasks, store, flags) {
  const band = ctx.band;
  const info = BAND_INFO[band] || {};
  const pieces = [...store.book].reverse();
  const printPiece = pieces.find((p) => p.id === flags.printId);
  const printTask = printPiece && tasks.find((t) => t.id === printPiece.taskId);
  return html`<article class="early-pw" aria-labelledby="pwTitle">
    <header class="early-head">
      <p class="eyebrow">
        ${I.T("Picture to Sentence", "Del dibujo a la oración")} ·
        ${I.T(info.label || "", info.labelEs || "")}
      </p>
      <h1 id="pwTitle" tabindex="-1">${I.T("My writing book", "Mi libro de escritura")}</h1>
      <p>
        ${I.T("Your finished writing, kept on this device only.", "Tu escritura terminada, guardada solo en este dispositivo.")}
      </p>
      <p class="early-switch">
        <a class="btn small" href="${pageUrl(band)}"
          >${icon("arrow-left")} ${I.T("All pictures", "Todos los dibujos")}</a
        >
      </p>
    </header>
    ${
      pieces.length
        ? html`<ul class="pw-book" role="list">
            ${pieces.map((p) => {
              const t = tasks.find((x) => x.id === p.taskId);
              if (!t) return "";
              return html`<li class="pw-piece">
                ${pictureHTML(t, I, { small: true })}
                <div>
                  <h2>${I.T(t.title[0], t.title[1])}</h2>
                  <p class="pw-piece-text" lang="en">${p.text}</p>
                  <p class="fine">${new Date(p.at).toLocaleDateString()}</p>
                  <p class="early-actions">
                    <button type="button" class="btn" data-pw-read-piece="${p.id}">
                      ${icon("volume")} ${I.T("Read it to me", "Léemelo")}
                    </button>
                    <button type="button" class="btn" data-pw-print-piece="${p.id}">
                      ${icon("print")} ${I.T("Print", "Imprimir")}
                    </button>
                    <a class="btn" href="${pageUrl(t.band, `&task=${t.id}`)}"
                      >${I.T("Open the picture", "Abrir el dibujo")}</a
                    >
                    ${
                      flags.confirmRemove === p.id
                        ? html`<button type="button" class="btn" data-pw-remove="${p.id}">
                              ${I.T("Yes, take it out", "Sí, quitarlo")}
                            </button>
                            <button type="button" class="btn" data-pw-keep>
                              ${I.T("Keep it", "Guardarlo")}
                            </button>`
                        : html`<button type="button" class="btn" data-pw-ask-remove="${p.id}">
                            ${I.T("Take out of my book", "Quitar de mi libro")}
                          </button>`
                    }
                  </p>
                </div>
              </li>`;
            })}
          </ul>`
        : html`<p class="empty-state">
            ${I.T("Your book is empty. Pick a picture and write about it.", "Tu libro está vacío. Escoge un dibujo y escribe sobre él.")}
          </p>`
    }
    ${printTask ? paperHTML(printTask, printPiece.text, I) : ""}
  </article>`;
}
