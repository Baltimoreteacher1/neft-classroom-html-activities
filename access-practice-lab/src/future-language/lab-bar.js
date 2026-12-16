// One compact bar for the Future Language Lab: a back link, where you are, and (in a mission) the student's level and
// tools behind a single button. The same back link sits on the museum pages the lab opens.

import { readLevel } from "../../../shared/activity-tools/level.js";
import { BAND_INFO } from "../bands.js";
import { crumbsHTML } from "../components.js";
import { BASE, html, icon } from "../util.js";

/** The lab's address at this grade; `door` opens one of its lists (hub-top.js DOORS). */
export const labHref = (band, door = "") =>
  `${BASE}/future-language?grades=${BAND_INFO[band]?.picker || band}${door ? `&door=${door}` : ""}`;

export const labBackHTML = (I, band) =>
  html`<p class="fl-labback no-print">
    <a class="fl-bar-back" href="${labHref(band)}" data-fl-labback>${icon("arrow-left")} ${I.T("Future Language Lab", "Laboratorio de Lenguaje del Futuro")}</a>
  </p>`;

// Starter students get word pictures in the panel, so it opens for them; everyone's own choice then holds for the visit.
let toolsChoice = null;
const toolsOpen = () => toolsChoice ?? readLevel() === "l1_2";

/** `tools`: extra controls for the panel. Leave it undefined for a page that has no level or tools. */
export function labBarHTML(I, { back, trail, tools }) {
  const open = toolsOpen();
  return html`<header class="fl-bar no-print">
    <a class="fl-bar-back" href="${back.href}" data-fl-bar-back>${icon("arrow-left")} ${I.T(back.en, back.es)}</a>
    ${crumbsHTML(trail, { back: false })}
    ${
      tools === undefined
        ? ""
        : html`<button type="button" class="fl-bar-tools" data-fl-tools aria-expanded="${open ? "true" : "false"}" aria-controls="flBarPanel">
              ${I.T("Level and tools", "Nivel y herramientas")}
            </button>
            <div class="fl-bar-panel" id="flBarPanel" ${open ? "" : "hidden"}>
              <div data-level-strip-slot></div>
              <div class="fl-bar-extra">${tools}</div>
            </div>`
    }
  </header>`;
}

/** Opens or folds the panel in place, so nothing on the page is redrawn. */
export function onBarClick(e) {
  const btn = e.target.closest?.("[data-fl-tools]");
  if (!btn) return false;
  toolsChoice = btn.getAttribute("aria-expanded") !== "true";
  btn.setAttribute("aria-expanded", String(toolsChoice));
  document.getElementById("flBarPanel").hidden = !toolsChoice;
  return true;
}
