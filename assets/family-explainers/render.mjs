// Family explainers: static HTML for one site (pure; used at build time by
// scripts/generate-family-explainers.mjs for eduwonderlab.com and tools/lp/site/family-explainers-page.mjs for
// thelanguagepage.com). Every step is real text without JavaScript; ./player.js turns each explainer into a step
// player and mounts the "tap to try" widgets.
import { UI, explainersFor } from "./content.mjs";

const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ESC[c]);
/** Both languages; CSS shows one (or both) by the root's data-fx-lang, with display:none for the other. */
export const bi = (o, tag = "span") =>
  `<${tag} class="fx-en" lang="en">${esc(o.en)}</${tag}><${tag} class="fx-es" lang="es">${esc(o.es)}</${tag}>`;

export function langSwitch() {
  return `<div class="fx-lang" role="group" aria-label="Language / Idioma">
    <button type="button" data-fx-setlang="en" aria-pressed="true" lang="en">English</button>
    <button type="button" data-fx-setlang="es" aria-pressed="false" lang="es">Español</button>
    <button type="button" data-fx-setlang="both" aria-pressed="false">${bi(UI.both)}</button>
  </div>`;
}

function explainerHTML(x) {
  return `<section class="fx-explainer" id="${esc(x.id)}" aria-labelledby="fx-h-${esc(x.id)}" data-fx-explainer="${esc(x.id)}">
  <h2 id="fx-h-${esc(x.id)}">${bi(x.title)}</h2>
  <p class="fx-lede">${bi(x.lede)}</p>
  <ol class="fx-steps">${x.steps
    .map(
      (s, i) => `<li class="fx-step" data-fx-step="${i}">
      <p>${bi(s.say)}</p>${s.try ? `<div class="fx-try" data-fx-try="${esc(s.try.kind)}" data-fx-at="${esc(x.id)}:${i}"></div>` : ""}
    </li>`,
    )
    .join("")}</ol>
</section>`;
}

/** The whole body section for a site: language switch, optional note, contents, explainers. */
export function explainersSection(site) {
  const list = explainersFor(site);
  return `<div class="fx-root" data-fx-root data-fx-site="${esc(site)}" data-fx-lang="en">
  ${langSwitch()}
  <p class="fx-optional">${bi(UI.optional)}</p>
  <nav class="fx-toc" aria-label="Explainers"><h2 class="fx-toc-h">${bi(UI.contents)}</h2><ul>${list
    .map((x) => `<li><a href="#${esc(x.id)}">${bi(x.title)}</a></li>`)
    .join("")}</ul></nav>
  ${list.map(explainerHTML).join("\n")}
  <noscript><p class="fx-optional">${bi({ en: "Turn on JavaScript to tap and try each step. Every step above still reads without it.", es: "Activen JavaScript para tocar y probar cada paso. Cada paso se puede leer sin él." })}</p></noscript>
</div>`;
}
