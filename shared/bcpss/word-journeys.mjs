// Words That Travel: for each vocabulary word in a unit, where students met it before and where it comes back.
//
// The shared term bank already records every unit that teaches each word (`term.units`). Ordering those units
// by grade tells a teacher which words are review (students met them in an earlier grade) and which are new,
// so the new ones get explicit teaching and the known ones get a quick check. Nothing is authored twice.
//
// Pure and dependency-free: runs in the Pages Function, in the browser and in Node tests.

import { GRADE_ORDER, gradeLabel } from "./language-ladder.mjs";

const gradeIndex = (g) => GRADE_ORDER.indexOf(String(g));

function appearance(unit) {
  return {
    unit_id: unit.id,
    grade: String(unit.grade),
    grade_label: gradeLabel(unit.grade),
    subject: unit.subject,
    title: unit.unit_title,
  };
}

/**
 * @param {{terms: object[], units: object[]}} data term bank + unit list
 * @param {string} unitId
 * @returns {object|null} null when the unit is unknown
 */
export function buildWordJourneys({ terms, units }, unitId) {
  const byId = new Map(units.map((u) => [u.id, u]));
  const unit = byId.get(unitId);
  if (!unit) return null;
  const here = gradeIndex(unit.grade);

  const words = terms
    .filter((t) => t.units?.includes(unitId))
    .map((t) => {
      const others = t.units
        .filter((id) => id !== unitId && byId.has(id))
        .map((id) => appearance(byId.get(id)));
      const earlier = others
        .filter((a) => gradeIndex(a.grade) < here)
        .sort((a, b) => gradeIndex(a.grade) - gradeIndex(b.grade));
      const sameGrade = others.filter((a) => gradeIndex(a.grade) === here);
      const later = others
        .filter((a) => gradeIndex(a.grade) > here)
        .sort((a, b) => gradeIndex(a.grade) - gradeIndex(b.grade));
      return {
        id: t.id,
        term: t.term,
        pos: t.pos,
        es: t.glosses?.es?.text || "",
        cognate: t.cognate || "",
        earlier,
        same_grade: sameGrade,
        later,
        first_grade: earlier[0]?.grade_label || null,
        status: earlier.length ? "met" : "new",
      };
    })
    .sort((a, b) => a.term.localeCompare(b.term));

  const met = words.filter((w) => w.status === "met");
  return {
    unit_id: unitId,
    grade: String(unit.grade),
    words,
    counts: { total: words.length, met: met.length, new: words.length - met.length },
  };
}
