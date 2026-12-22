// Future Language Lab — Intelligent Character Encounters stage (system "encounters").
//
// The person the student is talking to, full size, in an illustrated setting. The words are in the talk beside the
// picture (talk.js); the picture shows how the person takes them: a face, and one short line that says where their plan
// stands (old plan, listening, plan changed). Everything is a complete still picture; the portrait is a Rive host.

import { html, raw } from "../util.js";
import { renderArchetypePortraitSVG } from "./character-archetypes.js";
import { BAND_PROFILE } from "./schema.js";

const INK = "#15324a";

// ── Setting vignette ────────────────────────────────────────────────────────────────────────────
const SETTINGS = [
  ["library", /\b(library|librar|museum|archiv|curator|display|pamphlet|book)/i],
  ["harbor", /\b(harbor|harbour|ship|ocean|boat|port|dock)/i],
  ["lab", /\b(science|lab|experiment|fair|bridge|tower|block|engineer|design)/i],
  ["garden", /\b(garden|park|bench|tree|plant|hat|picnic)/i],
  ["community", /\b(community|headline|journalist|editor|city|shop|neighbou?rhood|news)/i],
];

/** The setting the encounter happens in, inferred from the mission's own words. */
export function encounterSetting(mission) {
  const c = mission.character || {};
  const text = `${mission.title?.en || ""} ${mission.intro?.en || ""} ${c.roleEn || ""}`;
  return SETTINGS.find(([, re]) => re.test(text))?.[0] || "hallway";
}

const BACKDROPS = {
  hallway: `<rect width="360" height="200" fill="#f8f3ea"/><rect y="150" width="360" height="50" fill="#e3d6c2"/>
    <rect x="20" y="40" width="70" height="110" rx="6" fill="#e3f2ee" stroke="${INK}" stroke-width="2"/><circle cx="80" cy="98" r="3" fill="${INK}"/>
    <rect x="270" y="40" width="70" height="110" rx="6" fill="#e3f2ee" stroke="${INK}" stroke-width="2"/>
    <rect x="120" y="30" width="120" height="44" rx="6" fill="#fafcff" stroke="${INK}" stroke-width="2"/>
    <rect x="132" y="42" width="40" height="22" fill="#fde18c"/><rect x="182" y="42" width="46" height="22" fill="#e3f2ee"/>`,
  lab: `<rect width="360" height="200" fill="#e3f2ee"/><rect y="140" width="360" height="60" fill="#d5e0df"/>
    <rect x="0" y="128" width="360" height="14" fill="${INK}" opacity=".85"/>
    <rect x="24" y="30" width="96" height="64" rx="6" fill="#fafcff" stroke="${INK}" stroke-width="2"/>
    <path d="M36 80 L56 56 L76 70 L104 42" fill="none" stroke="#0d7a74" stroke-width="3"/>
    <path d="M262 92 L270 60 L286 60 L294 92 Z" fill="#fde18c" stroke="${INK}" stroke-width="2"/>
    <rect x="300" y="70" width="14" height="58" rx="5" fill="#fafcff" stroke="${INK}" stroke-width="2"/><rect x="300" y="100" width="14" height="28" rx="5" fill="#1fa6a2"/>
    <circle class="fl-amb fl-amb--bubble" cx="278" cy="52" r="5" fill="#1fa6a2" opacity=".5"/>`,
  library: `<rect width="360" height="200" fill="#faf6ee"/><rect y="156" width="360" height="44" fill="#e3d6c2"/>
    ${[0, 1, 2]
      .map(
        (r) =>
          `<rect x="14" y="${26 + r * 42}" width="110" height="6" fill="#8a5a2b"/>${[
            0, 1, 2, 3, 4, 5,
          ]
            .map(
              (i) =>
                `<rect x="${18 + i * 17}" y="${4 + r * 42}" width="13" height="22" fill="${["#0d7a74", "#c85a38", "#f0b443", "#2a7f56", "#15324a", "#1fa6a2"][(i + r) % 6]}"/>`,
            )
            .join("")}`,
      )
      .join("")}
    <rect x="250" y="34" width="90" height="70" rx="8" fill="#fafcff" stroke="${INK}" stroke-width="2"/>
    <circle cx="295" cy="66" r="16" fill="#fde18c"/><circle class="fl-amb fl-amb--glow" cx="295" cy="66" r="24" fill="#f0b443" opacity=".12"/>`,
  garden: `<rect width="360" height="200" fill="#e3f2ee"/><circle cx="310" cy="38" r="20" fill="#fde18c"/>
    <path class="fl-amb fl-amb--cloud" d="M40 44 q10 -16 26 -6 q14 -10 24 6 z" fill="#ffffff" opacity=".85"/>
    <rect y="140" width="360" height="60" fill="#2fa36c" opacity=".55"/>
    <rect x="34" y="70" width="12" height="74" fill="#8a5a2b"/><circle cx="40" cy="62" r="30" fill="#2a7f56"/>
    <rect x="236" y="118" width="96" height="8" rx="3" fill="#8a5a2b"/><rect x="244" y="126" width="6" height="18" fill="#8a5a2b"/><rect x="318" y="126" width="6" height="18" fill="#8a5a2b"/>`,
  harbor: `<rect width="360" height="200" fill="#e3f2ee"/><rect y="120" width="360" height="80" fill="#1fa6a2" opacity=".45"/>
    <path class="fl-amb fl-amb--wave" d="M0 132 q20 -6 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0" fill="none" stroke="#fafcff" stroke-width="2" opacity=".6"/>
    <rect x="280" y="40" width="22" height="82" fill="#fafcff" stroke="${INK}" stroke-width="2"/><rect x="280" y="62" width="22" height="12" fill="#c85a38"/>
    <path d="M276 40 L291 24 L306 40 Z" fill="#c85a38" stroke="${INK}" stroke-width="2"/>
    <path d="M40 122 L120 122 L110 136 L50 136 Z" fill="#c85a38" stroke="${INK}" stroke-width="2"/><path d="M80 120 L80 86 L104 118 Z" fill="#fafcff" stroke="${INK}" stroke-width="1.5"/>`,
  community: `<rect width="360" height="200" fill="#faf6ee"/><rect y="150" width="360" height="50" fill="#d5e0df"/>
    <rect x="16" y="40" width="80" height="110" fill="#e3f2ee" stroke="${INK}" stroke-width="2"/>
    <rect x="104" y="64" width="64" height="86" fill="#fde18c" stroke="${INK}" stroke-width="2"/>
    <rect x="262" y="30" width="84" height="120" fill="#e3f2ee" stroke="${INK}" stroke-width="2"/>
    ${[0, 1, 2]
      .map(
        (r) =>
          `<rect x="28" y="${54 + r * 30}" width="20" height="16" fill="#fafcff"/><rect x="62" y="${54 + r * 30}" width="20" height="16" fill="#fafcff"/><rect x="276" y="${46 + r * 34}" width="22" height="18" fill="#fafcff"/><rect x="310" y="${46 + r * 34}" width="22" height="18" fill="#fafcff"/>`,
      )
      .join("")}
    <rect x="118" y="78" width="36" height="22" fill="#fafcff"/>`,
};

function backdropSVG(setting) {
  return raw(
    `<svg class="fl-enc-backdrop" viewBox="0 0 360 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${BACKDROPS[setting] || BACKDROPS.hallway}</svg>`,
  );
}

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
  const mood = evalRes?.characterMood || "curious";
  const state = evalRes?.worldState || "initial";
  const hitIds = evalRes ? (evalRes.actions?.triggeredActions || []).map((a) => a.id) : liveHits || [];
  const setting = encounterSetting(mission);
  const early = Boolean(BAND_PROFILE[mission.gradeBand]?.audioFirst);
  return html`<div
    class="fl-stage-card fl-encounter-stage fl-enc--${setting}${early ? " is-early" : ""}"
    data-fl-enc-state="${state}"
  >
    <div class="fl-enc-scene">
      ${backdropSVG(setting)}
      <div class="fl-enc-portrait">${renderArchetypePortraitSVG(c, mood, 260)}</div>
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
