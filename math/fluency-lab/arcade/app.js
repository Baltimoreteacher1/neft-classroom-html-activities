// Fluency Arcade: one place to pick a grade and a skill, then play. The hub is light; a 3D world, the Sky Island
// picture and the classic game list each load only when they are needed.
import { getSkill } from "../problem-bank.js";
import { applyPrefs } from "../shell/prefs.js";
import { titleOf } from "../shell/rec-view.js";
import { recommendedNext } from "../shell/recommend.js";
import { skillPath, viewPath } from "../shell/routes.js";
import { loadTutor, saveGrade, savedGrade } from "../shell/store.js";
import { gradeName, gradeShort, lang, named, setLanguage, toggleLang } from "../shell/words.js";
import { topicsFor } from "../skill-path.js";
import { WORLDS, worldById } from "./catalog.js";
import { mountClassics } from "./classics.js";
import { L, esc, pick } from "./kit.js";
import { loadShelf, notePlayed, saveShelf, starShelf } from "./save.js";

const app = document.getElementById("app");
const asked = new URLSearchParams(location.search);
if (["en", "es"].includes(asked.get("lang"))) setLanguage(asked.get("lang"));
const wanted = Number(asked.get("grade"));
let grade = asked.has("grade") && Number.isInteger(wanted) && wanted >= 0 && wanted <= 8 ? wanted : (savedGrade() ?? 3);
let game = null;
let island = null;
let classics = null;

applyPrefs();

function header() {
  document.documentElement.lang = lang();
  document.documentElement.dataset.band = grade <= 2 ? "k2" : grade <= 5 ? "g35" : "g68";
  const button = document.querySelector("[data-lang]");
  button.textContent = lang() === "es" ? "English" : "Español";
  button.lang = lang() === "es" ? "en" : "es";
  document.querySelector("[data-skip]").textContent = pick(L("Skip to content", "Ir al contenido"));
  document.querySelector("[data-brand]").textContent = pick(L("Math Fluency Lab", "Laboratorio de fluidez"));
  document.querySelector("[data-nav]").innerHTML = [
    ["/math/fluency-lab/", L("Today", "Hoy")],
    [viewPath("library", grade), L("Skills", "Habilidades")],
    ["/math/fluency-lab/arcade/", L("Games", "Juegos")],
    [viewPath("progress", grade), L("My Progress", "Mi progreso")],
  ].map(([href, name], i) => `<a class="nav-link" href="${href}" ${i === 2 ? 'aria-current="page"' : ""}>${esc(pick(name))}</a>`).join("");
}

// What the question games practise: the learner's next skills by default, or one skill, or the whole grade.
function focus() {
  const choice = loadShelf().focus[grade] || "picked";
  const next = () => recommendedNext(loadTutor(), grade, { limit: 3 }).map((r) => r.skill).filter((s) => s.grade === grade);
  if (choice === "mix") return { choice, skills: [] };
  const one = choice !== "picked" && getSkill(grade, choice);
  if (one) return { choice, skills: [{ ...one, grade }] };
  return { choice: "picked", skills: next() };
}

function card(world, stars, favorite) {
  return `<li class="ar-world-card" data-card="${world.id}">
    <img src="art/thumbs/${world.id}.webp" width="640" height="400" alt="" loading="lazy" />
    <div class="ar-card-body">
      <p class="ar-kicker">${esc(pick(world.kind))}${world.players ? ` · ${esc(pick(L("1 or 2 players", "1 o 2 jugadores")))}` : ""}</p>
      <h3>${esc(pick(world.name))}</h3>
      <p>${esc(pick(world.blurb))}</p>
      <p class="ar-small"><b>${esc(pick(L("Math", "Matemáticas")))}:</b> ${esc(pick(world.math(grade)))}</p>
      <div class="ar-row">
        <button type="button" class="ar-btn primary" data-play="${world.id}">${esc(pick(L("Play", "Jugar")))}<span class="sr-only"> ${esc(pick(world.name))}</span></button>
        <span class="ar-stars" role="img" aria-label="${esc(pick(L(`Best: ${stars} of 3 stars`, `Mejor: ${stars} de 3 estrellas`)))}">${[1, 2, 3].map((i) => `<span aria-hidden="true" class="${i <= stars ? "on" : ""}">${i <= stars ? "★" : "☆"}</span>`).join("")}</span>
        <button type="button" class="ar-btn quiet fav" data-fav="3d:${world.id}" aria-pressed="${favorite}" aria-label="${esc(pick(L(`Favorite ${world.name.en}`, `Favorito: ${world.name.es}`)))}">${favorite ? "♥" : "♡"}</button>
      </div>
    </div></li>`;
}

function hub(returnTo = null) {
  const shelf = loadShelf();
  const stars = starShelf();
  const now = focus();
  const picked = now.choice === "picked" ? now.skills : [];
  const recent = shelf.recent.map(worldById).filter(Boolean);
  const topics = topicsFor(grade);
  const options = topics.length
    ? topics.map((topic) => {
        return `<optgroup label="${esc(named(topic.name))}">${topic.skills.map((s) => `<option value="${s.id}" ${now.choice === s.id ? "selected" : ""}>${esc(titleOf({ ...s, grade }))}</option>`).join("")}</optgroup>`;
      }).join("")
    : "";
  island?.dispose();
  island = null;
  app.innerHTML = `
    <section class="ar-hero" aria-labelledby="ar-home">
      <div>
        <p class="ar-kicker">${esc(pick(L("Six 3D worlds · no timers", "Seis mundos 3D · sin límite de tiempo")))}</p>
        <h1 id="ar-home" tabindex="-1">${esc(pick(L("Fluency Arcade", "Sala de juegos")))}</h1>
        <p class="ar-lead">${esc(pick(L("Pick your grade, pick a world, and play with math.", "Elige tu grado, elige un mundo y juega con las matemáticas.")))}</p>
        <p class="ar-tally"><b>★ ${stars.earned}</b> ${esc(pick(L("stars earned", "estrellas ganadas")))} · <b>${stars.coins}</b> ${esc(pick(L("coins", "monedas")))} <a href="/math/fluency-lab/lab.html?view=games&grade=${grade}">${esc(pick(L("Buddy shop", "Tienda del amigo")))}</a></p>
        ${recent.length ? `<p class="ar-recent"><span>${esc(pick(L("Jump back in", "Sigue jugando")))}:</span> ${recent.map((w) => `<button type="button" class="ar-chip" data-play="${w.id}">${esc(pick(w.name))}</button>`).join("")}</p>` : ""}
      </div>
      <figure class="ar-sky"><div data-island></div><figcaption data-island-say></figcaption></figure>
    </section>
    <section class="ar-setup" aria-label="${esc(pick(L("Your practice", "Tu práctica")))}">
      <fieldset class="ar-grades"><legend>${esc(pick(L("Grade", "Grado")))}</legend>${[0, 1, 2, 3, 4, 5, 6, 7, 8].map((g) => `<button type="button" data-grade="${g}" aria-pressed="${g === grade}" aria-label="${esc(gradeName(g))}">${gradeShort(g)}</button>`).join("")}</fieldset>
      <div class="ar-focus"><label for="ar-skill">${esc(pick(L("Practice in Sky Glider and Crystal Island", "Práctica en Planeador e Isla de cristal")))}</label>
        <select id="ar-skill"><option value="picked" ${now.choice === "picked" ? "selected" : ""}>${esc(pick(L("Picked for you", "Elegido para ti")))}</option><option value="mix" ${now.choice === "mix" ? "selected" : ""}>${esc(pick(L("Mix of everything", "Mezcla de todo")))}</option>${options}</select>
        ${picked.length ? `<p class="ar-small">${esc(picked.map((s) => titleOf(s)).join(" · "))}</p>` : ""}</div>
    </section>
    <section aria-labelledby="ar-3d"><h2 id="ar-3d">${esc(pick(L("3D worlds", "Mundos 3D")))}</h2>
      <ul class="ar-worlds">${WORLDS.map((w) => card(w, stars.worlds[w.id], shelf.favorites.includes(`3d:${w.id}`))).join("")}</ul></section>
    <section class="ar-more" aria-labelledby="ar-more"><h2 id="ar-more">${esc(pick(L("More games", "Más juegos")))}</h2><div data-classics><p>${esc(pick(L("Loading games…", "Cargando juegos…")))}</p></div></section>`;

  app.querySelectorAll("[data-play]").forEach((b) => b.addEventListener("click", () => { location.hash = `play=${b.dataset.play}`; }));
  app.querySelectorAll("[data-grade]").forEach((b) => b.addEventListener("click", () => {
    grade = Number(b.dataset.grade);
    saveGrade(grade);
    header();
    hub();
    app.querySelector(`[data-grade="${grade}"]`).focus();
  }));
  app.querySelector("#ar-skill").addEventListener("change", (e) => {
    saveShelf({ focus: { ...loadShelf().focus, [grade]: e.target.value } });
    hub();
    app.querySelector("#ar-skill").focus();
  });
  app.querySelectorAll(".ar-worlds [data-fav]").forEach((b) => b.addEventListener("click", () => {
    const id = b.dataset.fav;
    const on = !loadShelf().favorites.includes(id);
    saveShelf({ favorites: on ? [...loadShelf().favorites, id] : loadShelf().favorites.filter((x) => x !== id) });
    b.setAttribute("aria-pressed", String(on));
    b.textContent = on ? "♥" : "♡";
    classics?.refresh();
  }));
  const host = app.querySelector("[data-classics]");
  classics = null;
  mountClassics(host, grade).then((mounted) => { classics = mounted; });
  const slot = app.querySelector("[data-island]");
  import("./art/sky-island.js").then(({ mountSkyIsland }) => {
    if (!slot.isConnected || game) return;
    island = mountSkyIsland(slot, app.querySelector("[data-island-say]"), stars);
  }).catch(() => { slot.closest("figure").hidden = true; });
  if (returnTo) app.querySelector(`.ar-worlds [data-play="${returnTo}"]`)?.focus();
}

function play(world) {
  island?.dispose();
  island = null;
  game?.dispose();
  notePlayed(world.id);
  const skills = world.skills ? focus().skills : [];
  app.innerHTML = `<div data-game-root></div>`;
  app.dataset.playing = world.id;
  import("./engine/frame.js").then(({ openFrame }) => {
    const root = app.querySelector("[data-game-root]");
    if (!root || app.dataset.playing !== world.id) return;
    game?.dispose();
    game = openFrame(root, world, {
      grade,
      skills,
      onExit: () => { location.hash = ""; },
      onAgain: () => play(world),
      // After a game, one tap opens practice for the skill that needed the most work.
      practiceHref: world.skills ? (missed) => { const s = missed || skills[0]; return s ? skillPath(s.grade, s.id, "practice") : viewPath("library", grade); } : null,
    });
    window.scrollTo(0, 0);
  }).catch(() => {
    app.innerHTML = `<p>${esc(pick(L("This game did not load. Check your connection.", "Este juego no se cargó. Revisa tu conexión.")))}</p><a class="btn btn-primary" href="./">${esc(pick(L("All games", "Todos los juegos")))}</a>`;
  });
}

function route(focusBack = true) {
  const world = worldById(new URLSearchParams(location.hash.slice(1)).get("play"));
  if (world) return play(world);
  const last = app.dataset.playing;
  delete app.dataset.playing;
  game?.dispose();
  game = null;
  hub(focusBack ? last : null);
}
addEventListener("hashchange", () => route());
addEventListener("pagehide", () => { game?.dispose(); island?.dispose(); game = island = null; });
addEventListener("pageshow", (e) => { if (e.persisted) route(false); });
document.querySelector("[data-lang]").addEventListener("click", () => {
  toggleLang();
  header();
  route(false);
});
header();
route(false);
