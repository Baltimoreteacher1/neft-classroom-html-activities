// Future Language Lab: the small live layer around the stages while a student writes — the Sound toggle, the stage
// that follows the draft in place, and the one soft cue when a goal is newly met. None of it changes scoring.

import { html, icon } from "../util.js";
import { updateCouncilLive } from "./council-stage.js";
import { updateEncounterLive } from "./encounter-stage.js";
import * as sfx from "./sfx.js";
import { fireCausalBeam, reducedMotion } from "./stage-motion.js";
import { updateVoiceLive } from "./voice-stage.js";
import { highlightWorldZone } from "./worlds-hotspots.js";

/** Sound on/off button for the lab header: 44px, persisted (sfx.js), shown as off while calm mode mutes sound. */
export function sfxToggleHTML(I) {
  const calm = reducedMotion();
  const on = sfx.sfxPreferred() && !calm;
  return html`<button type="button" class="fl-sfx-toggle" data-fl-sfx aria-pressed="${on ? "true" : "false"}" ${calm ? "disabled" : ""}
    title="${calm ? I.S("Sound is off while calm motion is on", "El sonido está apagado con el movimiento calmado") : ""}">
    ${icon("volume")}<span>${on ? I.T("Sound on", "Sonido sí") : I.T("Sound off", "Sonido no")}</span>
  </button>`;
}

/** While writing: the encounter, voice and council stages follow the draft in place (no re-render). */
export function liveStageUpdate(mission, text, g, lastEval) {
  const hits = g.concepts.filter((c) => c.hit).map((c) => c.id);
  if (mission.system === "worlds" && !mission.interaction) {
    // Blueprint preview: zones the words already reach glow before Test (only ones the world has not yet built).
    const built = new Set((lastEval?.actions?.triggeredActions || []).map((a) => a.id));
    highlightWorldZone(document.querySelector(".fl-world-stage svg"), hits.filter((id) => !built.has(id)));
  } else if (mission.system === "encounters") updateEncounterLive(document.querySelector(".fl-encounter-stage"), mission, hits);
  else if (mission.system === "voice") updateVoiceLive(document.querySelector(".fl-voice-stage, .fl-mission-main"), hits);
  else if (mission.system === "council" && !mission.interaction) {
    const newly = updateCouncilLive(document.querySelector(".fl-council-stage, .fl-mission-main"), mission, text) || [];
    if (newly.length) sfx.goalTick(newly.length);
  }
}

/**
 * A goal that is newly met while writing gets one soft harp tick, and a newly met idea sends one thin beam from the
 * goal ring to the part of the stage it powers (data-fl-zone). The first look at a mission only records what is
 * already met, so opening a saved draft is silent. Nothing here changes scoring or the text twin.
 */
export function celebrateNewGoals(mission, g, root, goalHits) {
  const now = new Set([
    ...g.concepts.filter((c) => c.hit).map((c) => `c:${c.id}`),
    ...g.features.filter((f) => f.hit).map((f) => `f:${f.id}`),
    ...(g.words >= g.minWords ? ["len"] : []),
  ]);
  const before = goalHits[mission.id];
  goalHits[mission.id] = now;
  if (!before) return;
  let tick = before.size;
  for (const key of now) {
    if (before.has(key)) continue;
    sfx.goalTick(tick++);
    if (!key.startsWith("c:")) continue;
    const id = key.slice(2);
    const zone = document.querySelector(`.fl-mission-main [data-fl-zone="${CSS.escape(id)}"]`) || document.querySelector(".fl-mission-main .fl-stage-visual");
    fireCausalBeam(root.querySelector(".fl-goals-ring") || root, zone, "#1fa6a2", { key: `${mission.id}:${id}` });
  }
}

