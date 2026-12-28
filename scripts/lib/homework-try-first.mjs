/**
 * Family homework "problem 1 first", build side. One content-hashed script,
 * assets/homework/homework-try-<hash>.bundle.js (homework-try-first.css + homework-try-first.runtime.js), tagged only on
 * the pages named by curriculum/family-connections/shared/try-first.js. It is kept apart from the Learning Lab bundle so
 * that Units 1 and 10 and the pilot pages generate byte for byte as before.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { minifySync } from "rolldown/utils";
import { opensOnProblem } from "../../curriculum/family-connections/shared/try-first.js";

const read = (rel) => readFileSync(new URL(rel, import.meta.url), "utf8");
const css = read("./homework-try-first.css")
  .replace(/\/\*[\s\S]*?\*\//g, "")
  .replace(/\s+/g, " ")
  .replace(/\s*([{};,>])\s*/g, "$1")
  .trim();

const SOURCE = `(function () {
"use strict";
var s = document.createElement('style'); s.id = 'hw-try-style'; s.textContent = ${JSON.stringify(css)}; document.head.appendChild(s);
${read("./homework-try-first.runtime.js")}
})();
`;
const minified = minifySync("homework-try.bundle.js", SOURCE, { compress: false, mangle: false });
if (minified.errors?.length)
  throw new Error(
    `homework-try-first: minify failed: ${minified.errors.map((e) => e.message).join("; ")}`,
  );
const RUNTIME = `${minified.code.trim()}\n`;
const NAME = `homework-try-${createHash("sha256").update(RUNTIME).digest("hex").slice(0, 10)}.bundle.js`;

/* Inline in <head>, beside the timer that reveals the page, so it listens while everything else is still on its way: a
   tap or scroll on the visible page means the family has already chosen, and the landing stands down. Taps on the
   still-blank page and the page's own scripted clicks do not count. */
const EARLY = `<script>(function(){function n(e){if(e.isTrusted&&document.documentElement.hasAttribute("data-hw-lab-release"))window.hwTryEarly=1}["pointerdown","touchstart","wheel","keydown","click"].forEach(function(t){addEventListener(t,n,{capture:true,passive:true})})})()</script>`;

/** { name: content } for the shared files writer; nothing for a page that is not on the list. */
export const tryFirstFiles = (lessonId) => (opensOnProblem(lessonId) ? { [NAME]: RUNTIME } : {});
/** The tag placed right after the Learning Lab tag, or nothing. */
export const tryFirstTag = (lessonId) =>
  opensOnProblem(lessonId) ? `\n<script src="/assets/homework/${NAME}" defer></script>` : "";
/** The recorder placed right after the Learning Lab's reveal timer, or nothing. */
export const tryFirstHead = (lessonId) => (opensOnProblem(lessonId) ? EARLY : "");
