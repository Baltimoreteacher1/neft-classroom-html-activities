// Student-facing wording for algebra checks. English and neutral Latin American Spanish only.
// Student register: "tú" (la tuya, tu línea). No scores, no "wrong": only what the numbers show.
import { format } from "./rational.js";

const ROLES = {
  check: { en: ["yours", "the target"], es: ["la tuya", "la meta"] },
  step: { en: ["the line above", "this line"], es: ["la línea de arriba", "esta línea"] },
};

const UNREADABLE = {
  empty: { en: "Type something and I'll check it.", es: "Escribe algo y lo reviso." },
  char: {
    en: "I found a symbol I can't read. Use numbers, letters, + − × ÷ and parentheses.",
    es: "Encontré un símbolo que no puedo leer. Usa números, letras, + − × ÷ y paréntesis.",
  },
  syntax: {
    en: "I couldn't read that. Check the parentheses and the signs.",
    es: "No pude leerlo. Revisa los paréntesis y los signos.",
  },
  end: {
    en: "It looks like something is missing at the end.",
    es: "Parece que falta algo al final.",
  },
  implicit: {
    en: "Two numbers in a row. Put + or × between them.",
    es: "Hay dos números seguidos. Pon + o × entre ellos.",
  },
  numberAfter: {
    en: "Write the number before the letter: 3x, not x3.",
    es: "Escribe el número antes de la letra: 3x, no x3.",
  },
  exponent: {
    en: "Exponents here are whole numbers from 0 to 12.",
    es: "Aquí los exponentes son números enteros de 0 a 12.",
  },
  relation: { en: "Use just one =, <, or > on a line.", es: "Usa solo un =, < o > en cada línea." },
  mixed: {
    en: "One line is an expression and the other is an equation, so I can't compare them.",
    es: "Una línea es una expresión y la otra es una ecuación, así que no puedo compararlas.",
  },
};

export const unreadableMessage = (code, lang) => (UNREADABLE[code] ?? UNREADABLE.syntax)[lang];

const fmt = (r, mark) => format(r, { decimalMark: mark });

export function pointText(point, mark = ".") {
  return Object.keys(point)
    .sort()
    .map((v) => `${v} = ${fmt(point[v], mark)}`)
    .join(", ");
}

const relText = (rv, op, mark) =>
  `${fmt(rv.l, mark)} ${op === "<=" ? "≤" : op === ">=" ? "≥" : op} ${fmt(rv.r, mark)}`;

/**
 * result: { kind: "expr"|"relation", equal, proof, point, a, b, op?, tested? }
 * role: "check" (yours vs target) or "step" (line above vs this line)
 */
export function describe(result, { lang = "en", role = "check", decimalMark = "." } = {}) {
  const [A, B] = ROLES[role][lang];
  const en = lang === "en";
  if (result.equal === null) {
    return en
      ? "I can't tell if these match yet. Try testing one number in each."
      : "Todavía no puedo saber si coinciden. Prueba un número en cada una.";
  }
  if (result.equal) {
    if (result.kind === "relation")
      return en
        ? "These have the same solutions, so the step keeps the meaning."
        : "Tienen las mismas soluciones, así que el paso conserva el significado.";
    return result.proof === "symbolic"
      ? en
        ? "These match: they are equivalent for every value."
        : "Coinciden: son equivalentes para cualquier valor."
      : en
        ? `These matched at all ${result.tested} values I tried, so they look equivalent.`
        : `Coincidieron en los ${result.tested} valores que probé, así que parecen equivalentes.`;
  }
  if (!result.point) {
    return en ? "These are not equivalent." : "No son equivalentes.";
  }
  const at = pointText(result.point, decimalMark);
  if (result.kind === "relation") {
    const t = (rv) => (rv.holds ? (en ? "true" : "verdadera") : en ? "false" : "falsa");
    const ra = relText(result.a, result.opA, decimalMark);
    const rb = relText(result.b, result.opB, decimalMark);
    return en
      ? `At ${at}, ${A} is ${t(result.a)} (${ra}) but ${B} is ${t(result.b)} (${rb}), so they don't have the same solutions.`
      : `Con ${at}, ${A} es ${t(result.a)} (${ra}) pero ${B} es ${t(result.b)} (${rb}), así que no tienen las mismas soluciones.`;
  }
  // Two plain numbers have no variable to name: "Yours is 0.5 and the target is 0.4", not "At , yours is...".
  const lead = at ? (en ? `At ${at}, ${A} is` : `Con ${at}, ${A} da`) : null;
  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  return en
    ? `${lead ?? cap(`${A} is`)} ${fmt(result.a, decimalMark)} and ${B} is ${fmt(result.b, decimalMark)}, so they're not equivalent.`
    : `${lead ?? cap(`${A} da`)} ${fmt(result.a, decimalMark)} y ${B} da ${fmt(result.b, decimalMark)}, así que no son equivalentes.`;
}
