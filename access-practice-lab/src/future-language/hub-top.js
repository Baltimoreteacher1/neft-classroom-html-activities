// Future Language Lab: the "go somewhere" half of the hub. The hub has three plain sections in a fixed order:
// Missions (hub-view.js), Practice a skill, and Play and explore. Every destination is a direct link or button that says
// what it is in one short line; icons are decoration. The Language Studios list comes from studio-app.js, the one list
// of that app's pages, so these rows cannot drift from the site map.

import { html, icon, BASE } from "../util.js";
import { STUDIO_APP_PAGES } from "../studio-app.js";

const STUDIO_HOME = STUDIO_APP_PAGES.find((page) => page.id === "studio-app");
const studioPages = (section) =>
  STUDIO_APP_PAGES.filter((page) => page.label && page.section === section);
// First sentence only: each row shows one line.
const firstSentence = (text) => text.split(/(?<=\.) /)[0];

/** One row: icon, name, one plain line, an arrow. */
function rowHTML({ cls = "", href, iconName, name, line }) {
  return html`<a class="fl-row ${cls}" href="${href}">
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

/** Section 2: the skills, each a direct link into the Language Studios, plus the studios home. */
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

/** The default landing state keeps the recommended mission in front and makes exploration one clear next step. */
export function playViewHTML(I, picker) {
  return html`<section class="fl-play-home" aria-labelledby="flPlayHomeTitle">
    <div class="fl-play-home-copy">
      <p class="fl-play-home-kicker">${I.T("Ready when you are", "Cuando quieras, empezamos")}</p>
      <h2 id="flPlayHomeTitle">${I.T("Start playing", "Empieza a jugar")}</h2>
      <p>${I.T("Try the featured mission above, or explore missions by grade, skill, or the kind of thinking you want to do.", "Prueba la misión destacada o explora misiones por grado, destreza o tipo de pensamiento.")}</p>
      <button type="button" class="fl-play-home-link" data-fl-tab="explore">
        ${I.T("Explore all missions", "Explorar todas las misiones")} ${icon("arrow-right")}
      </button>
    </div>
    <details class="fl-more-play">
      <summary>${I.T("More ways to play and practice", "Más formas de jugar y practicar")}</summary>
      ${practiceSectionHTML(I)}
      ${playSectionHTML(I, picker)}
      ${guidesFoldHTML(I)}
    </details>
  </section>`;
}

/**
 * Section 3: play, explore and create. `picker` is the grade-band query value the museum links carry. The Case Files row
 * is a button that opens an evidence board in place (handled in views/future-language.js), so it keeps its own section.
 */
export function playSectionHTML(I, picker) {
  return html`<section class="fl-sec fl-sec--play" aria-labelledby="flPlayTitle">
    <header class="fl-section-head">
      <h2 id="flPlayTitle" tabindex="-1">${I.T("Play and explore", "Juega y explora")}</h2>
      <p>
        ${I.T("Travel, visit a museum, solve a case, or make a story.", "Viaja, visita un museo, resuelve un caso o crea un cuento.")}
      </p>
    </header>
    <ul class="fl-row-list" role="list">
      <li>
        ${rowHTML({
          cls: "fl-row--quest",
          href: `${BASE}/future-language/worldquest/`,
          iconName: "worlds",
          name: I.T(
            "WorldQuest — Global Language Adventures",
            "WorldQuest — Aventuras globales de idiomas",
          ),
          line: I.T(
            "Travel to 40 places on all 7 continents. Listen, read a clue, decide, speak, then write your report.",
            "Viaja a 40 lugares en los 7 continentes. Escucha, lee una pista, decide, habla y escribe tu informe.",
          ),
        })}
      </li>
      <li>
        ${rowHTML({
          href: `${BASE}/language-museum?grades=${picker}`,
          iconName: "writing",
          name: I.T("Language Museum & TWR Studio", "Museo del Lenguaje y Taller TWR"),
          line: I.T(
            "Five exhibits and four writing labs.",
            "Cinco salas y cuatro talleres de escritura.",
          ),
        })}
      </li>
      <li>
        ${rowHTML({
          href: `${BASE}/museum?grades=${picker}`,
          iconName: "language",
          name: I.T("Four-Room Museum Walk", "Recorrido de cuatro salas"),
          line: I.T("Walk through four short rooms.", "Recorre cuatro salas breves."),
        })}
      </li>
      <li>
        ${rowHTML({
          href: `${BASE}/art-museum?grades=${picker}`,
          iconName: "sparkle",
          name: I.T("Art Museum Tour", "Recorrido por el museo de arte"),
          line: I.T(
            "Step inside famous art. Talk to the artist, then become the artist.",
            "Entra en arte famoso. Habla con el artista y conviértete en el artista.",
          ),
        })}
      </li>
      <li>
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
      </li>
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
