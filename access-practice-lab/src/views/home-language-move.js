import { html } from "../util.js";

// A short, unscored rehearsal of the evidence-to-explanation move.
const TASKS = {
  "3-5": {
    title: ["A classroom garden", "Un jardín de la clase"],
    claim: ["Plant B grew more than Plant A in this trial.", "La planta B creció más que la planta A en esta prueba."],
    note: ["Both plants got sunlight. Plant B got more water.", "Ambas plantas recibieron luz solar. La planta B recibió más agua."],
    rows: [["Plant A", "4 cm", 4], ["Plant B", "7 cm", 7]],
    choices: [
      ["Both plants got sunlight.", "Ambas plantas recibieron luz solar."],
      ["Plant B grew 7 cm; Plant A grew 4 cm.", "La planta B creció 7 cm; la planta A, 4 cm."],
      ["Plant B received more water.", "La planta B recibió más agua."],
    ],
    feedback: [
      ["Sunlight was the same for both plants. Look for a measurement of growth.", "Ambas plantas recibieron luz solar. Busca una medida de crecimiento."],
      ["Yes. The two growth measurements let you compare the plants.", "Sí. Las dos medidas de crecimiento permiten comparar las plantas."],
      ["Water may help explain a difference, but this detail does not say how much each plant grew.", "El agua puede ayudar a explicar una diferencia, pero este dato no indica cuánto creció cada planta."],
    ],
    frame: ["Plant B grew more because ___, while ___.", "La planta B creció más porque ___, mientras que ___."],
    model: ["Plant B grew more: it grew 7 cm, while Plant A grew 4 cm. The difference was 3 cm.", "La planta B creció más: creció 7 cm, mientras que la planta A creció 4 cm. La diferencia fue de 3 cm."],
  },
  "6-8": {
    title: ["A school garden", "Un jardín escolar"],
    claim: ["The sun group grew taller than the shade group in this trial.", "El grupo al sol creció más que el grupo a la sombra en esta prueba."],
    note: ["Both groups were watered. The table shows average growth.", "Ambos grupos recibieron agua. La tabla muestra el crecimiento promedio."],
    rows: [["Sun group", "15 cm average", 15], ["Shade group", "10 cm average", 10]],
    choices: [
      ["Both groups were watered.", "Ambos grupos recibieron agua."],
      ["The sun group averaged 15 cm; the shade group averaged 10 cm.", "El grupo al sol promedió 15 cm; el grupo a la sombra, 10 cm."],
      ["Sunlight caused every plant to grow taller.", "La luz solar hizo que todas las plantas crecieran más."],
    ],
    feedback: [
      ["This describes how the trial was set up. Find data that compare the outcomes.", "Esto describe cómo se hizo la prueba. Busca datos que comparen los resultados."],
      ["Yes. The averages compare the outcomes of both groups.", "Sí. Los promedios comparan los resultados de ambos grupos."],
      ["That cause-and-effect claim goes beyond what these averages prove. Compare the measured heights.", "Esa afirmación de causa y efecto va más allá de lo que prueban estos promedios. Compara las alturas medidas."],
    ],
    frame: ["In this trial, the sun group ___, whereas the shade group ___. This supports the claim because ___.", "En esta prueba, el grupo al sol ___, mientras que el grupo a la sombra ___. Esto apoya la afirmación porque ___."],
    model: ["In this trial, the sun group averaged 15 cm, whereas the shade group averaged 10 cm. The 5 cm difference supports the claim that the sun group grew taller here.", "En esta prueba, el grupo al sol promedió 15 cm, mientras que el grupo a la sombra promedió 10 cm. La diferencia de 5 cm apoya que el grupo al sol creció más aquí."],
  },
};

export function languageMoveHTML(I, band) {
  const task = TASKS[band];
  if (!task) return "";
  return html`<details class="home-language-move" data-language-move>
    <summary><span class="hlm-glyph" aria-hidden="true"><i></i><i></i></span>
      <span><strong>${I.T("Try a language move", "Prueba una estrategia de lenguaje")}</strong>
      <small>${I.T("Two minutes · use evidence to explain an idea", "Dos minutos · usa evidencia para explicar una idea")}</small></span></summary>
    <div class="hlm-body">
      <p class="hlm-kicker">${I.T(...task.title)}</p>
      <h2>${I.T("Can you support this claim?", "¿Puedes apoyar esta afirmación?")}</h2>
      <p class="hlm-claim" lang="en">${I.TARGET(...task.claim)}</p>
      <p class="hlm-note" lang="en">${I.TARGET(...task.note)}</p>
      <div class="hlm-data" role="group" aria-label="${I.S("Growth measurements", "Medidas de crecimiento")}">
        ${task.rows.map(([name, value, amount]) => html`<div class="hlm-row">
          <span lang="en">${name}</span><span class="hlm-track" aria-hidden="true"><i style="--hlm-width:${amount / 15 * 100}%"></i></span>
          <strong>${value}</strong></div>`)}
      </div>
      <p class="hlm-question">${I.T("Which detail best supports the claim?", "¿Qué dato apoya mejor la afirmación?")}</p>
      <div class="hlm-choices" role="group" aria-label="${I.S("Choose evidence", "Elige evidencia")}">
        ${task.choices.map((choice, i) => html`<button type="button" data-hlm-choice="${i}" aria-pressed="false" lang="en">${I.TARGET(...choice)}</button>`)}
      </div>
      <p class="hlm-feedback" role="status" aria-live="polite"></p>
      <div class="hlm-explain" hidden>
        <label for="hlm-response">${I.T("Now explain how the evidence supports the claim.", "Ahora explica cómo la evidencia apoya la afirmación.")}</label>
        <p class="hlm-stem">${I.T("Try this frame:", "Prueba este marco:")} <span lang="en">${I.TARGET(...task.frame)}</span></p>
        <textarea id="hlm-response" rows="3" maxlength="500" placeholder="${I.S("Write your explanation in English", "Escribe tu explicación en inglés")}"></textarea>
        <p class="hlm-save" role="status">${I.T("Your writing stays on this device.", "Tu texto queda guardado en este dispositivo.")}</p>
        <button type="button" class="hlm-model-button" data-hlm-model aria-expanded="false">${I.T("Compare with an example", "Compara con un ejemplo")}</button>
        <p class="hlm-model" hidden lang="en">${I.TARGET(...task.model)}</p>
      </div>
    </div>
  </details>`;
}

export function mountLanguageMove(root, I, band) {
  const host = root.querySelector("[data-language-move]");
  const task = TASKS[band];
  if (!host || !task) return;
  const response = host.querySelector("#hlm-response");
  const storageKey = `accessPracticeLab:v1:languageMove:${band}`;
  try { response.value = localStorage.getItem(storageKey) || ""; } catch (_) {}
  response.addEventListener("input", () => {
    try { localStorage.setItem(storageKey, response.value); }
    catch (_) { host.querySelector(".hlm-save").textContent = I.S("Storage is unavailable. Copy your writing to keep it.", "El almacenamiento no está disponible. Copia tu texto para guardarlo."); }
  });
  host.addEventListener("click", (event) => {
    const option = event.target.closest("[data-hlm-choice]");
    if (option) {
      const index = Number(option.dataset.hlmChoice);
      for (const button of host.querySelectorAll("[data-hlm-choice]"))
        button.setAttribute("aria-pressed", String(button === option));
      host.querySelector(".hlm-feedback").textContent = I.S(...task.feedback[index]);
      host.querySelector(".hlm-explain").hidden = index !== 1;
      return;
    }
    const button = event.target.closest("[data-hlm-model]");
    if (button) {
      const model = host.querySelector(".hlm-model");
      model.hidden = !model.hidden;
      button.setAttribute("aria-expanded", String(!model.hidden));
    }
  });
}
