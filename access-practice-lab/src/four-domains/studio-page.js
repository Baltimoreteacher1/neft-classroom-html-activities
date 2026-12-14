// Four-Domain Quest studios 3-4: Read (pin evidence) and Write (sentence move, paragraph, published poster).
// Drawn by src/views/four-domains.js; rules live in model.js.
import { feedbackPanelHTML, hintLadderHTML } from "../activity-kit.js";
import * as M from "../four-domains/model.js";
import { html, icon, raw } from "../util.js";
import { fdHref, nextLink, satchelHTML } from "./shared.js";
import { motif } from "./art.js";

// ── Read ────────────────────────────────────────────────────────────────────────
export function readHTML(I, quest, state) {
  const R = quest.read;
  const rd = state.read;
  const tier = M.tierOf(state.support);
  const last = R.text.find((s) => s.id === rd.last);
  let fb = "";
  if (last && !R.need.includes(last.id))
    fb = feedbackPanelHTML(I, {
      status: "notyet",
      why: I.S(...last.feedback),
      evidence: `"${last.s}"`,
      next: I.S("Read again and pin another sentence.", "Lee otra vez y fija otra oración."),
    });
  else if (last && rd.done)
    fb = feedbackPanelHTML(I, {
      status: "right",
      why: I.S(
        "Your board has the evidence that answers the question.",
        "Tu tablero tiene la evidencia que responde la pregunta.",
      ),
      next: I.S("The Writing Studio is open.", "El Estudio de escribir está abierto."),
    });
  return html`<div class="fd-grid">
    <div class="fd-main">
      <section class="fd-panel fd-reading" aria-labelledby="fd-r-h">
        <h2 id="fd-r-h">${R.title[0]}</h2>
        <p class="fd-question">
          <strong>${I.T("Question:", "Pregunta:")}</strong> ${I.TARGET(...R.question)}
        </p>
        <details class="fd-gloss" ${tier !== "expanding" ? raw("open") : ""}>
          <summary>${I.T("Word help", "Ayuda con palabras")}</summary>
          <dl>
            ${R.glossary.map(
              (g) =>
                html`<div>
                  <dt>${g.w}</dt>
                  <dd>${g.def} <span class="fd-es" lang="es">· ${g.es}</span></dd>
                </div>`,
            )}
          </dl>
        </details>
        <ol class="fd-page">
          ${R.text.map((s) => {
            const pinned = rd.pins.includes(s.id);
            const wrong = rd.wrong.includes(s.id);
            return html`<li class="fd-sent ${pinned ? "is-pinned" : ""} ${wrong ? "is-wrong" : ""}">
              <span class="fd-sent-text">${s.s}</span>
              ${pinned ? html`<button type="button" class="btn small fd-pin is-on" data-fd-unpin="${s.id}" aria-label="${I.S(`Unpin: ${s.s}`, `Quitar: ${s.s}`)}">${icon("pin")} ${I.T("Pinned", "Fijada")}</button>` : html`<button type="button" class="btn small fd-pin" data-fd-pin="${s.id}" aria-label="${I.S(`Pin as evidence: ${s.s}`, `Fijar como evidencia: ${s.s}`)}">${icon("pin")} ${I.T("Pin", "Fijar")}</button>`}
            </li>`;
          })}
        </ol>
      </section>
      <div class="fd-feedback" tabindex="-1" data-fd-feedback>${fb}</div>
      ${
        rd.wrong.length && !rd.done
          ? hintLadderHTML(
              I,
              R.hints.map((h) => I.S(...h)),
              { id: `fd-hints-${quest.id}-r` },
            )
          : ""
      }
      ${rd.done ? nextLink(I, quest, "read") : ""}
    </div>
    <aside class="fd-side">${boardHTML(I, quest, state)}${satchelHTML(I, quest, state)}</aside>
  </div>`;
}

export function boardHTML(I, quest, state) {
  const pins = M.pinnedEvidence(quest, state);
  const need = quest.read.need.length;
  return html`<section class="fd-board" aria-labelledby="fd-board-h">
    <h2 id="fd-board-h">
      ${icon("evidence")} ${I.T("Evidence board", "Tablero de evidencia")}
      <span class="fd-count">${pins.length}/${need}</span>
    </h2>
    <ul>
      ${Array.from({ length: need }, (_, i) => (pins[i] ? html`<li class="fd-card is-pinned" style="--r:${i % 2 ? 1.5 : -1.5}deg"><i class="fd-tack" aria-hidden="true"></i>${pins[i].s}</li>` : html`<li class="fd-card is-empty">${I.T("Empty slot", "Espacio vacío")}</li>`))}
    </ul>
  </section>`;
}

// ── Write ───────────────────────────────────────────────────────────────────────
export const checklistHTML = (I, list) =>
  html`${list.map((c) => html`<li class="${c.ok ? "is-ok" : "is-todo"}"><span class="fd-mark" aria-hidden="true">${c.ok ? "✓" : "○"}</span> <span>${I.T(c.en, c.es)}</span><span class="visually-hidden">${c.ok ? I.S(" done", " hecho") : I.S(" not yet", " todavía no")}</span></li>`)}`;

export function moveHTML(I, quest, state) {
  const W = quest.write;
  const v = state.write.move;
  if (W.move === "bbs")
    return html`${M.MOVE_FIELDS.bbs.map(
      (k) =>
        html`<label class="fd-field fd-bbs"
          ><span class="fd-stem">${W.stem} <em>${k}</em>…</span
          ><span class="fine">${I.T(...W.prompts[k])}</span
          ><input
            class="lp-control"
            type="text"
            data-fd-move="${k}"
            value="${v[k] || ""}"
            autocomplete="off"
        /></label>`,
    )}`;
  return html`<p class="fd-kernel">
      <span class="fd-label">${I.T("Sentence", "Oración")}</span> <strong>${W.sentence}</strong>
    </p>
    <ul class="fd-facts">
      ${W.facts.map((f) => html`<li>${I.TARGET(...f)}</li>`)}
    </ul>
    <p class="fine">
      ${I.T(`An appositive renames a noun. Example: ${W.example[0]}`, `Una aposición nombra otra vez a un sustantivo. Ejemplo: ${W.example[1]}`)}
    </p>
    <label class="fd-field"
      ><span class="fd-label"
        >${I.T(`Appositive for "${W.noun}"`, `Aposición para "${W.noun}"`)}</span
      ><input
        class="lp-control"
        type="text"
        data-fd-move="phrase"
        value="${v.phrase || ""}"
        autocomplete="off"
    /></label>
    <label class="fd-field"
      ><span class="fd-label"
        >${I.T("Rewrite the sentence with your appositive", "Reescribe la oración con tu aposición")}</span
      ><input
        class="lp-control"
        type="text"
        data-fd-move="final"
        value="${v.final || ""}"
        autocomplete="off"
    /></label>`;
}

export function writeHTML(I, quest, state) {
  const W = quest.write;
  if (state.write.published) return posterHTML(I, quest, state);
  const tier = M.tierOf(state.support);
  const para = state.write.para;
  const ready = M.canPublish(quest, state);
  return html`<div class="fd-grid">
    <div class="fd-main">
      <section class="fd-panel" aria-labelledby="fd-w1-h">
        <h2 id="fd-w1-h">
          ${I.T("1. Plan with a sentence move", "1. Planea con una estrategia de oraciones")}
        </h2>
        ${moveHTML(I, quest, state)}
        <ul
          class="fd-checklist"
          data-fd-movecheck
          aria-label="${I.S("Plan checklist", "Lista del plan")}"
        >
          ${checklistHTML(I, M.moveChecks(quest, state))}
        </ul>
      </section>
      <section class="fd-panel fd-compose" aria-labelledby="fd-w2-h">
        <h2 id="fd-w2-h">${I.T("2. Write your paragraph", "2. Escribe tu párrafo")}</h2>
        <p class="fd-prompt">${I.T(...W.prompt)}</p>
        ${
          tier !== "expanding"
            ? html`<div class="fd-pframes">
                <p class="fd-label">${I.T("Frames you can use", "Marcos que puedes usar")}</p>
                <ul>
                  ${W.frames.map((f) => html`<li>${f}</li>`)}
                </ul>
              </div>`
            : ""
        }
        ${
          tier === "starting"
            ? html`<details class="fd-model">
                <summary>
                  ${I.T("See a model on a different topic", "Ver un modelo sobre otro tema")}
                </summary>
                <p>${W.model}</p>
              </details>`
            : ""
        }
        <label class="fd-field"
          ><span class="fd-label"
            >${I.T("Your paragraph (you write every word)", "Tu párrafo (tú escribes cada palabra)")}</span
          >
          <textarea class="lp-control fd-para" rows="9" data-fd-para spellcheck="true">
${para}</textarea>
        </label>
        <p class="fine" data-fd-wordcount>
          ${I.T(`${M.countWords(para)} words · publishing opens at ${M.minWords(quest)} words and ${W.minSentences || 3} sentences`, `${M.countWords(para)} palabras · puedes publicar con ${M.minWords(quest)} palabras y ${W.minSentences || 3} oraciones`)}
        </p>
        <h3>${I.T("Checklist", "Lista")}</h3>
        <p class="fine">
          ${I.T("The checklist only notices words it can see. It does not grade your ideas.", "La lista solo nota las palabras que puede ver. No califica tus ideas.")}
        </p>
        <ul class="fd-checklist" data-fd-checklist>
          ${checklistHTML(I, M.paragraphChecks(quest, state))}
        </ul>
        <div class="fd-actions">
          <button
            type="button"
            class="btn btn-primary fd-publish"
            data-fd-publish
            ${ready ? "" : raw("disabled")}
          >
            ${icon("sparkle")} ${I.T("Publish my paragraph", "Publicar mi párrafo")}
          </button>
        </div>
      </section>
    </div>
    <aside class="fd-side">${resourcesHTML(I, quest, state)}</aside>
  </div>`;
}

export function resourcesHTML(I, quest, state) {
  const pins = M.pinnedEvidence(quest, state);
  const v = state.write.move;
  const plan =
    quest.write.move === "bbs"
      ? M.MOVE_FIELDS.bbs
          .filter((k) => v[k])
          .map(
            (k) =>
              `${quest.write.stem} ${k} ${String(v[k])
                .trim()
                .replace(/[.!?]$/, "")}.`,
          )
      : v.final
        ? [v.final]
        : [];
  return html`${satchelHTML(I, quest, state)}
    <section class="fd-board is-small" aria-labelledby="fd-ev-h">
      <h2 id="fd-ev-h">
        ${icon("evidence")} ${I.T("Your pinned evidence", "Tu evidencia fijada")}
      </h2>
      <ul>
        ${pins.map((p) => html`<li class="fd-card is-pinned"><i class="fd-tack" aria-hidden="true"></i>${p.s}</li>`)}
      </ul>
    </section>
    ${
      plan.length
        ? html`<section class="fd-plan" aria-labelledby="fd-plan-h">
            <h2 id="fd-plan-h">${I.T("Your plan", "Tu plan")}</h2>
            ${plan.map((p) => html`<p>${p}</p>`)}
          </section>`
        : ""
    }`;
}

export function posterHTML(I, quest, state) {
  const para = state.write.para;
  const used = M.satchelUsed(quest, state, para);
  return html`<section class="fd-published" aria-labelledby="fd-pub-h">
    <h2 id="fd-pub-h">${I.T("Published!", "¡Publicado!")}</h2>
    <p>
      ${I.T("All four studios are lit. Here is your poster. Finishing the quest shows your work; it is not a score.", "Los cuatro estudios están encendidos. Aquí está tu póster. Terminar la misión muestra tu trabajo; no es una calificación.")}
    </p>
    <div class="fd-poster-stage" data-fd-parallax>
      <article class="fd-poster" data-fd-poster>
        <p class="fd-poster-kicker">${quest.area} · ${quest.klu}</p>
        <h3 class="fd-poster-title">${quest.title}</h3>
        <div class="fd-poster-body">
          ${para
            .split(/\n+/)
            .filter((x) => x.trim())
            .map((x) => html`<p>${x}</p>`)}
        </div>
        ${used.length ? html`<p class="fd-poster-words">${used.map((c) => html`<span>${c.w}</span>`)}</p>` : ""}
        <div class="fd-poster-domains" aria-hidden="true">
          ${M.STAGES.map((s) => motif(s, "small"))}
        </div>
      </article>
    </div>
    <div class="fd-actions">
      <button type="button" class="btn btn-primary" data-print>
        ${icon("print")} ${I.T("Print my poster", "Imprimir mi póster")}
      </button>
      <button type="button" class="btn" data-fd-copy>
        ${icon("copy")} ${I.T("Copy my paragraph", "Copiar mi párrafo")}
      </button>
      <button type="button" class="btn btn-secondary" data-fd-unpublish>
        ${icon("writing")} ${I.T("Edit my paragraph", "Editar mi párrafo")}
      </button>
      <a class="btn btn-secondary" href="${fdHref()}"
        >${icon("worlds")} ${I.T("Choose another quest", "Elegir otra misión")}</a
      >
    </div>
  </section>`;
}
