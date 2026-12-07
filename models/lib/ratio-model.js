// Ratio model for the Visual Model Builder (models/lib/ratio-model.js). Pure functions, no DOM.
// One ratio a:b with units drives three pictures (ratio table, double number line, tape diagram) and one
// question: "If there are a·k of the first quantity, how many of the second?". The answer is never returned to
// a caller that renders feedback; checkAnswer only says right or which hint comes next.

export const VIEWS = ["table", "dnl", "tape"];
export const LIMITS = { qty: 100, k: 10, unit: 24, tapeParts: 12 };
const UNIT_RE = /^[\p{L}\p{N}][\p{L}\p{N} .,'()/-]*$/u;

const gcd = (x, y) => (y === 0 ? x : gcd(y, x % y));

/** a:b in lowest terms, plus the common factor. */
export function simplify(a, b) {
  const g = gcd(a, b);
  return { a: a / g, b: b / g, g };
}

const isWhole = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;

const MSG = {
  qty: { en: "Use a whole number from 1 to 100.", es: "Usa un número entero del 1 al 100." },
  unit: {
    en: "Name the unit with letters or numbers (up to 24 characters).",
    es: "Escribe la unidad con letras o números (hasta 24 caracteres).",
  },
  sameUnit: {
    en: "Give the two quantities different names.",
    es: "Usa nombres distintos para las dos cantidades.",
  },
  view: { en: "Choose a picture.", es: "Elige un dibujo." },
  k: { en: "Use a whole number from 2 to 10.", es: "Usa un número entero del 2 al 10." },
  tape: {
    en: "In lowest terms this ratio has more than 12 parts on a side. Choose the table or the double number line.",
    es: "En su forma más simple esta razón tiene más de 12 partes. Elige la tabla o la recta numérica doble.",
  },
};

/**
 * Validates a ratio config. Input: { a, au, b, bu, view, k } (numbers may arrive as strings from a form).
 * Returns { ok: true, config } with a clean config, or { ok: false, field, message: {en, es} }.
 */
export function validateRatio(input = {}) {
  const a = Number(input.a);
  const b = Number(input.b);
  const k = Number(input.k ?? 4);
  const au = String(input.au ?? "")
    .trim()
    .replace(/\s+/g, " ");
  const bu = String(input.bu ?? "")
    .trim()
    .replace(/\s+/g, " ");
  const view = String(input.view ?? "table");
  const fail = (field, key) => ({ ok: false, field, message: MSG[key] });
  if (!isWhole(a, 1, LIMITS.qty)) return fail("a", "qty");
  if (!isWhole(b, 1, LIMITS.qty)) return fail("b", "qty");
  if (!au || au.length > LIMITS.unit || !UNIT_RE.test(au)) return fail("au", "unit");
  if (!bu || bu.length > LIMITS.unit || !UNIT_RE.test(bu)) return fail("bu", "unit");
  if (au.toLowerCase() === bu.toLowerCase()) return fail("bu", "sameUnit");
  if (!VIEWS.includes(view)) return fail("view", "view");
  if (!isWhole(k, 2, LIMITS.k)) return fail("k", "k");
  const s = simplify(a, b);
  if (view === "tape" && Math.max(s.a, s.b) > LIMITS.tapeParts) return fail("view", "tape");
  return { ok: true, config: { a, au, b, bu, view, k } };
}

/** Rows of the ratio table: multiples 1, 2, 3 and the question row k (b hidden there). */
export function tableRows(cfg) {
  const ms = [...new Set([1, 2, 3, cfg.k])].sort((x, y) => x - y);
  return ms.map((m) => ({ m, a: cfg.a * m, b: cfg.b * m, ask: m === cfg.k }));
}

/** Tick multiples for the double number line: 0 up to max(k, 4). */
export function lineMultiples(cfg) {
  const top = Math.max(cfg.k, 4);
  return Array.from({ length: top + 1 }, (_, m) => m);
}

/** Tape diagram: parts per bar in lowest terms and what one part is worth at the question's scale. */
export function tapeParts(cfg) {
  const s = simplify(cfg.a, cfg.b);
  return { pa: s.a, pb: s.b, partA: cfg.a / s.a, partB: cfg.b / s.b };
}

/** The question asked under every picture. */
export const question = (cfg) => ({ given: cfg.a * cfg.k, unknownUnit: cfg.bu, givenUnit: cfg.au });

/** Reads a typed number ("12", "12.5", " 12 "). Returns a finite number or null. */
export function readNumber(text) {
  const s = String(text ?? "")
    .trim()
    .replace(",", ".");
  if (!/^-?\d{1,6}(\.\d{1,4})?$/.test(s)) return null;
  return Number(s);
}

/**
 * Checks a typed answer. Never returns the expected value.
 * { ok: true } or { ok: false, reason: "unreadable" | "added" | "wrong" }.
 * "added" names the additive misconception (adding the same amount instead of multiplying).
 */
export function checkAnswer(cfg, typed) {
  const n = readNumber(typed);
  if (n === null) return { ok: false, reason: "unreadable" };
  if (n === cfg.b * cfg.k) return { ok: true };
  if (n === cfg.b + (cfg.a * cfg.k - cfg.a)) return { ok: false, reason: "added" };
  return { ok: false, reason: "wrong" };
}
