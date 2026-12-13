// What one learner actually did in a finished practice session, read from the lab's own saved records.
//
// Pure: no DOM, no storage writes, no network. The session end page (views/session-done.js) renders these
// rows; nothing here invents a score, a level, or a proficiency claim.
//
// Three conditions describe the TASK, never the learner:
//   independent  finished, no help opened, first try
//   supported    finished, but help was opened or it took more than one try
//   attempted    not finished yet, or parked for review
// A supported answer is not "worse" than an independent one. Support that can fade is the design, so the
// page says which condition a task was done under and what to try next, and stops there.
//
// Strings come back as { en, es } pairs so this module stays free of the i18n layer. Spanish below is a
// draft: ES-REVIEW until a native-speaking reviewer signs it off.

export const CONDITION_ORDER = ["independent", "supported", "attempted"];

const text = (v) => String(v ?? "").trim();
const count = (v) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
};

/** True when the record says the learner finished the task (a multiple-choice hit, or a written response). */
function finished(result) {
  if (result.ok === true) return true;
  if (result.evidence === "independent" || result.evidence === "supported") return true;
  if (result.evidence === "revised") return true;
  return result.meaningful !== false && count(result.words) > 0;
}

/**
 * The condition one saved result was done under.
 * Unknown or empty records read as "attempted" — the honest reading, because nothing in the record says
 * the learner finished.
 */
export function conditionOf(result) {
  if (!result || typeof result !== "object") return "attempted";
  if (result.evidence === "attempted" || result.evidence === "draft") return "attempted";
  if (result.practiced === false || result.meaningful === false) return "attempted";
  if (!finished(result)) return "attempted";
  const helped = result.supportUsed === true || result.evidence === "supported" || count(result.tries) > 1;
  return helped ? "supported" : "independent";
}

/**
 * One line of evidence from the learner's own saved work, plus the condition.
 * Only facts the record holds: words written, items right, tries, help opened. Never a judgement.
 */
export function describeResult(result) {
  const condition = conditionOf(result);
  if (condition === "attempted")
    return {
      condition,
      en: "Not finished yet. Review it with a teacher or a partner, then try it again.",
      es: "Todavía no está terminado. Revísalo con tu maestro o con un compañero y vuelve a intentarlo.", // ES-REVIEW
    };

  const tries = count(result.tries) || 1;
  const words = count(result.words);
  const score = count(result.score);
  const total = count(result.total);

    // One sentence per record. A pick is described by tries; a written response by words. The two never mix,
  // because `tries` counts per picked item and a writing record has none.
  let en = "Answered right";
  let es = "Respuesta correcta"; // ES-REVIEW
  if (words) {
    en = `Wrote ${words} ${words === 1 ? "word" : "words"}`;
    es = `Escribiste ${words} ${words === 1 ? "palabra" : "palabras"}`; // ES-REVIEW
    if (result.evidence === "revised") {
      en += ", then revised it";
      es += " y luego lo revisaste"; // ES-REVIEW
    }
  } else if (total > 1) {
    en = `${score} of ${total} right`;
    es = `${score} de ${total} correctas`; // ES-REVIEW
  } else if (tries > 1) {
    en = `Answered right on try ${tries}`;
    es = `Respuesta correcta en el intento ${tries}`; // ES-REVIEW
  }

  return { condition, en: `${en}.`, es: `${es}.` };
}

/** The badge beside a row. Describes the condition of the task, not the learner. */
export function conditionLabel(condition) {
  if (condition === "independent") return { en: "On your own", es: "Por tu cuenta" }; // ES-REVIEW
  if (condition === "supported") return { en: "With help", es: "Con ayuda" }; // ES-REVIEW
  return { en: "Needs another look", es: "Para revisar" }; // ES-REVIEW
}

/**
 * Rows for the session end page: one per practiced activity, in the order given.
 * `items` = [{ id, title, domain, result }] where result is the saved record for that activity.
 */
export function sessionRows(items) {
  return (Array.isArray(items) ? items : [])
    .filter((item) => item && text(item.id))
    .map((item) => {
      const described = describeResult(item.result);
      return {
        id: text(item.id),
        title: text(item.title) || text(item.id),
        domain: text(item.domain),
        condition: described.condition,
        label: conditionLabel(described.condition),
        evidence: { en: described.en, es: described.es },
      };
    });
}

/** Counts per condition. Sums to the number of rows with a known condition. */
export function sessionSummary(rows) {
  const out = { total: 0, independent: 0, supported: 0, attempted: 0 };
  for (const row of Array.isArray(rows) ? rows : []) {
    if (!CONDITION_ORDER.includes(row?.condition)) continue;
    out.total += 1;
    out[row.condition] += 1;
  }
  return out;
}

/**
 * Why THIS next step fits what the learner just did. One sentence, chosen from the counts.
 * Order matters: an unfinished activity comes first, then support that was opened.
 */
export function nextStepReason(summary) {
  const s = summary || {};
  if (count(s.attempted))
    return {
      en: "One activity needs another look. Review it with someone, then repeat the same skill — the steps below repeat the skill, not the task.",
      es: "Una actividad necesita otra mirada. Revísala con alguien y repite la misma destreza: los pasos de abajo repiten la destreza, no la tarea.", // ES-REVIEW
    };
  if (count(s.supported))
    return {
      en: "You finished with help open. Try the same skill again and open less help this time — that is how the help goes away.",
      es: "Terminaste usando ayuda. Prueba la misma destreza otra vez y abre menos ayuda: así se va la ayuda.", // ES-REVIEW
    };
  if (count(s.independent))
    return {
      en: "You finished without extra help. Try the same skill at a higher level, or a new skill today.",
      es: "Terminaste sin ayuda extra. Prueba la misma destreza en un nivel más alto, o una destreza nueva hoy.", // ES-REVIEW
    };
  return {
    en: "Pick the skill you want to keep strong today.",
    es: "Elige la destreza que quieres mantener fuerte hoy.", // ES-REVIEW
  };
}
