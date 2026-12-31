// The parts of a Learning Lab page that data/math-studio/plus/<lesson>.json adds: the level switch, "Help me", the
// illustrated idea, the Advanced example, MSTAR Practice and Games. docs/math-studio/LEVELS.md is the contract.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { GAMES, launchHref } from "../../math/games/universe/registry.js";
import { REPO_ROOT } from "../../tools/lib/curriculum-source.mjs";
import { figureHtml, framesHtml } from "./math-studio-visuals.mjs";

const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
const bi = (en, es) =>
  `<span class="t-en">${esc(en)}</span>${es && es !== en ? `<span class="t-es" lang="es">${esc(es)}</span>` : ""}`;
const readJson = (rel) => JSON.parse(readFileSync(join(REPO_ROOT, rel), "utf8"));

export const plusPath = (id) => join(REPO_ROOT, "data/math-studio/plus", `${id}.json`);
export const loadPlus = (id) =>
  existsSync(plusPath(id)) ? JSON.parse(readFileSync(plusPath(id), "utf8")) : {};

export const LEVEL_NAMES = {
  regular: ["Regular", "Regular"],
  challenge: ["Advanced", "Avanzado"],
  part2: ["Part II", "Parte II"],
};

/** What the page's scripts need. Figures are drawn here, so the browser never draws them. */
export function plusData(plus) {
  const drawn = ({ figure, verify: _v, verbal: _b, ...rest }) =>
    figure ? { ...rest, figureHtml: figureHtml(figure) } : rest;
  // Stored under the page's level keys: "advanced" in the data is the "challenge" level.
  const both = (o) => ({
    regular: (o?.regular || []).map(drawn),
    challenge: (o?.advanced || []).map(drawn),
  });
  return { mstar: both(plus.mstar), game: both(plus.game) };
}

/** One switch for the whole page. "Part II" (6-6, 6-8) is a second practice set, so it shows only in Practice. */
export const levelSwitch = (keys) =>
  `<div class="ms-levels" role="group" aria-label="Level / Nivel">${keys
    .map(
      (key, i) =>
        `<button type="button" id="level-${key}" aria-pressed="${i === 0}" data-level="${key}"><strong>${bi(...LEVEL_NAMES[key])}</strong><span class="ms-levels__progress" data-level-progress></span></button>`,
    )
    .join("")}</div>`;

export const helpButton = () =>
  `<button type="button" class="ms-help-open" id="ms-help-open" aria-expanded="false" aria-controls="ms-help"><span aria-hidden="true">?</span> ${bi("Help me", "Ayúdame")}</button>`;

export function helpPanel(plus, wordsHtml) {
  const tips = (key, list) =>
    list?.length
      ? `<ul class="hp-tips" data-for-level="${key}">${list.map((t) => `<li>${bi(t.en, t.es)}</li>`).join("")}</ul>`
      : "";
  const tipBlock = `${tips("regular", plus.tips?.regular)}${tips("challenge", plus.tips?.advanced)}`;
  const choice = (key, en, es, sub, subEs) =>
    `<label class="hp-choice"><input type="checkbox" data-help-choice="${key}"><span><strong>${bi(en, es)}</strong><small>${bi(sub, subEs)}</small></span></label>`;
  return `<aside class="ms-help" id="ms-help" aria-labelledby="ms-help-h" hidden>
  <header><h2 id="ms-help-h" tabindex="-1">${bi("Help me", "Ayúdame")}</h2><button type="button" class="hp-close" data-help-close><span aria-hidden="true">✕</span><span class="sr-only">${bi("Close", "Cerrar")}</span></button></header>
  ${tipBlock ? `<section><h3>${bi("Tips for this lesson", "Consejos para esta lección")}</h3>${tipBlock}</section>` : ""}
  ${wordsHtml ? `<section><h3>${bi("Word bank", "Banco de palabras")}</h3>${wordsHtml}</section>` : ""}
  ${plus.starters?.length ? `<section><h3>${bi("Sentence starters", "Frases para empezar")}</h3><p class="hp-note" data-starter-note role="status">${bi("Tap one to add it to your writing.", "Toca una para agregarla a tu escrito.")}</p>${plus.starters.map((s) => `<button type="button" class="hp-starter" data-starter>${bi(s.en, s.es)}</button>`).join("")}</section>` : ""}
  <section><h3>${bi("Change the page", "Cambia la página")}</h3>${choice("big", "Bigger text", "Texto más grande", "Makes words and numbers larger.", "Agranda las palabras y los números.")}${choice("short", "Fewer questions", "Menos preguntas", "2 MSTAR questions and 5 game rounds.", "2 preguntas de MSTAR y 5 rondas de juego.")}<button type="button" class="ms-btn ms-btn--quiet ms-btn--sm" data-help-read>${bi("Read aloud and more", "Leer en voz alta y más")}</button></section>
</aside>`;
}

/** The big idea as short numbered cards, each with its picture. */
export const ideaCards = (idea) =>
  idea?.length
    ? `<ol class="ms-idea" data-count="${idea.length}">${idea
        .map(
          (s, i) =>
            `<li><p><span class="ms-idea__n" aria-hidden="true">${i + 1}</span><span>${bi(s.en, s.es)}</span></p>${s.figure ? `<div class="ms-idea__fig">${figureHtml(s.figure)}</div>` : ""}</li>`,
        )
        .join("")}</ol>`
    : "";

/** The Advanced level's own worked example, revealed a step at a time like the others. */
export function advancedExample(a) {
  if (!a?.lines?.length) return "";
  return `<article class="ms-worked" data-walk><h4>${bi(a.title, a.titleEs)}</h4><p class="ms-worked__ask">${bi(a.ask, a.askEs)}</p>${framesHtml(a)}<ol>${a.lines.map((l) => `<li>${bi(l.en, l.es)}</li>`).join("")}</ol><div class="ms-row ms-walk"><button type="button" class="ms-btn" data-walk-next>${bi("Show the next step", "Mostrar el siguiente paso")}</button><button type="button" class="ms-btn ms-btn--link" data-walk-all>${bi("Show all steps", "Mostrar todos los pasos")}</button></div></article>`;
}

let picks;
/** The games for a lesson: its Math Universe game first, then the arcade games that practice the same skill. */
export function gamesFor(id) {
  picks ||= readJson("data/math-studio/games.json");
  const arcade = new Map(readJson("data/arcade-games.json").games.map((g) => [g.id, g]));
  const star = GAMES.find((g) => g.lessons.includes(id));
  return {
    star: star && { ...star, play: launchHref(star, id) },
    more: (picks.lessons[id] || []).map((slug) => {
      const game = arcade.get(slug);
      if (!game) throw new Error(`games.json: ${id} names an unknown arcade game "${slug}"`);
      const blurb = picks.blurbs[slug];
      return picks.levelTwo[slug]?.includes(id)
        ? {
            ...game,
            ...blurb,
            en: `${blurb.en} Choose Level 2.`,
            es: `${blurb.es} Elige el Nivel 2.`,
          }
        : { ...game, ...blurb };
    }),
  };
}

// Both sets of games have a "ratio-rush".
const ARCADE_COVER = { "ratio-rush": "ratio-rush-arcade" };
const cover = (slug) => {
  const rel = `assets/math-studio/covers/${slug}.webp`;
  return existsSync(join(REPO_ROOT, rel))
    ? `<img src="/${rel}" alt="" width="480" height="270" loading="lazy">`
    : "";
};

export function gamesShelf(L, plus, extra = "") {
  const { star, more } = gamesFor(L.id);
  const playSkill = plus.game?.regular?.length
    ? `<article class="gm-card gm-card--skill gm-u${esc(L.unit)}"><div class="gm-art" aria-hidden="true">${cover(`skill-u${L.unit}`)}</div><div class="gm-body"><p class="gm-tag">${bi("Made for this lesson", "Hecho para esta lección")}</p><h3>${bi("Skill Quest", "Misión de destrezas")}</h3><p>${bi("Pick a mode: fly, duel or build. Every question is from today’s lesson.", "Elige un modo: volar, duelo o construir. Cada pregunta es de la lección de hoy.")}</p><button type="button" class="ms-btn" data-play-skill>${bi("Play", "Jugar")}</button></div></article>`
    : "";
  const card = (cls, slug, href, title, titleEs, text, textEs, tag, tagEs) =>
    `<article class="gm-card ${cls}"><div class="gm-art" aria-hidden="true">${cover(slug)}</div><div class="gm-body"><p class="gm-tag">${bi(tag, tagEs)}</p><h3>${bi(title, titleEs)}</h3><p>${bi(text, textEs)}</p><a class="ms-btn" data-play href="${esc(href)}">${bi("Play", "Jugar")}<span class="sr-only"> ${bi(title, titleEs)}</span></a></div></article>`;
  return `<div data-games-shelf><div class="gm-top">${playSkill}${star ? card("gm-card--star", star.id, star.play, star.title.en, star.title.es, star.tagline.en, star.tagline.es, star.genre.en, star.genre.es) : ""}</div>
    ${more.length ? `<h3 class="gm-more">${bi("More games for this skill", "Más juegos para esta destreza")}</h3><div class="gm-row">${more.map((g) => card("gm-card--small", ARCADE_COVER[g.id] || g.id, g.route, g.title, g.titleEs, g.en, g.es, "Arcade", "Arcade")).join("")}</div>` : ""}${extra}</div>
    <div class="gm-player" data-games-player hidden><div class="gm-player__bar"><button type="button" class="ms-btn ms-btn--quiet ms-btn--sm" data-games-back>${bi("← All games", "← Todos los juegos")}</button><strong data-games-title></strong><a href="#" data-games-full target="_blank" rel="noopener">${bi("Open in a new tab", "Abrir en otra pestaña")}</a></div><div data-games-stage></div></div>`;
}
