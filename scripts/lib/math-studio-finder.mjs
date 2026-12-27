/** The lesson finder (/math/studio/): every Grade 6 lesson by unit. assets/math-studio/finder.mjs adds search and resume. */
import { withCurriculumShell } from "../../tools/lib/curriculum-shell.mjs";
import { esc } from "./math-studio-page.mjs";

export function finderPage(lessons, stamp) {
  const units = [...new Set(lessons.map((l) => l.unit))];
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
</head>
<body class="ms ms--finder">
<header class="ms-hero"><div class="ms-wrap"><p class="ms-eyebrow">Grade 6 mathematics</p><h1>Learning Lab <span class="ms-h1-sub">(Practice HTML)</span></h1><p class="ms-objective">Explore a model, understand the idea, practice at your level, apply it, and show what you know. One lesson, one place.</p></div></header>
<main id="ms-main" class="ms-wrap">
${units
  .map(
    (u) =>
      `<section class="ms-unit" aria-labelledby="u-${u}"><h2 id="u-${u}">Unit ${u}</h2><ul class="ms-cards">${lessons
        .filter((l) => l.unit === u)
        .map(
          (l) =>
            `<li><a class="ms-card" href="/math/studio/${esc(l.id)}/" data-ms-card="${esc(l.id)}"><span class="ms-card__id">${esc(l.id)}</span><strong>${esc(l.title)}</strong><span class="ms-muted">${esc(l.lab.title)}</span><span class="ms-card__status" data-ms-status></span></a></li>`,
        )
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
