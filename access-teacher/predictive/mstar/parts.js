// Language readiness by test part. For each part of the test (for example Content, Reasoning, Modeling in math;
// Reading, Writing in ELA) this shows how much of the language those tasks usually need that the student's reported
// WIDA levels already cover.
//
// The arithmetic is one line and the teacher can check it by hand: for each demand, take the LOWEST reported WIDA
// level among the domains it loads, divide by the level the demand usually needs (demands.js), and cap at 100%.
// The part is the plain average over its demands. A demand with no WIDA level on file is left out, and a part with
// none shows no percentage at all.
//
// This is a planning aid for where to teach language, never a chance of passing and never a score: MSDE has not
// published MSTAR cut scores and no MSTAR results exist yet, so nothing here can be calibrated to either.
export const PART_LABELS = Object.freeze({
  content: "Content",
  reasoning: "Reasoning",
  modeling: "Modeling",
  reading: "Reading",
  writing: "Writing",
});
const ORDER = ["content", "reasoning", "modeling", "reading", "writing"];

/** One demand's coverage, 0 to 1, or null when no WIDA level is on file for the domains it loads. */
export function demandCoverage(row) {
  if (!row || row.status === "unknown" || row.low == null) return null;
  const need = row.demand.needs.level;
  return need > 0 ? Math.min(1, Math.max(0, row.low / need)) : 1;
}

/** Parts for one student's readiness object (evidence.js readiness()). */
export function readinessByPart(readiness) {
  const rows = readiness?.demands || [];
  return ORDER.map((id) => {
    const mine = rows.filter((r) => r.demand.blueprint === id);
    if (!mine.length) return null;
    const known = mine.map((r) => ({ r, c: demandCoverage(r) })).filter((x) => x.c != null);
    const pct = known.length ? Math.round((100 * known.reduce((a, x) => a + x.c, 0)) / known.length) : null;
    return {
      id,
      label: PART_LABELS[id],
      pct,
      detail: known.map(({ r, c }) => ({ label: r.demand.label, low: r.low, need: r.demand.needs.level, pct: Math.round(100 * c) })),
    };
  }).filter(Boolean);
}

/** The same parts for a whole class: the average of the students who have a percentage for that part. */
export function classReadinessByPart(readinessList) {
  const per = readinessList.map(readinessByPart);
  const ids = ORDER.filter((id) => per.some((p) => p.some((x) => x.id === id)));
  return ids.map((id) => {
    const vals = per.map((p) => p.find((x) => x.id === id)?.pct).filter((v) => v != null);
    return {
      id,
      label: PART_LABELS[id],
      pct: vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : null,
      detail: [],
      n: vals.length,
    };
  });
}

/** Plain-word band so the meaning never depends on colour or on reading a bar. A simple guide, not a standard. */
export const bandFor = (pct) =>
  pct == null ? "No WIDA data" : pct >= 85 ? "Language ready" : pct >= 65 ? "Some support" : "Needs language support";

/** One sentence naming the part that needs the most language support, or null when no part has a percentage. */
export function takeaway(parts) {
  const known = parts.filter((p) => p.pct != null);
  if (!known.length) return null;
  const low = known.reduce((a, b) => (b.pct < a.pct ? b : a));
  return low.pct >= 85
    ? "Language looks ready for every part. Keep grade-level work and check a transfer task."
    : `Most language support is needed in ${low.label} (${low.pct}%).`;
}

/** Plain lines for print, copy and CSV: "Reasoning: 78% (Some support)". */
export const partLines = (parts) => (parts || []).map((p) => `${p.label}: ${p.pct == null ? "no WIDA data" : `${p.pct}% (${bandFor(p.pct)})`}`);

export const PARTS_NOTE =
  "Language readiness is how much of the language each part usually needs that WIDA levels already cover. Bands: 85% and up language ready, 65 to 84% some support, below 65% needs language support (a simple guide, not a standard). It is not a chance of passing or a score: Maryland has not published MSTAR cut scores and no MSTAR results exist yet.";
