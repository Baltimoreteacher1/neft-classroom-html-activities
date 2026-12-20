/**
 * Family Math Studio, the mystery guess and tonight's twist (build side).
 *
 * One content-hashed script, assets/homework/homework-spark-<hash>.bundle.js (homework-spark.js + .css joined),
 * deferred on every family homework page outside the units that are held back (see SPARK_SKIPPED_UNITS). It reads the
 * lesson id and unit from #hw_v4_cfg, so it needs no per-page data.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { minifySync } from "rolldown/utils";

const read = (rel) => readFileSync(new URL(rel, import.meta.url), "utf8");
const css = read("./homework-spark.css")
  .replace(/\/\*[\s\S]*?\*\//g, "")
  .replace(/\s+/g, " ")
  .replace(/\s*([{};,>])\s*/g, "$1")
  .trim();

const SOURCE = `(function () {
"use strict";
var s = document.createElement('style'); s.id = 'hw-spark-style'; s.textContent = ${JSON.stringify(css)}; document.head.appendChild(s);
${read("./homework-spark.js")}
})();
`;
const minified = minifySync("homework-spark.bundle.js", SOURCE, { compress: false, mangle: false });
if (minified.errors?.length)
  throw new Error(
    `homework-spark: minify failed: ${minified.errors.map((e) => e.message).join("; ")}`,
  );
const RUNTIME = `${minified.code.trim()}\n`;
const NAME = `homework-spark-${createHash("sha256").update(RUNTIME).digest("hex").slice(0, 10)}.bundle.js`;

/** Units 1 and 10 change only on Joel's say-so, so their pages stay as they are. */
export const SPARK_SKIPPED_UNITS = new Set([1, 10]);
export const sparkFiles = () => ({ [NAME]: RUNTIME });
export const sparkTag = (unit) =>
  SPARK_SKIPPED_UNITS.has(Number(unit))
    ? ""
    : `\n<script src="/assets/homework/${NAME}" defer></script>`;
