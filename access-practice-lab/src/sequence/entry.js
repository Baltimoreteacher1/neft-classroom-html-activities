import { BASE, html } from "../util.js";

/** Lightweight entry: no curriculum or progress data in the home page's critical chain. */
export function sequenceEntryHTML(I, { band = "", role = "student" } = {}) {
  const q = new URLSearchParams({ for: role });
  if (band) q.set("grades", band === "3-5" ? "4-5" : band);
  else q.set("choose", "1");
  return html`<section class="panel sequence-entry" data-sequence-entry>
    <p class="eyebrow">${I.T("A clear next step", "Un próximo paso claro")}</p>
    <h2>${I.T("Follow a learning path", "Sigue una ruta de aprendizaje")}</h2>
    <p>${I.T("Eight connected units. Short lessons in listening, reading, speaking and writing. Start where you need and return to your saved work.", "Ocho unidades conectadas. Lecciones cortas para escuchar, leer, hablar y escribir. Empieza donde lo necesites y vuelve a tu trabajo guardado.")}</p>
    <a class="btn btn-primary" href="${BASE}/learning-path?${q}">${I.T(role === "family" ? "Our family learning path" : role === "teacher" ? "Open the scope and sequence" : "Open my learning path", role === "family" ? "Nuestra ruta de aprendizaje en familia" : role === "teacher" ? "Abrir el plan de aprendizaje" : "Abrir mi ruta de aprendizaje")}</a>
  </section>`;
}
