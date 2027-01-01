/* =============================================================================
 * shared/lesson-finder.js — "Find any lesson": the family's own way to a lesson.
 * -----------------------------------------------------------------------------
 * Tap a unit or type a number or a word; tap a lesson and the card at the top
 * of the hub becomes that lesson. Built from the calendar the hub has already
 * loaded, so it costs no download. Titles are the lesson pages' own.
 * ========================================================================== */
import { el } from "./hub-dom.js";
import { lessonProgress, searchLessons } from "./tonight-plan.js";

/** The course's own unit names (data/reveal-toc-2025.json and data/family-landing-units.json; tonight-plan.test.mjs compares them). */
export const UNIT_NAMES = Object.freeze({
  1: { en: "Math Is...", es: "Las matemáticas son..." },
  2: { en: "Understanding the World Around Us Through Statistics", es: "Entender el mundo que nos rodea con la estadística" },
  3: { en: "Ratios and Rates", es: "Razones y tasas" },
  4: { en: "Understand and Use Percentages", es: "Entender y usar porcentajes" },
  5: { en: "Solve Area, Surface Area, and Volume Problems", es: "Resolver problemas de área, área total y volumen" },
  6: { en: "Numerical and Algebraic Expressions", es: "Expresiones numéricas y algebraicas" },
  7: { en: "Integers, Rational Numbers, and the Coordinate Plane", es: "Enteros, números racionales y el plano de coordenadas" },
  8: { en: "Equations and Inequalities", es: "Ecuaciones y desigualdades" },
  9: { en: "Relationships Between Two Variables", es: "Relaciones entre dos variables" },
  10: { en: "Math Is...", es: "Las matemáticas son..." },
});

export function mountFinder(host, { units, unitNames = {}, lang, storage, onPick }) {
  const t = (en, es) => (lang === "es" ? es : en);
  if (!units.size) {
    host.hidden = true;
    return;
  }
  host.hidden = false;
  // The hub remounts this view on language change. Preserve the family’s search.
  const previousQuery = host.querySelector("input[type=search]")?.value || "";
  let unit = Number(host.querySelector('.finder-units [aria-pressed="true"]')?.dataset.unit) || 0;
  const heading = el("h2", t("Find any lesson", "Busquen cualquier lección"));
  heading.id = "find-lesson-title";
  host.setAttribute("aria-labelledby", heading.id);
  const label = el("label", t("Lesson number or a word, like 4-3 or percent", "Número de lección o una palabra, como 4-3 o porcentaje"));
  const input = el("input");
  input.type = "search";
  input.id = "find-lesson-input";
  input.autocomplete = "off";
  input.value = previousQuery;
  label.htmlFor = input.id;
  const unitRow = el("div", undefined, "finder-units");
  unitRow.setAttribute("role", "group");
  unitRow.setAttribute("aria-label", t("Units", "Unidades"));
  const status = el("p", "", "finder-status");
  status.setAttribute("role", "status");
  const list = el("ul", undefined, "finder-list");
  host.replaceChildren(heading, label, input, unitRow, status, list);

  for (const number of units.keys()) {
    const button = el("button", String(number));
    button.type = "button";
    button.dataset.unit = number;
    const name = unitNames[number]?.[lang === "es" ? "es" : "en"];
    button.setAttribute("aria-label", `${t("Unit", "Unidad")} ${number}${name ? `: ${name}` : ""}`);
    button.addEventListener("click", () => {
      unit = number;
      input.value = "";
      paint();
    });
    unitRow.append(button);
  }
  input.addEventListener("input", paint);

  function paint() {
    const query = input.value.trim();
    const found = query ? searchLessons(units, query) : units.get(unit) || [];
    for (const button of unitRow.children) button.setAttribute("aria-pressed", String(!query && Number(button.dataset.unit) === unit));
    const name = unitNames[unit]?.[lang === "es" ? "es" : "en"];
    status.textContent = !query
      ? !unit
        ? t("Tap a unit to see its lessons.", "Toquen una unidad para ver sus lecciones.")
        : `${t("Unit", "Unidad")} ${unit}${name ? ` · ${name}` : ""}`
      : found.length
        ? t(`${found.length} ${found.length === 1 ? "lesson" : "lessons"}`, `${found.length} ${found.length === 1 ? "lección" : "lecciones"}`)
        : t("No match. Try a number like 4-3, or tap a unit.", "Sin resultados. Prueben un número como 4-3 o toquen una unidad.");
    list.replaceChildren(
      ...found.map((lesson) => {
        const item = el("li");
        const button = el("button");
        button.type = "button";
        button.dataset.lesson = lesson.id;
        button.append(el("strong", lesson.id), el("span", t(lesson.title.en, lesson.title.es || lesson.title.en)));
        const { solved, playing, done } = lessonProgress(lesson.id, storage);
        if (done || playing || solved) {
          const state = done ? t("✓ Done", "✓ Lista") : playing ? t("Game started", "Juego empezado") : t("Started", "Empezada");
          button.append(el("em", state));
        }
        button.addEventListener("click", () => onPick(lesson));
        item.append(button);
        return item;
      }),
    );
  }
  paint();
}
