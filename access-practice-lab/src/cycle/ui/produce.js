// Say it, write it, get one next step, make it better. The feedback comes from src/cycle/feedback.js; this file
// only draws it and records what happened.
import { recorderHTML } from "../../components.js";
import * as rec from "../../recorder.js";
import { announce, html, icon } from "../../util.js";
import { analyzeProduction, compareAttempts } from "../feedback.js";
import { FEEDBACK_DIMENSIONS, contextOfStage } from "../model.js";
import { addDraft, addEvent, recordAttempt } from "../store.js";
import { askForHelp } from "../support.js";
import { levelPickerHTML, plainText, promptHTML, supportsHTML, t, target } from "./common.js";

const STATUS_COPY = {
  met: { mark: "✓", en: "Shown", es: "Se muestra" },
  "not-yet": { mark: "→", en: "Next", es: "Sigue" },
  "not-checked": { mark: "–", en: "Not checked", es: "No se revisa" },
};
const GROUPS = {
  content: { en: "The ideas", es: "Las ideas" },
  language: { en: "How you said it", es: "Cómo lo dijiste" },
};
const recKey = (lesson, task) => `cycle:${lesson.id}:${task.id}`;

export function rehearsalHTML(I, lesson, stage, level, record) {
  const { rehearsal, task } = lesson.stages[stage];
  if (!rehearsal) return "";
  const frames = rehearsal.frames?.[level] || [];
  const done = record.events.some((e) => e.kind === "rehearsal" && e.task === task.id);
  return html`<section class="cy-rehearse" aria-labelledby="cy-rehearse-h">
    <h3 id="cy-rehearse-h">${icon("speaking")} ${I.T("1. Say it first", "1. Primero dilo")}</h3>
    ${promptHTML(I, rehearsal.prompt)}
    ${
      frames.length
        ? html`<ul class="cy-frames">
            ${frames.map((f) => html`<li lang="en">${f} <button type="button" class="ghost small" data-say="${f.replace(/_+/g, "…")}" aria-label="${I.S("Hear this frame", "Escuchar este marco")}">${icon("volume")}</button></li>`)}
          </ul>`
        : ""
    }
    <details class="cy-record" data-cy-fold="record">
      <summary>${I.T("Record yourself (optional)", "Grábate (opcional)")}</summary>
      ${recorderHTML(recKey(lesson, task), { recording: rec.isRecording(recKey(lesson, task)), activity: {} })}
    </details>
    <button type="button" class="btn" data-cy="rehearsed:${stage}" aria-pressed="${String(done)}">
      ${done ? "✓ " : ""}${I.T("I said it out loud", "Lo dije en voz alta")}
    </button>
  </section>`;
}

function dimensionHTML(I, dim) {
  const copy = STATUS_COPY[dim.status];
  const meta = FEEDBACK_DIMENSIONS.find((d) => d.id === dim.id);
  return html`<li class="cy-dim is-${dim.status}">
    <span class="cy-mark" aria-hidden="true">${copy.mark}</span>
    <div>
      <strong>${t(I, meta)}</strong> <span class="cy-status">${t(I, copy)}</span>
      ${dim.status === "not-yet" && dim.note ? html`<p>${t(I, dim.note)}</p>` : ""}
      ${dim.status === "not-checked" && dim.note ? html`<p class="fine">${t(I, dim.note)}</p>` : ""}
      ${dim.found?.length && dim.status === "met" && meta.group === "content" ? html`<p class="cy-quote" lang="en">“${dim.found[0]}”</p>` : ""}
      ${dim.found?.length && dim.id === "grammar" && dim.status === "not-yet" ? html`<p class="cy-quote" lang="en">“${dim.found[0]}”</p>` : ""}
    </div>
  </li>`;
}

export function feedbackHTML(I, analysis, { compare = null } = {}) {
  const dims = Object.entries(analysis.dims).map(([id, d]) => ({ id, ...d }));
  const group = (name) =>
    dims.filter(
      (d) =>
        FEEDBACK_DIMENSIONS.find((x) => x.id === d.id).group === name &&
        (d.status !== "not-checked" || d.note),
    );
  const gained = compare?.gained.map((id) => FEEDBACK_DIMENSIONS.find((d) => d.id === id)) || [];
  return html`<section class="cy-feedback" aria-labelledby="cy-fb-h" tabindex="-1">
    <h3 id="cy-fb-h">${I.T("What your answer shows", "Lo que muestra tu respuesta")}</h3>
    ${compare ? html`<p class="cy-gained" role="status">${gained.length ? html`<strong>${I.T("Your change added:", "Tu cambio añadió:")}</strong> ${gained.map((d, i) => html`${i ? ", " : ""}${t(I, d)}`)}.` : I.T("You revised. Try the next step below.", "Revisaste. Prueba el siguiente paso de abajo.")}</p>` : ""}
    ${
      analysis.next
        ? html`<div class="cy-next">
            <h4>${I.T("Your one next step", "Tu siguiente paso")}</h4>
            ${analysis.next.note ? html`<p><strong>${t(I, analysis.next.note)}</strong></p>` : ""}
            ${analysis.next.ask ? html`<p>${t(I, analysis.next.ask)}</p>` : ""}
            ${analysis.next.frame ? html`<p class="cy-frame-hint" lang="en">${analysis.next.frame.en}</p>` : ""}
            ${analysis.next.bank?.length ? html`<p class="fine">${I.T("Words you could use:", "Palabras que puedes usar:")} <span lang="en">${analysis.next.bank.join(", ")}</span></p>` : ""}
          </div>`
        : html`<div class="cy-next is-done">
            <h4>
              ${I.T("Everything this check looks for is there.", "Está todo lo que busca esta revisión.")}
            </h4>
            <p>
              ${I.T("Read it once more. Would a classmate understand it?", "Léelo una vez más. ¿Lo entendería un compañero?")}
            </p>
          </div>`
    }
    <div class="cy-dims">
      ${["content", "language"].map(
        (name) =>
          html`<section>
            <h4>${t(I, GROUPS[name])}</h4>
            <ul>
              ${group(name).map((d) => dimensionHTML(I, d))}
            </ul>
          </section>`,
      )}
    </div>
    <p class="fine">
      ${I.T("This automatic check looks for words and sentence patterns. It can miss a correct idea said another way. Your teacher decides.", "Esta revisión automática busca palabras y patrones de oración. Puede no reconocer una idea correcta dicha de otra manera. Tu docente decide.")}
    </p>
  </section>`;
}

/** Latest two analyses for a task, recomputed from the saved drafts so the wording follows the language setting. */
export function history(lesson, record, stage) {
  const task = lesson.stages[stage].task;
  const drafts = record.drafts[task.id] || [];
  const run = (d) =>
    analyzeProduction({ task, lesson, text: d.text, level: d.level, modality: d.modality });
  const latest = drafts.at(-1);
  const previous = drafts.at(-2);
  const analysis = latest ? run(latest) : null;
  return {
    task,
    drafts,
    analysis,
    compare: analysis && previous ? compareAttempts(run(previous), analysis) : null,
  };
}

export function produceHTML({ I, lesson, record, stage, level, suggestion, ui }) {
  const { task, drafts, analysis, compare } = history(lesson, record, stage);
  const locked = stage === "independent";
  const value = ui.text[task.id] ?? record.answers[`wip:${task.id}`] ?? drafts.at(-1)?.text ?? "";
  const modality = ui.modality[task.id] || "writing";
  const id = `cy-text-${task.id}`;
  return html`<section class="cy-produce">
    ${stage === "express" ? rehearsalHTML(I, lesson, stage, level, record) : ""}
    <h3>
      ${icon("writing")}
      ${stage === "express" ? I.T("2. Write it", "2. Escríbelo") : I.T("Explain", "Explica")}
    </h3>
    ${promptHTML(I, task.prompt)}
    ${levelPickerHTML(I, level, suggestion, { locked: locked && !record.answers[`help:${task.id}`] })}
    ${supportsHTML(I, lesson, task, level)}
    <fieldset class="cy-toggle">
      <legend>${I.T("How are you answering?", "¿Cómo respondes?")}</legend>
      <button
        type="button"
        data-cy="mode:${task.id}:writing"
        aria-pressed="${String(modality === "writing")}"
      >
        ${I.T("I am writing", "Escribo")}
      </button>
      <button
        type="button"
        data-cy="mode:${task.id}:speaking"
        aria-pressed="${String(modality === "speaking")}"
      >
        ${I.T("I said it; these are my words", "Lo dije; estas son mis palabras")}
      </button>
    </fieldset>
    <label for="${id}" class="cy-label"
      >${drafts.length ? I.T("Make your answer better", "Mejora tu respuesta") : I.T("Your answer", "Tu respuesta")}</label
    >
    <textarea
      id="${id}"
      data-cy-input="${task.id}"
      rows="6"
      maxlength="4000"
      autocomplete="off"
      spellcheck="false"
      data-nsr-ignore
    >
${value}</textarea>
    <p class="fine">
      ${I.T("English, Spanish or both are welcome. Your words stay on this device.", "Puedes usar inglés, español o los dos. Tus palabras se quedan en este dispositivo.")}
    </p>
    <div class="cy-actions">
      <button type="button" class="btn btn-primary" data-cy="submit:${stage}">
        ${drafts.length ? I.T("Check my new version", "Revisar mi nueva versión") : I.T("Check my answer", "Revisar mi respuesta")}
      </button>
      <button type="button" class="ghost" data-cy="help:${stage}">
        ${icon("list")} ${I.T("I need more help", "Necesito más ayuda")}
      </button>
    </div>
    ${record.answers[`help:${task.id}`] ? html`<p class="cy-note" role="status">${t(I, task.reasoningAsk || task.functionAsk)} ${I.T("Asking for help is part of learning. It does not count against you.", "Pedir ayuda es parte de aprender. No cuenta en tu contra.")}</p>` : ""}
    ${analysis ? feedbackHTML(I, analysis, { compare }) : ""}
    ${drafts.length > 1 ? firstVersionHTML(I, drafts) : ""}
  </section>`;
}

export function firstVersionHTML(I, drafts) {
  return html`<details class="cy-compare" data-cy-fold="compare">
    <summary>${I.T("Compare with my first version", "Comparar con mi primera versión")}</summary>
    <div class="cy-two">
      <figure>
        <figcaption>${I.T("First", "Primera")}</figcaption>
        <p>${drafts[0].text}</p>
      </figure>
      <figure>
        <figcaption>${I.T("Now", "Ahora")}</figcaption>
        <p>${drafts.at(-1).text}</p>
      </figure>
    </div>
  </details>`;
}

/** Submit, help, rehearsal and support-chip actions. Returns true when the screen must be redrawn. */
export function produceAction(parts, { I, lesson, record, level, ui, root }) {
  const [verb, first, second] = parts;
  const taskById = (id) => Object.values(lesson.stages).find((s) => s.task?.id === id)?.task;
  if (verb === "mode") {
    ui.modality[first] = second;
    return true;
  }
  if (verb === "frame" || verb === "word") {
    const task = taskById(first);
    const text =
      verb === "frame" ? task.frames[level][Number(second)] : task.wordBank[level][Number(second)];
    const area = root.querySelector(`[data-cy-input="${first}"]`);
    if (!area || !text) return false;
    const joiner = !area.value || /\s$/.test(area.value) ? "" : " ";
    area.value = `${area.value}${joiner}${text}`;
    ui.text[first] = area.value;
    record.answers[`wip:${first}`] = area.value;
    area.focus();
    area.setSelectionRange(area.value.length, area.value.length);
    announce(I.S(`Added: ${text}`, `Añadido: ${text}`), { toast: false });
    return false;
  }
  const stage = first;
  const task = lesson.stages[stage]?.task;
  if (!task) return false;
  if (verb === "rehearsed") {
    if (!record.events.some((e) => e.kind === "rehearsal" && e.task === task.id))
      addEvent(record, { kind: "rehearsal", stage, task: task.id, level });
    return true;
  }
  if (verb === "help") {
    const asked = askForHelp(level);
    record.answers[`help:${task.id}`] = true;
    addEvent(record, { kind: "help", stage, task: task.id, level });
    if (stage === "independent") record.answers["level:independent"] = "light";
    else record.level = asked.level;
    announce(I.S("More help is open.", "Hay más ayuda abierta."));
    return true;
  }
  if (verb !== "submit") return false;
  const text = (root.querySelector(`[data-cy-input="${task.id}"]`)?.value || "").trim();
  if (!text) {
    announce(I.S("Write or type your words first.", "Primero escribe tus palabras."), {
      tone: "warn",
    });
    return false;
  }
  const drafts = record.drafts[task.id] || [];
  if (drafts.at(-1)?.text === text) {
    announce(
      I.S(
        "This is the same as your last version. Change something first.",
        "Es igual a tu última versión. Cambia algo primero.",
      ),
      { tone: "warn" },
    );
    return false;
  }
  const modality = ui.modality[task.id] || "writing";
  const used = level === "independent" ? "independent" : level;
  const analysis = analyzeProduction({ task, lesson, text, level: used, modality });
  const kind = drafts.length ? "revision" : "attempt";
  addDraft(record, task.id, { text, level: used, modality, kind });
  const supports =
    used === "independent"
      ? {}
      : {
          frames: Boolean(task.frames?.[used]?.length),
          bank: Boolean(task.wordBank?.[used]?.length),
          model: used === "substantial" && Boolean(task.example),
        };
  recordAttempt({
    record,
    lesson,
    task,
    stage,
    context: contextOfStage(stage),
    analysis,
    level: used,
    kind,
    helped: record.answers[`help:${task.id}`],
    supports,
    modality,
  });
  delete ui.text[task.id];
  delete record.answers[`wip:${task.id}`];
  ui.focus = ".cy-feedback";
  announce(
    analysis.next
      ? I.S(
          `Checked. Next step: ${plainText(I, analysis.next.ask || analysis.next.note)}`,
          `Revisado. Siguiente paso: ${plainText(I, analysis.next.ask || analysis.next.note)}`,
        )
      : I.S(
          "Checked. Everything this check looks for is there.",
          "Revisado. Está todo lo que busca esta revisión.",
        ),
    { toast: false },
  );
  return true;
}
