// The family page: what is being learned, a picture, a short talk, three small things to try, and how to help
// without giving answers. No scores and no WIDA words.
import { announce, html } from "../../util.js";
import { plainProgress, summarize } from "../evidence.js";
import { CYCLE, hearHTML, t, target } from "./common.js";
import { familyResource, saveResource } from "./export.js";
import { modelHTML } from "./models.js";

const section = (id, title, body) =>
  html`<section class="cy-fam" aria-labelledby="cy-fam-${id}">
    <h2 id="cy-fam-${id}">${title}</h2>
    ${body}
  </section>`;

export function familyHTML({ I, lesson, record }) {
  const f = lesson.family;
  const model = lesson.stages.access.model;
  const events = record.events;
  const progress = plainProgress(summarize(events));
  const said = (pair) =>
    html`<div class="cy-prompt">
      <p>${t(I, pair)}</p>
      ${hearHTML(I, pair)}
    </div>`;
  return html`<header class="cy-head">
      <h1>${t(I, lesson.title)}</h1>
      <p>
        ${I.T("A few minutes together. You do not need to know the answers.", "Unos minutos juntos. No necesitan saber las respuestas.")}
      </p>
    </header>
    ${section("learn", I.T("What your student is learning", "Lo que está aprendiendo"), said(f.learning))}
    ${section(
      "see",
      I.T("A picture", "Una imagen"),
      html`${
        model.type === "story"
          ? html`<details data-cy-fold="story">
              <summary>${I.T("Read the story (in English)", "Leer el cuento (en inglés)")}</summary>
              ${modelHTML({ I, record, model, stage: "access", static: true })}
            </details>`
          : modelHTML({ I, record, model, stage: "access", static: true })
      }${said(f.picture)}`,
    )}
    ${section(
      "talk",
      I.T("Talk together", "Conversen"),
      html`<ul class="cy-talk">
        ${f.conversation.map((q) => html`<li>${said(q)}</li>`)}
      </ul>`,
    )}
    ${section(
      "try",
      I.T("Try one", "Prueben una"),
      html`<ol class="cy-try">
        ${f.practice.map(
          (x) =>
            html`<li>
              ${said(x.q)}
              <details data-cy-fold="${x.id}">
                <summary>
                  ${I.T("For the grown-up: what to listen for", "Para el adulto: qué escuchar")}
                </summary>
                <p>${t(I, x.check)}</p>
              </details>
            </li>`,
        )}
      </ol>`,
    )}
    ${section(
      "help",
      I.T("How to help", "Cómo ayudar"),
      html`<ul>
        ${f.help.map((h) => html`<li>${t(I, h)}</li>`)}
      </ul>`,
    )}
    ${
      events.length
        ? section(
            "progress",
            I.T(
              "What practice has shown on this device",
              "Lo que la práctica ha mostrado en este dispositivo",
            ),
            html`<ul>
                ${progress.lines.map((l) => html`<li>${t(I, l)}</li>`)}
              </ul>
              <p><strong>${t(I, progress.next)}</strong></p>
              <p class="fine">
                ${I.T("This summary is automatic. A teacher has not reviewed it.", "Este resumen es automático. Un docente no lo ha revisado.")}
              </p>`,
          )
        : ""
    }
    <div class="cy-actions">
      <button type="button" class="btn btn-primary" data-cy="fam-print">
        ${I.T("Print", "Imprimir")}
      </button>
      <button type="button" class="btn" data-cy="fam-docx">
        ${I.T("Word file", "Archivo de Word")}
      </button>
      <a class="ghost" href="${CYCLE}/${lesson.id}"
        >${I.T("Open the student lesson", "Abrir la lección del estudiante")}</a
      >
    </div>
    <p class="fine">
      ${I.T("The Spanish on this page was written with AI assistance and has not been checked by a bilingual reviewer yet.", "El español de esta página se escribió con ayuda de IA y todavía no lo ha revisado una persona bilingüe.")}
    </p>`;
}

export async function familyAction(parts, { I, lesson, record }) {
  const [verb] = parts;
  if (verb !== "fam-print" && verb !== "fam-docx") return false;
  // The printed page follows the reading language: Spanish when Spanish is chosen, English otherwise.
  try {
    await saveResource(
      familyResource(lesson, record.events, I.mode === "es" ? "es" : "en"),
      verb === "fam-docx" ? "docx" : "print",
    );
  } catch (error) {
    console.error("[learn-cycle] family export", error);
    announce(I.S("The file could not be made.", "No se pudo crear el archivo."), { tone: "warn" });
  }
  return false;
}
