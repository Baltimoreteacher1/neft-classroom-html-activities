// Pieces shared by the two step-based missions (Robot Repair Lab, garden): the ordered-steps editor, the run as a table,
// the message as a letter, a picture card, and the optional private rehearsal. They draw from the engine; they decide nothing.

import { html, icon, raw } from "../util.js";
import { messageParts, runSteps } from "./loop-engine.js";
import { picHTML, CAN_WORD, SENSOR_WORD } from "./loop-seq-scenes.js";

const pair = (I, t) => I.T(t.en, t.es);
const target = (I, t) => I.TARGET(t.en, t.es);
const plain = (I, t) => I.S(t.en, t.es);
const on = (yes, attr) => (yes ? raw(attr) : "");

/**
 * The steps a learner has chosen, in order, each with up, down, swap and remove, and the approved steps still unused.
 * `locked` shows the list without controls. Every control is a native button or select, so keyboard and touch match.
 */
export function stepsEditorHTML(I, spec, steps, { locked = false } = {}) {
  const seq = spec.sequence;
  const free = seq.options.filter((o) => !steps.includes(o.id));
  const full = steps.length >= seq.max;
  return html`<div class="lp-steps">
    <h3 id="lpStepsHead" tabindex="-1">${I.T("Your steps, in order", "Tus pasos, en orden")}</h3>
    <p class="lp-hint">
      ${I.T(`Pick ${seq.min} to ${seq.max} steps. Each step can be used once. The order matters.`, `Elige de ${seq.min} a ${seq.max} pasos. Cada paso se usa una vez. El orden importa.`)}
    </p>
    ${
      steps.length
        ? html`<ol class="lp-steplist" aria-labelledby="lpStepsHead">
            ${steps.map((id, i) => {
              const o = seq.options.find((x) => x.id === id);
              const name = plain(I, o.label);
              return html`<li class="${o.vague ? "is-vague" : ""}">
                <span class="lp-stepname"
                  ><b>${i + 1}</b>
                  <strong>${target(I, o.label)}</strong
                  >${o.vague ? html` <em>${I.T("Which part? What to do?", "¿Qué parte? ¿Qué hacer?")}</em>` : ""}</span
                >
                ${
                  locked
                    ? ""
                    : html`<span class="lp-stepbtns">
                        <button
                          type="button"
                          data-lp-step="up" id="lp-up-${i}"
                          data-at="${i}"
                          aria-label="${I.S(`Move ${name} earlier`, `Mover ${name} antes`)}"
                          ${on(i === 0, 'aria-disabled="true"')}
                        >
                          ${icon("chevron-down", "lp-flip")}<span class="lp-sr-only">${I.T("Earlier", "Antes")}</span>
                        </button>
                        <button
                          type="button"
                          data-lp-step="down" id="lp-down-${i}"
                          data-at="${i}"
                          aria-label="${I.S(`Move ${name} later`, `Mover ${name} después`)}"
                          ${on(i === steps.length - 1, 'aria-disabled="true"')}
                        >
                          ${icon("chevron-down")}<span class="lp-sr-only">${I.T("Later", "Después")}</span>
                        </button>
                        <label class="lp-swap"
                          ><span class="lp-sr-only"
                            >${I.S(`Swap ${name} for another step`, `Cambiar ${name} por otro paso`)}</span
                          >
                          <select data-lp-swap data-at="${i}" id="lp-swap-${i}">
                            <option value="">${I.S("Swap for...", "Cambiar por...")}</option>
                            ${free.map((f) => html`<option value="${f.id}">${plain(I, f.label)}</option>`)}
                          </select></label
                        >
                        <button
                          type="button"
                          data-lp-step="remove" id="lp-remove-${i}"
                          data-at="${i}"
                          aria-label="${I.S(`Take out ${name}`, `Quitar ${name}`)}"
                        >
                          ${icon("x")}<span class="lp-sr-only">${I.T("Take out", "Quitar")}</span>
                        </button>
                      </span>`
                }
              </li>`;
            })}
          </ol>`
        : html`<p class="lp-empty">
            ${I.T("No steps yet. Tap a step below to add it.", "Todavía no hay pasos. Toca un paso de abajo para agregarlo.")}
          </p>`
    }
    ${
      locked
        ? ""
        : html`<fieldset class="lp-palette">
            <legend>${I.T("Approved steps", "Pasos aprobados")}</legend>
            <div class="lp-options">
              ${free.map(
                (o) =>
                  html`<button
                    type="button"
                    class="lp-chip"
                    data-lp-step="add"
                    data-id="${o.id}"
                    ${on(full, 'aria-disabled="true"')}
                  >
                    <strong>${target(I, o.label)}</strong><small>${pair(I, o.detail)}</small>
                  </button>`,
              )}
            </div>
            ${full ? html`<p class="lp-hint" role="status">${I.T("That is the most steps. Swap or take one out to change the plan.", "Es el máximo de pasos. Cambia uno o quita uno para modificar el plan.")}</p>` : ""}
          </fieldset>`
    }
  </div>`;
}

/** What the robot did, step by step: the same run as the picture, in words. */
export function runTableHTML(I, spec, steps, { title = "", id = "run" } = {}) {
  const { rows } = runSteps(spec, steps);
  return html`<table class="lp-run" id="${id}">
    <caption>
      ${title || I.T("What Bolt did, step by step", "Lo que hizo Bolt, paso a paso")}
    </caption>
    <thead>
      <tr>
        <th scope="col">${I.T("Step", "Paso")}</th>
        <th scope="col">${I.T("What Bolt did", "Lo que hizo Bolt")}</th>
        <th scope="col">${I.T("Grip sensor", "Sensor de agarre")}</th>
        <th scope="col">${I.T("Can", "Lata")}</th>
      </tr>
    </thead>
    <tbody>
      ${rows.map(
        (r) =>
          html`<tr>
            <th scope="row">${r.n}. ${pair(I, r.label)}</th>
            <td data-label="${I.S("What Bolt did", "Lo que hizo Bolt")}">${pair(I, r.say)}</td><td data-label="${I.S("Grip sensor", "Sensor de agarre")}">${I.T(...SENSOR_WORD[r.state.grip])}</td><td data-label="${I.S("Can", "Lata")}">${I.T(...CAN_WORD[r.state.test])}</td>
          </tr>`,
      )}
    </tbody>
  </table>`;
}

/** The message as a letter: ordered steps when the mission has them, then point, evidence, reason and decision. */
export function seqLetterHTML(I, spec, msg, { round = 1, title = "" } = {}) {
  const p = messageParts(spec, msg, round);
  const to = spec.listeners.find((l) => l.id === msg.listener);
  const way = spec.budget.levers.find((l) => msg.plan[l.id] > 0);
  const rows = [
    ...(spec.sequence
      ? [
          [
            "steps",
            ["Steps", "Pasos"],
            p.steps.length ? p.steps.map((o, i) => `${i + 1}. ${o.label.en}`).join("  ") : null,
            p.steps.map((o, i) => `${i + 1}. ${o.label.es}`).join("  "),
          ],
        ]
      : []),
    ...(way ? [["way", ["The way in", "El camino"], way.label.en, way.label.es]] : []),
    ["claim", ["Point", "Idea"], p.claim?.text.en, p.claim?.text.es],
    ["fact", ["Evidence", "Dato"], p.fact?.text.en, p.fact?.text.es, p.source?.name],
    ...(spec.reasons
      ? [["reason", ["Reason", "Razón"], p.reason?.text.en, p.reason?.text.es]]
      : []),
    ...(round === 2 && p.why
      ? [["why", ["My decision", "Mi decisión"], p.why.text.en, p.why.text.es]]
      : []),
  ];
  return html`<section
    class="lp-letter"
    aria-label="${title ? "" : I.S("Your message", "Tu mensaje")}"
  >
    ${title ? html`<h3>${title}</h3>` : ""}
    <p class="lp-to">${I.T("To", "Para")}: <strong>${to.name}</strong>, ${pair(I, to.role)}</p>
    <dl>
      ${rows.map(
        ([id, name, en, es, source]) =>
          html`<div class="${en ? "" : "is-empty"}">
            <dt>${I.T(...name)}</dt>
            <dd>
              ${en ? I.TARGET(en, es) : I.T("Not chosen yet", "Falta elegir")}${source ? html` <cite>${pair(I, source)}</cite>` : ""}
            </dd>
          </div>`,
      )}
    </dl>
    ${
      msg.words
        ? html`<div class="lp-own">
            <p>${I.T("In my own words", "Con mis palabras")}</p>
            <blockquote dir="auto">${msg.words}</blockquote>
          </div>`
        : ""
    }
  </section>`;
}

/** A picture card: a native radio with a drawing and a word, big enough for a small finger. */
export function picChoicesHTML(I, { name, legend, items, value }) {
  return html`<fieldset class="lp-choices lp-pics">
    <legend>${legend}</legend>
    <div class="lp-options">
      ${items.map(
        (x) =>
          html`<label class="lp-option lp-picopt">
            <input
              type="radio"
              name="lp-${name}"
              id="lp-${name}-${x.id}"
              value="${x.id}"
              data-lp-pick="${name}"
              ${on(value === x.id, "checked")}
            />
            ${picHTML(x.pic)}
            <span><strong>${target(I, x.text || x.label)}</strong></span>
            <button
              type="button"
              class="lp-sayone"
              data-lp-say="${x.text?.en || x.label.en}"
              aria-label="${I.S(`Hear: ${x.text?.en || x.label.en}`, `Escuchar: ${x.text?.en || x.label.en}`)}"
            >
              ${icon("volume")}
            </button>
          </label>`,
      )}
    </div>
  </fieldset>`;
}

/** Optional private rehearsal. Nothing else on the page needs it. */
export function rehearsalHTML(I, rehearsal) {
  return html`<details
    class="lp-ownbox"
    data-lp-support="rehearsal"
    ${rehearsal.open ? raw("open") : ""}
  >
    <summary>${I.T("Say it out loud (optional)", "Dilo en voz alta (opcional)")}</summary>
    <div>
      <p>
        ${I.T("A recording stays on this device. You can finish the whole mission without it.", "Una grabación se queda en este dispositivo. Puedes terminar toda la misión sin ella.")}
      </p>
      ${rehearsal.can ? html`<button type="button" class="lp-secondary" data-lp-record aria-pressed="${rehearsal.recording ? "true" : "false"}">${icon(rehearsal.recording ? "stop" : "mic")} ${rehearsal.recording ? I.T("Stop", "Parar") : I.T("Record", "Grabar")}</button>` : html`<p>${I.T("This browser cannot record. Say it to a partner.", "Este navegador no puede grabar. Díselo a una pareja.")}</p>`}
      ${rehearsal.takes.map((take, i) => html`<audio controls src="${take.url}" aria-label="${I.S(`Try ${i + 1}`, `Intento ${i + 1}`)}"></audio>`)}
      ${rehearsal.denied ? html`<p role="status">${I.T("The microphone is off. You can keep going without it.", "El micrófono está apagado. Puedes seguir sin él.")}</p>` : ""}
    </div>
  </details>`;
}
