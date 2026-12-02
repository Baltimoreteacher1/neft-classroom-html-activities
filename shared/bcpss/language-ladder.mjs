// Language Ladder: the same language move (e.g. "Explain Cause & Effect") taught in every grade, K-8.
//
// Every BCPSS unit carries one language blueprint (`blueprint_id`). Units that share a blueprint teach the
// same move at different heights, so the unit one grade below is the natural step down for a student who
// needs a simpler version, and the unit one grade above is the step up. Nothing here is authored twice:
// the ladder is derived from the connection rows that already exist for all 162 units.
//
// Pure and dependency-free: runs in the Pages Function, in the browser and in Node tests.

export const GRADE_ORDER = Object.freeze(["K", "1", "2", "3", "4", "5", "6", "7", "8"]);

const gradeIndex = (g) => GRADE_ORDER.indexOf(String(g));
export const gradeLabel = (g) => (String(g) === "K" ? "Kindergarten" : `Grade ${g}`);

function rungOf(unit, connection, here) {
  return {
    unit_id: unit.id,
    grade: String(unit.grade),
    grade_label: gradeLabel(unit.grade),
    subject: unit.subject,
    unit_number: unit.unit_number,
    title: unit.unit_title,
    question: unit.essential_question || "",
    frame: connection.unit_example_frame || "",
    here: Boolean(here),
  };
}

/** The nearest rung in `direction` (-1 down, +1 up): same subject first, then any subject. */
function neighbour(rungs, me, direction) {
  const mine = gradeIndex(me.grade);
  const candidates = rungs.filter((r) => (gradeIndex(r.grade) - mine) * direction > 0);
  if (!candidates.length) return null;
  const nearest = (list) =>
    list.reduce((best, r) => {
      const d = Math.abs(gradeIndex(r.grade) - mine);
      const bd = best ? Math.abs(gradeIndex(best.grade) - mine) : Infinity;
      return d < bd ? r : best;
    }, null);
  const sameSubject = candidates.filter((r) => r.subject === me.subject);
  const pick = nearest(sameSubject);
  if (pick) return { ...pick, same_subject: true };
  const any = nearest(candidates);
  return any ? { ...any, same_subject: false } : null;
}

/**
 * Build the ladder for one unit.
 * @param {{units: object[], connections: object[], blueprints: object[]}} data seed arrays
 * @param {string} unitId
 * @returns {object|null} null when the unit or its blueprint is unknown
 */
export function buildLadder({ units, connections, blueprints }, unitId) {
  const unitById = new Map(units.map((u) => [u.id, u]));
  const connOf = new Map(connections.map((c) => [c.unit_id, c]));
  const unit = unitById.get(unitId);
  const mine = connOf.get(unitId);
  if (!unit || !mine?.blueprint_id) return null;
  const blueprint = blueprints.find((b) => b.id === mine.blueprint_id);
  if (!blueprint) return null;

  const rungs = connections
    .filter((c) => c.blueprint_id === mine.blueprint_id && unitById.has(c.unit_id))
    .map((c) => rungOf(unitById.get(c.unit_id), c, c.unit_id === unitId))
    .sort(
      (a, b) =>
        gradeIndex(a.grade) - gradeIndex(b.grade) ||
        a.subject.localeCompare(b.subject) ||
        a.unit_number - b.unit_number,
    );
  const me = rungs.find((r) => r.here);

  const sc = blueprint.scaffolds_json || {};
  const tier = (key) => ({
    frames: sc[key]?.sentence_frames || [],
    words: sc[key]?.word_bank || [],
    teacher_move: sc[key]?.teacher_move || "",
  });

  return {
    unit_id: unitId,
    move: {
      id: blueprint.id,
      name: blueprint.move_name,
      klu: blueprint.wida_klu,
      syntax_pattern: blueprint.syntax_pattern,
    },
    grades_covered: [...new Set(rungs.map((r) => r.grade))].sort(
      (a, b) => gradeIndex(a) - gradeIndex(b),
    ),
    rungs,
    down: neighbour(rungs, me, -1),
    up: neighbour(rungs, me, 1),
    tiers: { l1_2: tier("level_1_2"), l3_4: tier("level_3_4"), l5_6: tier("level_5_6") },
  };
}
