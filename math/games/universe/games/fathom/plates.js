// Fathom — what is engraved on the equipment. Using a plate is the student's work.

import { factor, PLATES, show, sym, UNITS, val } from "./math.js";

/** "1 ft = 12 in", "1 km ≈ 0.6 mi", "1 L = 1,000 mL". */
export function plateLine(from, to, lang = "en") {
  const p = PLATES[`${from}-${to}`];
  if (p) return `1 ${sym(from, lang)} ≈ ${show(p.plate[1], lang)} ${sym(to, lang)}`;
  // Always written the friendly way round: one of the bigger unit.
  const [big, small] = val(factor(from, to)) >= 1 ? [from, to] : [to, from];
  return `1 ${sym(big, lang)} = ${show(factor(big, small), lang)} ${sym(small, lang)}`;
}

/** The facts a chain dive has on its board: one plate per link in the tray. */
export const boardLines = (plates, lang) => plates.map(([a, b]) => plateLine(a, b, lang));

export { UNITS };
