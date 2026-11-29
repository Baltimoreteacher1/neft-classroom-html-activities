// The Family Math home's "A math investigation" card for the chosen grade: the grade's activity with two ways to try it,
// a pointer to every grade, and (for Grade 6) the Family Math Studio, which keeps its own activities.
import { familyLink } from "../investigations/family-link.js";
import { say } from "../investigations/engine.js";
import { investigationsAtGrade } from "../investigations/registry.js";

const c = (en, es) => ({ en, es });
const COPY = {
  title: c("A math investigation", "Una investigación matemática"),
  lead: c("A short, optional activity to try together or on your own. Nothing is saved to your learner’s record.", "Una actividad corta y opcional para probar juntos o por su cuenta. No se guarda nada en el registro de su estudiante."),
  together: c("Try together", "Probar juntos"),
  own: c("Try on your own", "Probar por tu cuenta"),
  all: c("See the investigations for every grade", "Ver las investigaciones de todos los grados"),
  six: c("Grade 6 families: the Family Math Studio has its own activities.", "Familias de 6.º grado: el Estudio de Matemáticas en Familia tiene sus propias actividades."),
  sixLink: c("Open the Family Math Studio", "Abrir el Estudio de Matemáticas en Familia"),
  none: c("No investigation for this grade yet.", "Todavía no hay una investigación para este grado."),
  forGrade: c("Grade {n}", "Grado {n}"),
  forK: c("Kindergarten", "Jardín de niños"),
};
export const investigateCopy = (lang) => ({ title: say(COPY.title, lang), lead: say(COPY.lead, lang) });

const esc = (v) => String(v).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

export function investigateHtml({ grade, lang }) {
  const all = `<p class="hm-note"><a href="investigate.html?lang=${lang}" data-testid="investigation-all">${esc(say(COPY.all, lang))}</a></p>`;
  const defs = investigationsAtGrade(grade);
  if (grade === 6)
    return `<p class="hm-note">${esc(say(COPY.six, lang))} <a href="/curriculum/family-connections/" data-testid="investigation-grade6">${esc(say(COPY.sixLink, lang))}</a></p>${all}`;
  if (!defs.length) return `<p class="hm-note">${esc(say(COPY.none, lang))}</p>${all}`;
  const gradeName = grade === 0 ? say(COPY.forK, lang) : say(COPY.forGrade, lang, { n: grade });
  const cards = defs
    .map((d) => {
      const go = (mode) => `<a class="fm2-btn" href="${esc(familyLink({ grade: d.grade, skill: d.skill, scenario: d.scenario, mode, lang }))}" data-testid="investigation-${mode}">${esc(say(COPY[mode], lang))}</a>`;
      return `<article class="inv-card" data-testid="investigation-card" data-investigation="${esc(d.id)}"><p class="hm-act-meta">${esc(gradeName)}</p><h3 class="hm-act-title">${esc(say(d.family.title, lang))}</h3><p class="hm-act-note">${esc(say(d.family.scenario, lang))}</p><div class="inv-row hm-noprint">${go("together")}${go("own")}</div></article>`;
    })
    .join("");
  return `${cards}${all}`;
}
