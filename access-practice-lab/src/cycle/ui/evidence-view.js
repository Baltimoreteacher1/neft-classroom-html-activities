// One way to draw the evidence, used by the learner's growth page, the teacher view and the demonstration.
import { html } from "../../util.js";
import { FEEDBACK_DIMENSIONS } from "../model.js";
import { STATUS, interpretations, summarize } from "../evidence.js";
import { OUTCOMES } from "../support.js";
import { t } from "./common.js";

const SHAPE = {
  independent: "●",
  shown: "●",
  "low-reliance": "●",
  improved: "●",
  supported: "◐",
  mixed: "◐",
  unchanged: "◐",
  "needs-practice": "◐",
  "not-yet": "○",
  insufficient: "…",
};

export function dimensionsHTML(I, summary, { caption } = {}) {
  return html`<table class="cy-evidence">
    <caption>
      ${caption || I.T("Evidence from this lesson, one dimension at a time", "Evidencia de esta lección, una dimensión a la vez")}
    </caption>
    <thead>
      <tr>
        <th scope="col">${I.T("Dimension", "Dimensión")}</th>
        <th scope="col">${I.T("What the evidence shows", "Lo que muestra la evidencia")}</th>
        <th scope="col">${I.T("Based on", "Basado en")}</th>
      </tr>
    </thead>
    <tbody>
      ${summary.dimensions.map(
        (d) =>
          html`<tr class="is-${d.status}">
            <th scope="row">${t(I, d.label)}</th>
            <td>
              <span class="cy-shape" aria-hidden="true">${SHAPE[d.status]}</span>
              ${t(I, STATUS[d.status])}
            </td>
            <td>
              ${d.n ? I.T(`${d.n} observation${d.n === 1 ? "" : "s"}`, `${d.n} observación${d.n === 1 ? "" : "es"}`) : "—"}
            </td>
          </tr>`,
      )}
    </tbody>
  </table>`;
}

const describeEvent = (I, e) => {
  const KIND = {
    check: ["Question", "Pregunta"],
    attempt: ["First answer", "Primera respuesta"],
    revision: ["Revision", "Revisión"],
    help: ["Asked for help", "Pidió ayuda"],
    rehearsal: ["Said it aloud", "Lo dijo en voz alta"],
    prediction: ["Prediction", "Predicción"],
    explore: ["Used the model", "Usó el modelo"],
    reflection: ["Reflection", "Reflexión"],
  };
  const met = Object.entries(e.dims || {})
    .filter(([, s]) => s === "met")
    .map(([id]) => FEEDBACK_DIMENSIONS.find((d) => d.id === id));
  return html`<strong>${I.T(...(KIND[e.kind] || [e.kind, e.kind]))}</strong> · ${e.stage || ""} ·
    ${e.level || ""}${e.kind === "check" ? html` · ${e.ok ? I.T("correct", "correcto") : I.T("not yet", "todavía no")}` : ""}${met.length ? html` · ${I.T("shown:", "se muestra:")} ${met.map((d, i) => html`${i ? ", " : ""}${t(I, d)}`)}` : ""}${e.misconception ? html` · <span class="cy-flag">${e.misconception}</span>` : ""}`;
};

export function interpretationsHTML(I, lesson, summary, events, { detail = true } = {}) {
  return html`<ul class="cy-reads">
    ${interpretations(summary, lesson).map(
      (r) =>
        html`<li>
          <p><strong>${t(I, r.text)}</strong></p>
          <p>${I.T("Next:", "Sigue:")} ${t(I, r.next)}</p>
          ${
            detail && r.evidence.length
              ? html`<details data-cy-fold="why-${r.id}">
                  <summary>
                    ${I.T("The evidence behind this", "La evidencia detrás de esto")}
                  </summary>
                  <ol>
                    ${events.filter((e) => r.evidence.includes(e.id)).map((e) => html`<li>${describeEvent(I, e)}</li>`)}
                  </ol>
                </details>`
              : ""
          }
        </li>`,
    )}
  </ul>`;
}

export function evidenceBlockHTML(I, lesson, events, opts = {}) {
  const summary = summarize(events);
  return html`<p class="cy-outcome">
      <strong>${I.T("Where it stands:", "Cómo va:")}</strong> ${t(I, OUTCOMES[summary.outcome.id])}
    </p>
    ${dimensionsHTML(I, summary)} ${interpretationsHTML(I, lesson, summary, events, opts)}
    <p class="fine">
      ${I.T("These are readings of this practice on this device. They are not scores, language proficiency levels, predictions or labels.", "Son lecturas de esta práctica en este dispositivo. No son calificaciones, niveles de dominio del idioma, predicciones ni etiquetas.")}
    </p>`;
}
