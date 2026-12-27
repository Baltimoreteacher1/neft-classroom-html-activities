/**
 * The lesson finder (/math/studio/): every Grade 6 lesson by unit, with a search box, unit links and, for a student who
 * has saved work on this device, a way back into the last lesson. The page works as a plain list without JavaScript.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { withCurriculumShell } from "../../tools/lib/curriculum-shell.mjs";
import { REPO_ROOT } from "../../tools/lib/curriculum-source.mjs";
import { esc } from "./math-studio-page.mjs";

/** Unit titles from the book's table of contents. @returns {Map<number, string>} */
function unitTitles() {
  const toc = JSON.parse(readFileSync(join(REPO_ROOT, "data/reveal-toc-2025.json"), "utf8"));
  return new Map(toc.units.map((/** @type {any} */ u) => [u.unit, u.title]));
}

export function finderPage(/** @type {any[]} */ lessons, /** @type {string} */ stamp) {
  const units = [...new Set(lessons.map((l) => l.unit))];
  const titles = unitTitles();
  const card = (/** @type {any} */ l) =>
    `<li><a class="ms-card" href="/math/studio/${esc(l.id)}/" data-ms-card="${esc(l.id)}"><span class="ms-card__id">${esc(l.id)}</span><strong>${esc(l.title)}</strong><span class="ms-muted">${esc(l.lab.title)}</span><span class="ms-card__status" data-ms-status></span></a></li>`;
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Learning Lab (Practice HTML) | EduWonderLab</title>
<meta name="description" content="Learning Lab (Practice HTML): one connected place to explore, understand, practice, apply and reflect for every Grade 6 lesson.">
<link rel="icon" href="/assets/favicon.svg">
<link rel="canonical" href="https://eduwonderlab.com/math/studio/">
<link rel="stylesheet" href="/assets/math-studio/studio.css?v=${stamp}">
<link rel="stylesheet" href="/assets/math-studio/finder.css?v=${stamp}">
</head>
<body class="ms ms--finder">
<header class="ms-hero"><div class="ms-wrap"><p class="ms-eyebrow">Grade 6 mathematics</p><h1>Learning Lab <span class="ms-h1-sub">(Practice HTML)</span></h1><p class="ms-objective">Explore a model, understand the idea, practice at your level, apply it, and show what you know. One lesson, one place.</p></div></header>
<main id="ms-main" class="ms-wrap">
<div class="msf-tools">
<div class="msf-search" data-msf-search hidden><label for="msf-q">Find a lesson</label><input id="msf-q" type="search" autocomplete="off" spellcheck="false" placeholder="Lesson number or topic, like 3-1 or ratio"></div>
<nav class="msf-units" aria-label="Units">${units.map((u) => `<a href="#unit-${u}" title="${esc(titles.get(u) || "")}">Unit ${u}</a>`).join("")}</nav>
</div>
<p class="msf-count" role="status" data-msf-count></p>
<a class="msf-resume" data-msf-resume hidden></a>
${units
  .map(
    (u) =>
      `<section class="ms-unit" id="unit-${u}" aria-labelledby="u-${u}" data-msf-unit="unit ${u} ${esc((titles.get(u) || "").toLowerCase())}"><h2 id="u-${u}">Unit ${u}${titles.get(u) ? ` <span class="msf-title">${esc(titles.get(u))}</span>` : ""}</h2><ul class="ms-cards">${lessons
        .filter((l) => l.unit === u)
        .map(card)
        .join("")}</ul></section>`,
  )
  .join("\n")}
</main>
<script type="module" src="/assets/math-studio/finder.mjs?v=${stamp}"></script>
</body>
</html>
`;
  return withCurriculumShell(html, "units");
}
