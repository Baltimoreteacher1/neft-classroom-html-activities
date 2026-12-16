/**
 * Family Math Studio, tap-a-word pictures and meanings (build side).
 *
 * One content-hashed script, assets/homework/homework-pop-<hash>.bundle.js (homework-vocab-pop.js + .css joined),
 * deferred on every family homework page outside the units that are held back (see POP_SKIPPED_UNITS). It reads the
 * lesson vocabulary URL from #hw_v4_cfg, so it needs no per-page data.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { minifySync } from "rolldown/utils";

const read = (rel) => readFileSync(new URL(rel, import.meta.url), "utf8");
const css = read("./homework-vocab-pop.css")
  .replace(/\/\*[\s\S]*?\*\//g, "")
  .replace(/\s+/g, " ")
  .replace(/\s*([{};,>])\s*/g, "$1")
  .trim();

const SOURCE = `(function () {
"use strict";
var s = document.createElement('style'); s.id = 'hw-pop-style'; s.textContent = ${JSON.stringify(css)}; document.head.appendChild(s);
${read("./homework-vocab-pop.js")}
})();
`;
const minified = minifySync("homework-pop.bundle.js", SOURCE, { compress: false, mangle: false });
if (minified.errors?.length)
  throw new Error(
    `homework-pop: minify failed: ${minified.errors.map((e) => e.message).join("; ")}`,
  );
const RUNTIME = `${minified.code.trim()}\n`;
const NAME = `homework-pop-${createHash("sha256").update(RUNTIME).digest("hex").slice(0, 10)}.bundle.js`;

/** Units 1 and 10 change only on Joel's say-so, so their pages stay as they are. */
export const POP_SKIPPED_UNITS = new Set([1, 10]);
export const popFiles = () => ({ [NAME]: RUNTIME });
export const popTag = (unit) =>
  POP_SKIPPED_UNITS.has(Number(unit))
    ? ""
    : `\n<script src="/assets/homework/${NAME}" defer></script>`;
