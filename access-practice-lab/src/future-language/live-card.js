// Future Language Lab: the text twin of the art. Everything the picture shows as the student writes or speaks
// (the world, the simulation readout, the partner's line, the storyboard) is also written here in plain text,
// in a polite live region, with a labelled show/hide for the picture itself.
// The picture is hidden by default under reduced motion; the choice lasts for the mission session.

import { html, icon } from "../util.js";
import { listenerFor } from "./listeners.js";
import { replyText, replyTo } from "./talk.js";
import { worldStatusText, worldLogLines } from "./world-stage.js";

/** Plain-text lines for "What changed in the world" for a mission that is not a world simulation. */
function worldLinesFor(mission, evalRes, I, extra) {
  if (mission.interaction) {
    const sim = evalRes?.simulation || null;
    return [worldStatusText(mission, sim, I), ...worldLogLines(mission, evalRes, sim, I)];
  }
  if (mission.system === "simulations") return extra.readout ? [extra.readout] : [];
  if (mission.system === "director") return extra.storyLines || [];
  if (mission.system === "encounters") {
    const w = evalRes?.worldState;
    return [w === "resolved" ? I.S("Decision changed!", "¡Decisión cambiada!") : w === "partial" ? I.S("Your partner is listening. One more detail is needed.", "Tu compañero escucha. Falta un detalle más.") : I.S("The plan has not changed yet.", "El plan todavía no cambió.")];
  }
  const fx = (evalRes?.actions?.triggeredActions || []).filter((a) => a.worldEffect).map((a) => I.S(a.worldEffect.en, a.worldEffect.es));
  if (fx.length) return fx;
  // A tested idea with no per-action effect line still changed the world; say so instead of "nothing yet".
  if (evalRes?.worldState === "resolved") return [I.S("Your words changed the world. Look at the picture.", "Tus palabras cambiaron el mundo. Mira la imagen.")];
  if (evalRes?.worldState === "partial") return [I.S("Part of the world changed. One more idea will finish it.", "Una parte del mundo cambió. Una idea más lo terminará.")];
  return [I.S("Nothing has changed yet. Write your idea, then press Test.", "Todavía nada cambió. Escribe tu idea y presiona Probar.")];
}

/** True when this card is the mission's text twin. Voice and council stages carry their own (constellation list, stakeholder cards). */
export function hasLiveArt(mission) {
  // A world-simulation mission (mission.interaction) draws the sim world in any system, so it always needs this card.
  return Boolean(mission.interaction) || (mission.system !== "voice" && mission.system !== "council");
}

/** The plain sentence read out after the art changes (used for announce()). */
export function liveAnnouncement(mission, evalRes, I, extra = {}) {
  const lines = worldLinesFor(mission, evalRes, I, extra).filter(Boolean);
  const said = `${listenerFor(mission).name}: ${replyText(replyTo(mission, evalRes, extra.before || []), I.S)}`;
  // Join as sentences without doubling the end mark ("Test.." / "responded!.").
  return [...lines, said]
    .filter(Boolean)
    .map((t) => String(t).trim())
    .map((t) => (/[.!?]$/.test(t) ? t : `${t}.`))
    .join(" ");
}

/**
 * @param {{I: object, evalRes: object|null, artOn: boolean, readout?: string, storyLines?: string[]}} o
 */
export function liveCardHTML(mission, { I, evalRes, artOn, readout = "", storyLines = [] }) {
  if (!hasLiveArt(mission)) return "";
  const lines = worldLinesFor(mission, evalRes, I, { readout, storyLines });
  return html`<section class="fl-live" aria-labelledby="flLiveTitle">
    <div class="fl-live-head">
      <h3 id="flLiveTitle">${I.T("What changed in the world", "Qué cambió en el mundo")}</h3>
      <button type="button" class="fl-mini-btn fl-art-toggle" data-fl-art-toggle aria-pressed="${artOn ? "true" : "false"}">
        ${icon("worlds")} <span>${I.T("Show the picture", "Mostrar la imagen")}</span>
      </button>
    </div>
    <div class="fl-live-body" aria-live="polite" aria-atomic="true">
      <ul class="fl-live-list${mission.system === "simulations" && !mission.interaction ? " fl-sim-readout" : ""}">${lines.map((l) => html`<li>${l}</li>`)}</ul>
    </div>
  </section>`;
}

/** The storyboard in words: setting, mood, and the three beats written so far. */
export function storyLines(I, setting, mood, beats) {
  const done = beats.filter((b) => String(b || "").trim().length > 3).length;
  const lines = [I.S(`Setting: ${setting}. Mood: ${mood}.`, `Escenario: ${setting}. Ambiente: ${mood}.`), I.S(`${done} of 3 scenes written.`, `${done} de 3 escenas escritas.`)];
  beats.forEach((b, i) => {
    if (String(b || "").trim()) lines.push(I.S(`Scene ${i + 1}: ${b}`, `Escena ${i + 1}: ${b}`));
  });
  return lines;
}

/** One line for the art's accessible name. */
export function worldSummary(mission, evalRes, I, extra) {
  return worldLinesFor(mission, evalRes, I, extra).filter(Boolean).join(" ");
}
