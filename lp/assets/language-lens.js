// Language Lens: live, on-device feedback on a student's writing through WIDA's three dimensions of language
// (discourse, sentence, word), shaped by the task's Key Language Use (Narrate, Inform, Explain, Argue).
// It is a mirror, not a grader: it shows what the writing already does and suggests ONE next move. It never gives a
// score or a proficiency level, never rewrites the student's words, and sends nothing anywhere. The same patterns
// always give the same feedback, so a teacher can trust and explain it.

/** Connecting words that carry each Key Language Use, grouped by what they do. Longest phrases first. */
export const KLU_WORDS = {
  Narrate: {
    sequence: [
      "at the beginning",
      "after that",
      "as soon as",
      "in the end",
      "first",
      "next",
      "then",
      "later",
      "after",
      "before",
      "finally",
      "last",
    ],
    time: ["suddenly", "meanwhile", "at last", "one day", "while", "when"],
  },
  Inform: {
    example: ["for example", "for instance", "such as", "like"],
    adding: ["in addition", "another", "also", "both", "most", "some"],
    place: ["next to", "across from", "between", "near", "above", "below", "behind"],
  },
  Explain: {
    cause: ["as a result", "because of", "this means", "that is why", "because", "since", "so"],
    order: ["after that", "first", "next", "then", "finally"],
    condition: ["if", "when", "which"],
  },
  Argue: {
    claim: [
      "i believe",
      "i think",
      "in my opinion",
      "i would like to suggest",
      "i suggest",
      "urge you",
      "we should",
      "should",
      "the best",
    ],
    evidence: ["for example", "according to", "the data shows", "shows that", "because"],
    counter: ["even though", "on the other hand", "some people", "although", "however", "but"],
    close: ["for these reasons", "in conclusion", "therefore", "that is why"],
  },
};
const JOINERS = [
  "because",
  "although",
  "which",
  "when",
  "while",
  "if",
  "since",
  "but",
  "and",
  "so",
  "who",
];

// Exported for the Idea Architect (worlds/architect-model.js), which reads drafts sentence by sentence with the same
// rules, so its 3D build and this lens never disagree about what a draft contains.
export const norm = (s) =>
  ` ${String(s)
    .toLowerCase()
    .replace(/[^a-z0-9'áéíóúñü ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()} `;
export const has = (hay, phrase) => hay.includes(` ${phrase} `);

/** The writing cut into sentences: text ending in . ! ? (or the end), trimmed, non-empty. A point between digits is a
 *  decimal, not an ending, so "$1.50 each" stays one sentence. */
export function sentencesIn(text = "") {
  return (String(text).match(/(?:\d\.\d|[^.!?])+[.!?]*/g) || [])
    .map((s) => s.trim())
    .filter((s) => /[a-z]/i.test(s));
}

/** Plain stem matching, so "arrived" counts for "arrive" and "maps" for "map". */
export function usesTerm(hay, term) {
  const t = norm(term).trim();
  if (!t) return false;
  if (has(hay, t)) return true;
  const stem = t.replace(/(ing|ed|es|s|e)$/, "");
  return (
    stem.length >= 4 &&
    new RegExp(` ${stem.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[a-z]{0,4} `).test(hay)
  );
}

/**
 * Read a draft. Returns
 * { words, sentences, discourse: {groups:[{id, found:[]}], missing:[id]}, sentence: {avg, joined, opener, lower,
 *   noEnd}, word: {used:[], unused:[]}, next: key }.
 * `next` names the single most useful move (a key of NEXT), chosen in a fixed order so it is predictable.
 */
export function analyzeWriting(text = "", { klu = "Inform", glossary = [] } = {}) {
  const sents = sentencesIn(text);
  const hay = norm(text);
  const words = hay.trim() ? hay.trim().split(" ").length : 0;
  const bank = KLU_WORDS[klu] || KLU_WORDS.Inform;
  const groups = Object.entries(bank).map(([id, list]) => {
    const found = [];
    let rest = hay;
    for (const p of list) {
      if (has(rest, p)) {
        found.push(p);
        rest = rest.split(` ${p} `).join(" ");
      }
    }
    return { id, found };
  });
  const firstWord = (s) => norm(s).trim().split(" ")[0] || "";
  const openers = sents.map(firstWord);
  const counts = openers.reduce((m, w) => m.set(w, (m.get(w) || 0) + 1), new Map());
  const [opener, times] = [...counts].sort((a, b) => b[1] - a[1])[0] || ["", 0];
  const lengths = sents.map((s) => norm(s).trim().split(" ").length);
  const sentence = {
    avg: lengths.length
      ? Math.round((lengths.reduce((a, b) => a + b, 0) / lengths.length) * 10) / 10
      : 0,
    joined: sents.filter((s) => JOINERS.some((j) => has(norm(s), j))).length,
    opener: times >= 3 && sents.length >= 3 ? opener : "",
    lower: sents.filter((s) => /^[a-z]/.test(s)).length,
    noEnd: sents.length && !/[.!?]["”')]*\s*$/.test(String(text).trim()) ? 1 : 0,
  };
  const used = glossary.filter((g) => usesTerm(hay, g));
  const word = { used, unused: glossary.filter((g) => !used.includes(g)) };
  const missing = groups.filter((g) => !g.found.length).map((g) => g.id);
  let next = "keep";
  if (words < 8) next = "start";
  else if (missing.length === groups.length) next = "connect";
  else if (sentence.lower || sentence.noEnd) next = "marks";
  else if (sentence.opener) next = "openers";
  else if (sents.length >= 3 && sentence.joined === 0) next = "join";
  else if (missing.length) next = `add-${missing[0]}`;
  else if (word.unused.length && word.used.length < 2) next = "words";
  return { words, sentences: sents.length, discourse: { groups, missing }, sentence, word, next };
}

/* ---------- words on screen (English and Spanish) ---------- */
export const LENS_TEXT = {
  title: { en: "Language Lens", es: "Lupa del lenguaje" },
  intro: {
    en: "See what your writing does so far. It changes as you write. There is no score.",
    es: "Vea lo que su escritura hace hasta ahora. Cambia mientras escribe. No hay nota.",
  },
  discourse: { en: "Ideas that connect", es: "Ideas que se conectan" },
  sentence: { en: "Sentences", es: "Oraciones" },
  word: { en: "Words from this task", es: "Palabras de esta tarea" },
  nextTitle: { en: "Try next", es: "Pruebe esto" },
  sents: {
    en: "{n} sentences · about {avg} words each",
    es: "{n} oraciones · unas {avg} palabras cada una",
  },
  joined: {
    en: "{n} sentences join ideas (because, and, when…)",
    es: "{n} oraciones unen ideas (because, and, when…)",
  },
  none: { en: "Not yet", es: "Todavía no" },
  // what each group of connecting words does
  g_sequence: { en: "Order of events", es: "Orden de los hechos" },
  g_time: { en: "When things happen", es: "Cuándo pasan las cosas" },
  g_example: { en: "Examples", es: "Ejemplos" },
  g_adding: { en: "Adding facts", es: "Agregar datos" },
  g_place: { en: "Where things are", es: "Dónde están las cosas" },
  g_cause: { en: "Cause and effect", es: "Causa y efecto" },
  g_order: { en: "Steps in order", es: "Pasos en orden" },
  g_condition: { en: "Conditions", es: "Condiciones" },
  g_claim: { en: "Your claim", es: "Su opinión" },
  g_evidence: { en: "Evidence", es: "Evidencia" },
  g_counter: { en: "The other side", es: "El otro lado" },
  g_close: { en: "Closing", es: "Cierre" },
};
/** The one next move. {opener} and {try} are filled in. */
export const NEXT = {
  start: {
    en: "Start with a sentence starter above, then keep going.",
    es: "Empiece con una frase de inicio de arriba y siga escribiendo.",
  },
  connect: {
    en: "Connect your ideas. Try one of these: {try}.",
    es: "Conecte sus ideas. Pruebe una de estas: {try}.",
  },
  marks: {
    en: "Check each sentence. Start with a capital letter. End with a period.",
    es: "Revise cada oración. Empiece con mayúscula. Termine con punto.",
  },
  openers: {
    en: "Many sentences start with “{opener}”. Start one in a new way: {try}.",
    es: "Muchas oraciones empiezan con “{opener}”. Empiece una de otra manera: {try}.",
  },
  join: {
    en: "Join two short sentences with because, and, but or when.",
    es: "Una dos oraciones cortas con because, and, but o when.",
  },
  add: { en: "Add {group}. Try: {try}.", es: "Agregue {group}. Pruebe: {try}." },
  words: {
    en: "Use a word from this task, like {try}.",
    es: "Use una palabra de esta tarea, como {try}.",
  },
  keep: {
    en: "You connected ideas and used words from this task. Now read your writing aloud. Does it sound right?",
    es: "Conectó ideas y usó palabras de esta tarea. Ahora lea su texto en voz alta. ¿Suena bien?",
  },
};

/** The next-step sentence for a reading, in language l. */
export function nextStep(r, { klu = "Inform", l = "en" } = {}) {
  const bank = KLU_WORDS[klu] || KLU_WORDS.Inform;
  const pickL = (o) => o[l] || o.en;
  const cap = (p) => p[0].toUpperCase() + p.slice(1);
  const short = (list) => [...list].filter((p) => p.split(" ").length <= 3).sort((a, b) => a.length - b.length);
  const sample = (list) => short(list).slice(0, 3).map(cap).join(", ");
  if (r.next.startsWith("add-")) {
    const id = r.next.slice(4);
    return pickL(NEXT.add)
      .replace("{group}", pickL(LENS_TEXT[`g_${id}`]).toLowerCase())
      .replace("{try}", sample(bank[id]));
  }
  const onePerGroup = Object.values(bank).map((list) => cap(short(list)[0]));
  const tryWords = r.next === "words" ? r.word.unused.slice(0, 2).join(", ") : onePerGroup.join(", ");
  return pickL(NEXT[r.next] || NEXT.keep)
    .replace(
      "{opener}",
      r.sentence.opener ? r.sentence.opener[0].toUpperCase() + r.sentence.opener.slice(1) : "",
    )
    .replace("{try}", tryWords);
}
