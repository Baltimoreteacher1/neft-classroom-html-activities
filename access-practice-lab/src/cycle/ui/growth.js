// The learner's growth page: their own work side by side. First and revised, with help and on their own, familiar
// and new, earlier and later. No ranks, points or counts to compare with anyone.
import { announce, formatDate, html } from "../../util.js";
import { plainProgress, summarize } from "../evidence.js";
import { STAGE_COPY, produceTasks } from "../model.js";
import { addEvent, cleanAlias, deleteLesson, exportEvidence } from "../store.js";
import { CYCLE, disciplineTag, t, target } from "./common.js";
import { evidenceBlockHTML } from "./evidence-view.js";
import { downloadText } from "./export.js";

export const REFLECTIONS = Object.freeze([
  {
    id: "changed",
    en: "What did you change, and why did it help?",
    es: "¿Qué cambiaste y por qué ayudó?",
  },
  { id: "hard", en: "What was hard? What helped you?", es: "¿Qué fue difícil? ¿Qué te ayudó?" },
  {
    id: "next",
    en: "Where else could you use this idea?",
    es: "¿Dónde más podrías usar esta idea?",
  },
]);

const LEVEL = {
  substantial: ["with more help", "con más ayuda"],
  light: ["with a little help", "con un poco de ayuda"],
  independent: ["on my own", "por mi cuenta"],
};

const card = (I, title, draft) =>
  html`<figure class="cy-artifact">
    <figcaption>
      <strong>${title}</strong
      ><span
        >${draft ? html`${I.T(...(LEVEL[draft.level] || LEVEL.light))} · ${formatDate(String(draft.t).slice(0, 10), { month: "short", day: "numeric" })}` : ""}</span
      >
    </figcaption>
    ${draft ? html`<p>${draft.text}</p>` : html`<p class="fine">${I.T("Nothing here yet.", "Todavía no hay nada.")}</p>`}
  </figure>`;

const pair = (I, id, title, why, a, b) =>
  html`<section class="cy-pair" aria-labelledby="cy-pair-${id}">
    <h3 id="cy-pair-${id}">${title}</h3>
    <p class="fine">${why}</p>
    <div class="cy-two">${a}${b}</div>
  </section>`;

export function artifacts(lesson, record) {
  const rows = produceTasks(lesson).flatMap(({ stage, task }) =>
    (record.drafts[task.id] || []).map((d) => ({ ...d, stage, task: task.id })),
  );
  rows.sort((a, b) => String(a.t).localeCompare(String(b.t)));
  const of = (stage) => rows.filter((r) => r.stage === stage);
  const express = of("express");
  return {
    all: rows,
    first: express[0],
    revised: express.length > 1 ? express.at(-1) : undefined,
    supported: rows.filter((r) => r.level !== "independent").at(-1),
    independent: rows.filter((r) => r.level === "independent").at(-1),
    familiar: express.at(-1),
    transfer: of("transfer").at(-1),
    earliest: rows[0],
    latest: rows.length > 1 ? rows.at(-1) : undefined,
  };
}

export function growthHTML({ I, lesson, data, record }) {
  const a = artifacts(lesson, record);
  const progress = plainProgress(summarize(record.events));
  return html`<header class="cy-head">
      ${disciplineTag(I, lesson)}
      <h1>${I.T("My growth", "Mi progreso")}: ${target(I, lesson.title)}</h1>
      <p>
        <a href="${CYCLE}/${lesson.id}">← ${I.T("Back to the lesson", "Volver a la lección")}</a>
      </p>
    </header>
    ${
      a.all.length
        ? html`<section class="cy-progress">
              <h2>${I.T("What you showed", "Lo que mostraste")}</h2>
              <ul>
                ${progress.lines.map((l) => html`<li>${t(I, l)}</li>`)}
              </ul>
              <p><strong>${t(I, progress.next)}</strong></p>
            </section>
            <h2>${I.T("My work, side by side", "Mi trabajo, lado a lado")}</h2>
            ${pair(I, "revise", I.T("First try and revision", "Primer intento y revisión"), I.T("Same question, before and after feedback.", "La misma pregunta, antes y después del comentario."), card(I, I.T("First", "Primero"), a.first), card(I, I.T("Revised", "Revisado"), a.revised))}
            ${pair(I, "alone", I.T("With help and on my own", "Con ayuda y por mi cuenta"), I.T("These may be different questions, so compare the ideas, not the length.", "Pueden ser preguntas distintas: compara las ideas, no el largo."), card(I, I.T("With help", "Con ayuda"), a.supported), card(I, I.T("On my own", "Por mi cuenta"), a.independent))}
            ${pair(I, "transfer", I.T("Familiar and new", "Conocido y nuevo"), I.T("The same idea in two situations.", "La misma idea en dos situaciones."), card(I, I.T(STAGE_COPY.express.en, STAGE_COPY.express.es), a.familiar), card(I, I.T(STAGE_COPY.transfer.en, STAGE_COPY.transfer.es), a.transfer))}
            ${pair(I, "time", I.T("Earlier and later", "Antes y después"), I.T("Your first and your newest work in this lesson.", "Tu primer trabajo y el más reciente de esta lección."), card(I, I.T("Earlier", "Antes"), a.earliest), card(I, I.T("Later", "Después"), a.latest))}`
        : html`<div class="cy-empty">
            <p>
              ${I.T("Your work appears here after your first answer.", "Tu trabajo aparece aquí después de tu primera respuesta.")}
            </p>
            <a class="btn btn-primary" href="${CYCLE}/${lesson.id}"
              >${I.T("Open the lesson", "Abrir la lección")}</a
            >
          </div>`
    }
    <section class="cy-reflect">
      <h2>${I.T("Think about it", "Piensa")}</h2>
      <label for="cy-reflect-q">${I.T("Choose a question", "Elige una pregunta")}</label>
      <select id="cy-reflect-q" data-cy-reflect-q>
        ${REFLECTIONS.map((r) => html`<option value="${r.id}">${I.S(r.en, r.es)}</option>`)}
      </select>
      <label for="cy-reflect-t">${I.T("Your answer", "Tu respuesta")}</label>
      <textarea id="cy-reflect-t" rows="3" maxlength="600" data-nsr-ignore></textarea>
      <button type="button" class="btn" data-cy="reflect">
        ${I.T("Save my reflection", "Guardar mi reflexión")}
      </button>
      ${
        record.reflections.length
          ? html`<ul class="cy-reflections">
              ${record.reflections.map(
                (r) =>
                  html`<li>
                    <span class="fine"
                      >${t(
                        I,
                        REFLECTIONS.find((x) => x.id === r.q),
                      )}</span
                    ><br />${r.text}
                  </li>`,
              )}
            </ul>`
          : ""
      }
    </section>
    <details class="cy-detail" data-cy-fold="detail">
      <summary>${I.T("Details for my teacher", "Detalles para mi docente")}</summary>
      ${evidenceBlockHTML(I, lesson, record.events)}
    </details>
    <section class="cy-share">
      <h2>${I.T("Share or delete", "Compartir o borrar")}</h2>
      <p>
        ${I.T("Nothing is sent anywhere. A file is saved to this device, and you decide who gets it.", "No se envía nada. Se guarda un archivo en este dispositivo y tú decides quién lo recibe.")}
      </p>
      <label for="cy-alias">${I.T("My code (not my name)", "Mi código (no mi nombre)")}</label>
      <input
        id="cy-alias"
        type="text"
        data-cy-alias
        maxlength="12"
        autocomplete="off"
        value="${data.alias}"
        placeholder="S-07"
        data-nsr-ignore
      />
      <label class="cy-checkline"
        ><input type="checkbox" id="cy-include" />
        ${I.T("Include the words I wrote", "Incluir lo que escribí")}</label
      >
      <div class="cy-actions">
        <button type="button" class="btn" data-cy="export">
          ${I.T("Save my evidence file", "Guardar mi archivo de evidencia")}
        </button>
        <button type="button" class="ghost" data-cy="delete">
          ${record.answers.confirmDelete ? I.T("Press again to delete this lesson's work", "Presiona otra vez para borrar el trabajo de esta lección") : I.T("Delete my work for this lesson", "Borrar mi trabajo de esta lección")}
        </button>
      </div>
    </section>`;
}

export function growthAction(parts, { I, lesson, data, record, root }) {
  const [verb] = parts;
  if (verb === "reflect") {
    const text = root.querySelector("#cy-reflect-t")?.value.trim();
    if (!text) {
      announce(I.S("Write a few words first.", "Primero escribe algunas palabras."), {
        tone: "warn",
      });
      return false;
    }
    const q = root.querySelector("[data-cy-reflect-q]")?.value || "changed";
    record.reflections = [
      ...record.reflections,
      { q, text: text.slice(0, 600), t: new Date().toISOString() },
    ].slice(-12);
    addEvent(record, { kind: "reflection", stage: record.stage, task: `reflect:${q}` });
    announce(I.S("Saved.", "Guardado."), { tone: "success" });
    return true;
  }
  if (verb === "export") {
    data.alias = cleanAlias(root.querySelector("#cy-alias")?.value);
    const out = exportEvidence(data, lesson.id, {
      includeText: root.querySelector("#cy-include")?.checked,
    });
    downloadText(
      `evidence-${lesson.id}-${data.alias || "learner"}.json`,
      JSON.stringify(out, null, 2),
      "application/json",
    );
    announce(I.S("Evidence file saved.", "Archivo de evidencia guardado."), { tone: "success" });
    return true;
  }
  if (verb === "delete") {
    // Two presses instead of a browser dialog.
    if (!record.answers.confirmDelete) {
      record.answers.confirmDelete = true;
      return true;
    }
    deleteLesson(data, lesson.id);
    announce(I.S("Your work for this lesson was deleted.", "Se borró tu trabajo de esta lección."));
    return "deleted";
  }
  return false;
}
