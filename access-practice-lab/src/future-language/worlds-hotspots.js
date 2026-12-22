// Future Language Lab — Living Language Worlds stage: the diorama, clue pins placed on the picture, the Field Note
// for the clue just inspected, and the blueprint highlight for concept zones.
//
// The pins are the ONLY clue buttons (data-fl-clue): real <button>s layered over the picture, keyboard reachable in
// reading order, each named by its clue label. The picture itself is one role="img" with the world summary.

import { html, icon, raw } from "../util.js";
import { BAND_PROFILE } from "./schema.js";
import { missionHasArt, sceneHTML } from "./mission-art.js";
import { renderWorldSVG } from "./worlds-render.js";

const W = 680;
const H = 360;

/** Hotspot positions in viewBox units (0..680 × 0..360), placed on the object each clue describes. */
export const HOTSPOT_POS = Object.freeze({
  garden: { sun: { x: 520, y: 238 }, wall: { x: 115, y: 120 }, curb: { x: 356, y: 298 } },
  ocean: { reef: { x: 330, y: 262 }, buoy: { x: 600, y: 112 }, boats: { x: 330, y: 74 } },
  city: { asphalt: { x: 300, y: 312 }, canopy: { x: 412, y: 250 }, storm: { x: 636, y: 290 } },
  lunar: { rim: { x: 560, y: 200 }, ice: { x: 140, y: 292 }, regolith: { x: 360, y: 214 } },
});

/** The same clues on the painted scene (mission-art.js), in the same units, by mission id. */
export const PAINTED_POS = Object.freeze({
  "w23-reef-rescue": { buoy: { x: 382, y: 172 }, boats: { x: 196, y: 44 } },
  "w35-ocean-station": { reef: { x: 212, y: 196 }, buoy: { x: 367, y: 66 }, boats: { x: 520, y: 40 } },
  "w35-neighborhood-garden": { sun: { x: 112, y: 152 }, wall: { x: 596, y: 126 }, curb: { x: 384, y: 296 } },
  "w68-sustainable-city": { asphalt: { x: 240, y: 178 }, canopy: { x: 100, y: 206 }, storm: { x: 112, y: 318 } },
  "w68-lunar-habitat": { rim: { x: 92, y: 112 }, ice: { x: 290, y: 212 }, regolith: { x: 170, y: 304 } },
});

/** Positions for every hotspot of a mission; ones missing from HOTSPOT_POS sit evenly along the bottom. */
export function hotspotPositions(mission, { painted = false } = {}) {
  const known = (painted && PAINTED_POS[mission?.id]) || HOTSPOT_POS[mission?.sceneId] || {};
  const list = mission?.hotspots || [];
  const missing = list.filter((h) => !known[h.id]);
  const out = {};
  for (const h of list) {
    if (known[h.id]) out[h.id] = known[h.id];
    else {
      const k = missing.indexOf(h);
      out[h.id] = { x: Math.round((W * (k + 1)) / (missing.length + 1)), y: 326 };
    }
  }
  return out;
}

const pct = (v, of) => `${((v / of) * 100).toFixed(2)}%`;
const CHECK = `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#15324a" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const LENS = `<svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true" focusable="false"><circle cx="17" cy="17" r="11" fill="#e3f2ee" stroke="#0d7a74" stroke-width="3.5"/><path d="M25 25l9 9" stroke="#15324a" stroke-width="4.5" stroke-linecap="round"/><circle cx="13" cy="13" r="3" fill="#ffffff"/></svg>`;

/**
 * The full world stage card.
 *   mission     a worlds mission (sceneId, hotspots, character)
 *   I           bilingual helpers (I.T markup, I.S plain string)
 *   triggered   concept ids the last explanation triggered (drawn as final states)
 *   discovered  hotspot ids inspected, most recent last (the last one is the active Field Note)
 *   summary     accessible description of the picture (world title + state), already in the page language
 *   state       the plan so far: "initial", "partial" or "resolved" (picks the painting or the working drawing)
 *   grow        concept ids that just became true (their groups play the one-time fl-grow entrance)
 */
export function worldStageHTML(
  mission,
  { I, triggered = [], discovered = [], summary = "", grow = [], state = "initial" } = {},
) {
  const hotspots = mission.hotspots || [];
  // The painting opens the mission and closes it. While the plan is half there, the drawing shows each idea growing in.
  const painted = missionHasArt(mission.id) && state !== "partial";
  const pos = hotspotPositions(mission, { painted });
  const found = hotspots.filter((h) => discovered.includes(h.id));
  const activeId = [...discovered].reverse().find((id) => pos[id]);
  const active = hotspots.find((h) => h.id === activeId);
  const calm = BAND_PROFILE[mission.gradeBand]?.audioFirst ? " is-early" : "";
  const spot = active
    ? `<circle class="fl-spot" cx="${pos[active.id].x}" cy="${pos[active.id].y}" r="44" fill="none" stroke="#f0b443" stroke-width="5" stroke-dasharray="14 10"/><circle cx="${pos[active.id].x}" cy="${pos[active.id].y}" r="52" fill="none" stroke="#fafcff" stroke-width="2" opacity="0.8"/>`
    : "";
  return html`<div id="flWorldStage" class="fl-stage-card fl-world-stage${calm}${painted ? " is-painted" : ""}" data-fl-world="${mission.sceneId}">
    <div class="fl-world-frame">
      ${
        painted
          ? html`<div class="fl-stage-visual">${sceneHTML(mission.id, { I, solved: state === "resolved" })}</div>`
          : html`<div class="fl-stage-visual" role="img" aria-label="${summary}">
              ${renderWorldSVG(mission.sceneId, triggered, discovered, { grow })}
            </div>`
      }
      <svg class="fl-world-spot" viewBox="0 0 ${W} ${H}" aria-hidden="true" focusable="false">
        ${raw(spot)}
      </svg>
      <div class="fl-pins" role="group" aria-label="${I.S("World clues", "Pistas del mundo")}">
        ${hotspots.map((h) => {
          const seen = discovered.includes(h.id);
          const p = pos[h.id];
          return html`<button
            type="button"
            class="fl-pin${seen ? " is-seen" : ""}${h.id === activeId ? " is-active" : ""}${p.x > 520 ? " is-end" : p.x < 160 ? " is-start" : ""}${p.y > 280 ? " is-low" : ""}"
            data-fl-clue="${h.id}"
            aria-pressed="${seen ? "true" : "false"}"
            aria-label="${I.S(h.labelEn, h.labelEs)}"
            style="left:${pct(p.x, W)};top:${pct(p.y, H)}"
          >
            ${seen ? "" : raw(`<span class="fl-pin-beacon fl-amb" aria-hidden="true"></span>`)}
            <span class="fl-pin-dot" aria-hidden="true">${seen ? raw(CHECK) : ""}</span>
            <span class="fl-pin-label" aria-hidden="true">${I.S(h.labelEn, h.labelEs)}</span>
          </button>`;
        })}
      </div>
    </div>
    <p class="fl-world-progress">
      <span>${I.T(`${found.length} of ${hotspots.length} clues found`, `${found.length} de ${hotspots.length} pistas encontradas`)}</span>
      ${
        hotspots.length
          ? html`<button
              type="button"
              class="fl-mini-btn fl-tour-btn"
              data-fl-tour
              aria-pressed="false"
              aria-describedby="flTourHint"
            >
              ${icon("worlds")} ${I.T("Show me where to look", "Muéstrame dónde mirar")}
            </button>
            <span id="flTourHint" class="visually-hidden">${I.S(
              "This shows each clue in the picture, one at a time. You still need to tap each clue.",
              "Muestra cada pista en el dibujo, una por una. Todavía debes tocar cada pista.",
            )}</span>`
          : ""
      }
    </p>
    <div class="fl-field-note-wrap" aria-live="polite">
      ${
        found.length
          ? html`${[...found].reverse().map(
              (h) => html`<article class="fl-field-note${h.id === activeId ? " is-new" : ""}">
              <span class="fl-field-note-icon">${raw(LENS)}</span>
              <div class="fl-field-note-body">
                <strong>${I.T(h.labelEn, h.labelEs)}</strong>
                <p>${I.T(h.clueEn, h.clueEs)}</p>
              </div>
              <div class="fl-field-note-acts">
                <button type="button" class="fl-mini-btn" data-fl-speak="${h.clueEn}">
                  ${icon("volume")}<span class="visually-hidden">${I.S("Listen", "Oír")}</span>
                </button>
                <button type="button" class="fl-mini-btn fl-note-btn" data-fl-clue-note="${h.clueEn}">
                  ${icon("writing")} ${I.T("Use this clue", "Usa esta pista")}
                </button>
              </div>
            </article>`,
            )}`
          : html`<p class="fl-field-note-hint">
              ${I.T("Tap a bright dot in the picture. Read the clue.", "Toca un punto brillante en el dibujo. Lee la pista.")}
            </p>`
      }
    </div>
  </div>`;
}

/**
 * Blueprint highlight: adds `is-blueprint` to every [data-fl-zone] inside `svgEl` whose id is in `conceptIds` and
 * removes it from the rest. Pure class patch; returns how many zones are highlighted.
 */
export function highlightWorldZone(svgEl, conceptIds = []) {
  if (!svgEl?.querySelectorAll) return 0;
  const want = new Set(conceptIds || []);
  let n = 0;
  for (const z of svgEl.querySelectorAll("[data-fl-zone]")) {
    const on = want.has(z.getAttribute("data-fl-zone"));
    z.classList.toggle("is-blueprint", on);
    if (on) n += 1;
  }
  return n;
}
