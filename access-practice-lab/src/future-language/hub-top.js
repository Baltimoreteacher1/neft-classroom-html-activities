// Future Language Lab: the top of the hub. Option cards only: six lab cards that filter the mission list, then the
// Language Museum, Art Museum Tour, My Language Passport and the Language Studios card with its activities. Every card is
// a real button or link; icons are decoration. Progress is text.

import { html, icon, raw, BASE } from "../util.js";
import { cardArtSVG } from "./card-art.js";
import { STUDIO_APP_PAGES } from "../studio-app.js";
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
// The Language Studios app (/studios/language), grouped the way a student chooses: practice a skill, play, or read a
// guide. Entries come from studio-app.js, the one list of the app's pages, so the card cannot drift from the site map.
const STUDIO_HOME = STUDIO_APP_PAGES.find((page) => page.id === "studio-app");
const STUDIO_GROUPS = Object.freeze(
  [
    { id: "practice", sections: ["practice"], en: "Practice a skill", es: "Practica una destreza" },
    { id: "play", sections: ["play"], en: "Play and create", es: "Juega y crea" },
    { id: "guides", sections: ["teach", "family"], en: "Guides", es: "Guías" },
  ].map((group) => ({
    ...group,
    pages: STUDIO_APP_PAGES.filter((page) => page.label && group.sections.includes(page.section)),
  })),
);
// First sentence only: the card shows one line per activity.
const firstSentence = (text) => text.split(/(?<=\.) /)[0];

/** The Language Studios card: a link to the studios home and every studio inside it as its own direct link. */
export function studiosCardHTML(I) {
  return html`<li class="fl-lab-wide">
    <section class="fl-lab-card fl-lab--studios" aria-labelledby="flStudiosTitle">
      <span class="fl-lab-ico" aria-hidden="true">${icon(STUDIO_HOME.icon)}</span>
      <h3 class="fl-lab-name" id="flStudiosTitle">
        <a class="fl-studios-home" href="${STUDIO_HOME.path}">${I.T(STUDIO_HOME.title[0], STUDIO_HOME.title[1])} <span aria-hidden="true">→</span></a>
      </h3>
      <p class="fl-lab-line">${I.T(
        "Speaking, writing, words, reading, games and stories for grades 3–8. Pick an activity to start it.",
        "Hablar, escribir, palabras, lectura, juegos y cuentos para los grados 3–8. Elige una actividad para empezar.",
      )}</p>
      <div class="fl-studios-groups">
        ${STUDIO_GROUPS.map(
          (group) => html`<div class="fl-studios-group">
            <h4 id="flStudios-${group.id}">${I.T(group.en, group.es)}</h4>
            <ul role="list" aria-labelledby="flStudios-${group.id}">
              ${group.pages.map(
                (page) => html`<li>
                  <a class="fl-studio-link" href="${page.path}">
                    <span class="fl-studio-name">${I.T(page.label[0], page.label[1])}</span>
                    <span class="fl-studio-line">${I.T(firstSentence(page.text[0]), firstSentence(page.text[1]))}</span>
                  </a>
                </li>`,
              )}
            </ul>
          </div>`,
        )}
      </div>
    </section>
  </li>`;
}

const LAB_COLOR = Object.freeze(Object.fromEntries(ENGINE_LABS.map((l) => [l.id, l.color])));

// A tiny scene per lab, decorative. Moving parts carry .fl-amb and only run while the card is hovered or focused.
const VIGNETTES = Object.freeze({
  worlds: `<rect width="96" height="48" rx="10" fill="#e3f2ee"/><path d="M0 40 q24 -12 48 -4 t48 -2 v14 h-96 z" fill="#2fa36c"/>
    <path d="M30 36 v-12" stroke="#15324a" stroke-width="2"/><circle cx="30" cy="20" r="7" fill="#2a7f56"/>
    <g class="fl-amb fl-ca-drift"><ellipse cx="62" cy="12" rx="10" ry="4.5" fill="#fafcff"/><ellipse cx="70" cy="9" rx="7" ry="4.5" fill="#fafcff"/></g>`,
  simulations: `<rect width="96" height="48" rx="10" fill="#e3f2ee"/><path d="M58 44 l2 -30 l2 30 z" fill="#fafcff" stroke="#15324a" stroke-width="1.5"/>
    <g transform="translate(60 14)"><g class="fl-amb fl-ca-turn"><path d="M0 0 l2 -12 h-4 z M0 0 l-11 6 l2 3 z M0 0 l10 7 l-2 3 z" fill="#0d7a74"/><circle r="2.5" fill="#f0b443"/></g></g>
    <path d="M14 42 h22 l-4 -16 h-14 z" fill="#1fa6a2" stroke="#15324a" stroke-width="1.5"/><path d="M20 26 v-8 h10 v8" fill="none" stroke="#15324a" stroke-width="1.5"/>`,
  encounters: `<rect width="96" height="48" rx="10" fill="#fdf6e0"/>
    <g class="fl-amb fl-ca-bob"><rect x="10" y="8" width="38" height="18" rx="8" fill="#fafcff" stroke="#0d7a74" stroke-width="2"/><path d="M18 26 l-4 7 l10 -7" fill="#fafcff" stroke="#0d7a74" stroke-width="2"/></g>
    <rect x="46" y="22" width="40" height="18" rx="8" fill="#f0b443" stroke="#15324a" stroke-width="1.5"/>`,
  voice: `<rect width="96" height="48" rx="10" fill="#fbe3da"/><rect x="42" y="8" width="12" height="22" rx="6" fill="#c85a38"/><path d="M36 24 a12 12 0 0 0 24 0 M48 36 v6" stroke="#15324a" stroke-width="2" fill="none"/>
    <g class="fl-amb fl-ca-twinkle" fill="#0d7a74"><rect x="14" y="18" width="4" height="12" rx="2"/><rect x="22" y="12" width="4" height="24" rx="2"/><rect x="70" y="14" width="4" height="20" rx="2"/><rect x="78" y="19" width="4" height="10" rx="2"/></g>`,
  director: `<rect width="96" height="48" rx="10" fill="#e3f2ee"/>
    ${[10, 38, 66].map((x, i) => `<rect x="${x}" y="12" width="22" height="24" rx="3" fill="#fafcff" stroke="#15324a" stroke-width="1.5"/><circle cx="${x + 8}" cy="20" r="3" fill="${["#f0b443", "#0d7a74", "#c85a38"][i]}"/>`).join("")}
    <g class="fl-amb fl-ca-twinkle"><path d="M84 8 l2 4 l4 1 l-4 2 l-1 4 l-2 -3 l-4 0 l3 -3 z" fill="#f0b443"/></g>`,
  council: `<rect width="96" height="48" rx="10" fill="#e3f2ee"/><path d="M48 10 v28" stroke="#15324a" stroke-width="2.5"/><path d="M36 42 h24" stroke="#15324a" stroke-width="3"/>
    <g class="fl-amb fl-ca-bob"><path d="M24 14 h48" stroke="#15324a" stroke-width="2.5"/><path d="M24 14 l-8 14 h16 z" fill="#0d7a74"/><path d="M72 14 l-8 14 h16 z" fill="#f0b443"/></g>`,
});

/** A circular progress ring (finished / total) drawn around the lab icon. Decorative: the count is text. */
function ringSVG(p, color) {
  const r = 28;
  const c = 2 * Math.PI * r;
  const frac = p.total ? Math.max(0, Math.min(1, p.done / p.total)) : 0;
  return `<svg class="fl-ring" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
    <circle cx="32" cy="32" r="${r}" fill="none" stroke="#e3e8ec" stroke-width="5"/>
    <circle cx="32" cy="32" r="${r}" fill="none" stroke="${color}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${(c * frac).toFixed(1)} ${c.toFixed(1)}" ${frac ? "" : 'opacity="0"'}/>
  </svg>`;
}

// Small pictures for the "Museums, studios and your passport" cards, drawn like the six lab vignettes (96 x 48).
const PLACE_VIGNETTES = Object.freeze({
  museum: `<rect width="96" height="48" rx="10" fill="#e3f2ee"/><path d="M14 18 L48 4 L82 18 z" fill="#fafcff" stroke="#15324a" stroke-width="2" stroke-linejoin="round"/>
    ${[22, 38, 54, 70].map((x) => `<rect x="${x}" y="20" width="6" height="18" rx="1.5" fill="#fafcff" stroke="#15324a" stroke-width="1.5"/>`).join("")}
    <path d="M10 44 h76 M14 38 h68" stroke="#15324a" stroke-width="2.5" stroke-linecap="round"/><circle cx="48" cy="14" r="2.6" fill="#f0b443"/>`,
  passport: `<rect width="96" height="48" rx="10" fill="#fdf3d0"/><rect x="26" y="6" width="44" height="36" rx="5" fill="#15324a"/><rect x="30" y="10" width="36" height="28" rx="3" fill="#fafcff"/>
    <circle cx="48" cy="24" r="9" fill="none" stroke="#1fa6a2" stroke-width="2.5"/><path d="M43.5 24.5 l3.5 3.5 l6 -7" fill="none" stroke="#2a7f56" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="14" cy="14" r="2" fill="#f0b443"/><circle cx="84" cy="34" r="2.4" fill="#1fa6a2"/>`,
  casefile: `<rect width="96" height="48" rx="10" fill="#f3e6c8"/><rect x="8" y="9" width="24" height="18" rx="2" fill="#fafcff" stroke="#15324a" stroke-width="1.5"/>
    <rect x="62" y="6" width="26" height="16" rx="2" fill="#fafcff" stroke="#15324a" stroke-width="1.5"/><rect x="38" y="28" width="26" height="15" rx="2" fill="#fafcff" stroke="#15324a" stroke-width="1.5"/>
    <path d="M20 12 L74 12 M74 12 L51 31" fill="none" stroke="#c0392b" stroke-width="1.8" stroke-linecap="round"/>
    <circle cx="20" cy="12" r="2.6" fill="#c0392b"/><circle cx="74" cy="12" r="2.6" fill="#c0392b"/><circle cx="51" cy="31" r="2.6" fill="#c0392b"/>`,
});

/** The picture row on a place card: the icon, then a vignette (or a real artwork thumbnail). Decoration only. */
const placeTopHTML = (iconName, art) =>
  html`<span class="fl-lab-top" aria-hidden="true"><span class="fl-lab-ico">${icon(iconName)}</span>${art}</span>`;
const vignette = (id) =>
  html`<svg class="fl-lab-vignette" viewBox="0 0 96 48" aria-hidden="true" focusable="false">${raw(PLACE_VIGNETTES[id])}</svg>`;
// Hokusai, The Great Wave (public domain, from the Meet the Artists wing).
const artThumb = () =>
  html`<img class="fl-lab-vignette fl-lab-photo" src="${BASE}/masterworks/thumbs/hokusai-wave.webp" alt="" width="96" height="48" loading="lazy" decoding="async" />`;

/** The "Start here" card: the recommended next mission, first in the hub grid. `featured` = { mission, kind }. */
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
      <h3 id="flFeatureTitle">${I.T(m.title.en, m.title.es)}</h3>
      <p class="fl-start-line">${I.T(m.purpose.en, m.purpose.es)}</p>
      <p class="fl-feature-verb">${icon(verb.icon)} <span><strong>${I.T("What you will do:", "Qué vas a hacer:")}</strong> ${I.T(verb.en, verb.es)}</span></p>
      <button type="button" class="fl-primary-btn fl-feature-go" data-fl-open="${m.id}">
        ${featured.kind === "continue" ? I.T("Keep going", "Continuar") : I.T("Start", "Empezar")} ${icon("arrow-right")}
      </button>
    </div>
  </section>`;
}

/**
 * Option cards. `progress` comes from labProgress(); `focus` is the chosen lab id or "all"; `picker` is the grade-band
 * query value the Museum link carries. Six lab cards filter the missions below (a toggle: aria-pressed + a "Showing"
 * tag, not colour alone); the Museum card links out and the Passport card opens the passport tab.
 */
export function labCardsHTML(I, progress, focus, picker, catalog = "", start = "") {
  const summary =
    progress.doneTotal === 0
      ? I.T("Pick a lab to see its missions.", "Elige un laboratorio para ver sus misiones.")
      : I.T(
          `${progress.labsLit} of 6 labs lit · ${progress.doneTotal} of ${progress.missionTotal} missions finished. Pick a lab to see its missions.`,
          `${progress.labsLit} de 6 laboratorios encendidos · ${progress.doneTotal} de ${progress.missionTotal} misiones terminadas. Elige un laboratorio para ver sus misiones.`,
        );
  return html`<section class="fl-labs fl-discovery-labs" aria-labelledby="flLabsTitle">
    <header class="fl-labs-head">
      <h2 id="flLabsTitle">${I.T("Explore the six labs", "Explora los seis laboratorios")}</h2>
      <p class="fl-engine-summary">${summary}</p>
      ${
        focus !== "all"
          ? html`<button type="button" class="fl-secondary-btn fl-labs-all" data-fl-filter="all">${I.T("Show all missions", "Ver todas las misiones")}</button>`
          : ""
      }
    </header>
    <ul class="fl-lab-grid" role="list">
      ${start ? html`<li class="fl-lab-wide fl-start-li">${start}</li>` : ""}
      ${progress.systems.map((p) => {
        const sys = systemMeta(p.id);
        const on = focus === p.id;
        const line = LAB_LINES[p.id];
        return html`<li>
          <button type="button" class="fl-lab-card fl-lab--${p.id}${on ? " is-on" : ""}" style="--lab:${LAB_COLOR[p.id]}" aria-pressed="${on ? "true" : "false"}" data-fl-filter="${on ? "all" : p.id}">
            <span class="fl-lab-top" aria-hidden="true">
              <span class="fl-lab-ring">${raw(ringSVG(p, LAB_COLOR[p.id]))}<span class="fl-lab-ico">${icon(sys.icon)}</span></span>
              <svg class="fl-lab-vignette" viewBox="0 0 96 48" aria-hidden="true" focusable="false">${raw(VIGNETTES[p.id] || "")}</svg>
            </span>
            <span class="fl-lab-name">${I.T(sys.en, sys.es)}</span>
            <span class="fl-lab-line">${I.T(line[0], line[1])}</span>
            <span class="fl-lab-count">${I.T(`${p.done} of ${p.total} finished`, `${p.done} de ${p.total} terminadas`)}</span>
            ${on ? html`<span class="fl-lab-on">✓ ${I.T("Showing", "Mostrando")}</span>` : ""}
          </button>
        </li>`;
      })}
    </ul>
  </section>
  ${catalog}
  <section class="fl-labs fl-discovery-links" aria-labelledby="flMorePlaces">
    <header class="fl-labs-head"><h2 id="flMorePlaces">${I.T("Museums, studios and your passport", "Museos, estudios y tu pasaporte")}</h2></header>
    <ul class="fl-lab-grid" role="list">
      <li class="fl-lab-wide">
        <a class="fl-lab-card fl-lab--quest" href="${BASE}/future-language/worldquest/">
          <img class="fl-lab-photo" src="${BASE}/future-language/worldquest/src/assets/images/wq_hero_expedition_1797165092573.jpg" alt="" loading="lazy" width="1200" height="648" />
          <span class="fl-lab-name">${I.T("WorldQuest — Global Language Adventures", "WorldQuest — Aventuras globales de idiomas")}</span>
          <span class="fl-lab-line">${I.T("Travel to 40 places on all 7 continents. Listen, read a clue, decide, speak, then write your report.", "Viaja a 40 lugares en los 7 continentes. Escucha, lee una pista, decide, habla y escribe tu informe.")}</span>
          <span class="fl-lab-count">${I.T("40 missions · 7 continents · Grades K–12 · Family Mode in 5 languages", "40 misiones · 7 continentes · Grados K–12 · Modo familiar en 5 idiomas")}</span>
        </a>
      </li>
      <li>
        <a class="fl-lab-card fl-lab--studio-museum" href="${BASE}/future-language/language-museum/">
          <img class="fl-lab-photo" src="${BASE}/future-language/language-museum/src/assets/images/museum_harbor_clues_1797162201349.jpg" alt="" loading="lazy" width="1024" height="768" />
          <span class="fl-lab-name">${I.T("Language Museum & TWR Studio", "Museo del Lenguaje y Taller TWR")}</span>
          <span class="fl-lab-line">${I.T("Five exhibits, four TWR writing labs, a teacher bridge and a family corner.", "Cinco salas, cuatro talleres de escritura TWR, un puente docente y un rincón familiar.")}</span>
        </a>
      </li>
      <li>
        <a class="fl-lab-card fl-lab--museum" href="${BASE}/museum?grades=${picker}">
          ${placeTopHTML("worlds", vignette("museum"))}
          <span class="fl-lab-name">${I.T("Language Museum", "Museo del Lenguaje")}</span>
          <span class="fl-lab-line">${I.T("Walk through four short rooms.", "Recorre cuatro salas breves.")}</span>
        </a>
      </li>
      <li>
        <a class="fl-lab-card fl-lab--art" href="${BASE}/art-museum?grades=${picker}">
          ${placeTopHTML("worlds", artThumb())}
          <span class="fl-lab-name">${I.T("Art Museum Tour", "Recorrido por el museo de arte")}</span>
          <span class="fl-lab-line">${I.T("Step inside famous art. Talk to the artist, then become the artist.", "Entra en arte famoso. Habla con el artista y conviértete en el artista.")}</span>
        </a>
      </li>
      <li>
        <button type="button" class="fl-lab-card fl-lab--passport" data-fl-tab="passport">
          ${placeTopHTML("growth", vignette("passport"))}
          <span class="fl-lab-name">${I.T("My Language Passport", "Mi Pasaporte")}</span>
          <span class="fl-lab-line">${I.T("See the missions you finished.", "Mira las misiones terminadas.")}</span>
        </button>
      </li>
      <li class="fl-lab-wide">
        <section class="fl-lab-card fl-lab--casefile" aria-labelledby="flCaseTitle">
          ${placeTopHTML("words", vignette("casefile"))}
          <h3 class="fl-lab-name" id="flCaseTitle">${I.T("Case Files", "Expedientes")}</h3>
          <p class="fl-lab-line">${I.T("Pin the clues. Follow the red string. Then explain what happened.", "Fija las pistas. Sigue el hilo rojo. Luego explica qué pasó.")}</p>
          <button type="button" class="fl-secondary-btn" data-fl-casefile aria-expanded="false" aria-controls="flCaseHost">${I.T("Open the case", "Abrir el caso")}</button>
          <div id="flCaseHost" data-cf-board-host></div>
        </section>
      </li>
      ${studiosCardHTML(I)}
    </ul>
  </section>`;
}
