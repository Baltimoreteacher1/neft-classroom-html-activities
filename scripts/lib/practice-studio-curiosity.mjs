import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { REPO_ROOT } from "../../tools/lib/curriculum-source.mjs";

const json = (/** @type {any} */ value) => JSON.stringify(value).replace(/</g, "\\u003c");

const ASSETS = [
  ["assets/studio/curiosity.css", "style"],
  ["assets/studio/curiosity.js", "script"],
  ["assets/studio/curiosity-practice.css", "style"],
  ["assets/studio/curiosity-practice.js", "script"],
];

export function curiosityPracticeHead() {
  return ASSETS.map(([path, type]) => {
    const content = readFileSync(join(REPO_ROOT, path));
    const version = createHash("sha256").update(content).digest("hex").slice(0, 10);
    const url = `/${path}?v=${version}`;
    return type === "style"
      ? `  <link rel="stylesheet" href="${url}">`
      : `  <script src="${url}" defer></script>`;
  }).join("\n");
}

export function curiosityPracticeBlock(
  /** @type {any} */ record,
  /** @type {string} */ mode,
  /** @type {string} */ otherUrl,
) {
  return `    <div class="studio-curiosity-host" data-studio-curiosity data-nsr-ignore hidden>
      <details>
        <summary class="btn btn-sm"><span class="t-en">Explore a what-if (optional)</span><span class="t-es" lang="es">Explora una pregunta (opcional)</span></summary>
        <div data-curiosity-workspace></div>
      </details>
    </div>
    <script type="application/json" id="studio-curiosity-data">${json({ record, mode, otherUrl })}</script>`;
}
