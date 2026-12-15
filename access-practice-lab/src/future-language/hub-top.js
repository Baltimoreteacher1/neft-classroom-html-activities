// Future Language Lab: the "go somewhere" half of the Explore page. Everything is visible, nothing hides in a disclosure.
// Order on the page: a jump bar, Museums and adventures (picture tiles), Missions (hub-view.js), Practice a skill,
// Make and play, then the teacher and family guides. Every destination is a direct link or button that says what
// it is in one short line; icons and pictures are decoration. The Language Studios rows come from studio-app.js, the one
// list of that app's pages, so they cannot drift from the site map.

import { html, icon, BASE } from "../util.js";
import { STUDIO_APP_PAGES } from "../studio-app.js";

const STUDIO_HOME = STUDIO_APP_PAGES.find((page) => page.id === "studio-app");
const studioPages = (section) =>
  STUDIO_APP_PAGES.filter((page) => page.label && page.section === section);
// First sentence only: each row shows one line.
const firstSentence = (text) => text.split(/(?<=\.) /)[0];
const TILE_IMG = `${BASE}/pictures/language-studio/tiles`;

const JUMP_STOPS = [
  ["flPlacesTitle", "sparkle", "Museums and adventures", "Museos y aventuras"],
  ["flPickTitle", "worlds", "Missions", "Misiones"],
  ["flPracticeTitle", "language", "Practice a skill", "Practica una destreza"],
  ["flPlayTitle", "writing", "Make and play", "Crea y juega"],
];

/** The jump bar: one button per section, so a student can go straight to what they want. */
export function jumpNavHTML(I) {
  return html`<nav class="fl-jump" aria-label="${I.S("Jump to a section", "Ir a una sección")}">
    ${JUMP_STOPS.map(
      ([id, ico, en, es]) =>
        html`<button type="button" class="fl-jump-btn" data-fl-section-jump="${id}">
          ${icon(ico)} ${I.T(en, es)}
        </button>`,
    )}
  </nav>`;
}

/** One picture tile: a link with a picture, a name and one plain line. */
function tileHTML({ href, img, name, line, tone }) {
  return html`<li>
    <a class="fl-place fl-place--${tone}" href="${href}">
      <span class="fl-place-pic" aria-hidden="true"
        ><img
          src="${TILE_IMG}/${img}.webp"
          width="640"
          height="360"
          alt=""
          loading="lazy"
          decoding="async"
      /></span>
      <span class="fl-place-text">
        <span class="fl-place-name">${name}</span>
        <span class="fl-place-line">${line}</span>
      </span>
      <span class="fl-place-go" aria-hidden="true">${icon("arrow-right")}</span>
    </a>
  </li>`;
}

/**
 * Section 1: museums and adventures. `picker` is the grade-band query value the museum links carry. The Case Files row is
 * a button that opens an evidence board in place (handled in views/future-language.js), so it keeps its own section.
 */
export function placesHTML(I, picker) {
  return html`<section class="fl-sec fl-sec--places" aria-labelledby="flPlacesTitle">
    <header class="fl-section-head">
      <h2 id="flPlacesTitle" tabindex="-1">
        ${I.T("Museums and adventures", "Museos y aventuras")}
      </h2>
      <p>
        ${I.T("Walk into a museum, travel the world, or solve a case.", "Entra a un museo, viaja por el mundo o resuelve un caso.")}
      </p>
    </header>
    <ul class="fl-place-grid" role="list">
      ${tileHTML({
        tone: "art",
        href: `${BASE}/art-museum?grades=${picker}`,
        img: "art-museum",
        name: I.T("Art Museum Tour", "Recorrido por el museo de arte"),
        line: I.T(
          "Step inside famous art. Talk to the artist, then become the artist.",
          "Entra en arte famoso. Habla con el artista y conviértete en el artista.",
        ),
      })}
      ${tileHTML({
        tone: "quest",
        href: `${BASE}/future-language/worldquest/`,
        img: "worldquest",
        name: I.T(
          "WorldQuest — Global Language Adventures",
          "WorldQuest — Aventuras globales de idiomas",
        ),
        line: I.T(
          "Travel to 40 places on all 7 continents. Listen, decide, speak, then write your report.",
          "Viaja a 40 lugares en los 7 continentes. Escucha, decide, habla y escribe tu informe.",
        ),
      })}
      ${tileHTML({
        tone: "lang",
        href: `${BASE}/language-museum?grades=${picker}`,
        img: "language-museum",
        name: I.T("Language Museum & TWR Studio", "Museo del Lenguaje y Taller TWR"),
        line: I.T(
          "Five exhibits and four writing labs.",
          "Cinco salas y cuatro talleres de escritura.",
        ),
      })}
      ${tileHTML({
        tone: "walk",
        href: `${BASE}/museum?grades=${picker}`,
        img: "museum-walk",
        name: I.T("Four-Room Museum Walk", "Recorrido de cuatro salas"),
        line: I.T("Walk through four short rooms.", "Recorre cuatro salas breves."),
      })}
    </ul>
    <section class="fl-row fl-row--case" aria-labelledby="flCaseTitle">
      <span class="fl-row-ico" aria-hidden="true">${icon("words")}</span>
      <span class="fl-row-text">
        <h3 class="fl-row-name" id="flCaseTitle">${I.T("Case Files", "Expedientes")}</h3>
        <span class="fl-row-line"
          >${I.T("Pin the clues. Follow the red string. Then explain what happened.", "Fija las pistas. Sigue el hilo rojo. Luego explica qué pasó.")}</span
        >
      </span>
      <button
        type="button"
        class="fl-secondary-btn"
        data-fl-casefile
        aria-expanded="false"
        aria-controls="flCaseHost"
      >
        ${I.T("Open the case", "Abrir el caso")}
      </button>
      <div id="flCaseHost" class="fl-row-board" data-cf-board-host></div>
    </section>
  </section>`;
}

/** One row: icon, name, one plain line, an arrow. */
function rowHTML({ href, iconName, name, line }) {
  return html`<a class="fl-row" href="${href}">
    <span class="fl-row-ico" aria-hidden="true">${icon(iconName)}</span>
    <span class="fl-row-text"
      ><span class="fl-row-name">${name}</span><span class="fl-row-line">${line}</span></span
    >
    <span class="fl-row-go" aria-hidden="true">${icon("arrow-right")}</span>
  </a>`;
}

const studioRows = (I, pages) =>
  pages.map(
    (page) =>
      html`<li>
        ${rowHTML({
          href: page.path,
          iconName: page.icon,
          name: I.T(page.label[0], page.label[1]),
          line: I.T(firstSentence(page.text[0]), firstSentence(page.text[1])),
        })}
      </li>`,
  );

/** Section 3: the skills, each a direct link into the Language Studios, plus the studios home. */
export function practiceSectionHTML(I) {
  return html`<section class="fl-sec fl-sec--practice" aria-labelledby="flPracticeTitle">
    <header class="fl-section-head">
      <h2 id="flPracticeTitle" tabindex="-1">
        ${I.T("Practice a skill", "Practica una destreza")}
      </h2>
      <p>
        ${I.T("Pick a skill. Plan, try, listen back and get better.", "Elige una destreza. Planifica, prueba, escucha y mejora.")}
      </p>
    </header>
    <ul class="fl-row-list" role="list">
      ${studioRows(I, studioPages("practice"))}
    </ul>
    <p class="fl-sec-more">
      <a href="${STUDIO_HOME.path}"
        >${I.T("See all Language Studios", "Ver todos los Estudios del lenguaje")}
        <span aria-hidden="true">→</span></a
      >
    </p>
  </section>`;
}

/** Section 4: the studios that make or play something, listed in the open. */
export function playSectionHTML(I) {
  return html`<section class="fl-sec fl-sec--play" aria-labelledby="flPlayTitle">
    <header class="fl-section-head">
      <h2 id="flPlayTitle" tabindex="-1">${I.T("Make and play", "Crea y juega")}</h2>
      <p>${I.T("Make a story, a game or a show.", "Crea un cuento, un juego o un espectáculo.")}</p>
    </header>
    <ul class="fl-row-list" role="list">
      ${studioRows(I, studioPages("play"))}
    </ul>
  </section>`;
}

/** Guides for teachers and families: the studios' own notes, folded so students are not asked to choose them. */
export function guidesFoldHTML(I) {
  const pages = [...studioPages("teach"), ...studioPages("family")];
  return html`<details class="fl-guides-fold">
    <summary>${I.T("Guides for teachers and families", "Guías para docentes y familias")}</summary>
    <ul class="fl-row-list" role="list">
      ${studioRows(I, pages)}
    </ul>
  </details>`;
}
