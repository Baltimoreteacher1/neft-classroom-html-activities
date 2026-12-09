/**
 * Family homework, Learning Lab shell, build side.
 *
 * Every generated /lessons/<id>/homework.html carries one tag for ONE content-hashed script,
 * assets/homework/homework-lab-<hash>.bundle.js: the stylesheet (homework-lab.css) and the page runtime
 * (homework-lab.runtime.js) in one function scope. It gives the page the Learning Lab look (navy header, a sticky
 * stage bar across the top, one step card at a time with Back / Continue, the celebration as the final card).
 * It keeps nothing but the step each stage is on (localStorage `ewl_lab_steps_<lesson>`) and sends nothing anywhere.
 * The fonts are the site's self-hosted Learning Lab faces (public/assets/fonts).
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { minifySync } from "rolldown/utils";

const read = (rel) => readFileSync(new URL(rel, import.meta.url), "utf8");
const css = read("./homework-lab.css")
  .replace(/\/\*[\s\S]*?\*\//g, "")
  .replace(/\s+/g, " ")
  .replace(/\s*([{};,>])\s*/g, "$1")
  .trim();

const FONTS = [
  "/assets/fonts/hub-curriculum.css",
  "/assets/fonts/hanken-grotesk-outfit-c00c07.css",
];

const SOURCE = `(function () {
"use strict";
${JSON.stringify(FONTS)}.forEach(function (href) { if (document.querySelector('link[href="' + href + '"]')) return; var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; document.head.appendChild(l); });
var s = document.createElement('style'); s.id = 'hw-lab-style'; s.textContent = ${JSON.stringify(css)}; document.head.appendChild(s);
${read("./homework-lab.runtime.js")}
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
export const labTag = () => `<script src="${LAB_URL}" defer></script>`;
