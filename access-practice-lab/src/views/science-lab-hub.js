// Science Investigation Lab: the hub (/worlds/science-lab) and the card on /worlds. The hub opens straight onto
// the investigation: the scene, the question, one Start button, the help switch (default "Some") and the trail.
import { CASES, STAGES, TRANSFER_STAGE } from "../content/science-lab.js";
import { caseState, progress } from "../lang/science-lab.js";
import { BASE, ensureStylesheet, html, icon, raw } from "../util.js";
import { loadLab, nextStageOf, statusOf } from "./science-lab-model.js";
import { phenomenonSceneHTML } from "./science-lab-scene.js";
import {
  crumbs,
  helpLevelHTML,
  labHref,
  pathHTML,
  stageTitle,
  statusText,
} from "./science-lab-ui.js";

/** The Science Lab's stylesheets load on the routes that show it (the lab and the Worlds card), not in the lab shell.
 *  Order is the cascade: science-lab.css restyles the shared exhibition.css path card. */
export function scienceLabStyles() {
  return Promise.all(
    ["exhibition.css", "science-lab.css", "science-lab-scenes.css", "science-lab-steps.css"].map(ensureStylesheet),
  );
}

/** A card on the Language Worlds page. It is not a world tile: the lab is an investigation, not a fifth world. */
export const scienceLabCardHTML = (I, band) =>
  html`<section class="panel sl-hub-card" aria-labelledby="slCardTitle">
    <div>
      <p class="eyebrow">${icon("worlds")} ${I.T("Investigate", "Investiga")}</p>
      <h2 id="slCardTitle">
        ${I.T("Science Investigation Lab", "Laboratorio de investigación científica")}
      </h2>
      <p>
        ${I.T("Look at something that happens. Ask a question. Plan a fair test. Collect data. Then make a claim and explain it with evidence. Do twelve steps. Then try a new investigation on your own.", "Mira algo que pasa. Haz una pregunta. Planea una prueba justa. Reúne datos. Luego haz una afirmación y explícala con evidencia. Haz doce pasos. Luego prueba una investigación nueva por tu cuenta.")}
      </p>
    </div>
    <a class="btn btn-primary" href="${BASE}/worlds/science-lab?grades=${band}"
      >${I.T("Open the lab", "Abrir el laboratorio")} ${icon("arrow-right")}</a
    >
  </section>`;

/** The band's investigations, when it has more than one: one link per case, with that case's own progress. */
export function casePickerHTML(I, t) {
  const cases = CASES[t.band] || [];
  if (cases.length < 2) return "";
  const lab = loadLab();
  return html`<nav class="panel sl-cases" aria-labelledby="slCasesTitle" data-sl-cases>
    <h2 id="slCasesTitle">${I.T("Choose an investigation", "Elige una investigación")}</h2>
    <ul>
      ${cases.map((c) => {
        const done = progress(caseState(lab, t.band, c.id)).done;
        const here = c.id === t.caseId;
        return html`<li>
          <a href="${BASE}/worlds/science-lab?grades=${t.band}&case=${c.id}" ${here ? raw('aria-current="true"') : ""}
            ><strong>${I.TO(c.question)}</strong>
            <span class="fine"
              >${I.T(`${done} of ${STAGES.length} steps done`, `${done} de ${STAGES.length} pasos hechos`)}${here ? html` · ${I.T("you are here", "estás aquí")}` : ""}</span
            ></a
          >
        </li>`;
      })}
    </ul>
  </nav>`;
}

export function hubHTML(I, t, cs) {
  const p = progress(cs);
  const next = nextStageOf(cs);
  const started = p.done > 0 || statusOf(cs, STAGES[0]) !== "new";
  const tStatus = statusOf(cs, TRANSFER_STAGE);
  const grades = t.band.replace("-", "–");
  return html`${crumbs(I, t, "")}
    <section class="panel sl-hero" aria-labelledby="slTitle">
      <div class="sl-hero-text">
        <h1 id="slTitle" tabindex="-1">
          <span class="sl-hero-kicker"
            >${I.T("Science Investigation Lab", "Laboratorio de investigación científica")} ·
            ${I.T(`Grades ${grades}`, `Grados ${grades}`)}</span
          >
          <span class="sl-hero-q">${I.TO(t.caseDef.question)}</span>
        </h1>
        <p class="sl-hero-lead">
          ${I.T("Look closely. Run a fair test. Then use your data to explain what happened.", "Mira con atención. Haz una prueba justa. Luego usa tus datos para explicar lo que pasó.")}
        </p>
        <div class="row-actions">
          ${
            next
              ? html`<a class="btn btn-primary btn-big" data-sl-continue href="${labHref(t, next)}"
                  >${started ? html`${I.T("Keep going: ", "Seguir: ")}${stageTitle(I, next)}` : I.T("Start the investigation", "Empezar la investigación")}
                  ${icon("arrow-right")}</a
                >`
              : html`<p class="sl-finished">
                  ${icon("check")}
                  ${I.T("You finished every step. You did the new investigation on your own too.", "Terminaste todos los pasos. También hiciste la investigación nueva por tu cuenta.")}
                </p>`
          }
        </div>
        ${helpLevelHTML(I, cs.support)}
      </div>
      <div class="sl-hero-art">${phenomenonSceneHTML(I, t.caseDef, { uid: "slx-hub", caption: false })}</div>
    </section>
    ${casePickerHTML(I, t)}
    <section class="panel sl-trail" aria-labelledby="slPathTitle">
      <h2 id="slPathTitle">${I.T("Your twelve steps", "Tus doce pasos")}</h2>
      ${pathHTML(I, t, cs, "", true)}
      <p class="sl-transfer">
        <a class="btn" href="${labHref(t, TRANSFER_STAGE)}"
          >${icon("flag")} ${stageTitle(I, TRANSFER_STAGE)}</a
        >
        <span class="fine"
          >${statusText(I, tStatus)}.
          ${I.T("Do this after the twelve steps. All help is closed.", "Haz esto después de los doce pasos. Toda la ayuda está cerrada.")}</span
        >
      </p>
    </section>
    <details class="slx-more sl-hub-about">
      <summary>${I.T("About your work and this data", "Sobre tu trabajo y estos datos")}</summary>
      <p class="fine">
        ${icon("lock")}
        ${I.T("Your work is saved in this browser. It is in the file when you export your Passport. Recordings are never saved. The data in this lab is sample data. We wrote it for practice.", "Tu trabajo se guarda en este navegador. Está en el archivo cuando exportas tu Pasaporte. Las grabaciones nunca se guardan. Los datos de este laboratorio son de ejemplo. Los escribimos para practicar.")}
      </p>
    </details>`;
}
