// The family page: what is being learned, a picture, a short talk, three small things to try, and how to help
// without giving answers. No scores and no WIDA words.
import { announce, html } from "../../util.js";
import { plainProgress, summarize } from "../evidence.js";
import { CYCLE, hearHTML, t, target } from "./common.js";
import { familyResource, saveResource } from "./export.js";
import { modelHTML } from "./models.js";

const TALK_TURN_VISUAL = html`<svg viewBox="0 0 120 64" width="120" height="64" aria-hidden="true" focusable="false">
  <circle cx="24" cy="34" r="13" fill="#d8e9f3" stroke="#244c68" stroke-width="2"/>
  <path d="M5 62c1-13 8-20 19-20s18 7 19 20" fill="#2e7181"/>
  <circle cx="94" cy="34" r="13" fill="#f6dfb8" stroke="#795d37" stroke-width="2"/>
  <path d="M75 62c1-13 8-20 19-20s18 7 19 20" fill="#b2763f"/>
  <path d="M35 4h43a7 7 0 0 1 7 7v12a7 7 0 0 1-7 7H58l-10 8v-8h-13a7 7 0 0 1-7-7V11a7 7 0 0 1 7-7Z" fill="#fff" stroke="#244c68" stroke-width="2"/>
  <circle cx="48" cy="17" r="2" fill="#244c68"/><circle cx="58" cy="17" r="2" fill="#244c68"/><circle cx="68" cy="17" r="2" fill="#244c68"/>
</svg>`;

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
      html`<p>${I.T("Take turns: one person speaks while the other listens. You can use any language.", "Túrnense: una persona habla y la otra escucha. Pueden usar cualquier idioma.")}</p>
      <ul class="cy-talk">
        ${f.conversation.map((q) => html`<li>
          <div class="cy-talk-cue" style="display:flex;align-items:center;gap:.75rem;margin-bottom:.45rem">
            <button type="button" class="btn" data-cy="fam-talk-image" aria-haspopup="dialog" aria-label="${I.S("Enlarge picture: two people taking turns talking and listening.", "Ampliar imagen: dos personas se turnan para hablar y escuchar.")}" style="display:inline-flex;align-items:center;justify-content:center;min-width:120px;min-height:64px;padding:.3rem;background:#f4f8fa;cursor:zoom-in">
              ${TALK_TURN_VISUAL}
            </button>
            <span class="fine">${I.T("Look, listen, and take a turn.", "Miren, escuchen y tomen un turno.")}</span>
          </div>
          ${said(q)}
        </li>`)}
      </ul>`,
    )}
    <dialog id="cyTalkVisualDialog" aria-labelledby="cyTalkVisualTitle" style="max-width:min(92vw,32rem);padding:1rem;border:1px solid #64748b;border-radius:12px">
      <form method="dialog" style="display:flex;justify-content:flex-end;margin-bottom:.5rem">
        <button type="submit" class="btn">${I.T("Close", "Cerrar")}</button>
      </form>
      <h2 id="cyTalkVisualTitle" style="margin:.25rem 0 .75rem;font-size:1.2rem">${I.T("Take turns talking and listening", "Túrnense para hablar y escuchar")}</h2>
      <div role="img" aria-label="${I.S("Two people take turns talking and listening.", "Dos personas se turnan para hablar y escuchar.")}">${TALK_TURN_VISUAL}</div>
    </dialog>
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
  if (verb === "fam-talk-image") {
    const dialog = document.getElementById("cyTalkVisualDialog");
    if (dialog && typeof dialog.showModal === "function") dialog.showModal();
    return false;
  }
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
