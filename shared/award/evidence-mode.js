// Evidence Mode: Quarterly Bilingual Pre/Post Practice Measure, De-Identified Research Export
// (CSV & JSON) with Data Dictionary, and Plain-Language 2025–26 / Spring 2027 ACCESS Explainer.
// HONESTY INVARIANT: Explains practice readiness and test updates; NEVER predicts official ACCESS scores.

export const ACCESS_REDESIGN_EXPLAINER = Object.freeze({
  titleEn: "Understanding the 2025–26 ACCESS Redesign & Spring 2027 Score-Level Updates",
  titleEs:
    "Entendiendo el rediseño de ACCESS 2025–26 y los cambios de puntuación en primavera 2027",
  points: [
    {
      en: "What changed in 2025–26: WIDA updated ACCESS tasks to reflect the 2020 ELD Standards Framework, emphasizing the four Key Language Uses (Narrate, Inform, Explain, Argue) across real school subjects.",
      es: "Qué cambió en 2025–26: WIDA actualizó las tareas de ACCESS para reflejar los Estándares ELD 2020, destacando los cuatro Usos Clave del Lenguaje (Narrar, Informar, Explicar, Argumentar) en materias escolares reales.",
    },
    {
      en: "What changes in Spring 2027: WIDA is completing standard-setting so proficiency level cut scores align with the updated 2020 framework. Because the scale is being recalibrated, comparing raw numbers across years requires care.",
      es: "Qué cambia en primavera 2027: WIDA está completando el ajuste de niveles para alinearlos al marco 2020. Al recalibrarse la escala, comparar números entre años requiere cuidado.",
    },
    {
      en: "What this lab does (and does NOT do): The Language Page builds real academic English habits and tracks your Independence Index during practice. It is NOT an official WIDA test and NEVER predicts official ACCESS scores or placement.",
      es: "Qué hace (y qué NO hace) este laboratorio: The Language Page fortalece el inglés académico real y registra tu Índice de Independencia al practicar. NO es una prueba oficial de WIDA y NUNCA predice puntuaciones ni ubicaciones oficiales.",
    },
  ],
  needs_review: true,
});

export const QUARTERLY_MEASURE_ITEMS = Object.freeze([
  {
    id: "q-listen-1",
    domain: "Listening",
    klu: "Explain",
    standard: "ELD-SC",
    pldLevel: 2,
    promptEn:
      "Listen: 'When water heats up in the sun, it turns into vapor and rises.' What happens first?",
    promptEs: "Escucha el texto en inglés. ¿Qué pasa primero?",
    choices: ["Water heats up in the sun", "Snow falls from the sky", "Ice freezes in a cup"],
    answerIndex: 0,
  },
  {
    id: "q-read-1",
    domain: "Reading",
    klu: "Inform",
    standard: "ELD-SS",
    pldLevel: 3,
    promptEn:
      "Read: 'Community gardens share fresh food and teach neighbors how plants grow.' What is the main idea?",
    promptEs: "Lee la oración en inglés. ¿Cuál es la idea principal?",
    choices: [
      "Community gardens help neighbors share food and learn",
      "Gardens only grow in winter",
      "Neighbors build tall bridges",
    ],
    answerIndex: 0,
  },
  {
    id: "q-speak-1",
    domain: "Speaking",
    klu: "Argue",
    standard: "ELD-SI",
    pldLevel: 3,
    promptEn:
      "State whether you prefer working with a partner or alone, and give one reason using 'because'.",
    promptEs: "Di si prefieres trabajar en pareja o solo y da una razón usando 'because'.",
    rubricMinWords: 8,
  },
  {
    id: "q-write-1",
    domain: "Writing",
    klu: "Narrate",
    standard: "ELD-LA",
    pldLevel: 3,
    promptEn:
      "Write 2 sentences telling what happened first and next during a favorite school activity.",
    promptEs:
      "Escribe 2 oraciones contando qué pasó primero y después en una actividad escolar favorita.",
    rubricMinWords: 10,
  },
]);

export const DATA_DICTIONARY = Object.freeze([
  {
    field: "anon_learner_id",
    type: "string",
    description: "One-way hashed local learner identifier (no names, no emails, no student IDs).",
  },
  { field: "quarter", type: "string", description: "School quarter label (e.g. 2026-Q4)." },
  { field: "phase", type: "string", description: "pre | post | practice." },
  {
    field: "item_id",
    type: "string",
    description: "Unique practice or quarterly measure item identifier.",
  },
  {
    field: "skill_id",
    type: "string",
    description: "WIDA 2020 skill graph node id (e.g. ELD-SC.EXP.S.T2).",
  },
  {
    field: "correct",
    type: "boolean",
    description: "Whether the item met practice criteria (not an official score).",
  },
  {
    field: "scaffold_level",
    type: "integer (1-5)",
    description:
      "Lowest scaffold level active during the attempt (1=none, 5=full Spanish+frame+audio).",
  },
  { field: "duration_ms", type: "integer", description: "Elapsed time in milliseconds." },
  { field: "attempt_number", type: "integer", description: "Attempt count for this item." },
  {
    field: "date_utc",
    type: "YYYY-MM-DD",
    description: "Calendar date only (timestamps coarsened to day for privacy).",
  },
]);

function simpleHash(str) {
  let h = 2166136261;
  for (const ch of String(str || "anon")) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return `L_${(h >>> 0).toString(16).padStart(8, "0")}`;
}

/**
 * Produce a de-identified research dataset (zero PII: no names, no emails, timestamps coarsened to date).
 */
export function buildDeidentifiedExport(
  events = [],
  { learnerSeed = "local", quarter = "2026-Q4" } = {},
) {
  const anonId = simpleHash(learnerSeed);
  const rows = [];
  for (const ev of events) {
    const skills = Array.isArray(ev.skills) && ev.skills.length ? ev.skills : ["unmapped"];
    const dateUtc = new Date(Number(ev.timestamp) || Date.now()).toISOString().slice(0, 10);
    const phase = String(ev.source || "").startsWith("quarterly-pre")
      ? "pre"
      : String(ev.source || "").startsWith("quarterly-post")
        ? "post"
        : "practice";
    for (const sk of skills) {
      rows.push({
        anon_learner_id: anonId,
        quarter,
        phase,
        item_id: String(ev.itemId || ""),
        skill_id: String(sk),
        correct: Boolean(ev.correct),
        scaffold_level: Number(ev.scaffoldLevel) || 3,
        duration_ms: Number(ev.durationMs) || 0,
        attempt_number: Number(ev.attemptNumber) || 1,
        date_utc: dateUtc,
      });
    }
  }
  return {
    schemaVersion: "1.0",
    generatedDate: new Date().toISOString().slice(0, 10),
    disclaimer:
      "De-identified practice-readiness telemetry only. Contains no PII and no official WIDA ACCESS scores.",
    dictionary: DATA_DICTIONARY,
    rows,
  };
}

export function exportToCsv(exportObj) {
  const cols = DATA_DICTIONARY.map((d) => d.field);
  const lines = [cols.join(",")];
  for (const row of exportObj.rows || []) {
    lines.push(cols.map((c) => JSON.stringify(row[c] ?? "")).join(","));
  }
  return lines.join("\n");
}
