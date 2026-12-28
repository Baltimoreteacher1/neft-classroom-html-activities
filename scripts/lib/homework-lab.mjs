/**
 * Family homework, Learning Lab shell, build side.
 *
 * Every generated /lessons/<id>/homework.html carries one tag for ONE content-hashed script,
 * assets/homework/homework-lab-<hash>.bundle.js: the stylesheet (homework-lab{,-steps,-stages,-practice,-momentum}.css) and the page runtime
 * (homework-lab.runtime.js) in one function scope. It gives the page the Learning Lab look (navy header, a sticky
 * stage bar across the top, one step card at a time with Back / Continue, the celebration as the final card).
 * It keeps nothing but the step each stage is on (localStorage `ewl_lab_steps_<lesson>`) and sends nothing anywhere.
 * The fonts are the site's self-hosted Learning Lab faces (public/assets/fonts).
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { minifySync } from "rolldown/utils";

const read = (rel) => readFileSync(new URL(rel, import.meta.url), "utf8");
const css = [
  "homework-lab.css",
  "homework-lab-steps.css",
  "homework-lab-stages.css",
  "homework-lab-practice.css",
  "homework-lab-momentum.css",
]
  .map((f) => read(`./${f}`))
  .join("\n")
  .replace(/\/\*[\s\S]*?\*\//g, "")
  .replace(/\s+/g, " ")
  .replace(/\s*([{};,>])\s*/g, "$1")
  .trim();

const SOURCE = `(function () {
"use strict";
var s = document.createElement('style'); s.id = 'hw-lab-style'; s.textContent = ${JSON.stringify(css)}; document.head.appendChild(s);
${read("../../shared/distribute-arrows/distribute-arrows.js")}
${read("./homework-lab.runtime.js")}
${read("./homework-lab.assist.js")}
${read("./homework-lab.practice.js")}
${read("./homework-lab.momentum.js")}
})();
`;
const minified = minifySync("homework-lab.bundle.js", SOURCE, { compress: false, mangle: false });
if (minified.errors?.length)
  throw new Error(
    `homework-lab: minify failed: ${minified.errors.map((e) => e.message).join("; ")}`,
  );
const RUNTIME = `${minified.code.trim()}\n`;

const NAME = `homework-lab-${createHash("sha256").update(RUNTIME).digest("hex").slice(0, 10)}.bundle.js`;
export const LAB_URL = `/assets/homework/${NAME}`;
/** { name: content } for the shared files writer. */
export const labFiles = () => ({ [NAME]: RUNTIME });
/** The one tag placed per page, right after the Studio 4.0 tags. */
/**
 * Placed first in <head>. The Learning Lab layout switches on once the runtime has built its controls (html[data-hw-lab]),
 * which collapses the hero and moves everything below it, and the family-practice route script then trims the tab bar at
 * load: a layout shift near 0.9 if the family has already seen the first paint. So the body stays unpainted until the
 * layout is on and the page has loaded. The runtime lifts the hold itself (data-hw-lab-release, after load); this 1.5 s timer lifts it if the script never arrives, and print
 * and no-JS are never held.
 */
export const labHold = () =>
  `<style>html:not([data-hw-lab-release]) body{visibility:hidden}@media print{body{visibility:visible!important}}</style><noscript><style>body{visibility:visible!important}</style></noscript><script>setTimeout(function(){document.documentElement.dataset.hwLabRelease=1},1500)</script>`;
export const labTag = () => `<script src="${LAB_URL}" defer></script>`;
