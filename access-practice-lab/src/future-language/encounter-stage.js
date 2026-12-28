// Future Language Lab — Intelligent Character Encounters stage (system "encounters").
//
// The person the student is talking to, painted in the place where they need help (mission-art.js). The words are in the
// talk beside the picture (talk.js). One short line says where their plan stands (old plan, listening, plan changed), and
// when the student's words have worked the painting changes to show it: the hat is found, the bridge holds.

import { html } from "../util.js";
import { sceneHTML } from "./mission-art.js";
import { BAND_PROFILE } from "./schema.js";

const PLAN = {
  initial: ["Has the old plan", "Tiene el plan anterior"],
  partial: ["Is listening to you", "Te está escuchando"],
  misconception: ["Is not sure yet", "Todavía no está seguro"],
  resolved: ["Changed the plan!", "¡Cambió el plan!"],
};
const conceptsOf = (mission) => mission.rubric?.contentConcepts || [];

/**
 * Stage HTML for an encounter mission. `evalRes` is evaluateResponse() output (or null); `liveHits` are concept ids
 * the draft already reaches: each one lights a dot beside the person while the student writes.
 */
export function encounterStageHTML(mission, { I, evalRes = null, liveHits = [] } = {}) {
  const c = mission.character || { name: "", roleEn: "", roleEs: "" };
  const state = evalRes?.worldState || "initial";
  const hitIds = evalRes ? (evalRes.actions?.triggeredActions || []).map((a) => a.id) : liveHits || [];
  const early = Boolean(BAND_PROFILE[mission.gradeBand]?.audioFirst);
  return html`<div
    class="fl-stage-card fl-encounter-stage${early ? " is-early" : ""}"
    data-fl-enc-state="${state}"
  >
    <div class="fl-enc-scene">
      ${sceneHTML(mission.id, { I, solved: state === "resolved" })}
      <p class="fl-enc-plate">
        <strong>${c.name}</strong>
        <span>${I.T(...(PLAN[state] || PLAN.initial))}</span>
        <span class="fl-enc-dots" aria-hidden="true">
          ${conceptsOf(mission).map((k) => html`<i data-fl-thought="${k.id}" class="${hitIds.includes(k.id) ? "is-on" : ""}"></i>`)}
        </span>
      </p>
    </div>
  </div>`;
}

/** While typing: light one dot for each idea the words already reach. No rerender. */
export function updateEncounterLive(rootEl, mission, hitIds = []) {
  if (!rootEl?.querySelectorAll) return;
  for (const dot of rootEl.querySelectorAll("[data-fl-thought]"))
    dot.classList.toggle("is-on", hitIds.includes(dot.dataset.flThought));
}
