// Family Practice: an optional investigation for one grade, tried together or on your own, in English or Spanish.
// It mounts the SAME flow, models and answer checking as the classroom Try stage, with the family's own scenario, a
// different prediction, a caregiver question, a no-materials alternative and a fresh check. It records nothing: no
// learner evidence, no score, no assignment or LMS result and no network call. Only this tab remembers where you are.
import { familyLink, parseFamilyLink } from "../investigations/family-link.js";
import { mountInvestigation } from "../investigations/flow.js";
import { INVESTIGATIONS } from "../investigations/registry.js";
import { familyRunStore } from "../investigations/run-store.js";
import { say } from "../investigations/engine.js";
import { getLang, setLang } from "./fm2/lang.js";

const $ = (s) => document.querySelector(s);
const esc = (v) => String(v).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const link = parseFamilyLink(location.search);
if (link.lang) setLang(link.lang, { persist: false });
let flow = null;

const T = {
  skip: { en: "Skip to the activity", es: "Saltar a la actividad" },
  back: { en: "← Family Math", es: "← Matemáticas en familia" },
  brand: { en: "FAMILY MATH", es: "MATEMÁTICAS EN FAMILIA" },
  title: { en: "Math investigation · Family Math · EduWonderLab", es: "Investigación matemática · Matemáticas en familia · EduWonderLab" },
  chooseTitle: { en: "Choose a math investigation", es: "Elige una investigación matemática" },
  chooseLead: { en: "Short and optional, for every grade from Kindergarten to Grade 5 and Grades 7 and 8. Try together or on your own.", es: "Cortas y opcionales, para cada grado de kínder a 5.º y los grados 7.º y 8.º. Prueben juntos o por su cuenta." },
  notFound: { en: "That link does not match an investigation, so here are all of them.", es: "Ese enlace no coincide con una investigación, así que aquí están todas." },
  grade6: { en: "Grade 6 families: the Family Math Studio has its own activities.", es: "Familias de 6.º grado: el Estudio de Matemáticas en Familia tiene sus propias actividades." },
  grade6link: { en: "Open the Grade 6 Family Math Studio", es: "Abrir el Estudio de Matemáticas en Familia de 6.º grado" },
  gradeName: { en: "Grade {n}", es: "Grado {n}" },
  kinder: { en: "Kindergarten", es: "Jardín de niños" },
};
const t = (k, vars = {}) => say(T[k], getLang(), vars);
const gradeLabel = (g) => (g === 0 ? t("kinder") : t("gradeName", { n: g }));

function chrome() {
  const lang = getLang();
  document.documentElement.lang = lang;
  document.title = t("title");
  $("#skip").textContent = t("skip");
  $("#back").textContent = t("back");
  $("#brand-sub").textContent = t("brand");
  const toggle = $("#lang-toggle");
  toggle.textContent = lang === "en" ? "Español" : "English";
  toggle.lang = lang === "en" ? "es" : "en";
}

function chooser(askedGrade) {
  const lang = getLang();
  const items = INVESTIGATIONS.map((d) => {
    const href = familyLink({ grade: d.grade, skill: d.skill, scenario: d.scenario, lang });
    return `<li class="inv-card"><a class="pk-link-btn" href="${esc(href)}"><strong>${esc(gradeLabel(d.grade))}</strong> · ${esc(say(d.family.title, lang))}</a></li>`;
  }).join("");
  const six = askedGrade === 6 ? `<p class="pk-banner">${esc(t("grade6"))} <a href="/curriculum/family-connections/">${esc(t("grade6link"))}</a></p>` : "";
  const note = link.ok || link.empty ? "" : `<p class="pk-banner" role="status">${esc(t("notFound"))}</p>`;
  $("#chooser").innerHTML = `<h1 class="pk-h" tabindex="-1" id="choose-title">${esc(t("chooseTitle"))}</h1><p class="pk-lead">${esc(t("chooseLead"))}</p>${six}${note}<ul class="inv-list">${items}</ul>`;
  $("#chooser").hidden = false;
  $("#activity").hidden = true;
}

function exit() {
  // Back to the family grade chooser, which now offers the same activity for the learner's grade.
  location.assign(`./?grade=${link.def.grade}&lang=${getLang()}`);
}

function start() {
  chrome();
  if (!link.ok) return chooser(link.grade);
  const def = link.def;
  // Keep only what the page understands on the address bar (no profile, no unknown words).
  history.replaceState(null, "", `./${familyLink({ grade: def.grade, skill: def.skill, scenario: def.scenario, mode: link.mode, lang: getLang() })}`);
  flow = mountInvestigation($("#activity"), def, {
    variant: "family",
    lang: getLang,
    mode: link.mode ?? "own",
    store: familyRunStore(def.id),
    listen: def.grade <= 2 && "speechSynthesis" in window,
    onExit: exit,
  });
}

$("#lang-toggle").addEventListener("click", () => {
  setLang(getLang() === "en" ? "es" : "en", { persist: true });
  chrome();
  if (!link.ok) return chooser(link.grade);
  const url = new URL(location.href);
  url.searchParams.set("lang", getLang());
  history.replaceState(null, "", url);
  flow?.rerender();
});

start();
