// Future Language Lab: the top of the hub. One "Start here" card (the recommended next mission) and six large lab
// cards that filter the mission list. Both are real buttons; the art is decoration (aria-hidden). Progress is text.

import { html, icon } from "../util.js";
import { ENGINE_LABS } from "./engine-progress.js";
import { cardArtSVG } from "./card-art.js";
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

/** The "Start here" card. `featured` = { mission, kind } from featuredMission(); `verb` = { icon, en, es }. */
export function startCardHTML(I, featured, verb) {
  if (!featured) return "";
  const m = featured.mission;
  const sys = systemMeta(m.system);
  const kicker =
    featured.kind === "continue"
      ? I.T("Start here: pick up where you left off", "Empieza aquí: sigue donde lo dejaste")
      : featured.kind === "next"
        ? I.T("Start here: your next mission", "Empieza aquí: tu próxima misión")
        : I.T("Start here: your first mission", "Empieza aquí: tu primera misión");
  return html`<section class="fl-feature fl-start fl-tone--${sys.tone}" aria-labelledby="flFeatureTitle">
    <div class="fl-feature-art" aria-hidden="true">${cardArtSVG(m)}</div>
    <div class="fl-feature-copy">
      <p class="fl-kicker">${kicker}</p>
      <h2 id="flFeatureTitle">${I.T(m.title.en, m.title.es)}</h2>
      <p class="fl-start-line">${I.T(m.purpose.en, m.purpose.es)}</p>
      <p class="fl-feature-verb">${icon(verb.icon)} <span><strong>${I.T("What you will do:", "Qué vas a hacer:")}</strong> ${I.T(verb.en, verb.es)}</span></p>
      <button type="button" class="fl-primary-btn fl-feature-go" data-fl-open="${m.id}">
        ${featured.kind === "continue" ? I.T("Keep going", "Continuar") : I.T("Start", "Empezar")} ${icon("arrow-right")}
      </button>
    </div>
  </section>`;
}

/**
 * Six lab cards. `progress` comes from labProgress(); `focus` is the chosen lab id or "all".
 * Choosing a card filters the missions below (the card is a toggle: aria-pressed + a "Showing" tag, not colour alone).
 */
export function labCardsHTML(I, progress, focus) {
  const summary =
    progress.doneTotal === 0
      ? I.T("Pick a lab to see its missions.", "Elige un laboratorio para ver sus misiones.")
      : I.T(
          `${progress.labsLit} of 6 labs lit · ${progress.doneTotal} of ${progress.missionTotal} missions finished. Pick a lab to see its missions.`,
          `${progress.labsLit} de 6 laboratorios encendidos · ${progress.doneTotal} de ${progress.missionTotal} misiones terminadas. Elige un laboratorio para ver sus misiones.`,
        );
  return html`<section class="fl-labs" aria-labelledby="flLabsTitle">
    <header class="fl-labs-head">
      <h2 id="flLabsTitle">${I.T("Choose a lab", "Elige un laboratorio")}</h2>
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
    </ul>
  </section>`;
}
