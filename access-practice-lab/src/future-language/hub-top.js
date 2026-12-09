// Future Language Lab: the top of the hub. Option cards only: six lab cards that filter the mission list, then the
// Language Museum, Art Museum Tour and My Language Passport. Every card is a real button or link; icons are decoration. Progress is text.

import { html, icon, BASE } from "../util.js";
import { ENGINE_LABS } from "./engine-progress.js";
import { systemMeta } from "./catalog.js";

// One plain line per lab: what you do there.
const LAB_LINES = Object.freeze({
  worlds: ["Change a world with your words.", "Cambia un mundo con tus palabras."],
  simulations: ["Test an idea and see what happens.", "Prueba una idea y mira qué pasa."],
  encounters: ["Talk with a character and help them.", "Habla con un personaje y ayúdalo."],
  voice: ["Listen, record, and say it better.", "Escucha, graba y dilo mejor."],
  director: ["Direct the scenes of your own story.", "Dirige las escenas de tu historia."],
  council: ["Pick a plan and convince others.", "Elige un plan y convence a otros."],
});
const LAB_COLOR = Object.freeze(Object.fromEntries(ENGINE_LABS.map((l) => [l.id, l.color])));

/**
 * Option cards. `progress` comes from labProgress(); `focus` is the chosen lab id or "all"; `picker` is the grade-band
 * query value the Museum link carries. Six lab cards filter the missions below (a toggle: aria-pressed + a "Showing"
 * tag, not colour alone); the Museum card links out and the Passport card opens the passport tab.
 */
export function labCardsHTML(I, progress, focus, picker) {
  const summary =
    progress.doneTotal === 0
      ? I.T("Pick a lab to see its missions.", "Elige un laboratorio para ver sus misiones.")
      : I.T(
          `${progress.labsLit} of 6 labs lit · ${progress.doneTotal} of ${progress.missionTotal} missions finished. Pick a lab to see its missions.`,
          `${progress.labsLit} de 6 laboratorios encendidos · ${progress.doneTotal} de ${progress.missionTotal} misiones terminadas. Elige un laboratorio para ver sus misiones.`,
        );
  return html`<section class="fl-labs" aria-labelledby="flLabsTitle">
    <header class="fl-labs-head">
      <h2 id="flLabsTitle">${I.T("Choose what to do", "Elige qué hacer")}</h2>
      <p class="fl-engine-summary">${summary}</p>
      ${
        focus !== "all"
          ? html`<button type="button" class="fl-secondary-btn fl-labs-all" data-fl-filter="all">${I.T("Show all missions", "Ver todas las misiones")}</button>`
          : ""
      }
    </header>
    <ul class="fl-lab-grid" role="list">
      ${progress.systems.map((p) => {
        const sys = systemMeta(p.id);
        const on = focus === p.id;
        const line = LAB_LINES[p.id];
        return html`<li>
          <button type="button" class="fl-lab-card fl-lab--${p.id}${on ? " is-on" : ""}" style="--lab:${LAB_COLOR[p.id]}" aria-pressed="${on ? "true" : "false"}" data-fl-filter="${on ? "all" : p.id}">
            <span class="fl-lab-ico" aria-hidden="true">${icon(sys.icon)}</span>
            <span class="fl-lab-name">${I.T(sys.en, sys.es)}</span>
            <span class="fl-lab-line">${I.T(line[0], line[1])}</span>
            <span class="fl-lab-count">${I.T(`${p.done} of ${p.total} finished`, `${p.done} de ${p.total} terminadas`)}</span>
            ${on ? html`<span class="fl-lab-on">✓ ${I.T("Showing", "Mostrando")}</span>` : ""}
          </button>
        </li>`;
      })}
      <li>
        <a class="fl-lab-card fl-lab--museum" href="${BASE}/museum?grades=${picker}">
          <span class="fl-lab-ico" aria-hidden="true">${icon("worlds")}</span>
          <span class="fl-lab-name">${I.T("Language Museum", "Museo del Lenguaje")}</span>
          <span class="fl-lab-line">${I.T("Walk through four short rooms.", "Recorre cuatro salas breves.")}</span>
        </a>
      </li>
      <li>
        <a class="fl-lab-card fl-lab--art" href="${BASE}/art-museum?grades=${picker}">
          <span class="fl-lab-ico" aria-hidden="true">${icon("worlds")}</span>
          <span class="fl-lab-name">${I.T("Art Museum Tour", "Recorrido por el museo de arte")}</span>
          <span class="fl-lab-line">${I.T("Look at original art. Describe it and tell its story.", "Mira arte original. Descríbelo y cuenta su historia.")}</span>
        </a>
      </li>
      <li>
        <button type="button" class="fl-lab-card fl-lab--passport" data-fl-tab="passport">
          <span class="fl-lab-ico" aria-hidden="true">${icon("growth")}</span>
          <span class="fl-lab-name">${I.T("My Language Passport", "Mi Pasaporte")}</span>
          <span class="fl-lab-line">${I.T("See the missions you finished.", "Mira las misiones terminadas.")}</span>
        </button>
      </li>
    </ul>
  </section>`;
}
