// Future Language Lab front door for grades 3 and up: the idea shown on the map, one choice that starts the 90-second
// mission, and Continue when this device really holds started work. Pure HTML from state; the quick mission itself is
// src/views/future-quick.js. Spanish is a draft and needs review by a native speaker.

import { html, icon, BASE } from "../util.js";
import { cityMapHTML, quickScene } from "./loop-map.js";
import { glyph } from "./loop-parts.js";
import { QUICK_HEAT } from "./loop-quick.js";

export const QUICK_HREF = `${BASE}/future-language/quick`;

/** Younger grades keep their own picture mission as the lead; the city mission needs grade 3 reading. */
export const hasFrontDoor = (band) => band === "3-5" || band === "6-8";

export function frontDoorHTML(I, { lead, active = false, invite, soundControl = "" }) {
  const alt = I.S(
    "Map of Port Linden. Ms. Whitfield is at home in the heat on Kiln Row. The bus stop is a 22-minute walk, and the cool library closes at 6.",
    "Mapa de Port Linden. La Sra. Whitfield está en casa, con calor, en Kiln Row. La parada está a 22 minutos a pie y la biblioteca fresca cierra a las 6.",
  );
  return html`<header class="fl-front" aria-labelledby="flFrontTitle">
    <div class="fl-front-copy">
      <div class="fl-front-top">
        <p class="fl-front-kicker">${I.T("Future Language Lab", "Laboratorio de Lenguaje del Futuro")}</p>
        ${soundControl}
      </div>
      <h1 id="flFrontTitle" tabindex="-1">${I.T("Say it. See what they understood. Change what happens next.", "Dilo. Mira qué entendieron. Cambia lo que pasa después.")}</h1>
      <p class="fl-front-lead">${I.T("Ms. Whitfield cannot reach the cool library. Send the city one choice and one fact, and watch the map answer.", "La Sra. Whitfield no puede llegar a la biblioteca fresca. Envía a la ciudad una decisión y un dato, y mira cómo responde el mapa.")}</p>
      <a class="fl-front-start" href="${QUICK_HREF}" data-fl-quick>${I.T("Try a 90-second mission", "Prueba una misión de 90 segundos")} ${icon("arrow-right")}</a>
      <p class="fl-front-note">${I.T("No sign-in and no microphone. It does not change your saved work.", "Sin cuenta y sin micrófono. No cambia tu trabajo guardado.")}</p>
    </div>
    <figure class="fl-front-scene">
      ${cityMapHTML(I, quickScene({}), { alt, id: "front" })}
      <figcaption>
        <p id="flFrontAsk">${I.T("What should the city pay for?", "¿Qué debería pagar la ciudad?")}</p>
        <ul class="fl-front-picks" aria-labelledby="flFrontAsk">
          ${QUICK_HEAT.budget.levers.map((l) => html`<li><a href="${QUICK_HREF}?pick=${l.id}">${glyph(l.icon)} <span>${I.T(l.label.en, l.label.es)}</span></a></li>`)}
        </ul>
      </figcaption>
    </figure>
    ${
      lead
        ? html`<div class="fl-front-next">
            <div>
              <p class="fl-front-next-kind">${active ? I.T("Continue", "Continuar") : I.T("A full mission for your grade", "Una misión completa para tu grado")}</p>
              <p class="fl-front-next-title">${I.T(lead.title.en, lead.title.es)}</p>
              ${active || !invite ? "" : html`<p>${I.T(invite[0], invite[1])}</p>`}
            </div>
            <button type="button" class="fl-front-open" data-fl-open="${lead.id}">${active ? I.T("Continue my mission", "Continuar mi misión") : I.T("Start this mission", "Empezar esta misión")} ${icon("arrow-right")}</button>
          </div>`
        : ""
    }
  </header>`;
}
