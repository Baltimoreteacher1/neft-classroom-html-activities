// The opening investigation's markup: one lesson's data file, its cover drawn at build time, and the Reflect callback.
// A lesson without data/math-studio/discover/<id>.json gets nothing and its page is unchanged.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { H, SCENES, W } from "../../assets/math-studio/discover-scenes.mjs";
import { REPO_ROOT } from "../../tools/lib/curriculum-source.mjs";
import { bi } from "./math-studio-markup.mjs";

export function loadDiscover(id) {
  const path = join(REPO_ROOT, "data/math-studio/discover", `${id}.json`);
  return existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : null;
}

export function discoverPanel(data) {
  if (!data) return "";
  const scene = SCENES[data.scene];
  const task = data.play.task;
  const art = scene.draw({ task, ...scene.front(task), cover: true, mood: "wait" }, "en");
  const payload = JSON.stringify(data).replace(/</g, "\\u003c");
  return `<section class="dsc" id="ms-discover" aria-labelledby="h-discover" data-open="false">
      <div class="dsc-body"><div class="dsc-cover"><div class="dsc-cover__art" aria-hidden="true"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">${art}</svg></div><div class="dsc-cover__text"><h3 id="h-discover">${bi(...data.question)}</h3><button type="button" class="ms-btn" data-start>${bi("Let’s find out", "Vamos a descubrirlo")}</button></div></div></div>
      <noscript><p>${bi("This activity needs JavaScript. The lesson cards are below.", "Esta actividad necesita JavaScript. Las tarjetas de la lección están abajo.")}</p></noscript>
      <script type="application/json">${payload}</script>
    </section>`;
}

export const discoverCallback = (data) =>
  data ? `<aside class="dsc-callback" id="ms-discover-callback" hidden></aside>` : "";
