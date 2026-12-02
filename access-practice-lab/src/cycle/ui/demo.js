// The evaluator's walk-through: one made-up learner's journey, computed live by the same engines the lesson uses.
// Nothing here is read from, or written to, this device's records.
import { reviewMark } from "../../review/mark.js";
import { html } from "../../util.js";
import { summarize } from "../evidence.js";
import { analyzeProduction, compareAttempts } from "../feedback.js";
import { STAGE_COPY, contextOfStage } from "../model.js";
import { addEvent, recordAttempt } from "../store.js";
import { observations, recommendLevel } from "../support.js";
import { CYCLE, t, target } from "./common.js";
import { dimensionsHTML, interpretationsHTML } from "./evidence-view.js";
import { feedbackHTML } from "./produce.js";

/** Replay the first `count` demonstration steps into a throwaway record. Pure: the ledger is written nowhere. */
export function replay(lesson, demo, count = demo.steps.length) {
  const record = { events: [], drafts: {}, answers: {} };
  const analyses = [];
  const nowhere = { read: () => null, write: () => true };
  for (const step of demo.steps.slice(0, count)) {
    const now = new Date(Date.UTC(2026, 0, 4 + step.day, 14, analyses.length));
    if (step.kind === "check") {
      const item = lesson.stages[step.stage].checks.find((c) => c.id === step.item);
      const choice = item.choices.find((c) => c.id === step.choice);
      addEvent(
        record,
        {
          id: `demo-${step.id}`,
          kind: "check",
          stage: step.stage,
          task: item.id,
          domain: item.domain,
          context: contextOfStage(step.stage),
          level: step.level,
          ok: Boolean(choice.correct),
          misconception: choice.misconception || null,
        },
        now,
      );
      analyses.push({ step, item, choice });
    } else {
      const task = lesson.stages[step.stage].task;
      const analysis = analyzeProduction({ task, lesson, text: step.text, level: step.level });
      const event = recordAttempt(
        {
          record,
          lesson,
          task,
          stage: step.stage,
          context: contextOfStage(step.stage),
          analysis,
          level: step.level,
          kind: step.kind,
        },
        nowhere,
      );
      event.id = `demo-${step.id}`;
      event.t = now.toISOString();
      const before = (record.drafts[task.id] ||= []).at(-1);
      record.drafts[task.id].push({ text: step.text, level: step.level });
      analyses.push({
        step,
        task,
        analysis,
        compare: before
          ? compareAttempts(
              analyzeProduction({ task, lesson, text: before.text, level: before.level }),
              analysis,
            )
          : null,
      });
    }
  }
  return { record, analyses };
}

export function demoHTML({ I, lesson, demo, ui }) {
  const total = demo.steps.length + 1;
  const at = Math.min(Math.max(ui.demoStep, 0), total - 1);
  const { record, analyses } = replay(lesson, demo, Math.min(at + 1, demo.steps.length));
  const current = analyses.at(-1);
  const summary = summarize(record.events);
  const teacher = at === total - 1;
  const suggestion = recommendLevel(observations(record.events));
  return html`<header class="cy-head">
      <p class="cy-demo-flag" role="note">
        <strong>${I.T("Demonstration data", "Datos de demostración")}</strong> ${demo.label}
      </p>
      <h1>
        ${I.T("One learning journey, start to evidence", "Un recorrido de aprendizaje, del inicio a la evidencia")}
      </h1>
      <p>${demo.profile} ${I.T("Lesson:", "Lección:")} ${target(I, lesson.title)}.</p>
      <p class="fine">${reviewMark(I, "lp:cycle:demo-journey")}</p>
      <p>
        <a href="${CYCLE}">← ${I.T("All lessons", "Todas las lecciones")}</a> ·
        <a href="${CYCLE}/${lesson.id}">${I.T("Try the lesson yourself", "Prueba la lección")}</a> ·
        <a href="${CYCLE}/${lesson.id}/teacher">${I.T("Teacher plan", "Plan docente")}</a> ·
        <a href="${CYCLE}/${lesson.id}/family">${I.T("Family page", "Página para la familia")}</a>
      </p>
    </header>
    <ol class="cy-demo-steps">
      ${[
        ...demo.steps.map((s) => s.short),
        { en: "Teacher evidence", es: "Evidencia docente" },
      ].map(
        (label, i) =>
          html`<li>
            <button type="button" data-cy="demo:${i}" ${i === at ? 'aria-current="step"' : ""}>
              <span aria-hidden="true">${i + 1}</span> ${t(I, label)}
            </button>
          </li>`,
      )}
    </ol>
    <section class="cy-demo-now" aria-live="polite">
      ${
        teacher
          ? html`<h2>${I.T("What the teacher sees", "Lo que ve el docente")}</h2>
              ${interpretationsHTML(I, lesson, summary, record.events)}
              <p>
                <strong
                  >${I.T("Suggested language help next:", "Ayuda de lenguaje sugerida:")}</strong
                >
                ${suggestion.level} · ${t(I, suggestion.why)}
              </p>`
          : html`<h2>
                ${t(I, STAGE_COPY[current.step.stage])}:
                ${current.step.kind === "check" ? I.T("a question", "una pregunta") : current.step.kind === "revision" ? I.T("revision", "revisión") : I.T("an answer", "una respuesta")}
              </h2>
              <p class="cy-demo-note">${current.step.note}</p>
              ${
                current.item
                  ? html`<blockquote>
                      <p>${current.item.stem.en}</p>
                      <p>
                        <strong
                          >${typeof current.choice.text === "string" ? current.choice.text : current.choice.text.en}</strong
                        >
                        ·
                        ${current.choice.correct ? I.T("correct", "correcto") : I.T("not yet", "todavía no")}
                      </p>
                      <p>${current.choice.why.en}</p>
                    </blockquote>`
                  : html`<p class="fine">${current.task.prompt.en} · ${current.step.level}</p>
                      <blockquote><p>${current.step.text}</p></blockquote>
                      ${feedbackHTML(I, current.analysis, { compare: current.compare })}`
              }`
      }
      <div class="cy-actions">
        <button type="button" class="btn" data-cy="demo:${at - 1}" ${at === 0 ? "disabled" : ""}>
          ← ${I.T("Previous", "Anterior")}
        </button>
        <button
          type="button"
          class="btn btn-primary"
          data-cy="demo:${at + 1}"
          ${teacher ? "disabled" : ""}
        >
          ${I.T("Next", "Siguiente")} →
        </button>
      </div>
    </section>
    <section aria-label="${I.S("Evidence so far", "Evidencia hasta ahora")}">
      ${dimensionsHTML(I, summary, { caption: I.T("Evidence so far in this demonstration", "Evidencia hasta ahora en esta demostración") })}
    </section>
    <p class="fine">
      ${I.T("The feedback and evidence on this page are produced by the published rules from the sample text above. They show how the product works. They are not results from students and say nothing about learning gains.", "Los comentarios y la evidencia de esta página salen de las reglas publicadas a partir del texto de ejemplo. Muestran cómo funciona el producto. No son resultados de estudiantes ni dicen nada sobre aprendizaje.")}
    </p>`;
}
