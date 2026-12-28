// The portfolio reads the same on-device entries that power the six islands.
import { BAND_INFO } from "../bands.js";
import { BASE, html } from "../util.js";
import { cardArtHTML } from "./mission-art.js";
import { missionById, missionsForBand } from "./catalog.js";
import { VERBS } from "./hub-view.js";
import { passportAtlasHTML } from "./passport-atlas.js";
import { linesHTML, loadLines } from "./keep-lines.js";
import { timelineFrames } from "./power-tools.js";
import { BAND_PROFILE, KEY_LANGUAGE_USES } from "./schema.js";
import { buildLearnerProfile, isFinished } from "./state.js";

const labels = {
  first: ["My first words", "Mis primeras palabras"],
  revised: ["My revision", "Mi revisión"],
  transfer: ["In a new situation", "En una situación nueva"],
};
const reflection = {
  Narrate: ["Which words help someone follow what happened?", "¿Qué palabras ayudan a seguir lo que pasó?"],
  Inform: ["Which detail would help someone do this on their own?", "¿Qué detalle ayudaría a alguien a hacerlo por su cuenta?"],
  Explain: ["Where do your words show how or why something happened?", "¿Dónde explicas cómo o por qué pasó algo?"],
  Argue: ["Which reason might change someone’s mind?", "¿Qué razón podría hacer que alguien cambiara de opinión?"],
};

function portfolioEntry(I, entry, open) {
  const mission = missionById(entry.missionId);
  const frames = timelineFrames(entry, entry.transferResponse);
  return html`<li><details class="fl-portfolio-entry" ${open ? html`open` : ""}>
    <summary>
      ${mission ? html`<span class="fl-entry-art">${cardArtHTML(mission.id)}</span>` : ""}
      <span><strong>${I.T(entry.titleEn, entry.titleEs)}</strong>
        <small>${isFinished(entry) ? I.T("Finished mission", "Misión terminada") : I.T("Work in progress", "Trabajo en curso")}</small></span>
    </summary>
    <div class="fl-entry-body">
      ${frames.length ? html`<dl class="fl-draft-spread">${frames.map(({ id, text }) => html`<div><dt>${I.T(...labels[id])}</dt><dd dir="auto">${text}</dd></div>`)}</dl>` : ""}
      ${frames.length && reflection[entry.klu] ? html`<p class="fl-entry-question">${I.T(...reflection[entry.klu])}</p>` : ""}
      ${mission ? html`<a class="fl-secondary-btn" href="${BASE}/future-language/${mission.system}/${mission.id}?grades=${BAND_INFO[mission.gradeBand]?.picker || mission.gradeBand}">${I.T("Revisit this mission", "Volver a esta misión")}</a>` : ""}
    </div>
  </details></li>`;
}

export function passportViewHTML(I, band, state) {
  const prof = buildLearnerProfile(state, band);
  const bInfo = BAND_PROFILE[band] || BAND_PROFILE["3-5"];
  const missions = missionsForBand(band);
  const picker = BAND_INFO[band]?.picker || band;
  return html`<section class="fl-passport" aria-labelledby="flPassTitle">
    <header class="fl-pass-head">
      <div>
        <p class="fl-kicker">${I.T("Saved on this device", "Guardado en este dispositivo")}</p>
        <h2 id="flPassTitle">${I.T(`My Language Passport · ${bInfo.labelEn}`, `Mi pasaporte de idiomas · ${bInfo.labelEs}`)}</h2>
        <p>${I.T("Open a mission to read your own words. When you try a new version, you can compare the two here.", "Abre una misión para leer tus propias palabras. Cuando pruebes una versión nueva, podrás comparar las dos aquí.")}</p>
      </div>
      <div class="fl-pass-stats">
        <div class="fl-stat"><strong>${prof.completedCount}</strong><span>${I.T("Finished", "Terminadas")}</span></div>
        <div class="fl-stat"><strong>${prof.revisionCount}</strong><span>${I.T("Revised", "Revisadas")}</span></div>
        <div class="fl-stat"><strong>${prof.modalities.spoken}</strong><span>${I.T("Spoken", "Orales")}</span></div>
        <div class="fl-stat"><strong>${prof.modalities.written}</strong><span>${I.T("Written", "Escritas")}</span></div>
      </div>
    </header>

    ${linesHTML(I, loadLines(), missionById)}

    <section class="fl-pass-history" aria-labelledby="flMyWords">
      <h3 id="flMyWords">${I.T("My words", "Mis palabras")}</h3>
      ${prof.recent.length ? html`<ul class="fl-evidence-items">${prof.recent.map((entry, i) => portfolioEntry(I, entry, i === 0))}</ul>` :
        html`<p>${I.T("Try a mission and test your first message. Your words will appear here.", "Elige una misión y prueba tu primer mensaje. Tus palabras aparecerán aquí.")}</p>
          <a class="fl-primary-btn" href="${BASE}/future-language?grades=${picker}">${I.T("Find a mission", "Buscar una misión")}</a>`}
    </section>

    ${passportAtlasHTML(I, band, state)}
    <section aria-labelledby="flTryNext"><h3 id="flTryNext">${I.T("What will you try next?", "¿Qué quieres intentar ahora?")}</h3>
      <div class="fl-klu-grid">
        ${KEY_LANGUAGE_USES.map((klu) => {
          const options = missions.filter((m) => m.keyLanguageUse === klu);
          if (!options.length) return "";
          const next = options.find((m) => !state.evidence.some((e) => e.missionId === m.id && isFinished(e))) || options[0];
          const count = prof.byKlu[klu].count;
          return html`<article class="fl-klu-card">
            <span class="fl-klu-status">${count ? I.T("In my passport", "En mi pasaporte") : I.T("New to me", "Por explorar")}</span>
            <h4>${I.T(VERBS[klu].en, VERBS[klu].es)}</h4>
            <a href="${BASE}/future-language/${next.system}/${next.id}?grades=${picker}">${I.T(next.title.en, next.title.es)}</a>
          </article>`;
        })}
      </div>
    </section>
  </section>`;
}
