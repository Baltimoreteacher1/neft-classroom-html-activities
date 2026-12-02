// The student's path through one lesson: six steps, any order, one purpose per screen.
import { announce, html } from "../../util.js";
import { LEVELS, SHORT_PATH, STAGES, STAGE_COPY } from "../model.js";
import { addEvent } from "../store.js";
import { observations, recommendLevel } from "../support.js";
import {
  CYCLE,
  disciplineTag,
  levelPickerHTML,
  plainText,
  promptHTML,
  reviewNoteHTML,
  stageRailHTML,
  t,
  target,
  vocabularyHTML,
} from "./common.js";
import { modelAction, modelHTML } from "./models.js";
import { feedbackHTML, firstVersionHTML, history, produceAction, produceHTML } from "./produce.js";

export const stagesFor = (path) => (path === "short" ? SHORT_PATH : STAGES);

export function suggestionFor(record, pin) {
  return recommendLevel(observations(record.events), { pin });
}

/** The language-help level in force on a stage. Independent work starts with the supports put away. */
export function levelFor(record, stage, pin) {
  if (stage === "independent") return LEVELS.includes(record.answers["level:independent"]) ? record.answers["level:independent"] : "independent";
  return pin || (LEVELS.includes(record.level) ? record.level : suggestionFor(record, pin).level);
}

export function doneStages(lesson, record) {
  const done = new Set();
  const checked = (stage) =>
    (lesson.stages[stage]?.checks || []).every((c) => record.events.some((e) => e.task === c.id));
  const wrote = (stage) => Boolean(record.drafts[lesson.stages[stage].task.id]?.length);
  if (checked("access")) done.add("access");
  if (checked("investigate")) done.add("investigate");
  if (wrote("express")) done.add("express");
  if ((record.drafts[lesson.stages.express.task.id]?.length || 0) > 1) done.add("refine");
  if (wrote("transfer")) done.add("transfer");
  if (wrote("independent")) done.add("independent");
  return done;
}

function checkHTML(I, record, item) {
  const answer = record.answers[item.id] || {};
  const chosen = item.choices.find((c) => c.id === answer.pick);
  const checked = answer.checked && chosen;
  return html`<fieldset class="cy-check">
    <legend>${target(I, item.stem)}</legend>
    <button type="button" class="ghost small" data-say="${item.stem.en}">
      ${I.T("Hear the question", "Escuchar la pregunta")}
    </button>
    <div class="cy-choices">
      ${item.choices.map(
        (c) =>
          html`<label
            class="cy-choice ${checked && c.id === answer.pick ? (c.correct ? "is-right" : "is-again") : ""}"
          >
            <input
              type="radio"
              name="${item.id}"
              value="${c.id}"
              data-cy="pickc:${item.id}:${c.id}"
              ${c.id === answer.pick ? "checked" : ""}
            />
            <span>${target(I, c.text)}</span>
          </label>`,
      )}
    </div>
    <button type="button" class="btn" data-cy="checkc:${item.id}">
      ${I.T("Check", "Revisar")}
    </button>
    <p class="cy-why ${checked ? (chosen.correct ? "is-right" : "is-again") : ""}" role="status">
      ${checked ? html`<strong>${chosen.correct ? I.T("Yes.", "Sí.") : I.T("Not yet.", "Todavía no.")}</strong> ${target(I, chosen.why)}` : ""}
    </p>
  </fieldset>`;
}

function predictionHTML(I, record, prediction) {
  if (!prediction) return "";
  const pick = record.answers[prediction.id]?.pick;
  return html`<fieldset class="cy-check cy-predict">
    <legend>${target(I, prediction.stem)}</legend>
    <div class="cy-choices">
      ${prediction.choices.map((c) => html`<button type="button" class="cy-choice-btn" data-cy="predict:${prediction.id}:${c.id}" aria-pressed="${String(pick === c.id)}">${target(I, c.text)}</button>`)}
    </div>
    <p class="cy-why" role="status">${pick ? target(I, prediction.reveal) : ""}</p>
  </fieldset>`;
}

const checksHTML = (I, record, stage) =>
  (stage.checks || []).map((item) => checkHTML(I, record, item));

function refineHTML(args) {
  const { I, lesson, record, ui } = args;
  const { task, drafts, analysis, compare } = history(lesson, record, "express");
  if (!drafts.length)
    return html`<div class="cy-empty">
      <p>
        ${I.T("Write your first answer in Express. Then come back here to make it stronger.", "Escribe tu primera respuesta en Expresar. Luego vuelve aquí para mejorarla.")}
      </p>
      <button type="button" class="btn btn-primary" data-cy="stage:express">
        ${I.T("Go to Express", "Ir a Expresar")}
      </button>
    </div>`;
  const level = args.level;
  const value = ui.text[task.id] ?? record.answers[`wip:${task.id}`] ?? drafts.at(-1).text;
  return html`<section class="cy-produce">
    ${promptHTML(I, task.prompt)} ${feedbackHTML(I, analysis, { compare })}
    ${levelPickerHTML(I, level, args.suggestion)}
    <label for="cy-refine" class="cy-label"
      >${I.T("Change one thing from the next step", "Cambia una cosa según el siguiente paso")}</label
    >
    <textarea
      id="cy-refine"
      data-cy-input="${task.id}"
      rows="6"
      maxlength="4000"
      autocomplete="off"
      data-nsr-ignore
    >
${value}</textarea>
    <div class="cy-actions">
      <button type="button" class="btn btn-primary" data-cy="submit:express">
        ${I.T("Check my new version", "Revisar mi nueva versión")}
      </button>
    </div>
    ${drafts.length > 1 ? firstVersionHTML(I, drafts) : ""}
  </section>`;
}

function stageBody(args) {
  const { I, lesson, record, stage } = args;
  const data = lesson.stages[stage];
  const model = (name, extra = {}) =>
    modelHTML({ I, record, model: lesson.stages[name].model, stage: name, ...extra });
  switch (stage) {
    case "access":
      return html`${promptHTML(I, data.prompt)}${model("access", { static: !["story"].includes(data.model.type) })}${vocabularyHTML(I, lesson, { open: args.level === "substantial" })}${checksHTML(I, record, data)}`;
    case "investigate":
      return html`${promptHTML(I, data.prompt)}${predictionHTML(I, record, data.prediction)}${model("investigate")}${checksHTML(I, record, data)}${vocabularyHTML(I, lesson)}`;
    case "express":
      return html`<div class="cy-work">
        <div class="cy-ref">${referenceHTML(args, "express")}</div>
        ${produceHTML(args)}
      </div>`;
    case "refine":
      return html`<div class="cy-work">
        <div class="cy-ref">${referenceHTML(args, "express")}</div>
        ${refineHTML(args)}
      </div>`;
    default:
      return html`<div class="cy-situation">${promptHTML(I, data.prompt)}</div>
        ${checksHTML(I, record, data)}
        <div class="cy-work">
          <div class="cy-ref">${referenceHTML(args, stage)}</div>
          ${produceHTML(args)}
        </div>`;
  }
}

/** What stays beside the writing box: the model or text of this lesson, and the words. */
function referenceHTML({ I, lesson, record }, stage) {
  const own = lesson.stages[stage].model;
  const base = lesson.stages.investigate.model;
  // On a new or independent task the lesson's earlier picture would describe a different problem.
  const show = own || (stage === "express" ? base : null);
  const modelStage = own ? stage : "investigate";
  return html`${show ? modelHTML({ I, record, model: show, stage: modelStage, static: show.type !== "story" }) : ""}${vocabularyHTML(I, lesson)}`;
}

export function studentHTML({ I, lesson, data, record, ui, pin, path }) {
  const stages = stagesFor(path);
  const stage = stages.includes(record.stage) ? record.stage : stages[0];
  const level = levelFor(record, stage, pin);
  const suggestion = suggestionFor(record, pin);
  const index = stages.indexOf(stage);
  const done = doneStages(lesson, record);
  const args = { I, lesson, data, record, ui, stage, level, suggestion };
  return html`<header class="cy-head">
      ${disciplineTag(I, lesson)}
      <h1>${target(I, lesson.title)}</h1>
      <dl class="cy-goals">
        <div>
          <dt>${I.T("Content goal", "Meta de contenido")}</dt>
          <dd>${target(I, lesson.objectives.content)}</dd>
        </div>
        <div>
          <dt>${I.T("Language goal", "Meta de lenguaje")}</dt>
          <dd>${target(I, lesson.objectives.language)}</dd>
        </div>
      </dl>
    </header>
    ${stageRailHTML(I, stages, stage, done)}
    <section class="cy-stage cy-stage-${stage}" aria-labelledby="cy-stage-h">
      <header>
        <h2 id="cy-stage-h" tabindex="-1">${t(I, STAGE_COPY[stage])}</h2>
        <p>${t(I, STAGE_COPY[stage].why)}</p>
      </header>
      ${stageBody(args)}
    </section>
    <nav class="cy-foot" aria-label="${I.S("Move between steps", "Cambiar de paso")}">
      ${index > 0 ? html`<button type="button" class="btn" data-cy="stage:${stages[index - 1]}">← ${t(I, STAGE_COPY[stages[index - 1]])}</button>` : html`<span></span>`}
      ${index < stages.length - 1 ? html`<button type="button" class="btn btn-primary" data-cy="stage:${stages[index + 1]}">${t(I, STAGE_COPY[stages[index + 1]])} →</button>` : html`<a class="btn btn-primary" href="${CYCLE}/${lesson.id}/growth">${I.T("See my growth", "Ver mi progreso")}</a>`}
    </nav>
    <p class="cy-links">
      <a href="${CYCLE}/${lesson.id}/growth">${I.T("My growth", "Mi progreso")}</a> ·
      <a href="${CYCLE}/${lesson.id}/family">${I.T("For my family", "Para mi familia")}</a> ·
      <a href="${CYCLE}">${I.T("All learning cycle lessons", "Todas las lecciones del ciclo")}</a>
    </p>
    ${reviewNoteHTML(I, lesson)}`;
}

export function studentAction(parts, args) {
  const { I, lesson, record, ui, pin, path } = args;
  const [verb, first, second] = parts;
  const stages = stagesFor(path);
  const stage = stages.includes(record.stage) ? record.stage : stages[0];
  const level = levelFor(record, stage, pin);
  if (verb === "stage") {
    if (!STAGES.includes(first)) return false;
    record.stage = first;
    ui.focus = "#cy-stage-h";
    ui.scroll = true;
    return true;
  }
  if (verb === "level") {
    if (stage === "independent") record.answers["level:independent"] = first;
    else record.level = first;
    // Choosing more help on independent work is recorded, so the evidence says "with help".
    const task = lesson.stages[stage]?.task;
    if (stage === "independent" && first !== "independent" && task)
      addEvent(record, { kind: "help", stage, task: task.id, level: first });
    return true;
  }
  if (verb === "pickc") {
    record.answers[first] = { pick: second, checked: false };
    return false;
  }
  if (verb === "checkc") {
    const found = STAGES.flatMap((s) =>
      (lesson.stages[s]?.checks || []).map((item) => ({ s, item })),
    ).find((x) => x.item.id === first);
    const pick = args.root.querySelector(`input[name="${first}"]:checked`)?.value;
    if (!found || !pick) {
      announce(I.S("Choose an answer first.", "Primero elige una respuesta."), { tone: "warn" });
      return false;
    }
    const choice = found.item.choices.find((c) => c.id === pick);
    record.answers[first] = { pick, checked: true };
    addEvent(record, {
      kind: "check",
      stage: found.s,
      task: first,
      domain: found.item.domain,
      context:
        found.s === "transfer"
          ? "transfer"
          : found.s === "independent"
            ? "independent"
            : "familiar",
      level: levelFor(record, found.s, pin),
      ok: Boolean(choice.correct),
      misconception: choice.misconception || null,
    });
    announce(
      `${choice.correct ? I.S("Yes.", "Sí.") : I.S("Not yet.", "Todavía no.")} ${plainText(I, choice.why)}`,
      { toast: false },
    );
    return true;
  }
  if (verb === "predict") {
    record.answers[first] = { pick: second };
    addEvent(record, { kind: "prediction", stage: "investigate", task: first, level });
    return true;
  }
  if (["x", "view", "set", "run", "mark", "marks-check", "pick", "picks-check"].includes(verb))
    return modelAction(parts, { I, record, lesson, level });
  return produceAction(parts, { ...args, level });
}
