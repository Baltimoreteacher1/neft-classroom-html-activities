// The rest of the game room, organised: filter by kind, search, and keep favourites. Each card opens its game in
// the lab. The game list is loaded after the 3D worlds are on screen.
import { L, esc, pick } from "./kit.js";
import { loadShelf, saveShelf } from "./save.js";

const FILTERS = [
  ["all", L("All", "Todos")],
  ["fav", L("Favorites", "Favoritos")],
  ["facts", L("Facts", "Operaciones")],
  ["puzzles", L("Puzzles", "Rompecabezas")],
  ["twoplayer", L("2 players", "2 jugadores")],
  ["race", L("Sports", "Deportes")],
];
// Icons for the games that do not ship their own drawing.
const EXTRA = {
  mathworldbuilder: "🏗️", numberpuzzlestudio: "🔢", fluencyrally: "🚩", arrayarchitect: "▦", fractionforge: "🔥",
  equationfactory: "🏭", fractionbridge: "🌉", balancestation: "⚖️", ratiocity: "🏙️", tenframefactory: "🔟",
  divisionharbor: "⚓", decimaldashboards: "🎛️", integerexpedition: "🧗", graphcity: "📈",
};
// A short list first, so the page is not a wall of choices.
const FIRST = 12;
let filter = "all";
let query = "";
let everything = false;

export async function mountClassics(host, grade) {
  let games;
  let tr;
  let icons;
  try {
    const [all, i18n, art] = await Promise.all([import("../games.js"), import("../i18n.js"), import("../game-icons.js")]);
    games = all.GAMES.filter((g) => !g.grades || g.grades.includes(grade));
    tr = i18n.t;
    icons = art.CLASSIC_GAME_ICONS;
  } catch (error) {
    console.error(error);
    host.innerHTML = `<p><a href="/math/fluency-lab/lab.html?view=games&grade=${grade}">${esc(pick(L("Open the game room", "Abrir la sala de juegos")))}</a></p>`;
    return null;
  }
  if (!host.isConnected) return null;
  host.innerHTML = `
    <div class="ar-filters" role="group" aria-label="${esc(pick(L("Show games", "Mostrar juegos")))}">${FILTERS.map(([id, name]) => `<button type="button" class="ar-chip" data-filter="${id}" aria-pressed="${id === filter}">${esc(pick(name))}</button>`).join("")}</div>
    <label class="ar-search"><span>${esc(pick(L("Find a game", "Buscar un juego")))}</span><input type="search" value="${esc(query)}" autocomplete="off" /></label>
    <p class="ar-small" data-count role="status"></p>
    <ul class="ar-shelf" data-list></ul>
    <div class="ar-row"><button type="button" class="ar-btn" data-all></button></div>`;
  const list = host.querySelector("[data-list]");
  function draw() {
    const shelf = loadShelf();
    const words = query.trim().toLowerCase();
    const shown = games.filter((g) =>
      (filter === "all" || (filter === "fav" ? shelf.favorites.includes(g.id) : g.tags.includes(filter))) &&
      (!words || `${tr(g.name)} ${tr(g.blurb)}`.toLowerCase().includes(words)));
    const short = filter === "all" && !words && !everything;
    const more = host.querySelector("[data-all]");
    more.hidden = filter !== "all" || Boolean(words) || shown.length <= FIRST;
    more.textContent = pick(everything ? L("Show fewer", "Ver menos") : L(`Show all ${shown.length} games`, `Ver los ${shown.length} juegos`));
    more.setAttribute("aria-expanded", String(everything));
    list.innerHTML = (short ? shown.slice(0, FIRST) : shown).map((g) => {
      const fav = shelf.favorites.includes(g.id);
      return `<li><a href="/math/fluency-lab/lab.html?view=games&game=${esc(g.id)}&grade=${grade}"><span class="ar-icon" aria-hidden="true">${icons[g.id] || esc(EXTRA[g.id] || g.icon || "◆")}</span><b>${esc(tr(g.name))}</b><small>${esc(tr(g.blurb))}</small></a><button type="button" class="ar-btn quiet fav" data-fav="${esc(g.id)}" aria-pressed="${fav}" aria-label="${esc(pick(L("Favorite", "Favorito")))}: ${esc(tr(g.name))}">${fav ? "♥" : "♡"}</button></li>`;
    }).join("");
    host.querySelector("[data-count]").textContent = shown.length
      ? pick(L(`${shown.length} games`, `${shown.length} juegos`))
      : filter === "fav" ? pick(L("Tap a heart to keep a game here.", "Toca un corazón para guardar un juego aquí.")) : pick(L("No games match. Try another word.", "Ningún juego coincide. Prueba otra palabra."));
  }
  host.querySelectorAll("[data-filter]").forEach((b) => b.addEventListener("click", () => {
    filter = b.dataset.filter;
    host.querySelectorAll("[data-filter]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    draw();
  }));
  host.querySelector("input").addEventListener("input", (e) => { query = e.target.value; draw(); });
  list.addEventListener("click", (e) => {
    const button = e.target.closest("[data-fav]");
    if (!button) return;
    const id = button.dataset.fav;
    const has = loadShelf().favorites.includes(id);
    saveShelf({ favorites: has ? loadShelf().favorites.filter((x) => x !== id) : [...loadShelf().favorites, id] });
    draw();
    list.querySelector(`[data-fav="${id}"]`)?.focus();
  });
  host.querySelector("[data-all]").addEventListener("click", () => { everything = !everything; draw(); });
  draw();
  return { refresh: draw };
}
