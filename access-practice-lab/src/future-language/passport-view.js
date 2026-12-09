// Future Language Lab: the Language Passport tab. A private, on-device record of real evidence (transfers,
// revisions, spoken and written work) by Key Language Use, with the lab atlas on top. Not a WIDA score.

import { html } from "../util.js";
import { VERBS } from "./hub-view.js";
import { passportAtlasHTML } from "./passport-atlas.js";
import { BAND_PROFILE, KEY_LANGUAGE_USES } from "./schema.js";
import { buildLearnerProfile } from "./state.js";

export function passportViewHTML(I, band, state) {
  const prof = buildLearnerProfile(state, band);
  const bInfo = BAND_PROFILE[band] || BAND_PROFILE["3-5"];
  return html`<section class="fl-passport" aria-labelledby="flPassTitle">
    <header class="fl-pass-head">
      <div>
        <p class="fl-kicker">${I.T("Private On-Device Portfolio", "Portafolio privado en este dispositivo")}</p>
        <h2 id="flPassTitle">${I.T(`Language Passport · ${bInfo.labelEn}`, `Pasaporte del Lenguaje · ${bInfo.labelEs}`)}</h2>
        <p>${I.T("Tracks real evidence of communication, revision, and transfer. Unassessed skills stay labeled 'Unassessed'—never weak—and this is not an official WIDA score.", "Registra evidencia real de comunicación, revisión y transferencia. No es un puntaje oficial de WIDA.")}</p>
      </div>
      <div class="fl-pass-stats">
        <div class="fl-stat"><strong>${prof.completedCount}</strong><span>${I.T("Transfers", "Transferencias")}</span></div>
        <div class="fl-stat"><strong>${prof.revisionCount}</strong><span>${I.T("Revisions", "Revisiones")}</span></div>
        <div class="fl-stat"><strong>${prof.modalities.spoken}</strong><span>${I.T("Spoken", "Orales")}</span></div>
        <div class="fl-stat"><strong>${prof.modalities.written}</strong><span>${I.T("Written", "Escritos")}</span></div>
      </div>
    </header>

    ${passportAtlasHTML(I, band, state)}

    <div class="fl-klu-grid">
      ${KEY_LANGUAGE_USES.map((klu) => {
        const k = prof.byKlu[klu];
        return html`<article class="fl-klu-card is-${k.status}">
          <span class="fl-klu-status">${k.status === "unassessed" ? I.T("Not tried yet", "Sin probar") : k.status === "independent" ? I.T("Independent", "Independiente") : I.T("Growing", "En crecimiento")}</span>
          <h3>${I.T(VERBS[klu]?.en || klu, VERBS[klu]?.es || klu)}</h3>
          <p>${
            k.count
              ? I.T(`${k.count} mission(s) · Ideas ${k.avgContent}% · Language ${k.avgLanguage}%`, `${k.count} misión(es) · Ideas ${k.avgContent}% · Lenguaje ${k.avgLanguage}%`)
              : I.T("Try a mission of this kind to fill this in.", "Prueba una misión de este tipo para completarlo.")
          }</p>
        </article>`;
      })}
    </div>

    <div class="fl-pass-history">
      <h3>${I.T("Evidence & Revision Log", "Registro de evidencia y revisiones")}</h3>
      ${
        prof.recent.length
          ? html`<ul class="fl-evidence-items">
              ${prof.recent.map(
                (e) => html`<li class="fl-ev-row">
                  <div class="fl-ev-top">
                    <strong>${I.T(e.titleEn, e.titleEs)}</strong>
                    <span class="fl-tag">${e.klu}</span>
                    <span class="fl-tag">${e.modality === "spoken" ? I.T("Spoken", "Oral") : I.T("Written", "Escrito")}</span>
                    <span class="fl-tag">${I.T(`Help level ${e.supportTier}`, `Nivel de ayuda ${e.supportTier}`)}</span>
                  </div>
                  ${e.revisedDraft ? html`<p class="fl-ev-quote"><em>${I.T("Revised:", "Revisado:")}</em> “${e.revisedDraft}”</p>` : ""}
                  ${e.transferResponse ? html`<p class="fl-ev-quote"><em>${I.T("Transfer:", "Transferencia:")}</em> “${e.transferResponse}”</p>` : ""}
                </li>`,
              )}
            </ul>`
          : html`<p class="fl-empty-pass">${I.T("Complete any mission and its transfer task to record your first Language Passport artifact.", "Completa cualquier misión y su transferencia para guardar tu primer registro.")}</p>`
      }
    </div>
  </section>`;
}
