// The student page of a Quick Set: /quick-set#s=<the whole set>, /quick-set (open a file), /quick-set/<id>[/<game>].
// No account and no request: the set is read from the link or a file, checked by the strict reader, and kept here.
import { crumbsHTML } from "../components.js";
import { engageFlags } from "../engage/flags.js";
import { feedback } from "../engage/feedback.js";
import { foxHTML } from "../engage/fox.js";
import { applyTokens } from "../engage/tokens.js";
import { i18nFor } from "../i18n.js";
import { speakSpanish } from "../speech.js";
import { announce, BASE, ensureStylesheet, html, icon, storage } from "../util.js";
import { loadGames, saveGames } from "../games/state.js";
import * as games from "../views/games.js";
import { gameArt } from "./art.js";
import { codeInHash, decodeSet, readFile } from "./codec.js";
import { GAMES, gameContent, gameFit, playBand, tilesContent } from "./content.js";
import { GAME_NAMES } from "./names.js";
import { keepSet, openedSet, openedSets, PLAY_KEY } from "./store.js";
import { mountTiles } from "./tiles.js";

let on = null; // { set, game, gctx } while one of the studio's own games is playing
let tiles = null; // { set, rounds, i, first } while Word Tiles is playing
let cleanup = null;

const pageHref = (set, game = "") => `${BASE}/quick-set/${set.id}${game ? `/${game}` : ""}`;
const pair = (I, p) => I.T(p[0], p[1]);

export function offPage(I, title) {
  return { title, html: html`<section class="panel empty-state"><h1 tabindex="-1">${title}</h1><p>${I.T("This page is not open yet.", "Esta página todavía no está abierta.")}</p><p><a class="btn btn-primary" href="${BASE}/games">${I.T("Play other games", "Jugar otros juegos")}</a></p></section>` };
}

function openPage(I, problem) {
  const mine = openedSets();
  return html`<section class="qs-open" aria-labelledby="qsT">
    <div class="qs-open-fox">${foxHTML(problem ? "encourage" : "idle")}</div>
    <div>
      <h1 id="qsT" tabindex="-1">${I.T("Open a word set", "Abrir un conjunto de palabras")}</h1>
      ${problem ? html`<p class="qs-problem" role="alert">${icon("help")}<span>${I.T("That word set did not open. Ask your teacher for the link or file again.", "Ese conjunto de palabras no se abrió. Pide a tu docente el enlace o el archivo otra vez.")}</span></p>` : html`<p>${I.T("Use the link from your teacher, or choose the file here.", "Usa el enlace de tu docente o elige el archivo aquí.")}</p>`}
      <label class="btn btn-primary btn-big qs-file"><input type="file" accept=".json,application/json" data-qs-file data-nsr-ignore />${icon("library")}<span>${I.T("Choose a word set file", "Elegir un archivo")}</span></label>
      ${mine.length ? html`<h2>${I.T("Word sets on this device", "Conjuntos en este dispositivo")}</h2><ul class="qs-mine">${mine.map((s) => html`<li><a href="${pageHref(s)}"><strong lang="${s.lang}">${s.title}</strong> <span>${I.T(`${s.words.length} words`, `${s.words.length} palabras`)}</span></a></li>`)}</ul>` : ""}
    </div>
  </section>`;
}

function menuPage(I, set) {
  return html`${crumbsHTML([[I.S("Home", "Inicio"), `${BASE}/`], [I.S("Word set", "Conjunto de palabras"), null]])}
    <section class="qs" aria-labelledby="qsT">
      <header class="qs-top">
        <div><p class="qs-kicker">${I.T(`${set.words.length} words from your teacher`, `${set.words.length} palabras de tu docente`)}</p>
          <h1 id="qsT" tabindex="-1" lang="${set.lang}">${set.title}</h1></div>
        ${foxHTML("cheer", I.S("Read the words. Then pick a game!", "Lee las palabras. ¡Luego elige un juego!"))}
      </header>
      <details class="qs-words" open><summary>${icon("reading")}<span>${I.T("Learn the words first", "Primero aprende las palabras")}</span></summary>
        <dl lang="${set.lang}">${set.words.map((r) => html`<div><dt>${r.w}</dt><dd>${r.d}${r.x ? html`<span class="qs-ex">${r.x}</span>` : ""}</dd></div>`)}</dl>
      </details>
      <h2 class="qs-h2">${I.T("Pick a game", "Elige un juego")}</h2>
      <ul class="qs-games">${GAMES.filter((g) => gameFit(g, set).ready).map((g) => html`<li><a class="qs-game is-${GAME_NAMES[g].color}" href="${pageHref(set, g)}" data-qs-game="${g}">${gameArt(g, set)}<span class="qs-game-t"><strong>${pair(I, GAME_NAMES[g].name)}</strong><span>${pair(I, GAME_NAMES[g].line)}</span></span><span class="qs-go">${icon("play")}</span></a></li>`)}</ul>
    </section>`;
}

/** The last screen of every game: what was done, and the way to the next game. No points, no comparison. */
function doneHTML(I, set, game, { total, first }, again) {
  const list = GAMES.filter((g) => gameFit(g, set).ready);
  const next = list[(list.indexOf(game) + 1) % list.length];
  return html`<section class="qs-done" aria-labelledby="qsT" data-qs-done>
    ${foxHTML("cheer")}
    <h1 id="qsT" tabindex="-1">${I.T("You finished ", "Terminaste ")}${pair(I, GAME_NAMES[game].name)}</h1>
    <p class="qs-done-line">${total === 1 ? I.T("You worked through 1 challenge.", "Completaste 1 reto.") : I.T(`You worked through ${total} challenges.`, `Completaste ${total} retos.`)} ${first ? I.T(`${first} right on the first try.`, `${first} bien al primer intento.`) : ""}</p>
    <div class="qs-done-next">
      ${next && next !== game ? html`<a class="qs-game is-${GAME_NAMES[next].color}" href="${pageHref(set, next)}">${gameArt(next, set)}<span class="qs-game-t"><span>${I.T("Play next", "Juega ahora")}</span><strong>${pair(I, GAME_NAMES[next].name)}</strong></span><span class="qs-go">${icon("play")}</span></a>` : ""}
      <p class="row-actions">${again}<a class="btn" href="${pageHref(set)}">${I.T("All games in this set", "Todos los juegos del conjunto")}</a></p>
    </div>
  </section>`;
}

function tilesPage(I, set) {
  const { rounds, i, first } = tiles;
  if (i >= rounds.length) return doneHTML(I, set, "word-tiles", { total: rounds.length, first }, html`<button type="button" class="btn" data-qs-again>${icon("replay")}${I.T("Play again", "Jugar otra vez")}</button>`);
  const r = rounds[i];
  return html`${crumbsHTML([[I.S("Word set", "Conjunto de palabras"), pageHref(set)], [I.S(...GAME_NAMES["word-tiles"].name), null]])}
    <section class="qs-tiles" aria-labelledby="qsT">
      <p class="qs-count">${I.T(`Sentence ${i + 1} of ${rounds.length}`, `Oración ${i + 1} de ${rounds.length}`)}</p>
      <span class="qs-track" aria-hidden="true"><i style="width:${(i / rounds.length) * 100}%"></i></span>
      <h1 id="qsT" tabindex="-1">${I.T("Put the words in order", "Pon las palabras en orden")}</h1>
      <p class="qs-clue" lang="${set.lang}"><strong>${r.word}</strong> ${r.clue}</p>
      <div data-qs-tiles></div>
    </section>`;
}

async function studioGame(ctx, I, set, game) {
  const gctx = Object.create(ctx, {
    band: { value: playBand(set) },
    route: { value: { ...ctx.route, view: "games", id: game } },
    custom: {
      value: {
        id: set.id,
        content: on?.set.id === set.id && on.game === game ? on.gctx.custom.content : gameContent(game, set, await rulesOf(game)),
        back: { href: pageHref(set), label: set.title },
        read: () => storage.get(PLAY_KEY),
        write: (text) => storage.set(PLAY_KEY, text),
        doneHTML: (I2, session) =>
          doneHTML(I2, set, game, { total: session.rounds.length, first: session.rounds.filter((r) => r.first).length }, html`<button type="button" class="btn" data-g-again="${session.support}">${icon("replay")}${I2.T("Play again", "Jugar otra vez")}</button>`),
      },
    },
  });
  on = { set, game, gctx };
  return games.render(gctx);
}
const rules = new Map();
function rulesOf(game) {
  if (!rules.has(game))
    rules.set(game, fetch(`${BASE}/content/games/${game}.json`, { cache: "no-cache" }).then((r) => r.json()).then((c) => c.rules).catch(() => ({})));
  return rules.get(game);
}

export async function render(ctx) {
  const I = i18nFor(ctx);
  await ensureStylesheet("quick-builder.css");
  applyTokens();
  if (!(await engageFlags()).quick_builder) return offPage(I, I.S("Word set", "Conjunto de palabras"));
  const { id, sub } = ctx.route;
  if (!id) {
    const code = codeInHash(location.hash);
    const set = code ? await decodeSet(code) : null;
    if (!set) return { title: I.S("Open a word set", "Abrir un conjunto de palabras"), html: openPage(I, location.hash.startsWith("#s=")) };
    keepSet(set);
    return { title: set.title, html: menuPage(I, set) };
  }
  const set = openedSet(id);
  if (!set) return { title: I.S("Open a word set", "Abrir un conjunto de palabras"), html: openPage(I, true) };
  const game = GAMES.includes(sub) && gameFit(sub, set).ready ? sub : "";
  if (game !== on?.game) on = null;
  if (!game) return { title: set.title, html: menuPage(I, set) };
  if (game === "word-tiles") {
    if (tiles?.set.id !== set.id) tiles = { set, rounds: tilesContent(set), i: 0, first: 0 };
    return { title: I.S(...GAME_NAMES[game].name), html: tilesPage(I, set) };
  }
  return studioGame(ctx, I, set, game);
}

export function mount(root, ctx) {
  cleanup?.();
  cleanup = null;
  if (on) {
    games.mount(root, on.gctx);
    const done = root.querySelector("[data-qs-done]");
    if (done) feedback("complete", { root: done, target: done.querySelector("h1") });
    return;
  }
  const I = i18nFor(ctx);
  // A second link pasted into the same tab changes only the part after #, which reloads nothing by itself.
  const newLink = () => codeInHash(location.hash) && ctx.rerender();
  window.addEventListener("hashchange", newLink);
  let stopTiles = null;
  cleanup = () => {
    window.removeEventListener("hashchange", newLink);
    stopTiles?.();
  };
  root.querySelector("[data-qs-file]")?.addEventListener("change", async (e) => {
    const set = await readFile(e.target.files?.[0]);
    if (set && keepSet(set)) ctx.navigate(pageHref(set));
    else announce(I.S("That file did not open. Ask your teacher for it again.", "Ese archivo no se abrió. Pídelo otra vez a tu docente."), { tone: "warn" });
  });
  const done = root.querySelector("[data-qs-done]");
  if (done) feedback("complete", { root: done, target: done.querySelector("h1") });
  const host = root.querySelector("[data-qs-tiles]");
  if (!host || !tiles) return;
  const r = tiles.rounds[tiles.i];
  stopTiles = mountTiles(host, {
    words: r.words,
    answer: r.answer,
    I,
    lang: tiles.set.lang,
    onDone: async (res) => {
      tiles.i += 1;
      if (res.first) tiles.first += 1;
      if (tiles.i === tiles.rounds.length) keepHistory(tiles);
      await ctx.rerender();
      document.querySelector("#qsT")?.focus();
    },
  });
}

/** Word Tiles keeps the same small history as the studio games, so "words practiced" counts it (class quests). */
function keepHistory({ set, rounds, first }) {
  const kept = loadGames(() => storage.get(PLAY_KEY));
  kept.history.push({ id: `tiles-${Date.now().toString(36)}`, game: "word-tiles", band: playBand(set), at: new Date().toISOString(), rounds: rounds.length, firstTry: first });
  saveGames(kept, (_key, text) => storage.set(PLAY_KEY, text));
}

export function unmount() {
  cleanup?.();
  cleanup = null;
  if (on) games.unmount();
  on = null;
  tiles = null;
}

export function onClick(e, ctx) {
  if (e.target.closest?.("[data-qs-again]") && tiles) {
    tiles = { ...tiles, i: 0, first: 0 };
    ctx.rerender();
    return true;
  }
  if (!on) return false;
  const say = e.target.closest?.("[data-say]");
  if (say && on.set.lang === "es") {
    void speakSpanish(say.dataset.say);
    return true;
  }
  return games.onClick(e, on.gctx);
}
export const onChange = (e) => (on ? games.onChange(e) : undefined);
export const onInput = (e) => (on ? games.onInput(e) : undefined);
export const onKey = (e) => (on ? games.onKey(e) : undefined);
