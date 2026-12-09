// Future Language Lab: the hub (explore tab). Top of the page: the "Start here" card, then six large lab cards,
// then the mission picker. Takes the view's in-memory `ui` state as an argument so it stays a pure renderer.

import { BAND_INFO } from "../bands.js";
import { html, icon, BASE } from "../util.js";
import { cardArtSVG } from "./card-art.js";
import { ALL_MISSIONS, missionsForBand, systemMeta } from "./catalog.js";
import { labProgress } from "./engine-progress.js";
import { labCardsHTML, startCardHTML } from "./hub-top.js";
import { BAND_PROFILE, GRADE_BANDS } from "./schema.js";
import { recommendNextMission } from "./state.js";

const EXHIBITS = [
  {
    id: "many-ways",
    icon: "language",
    en: ["One idea, many ways in", "Students meet a shared idea through worlds, simulations, audio, models, and text—then choose how to communicate understanding."],
    es: ["Una idea, muchas formas de entrar", "Los estudiantes conocen una idea con mundos, simulaciones, audio y texto."],
  },
  {
    id: "right-support",
    icon: "growth",
    en: ["Support that fades with growth", "Sentence frames, bilingual bridges, and cues adjust automatically as students demonstrate independence."],
    es: ["Apoyos que evolucionan", "Los marcos, puentes bilingües y pistas se ajustan a medida que crece la independencia."],
  },
  {
    id: "real-audience",
    icon: "families",
    en: ["Language that changes the world", "When students explain, clarify, or argue, the environment, simulation, or character responds to their meaning."],
    es: ["Lenguaje que transforma el mundo", "Al explicar, aclarar o argumentar, el entorno y los personajes responden al significado."],
  },
  {
    id: "learner-authorship",
    icon: "writing",
    en: ["Revision and independent transfer", "Every mission pairs dual-axis feedback (content + language) with revision and an unfamiliar transfer scenario."],
    es: ["Revisión y transferencia independiente", "Cada misión combina retroalimentación de contenido y lenguaje con revisión y transferencia."],
  },
];

export function bandPickerHTML(I, band) {
  return html`<nav class="fl-band-bar" aria-label="${I.S("Choose grade band", "Elige el grupo de grados")}">
    <span class="fl-band-label">${I.T("Grade band:", "Grados:")}</span>
    <div class="fl-band-pills">
      ${GRADE_BANDS.map((b) => {
        const info = BAND_PROFILE[b];
        const picker = BAND_INFO[b]?.picker || b;
        const active = b === band;
        return html`<a
          class="fl-band-pill${active ? " is-active" : ""}"
          href="${BASE}/future-language?grades=${picker}"
          data-fl-band="${b}"
          aria-current="${active ? "page" : "false"}"
        >${I.T(info.labelEn, info.labelEs)}</a>`;
      })}
    </div>
  </nav>`;
}

// Plain words for the four Key Language Uses: what a student DOES in the mission.
export const VERBS = Object.freeze({
  Explain: { icon: "bulb", en: "Explain how or why", es: "Explicar cómo o por qué" },
  Inform: { icon: "words", en: "Teach or give directions", es: "Enseñar o dar instrucciones" },
  Argue: { icon: "conversation", en: "Convince someone", es: "Convencer a alguien" },
  Narrate: { icon: "writing", en: "Tell a story", es: "Contar una historia" },
});
const VERB_ORDER = ["Explain", "Inform", "Argue", "Narrate"];
// How many cards show before "Show all": a short first screen instead of the whole catalogue.
const FIRST_CARDS = 6;

export function missionStatus(state, mission) {
  if (state.evidence.some((e) => e.missionId === mission.id && e.transferred)) return "done";
  if (state.activeDrafts[mission.id]?.draft) return "started";
  return "new";
}

/** The one mission the hub offers first: the newest unfinished draft in this grade band, else a recommended start. */
function featuredMission(state, band) {
  const drafts = missionsForBand(band)
    .filter((m) => missionStatus(state, m) === "started")
    .sort((a, b) => String(state.activeDrafts[b.id]?.updatedAt || "").localeCompare(String(state.activeDrafts[a.id]?.updatedAt || "")));
  if (drafts.length) return { mission: drafts[0], kind: "continue" };
  const rec = recommendNextMission(state, band, ALL_MISSIONS);
  if (!rec) return null;
  const anyDone = state.evidence.some((e) => e.band === band && e.transferred);
  return { mission: rec.mission, kind: anyDone ? "next" : "first" };
}

function missionCardHTML(I, m, state) {
  const sys = systemMeta(m.system);
  const verb = VERBS[m.keyLanguageUse];
  const status = missionStatus(state, m);
  const statusText = status === "done" ? I.T("Finished", "Terminada") : status === "started" ? I.T("Keep going", "Sigue") : "";
  return html`<li class="fl-mcard fl-tone--${sys.tone}${status === "done" ? " is-done" : ""}" data-fl-card-system="${m.system}" data-fl-card-verb="${m.keyLanguageUse}">
    <div class="fl-mcard-art">${cardArtSVG(m)}${statusText ? html`<span class="fl-mcard-status is-${status}">${status === "done" ? "✓ " : ""}${statusText}</span>` : ""}</div>
    <div class="fl-mcard-body">
      <p class="fl-mcard-verb">${icon(verb.icon)} ${I.T(verb.en, verb.es)}</p>
      <h3><button type="button" class="fl-mcard-open" data-fl-open="${m.id}">${I.T(m.title.en, m.title.es)}</button></h3>
      <p class="fl-mcard-do">${I.T(m.purpose.en, m.purpose.es)}</p>
      <p class="fl-mcard-lab">${I.T(sys.en, sys.es)}</p>
    </div>
  </li>`;
}

export function exploreViewHTML(I, band, state, ui, navHTML = "") {
  const bandMissions = missionsForBand(band);
  const profile = BAND_PROFILE[band] || BAND_PROFILE["3-5"];
  const picker = BAND_INFO[band]?.picker || band;
  const featured = featuredMission(state, band);
  const verbs = VERB_ORDER.filter((v) => bandMissions.some((m) => m.keyLanguageUse === v));
  if (ui.verbFilter !== "all" && !verbs.includes(ui.verbFilter)) ui.verbFilter = "all";
  const statusRank = { started: 0, new: 1, done: 2 };
  const shown = bandMissions
    .filter((m) => ui.systemFilter === "all" || m.system === ui.systemFilter)
    .filter((m) => ui.verbFilter === "all" || m.keyLanguageUse === ui.verbFilter)
    .map((m, i) => ({ m, i, r: statusRank[missionStatus(state, m)] }))
    .sort((a, b) => a.r - b.r || a.i - b.i)
    .map((x) => x.m);
  const limited = !ui.showAllCards && shown.length > FIRST_CARDS + 2;
  const cards = limited ? shown.slice(0, FIRST_CARDS) : shown;
  const lab = ui.systemFilter !== "all" ? systemMeta(ui.systemFilter) : null;
  const fm = featured?.mission;
  const fmVerb = fm ? VERBS[fm.keyLanguageUse] : null;

  const progress = labProgress(state, band, ALL_MISSIONS);
  return html`<div class="fl-explore">
    ${startCardHTML(I, featured, fmVerb)}
    ${navHTML}
    ${labCardsHTML(I, progress, ui.systemFilter)}

    ${
      profile.audioFirst
        ? html`<p class="fl-early-note">${icon("volume")} ${I.T("Every mission can read to you. Tap the speaker buttons to listen.", "Cada misión te lee en voz alta. Toca los botones de bocina para escuchar.")}</p>`
        : ""
    }

    <section class="fl-picker" aria-labelledby="flPickTitle">
      <header class="fl-section-head">
        <h2 id="flPickTitle" tabindex="-1">${I.T("Pick a mission", "Elige una misión")}</h2>
        <p>${I.T("What do you want to do with your words?", "¿Qué quieres hacer con tus palabras?")}</p>
      </header>
      <div class="fl-verb-row" role="group" aria-label="${I.S("What do you want to do?", "¿Qué quieres hacer?")}">
        <button type="button" class="fl-verb${ui.verbFilter === "all" ? " is-on" : ""}" data-fl-verb="all" aria-pressed="${ui.verbFilter === "all" ? "true" : "false"}">
          ${I.T("Show me everything", "Mostrar todo")} <span class="fl-verb-n">${bandMissions.length}</span>
        </button>
        ${verbs.map((v) => {
          const on = ui.verbFilter === v;
          const n = bandMissions.filter((m) => m.keyLanguageUse === v).length;
          return html`<button type="button" class="fl-verb${on ? " is-on" : ""}" data-fl-verb="${v}" aria-pressed="${on ? "true" : "false"}">
            ${icon(VERBS[v].icon)} ${I.T(VERBS[v].en, VERBS[v].es)} <span class="fl-verb-n">${n}</span>
          </button>`;
        })}
      </div>
      ${
        lab
          ? html`<p class="fl-lab-filter-note">${I.T(`Showing the ${lab.en} lab only.`, `Solo el laboratorio ${lab.es}.`)}
              <button type="button" class="fl-link-btn" data-fl-filter="all">${I.T("Show all missions", "Ver todas las misiones")}</button></p>`
          : ""
      }
      <p class="visually-hidden" aria-live="polite">${I.S(`${shown.length} missions`, `${shown.length} misiones`)}</p>
      ${
        shown.length
          ? html`<ul class="fl-card-grid" role="list">${cards.map((m) => missionCardHTML(I, m, state))}</ul>`
          : html`<p class="fl-empty-pick">${I.T("No missions match both choices.", "Ninguna misión coincide.")}
              <button type="button" class="fl-link-btn" data-fl-reset-pick>${I.T("Show every mission", "Ver todas")}</button></p>`
      }
      ${
        limited
          ? html`<div class="fl-more-row"><button type="button" class="fl-secondary-btn" data-fl-show-all>${I.T(`Show all ${shown.length} missions`, `Ver las ${shown.length} misiones`)}</button></div>`
          : ""
      }
    </section>

    <nav class="fl-also" aria-label="${I.S("More to explore", "Más para explorar")}">
      <a class="fl-also-link" href="${BASE}/museum?grades=${picker}">${icon("worlds")} <span><strong>${I.T("Language Museum", "Museo del Lenguaje")}</strong> ${I.T("Four short rooms to explore.", "Cuatro salas breves.")}</span></a>
      <button type="button" class="fl-also-link" data-fl-tab="passport">${icon("growth")} <span><strong>${I.T("My Language Passport", "Mi Pasaporte")}</strong> ${I.T("See the missions you finished.", "Mira las misiones terminadas.")}</span></button>
    </nav>

    <details class="fl-educator-fold">
      <summary>${I.T("For teachers: goals, WIDA alignment and privacy", "Para docentes: metas, alineación WIDA y privacidad")}</summary>
      <div class="fl-exhibits">
        ${EXHIBITS.map(
          (ex, i) => html`<article class="fl-exhibit">
            <div class="fl-exhibit-number" aria-hidden="true">0${i + 1}</div>
            <div class="fl-exhibit-icon" aria-hidden="true">${icon(ex.icon)}</div>
            <h3>${I.T(ex.en[0], ex.es[0])}</h3>
            <p>${I.T(ex.en[1], ex.es[1])}</p>
          </article>`,
        )}
      </div>
      <div class="fl-teacher-table-wrap">
        <table class="fl-teacher-table">
          <caption>${I.T(`Missions for ${profile.labelEn}`, `Misiones para ${profile.labelEs}`)}</caption>
          <thead><tr><th scope="col">${I.T("Mission", "Misión")}</th><th scope="col">${I.T("Lab", "Laboratorio")}</th><th scope="col">${I.T("Key language use", "Uso clave")}</th><th scope="col">WIDA</th><th scope="col">${I.T("Language goal", "Meta de lenguaje")}</th></tr></thead>
          <tbody>${bandMissions.map(
            (m) => html`<tr><th scope="row">${I.T(m.title.en, m.title.es)}</th><td>${I.T(systemMeta(m.system).en, systemMeta(m.system).es)}</td><td>${m.keyLanguageUse}</td><td><code>${m.widaStandard}</code></td><td>${I.T(m.languageObjective.en, m.languageObjective.es)}</td></tr>`,
          )}</tbody>
        </table>
      </div>
      <p class="fl-privacy-note">
        ${I.T(
          "Local-first privacy: All drafts, voice recordings, and Language Passport entries stay strictly in this browser. The lab uploads nothing and needs no accounts. If a student presses Say it, the browser itself turns speech into words, on the device when it can and otherwise with the browser maker's speech service. Typing and word tiles never use it. Future Language Lab never claims to generate an official WIDA ACCESS score.",
          "Privacidad local: Todos los borradores, grabaciones y el Pasaporte se quedan en este navegador. El laboratorio no sube nada ni requiere cuentas. Si un estudiante presiona Dilo, el propio navegador convierte la voz en palabras, en el dispositivo si puede y, si no, con el servicio de voz de su fabricante. Escribir y las fichas nunca lo usan.",
        )}
      </p>
    </details>
  </div>`;
}

