// Co-teaching view: one lesson, one setting, a plan that is ready to use; and the evidence, from this device or from
// files students saved. Files are read in the browser and are not stored or sent.
import { announce, copyText, html } from "../../util.js";
import { interpretations, summarize } from "../evidence.js";
import { LEVELS, LEVEL_COPY, STAGE_COPY } from "../model.js";
import { parseEvidence } from "../store.js";
import { STATUS } from "../evidence.js";
import { observations, recommendLevel } from "../support.js";
import { CYCLE, disciplineTag, plainText, reviewNoteHTML, t, target } from "./common.js";
import { evidenceBlockHTML } from "./evidence-view.js";
import { planResource, saveResource, shareLink } from "./export.js";

const TABS = [
  { id: "plan", en: "Plan", es: "Plan" },
  { id: "evidence", en: "Evidence", es: "Evidencia" },
];

function planHTML(I, lesson, plan, ui) {
  const setting = plan.settings.find((s) => s.id === ui.setting) || plan.settings[0];
  const list = (items) =>
    html`<ul>
      ${items.map((x) => html`<li>${target(I, x)}</li>`)}
    </ul>`;
  const block = (id, title, body, open = false) =>
    html`<details class="cy-block" ${open ? "open" : ""} data-cy-fold="${id}">
      <summary>${title}</summary>
      ${body}
    </details>`;
  return html`<div
      class="cy-settings"
      role="group"
      aria-label="${I.S("Teaching setting", "Contexto de enseñanza")}"
    >
      ${plan.settings.map((s) => html`<button type="button" data-cy="setting:${s.id}" aria-pressed="${String(s.id === setting.id)}">${target(I, s.name)}</button>`)}
    </div>
    <article class="cy-plan">
      <h2>
        ${target(I, setting.name)} ·
        ${I.T(`${setting.minutes} minutes`, `${setting.minutes} minutos`)}
      </h2>
      <p class="cy-focus">${target(I, setting.focus)}</p>
      <div class="cy-actions">
        <button type="button" class="btn btn-primary" data-cy="docx:${setting.id}">
          ${I.T("Word (editable)", "Word (editable)")}
        </button>
        <button type="button" class="btn" data-cy="print-plan:${setting.id}">
          ${I.T("Print or save as PDF", "Imprimir o guardar PDF")}
        </button>
        <button type="button" class="ghost" data-cy="copy-student">
          ${I.T("Copy student link", "Copiar enlace del estudiante")}
        </button>
        <button type="button" class="ghost" data-cy="copy-short">
          ${I.T("Copy short-path link", "Copiar enlace corto")}
        </button>
        <a class="ghost" href="${CYCLE}/${lesson.id}/family"
          >${I.T("Family page", "Página para la familia")}</a
        >
      </div>
      <ol class="cy-steps">
        ${setting.steps.map((s) => html`<li>${target(I, s)}</li>`)}
      </ol>
      <table class="cy-roles">
        <caption>
          ${I.T("Who does what", "Quién hace qué")}
        </caption>
        <tbody>
          ${setting.roles.map(
            (r) =>
              html`<tr>
                <th scope="row">${target(I, r.who)}</th>
                <td>${target(I, r.does)}</td>
              </tr>`,
          )}
        </tbody>
      </table>
      ${block(
        "goals",
        I.T("Goals and alignment", "Metas y alineación"),
        html`<p>
            <strong>${I.T("Content", "Contenido")}:</strong> ${target(I, lesson.objectives.content)}
          </p>
          <p>
            <strong>${I.T("Language", "Lenguaje")}:</strong>
            ${target(I, lesson.objectives.language)}
          </p>
          <ul>
            ${lesson.contentStandards.map((s) => html`<li><strong>${s.code}</strong> ${s.summary} <span class="fine">(${s.framework})</span></li>`)}
            <li>${lesson.eld.expectations.join(", ")} · ${lesson.eld.keyUses.join(", ")}</li>
          </ul>
          <p class="fine">
            ${lesson.curriculum.program} ·
            ${lesson.curriculum.unit.title}${lesson.curriculum.lesson ? html` · ${lesson.curriculum.lesson.id} ${lesson.curriculum.lesson.title}` : ""}.
            ${lesson.curriculum.note || ""}
            ${I.T("The WIDA mapping was written by the author and has not been reviewed by a WIDA-trained educator.", "La alineación con WIDA la escribió el autor y no la ha revisado un educador capacitado en WIDA.")}
          </p>`,
        true,
      )}
      ${block(
        "demands",
        I.T("Words and language demands", "Palabras y demandas de lenguaje"),
        html`<table>
            <thead>
              <tr>
                <th scope="col">${I.T("Word", "Palabra")}</th>
                <th scope="col" lang="es">Español</th>
                <th scope="col">${I.T("Meaning", "Significado")}</th>
              </tr>
            </thead>
            <tbody>
              ${lesson.vocabulary.map(
                (v) =>
                  html`<tr>
                    <th scope="row">${v.term}</th>
                    <td lang="es">${v.es}</td>
                    <td>${v.meaning.en}</td>
                  </tr>`,
              )}
            </tbody>
          </table>
          ${list([...lesson.demands.functions, ...lesson.demands.features, lesson.demands.discourse, lesson.demands.sentence, lesson.demands.wordPhrase])}
          <p>
            <strong>${I.T("Keep the demand", "Mantener la exigencia")}:</strong>
            ${target(I, lesson.cognitiveDemand.keep)}
          </p>`,
      )}
      ${block(
        "listen",
        I.T("What students might say", "Lo que pueden decir los estudiantes"),
        html`<table>
          <tbody>
            ${plan.expected.map(
              (e) =>
                html`<tr>
                  <th scope="row">${target(I, e.level)}</th>
                  <td>${target(I, e.says)}</td>
                </tr>`,
            )}
          </tbody>
        </table>`,
      )}
      ${block("moves", I.T("Talk moves", "Preguntas para conversar"), list(plan.talkMoves))}
      ${block(
        "misc",
        I.T("Likely misconceptions", "Errores de concepto probables"),
        html`<table>
          <thead>
            <tr>
              <th scope="col">${I.T("You may see", "Puede ver")}</th>
              <th scope="col">${I.T("Ask", "Pregunte")}</th>
            </tr>
          </thead>
          <tbody>
            ${lesson.misconceptions.map(
              (m) =>
                html`<tr>
                  <td>${target(I, m.label)}</td>
                  <td>${target(I, m.ask)}</td>
                </tr>`,
            )}
          </tbody>
        </table>`,
      )}
      ${block(
        "tasks",
        I.T("Rehearse, write, check, revise", "Ensayar, escribir, revisar, mejorar"),
        html`<p>
            <strong>${t(I, STAGE_COPY.express)}</strong>:
            ${target(I, lesson.stages.express.rehearsal.prompt)}
            ${target(I, lesson.stages.express.task.prompt)}
          </p>
          <p>
            <strong>${t(I, STAGE_COPY.transfer)}</strong>:
            ${target(I, lesson.stages.transfer.task.prompt)}
          </p>
          <p>
            <strong>${t(I, STAGE_COPY.independent)}</strong>:
            ${target(I, lesson.stages.independent.prompt)}
            ${target(I, lesson.stages.independent.task.prompt)}
          </p>
          ${list(plan.checks)}
          <p>${target(I, plan.revision)}</p>`,
      )}
      ${block(
        "next",
        I.T("Next steps from the evidence", "Siguientes pasos según la evidencia"),
        html`<table>
          <thead>
            <tr>
              <th scope="col">${I.T("If you see", "Si ve")}</th>
              <th scope="col">${I.T("Then", "Entonces")}</th>
            </tr>
          </thead>
          <tbody>
            ${plan.nextSteps.map(
              (n) =>
                html`<tr>
                  <td>${target(I, n.see)}</td>
                  <td>${target(I, n.then)}</td>
                </tr>`,
            )}
          </tbody>
        </table>`,
      )}
    </article>`;
}

function recommendationHTML(I, lesson, learner) {
  const suggestion = recommendLevel(observations(learner.events));
  return html`<section class="cy-recommend">
    <h3>
      ${I.T("Recommended language help", "Ayuda de lenguaje recomendada")}:
      ${t(I, LEVEL_COPY[suggestion.level])}
    </h3>
    <p>${t(I, suggestion.why)}</p>
    ${
      suggestion.basedOn.length
        ? html`<ul>
            ${suggestion.basedOn.map((b) => html`<li>${b.task}: ${b.success ? I.T("idea and reason shown", "idea y razón mostradas") : I.T("not both shown yet", "todavía no se muestran las dos")}${b.helped ? html` · ${I.T("asked for help", "pidió ayuda")}` : ""}</li>`)}
          </ul>`
        : ""
    }
    <p class="fine">
      ${I.T("A suggestion only. It never changes read-aloud, Spanish, text size or other access supports. To set a level yourself, send that student one of these links:", "Es solo una sugerencia. Nunca cambia la lectura en voz alta, el español, el tamaño del texto ni otros apoyos de acceso. Para fijar un nivel, envíe a ese estudiante uno de estos enlaces:")}
    </p>
    <div class="cy-actions">
      ${LEVELS.map((level) => html`<button type="button" class="ghost" data-cy="copy-level:${level}">${t(I, LEVEL_COPY[level])}</button>`)}
    </div>
  </section>`;
}

export function groupByNeed(lesson, learners) {
  const groups = new Map();
  for (const learner of learners)
    for (const read of interpretations(summarize(learner.events), lesson)) {
      if (!groups.has(read.id)) groups.set(read.id, { read, who: [] });
      groups.get(read.id).who.push(learner.alias);
    }
  return [...groups.values()];
}

function classHTML(I, lesson, learners, selected) {
  const rows = learners.map((l) => ({ ...l, summary: summarize(l.events) }));
  const groups = groupByNeed(lesson, learners);
  const GROUP = {
    concept: ["Revisit the concept", "Repasar el concepto"],
    language: ["Language for explaining", "Lenguaje para explicar"],
    fade: ["Practice with less help", "Practicar con menos ayuda"],
    home: ["Bridge from Spanish to English", "Pasar del español al inglés"], transfer: ["Try a new situation", "Probar una situación nueva"],
    ready: ["Shown today", "Se mostró hoy"],
    gather: ["Need more evidence", "Falta evidencia"],
  };
  return html`<section>
      <h3>
        ${I.T("Instructional groups for next time", "Grupos de enseñanza para la próxima vez")}
      </h3>
      <ul class="cy-groups">
        ${groups.map(
          (g) =>
            html`<li>
              <strong>${I.T(...GROUP[g.read.id])}</strong> <span>${g.who.join(", ")}</span>
              <p>${t(I, g.read.next)}</p>
            </li>`,
        )}
      </ul>
      <p class="fine">
        ${I.T("Groups describe today's evidence on this skill. Re-form them after the next task.", "Los grupos describen la evidencia de hoy en esta habilidad. Vuelva a formarlos después de la próxima tarea.")}
      </p>
    </section>
    <div
      class="cy-scroll"
      tabindex="0"
      role="region"
      aria-label="${I.S("Class evidence table", "Tabla de evidencia de la clase")}"
    >
      <table class="cy-evidence cy-class">
        <caption>
          ${I.T("Each learner, each dimension", "Cada estudiante, cada dimensión")}
        </caption>
        <thead>
          <tr>
            <th scope="col">${I.T("Code", "Código")}</th>
            ${rows[0]?.summary.dimensions.map((d) => html`<th scope="col">${t(I, d.label)}</th>`)}
          </tr>
        </thead>
        <tbody>
          ${rows.map(
            (r, i) =>
              html`<tr>
                <th scope="row">
                  <button
                    type="button"
                    class="ghost small"
                    data-cy="learner:${i}"
                    aria-pressed="${String(i === selected)}"
                  >
                    ${r.alias}
                  </button>
                </th>
                ${r.summary.dimensions.map((d) => html`<td class="is-${d.status}">${t(I, STATUS[d.status])}</td>`)}
              </tr>`,
          )}
        </tbody>
      </table>
    </div>`;
}

function evidenceHTML(I, lesson, record, ui, alias) {
  const local = record.events.length
    ? [{ alias: alias || I.S("This device", "Este dispositivo"), events: record.events }]
    : [];
  const learners = [...local, ...ui.imported.filter((x) => x.lesson === lesson.id)];
  const selected = Math.min(ui.learner, Math.max(0, learners.length - 1));
  const learner = learners[selected];
  return html`<section class="cy-import">
      <h2>${I.T("Evidence", "Evidencia")}</h2>
      <p>
        ${I.T("Add the evidence files students saved from their growth page. They are read here in your browser and disappear when you leave the page. Use codes, not names.", "Añada los archivos de evidencia que los estudiantes guardaron desde su página de progreso. Se leen aquí en su navegador y desaparecen al salir de la página. Use códigos, no nombres.")}
      </p>
      <label class="btn" for="cy-files"
        >${I.T("Choose evidence files", "Elegir archivos de evidencia")}</label
      >
      <input
        id="cy-files"
        class="visually-hidden"
        type="file"
        accept="application/json,.json"
        multiple
        data-cy-files
      />
      ${ui.importError ? html`<p class="cy-note" role="alert">${ui.importError}</p>` : ""}
    </section>
    ${
      learner
        ? html`${learners.length > 1 ? classHTML(I, lesson, learners, selected) : ""}
            <section aria-labelledby="cy-learner-h">
              <h2 id="cy-learner-h">${learner.alias}</h2>
              ${evidenceBlockHTML(I, lesson, learner.events)}${recommendationHTML(I, lesson, learner)}
            </section>`
        : html`<p class="cy-empty">
            ${I.T("No evidence yet. It appears after a student works on this lesson on this device, or when you add files.", "Todavía no hay evidencia. Aparece cuando un estudiante trabaja en esta lección en este dispositivo o cuando usted añade archivos.")}
          </p>`
    }`;
}

export function teacherHTML({ I, lesson, plan, data, record, ui }) {
  return html`<header class="cy-head">
      ${disciplineTag(I, lesson)}
      <h1>${I.T("Teach", "Enseñar")}: ${target(I, lesson.title)}</h1>
      <p>
        <a href="${CYCLE}">← ${I.T("All lessons", "Todas las lecciones")}</a> ·
        <a href="${CYCLE}/${lesson.id}"
          >${I.T("See the student lesson", "Ver la lección del estudiante")}</a
        >
      </p>
    </header>
    <div class="cy-tabs" role="group" aria-label="${I.S("Teacher view", "Vista docente")}">
      ${TABS.map((x) => html`<button type="button" data-cy="tab:${x.id}" aria-pressed="${String(ui.tab === x.id)}">${t(I, x)}</button>`)}
    </div>
    ${ui.tab === "evidence" ? evidenceHTML(I, lesson, record, ui, data.alias) : planHTML(I, lesson, plan, ui)}
    ${reviewNoteHTML(I, lesson)}`;
}

export async function readEvidenceFiles(files, ui, lessonIds, I) {
  ui.importError = "";
  const added = [];
  for (const file of [...files].slice(0, 60)) {
    try {
      const parsed = parseEvidence(await file.text(), lessonIds);
      added.push({
        ...parsed,
        alias:
          parsed.alias ||
          `${I.S("Learner", "Estudiante")} ${ui.imported.length + added.length + 1}`,
      });
    } catch (error) {
      ui.importError = `${file.name}: ${error.message}`;
    }
  }
  // A newer file for the same code and lesson replaces the older one.
  for (const item of added)
    ui.imported = [
      ...ui.imported.filter((x) => !(x.alias === item.alias && x.lesson === item.lesson)),
      item,
    ];
  return added.length;
}

export async function teacherAction(parts, { I, lesson, plan, ui }) {
  const [verb, value] = parts;
  if (verb === "tab") return ((ui.tab = value), true);
  if (verb === "setting") return ((ui.setting = value), true);
  if (verb === "learner") return ((ui.learner = Number(value)), true);
  const origin = globalThis.location?.origin || "";
  const copy = async (path) => {
    await copyText(`${origin}${path}`);
    announce(I.S("Link copied.", "Enlace copiado."), { tone: "success" });
  };
  if (verb === "copy-student") await copy(shareLink(lesson.id));
  else if (verb === "copy-short") await copy(shareLink(lesson.id, "?path=short"));
  else if (verb === "copy-level") await copy(shareLink(lesson.id, `?support=${value}`));
  else if (verb === "docx" || verb === "print-plan") {
    try {
      await saveResource(planResource(lesson, plan, value), verb === "docx" ? "docx" : "print");
      if (verb === "docx")
        announce(I.S("Word file saved.", "Archivo de Word guardado."), { tone: "success" });
    } catch (error) {
      console.error("[learn-cycle] export", error);
      announce(
        plainText(I, {
          en: "The file could not be made. Try printing instead.",
          es: "No se pudo crear el archivo. Intente imprimir.",
        }),
        { tone: "warn" },
      );
    }
  }
  return false;
}
