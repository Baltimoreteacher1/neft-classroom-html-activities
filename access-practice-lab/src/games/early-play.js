// Language Game Studio for the early bands (K, 1, 2-3): the studio games that have content for the band, then the
// band's own practice activities grouped by skill (the same ones the Early Hub lists, read from its content index).
import { bandLabel, bandLabelEs } from "../bands.js";
import { BASE, CORE_DOMAINS, DOMAIN_META, html, icon } from "../util.js";
import { activityHref } from "../views/room.js";
import { scene } from "./art.js";
import { GAMES } from "./registry.js";

const card = (I, band, row) => html`<li class="gs-card panel">
  <div class="gs-card-body">
    <h3><a href="${activityHref(row.domain, row.level, row.id)}?grades=${band}">${row.title}</a></h3>
    <p class="fine">${row.skill || I.S("Language practice", "Práctica de lenguaje")} · ${row.minutes || "5"} min</p>
    <a class="btn btn-primary" href="${activityHref(row.domain, row.level, row.id)}?grades=${band}">${icon("play")}${I.T("Play", "Jugar")}<span class="visually-hidden"> ${row.title}</span></a>
  </div>
</li>`;

const gamesFor = (band) => GAMES.filter((g) => g.obj[band]);
const gameCard = (I, band, g) => {
  const href = `${BASE}/games/${g.id}?grades=${band}`;
  return html`<li class="gs-card">
    <a class="gs-card-art" href="${href}" tabindex="-1" aria-hidden="true">${scene(g.art, band)}</a>
    <div class="gs-card-body">
      <h3><a href="${href}">${I.T(...g.title)}</a></h3>
      <p class="gs-card-goal">${I.T(...g.obj[band])}</p>
      <a class="btn btn-primary" href="${href}">${icon("play")}${I.T("Play", "Jugar")}<span class="visually-hidden"> ${I.S(...g.title)}</span></a>
    </div>
  </li>`;
};
const gamesHTML = (I, band) => html`<ul class="gs-grid">${gamesFor(band).map((g) => gameCard(I, band, g))}</ul>`;

/** A link to a game that has no content for this grade: say so, and offer the games that do. */
export const otherGamesHTML = (I, band, title) => html`<div class="gs-hub gs-band-${band}">
    <section class="gs-all" aria-labelledby="gs-other">
      <h1 id="gs-other" tabindex="-1">${title ? I.T(`${title[0]} is for other grades.`, `${title[1]} es para otros grados.`) : I.T("We could not find that game.", "No encontramos ese juego.")}</h1>
      <p class="lead">${I.T(`Play one of these games for ${bandLabel(band)}.`, `Juega uno de estos juegos para ${bandLabelEs(band)}.`)}</p>
      ${gamesHTML(I, band)}
      <p><a class="btn" href="${BASE}/games?grades=${band}">${I.T("See all games", "Ver todos los juegos")}</a></p>
    </section>
  </div>`;

/** `rows` are the band's index rows (bandRows). */
export function earlyPlayHTML(I, band, rows) {
  const groups = CORE_DOMAINS.map((d) => [d, rows.filter((r) => r.domain === d)]).filter(([, list]) => list.length);
  return html`<div class="gs-hub gs-band-${band}">
    <header class="gs-hero">
      <div class="gs-hero-copy">
        <p class="gm-kicker">${icon("sparkle")}${I.T("Language Game Studio", "Estudio de juegos de lenguaje")}</p>
        <h1 tabindex="-1">${I.T("Play with language", "Juega con el lenguaje")}</h1>
        <p class="lead">${I.T(`${gamesFor(band).length} games and ${rows.length} short activities for ${bandLabel(band)}. There is no timer.`, `${gamesFor(band).length} juegos y ${rows.length} actividades cortas para ${bandLabelEs(band)}. No hay cronómetro.`)}</p>
        <p><a class="btn" href="${BASE}/early?grades=${band}">${I.T("Open the Early Hub", "Abrir el Centro infantil")}</a></p>
      </div>
    </header>
    <section class="gs-all" id="gs-all" aria-labelledby="ep-games"><h2 id="ep-games">${icon("play")} ${I.T("Games", "Juegos")}</h2>${gamesHTML(I, band)}</section>
    ${groups.map(([d, list]) => html`<section class="gs-all" aria-labelledby="ep-${d}"><h2 id="ep-${d}">${icon(DOMAIN_META[d].icon)} ${I.S(DOMAIN_META[d].name, DOMAIN_META[d].es)} <small>(${list.length})</small></h2>
      <ul class="gs-grid">${list.map((r) => card(I, band, r))}</ul></section>`)}
  </div>`;
}
