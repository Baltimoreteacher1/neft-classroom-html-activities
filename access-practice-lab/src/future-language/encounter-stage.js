// Future Language Lab — Intelligent Character Encounters stage (system "encounters").
//
// A complete static picture first: an illustrated setting, the character's portrait (Rive partner host), the
// character's own line as a speech bubble, an Understanding Compass that reads the engine's worldState, the
// concepts the character has heard, and the character's plan before and after the student's explanation. All text
// comes from the mission (character.openingEn / followUpEn / resolvedEn, rubric.contentConcepts); nothing is
// invented. Motion is optional polish layered on top: word-by-word speech reveal, the waveform while the line is
// really being spoken, and one plan flip when the decision changes. Under calm motion every state is drawn instantly.

import { html, icon, raw } from "../util.js";
import { renderArchetypePortraitSVG } from "./character-archetypes.js";
import { BAND_PROFILE } from "./schema.js";
import { reducedMotion } from "./stage-motion.js";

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

// ── Lines, words, compass ───────────────────────────────────────────────────────────────────────
/** The character's current line { en, es }: resolved, follow-up (listening) or opening, never coaching text. */
export function encounterLine(mission, evalRes) {
  const c = mission.character || {};
  const state = evalRes?.worldState || "initial";
  if (state === "resolved" && c.resolvedEn)
    return { en: c.resolvedEn, es: c.resolvedEs || c.resolvedEn };
  if ((state === "partial" || state === "misconception") && c.followUpEn)
    return { en: c.followUpEn, es: c.followUpEs || c.followUpEn };
  if (c.openingEn) return { en: c.openingEn, es: c.openingEs || c.openingEn };
  return { en: mission.intro?.en || "", es: mission.intro?.es || "" };
}

/** Wrap each word of `text` in <span class="fl-word">, escaped. */
export function wordsHTML(text) {
  return String(text || "")
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => html`<span class="fl-word">${w}</span>`)
    .flatMap((w, i) => (i ? [" ", w] : [w]));
}

const COMPASS = [
  ["Old plan", "Plan anterior"],
  ["Listening to you", "Te escucha"],
  ["The plan changed!", "¡El plan cambió!"],
];
const stepFor = (state) =>
  state === "resolved" ? 2 : state === "partial" || state === "misconception" ? 1 : 0;
const ANGLE = [-60, 0, 60];

const conceptsOf = (mission) => mission.rubric?.contentConcepts || [];
const fillPct = (mission, hitIds) => {
  const total = conceptsOf(mission).length;
  return total
    ? Math.round(
        (100 * hitIds.filter((id) => conceptsOf(mission).some((c) => c.id === id)).length) / total,
      )
    : 0;
};

function compassHTML(I, step, fill) {
  return html`<div class="fl-compass" data-fl-compass-step="${step}">
    <svg class="fl-compass-dial" viewBox="0 0 160 92" aria-hidden="true" focusable="false">
      <path
        d="M14 84 A66 66 0 0 1 47 27"
        fill="none"
        stroke="#c85a38"
        stroke-width="12"
        stroke-linecap="round"
        opacity=".35"
      />
      <path
        d="M53 23 A66 66 0 0 1 107 23"
        fill="none"
        stroke="#f0b443"
        stroke-width="12"
        stroke-linecap="round"
        opacity=".45"
      />
      <path
        d="M113 27 A66 66 0 0 1 146 84"
        fill="none"
        stroke="#0d7a74"
        stroke-width="12"
        stroke-linecap="round"
        opacity=".45"
      />
      <path
        class="fl-compass-fill"
        d="M22 84 A58 58 0 0 1 138 84"
        fill="none"
        stroke="#1fa6a2"
        stroke-width="4"
        stroke-linecap="round"
        pathLength="100"
        stroke-dasharray="100"
        stroke-dashoffset="${100 - fill}"
      />
      <g class="fl-compass-needle" style="transform: rotate(${ANGLE[step]}deg)">
        <path d="M80 84 L76 80 L80 26 L84 80 Z" fill="${INK}" />
      </g>
      <circle cx="80" cy="84" r="7" fill="#fafcff" stroke="${INK}" stroke-width="2.5" />
    </svg>
    <ol
      class="fl-compass-steps"
      aria-label="${I.S("How well your partner understands you", "Qué tan bien te entiende tu compañero")}"
    >
      ${COMPASS.map(
        ([en, es], i) =>
          html`<li
            class="${i === step ? "is-current" : ""}"
            ${i === step ? raw('aria-current="step"') : ""}
          >
            ${I.T(en, es)}
          </li>`,
      )}
    </ol>
  </div>`;
}

function thoughtCloudHTML(I, mission, hitIds) {
  const any = conceptsOf(mission).some((c) => hitIds.includes(c.id));
  return html`<div
    class="fl-thought-cloud"
    aria-label="${I.S("Ideas the character heard", "Ideas que escuchó el personaje")}"
    role="group"
  >
    <span class="fl-thought-empty" ${any ? raw("hidden") : ""}
      >${I.T("Waiting to hear your ideas…", "Esperando tus ideas…")}</span
    >
    ${conceptsOf(mission).map(
      (c) =>
        html`<span
          class="fl-thought-chip"
          data-fl-thought="${c.id}"
          ${hitIds.includes(c.id) ? "" : raw("hidden")}
          >✓ ${I.T(c.label.en, c.label.es)}</span
        >`,
    )}
  </div>`;
}

function planCardHTML(I, mission, resolved) {
  const c = mission.character || {};
  const oldPlan = {
    en: c.openingEn || mission.intro?.en || "",
    es: c.openingEs || mission.intro?.es || "",
  };
  const newPlan = { en: c.resolvedEn || "", es: c.resolvedEs || c.resolvedEn || "" };
  if (!newPlan.en) return "";
  return html`<div class="fl-plan-card${resolved ? " is-flipped" : ""}" data-fl-plan>
    <div class="fl-plan-inner">
      <section class="fl-plan-face fl-plan-old" ${resolved ? raw('aria-hidden="true"') : ""}>
        <h4>${I.T("Old plan", "Plan anterior")}</h4>
        <p>${I.T(oldPlan.en, oldPlan.es)}</p>
      </section>
      <section class="fl-plan-face fl-plan-new" ${resolved ? "" : raw('aria-hidden="true"')}>
        <h4>${I.T("New plan", "Plan nuevo")}</h4>
        <p>${I.T(newPlan.en, newPlan.es)}</p>
      </section>
    </div>
  </div>`;
}

/**
 * Stage HTML for an encounter mission. `evalRes` is evaluateResponse() output (or null); `liveHits` are concept ids
 * heard while typing (used before the first evaluation).
 */
export function encounterStageHTML(mission, { I, evalRes = null, liveHits = [] } = {}) {
  const c = mission.character || { name: "", roleEn: "", roleEs: "" };
  const mood = evalRes?.characterMood || "curious";
  const state = evalRes?.worldState || "initial";
  const step = stepFor(state);
  const hitIds = evalRes
    ? (evalRes.actions?.triggeredActions || []).map((a) => a.id)
    : liveHits || [];
  const line = encounterLine(mission, evalRes);
  const setting = encounterSetting(mission);
  const early = Boolean(BAND_PROFILE[mission.gradeBand]?.audioFirst);
  return html`<div
    class="fl-stage-card fl-encounter-stage fl-enc--${setting}${early ? " is-early" : ""}"
    data-fl-enc-state="${state}"
  >
    <div class="fl-enc-scene">
      ${backdropSVG(setting)}
      <div class="fl-enc-portrait">${renderArchetypePortraitSVG(c, mood, 176)}</div>
      <div class="fl-enc-speech">
        <p class="fl-enc-who"><strong>${c.name}</strong> <span class="fl-enc-role">${I.T(c.roleEn, c.roleEs)}</span></p>
        <p class="fl-enc-bubble" data-fl-enc-line lang="en">${wordsHTML(line.en)}</p>
        ${line.es && line.es !== line.en ? html`<p class="fl-enc-bubble-es">${I.T("", line.es)}</p>` : ""}
        <div class="fl-enc-voice">
          <button type="button" class="fl-mini-btn" data-fl-speak="${line.en}">
            ${icon("volume")} ${I.T("Replay voice", "Repetir voz")}
          </button>
          <span class="fl-talk-wave" aria-hidden="true"
            ><i></i><i></i><i></i><i></i><i></i><i></i><i></i
          ></span>
        </div>
      </div>
    </div>
    <div class="fl-enc-panels">
      ${compassHTML(I, step, evalRes ? (step === 2 ? 100 : fillPct(mission, hitIds)) : fillPct(mission, hitIds))}
      ${thoughtCloudHTML(I, mission, hitIds)}
    </div>
    ${planCardHTML(I, mission, state === "resolved")}
  </div>`;
}

// ── Motion and in-place updates (browser only) ──────────────────────────────────────────────────
/** Reveal the speech bubble word by word (instant under calm motion). Returns the reveal duration in ms. */
export function revealSpeech(rootEl) {
  const words = [...(rootEl?.querySelectorAll?.("[data-fl-enc-line] .fl-word") || [])];
  if (!words.length || reducedMotion() || typeof words[0].animate !== "function") return 0;
  words.forEach((w, i) =>
    w.animate(
      [
        { opacity: 0, transform: "translateY(4px)" },
        { opacity: 1, transform: "none" },
      ],
      {
        duration: 260,
        delay: i * 70,
        easing: "ease-out",
        fill: "backwards",
      },
    ),
  );
  return words.length * 70 + 260;
}

/** Mark the encounter stage as talking while `speech` (speak()'s promise) plays; the waveform runs only then. */
export function markTalking(rootEl, speech) {
  const stage = rootEl?.closest?.(".fl-encounter-stage") || rootEl;
  if (!stage?.classList) return speech;
  stage.classList.add("is-talking");
  return Promise.resolve(speech).finally(() => stage.classList.remove("is-talking"));
}

/** One plan flip when the decision has just changed (the static render already shows the flipped card). */
export function flipPlan(rootEl) {
  const inner = rootEl?.querySelector?.("[data-fl-plan].is-flipped .fl-plan-inner");
  if (!inner || reducedMotion() || typeof inner.animate !== "function") return;
  inner.animate([{ transform: "rotateY(0deg)" }, { transform: "rotateY(180deg)" }], {
    duration: 700,
    easing: "cubic-bezier(.3,.7,.2,1)",
  });
}

/** While typing: show the concepts heard so far in the thought cloud and pre-fill the compass. No rerender. */
export function updateEncounterLive(rootEl, mission, hitIds = []) {
  if (!rootEl?.querySelectorAll) return;
  let any = false;
  for (const chip of rootEl.querySelectorAll("[data-fl-thought]")) {
    const on = hitIds.includes(chip.dataset.flThought);
    any ||= on;
    if (chip.hidden === on) chip.hidden = !on;
  }
  const empty = rootEl.querySelector(".fl-thought-empty");
  if (empty) empty.hidden = any;
  const fill = rootEl.querySelector(".fl-compass-fill");
  if (fill && rootEl.dataset.flEncState !== "resolved")
    fill.setAttribute("stroke-dashoffset", String(100 - fillPct(mission, hitIds)));
}
