// Find a mission by grade, skill, class time and subject. Subject comes from each mission's own WIDA standard. Class
// time is a planning estimate by kind of mission, not a measurement, and the page says "about".

import { BAND_INFO } from "../bands.js";
import { html } from "../util.js";
import { DOMAINS, missionDomainIds } from "./domains.js";
import { BAND_PROFILE, GRADE_BANDS } from "./schema.js";

export const SUBJECTS = Object.freeze([
  { id: "LA", en: "Language arts", es: "Lenguaje" },
  { id: "MA", en: "Math", es: "Matemáticas" },
  { id: "SC", en: "Science", es: "Ciencias" },
  { id: "SS", en: "Social studies", es: "Estudios sociales" },
  { id: "SI", en: "School life", es: "Vida escolar" },
]);
export const TIMES = Object.freeze([10, 15, 25]);

const MINUTES = { worlds: 15, encounters: 15, voice: 15, simulations: 25, director: 25, council: 25 };
/** About how long a mission takes in class. Kindergarten and Grade 1 missions are short. */
export const missionMinutes = (m) => (m.gradeBand === "K" || m.gradeBand === "1" ? 10 : MINUTES[m.system] || 15);
export const missionSubject = (m) => /^ELD-([A-Z]{2})/.exec(m.widaStandard || "")?.[1] || "SI";

/** The finder's values, kept to ones that exist. `raw` may be the page address or the view's own state. */
export const readFinder = (raw = {}) => ({
  skill: DOMAINS.some((d) => d.id === raw.skill) ? raw.skill : "all",
  time: TIMES.includes(Number(raw.time)) ? String(Number(raw.time)) : "all",
  subject: SUBJECTS.some((s) => s.id === raw.subject) ? raw.subject : "all",
});

export const matchesFinder = (m, f) =>
  (f.skill === "all" || missionDomainIds(m).includes(f.skill)) &&
  (f.time === "all" || missionMinutes(m) <= Number(f.time)) &&
  (f.subject === "all" || missionSubject(m) === f.subject);

const selectHTML = (I, { id, name, label, value, options }) =>
  html`<div class="fl-find-field">
    <label for="${id}">${label}</label>
    <select id="${id}" data-fl-find="${name}">
      ${options.map(([v, en, es]) => html`<option value="${v}" ${v === value ? " selected" : ""}>${I.S(en, es)}</option>`)}
    </select>
  </div>`;

export function finderHTML(I, band, f) {
  return html`<div class="fl-find" role="group" aria-label="${I.S("Find a mission", "Buscar una misión")}">
    ${selectHTML(I, {
      id: "flFindGrade",
      name: "grade",
      label: I.T("Grade", "Grado"),
      value: BAND_INFO[band]?.picker || band,
      options: GRADE_BANDS.map((b) => [BAND_INFO[b]?.picker || b, BAND_PROFILE[b].labelEn, BAND_PROFILE[b].labelEs]),
    })}
    ${selectHTML(I, {
      id: "flFindSkill",
      name: "skill",
      label: I.T("Skill", "Destreza"),
      value: f.skill,
      options: [["all", "Any skill", "Cualquier destreza"], ...DOMAINS.map((d) => [d.id, d.en, d.es])],
    })}
    ${selectHTML(I, {
      id: "flFindTime",
      name: "time",
      label: I.T("Class time", "Tiempo de clase"),
      value: f.time,
      options: [["all", "Any length", "Cualquier duración"], ...TIMES.map((t) => [String(t), `About ${t} minutes or less`, `Unos ${t} minutos o menos`])],
    })}
    ${selectHTML(I, {
      id: "flFindSubject",
      name: "subject",
      label: I.T("Subject", "Materia"),
      value: f.subject,
      options: [["all", "Any subject", "Cualquier materia"], ...SUBJECTS.map((s) => [s.id, s.en, s.es])],
    })}
  </div>`;
}
