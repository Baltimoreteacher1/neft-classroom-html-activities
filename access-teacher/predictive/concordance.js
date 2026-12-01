// MODEL-to-ACCESS concordance. Two WIDA tables are held, each used only for the results it was published for:
//  - the 2026 table ("Using WIDA MODEL scores to predict performance on WIDA ACCESS", released November 2026,
//    eight anchors from PL 1.5 to PL 5.0), applied to MODEL Online results from 2025-26 onward;
//  - the earlier table (WIDA TR-2019-4), applied only to MODEL Online results from before 2025-26.
// The first table's notes follow. WIDA's published table ("Using WIDA MODEL scores to predict performance on
// ACCESS for ELLs", WIDA TR-2019-4, released April 2019) relates a MODEL Online Overall Composite SCALE score to
// a predicted ACCESS Overall Composite proficiency-level RANGE, by grade 1-12, at four anchor levels. Values
// below are copied from WIDA's PDF (read 2026-11-17). The table states it was published before ACCESS was
// revised in 2025-26, so the studio applies it only to MODEL Online results from before 2025-26; for later
// results it shows the table for reference and says why no estimate is given. It never extrapolates outside
// the table (WIDA: no reliable predictions below PL 2.0 or above PL 4.5).
import { SCALE_RESET_YEAR, SOURCES } from "./rules.js";

export const CONCORDANCE_VERSION = "2026-12-01.1";
export const NO_PREDICTION =
  "No validated prediction is available for this combination of assessments.";

/** Anchor levels and, per grade, [MODEL Online overall scale score, predicted ACCESS PL range lo, hi]. */
export const ANCHOR_LEVELS = Object.freeze([2.0, 3.0, 4.0, 4.5]);
export const MODEL_ACCESS_TABLE = Object.freeze({
  1: [
    [233, 1.8, 2.3],
    [267, 2.8, 3.1],
    [323, 3.7, 4.3],
    [343, 4.0, 4.9],
  ],
  2: [
    [235, 1.9, 2.2],
    [281, 2.8, 3.1],
    [336, 3.8, 4.1],
    [347, 4.0, 4.5],
  ],
  3: [
    [240, 1.9, 2.3],
    [286, 2.8, 3.1],
    [340, 3.9, 4.0],
    [363, 4.3, 4.7],
  ],
  4: [
    [255, 1.9, 2.3],
    [292, 2.8, 3.1],
    [345, 3.9, 4.0],
    [365, 4.3, 4.6],
  ],
  5: [
    [254, 1.9, 2.2],
    [296, 2.8, 3.1],
    [352, 3.9, 4.0],
    [374, 4.3, 4.6],
  ],
  6: [
    [282, 1.9, 2.2],
    [319, 2.8, 3.0],
    [366, 3.9, 4.1],
    [385, 4.3, 4.6],
  ],
  7: [
    [288, 1.9, 2.1],
    [328, 2.9, 3.0],
    [376, 3.9, 4.0],
    [397, 4.3, 4.6],
  ],
  8: [
    [303, 1.9, 2.1],
    [338, 2.9, 3.0],
    [381, 3.9, 4.0],
    [399, 4.4, 4.6],
  ],
  9: [
    [299, 1.9, 2.0],
    [338, 2.9, 3.0],
    [385, 3.9, 4.0],
    [405, 4.3, 4.6],
  ],
  10: [
    [305, 1.9, 2.1],
    [347, 2.8, 3.0],
    [399, 3.9, 4.1],
    [421, 4.3, 4.6],
  ],
  11: [
    [305, 1.9, 2.2],
    [346, 2.8, 3.1],
    [399, 3.9, 4.1],
    [420, 4.3, 4.6],
  ],
  12: [
    [330, 2.0, 2.7],
    [357, 2.7, 3.1],
    [413, 3.8, 4.1],
    [427, 4.0, 4.5],
  ],
});

/**
 * WIDA's 2026 table, copied from the PDF (read 2026-12-01): per grade, [MODEL Online Overall scale score,
 * predicted ACCESS Overall PL low, high] at PL 1.5, 2.0 ... 5.0. Overall composite only: WIDA gives no
 * domain-level table, and none may be inferred from this one.
 */
export const ANCHOR_LEVELS_2026 = Object.freeze([1.5, 2.0, 2.5, 3.0, 3.5, 4.0, 4.5, 5.0]);
export const MODEL_ACCESS_TABLE_2026 = Object.freeze({
  1: [
    [158, 1.4, 1.5],
    [210, 1.9, 2.1],
    [235, 2.4, 2.6],
    [261, 2.9, 3.0],
    [285, 3.4, 3.5],
    [310, 3.9, 4.0],
    [326, 4.4, 4.5],
    [342, 4.9, 5.0],
  ],
  2: [
    [191, 1.4, 1.5],
    [256, 1.9, 2.1],
    [275, 2.4, 2.6],
    [294, 2.9, 3.0],
    [318, 3.4, 3.5],
    [343, 3.9, 4.0],
    [364, 4.4, 4.5],
    [386, 4.9, 5.0],
  ],
  3: [
    [195, 1.4, 1.5],
    [265, 1.9, 2.1],
    [287, 2.4, 2.5],
    [308, 2.9, 3.0],
    [330, 3.4, 3.5],
    [351, 3.9, 4.0],
    [371, 4.4, 4.5],
    [392, 4.9, 5.0],
  ],
  4: [
    [211, 1.4, 1.5],
    [280, 1.9, 2.0],
    [300, 2.4, 2.5],
    [321, 2.9, 3.0],
    [345, 3.4, 3.5],
    [369, 3.9, 4.0],
    [391, 4.4, 4.5],
    [414, 4.9, 5.0],
  ],
  5: [
    [215, 1.4, 1.5],
    [286, 1.9, 2.0],
    [307, 2.4, 2.5],
    [327, 2.9, 3.0],
    [350, 3.4, 3.5],
    [374, 3.9, 4.0],
    [397, 4.4, 4.5],
    [420, 4.9, 5.0],
  ],
  6: [
    [230, 1.4, 1.5],
    [298, 1.9, 2.0],
    [322, 2.4, 2.5],
    [347, 2.9, 3.0],
    [369, 3.4, 3.5],
    [391, 3.9, 4.0],
    [416, 4.4, 4.5],
    [442, 4.9, 5.0],
  ],
  7: [
    [233, 1.4, 1.5],
    [304, 1.9, 2.0],
    [330, 2.4, 2.5],
    [355, 2.9, 3.0],
    [376, 3.4, 3.5],
    [397, 3.9, 4.0],
    [421, 4.4, 4.5],
    [446, 4.9, 5.1],
  ],
  8: [
    [236, 1.4, 1.5],
    [311, 1.9, 2.0],
    [337, 2.4, 2.5],
    [361, 2.9, 3.0],
    [383, 3.4, 3.5],
    [403, 3.9, 4.0],
    [427, 4.4, 4.5],
    [449, 4.9, 5.1],
  ],
  9: [
    [255, 1.4, 1.5],
    [331, 1.9, 2.0],
    [352, 2.4, 2.5],
    [374, 2.9, 3.0],
    [394, 3.4, 3.5],
    [415, 3.9, 4.0],
    [434, 4.4, 4.6],
    [452, 4.9, 5.0],
  ],
  10: [
    [258, 1.4, 1.5],
    [335, 1.9, 2.0],
    [358, 2.4, 2.5],
    [379, 2.9, 3.0],
    [400, 3.4, 3.5],
    [420, 3.9, 4.0],
    [439, 4.4, 4.5],
    [459, 4.9, 5.1],
  ],
  11: [
    [260, 1.4, 1.5],
    [341, 1.9, 2.0],
    [362, 2.4, 2.5],
    [383, 2.9, 3.0],
    [403, 3.4, 3.5],
    [422, 3.9, 4.0],
    [442, 4.4, 4.5],
    [461, 4.9, 5.1],
  ],
  12: [
    [263, 1.4, 1.5],
    [349, 1.9, 2.0],
    [367, 2.4, 2.5],
    [386, 2.9, 3.0],
    [405, 3.4, 3.5],
    [425, 3.9, 4.0],
    [445, 4.4, 4.6],
    [464, 4.9, 5.1],
  ],
});

export const CONCORDANCES = Object.freeze([
  {
    id: "wida-2026-model-online-overall",
    model: ["MODEL_ONLINE"],
    access: "WIDA ACCESS, Overall Composite proficiency level (2026 table)",
    grades: "1-12",
    scoreType:
      "MODEL Online Overall Composite scale score → ACCESS Overall Composite proficiency level range",
    validFor: `MODEL Online results from ${SCALE_RESET_YEAR} onward`,
    fromYear: SCALE_RESET_YEAR,
    table: MODEL_ACCESS_TABLE_2026,
    anchors: ANCHOR_LEVELS_2026,
    source: SOURCES.concordance,
    pdf: "https://wida.wisc.edu/sites/default/files/resource/MODEL-ACCESS-Concordance-Table.pdf",
    research:
      "WIDA, Using WIDA MODEL scores to predict performance on WIDA ACCESS (released November 2026); the supporting report is cited as in preparation (2027)",
    tableLoaded: true,
    verifiedOn: "2026-12-01",
    caveats: [
      "Predictions assume MODEL and ACCESS are taken on the same day; the longer the gap between tests, the less reliable the estimate.",
      "Overall Composite only. WIDA gives no table for single domains, so none is estimated here.",
      "A range is shown because every prediction includes error; MODEL is also a much shorter test than ACCESS and local staff score its Speaking and Writing.",
      "The flyer does not say which ACCESS cut scores its predicted levels use, and its supporting report is not yet published, so the study sample is not documented. Treat the range as a planning estimate and check it against the student's official score report.",
      "The table lists scores from PL 1.5 to PL 5.0; nothing is estimated outside it.",
    ],
  },
  {
    id: "wida-tr-2019-4-model-online-overall",
    model: ["MODEL_ONLINE"],
    access: `ACCESS for ELLs before the ${SCALE_RESET_YEAR} revision (2016 cut scores)`,
    grades: "1-12",
    scoreType:
      "MODEL Online Overall Composite scale score → ACCESS Overall Composite proficiency level",
    validFor: `MODEL Online results from before ${SCALE_RESET_YEAR}`,
    fromYear: null,
    table: MODEL_ACCESS_TABLE,
    anchors: ANCHOR_LEVELS,
    source: SOURCES.concordance,
    pdf: "https://wida.wisc.edu/sites/default/files/resource/MODEL-ACCESS-Concordance-Table.pdf",
    superseded: "WIDA's current PDF at this address now shows the 2026 table; these values come from the 2019 report.",
    research: "WIDA TR-2019-4 (Wisconsin Center for Education Research, 2019)",
    tableLoaded: true,
    verifiedOn: "2026-11-17",
    caveats: [
      "Predictions assume MODEL and ACCESS are taken on the same day; the longer the gap between tests, the less reliable the estimate.",
      "WIDA's data give no reliable predictions below proficiency level 2.0 or above 4.5.",
      "A range is shown because every prediction includes error; it is not an exact score.",
    ],
  },
]);

const range = (lo, hi) => ({ lo, hi });

/** Estimate from the table for one grade and scale score (pure; no version checks). */
export function lookupConcordance(grade, scale, table = MODEL_ACCESS_TABLE) {
  const rows = table[grade];
  if (!rows || !Number.isFinite(scale)) return null;
  if (scale < rows[0][0]) return { kind: "below", range: null, anchors: [rows[0]] };
  if (scale > rows.at(-1)[0]) return { kind: "above", range: null, anchors: [rows.at(-1)] };
  const exact = rows.find((r) => r[0] === scale);
  if (exact) return { kind: "exact", range: range(exact[1], exact[2]), anchors: [exact] };
  const i = rows.findIndex((r) => r[0] > scale);
  const a = rows[i - 1];
  const b = rows[i];
  // WIDA: between two listed scores, the likely level is somewhere between the two predicted ranges.
  return { kind: "between", range: range(a[1], b[2]), anchors: [a, b] };
}

/**
 * What the studio can say about predicting ACCESS from one MODEL record. Returns
 * { status: "available" | "unavailable", reason, estimate?, entry, source }.
 */
export const concordanceEntryFor = (academicYear) =>
  CONCORDANCES.find((c) => c.fromYear == null || academicYear >= c.fromYear) || CONCORDANCES.at(-1);

export function concordanceFor(model) {
  const entry = concordanceEntryFor(model?.academicYear ?? SCALE_RESET_YEAR);
  const no = (reason) => ({
    status: "unavailable",
    reason: `${NO_PREDICTION} ${reason}`.trim(),
    entry,
    source: entry.source,
  });
  if (!model || !String(model.assessmentType || "").startsWith("MODEL"))
    return no("Choose a MODEL Online result.");
  if (model.assessmentType !== "MODEL_ONLINE")
    return no(
      "WIDA's table is for MODEL Online only; it does not cover MODEL Paper or Kindergarten MODEL.",
    );
  const grade = Number(model.grade);
  if (!(Number.isInteger(grade) && grade >= 1 && grade <= 12))
    return no("Add the student's grade (1-12) to this MODEL result.");
  const scale = model.composites?.Overall?.scale;
  if (scale == null)
    return no(
      "Add the MODEL Online Overall Composite scale score; the table is built on scale scores, not levels.",
    );
  const est = lookupConcordance(grade, scale, entry.table);
  if (est.kind === "below")
    return no(
      `A grade ${grade} score of ${scale} is below the table (it starts at level ${entry.anchors[0].toFixed(1)}), where WIDA reports no reliable prediction.`,
    );
  if (est.kind === "above")
    return no(
      `A grade ${grade} score of ${scale} is above the table (it ends at level ${entry.anchors.at(-1).toFixed(1)}), where WIDA reports no reliable prediction.`,
    );
  return {
    status: "available",
    reason: `WIDA's concordance table predicts an ACCESS Overall proficiency level of about ${est.range.lo.toFixed(1)} to ${est.range.hi.toFixed(1)} for a grade ${grade} MODEL Online Overall scale score of ${scale}.`,
    estimate: { grade, scale, ...est },
    entry,
    source: entry.source,
  };
}
