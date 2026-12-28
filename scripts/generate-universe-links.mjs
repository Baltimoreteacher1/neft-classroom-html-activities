#!/usr/bin/env node
// Writes one link per lesson from the unit hub (curriculum/units/index.html) to
// that lesson's Math Universe game, and the Math Universe section that leads the
// arcade page (curriculum/arcade/index.html), from math/games/universe/registry.js.
//
// Additive and idempotent, the same way generate-learning-labs.mjs writes its
// lab links: every `<!-- universe-game:<id> -->…<!-- /universe-game -->` block
// is removed, then one is written directly after that lesson's learning-lab
// block. Nothing else in the hand-edited hub is touched. The Edit-tool format
// hook reformats this 21k-line file, so never hand-edit these blocks.
//
// Usage: node scripts/generate-universe-links.mjs [--check]

import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { GAMES, launchHref } from "../math/games/universe/registry.js";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const HUB = join(ROOT, "curriculum/units/index.html");
const ARCADE = join(ROOT, "curriculum/arcade/index.html");
const check = process.argv.includes("--check");

const esc = (s) =>
  String(s).replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );

export function spliceUniverseLinks(html, games = GAMES) {
  let out = html.replace(/\s*<!-- universe-game:[\w-]+ -->[\s\S]*?<!-- \/universe-game -->/g, "");
  for (const game of games)
    for (const id of game.lessons) {
      const anchor = new RegExp(`(<!-- learning-lab:${id} -->[\\s\\S]*?<!-- /learning-lab -->)`);
      if (!anchor.test(out))
        throw new Error(`generate-universe-links: no learning-lab block for lesson ${id}`);
      out = out.replace(
        anchor,
        `$1<!-- universe-game:${id} --><a class="res" href="${launchHref(game, id)}">🎮 Math Universe: ${esc(game.title.en)} <span class="res-sub">${esc(game.genre.en)}</span></a><!-- /universe-game -->`,
      );
    }
  return out;
}

const BEGIN = "<!-- universe-arcade:begin (scripts/generate-universe-links.mjs) -->";
const END = "<!-- universe-arcade:end -->";
const byLesson = (a, b) => Number(a.split("-")[1]) - Number(b.split("-")[1]);

/** One card: a real screenshot, both languages, and a link for each lesson's own level. */
function arcadeCard(game) {
  const links = game.lessons.length
    ? [...game.lessons]
        .sort(byLesson)
        .map(
          (id) =>
            `<li><a href="${launchHref(game, id)}" aria-label="${esc(game.title.en)}, lesson ${id}">${id}</a></li>`,
        )
        .join("")
    : "";
  return `<article class="uni-card">
            <a class="uni-play" href="${game.href}"><img src="/assets/universe-shots/${game.id}.webp" width="640" height="360" loading="lazy" alt=""><span class="uni-unit">${game.unit === null ? "Year review" : `Unit ${game.unit}`}</span><h3>${esc(game.title.en)}</h3><span class="uni-cta">Play \u2192</span></a>
            <p>${esc(game.tagline.en)}</p>
            <p class="uni-es" lang="es"><strong>${esc(game.title.es)}.</strong> ${esc(game.tagline.es)}</p>${
              links
                ? `
            <div class="uni-lessons"><span>Start at lesson</span><ul>${links}</ul></div>`
                : ""
            }
          </article>`;
}

/** The section that leads the arcade page, grouped by unit in book order. */
export function spliceUniverseArcade(html, games = GAMES) {
  const from = html.indexOf(BEGIN);
  const to = html.indexOf(END);
  if (from < 0 || to < from)
    throw new Error(
      "generate-universe-links: no universe-arcade markers in curriculum/arcade/index.html",
    );
  // Book order; the year review closes the list.
  const cards = [...games].sort((a, b) => (a.unit ?? 99) - (b.unit ?? 99)).map(arcadeCard);
  const block = `${BEGIN}
      <section class="uni" id="lesson-games" aria-labelledby="lesson-games-title">
        <h2 id="lesson-games-title">Games where the math is how you play</h2>
        <p class="uni-lede">Games are in unit order. Tap a lesson number to start on that lesson\u2019s level. <span lang="es">Los juegos van en orden de unidad. Toca el n\u00famero de una lecci\u00f3n para empezar en su nivel.</span></p>
        <div class="uni-grid">
          ${cards.join("\n          ")}
        </div>
      </section>
      `;
  return html.slice(0, from) + block + html.slice(to);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const n = GAMES.reduce((k, g) => k + g.lessons.length, 0);
  for (const [file, splice, what] of [
    [HUB, spliceUniverseLinks, `${n} lesson row(s)`],
    [ARCADE, spliceUniverseArcade, `${GAMES.length} arcade card(s)`],
  ]) {
    const name = file.slice(ROOT.length + 1);
    const before = readFileSync(file, "utf8");
    const after = splice(before);
    if (check && after !== before) {
      console.error(`FAIL ${name} is stale: run node scripts/generate-universe-links.mjs`);
      process.exitCode = 1;
    } else if (check) console.log(`PASS ${name}: ${what} current`);
    else {
      if (after !== before) writeFileSync(file, after);
      console.log(`${name}: ${what} ${after === before ? "already current" : "written"}`);
    }
  }
}
