// "Practice together today" on the Family Hub: one goal, about how long it takes, one short activity the child has not
// finished, one thing to talk about in the language the family uses at home, and the printable guide. It appears once a
// grade is chosen, under the two steps Joel set on 2026-12-11 (grade, then conference or a skill), and changes neither.
import { SKILL_GUIDE } from "../family/plan.js";
import { withReturn } from "../intro/return-bar.js";
import { estimateMinutes } from "../learning.js";
import { isActivityComplete, loadRecord } from "../store.js";
import { BASE, html, icon } from "../util.js";

// Speaking and listening first: they need no reading from the adult and no printing.
const ORDER = ["Speaking", "Listening", "Reading", "Writing"];
const SHORT = 6; // minutes

/** Everyday questions with no school words, one per grade pick. They are for talk, never scored. */
export const STARTERS = Object.freeze({
  K: ["What made you laugh today? Show me how it happened.", "¿Qué te hizo reír hoy? Muéstrame cómo pasó."],
  1: ["Who did you play with today? What did you do first?", "¿Con quién jugaste hoy? ¿Qué hicieron primero?"],
  "2-3": ["What is something you can do now that was hard before?", "¿Qué puedes hacer ahora que antes te costaba trabajo?"],
  "4-5": ["If you could change one thing about your school, what would it be? Why?", "Si pudieras cambiar una cosa de tu escuela, ¿qué sería? ¿Por qué?"],
  "6-8": ["What is something people your age see differently from adults? Explain it to me.", "¿Qué cosa ven de otra manera las personas de tu edad y los adultos? Explícamelo."],
});

/** One short activity this device has not finished, starting with the most supported level. Null when there is none. */
export function pickTogether(rows, isDone) {
  for (const level of ["A", "B", "C"]) {
    const open = rows.filter((r) => r.level === level && r.type !== "worksheet" && ORDER.includes(r.domain) && !isDone(r));
    for (const domain of ORDER) {
      const list = open.filter((r) => r.domain === domain);
      const hit = list.find((r) => estimateMinutes([r]) <= SHORT) || list[0];
      if (hit) return hit;
    }
  }
  return null;
}

const doneOnDevice = (band) => (r) => isActivityComplete(loadRecord(band, r.domain, r.level), r.id);

export function togetherHTML(I, { pick, band, rows, guideHref, isDone = doneOnDevice(band) }) {
  const starter = STARTERS[pick];
  const row = pick ? pickTogether(rows, isDone) : null;
  if (!starter || !row) return "";
  const goal = SKILL_GUIDE[row.domain].child;
  const mins = estimateMinutes([row]);
  const href = withReturn(`${BASE}/${row.domain}/${row.level}/${row.id}?grades=${band}`, `fam${row.domain}`);
  return html`<section class="rs-together" id="fsTogether" aria-labelledby="fsTogetherTitle">
    <h2 id="fsTogetherTitle">${I.T("Practice together today", "Practiquen juntos hoy")}</h2>
    <div class="rs-together-grid">
      <div>
        <h3>${I.T("One short activity", "Una actividad corta")}</h3>
        <p>${I.T(`Your child ${goal[0]}. About ${mins} minutes. You can sit together or listen nearby.`, `Su hijo o hija ${goal[1]}. Unos ${mins} minutos. Pueden sentarse juntos o usted puede escuchar cerca.`)}</p>
        <p class="rs-together-name" lang="en">${row.title}</p>
        <p><a class="btn btn-primary" href="${href}" data-family-start="together">${icon("play")} ${I.T("Start", "Empezar")}</a></p>
      </div>
      <div>
        <h3>${I.T("Something to talk about", "Algo para conversar")}</h3>
        <p>${I.T("Ask in the language you use at home.", "Pregunte en el idioma que usan en casa.")}</p>
        <p class="rs-together-say">${I.T(...starter)}</p>
        <p class="rs-together-audio no-print">
          <button type="button" class="btn" data-say="${starter[0]}">${icon("volume")} ${I.T("Hear it in English", "Escuchar en inglés")}</button>
          <button type="button" class="btn" data-say-es="${starter[1]}">${icon("volume")} ${I.T("Hear it in Spanish", "Escuchar en español")}</button>
        </p>
      </div>
    </div>
    <p><a href="${guideHref}">${icon("print")} ${I.T("Guides to print for this grade", "Guías para imprimir de este grado")}</a></p>
  </section>`;
}
