// Future Language Lab: the front page's four doors and the list behind each one. The front page shows one mission to start
// and these doors; a door is a link with its own address (?door=), so Back, refresh and shared links work. The Language
// Studios rows come from studio-app.js, the one list of that app's pages, so they cannot drift from the site map.

import { html, icon, BASE } from "../util.js";
import { STUDIO_APP_PAGES } from "../studio-app.js";
import { labHref } from "./lab-bar.js";
import { cardSrc } from "./mission-art.js";
import { PHOTO_CREDITS } from "./photo-credits.js";

const STUDIO_HOME = STUDIO_APP_PAGES.find((page) => page.id === "studio-app");
const studioPages = (section) =>
  STUDIO_APP_PAGES.filter((page) => page.label && page.section === section);
// First sentence only: each row shows one line.
const firstSentence = (text) => text.split(/(?<=\.) /)[0];
const TILE_IMG = `${BASE}/pictures/language-studio/tiles`;
export const PHOTOS = `${BASE}/pictures/future-language`;
// Each studio page's photo. The picture says what the page is before a student reads a word.
const STUDIO_PHOTO = {
  "studio-app-speaking": "speaking",
  "studio-app-writing": "writing",
  "studio-app-words": "words",
  "studio-app-reading": "reading",
  "studio-app-foundations": "foundations",
  "studio-app-games": "games",
  "studio-app-stories": "stories",
  "studio-app-worlds": "worlds",
};

/** The four doors, then the adults' page (a footer link, not a door). `id` is the ?door= value. */
export const DOORS = [
  { id: "missions", photo: cardSrc("w35-ocean-station"), icon: "worlds", name: ["Missions", "Misiones"], line: ["Use your words to change what happens.", "Usa tus palabras para cambiar lo que pasa."] },
  { id: "museums", photo: `${TILE_IMG}/art-museum.webp`, icon: "sparkle", name: ["Art", "Arte"], line: ["Look at art. Talk, write and draw about it.", "Mira arte. Habla, escribe y dibuja sobre él."] },
  { id: "practice", photo: cardSrc("c1-read-aloud"), icon: "language", name: ["Practice a skill", "Practica una destreza"], line: ["Pick a skill. Plan, try, listen back and get better.", "Elige una destreza. Planifica, prueba, escucha y mejora."] },
  { id: "play", photo: cardSrc("d1-lost-kite"), icon: "writing", name: ["Make and play", "Crea y juega"], line: ["Travel the world, solve a case, or make a story or a game.", "Viaja por el mundo, resuelve un caso o crea un cuento o un juego."] },
];
export const GUIDES = { id: "guides", name: ["Guides for teachers and families", "Guías para docentes y familias"], line: ["Notes for adults: goals, WIDA alignment and privacy.", "Notas para adultos: metas, alineación WIDA y privacidad."] };
export const doorById = (id) => [...DOORS, GUIDES].find((d) => d.id === id) || null;

/** The front page under the mission: four doors, then one quiet row. */
export function doorsHTML(I, band) {
  return html`<nav aria-label="${I.S("Choose what to do", "Elige qué hacer")}">
      <ul class="fl-doors" role="list">
        ${DOORS.map(
          (d) => html`<li>
            <a class="fl-door fl-door--${d.id}" href="${labHref(band, d.id)}" data-fl-door="${d.id}">
              <img class="fl-door-pic" src="${d.photo}" width="800" height="450" alt="" decoding="async" />
              <span class="fl-door-name"><span class="fl-door-ico" aria-hidden="true">${icon(d.icon)}</span> ${I.T(...d.name)}</span>
              <span class="fl-door-line">${I.T(...d.line)}</span>
            </a>
          </li>`,
        )}
      </ul>
    </nav>
    <p class="fl-foot">
      <a href="${labHref(band)}&tab=passport" data-scroll-top>${I.T("My Passport", "Mi Pasaporte")}</a>
      <a href="${labHref(band, GUIDES.id)}" data-fl-door="${GUIDES.id}">${I.T(...GUIDES.name)}</a>
    </p>`;
}

/** The heading of a door's page. */
export const doorHeadHTML = (I, door) =>
  html`<header class="fl-section-head">
    <h1 id="flDoorTitle" tabindex="-1">${I.T(...door.name)}</h1>
    <p>${I.T(...door.line)}</p>
  </header>`;

/** One picture tile: a link with a picture, a name and one plain line. */
function tileHTML({ href, img, src = `${TILE_IMG}/${img}.webp`, name, line, tone }) {
  return html`<li>
    <a class="fl-place fl-place--${tone}" href="${href}">
      <span class="fl-place-pic" aria-hidden="true"
        ><img
          src="${src}"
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

// Art: every tile opens an activity about an artwork. [art-museum route, picture, name, Spanish name, line, Spanish line].
const ART_TILES = [
  ["artists", "masterworks/thumbs/vangogh-starry", "Meet the Artists", "Conoce a los artistas", "Look at famous art. Ask it questions. Then make your own.", "Mira arte famoso. Hazle preguntas. Luego crea el tuyo."],
  ["curator", "masterworks/thumbs/hokusai-wave", "The Artwork You Can't See", "La obra que no puedes ver", "Tell Imani about a picture. She draws what you say.", "Describe una obra a Imani. Ella dibuja lo que dices."],
  ["", "tile:art-museum", "Walk the Galleries", "Recorre las galerías", "Pick a gallery. Say and write what you see.", "Elige una galería. Di y escribe lo que ves."],
  ["holo", "masterworks/thumbs/seurat-jatte", "Holo Tour", "Holo Tour", "Listen, read, speak and write about one artwork.", "Escucha, lee, habla y escribe sobre una obra."],
  ["barrier", "masterworks/thumbs/kandinsky-8", "Describe-to-Draw", "Describe y dibuja", "A robot draws what you say.", "Un robot dibuja lo que dices."],
  ["remix", "masterworks/thumbs/marc-bull", "Remix Studio", "Estudio de remix", "Change the art. Tell why.", "Cambia la obra. Di por qué."],
  ["mystery", "masterworks/thumbs/rousseau-tiger", "Mystery Artwork", "Obra misteriosa", "Read the clues. Find the artwork.", "Lee las pistas. Encuentra la obra."],
  ["hunt", "masterworks/thumbs/bruegel-hunters", "Treasure Hunt", "Búsqueda del tesoro", "Find the word in the art.", "Encuentra la palabra en la obra."],
  ["exhibit", "masterworks/thumbs/cassatt-armchair", "Curate an Exhibit", "Arma una exposición", "Pick three artworks. Say why they go together.", "Elige tres obras. Di por qué van juntas."],
];
const artPicture = (pic) =>
  pic.startsWith("tile:") ? `${TILE_IMG}/${pic.slice(5)}.webp` : `${BASE}/${pic}.webp`;

/** Art. `picker` is the grade-band query value the links carry. */
export function placesHTML(I, picker) {
  return html`<section class="fl-sec fl-sec--places" aria-labelledby="flDoorTitle">
    ${doorHeadHTML(I, doorById("museums"))}
    <ul class="fl-place-grid" role="list">
      ${ART_TILES.map(([id, pic, en, es, line, lineEs]) =>
        tileHTML({
          tone: "art",
          href: `${BASE}/art-museum${id ? `/${id}` : ""}?grades=${picker}`,
          src: artPicture(pic),
          name: I.T(en, es),
          line: I.T(line, lineEs),
        }),
      )}
    </ul>
  </section>`;
}

// The Case Files row opens an evidence board in place (handled in views/future-language.js), so it keeps its own section.
const caseFilesHTML = (I) => html`<section class="fl-row fl-row--case" aria-labelledby="flCaseTitle">
      <span class="fl-row-ico" aria-hidden="true">${icon("words")}</span>
      <span class="fl-row-text">
        <h2 class="fl-row-name" id="flCaseTitle">${I.T("Case Files", "Expedientes")}</h2>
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
    </section>`;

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

/** The studios as picture tiles. */
const studioTiles = (I, pages) =>
  pages.map((page) =>
    tileHTML({
      tone: page.section === "play" ? "quest" : "lang",
      href: page.path,
      src: `${PHOTOS}/${STUDIO_PHOTO[page.id] || "reading"}.webp`,
      name: I.T(page.label[0], page.label[1]),
      line: I.T(firstSentence(page.text[0]), firstSentence(page.text[1])),
    }),
  );

/** Who took the photos, for the adults' page. */
export const photoCreditsHTML = (I) =>
  html`<details class="fl-educator-fold">
    <summary>${I.T("Picture credits", "Créditos de las imágenes")}</summary>
    <p>${I.T("The painted mission scenes and portraits were made with an AI image tool. The people and places in them are invented.", "Las escenas y los retratos pintados de las misiones se hicieron con una herramienta de imágenes con IA. Las personas y los lugares son inventados.")}</p>
    <ul>
      ${Object.entries(PHOTO_CREDITS).map(([id, c]) => html`<li>${id}: <a href="${c.source}">${c.credit}</a>, ${c.licenseUrl ? html`<a href="${c.licenseUrl}" rel="license">${c.license}</a>` : c.license}</li>`)}
    </ul>
    <p>${I.T("Photos are cropped and resized.", "Las fotos están recortadas y reducidas.")}</p>
  </details>`;

/** Practice a skill: the skills, each a direct link into the Language Studios, plus the studios home. */
export function practiceSectionHTML(I, picker) {
  return html`<section class="fl-sec fl-sec--practice" aria-labelledby="flDoorTitle">
    ${doorHeadHTML(I, doorById("practice"))}
    <ul class="fl-place-grid" role="list">
      ${studioTiles(I, studioPages("practice"))}
      ${tileHTML({
        tone: "lang",
        href: `${BASE}/language-museum?grades=${picker}`,
        img: "language-museum",
        name: I.T("Language Museum", "Museo del Lenguaje"),
        line: I.T(
          "Find words, read clues, build sentences and listen.",
          "Encuentra palabras, lee pistas, forma oraciones y escucha.",
        ),
      })}
      ${["K", "1"].includes(picker) ? "" : tileHTML({
        tone: "lang",
        href: `${BASE}/twr-labs?grades=${picker}`,
        src: `${PHOTOS}/writing.webp`,
        name: I.T("TWR Writing Studio", "Taller de escritura TWR"),
        line: I.T("Build sentences and plan a paragraph.", "Forma oraciones y planifica un párrafo."),
      })}
      ${tileHTML({
        tone: "walk",
        href: `${BASE}/museum?grades=${picker}`,
        img: "museum-walk",
        name: I.T("Four-Room Language Walk", "Recorrido de lenguaje: cuatro salas"),
        line: I.T("Read clues, build a sentence, listen, and make words.", "Lee pistas, forma una oración, escucha y crea palabras."),
      })}
    </ul>
    <p class="fl-sec-more">
      <a href="${STUDIO_HOME.path}"
        >${I.T("See all Language Studios", "Ver todos los Estudios del lenguaje")}
        <span aria-hidden="true">→</span></a
      >
    </p>
  </section>`;
}

/** Make and play: the studios that make or play something, listed in the open. */
export function playSectionHTML(I) {
  return html`<section class="fl-sec fl-sec--play" aria-labelledby="flDoorTitle">
    ${doorHeadHTML(I, doorById("play"))}
    <ul class="fl-place-grid" role="list">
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
      ${studioTiles(I, studioPages("play"))}
    </ul>
    ${caseFilesHTML(I)}
  </section>`;
}

/** Guides for teachers and families: the studios' own notes, kept off the student pages. */
export function guideRowsHTML(I) {
  const pages = [...studioPages("teach"), ...studioPages("family")];
  return html`<ul class="fl-row-list" role="list">
    ${studioRows(I, pages)}
  </ul>`;
}
