// Word Problem Lab: the annotation tools and the gentle comparison of a learner's marks with the problem's real spans.
// Pure (no DOM). A mark is { [wordIndex]: toolId }. The comparison says WHAT was missed and WHERE, never the answer.

/** The five tools. Each has a colour and a different mark shape, so the marks work without colour. */
export const TOOLS = [
  {
    id: "numbers",
    key: "1",
    shape: "box",
    en: "Numbers",
    es: "Números",
    hintEn: "Mark each number that the problem needs.",
    hintEs: "Marca cada número que el problema necesita.",
  },
  {
    id: "units",
    key: "2",
    shape: "wavy",
    en: "Units",
    es: "Unidades",
    hintEn: "Mark what is being counted or measured (pencils, dollars, meters).",
    hintEs: "Marca lo que se cuenta o se mide (lápices, dólares, metros).",
  },
  {
    id: "question",
    key: "3",
    shape: "highlight",
    en: "Question",
    es: "Pregunta",
    hintEn: "Tap a word in the question sentence to mark the whole sentence.",
    hintEs: "Toca una palabra de la oración de la pregunta para marcarla completa.",
  },
  {
    id: "clues",
    key: "4",
    shape: "double",
    en: "Clue words",
    es: "Palabras clave",
    hintEn: "Mark words that tell how the amounts are related.",
    hintEs: "Marca las palabras que dicen cómo se relacionan las cantidades.",
  },
  {
    id: "extra",
    key: "5",
    shape: "strike",
    en: "Not needed",
    es: "No se necesita",
    hintEn: "Tap a word in a sentence the problem does not need to mark the whole sentence.",
    hintEs: "Toca una palabra de una oración que el problema no necesita para marcarla completa.",
  },
];
export const TOOL_IDS = TOOLS.map((t) => t.id);
/** Tools that mark a whole sentence at once. */
export const SENTENCE_TOOLS = ["question", "extra"];

/** Words of a text with their character ranges. A word is any run of non-space characters. */
export function tokenize(text) {
  const out = [];
  for (const m of String(text).matchAll(/\S+/g))
    out.push({ i: out.length, word: m[0], start: m.index, end: m.index + m[0].length });
  return out;
}
/** Sentence number of each word (a sentence ends at . ? ! or the Spanish closing marks). */
export function sentenceIndex(tokens) {
  let s = 0;
  return tokens.map((t) => {
    const mine = s;
    if (/[.?!]["”')\]]*$/.test(t.word)) s += 1;
    return mine;
  });
}
const overlaps = (t, s) => t.start < s.end && s.start < t.end;
/** For each tool, the set of word indexes the problem's real spans cover. */
export function expectedMarks(text, spans) {
  const tokens = tokenize(text);
  const out = {};
  for (const tool of TOOL_IDS)
    out[tool] = new Set(
      tokens.filter((t) => (spans[tool] || []).some((s) => overlaps(t, s))).map((t) => t.i),
    );
  return out;
}
/** The word indexes a tool covers when the learner taps word `i`: its sentence for the sentence tools, else just the word. */
export function wordsFor(tool, i, tokens) {
  if (!SENTENCE_TOOLS.includes(tool)) return [i];
  const sent = sentenceIndex(tokens);
  return tokens.filter((t) => sent[t.i] === sent[i]).map((t) => t.i);
}
/** Apply a tool to word `i`: tapping a word that already has this tool removes the mark, otherwise the new mark replaces the old. Returns a new marks object. */
export function applyTool(marks, tool, i, tokens) {
  const idx = wordsFor(tool, i, tokens);
  const next = { ...marks };
  const off = idx.every((k) => next[k] === tool);
  for (const k of idx) {
    if (off) delete next[k];
    else next[k] = tool;
  }
  return next;
}
/** Keep only marks that name a real tool and a real word. */
export function cleanMarks(marks, wordCount) {
  const out = {};
  if (marks && typeof marks === "object")
    for (const [k, v] of Object.entries(marks))
      if (/^\d{1,4}$/.test(k) && Number(k) < wordCount && TOOL_IDS.includes(v)) out[k] = v;
  return out;
}
const NAME = {
  numbers: [
    ["number", "numbers"],
    ["número", "números"],
  ],
  units: [
    ["unit", "units"],
    ["unidad", "unidades"],
  ],
  clues: [
    ["clue word", "clue words"],
    ["palabra clave", "palabras clave"],
  ],
};

/**
 * Compare marks with the real spans. Returns one entry per tool that the problem has something for or the learner used:
 *   { tool, expected, found, missed, wrong, where: [sentence numbers (1-based) that still hold a missed word], ok, message: { en, es } }
 * The messages count and locate; they never print a missed word and never mention the answer.
 */
export function compareMarks(text, spans, marks) {
  const tokens = tokenize(text);
  const sent = sentenceIndex(tokens);
  const exp = expectedMarks(text, spans);
  const out = [];
  for (const tool of TOOL_IDS) {
    const want = exp[tool];
    const have = new Set(tokens.filter((t) => marks[t.i] === tool).map((t) => t.i));
    if (!want.size && !have.size) continue;
    const found = [...want].filter((i) => have.has(i));
    const missed = [...want].filter((i) => !have.has(i));
    const wrong = [...have].filter((i) => !want.has(i));
    const where = [...new Set(missed.map((i) => sent[i] + 1))];
    out.push({
      tool,
      expected: want.size,
      found: found.length,
      missed: missed.length,
      wrong: wrong.length,
      where,
      ok: !missed.length && (!wrong.length || tool === "clues"),
      message: describe(tool, want.size, found.length, missed.length, wrong.length, where),
    });
  }
  return out;
}
function describe(tool, expected, found, missed, wrong, where) {
  const at = where.length
    ? {
        en: ` Look again in sentence ${where.join(" and ")}.`,
        es: ` Mira otra vez en la oración ${where.join(" y ")}.`,
      }
    : { en: "", es: "" };
  if (tool === "question" || tool === "extra") {
    const label =
      tool === "question"
        ? { en: "question sentence", es: "oración de la pregunta" }
        : { en: "sentence the problem does not need", es: "oración que el problema no necesita" };
    if (!expected)
      return {
        en: `You marked a sentence as not needed. Read it again: does the problem use it?`,
        es: "Marcaste una oración como no necesaria. Léela otra vez: ¿el problema la usa?",
      };
    if (!missed && !wrong)
      return { en: `Found: the ${label.en}.`, es: `Encontrado: la ${label.es}.` };
    if (missed && !found)
      return {
        en: `Not yet: find the ${label.en}.${at.en}`,
        es: `Todavía no: busca la ${label.es}.${at.es}`,
      };
    if (wrong)
      return {
        en: `Check the ${label.en} again. A word you marked is in a different sentence.`,
        es: `Revisa otra vez la ${label.es}. Una palabra que marcaste está en otra oración.`,
      };
    return {
      en: `Almost: part of the ${label.en} is not marked yet.${at.en}`,
      es: `Casi: falta marcar una parte de la ${label.es}.${at.es}`,
    };
  }
  const nm = NAME[tool];
  if (!missed && !wrong)
    return {
      en: `Found: all ${expected} ${expected === 1 ? nm[0][0] : nm[0][1]}.`,
      es: `Encontrado: ${expected === 1 ? "el único" : `los ${expected}`} ${expected === 1 ? nm[1][0] : nm[1][1]}.`,
    };
  const parts = { en: [], es: [] };
  if (missed) {
    parts.en.push(
      `You found ${found} of ${expected} ${expected === 1 ? nm[0][0] : nm[0][1]}.${at.en}`,
    );
    parts.es.push(
      `Encontraste ${found} de ${expected} ${expected === 1 ? nm[1][0] : nm[1][1]}.${at.es}`,
    );
  } else {
    parts.en.push(`Found all ${expected} ${expected === 1 ? nm[0][0] : nm[0][1]}.`);
    parts.es.push(
      `Encontraste ${expected === 1 ? "el único" : `los ${expected}`} ${expected === 1 ? nm[1][0] : nm[1][1]}.`,
    );
  }
  if (wrong) {
    const what =
      tool === "clues"
        ? {
            en: "Check the other words you marked: do they tell how amounts are related?",
            es: "Revisa las otras palabras que marcaste: ¿dicen cómo se relacionan las cantidades?",
          }
        : {
            en: `Check ${wrong === 1 ? "one word" : `${wrong} words`} you marked: ${tool === "numbers" ? "is it a number the problem needs?" : "does it name what is counted or measured?"}`,
            es: `Revisa ${wrong === 1 ? "una palabra" : `${wrong} palabras`} que marcaste: ${tool === "numbers" ? "¿es un número que el problema necesita?" : "¿nombra lo que se cuenta o se mide?"}`,
          };
    parts.en.push(what.en);
    parts.es.push(what.es);
  }
  return { en: parts.en.join(" "), es: parts.es.join(" ") };
}
