// Scale-score to proficiency-level tables. WIDA converts scale scores to proficiency levels with grade-specific
// cut scores. WIDA set new cuts at its July 2026 standard setting and says it implements them in spring 2027,
// but had not published the cut values or tables as of 2026-12-01 (see source-registry.js). So this module holds
// NO official table. It defines the shape a verified table must have, validates it, and applies it, so a table
// can be added the day WIDA publishes one, from one place, with its source and verification date. Until then
// `levelFromScale` answers "unavailable" and the studio keeps using levels exactly as the score report printed
// them. Tests use a clearly labeled fabricated table; it is never registered here.

export const CUT_TABLES_VERSION = "2026-12-01.1";

/** Verified official tables, keyed by level version ("2016-cuts", "2026-cuts"). Empty by design. */
export const OFFICIAL_CUT_TABLES = Object.freeze({});

export const CUT_STATUS = Object.freeze({
  "2016-cuts": {
    available: false,
    reason:
      "The 2016 cut tables are not loaded in the studio. Levels from these years are kept as the score report printed them.",
  },
  "2026-cuts": {
    available: false,
    reason:
      "WIDA had not published the 2026 cut scores or lookup tables when this was last checked (2026-12-01). Levels on 2026-27 reports are kept as printed; the studio does not convert scale scores to levels.",
  },
  "model-levels": {
    available: false,
    reason: "MODEL levels are kept as the MODEL report printed them.",
  },
});

const DOMAINS_AND_COMPOSITES = [
  "Listening",
  "Speaking",
  "Reading",
  "Writing",
  "Oral",
  "Literacy",
  "Comprehension",
  "Overall",
];

/**
 * Shape: { id, levelVersion, scaleVersion, source, verifiedOn, rounding: "truncate"|"round",
 *          cuts: { [grade]: { [key]: [c1, c2, c3, c4, c5] } } }
 * where c1..c5 are the scale scores at which proficiency level 2, 3, 4, 5, 6 begin (level 1 starts below c1),
 * strictly increasing. `rounding` is how the table's publisher turns the within-level position into one
 * decimal; it must be stated, never assumed.
 */
export function validateCutTable(table) {
  const problems = [];
  if (!table || typeof table !== "object") return ["not an object"];
  for (const k of ["id", "levelVersion", "scaleVersion", "source", "verifiedOn"])
    if (!table[k]) problems.push(`missing ${k}`);
  if (!["truncate", "round"].includes(table.rounding))
    problems.push("rounding must be stated: truncate or round");
  if (!table.cuts || typeof table.cuts !== "object") return [...problems, "missing cuts"];
  for (const [grade, byKey] of Object.entries(table.cuts)) {
    if (!/^(K|[1-9]|1[0-2])$/.test(grade)) problems.push(`grade ${grade} is not K or 1-12`);
    for (const [key, cuts] of Object.entries(byKey)) {
      if (!DOMAINS_AND_COMPOSITES.includes(key)) problems.push(`${grade}/${key}: unknown score`);
      if (!Array.isArray(cuts) || cuts.length !== 5 || cuts.some((c) => !Number.isFinite(c)))
        problems.push(`${grade}/${key}: needs five numeric cuts`);
      else if (cuts.some((c, i) => i && c <= cuts[i - 1]))
        problems.push(`${grade}/${key}: cuts must increase`);
    }
  }
  return problems;
}

/**
 * Proficiency level for a scale score under one table. Returns { status, level?, reason }.
 * Position inside a level is linear between its two cut scores; level 1 and level 6 have no stated outer
 * bound, so scores outside the cut range are reported as the whole level (1.0 / 6.0) only when the table
 * says nothing finer. The result is an illustration of the table, never a replacement for the printed level.
 */
export function levelFromScale(table, grade, key, scale) {
  const problems = validateCutTable(table);
  if (problems.length)
    return { status: "unavailable", reason: `The table is not usable: ${problems[0]}.` };
  const cuts = table.cuts[String(grade)]?.[key];
  if (!cuts)
    return {
      status: "unavailable",
      reason: `The table has no cut scores for grade ${grade}, ${key}.`,
    };
  if (!Number.isFinite(scale))
    return { status: "unavailable", reason: "No scale score to convert." };
  if (scale < cuts[0]) return { status: "ok", level: 1.0, bounded: "below-first-cut" };
  if (scale >= cuts[4]) return { status: "ok", level: 6.0, bounded: "above-last-cut" };
  const i = cuts.findIndex((c, idx) => scale < cuts[idx + 1] && scale >= c);
  const frac = (scale - cuts[i]) / (cuts[i + 1] - cuts[i]);
  const raw = i + 2 + frac;
  const level =
    table.rounding === "truncate" ? Math.floor(raw * 10) / 10 : Math.round(raw * 10) / 10;
  return { status: "ok", level };
}

/** The table for a level version, only if a verified one exists. */
export function cutTableFor(levelVersion) {
  return OFFICIAL_CUT_TABLES[levelVersion] || null;
}

/**
 * Check a record's reported level against the scale score and the matching official table.
 * Without a verified table the answer is "not checked" with the reason, never a guess.
 */
export function checkReportedLevel(record, key) {
  const table = cutTableFor(record.levelVersion);
  const status = CUT_STATUS[record.levelVersion];
  if (!table)
    return {
      checked: false,
      reason: status?.reason || "No verified table for this level version.",
    };
  const s = record.composites?.[key] ?? record.domains?.[key];
  if (!s || s.scale == null || s.level == null)
    return {
      checked: false,
      reason: "Needs both the reported scale score and the reported level.",
    };
  const calc = levelFromScale(table, record.grade, key, s.scale);
  if (calc.status !== "ok") return { checked: false, reason: calc.reason };
  const agrees = Math.abs(calc.level - s.level) < 0.05;
  return { checked: true, agrees, calculated: calc.level, reported: s.level };
}
