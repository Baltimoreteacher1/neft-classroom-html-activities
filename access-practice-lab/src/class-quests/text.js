// Words for a Class Quest, shared by the student panel, the big screen and the teacher form. Only class totals.
import { QUEST_STEPS } from "../../../shared/class-platform/contract.js";

/** kind -> [teacher's choice, what the number counts] as [en, es] */
export const KINDS = Object.freeze({
  activities: { pick: ["Activities finished", "Actividades terminadas"], count: ["activities finished", "actividades terminadas"] },
  spoken: { pick: ["Speaking practice", "Práctica de hablar"], count: ["times we spoke", "veces que hablamos"] },
  texts: { pick: ["Texts read", "Textos leídos"], count: ["texts read", "textos leídos"] },
  words: { pick: ["Words practiced", "Palabras practicadas"], count: ["words practiced", "palabras practicadas"] },
});
/** What each milestone adds to the harbor. */
export const PARTS = Object.freeze({
  25: { next: ["the sailboats", "los veleros"], done: ["The sailboats came in.", "Llegaron los veleros."] },
  50: { next: ["the market", "el mercado"], done: ["The market is open.", "El mercado está abierto."] },
  75: { next: ["the balloon and the whale", "el globo y la ballena"], done: ["A balloon and a whale came to visit.", "Un globo y una ballena vinieron de visita."] },
  100: { next: ["the lighthouse", "el faro"], done: ["The lighthouse is on!", "¡El faro está encendido!"] },
});

export const percentOf = (goal) => Math.max(0, Math.min(100, (goal.value / goal.target) * 100));
/** The milestones already reached; worked out from the counts, not from a rounded percent. */
export const reachedSteps = (goal) => QUEST_STEPS.filter((s) => goal.value * 100 >= goal.target * s);
export const nextStep = (goal) => QUEST_STEPS.find((s) => goal.value * 100 < goal.target * s) || null;
export const leftTo = (goal, step) => Math.max(0, Math.ceil((goal.target * step) / 100) - goal.value);

/** The last day (Sunday) of the quest's week is over, by this device's date. */
export function questOver(week, now = new Date()) {
  const [y, m, d] = week.split("-").map(Number);
  return now >= new Date(y, m - 1, d + 7);
}
export function weekText(week, lang) {
  const [y, m, d] = week.split("-").map(Number);
  const f = (date) => date.toLocaleDateString(lang === "es" ? "es" : "en", { month: "long", day: "numeric" });
  return [f(new Date(y, m - 1, d)), f(new Date(y, m - 1, d + 6))];
}

/** One sentence for what comes next, in the language of S. */
export function nextLine(S, goal) {
  const step = nextStep(goal);
  if (!step) return S("We did it together!", "¡Lo logramos juntos!");
  if (questOver(goal.week)) return S("This quest has ended. Look at all we did!", "Esta misión terminó. ¡Mira todo lo que hicimos!");
  const n = leftTo(goal, step);
  return S(`${n} more to bring ${PARTS[step].next[0]}.`, `${n} más para traer ${PARTS[step].next[1]}.`);
}
