// Sentence Lab revision checks: compare two versions of one idea, and replace a vague word with a precise one.
// Both check authored tags and word sets, never the quality of a student's writing. Pure logic, no DOM.
const bi = (en, es) => ({ en, es });

/** What can change between two versions. Each has a "look here" pointer used when it is missed. */
export const CHANGE_TAGS = {
  link: {
    name: bi(
      "The joining word changes how the ideas connect",
      "La palabra que une cambia cómo se conectan las ideas",
    ),
    look: bi(
      "Something else changed. Compare the joining words, like because, but, so, after.",
      "Algo más cambió. Compara las palabras que unen, como because, but, so, after.",
    ),
  },
  exact: {
    name: bi("A word or number is more exact", "Una palabra o un número es más exacto"),
    look: bi(
      "Something else changed. Compare the nouns, verbs and numbers word by word.",
      "Algo más cambió. Compara los sustantivos, los verbos y los números palabra por palabra.",
    ),
  },
  first: {
    name: bi(
      "A different idea comes first and gets the attention",
      "Otra idea va primero y recibe la atención",
    ),
    look: bi(
      "Something else changed. Compare which idea each version starts with.",
      "Algo más cambió. Compara con qué idea empieza cada versión.",
    ),
  },
  detail: {
    name: bi("A fact or detail is added or taken away", "Se agrega o se quita un dato o detalle"),
    look: bi(
      "Something else changed. Count the facts in each version.",
      "Algo más cambió. Cuenta los datos de cada versión.",
    ),
  },
};
export const MEANING_CHOICES = {
  same: bi("Same meaning, said a different way", "El mismo significado, dicho de otra manera"),
  exact: bi("Same idea, told more exactly", "La misma idea, dicha con más exactitud"),
  changed: bi("The meaning changes", "El significado cambia"),
};
const MEANING_FIX = bi(
  "Read both versions aloud. Ask: does Version 2 tell the reader something new, or something different?",
  "Lee las dos versiones en voz alta. Pregúntate: ¿la versión 2 le dice al lector algo nuevo o algo distinto?",
);
const extraFix = (tag) =>
  bi(
    `Look again at "${CHANGE_TAGS[tag].name.en}". Is that really different in the two versions?`,
    `Mira otra vez "${CHANGE_TAGS[tag].name.es}". ¿De verdad es distinto en las dos versiones?`,
  );
const FRAME_FIX = bi(
  "That sentence describes a change that did not happen. Pick the one that matches what changed.",
  "Esa oración describe un cambio que no ocurrió. Elige la que coincide con lo que cambió.",
);

/**
 * Checks a comparison in order: meaning, then the change tags, then the because/but/so sentence.
 * answer = { meaning, tags: [tag], frame: index | null }. Returns { ok, step, fix }; step names the first part to fix.
 */
export function checkCompare(item, { meaning, tags = [], frame = null } = {}) {
  if (meaning !== item.meaning) return { ok: false, step: "meaning", fix: MEANING_FIX };
  const missing = item.changes.filter((t) => !tags.includes(t));
  if (missing.length) return { ok: false, step: "tags", fix: CHANGE_TAGS[missing[0]].look };
  const extra = tags.filter((t) => !item.changes.includes(t));
  if (extra.length) return { ok: false, step: "tags", fix: extraFix(extra[0]) };
  if (frame == null || !item.frames[frame]) return { ok: false, step: "frame", fix: null };
  if (!item.changes.includes(item.frames[frame].tag))
    return { ok: false, step: "frame", fix: FRAME_FIX };
  return { ok: true, step: "done", fix: null };
}

/** Splits "We found the {thing} of it." into { before, vague, after }. */
export function slotOf(sentence) {
  const m = String(sentence).match(/^(.*)\{([^}]+)\}(.*)$/);
  if (!m) throw new Error(`No {vague word} in "${sentence}"`);
  return { before: m[1], vague: m[2], after: m[3] };
}
/** The sentence with `word` in the slot. */
export const withWord = (sentence, word) => {
  const s = slotOf(sentence);
  return `${s.before}${word}${s.after}`;
};

/** Checks a precise-word choice. Returns { ok, note, others } where others are the other words that also fit. */
export function checkPrecise(item, word) {
  const good = item.ok.find((w) => w.word === word);
  if (good)
    return {
      ok: true,
      note: good.note,
      others: item.ok.filter((w) => w.word !== word),
    };
  const bad = item.no.find((w) => w.word === word);
  return {
    ok: false,
    note: bad
      ? bad.note
      : bi("Choose one of the words shown.", "Elige una de las palabras que se muestran."),
    others: [],
  };
}
