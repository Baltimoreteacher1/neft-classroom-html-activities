// What the Resource Finder says around its results: which filter to take off when nothing is left, the resources that
// have no tag for a chosen filter, how the grade groups line up, and the same search on the site's other search page.
import { isLanguagePage } from "../brand.js";
import { html } from "../util.js";
import { resultCard } from "./card.js";
import { relaxations, untaggedFor } from "./facets.js";

export const FACET_NAME = {
  for: ["Who it is for", "Para quién"],
  band: ["Grade band", "Grados"],
  skill: ["Skill", "Destreza"],
  kind: ["Kind", "Tipo"],
  format: ["Format", "Formato"],
  time: ["Time", "Tiempo"],
  type: ["Resource type", "Tipo de recurso"],
  fn: ["Language function", "Función del lenguaje"],
  stage: ["Classroom support stage", "Etapa de apoyo en el aula"],
  lang: ["Language", "Idioma"],
  tech: ["Technology", "Tecnología"],
  edit: ["Editable", "Editable"],
};
const UNTAGGED_SHOWN = 10;

/** One button per filter that would bring results back on its own. `labelOf(facet)` is the chosen value's [en, es]. */
export function relaxHTML(I, docs, state, intentBands, labelOf) {
  const ways = relaxations(docs, state, intentBands);
  if (!ways.length) return "";
  return html`<div>
    <p>${I.T("A filter is hiding results. Take one off:", "Un filtro oculta resultados. Quita uno:")}</p>
    <p class="row-actions">
      ${ways.map(({ facet, count }) => {
        const [en, es] = FACET_NAME[facet];
        const value = labelOf(facet);
        return html`<button type="button" class="btn" data-fx-relax="${facet}">${I.T(`${en}: ${value[0]} (${count})`, `${es}: ${value[1]} (${count})`)}</button>`;
      })}
    </p>
  </div>`;
}

/** The resources with no tag for a chosen filter, folded, each naming what is missing. Returns { html, docs }. */
export function untaggedHTML(I, results, state, intentBands, { band, words, saved, share, from = 0 }) {
  const list = untaggedFor(results.map((r) => r.doc), state, intentBands);
  if (!list.length) return { html: "", docs: [] };
  const shown = list.slice(0, UNTAGGED_SHOWN);
  const names = [...new Set(list.flatMap((x) => x.missing))].map((k) => FACET_NAME[k]);
  return {
    docs: shown.map((x) => x.doc),
    html: html`<details class="fx-saved-mini" data-fx-untagged>
      <summary>${I.T(`Not tagged for ${names.map((n) => n[0]).join(", ")}: ${list.length}`, `Sin etiqueta de ${names.map((n) => n[1]).join(", ")}: ${list.length}`)}</summary>
      <p class="fine">${I.T("These match everything else you chose. Open one to check.", "Coinciden con todo lo demás que elegiste. Abre uno para revisarlo.")}</p>
      <ul class="fx-cards">${shown.map((x, n) => resultCard(I, { doc: x.doc }, from + n, band, words, saved, share))}</ul>
    </details>`,
  };
}

const FRONT_GRADES = { K: "kindergarten-grade-3", 1: "kindergarten-grade-3", "2-3": "grades-2-3", "3-5": "grades-4-5", "6-8": "grades-6-8" };

/** The same search on /search/ (lessons, teacher tools and guides). That page exists on The Language Page only. */
export function frontSearchHref(state, lang) {
  const p = new URLSearchParams();
  if (state.q.trim()) p.set("q", state.q.trim());
  if (!state.all && FRONT_GRADES[state.band]) p.set("grades", FRONT_GRADES[state.band]);
  if (["Listening", "Reading", "Speaking", "Writing"].includes(state.skill)) p.set("skill", state.skill.toLowerCase());
  if (lang) p.set("lang", lang);
  return `/search/?${p}`;
}

/** Under the results: the grade groups in plain words, and the way to the other search. */
export function finderFootHTML(I, state, here = isLanguagePage()) {
  const grades =
    !state.all && state.band === "3-5"
      ? html`<p class="fine">${I.T("Grades 4–5 practice is in this group, Grades 3–5.", "La práctica de 4.º a 5.º grado está en este grupo, 3.º a 5.º grado.")}</p>`
      : "";
  if (!here) return grades;
  return html`${grades}
    <p><a href="${frontSearchHref(state, I.spanish ? "es" : "en")}" data-fx-front>${I.T("Search lessons, teacher tools and guides for this", "Buscar esto en lecciones, herramientas para docentes y guías")}</a></p>`;
}
