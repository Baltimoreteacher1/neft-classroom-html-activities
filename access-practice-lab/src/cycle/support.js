// Adaptive scaffold and independence engine. Pure and small on purpose: every rule can be read here, shown to a
// teacher with the evidence behind it, and undone by the learner or the teacher.
//
// What it will not do:
//  * fade help after one success (two successes on different tasks at the same level are required);
//  * treat a request for help as a mistake;
//  * touch access supports (read-aloud, Spanish, text size, reduced motion, visual model);
//  * guess a WIDA level, or call anything a mastery score.
// The one-step ladder and the "ask for more help" move are the lab's own (scaffold/fading.js).
import { needMoreHelp } from "../scaffold/fading.js";
import { ACCESS_SUPPORTS, LEVELS, LEVEL_COPY } from "./model.js";

export const NEEDED = 2; // successes (or misses) at one level before the suggestion moves

const T = (en, es) => ({ en, es });
const rank = (level) => LEVELS.indexOf(level);
const moreHelp = (level) => LEVELS[Math.max(0, rank(level) - 1)];
const lessHelp = (level) => LEVELS[Math.min(LEVELS.length - 1, rank(level) + 1)];

/**
 * Observations are one per task: the latest attempt of that task counts, so revising a draft three times is
 * one observation. `success` means the content and the reasoning were both shown.
 */
export function observations(events = []) {
  const byTask = new Map();
  for (const e of events) {
    if (!["attempt", "revision"].includes(e.kind) || !e.task) continue;
    const prior = byTask.get(e.task);
    byTask.delete(e.task);
    byTask.set(e.task, {
      id: e.id,
      task: e.task,
      t: e.t,
      level: e.level,
      success: Boolean(e.contentOk && e.reasoningOk),
      helped: Boolean(e.helped || prior?.helped),
      // Success reached only after feedback is a success with feedback, not a first-try success.
      afterFeedback: e.kind === "revision",
      misconception: e.misconception || null,
    });
  }
  return [...byTask.values()];
}

/**
 * The suggested language-support level for the next task, with its reason and the observations behind it.
 * @param {ReturnType<typeof observations>} obs
 * @param {{ pin?: string, start?: string }} teacher
 */
export function recommendLevel(obs = [], teacher = {}) {
  if (teacher.pin && LEVELS.includes(teacher.pin))
    return pack(
      teacher.pin,
      T("A teacher chose this level.", "Tu docente eligió este nivel."),
      [],
      "pinned",
    );
  const start = LEVELS.includes(teacher.start) ? teacher.start : "substantial";
  if (!obs.length)
    return pack(
      start,
      T(
        "No attempts yet. Start here and change it any time.",
        "Todavía no hay intentos. Empieza aquí y cámbialo cuando quieras.",
      ),
      [],
      "start",
    );
  const last = obs.at(-1);
  const level = LEVELS.includes(last.level) ? last.level : start;
  const run = obs.filter((o) => o.level === level).slice(-NEEDED);
  const full = run.length === NEEDED && run.at(-1).id === last.id;
  if (full && run.every((o) => o.success && !o.helped) && rank(level) < LEVELS.length - 1)
    return pack(
      lessHelp(level),
      T(
        `${NEEDED} different tasks went well with "${LEVEL_COPY[level].en}". Try one step with less help.`,
        `${NEEDED} tareas distintas salieron bien con "${LEVEL_COPY[level].es}". Prueba con un poco menos de ayuda.`,
      ),
      run,
      "fade",
    );
  if (full && run.every((o) => !o.success) && rank(level) > 0)
    return pack(
      moreHelp(level),
      T(
        `${NEEDED} tasks were not there yet at this level. A little more help is suggested.`,
        `${NEEDED} tareas todavía no estaban completas en este nivel. Se sugiere un poco más de ayuda.`,
      ),
      run,
      "add",
    );
  if (full && run.every((o) => o.helped) && rank(level) > 0)
    return pack(
      moreHelp(level),
      T(
        "You asked for help on the last two tasks, so we start with it open.",
        "Pediste ayuda en las dos últimas tareas, así que empezamos con ella.",
      ),
      run,
      "add",
    );
  return pack(
    level,
    T(
      "Stay here for one more task. One task is not enough to change the help.",
      "Quédate aquí una tarea más. Una sola tarea no basta para cambiar la ayuda.",
    ),
    [last],
    "stay",
  );
}

function pack(level, why, basis, move) {
  return {
    level,
    why,
    move,
    basedOn: basis.map((o) => ({ task: o.task, id: o.id, success: o.success, helped: o.helped })),
    suggestedOnly: true,
  };
}

/** One step more help, requested by the learner. No penalty is recorded anywhere. */
export function askForHelp(level) {
  const step = { substantial: "full", light: "hint", independent: "none" }[level] || "full";
  const next = needMoreHelp(step);
  if (level === "substantial") return { level, openModel: true };
  return {
    level: next.step === "none" ? "independent" : moreHelp(level),
    openModel: next.openModel,
  };
}

/** Keep every access support the learner turned on. Fading code calls nothing else on them. */
export const keptAccess = (prefs = {}) => ACCESS_SUPPORTS.filter((id) => prefs[id]);

export const OUTCOMES = Object.freeze({
  "independent-success": T("Success on their own", "Logro por su cuenta"),
  "light-success": T("Success with a little help", "Logro con un poco de ayuda"),
  "substantial-success": T("Success with more help", "Logro con más ayuda"),
  emerging: T("Emerging", "En desarrollo"),
  "persistent-misconception": T(
    "The same misconception is still showing",
    "El mismo error de concepto sigue apareciendo",
  ),
  insufficient: T("Not enough evidence yet", "Todavía no hay suficiente evidencia"),
});

/** One plain description of where the evidence stands. Never a label for the learner. */
export function classifyOutcome(obs = []) {
  const last = obs.at(-1);
  if (!last) return { id: "insufficient", misconception: null };
  const repeats = last.misconception
    ? obs.filter((o) => o.misconception === last.misconception).length
    : 0;
  if (repeats >= NEEDED)
    return { id: "persistent-misconception", misconception: last.misconception };
  if (last.success) {
    const independent = last.level === "independent" && !last.helped && !last.afterFeedback;
    const id = independent
      ? "independent-success"
      : last.level === "substantial"
        ? "substantial-success"
        : "light-success";
    return { id, misconception: null };
  }
  return {
    id: obs.length >= NEEDED ? "emerging" : "insufficient",
    misconception: last.misconception,
  };
}
