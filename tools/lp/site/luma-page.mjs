// Luma, the family guide (lp/assets/luma/, hand-written like the site's other assets): the asset list the family
// pages load and the body of its own full-screen page. The version hash covers every Luma file, so a change to any
// module gives the entry script and stylesheet a new URL.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { html } from "./util.mjs";

const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../lp/assets/luma");

function lumaVersion() {
  const h = crypto.createHash("sha256");
  for (const f of fs.readdirSync(DIR).sort())
    h.update(f).update(fs.readFileSync(path.join(DIR, f)));
  return h.digest("hex").slice(0, 8);
}
const V = lumaVersion();

/** Spread into a page() call: the Luma launcher, welcome and panel. */
export const LUMA_ASSETS = Object.freeze({
  scripts: [`/lp/assets/luma/luma.js?v=${V}`],
  styles: [`/lp/assets/luma/luma.css?v=${V}`],
});

/** The dedicated page: the panel fills it. Without JavaScript, the page still says what Luma is and where to go. */
export function lumaPage() {
  return html`<div class="luma-page">
<h1 class="visually-hidden">Luma, your family guide · <span lang="es">Luma, su guía para familias</span></h1>
<p class="section" data-luma-practice-link><a class="btn" href="?practice=review" data-luma-handoff>Practice and review with Luma / <span lang="es">Practica y repasa con Luma</span></a></p>
<div data-luma-full>
<noscript><p>Luma needs JavaScript. You can still use <a href="/access-guide/families/">For families</a> and <a href="/access-guide/families/resources/">Family Resources</a>. <span lang="es">Luma necesita JavaScript. Puede usar <a href="/access-guide/families/">Para familias</a> y <a href="/access-guide/families/resources/">Recursos para familias</a>.</span></p></noscript>
</div>
</div>`;
}
