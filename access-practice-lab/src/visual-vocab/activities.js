// Visual Vocabulary activities: five activities x four word sets x three support levels (A Starting, B Growing,
// C Expanding). Pure functions of words.js, with no DOM and no storage: the page (view.js), the downloads (doc.js,
// pptx.js, key.js), the static packets and the tests all build an activity through buildActivity(), so the online
// activity and the file a teacher prints are the same items in the same order.
//
// What a level changes (never the words, only the help and the demand):
//   A Starting   pictures and Spanish beside every word, three choices, a hint, and the first word of a sentence given
//   B Growing    pictures, four choices, a hint, nothing given
//   C Expanding  fewer pictures, more choices, reading and writing the word in a sentence; help is still there, marked
// Nothing is timed and nothing is a score. An answer is kept as first try right or not, and counts only.
import { shuffle, mulberry32 } from "../vocab-sets/model.js";
import { clozeParts, SET_BY_ID, SETS, VV_LEVELS, WORD_BY_ID, wordsOf } from "./words.js";

export { VV_LEVELS };

export const ACTIVITIES = [
  {
    id: "match",
    en: "Match the Picture",
    es: "Une la imagen",
    dEn: "Look at a picture and choose its word. At Expanding, read a clue and choose the picture.",
    dEs: "Mira una imagen y elige su palabra. En Ampliando, lee una pista y elige la imagen.",
    minutes: 8,
  },
  {
    id: "sort",
    en: "Sort the Words",
    es: "Clasifica las palabras",
    dEn: "Tap a card, then tap the group where it belongs. You can also drag the card.",
    dEs: "Toca una tarjeta y luego toca el grupo al que pertenece. También puedes arrastrarla.",
    minutes: 6,
  },
  {
    id: "cloze",
    en: "Fill in the Blank",
    es: "Completa el espacio",
    dEn: "Read each sentence and choose the word from the word bank that fits.",
    dEs: "Lee cada oración y elige del banco de palabras la que encaja.",
    minutes: 8,
  },
  {
    id: "read",
    en: "Read and Answer",
    es: "Lee y responde",
    dEn: "Read a short passage that uses the words, then answer questions about it.",
    dEs: "Lee un texto corto que usa las palabras y responde preguntas sobre él.",
    minutes: 10,
  },
  {
    id: "build",
    en: "Build a Sentence",
    es: "Arma una oración",
    dEn: "Put the words in order to build a sentence. At Expanding, write your own.",
    dEs: "Pon las palabras en orden para armar una oración. En Ampliando, escribe la tuya.",
    minutes: 10,
  },
];
export const ACTIVITY_BY_ID = Object.freeze(Object.fromEntries(ACTIVITIES.map((a) => [a.id, a])));

/** What each level opens. Pictures are per activity (see below); Spanish is also shown whenever the page language asks. */
export const LEVEL_INFO = {
  A: { spanish: true, choices: 3, hint: true },
  B: { spanish: false, choices: 4, hint: true },
  C: { spanish: false, choices: 4, hint: true },
};
const LEVEL_NAME = {
  A: ["Starting", "Comenzando"],
  B: ["Growing", "Creciendo"],
  C: ["Expanding", "Ampliando"],
};
export const levelName = (level) => LEVEL_NAME[level];

const DIRECTIONS = {
  match: {
    A: [
      "Look at the picture. Choose the word that goes with it.",
      "Mira la imagen. Elige la palabra que le corresponde.",
    ],
    B: [
      "Look at the picture. Choose the word that goes with it.",
      "Mira la imagen. Elige la palabra que le corresponde.",
    ],
    C: [
      "Read the clue. Choose the picture that matches it.",
      "Lee la pista. Elige la imagen que le corresponde.",
    ],
  },
  sort: {
    A: [
      "Sort each picture card into the right group.",
      "Clasifica cada tarjeta con imagen en el grupo correcto.",
    ],
    B: [
      "Sort each picture card into the right group.",
      "Clasifica cada tarjeta con imagen en el grupo correcto.",
    ],
    C: [
      "Sort each word into the right group. Think about its picture.",
      "Clasifica cada palabra en el grupo correcto. Piensa en su imagen.",
    ],
  },
  cloze: {
    A: [
      "Read each sentence. Use the picture and the word bank to fill the blank.",
      "Lee cada oración. Usa la imagen y el banco de palabras para llenar el espacio.",
    ],
    B: [
      "Read each sentence. Choose the word from the word bank that fits the blank.",
      "Lee cada oración. Elige del banco la palabra que encaja en el espacio.",
    ],
    C: [
      "Read each sentence. Choose the word that fits. The bank has extra words you do not need.",
      "Lee cada oración. Elige la palabra que encaja. El banco tiene palabras de más que no necesitas.",
    ],
  },
  read: {
    A: [
      "Read the passage. The pictures show the new words. Then answer three questions.",
      "Lee el texto. Las imágenes muestran las palabras nuevas. Luego responde tres preguntas.",
    ],
    B: [
      "Read the passage. Then answer four questions.",
      "Lee el texto. Luego responde cuatro preguntas.",
    ],
    C: [
      "Read the passage. Then answer five questions. Go back to the passage to check.",
      "Lee el texto. Luego responde cinco preguntas. Vuelve al texto para comprobar.",
    ],
  },
  build: {
    A: [
      "Look at the picture. Tap the words in order to build the sentence. The first word is given.",
      "Mira la imagen. Toca las palabras en orden para armar la oración. La primera palabra ya está.",
    ],
    B: [
      "Look at the picture. Tap the words in order to build the sentence.",
      "Mira la imagen. Toca las palabras en orden para armar la oración.",
    ],
    C: [
      "Look at the picture. Write your own sentence with the word. Then check your work.",
      "Mira la imagen. Escribe tu propia oración con la palabra. Luego revisa tu trabajo.",
    ],
  },
};
export const directionsFor = (act, level) => DIRECTIONS[act][level];

const CHECKS_C = (en) => [
  [`My sentence uses the word “${en}”.`, `Mi oración usa la palabra «${en}».`],
  ["It starts with a capital letter.", "Empieza con letra mayúscula."],
  ["It ends with a period.", "Termina con un punto."],
];

/** A stable number from a string, so every build of an activity shuffles the same way. */
const seedOf = (s) =>
  [...String(s)].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7);
const rngFor = (...parts) => mulberry32(seedOf(parts.join("|")));
const shuffled = (list, ...seedParts) => shuffle(list, rngFor(...seedParts));

export const keyOf = (setId, act, level) => `${setId}.${act}.${level}`;

/** True for a (set, activity, level) triple that exists. */
export const isActivity = (setId, act, level) =>
  Boolean(SET_BY_ID[setId] && ACTIVITY_BY_ID[act] && VV_LEVELS.includes(level));

/** Tiles of a sentence: words with their punctuation, in the sentence's own order. */
const tilesOf = (sentence) => sentence.split(/\s+/).filter(Boolean);

function buildMatch(set, level) {
  const words = wordsOf(set.id);
  const key = keyOf(set.id, "match", level);
  const info = LEVEL_INFO[level];
  const picture = level === "C";
  const items = shuffled(words, key, "items").map((w) => {
    const others = shuffled(
      words.filter((x) => x.id !== w.id),
      key,
      w.id,
      "options",
    ).slice(0, info.choices - 1);
    const options = shuffled([w, ...others], key, w.id, "order").map((x) => x.id);
    return {
      id: w.id,
      word: w.id,
      mode: picture ? "picture" : "word",
      stem: picture ? w.clue : "",
      options,
      answer: w.id,
      explain: `${w.en}: ${w.meaning}`,
    };
  });
  return { items, pictures: !picture, glossEs: info.spanish };
}

function buildSort(set, level) {
  const words = wordsOf(set.id);
  const key = keyOf(set.id, "sort", level);
  const cards = shuffled(words, key, "cards").map((w) => ({
    id: w.id,
    word: w.id,
    bin: w.cat,
    explain: `${w.en}: ${w.meaning}`,
  }));
  return {
    items: cards,
    bins: set.cats,
    pictures: level !== "C",
    glossEs: LEVEL_INFO[level].spanish,
  };
}

function buildCloze(set, level) {
  const words = wordsOf(set.id);
  const key = keyOf(set.id, "cloze", level);
  const extra =
    level === "C"
      ? shuffled(
          SETS.filter((s) => s.id !== set.id).flatMap((s) => wordsOf(s.id)),
          key,
          "extra",
        ).slice(0, 2)
      : [];
  const items = shuffled(words, key, "items").map((w) => {
    const [before, after] = clozeParts(w);
    return { id: w.id, word: w.id, before, after, answer: w.id, explain: w.sentence };
  });
  const bank = shuffled([...words, ...extra], key, "bank").map((w) => w.id);
  return { items, bank, pictures: level === "A", glossEs: LEVEL_INFO[level].spanish };
}

function buildRead(set, level) {
  const key = keyOf(set.id, "read", level);
  const count = { A: 3, B: 4, C: 5 }[level];
  const per = { A: 3, B: 3, C: 4 }[level];
  const items = set.passage.questions.slice(0, count).map((q, i) => {
    const opts = shuffled(q.options.slice(0, per), key, `q${i}`);
    return { id: `q${i + 1}`, stem: q.stem, options: opts, answer: q.options[0], explain: q.why };
  });
  return {
    passage: set.passage,
    items,
    words: wordsOf(set.id).map((w) => w.id),
    pictures: level !== "C",
    glossEs: LEVEL_INFO[level].spanish,
  };
}

function buildBuild(set, level) {
  const words = wordsOf(set.id);
  const key = keyOf(set.id, "build", level);
  const items = shuffled(words, key, "items").map((w) => {
    if (level === "C")
      return {
        id: w.id,
        word: w.id,
        write: true,
        frame: `I can see a ${w.en}.`,
        checks: CHECKS_C(w.en),
        explain: w.sentence,
      };
    const answer = tilesOf(w.sentence);
    const given = level === "A" ? 1 : 0;
    const movable = answer.slice(given);
    // The scrambled tiles must never already be in the solved order.
    let tiles = shuffled(
      movable.map((t, i) => ({ t, i })),
      key,
      w.id,
      "tiles",
    );
    for (let n = 1; tiles.every((x, i) => x.i === i) && n < 8; n++)
      tiles = shuffled(
        movable.map((t, i) => ({ t, i })),
        key,
        w.id,
        "tiles",
        n,
      );
    return {
      id: w.id,
      word: w.id,
      given: answer.slice(0, given),
      tiles: tiles.map((x) => ({ id: `${w.id}-${x.i}`, t: x.t })),
      answer: movable,
      explain: w.sentence,
    };
  });
  return { items, pictures: true, glossEs: LEVEL_INFO[level].spanish };
}

const BUILDERS = {
  match: buildMatch,
  sort: buildSort,
  cloze: buildCloze,
  read: buildRead,
  build: buildBuild,
};

/**
 * One activity, ready to show or print: { key, set, act, level, title: [en, es], directions: [en, es], items, ... }.
 * `items` carry the answers (answer, bin, explain) beside what the learner sees; student files and the page never print
 * the answer fields before the learner answers, and only key.js (teacher only) prints them.
 */
export function buildActivity(setId, act, level) {
  if (!isActivity(setId, act, level))
    throw new Error(`visual vocabulary: no activity "${setId}/${act}/${level}"`);
  const set = SET_BY_ID[setId];
  const meta = ACTIVITY_BY_ID[act];
  const built = BUILDERS[act](set, level);
  return {
    key: keyOf(setId, act, level),
    set: setId,
    act,
    level,
    title: [`${set.en}: ${meta.en}`, `${set.es}: ${meta.es}`],
    directions: directionsFor(act, level),
    ...built,
  };
}

/** Every (set, activity, level) triple, in teaching order. */
export function allActivities() {
  return SETS.flatMap((s) =>
    ACTIVITIES.flatMap((a) => VV_LEVELS.map((l) => ({ set: s.id, act: a.id, level: l }))),
  );
}

/** The word ids a learner must answer for an activity (progress counts these). */
export const itemIds = (activity) => activity.items.map((i) => i.id);

export { WORD_BY_ID };
