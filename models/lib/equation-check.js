// Equation checks that need no parser (models/lib/equation-check.js). The student page validates a link with
// these alone; the builder adds the engine parser on top (equation-model.js).
import { eqText, solutionLength } from "../../algebra-balance-scale/balance-model.js";
import * as R from "../../algebra-balance-scale/rational.js";

export const MSG = {
  noEquals: {
    en: "Write an equation with one equals sign, like 3x + 4 = 19.",
    es: "Escribe una ecuación con un signo igual, como 3x + 4 = 19.",
  },
  inequality: {
    en: "This tool solves equations. Use = instead of < or >.",
    es: "Esta herramienta resuelve ecuaciones. Usa = en lugar de < o >.",
  },
  noVariable: {
    en: "Add one letter for the unknown, like x.",
    es: "Agrega una letra para el valor desconocido, como x.",
  },
  oneVariable: {
    en: "Use only one letter for the unknown.",
    es: "Usa solo una letra para el valor desconocido.",
  },
  linear: {
    en: "Use the letter only to the first power (no x² and no x times x).",
    es: "Usa la letra solo a la primera potencia (sin x² ni x por x).",
  },
  tooBig: {
    en: "Keep numbers up to 9999 and fractions with denominators up to 99.",
    es: "Usa números hasta 9999 y fracciones con denominador hasta 99.",
  },
  noSolution: {
    en: "The letter cancels out, so there is no single answer. Try another equation.",
    es: "La letra se cancela, así que no hay una sola respuesta. Prueba otra ecuación.",
  },
  solved: {
    en: "This is already solved. Try something like 2x + 5 = 17.",
    es: "Ya está resuelta. Prueba algo como 2x + 5 = 17.",
  },
  steps: {
    en: "This needs more than two steps. Use a one- or two-step equation, like 4x − 3 = 21.",
    es: "Necesita más de dos pasos. Usa una ecuación de uno o dos pasos, como 4x − 3 = 21.",
  },
};

export const fail = (key) => ({ ok: false, code: key, message: MSG[key] });


/**
 * Validates Balance Builder sides directly (used again when a student link is opened, so the student page needs
 * no parser). Returns the same shape as parseEquation.
 */
export function checkEquation(eq, v) {
  const net = R.sub(eq.l.a, eq.r.a);
  if (R.isZero(net)) return fail("noSolution");
  const steps = solutionLength(eq);
  if (steps === 0) return fail("solved");
  if (!Number.isFinite(steps) || steps > 2) return fail("steps");
  const solution = R.div(R.sub(eq.r.b, eq.l.b), net);
  return { ok: true, eq, v, steps, solution, text: eqText(eq, v) };
}
