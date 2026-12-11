// Teach-Back Postcard family view at /family/postcard/ (workstream B owns this file).
// CONTRACT (docs/teach-back-echo-contracts.md): routes.mjs calls postcardHero() and postcardPage(data).
// The postcard itself is the URL fragment, read on the device by lp/assets/teachback/family.js; this page only
// carries the static explainer (works with no JavaScript), the empty card region and the copy the script needs.
// Words: tools/lp/data/i18n/postcard-family.json (pcf.*). Routine copy: tools/lp/data/teachback.json (routine).
import { reviewStatusLine } from "./review-status.mjs";
import { html, jsonBlock, raw } from "./util.mjs";

export const CATALOG_URL = "/lp/assets/teachback/catalog.json";

export const postcardHero = () => ({
  eyebrow: { t: "For families", k: "pc.eyebrow" },
  title: [{ t: "A postcard from school", k: "pc.title" }],
  size: "lg",
  mini: true,
});

/** {en, es} for an i18n key; a missing key is a build error, so a page can never ship an empty label. */
const strings = (data) => (key) => {
  const s = data.i18n?.strings?.[key];
  if (!s?.en || !s?.es) throw new Error(`postcard-page: i18n key "${key}" needs en and es`);
  return s;
};

const bi = (o, { suggest = false } = {}) =>
  html`<span class="fr-bi"><span class="fr-en" lang="en">${o.en}</span><span class="fr-es" lang="es"${raw(suggest ? ' data-suggest-es="postcards"' : "")}>${o.es}</span></span>`;

const pair = (o) => o && typeof o.en === "string" && typeof o.es === "string";

/**
 * The 3-minute routine: steps from teachback.json, in either shape A may write
 * ({ steps: [{en, es}] } or { en: [..], es: [..] }), else the three fallback steps in the i18n file.
 */
export function routineSteps(teachback, s) {
  const r = teachback?.routine || {};
  let steps = [];
  if (Array.isArray(r.steps)) steps = r.steps.filter(pair);
  else if (Array.isArray(r.en) && Array.isArray(r.es) && r.en.length === r.es.length)
    steps = r.en.map((en, i) => ({ en, es: r.es[i] })).filter(pair);
  if (!steps.length) steps = [s("pcf.routine.1"), s("pcf.routine.2"), s("pcf.routine.3")];
  const title = pair(r.title) ? r.title : s("pcf.routine.h");
  return { title, steps };
}

const VIEWS = [
  { id: "en", label: "English" },
  { id: "es", label: "Español" },
  { id: "bilingual", key: "pcf.view.both" },
];

function viewBar(s) {
  return html`<div class="fr-lang-bar pc-lang-bar no-print" role="group" aria-labelledby="pc-lang-label">
    <span class="fr-lang-title" id="pc-lang-label">${bi(s("pcf.view.label"))}</span>
    <div class="fr-seg">
      ${VIEWS.map(
        (v) =>
          html`<button type="button" class="fr-seg-btn" data-pc-mode="${v.id}" aria-pressed="${v.id === "en" ? "true" : "false"}">${v.key ? s(v.key).en : v.label}</button>`,
      )}
    </div>
  </div>`;
}

export function postcardPage(data) {
  const s = strings(data);
  const status = reviewStatusLine(data, "postcards");
  const routine = routineSteps(data.teachback, s);
  return html`<div class="wrap pc-root fr-root" data-pc-root data-fr-view="en">
  <section class="pc-card-region" aria-labelledby="pc-card-h" data-pc-card hidden>
    ${viewBar(s)}
    <h2 id="pc-card-h" class="pc-card-title">${bi(s("pcf.card.h"))}</h2>
    <div class="pc-card" data-pc-body aria-busy="true"><p class="muted">${bi(s("pcf.card.loading"))}</p></div>
    <p class="visually-hidden" role="status" aria-live="polite" data-pc-live></p>
  </section>
  <noscript><p class="pc-nojs">${bi(s("pcf.nojs"))}</p></noscript>
  <section class="pc-about" aria-labelledby="pc-about-h">
    <h2 id="pc-about-h">${bi(s("pcf.about.h"))}</h2>
    <p>${bi(s("pcf.about.p"), { suggest: true })}</p>
    <ul class="pc-about-list">
      <li>${bi(s("pcf.about.li1"), { suggest: true })}</li>
      <li>${bi(s("pcf.about.li2"), { suggest: true })}</li>
      <li>${bi(s("pcf.about.li3"), { suggest: true })}</li>
    </ul>
    <p class="pc-optional"><strong>${bi(s("pcf.optional"), { suggest: true })}</strong></p>
    <p class="muted">${bi(s("pcf.privacy"), { suggest: true })}</p>
  </section>
  <nav class="pc-links" aria-labelledby="pc-links-h">
    <h2 id="pc-links-h">${bi(s("pcf.links.h"))}</h2>
    <ul>
      <li><a class="btn secondary" href="/access-guide/families/">${bi(s("pcf.links.hub"))}</a></li>
      <li><a class="btn secondary" href="/access-guide/families/resources/">${bi(s("pcf.links.resources"))}</a></li>
      <li><a class="btn secondary" href="/access-guide/families/language-at-home/">${bi(s("pcf.links.home"))}</a></li>
    </ul>
  </nav>
  ${status ? html`<div class="pc-review muted">${raw(String(status))}</div>` : ""}
  <script type="application/json" id="pc-data">${raw(jsonBlock({ routine }))}</script>
</div>`;
}
