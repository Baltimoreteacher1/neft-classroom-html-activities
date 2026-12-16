// Future Language Lab — Leveled ESOL supports (one shared place for every mission).
//
// The three support tiers a student already picks map to WIDA proficiency bands:
//   tier 1 → Levels 1–2 (Entering / Emerging):   fill-in-the-blank frames, bilingual word bank, short model
//   tier 2 → Levels 3–4 (Developing / Expanding): sentence starters built from the mission's own frame
//   tier 3 → Levels 5–6 (Bridging / Reaching):    academic connectors for the mission's language use
// Every level gets a word bank with short definitions and a model answer written for that level
// (level-models.js; each one is scored by the mission's own engine in tools/future-language-levels.test.mjs).
// These are practice supports, not WIDA scores. ES-REVIEW: Spanish is machine-assisted and needs native review.

import { readLevel } from "../../../shared/activity-tools/level.js";
import { ensureStylesheet, html, icon } from "../util.js";
import { LEVEL_MODELS } from "./level-models.js";

export const LEVEL_BANDS = Object.freeze([
  {
    tier: 1,
    key: "l12",
    en: "Levels 1–2 · Entering & Emerging",
    es: "Niveles 1–2 · Inicial y Emergente",
    framesEn: "Fill in the blanks",
    framesEs: "Completa los espacios",
  },
  {
    tier: 2,
    key: "l34",
    en: "Levels 3–4 · Developing & Expanding",
    es: "Niveles 3–4 · En desarrollo y En expansión",
    framesEn: "Sentence starters",
    framesEs: "Inicios de oración",
  },
  {
    tier: 3,
    key: "l56",
    en: "Levels 5–6 · Bridging & Reaching",
    es: "Niveles 5–6 · Transición y Dominio",
    framesEn: "Academic connectors",
    framesEs: "Conectores académicos",
  },
]);

const EARLY = new Set(["K", "1", "2-3"]);
const bandGroup = (gradeBand) =>
  EARLY.has(gradeBand) ? "early" : gradeBand === "6-8" ? "upper" : "mid";

/** Connectors for Levels 5–6, by key language use and grade group. `{en, es}` pairs. */
export const ACADEMIC_CONNECTORS = Object.freeze({
  Narrate: {
    early: [
      ["First,", "Primero,"],
      ["Next,", "Después,"],
      ["Then,", "Luego,"],
      ["At the end,", "Al final,"],
    ],
    mid: [
      ["At first,", "Al principio,"],
      ["After that,", "Después de eso,"],
      ["Suddenly,", "De repente,"],
      ["Finally,", "Finalmente,"],
    ],
    upper: [
      ["Meanwhile,", "Mientras tanto,"],
      ["As a result,", "Como resultado,"],
      ["Eventually,", "Con el tiempo,"],
      ["In the end,", "Al final,"],
    ],
  },
  Inform: {
    early: [
      ["also", "también"],
      ["Another fact is", "Otro dato es"],
      ["For example,", "Por ejemplo,"],
      ["It has", "Tiene"],
    ],
    mid: [
      ["For example,", "Por ejemplo,"],
      ["In addition,", "Además,"],
      ["Another fact is", "Otro dato es"],
      ["This shows that", "Esto muestra que"],
    ],
    upper: [
      ["For instance,", "Por ejemplo,"],
      ["In addition,", "Además,"],
      ["Specifically,", "Específicamente,"],
      ["Similarly,", "De manera similar,"],
    ],
  },
  Explain: {
    early: [
      ["because", "porque"],
      ["so", "así que"],
      ["when", "cuando"],
      ["First … then …", "Primero … luego …"],
    ],
    mid: [
      ["As a result,", "Como resultado,"],
      ["This causes", "Esto causa"],
      ["Therefore,", "Por lo tanto,"],
      ["because", "porque"],
    ],
    upper: [
      ["Consequently,", "En consecuencia,"],
      ["This happens because", "Esto pasa porque"],
      ["Due to", "Debido a"],
      ["As a result,", "Como resultado,"],
    ],
  },
  Argue: {
    early: [
      ["I think", "Creo que"],
      ["because", "porque"],
      ["so", "así que"],
      ["The best way is", "La mejor forma es"],
    ],
    mid: [
      ["I believe", "Creo que"],
      ["For example,", "Por ejemplo,"],
      ["That is why", "Por eso"],
      ["Some people think …, but", "Algunos piensan …, pero"],
    ],
    upper: [
      ["Although", "Aunque"],
      ["However,", "Sin embargo,"],
      ["The evidence shows", "La evidencia muestra"],
      ["Therefore,", "Por lo tanto,"],
    ],
  },
});

const GENERIC_STARTERS = Object.freeze({
  Narrate: [
    ["First, …", "Primero, …"],
    ["After that, …", "Después de eso, …"],
  ],
  Inform: [
    ["One important fact is …", "Un dato importante es …"],
    ["It also …", "También …"],
  ],
  Explain: [
    ["This happens because …", "Esto pasa porque …"],
    ["As a result, …", "Como resultado, …"],
  ],
  Argue: [
    ["I think we should …", "Creo que debemos …"],
    ["My reason is …", "Mi razón es …"],
  ],
});

const BLANK = /_{2,}/;
const sentencesOf = (text) =>
  String(text || "")
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

/** "I think we should ___ because ___." → "I think we should …" (null when the sentence opens with a blank). */
function starterOf(sentence) {
  const i = sentence.search(BLANK);
  if (i < 0) return null;
  const head = sentence
    .slice(0, i)
    .trim()
    .replace(/[,:;(]$/, "")
    .trim();
  return head.split(/\s+/).length >= 2 ? `${head} …` : null;
}

/** Sentence starters for Levels 3–4, cut from the mission's own Level 1–2 frame so they fit the task. */
export function startersFor(mission) {
  const en = sentencesOf(mission.scaffolds?.tier1?.en).map(starterOf);
  const es = sentencesOf(mission.scaffolds?.tier1?.es).map(starterOf);
  const pairs = [];
  const seen = new Set();
  en.forEach((s, i) => {
    if (!s || seen.has(s)) return;
    seen.add(s);
    pairs.push([s, en.length === es.length && es[i] ? es[i] : s]);
  });
  for (const g of GENERIC_STARTERS[mission.keyLanguageUse] || GENERIC_STARTERS.Explain) {
    if (pairs.length >= 3) break;
    if (!seen.has(g[0])) pairs.push(g);
  }
  return pairs.slice(0, 4).map(([e, s]) => ({ en: e, es: s }));
}

export function connectorsFor(mission) {
  const set = ACADEMIC_CONNECTORS[mission.keyLanguageUse] || ACADEMIC_CONNECTORS.Explain;
  return set[bandGroup(mission.gradeBand)].map(([e, s]) => ({ en: e, es: s }));
}

/** Word bank: every mission word with its short definition and Spanish help. */
export function wordBankFor(mission) {
  return (mission.vocabulary || []).map((v) => ({
    word: v.word,
    def: v.def,
    cognate: v.cognate || "",
  }));
}

export function bandForTier(tier) {
  return LEVEL_BANDS.find((b) => b.tier === tier) || LEVEL_BANDS[1];
}

/** Everything a student at this tier sees: frames (by level), word bank and that level's model answer. */
export function levelSupportFor(mission, tier) {
  const band = bandForTier(tier);
  const frames =
    band.tier === 1
      ? sentencesOf(mission.scaffolds.tier1.en).map((en, i, all) => ({
          en,
          es:
            sentencesOf(mission.scaffolds.tier1.es).length === all.length
              ? sentencesOf(mission.scaffolds.tier1.es)[i]
              : en,
        }))
      : band.tier === 2
        ? startersFor(mission)
        : connectorsFor(mission);
  return {
    band,
    frames,
    wordBank: wordBankFor(mission),
    model: LEVEL_MODELS[mission.id]?.[band.key] || null,
  };
}

/**
 * The visible "Need help? Show frames for my level" panel. Uses the page's existing handlers:
 * data-fl-tier switches level, data-fl-insert-word appends a word or starter, data-fl-speak reads aloud.
 */
// Open/closed state survives the page's re-render (a level button re-renders the mission).
const openState = { help: "", model: "" };
function bindLevelHelp() {
  if (typeof document === "undefined" || bindLevelHelp.bound) return;
  bindLevelHelp.bound = true;
  document.addEventListener(
    "toggle",
    (e) => {
      const el = e.target;
      if (!(el instanceof HTMLDetailsElement)) return;
      const id = el.closest("[data-fl-level-mission]")?.dataset.flLevelMission || "";
      if (el.classList.contains("fl-level-help")) openState.help = el.open ? id : "";
      else if (el.classList.contains("fl-level-model")) openState.model = el.open ? id : "";
    },
    true,
  );
}

/** The tier that matches the student's saved "My level" (Starter / Core / Stretch), for pages with no tier of their own. */
export function tierFromMyLevel() {
  return { l1_2: 1, l3_4: 2, l5_6: 3 }[readLevel() || "l3_4"] || 2;
}

export function levelHelpHTML(I, mission, tier, { canInsert = true, pickLevel = true } = {}) {
  bindLevelHelp();
  void ensureStylesheet("fl-level-help.css");
  const open = openState.help === mission.id;
  const modelOpen = openState.model === mission.id;
  const sup = levelSupportFor(mission, tier);
  const { band } = sup;
  const insertable = canInsert && band.tier !== 1;
  return html`<details
    class="fl-level-help"
    data-fl-level-help="${band.key}"
    data-fl-level-mission="${mission.id}"
    ${open ? " open" : ""}
  >
    <summary>
      ${icon("language")}
      ${I.T("Need help? Show frames for my level", "¿Necesitas ayuda? Ver marcos para mi nivel")}
    </summary>
    <div class="fl-level-body">
      ${
        pickLevel
          ? html`<div
        class="fl-level-pick"
        role="group"
        aria-label="${I.S("My English level", "Mi nivel de inglés")}"
      >
        ${LEVEL_BANDS.map(
          (b) =>
            html`<button
              type="button"
              class="fl-level-btn${b.tier === band.tier ? " is-on" : ""}"
              data-fl-tier="${b.tier}"
              aria-pressed="${b.tier === band.tier ? "true" : "false"}"
            >
              ${I.T(b.en, b.es)}
            </button>`,
        )}
      </div>`
          : html`<p class="fl-level-h">${I.T(band.en, band.es)}</p>`
      }
      <h4 class="fl-level-h">${I.T(band.framesEn, band.framesEs)}</h4>
      <ul class="fl-level-frames">
        ${sup.frames.map(
          (f) =>
            html`<li>
              <span dir="auto">${I.T(f.en, f.es)}</span>
              <button
                type="button"
                class="fl-mini-btn"
                data-fl-speak="${f.en.replace(/_{2,}/g, "blank")}"
              >
                ${icon("volume")}<span class="visually-hidden">${I.S("Listen", "Escuchar")}</span>
              </button>
              ${
                insertable
                  ? html`<button
                      type="button"
                      class="fl-mini-btn"
                      data-fl-insert-word="${f.en.replace(/\s*…$/, "")}"
                    >
                      +
                      <span class="visually-hidden"
                        >${I.S("Add to my answer", "Agregar a mi respuesta")}</span
                      >
                    </button>`
                  : ""
              }
            </li>`,
        )}
      </ul>
      <h4 class="fl-level-h">${I.T("Word bank", "Banco de palabras")}</h4>
      <dl class="fl-level-words">
        ${sup.wordBank.map(
          (w) =>
            html`<div class="fl-level-word">
              <dt>
                ${
                  canInsert
                    ? html`<button type="button" class="fl-level-word-btn" data-fl-insert-word="${w.word}" title="${I.S("Add to my answer", "Agregar a mi respuesta")}">${w.word}</button>`
                    : html`<strong class="fl-level-word-btn is-static">${w.word}</strong>`
                }
                ${w.cognate ? html`<span class="fl-level-gloss" lang="es">${w.cognate}</span>` : ""}
              </dt>
              <dd>
                ${w.def.en}
                ${band.tier === 1 ? html`<span class="fl-level-gloss" lang="es">${w.def.es}</span>` : ""}
              </dd>
            </div>`,
        )}
      </dl>
      ${
        sup.model
          ? html`<details class="fl-level-model"${modelOpen ? " open" : ""}>
              <summary>
                ${I.T("Show a model answer for my level", "Ver una respuesta modelo para mi nivel")}
              </summary>
              <p dir="auto">${I.T(sup.model.en, sup.model.es)}</p>
              <button type="button" class="fl-mini-btn" data-fl-speak="${sup.model.en}">
                ${icon("volume")} ${I.T("Listen", "Escuchar")}
              </button>
              <p class="fl-level-note">
                ${I.T("Use it as a guide. Then say your own idea in your own words.", "Úsala como guía. Luego di tu propia idea con tus palabras.")}
              </p>
            </details>`
          : ""
      }
      <p class="fl-level-note">
        ${I.T("Spanish help is machine-assisted and still needs native review. These are practice supports, not WIDA scores.", "La ayuda en español es asistida por máquina y necesita revisión nativa. Son apoyos de práctica, no puntajes WIDA.")}
      </p>
    </div>
  </details>`;
}
