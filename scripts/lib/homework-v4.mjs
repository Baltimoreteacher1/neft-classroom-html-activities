/**
 * Family Math Studio 4.0, build side.
 *
 * Every generated /lessons/<id>/homework.html carries two tiny tags: a JSON config (this lesson's id, unit, title in both
 * languages and its vocabulary file) and ONE content-hashed script, assets/homework/homework-v4-<hash>.bundle.js. The script
 * is the Studio Buddy, reactions, trophy cubes, Flip Pairs, Calm minute and the Family tab (homework-v4.core.js +
 * homework-v4.play.js + homework-v4.css, joined in one function scope). Everything it keeps is in this browser's
 * localStorage under `ewl_fs4_v1`; it never sends anything anywhere.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const read = (rel) => readFileSync(new URL(rel, import.meta.url), "utf8");
const css = read("./homework-v4.css")
  .replace(/\/\*[\s\S]*?\*\//g, "")
  .replace(/\s+/g, " ")
  .replace(/\s*([{};,>])\s*/g, "$1")
  .trim();

const RUNTIME = `(function () {
"use strict";
var s = document.createElement('style'); s.id = 'hw-v4-style'; s.textContent = ${JSON.stringify(css)}; document.head.appendChild(s);
${read("./homework-v4.core.js")}
${read("./homework-v4.play.js")}
})();
`;

const NAME = `homework-v4-${createHash("sha256").update(RUNTIME).digest("hex").slice(0, 10)}.bundle.js`;
export const V4_URL = `/assets/homework/${NAME}`;
/** { name: content } for the shared files writer. */
export const v4Files = () => ({ [NAME]: RUNTIME });

const json = (v) => JSON.stringify(v).replace(/</g, "\\u003c");

/** The two tags placed once per page, before the injected layers. */
export function v4Tags({ id, unit, title, titleEs, vocabUrl }) {
  const cfg = { id, unit: Number(unit) || 0, title, titleEs, vocab: vocabUrl || "" };
  return `<script type="application/json" id="hw_v4_cfg">${json(cfg)}</script>\n<script src="${V4_URL}" defer></script>`;
}
