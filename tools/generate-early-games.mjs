#!/usr/bin/env node
// Writes the Kindergarten, Grade 1 and Grades 2-3 content of the six studio games that fit young learners into
// access-practice-lab/content/games/<id>.json. The grades 3-5 and 6-8 content in those files is hand-written and is
// left alone. Word lists: tools/game-content/early-words.mjs. `--check` fails when a file is out of date.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { BINGO, LEVELS, PUZZLES, SETS, SYLLABLES, WORDS } from "./game-content/early-words.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BANDS = ["K", "1", "2-3"];
const t = (en, es) => ({ en, es });
const wordOf = (band, word) => {
  const row = WORDS[band].find((w) => w.word === word);
  if (!row) throw new Error(`${band}: "${word}" is not in the word list`);
  return row;
};
const list = (band, words) => words.split(" ").map((w) => wordOf(band, w));
const plain = (s) => s.replace(/[{}]/g, "");
const clueOf = (s) => [...s.matchAll(/\{([^}]+)\}/g)].map((m) => m[1])[0];
const lower = (s) => s[0].toLowerCase() + s.slice(1);

const games = {
  "word-search-adventure": (band) => ({
    size: band === "2-3" ? 8 : 6,
    dirs: band === "K" ? ["across"] : ["across", "down"],
    themes: PUZZLES[band].map(([id, pic, en, es, words]) => ({
      id,
      pic,
      title: t(en, es),
      words: list(band, words).map((w) => ({
        id: `ws${band}-${w.word}`,
        word: w.word.toUpperCase(),
        pic: w.pic,
        es: w.es,
        clue: w.clue,
        context: t(plain(w.say.en), plain(w.say.es)),
      })),
    })),
  }),
  "vocab-quest": (band) => ({
    sets: SETS[band].map(([id, title, words]) => ({
      id,
      title,
      theme: "everyday",
      words: list(band, words).map((w) => ({
        id: w.word,
        word: w.word,
        es: w.es,
        pic: w.pic,
        def: w.clue.en,
        defEs: w.clue.es,
        cloze: plain(w.say.en),
        clue: clueOf(w.say.en),
        pos: "noun",
      })),
    })),
  }),
  "word-bingo": (band) => {
    const words = list(band, BINGO[band]);
    return {
      card: words.map((w) => ({ en: w.word, es: w.es, pic: w.pic })),
      rounds: words.map((w, answer) => ({
        id: `wb${band}-${w.word}`,
        prompt: w.clue,
        answer,
        hint: w.hint,
        explain: t(
          `${w.word[0].toUpperCase()}${w.word.slice(1)} fits the clue: ${lower(w.clue.en)}`,
          `La palabra «${w.es}» encaja con la pista: ${lower(w.clue.es)}`,
        ),
      })),
    };
  },
  "match-mania": (band) => ({
    levels: LEVELS[band].map(([kind, pairs, cols, sticker, en, es, words]) => ({
      kind,
      pairs,
      cols,
      sticker,
      title: t(en, es),
      pool: list(band, words).map((w) => {
        const say = t(plain(w.say.en), plain(w.say.es));
        const base = { id: w.word, word: t(w.word, w.es) };
        if (kind === "sentence") return { ...base, match: say };
        const use = t(say.en.replace("___", w.word), say.es.replace("___", w.es));
        return { ...base, match: w.clue, use, ...(kind === "picture" ? { pic: w.pic } : {}) };
      }),
    })),
  }),
  "sound-word-studio": (band) => ({
    rounds: SYLLABLES[band].map((r) => {
      const word = r.syl.join("");
      const small = band === "K";
      return {
        id: `sw${band}-${word}`,
        word,
        syl: r.syl,
        ...(band === "2-3" ? { types: r.types } : {}),
        stress: r.stress,
        decoys: r.decoys,
        es: r.es,
        meaning: r.meaning,
        hint: small
          ? t(
              "Two small words make this big word. Say it slowly. What do you hear first?",
              "Dos palabras pequeñas forman esta palabra grande. Dila despacio. ¿Qué oyes primero?",
            )
          : t(
              "Say the word slowly and clap. Each clap is one part. What part do you hear first?",
              "Di la palabra despacio y da palmadas. Cada palmada es una parte. ¿Qué parte oyes primero?",
            ),
        explain: small
          ? t(
              `${r.syl.join(" + ")} = ${word}. Two words make one new word.`,
              `${r.syl.join(" + ")} = ${word}. Dos palabras forman una palabra nueva.`,
            )
          : t(
              `${r.syl.join("-")} has ${r.syl.length} claps. You say ${r.syl[r.stress]} a little stronger.`,
              `${r.syl.join("-")} tiene ${r.syl.length} palmadas. La parte ${r.syl[r.stress]} suena un poco más fuerte.`,
            ),
      };
    }),
  }),
  "direction-dash": (band) => ({
    rounds: DIRECTIONS[band].map((row, i) => direction(band, row, i)),
  }),
};

// ── Direction Dash: [scene board, what moves, place word, beside what]. The board has 3 shelves of 4 squares, 0-11. ──
const THINGS = {
  book: ["book", "el libro", "del libro", "al libro"],
  lamp: ["lamp", "la lámpara", "de la lámpara"],
  plant: ["plant", "la planta", "de la planta"],
  globe: ["globe", "el globo terráqueo", "del globo terráqueo"],
  ruler: ["ruler", "la regla", "de la regla"],
  magnet: ["magnet", "el imán", "del imán"],
  notebook: ["notebook", "el cuaderno", "del cuaderno"],
  backpack: ["backpack", "la mochila", "de la mochila"],
  battery: ["battery", "la pila", "de la pila"],
};
const COLS = 4;
const PLACES = {
  "next to": {
    cells: (a) =>
      [a - 1, a + 1].filter((c) => c >= 0 && Math.floor(c / COLS) === Math.floor(a / COLS)),
    es: "al lado",
    hint: [
      "Next to means right beside it, on the same shelf.",
      "Al lado significa justo junto a él, en el mismo estante.",
    ],
  },
  above: {
    cells: (a) => [a - COLS].filter((c) => c >= 0),
    es: "encima",
    hint: ["Above means one shelf up.", "Encima significa un estante más arriba."],
  },
  under: {
    cells: (a) => [a + COLS].filter((c) => c < 12),
    es: "debajo",
    hint: ["Under means one shelf down.", "Debajo significa un estante más abajo."],
  },
  "left of": {
    cells: (a) => (a % COLS ? [a - 1] : []),
    en: "to the left of",
    es: "a la izquierda",
    hint: [
      "Stay on the same shelf. Go one square to the left.",
      "Quédate en el mismo estante. Ve una casilla a la izquierda.",
    ],
  },
  "right of": {
    cells: (a) => (a % COLS < COLS - 1 ? [a + 1] : []),
    en: "to the right of",
    es: "a la derecha",
    hint: [
      "Stay on the same shelf. Go one square to the right.",
      "Quédate en el mismo estante. Ve una casilla a la derecha.",
    ],
  },
  between: {
    cells: (a, b) => [(a + b) / 2],
    es: "entre",
    hint: [
      "Between means in the middle, with one thing on each side.",
      "Entre significa en medio, con una cosa a cada lado.",
    ],
  },
};
const DIRECTIONS = {
  K: [
    [{ book: 5, lamp: 0, plant: 11 }, "lamp", "next to", "book"],
    [{ globe: 9, book: 0, lamp: 3 }, "book", "above", "globe"],
    [{ plant: 2, book: 8, globe: 5 }, "book", "under", "plant"],
    [{ backpack: 10, book: 1, lamp: 4 }, "book", "next to", "backpack"],
    [{ lamp: 6, plant: 8, book: 3 }, "plant", "above", "lamp"],
    [{ book: 1, backpack: 11, plant: 7 }, "backpack", "under", "book"],
    [{ plant: 6, globe: 0, lamp: 9 }, "globe", "next to", "plant"],
    [{ backpack: 8, lamp: 2, book: 11 }, "lamp", "above", "backpack"],
    [{ globe: 3, plant: 9, lamp: 4 }, "plant", "under", "globe"],
    [{ lamp: 2, backpack: 8, globe: 7 }, "backpack", "next to", "lamp"],
    [{ book: 10, globe: 1, plant: 4 }, "globe", "above", "book"],
    [{ lamp: 0, book: 10, backpack: 7 }, "book", "under", "lamp"],
  ],
  1: [
    [{ book: 5, lamp: 0, plant: 11 }, "lamp", "left of", "book"],
    [{ globe: 1, ruler: 8, plant: 6 }, "ruler", "right of", "globe"],
    [{ lamp: 4, plant: 6, book: 11 }, "book", "between", "lamp", "plant"],
    [{ notebook: 10, globe: 0, lamp: 3 }, "globe", "above", "notebook"],
    [{ plant: 7, ruler: 1, book: 8 }, "ruler", "left of", "plant"],
    [{ backpack: 9, book: 2, globe: 4 }, "book", "right of", "backpack"],
    [{ globe: 1, lamp: 3, notebook: 8 }, "notebook", "between", "globe", "lamp"],
    [{ ruler: 2, backpack: 8, plant: 5 }, "backpack", "under", "ruler"],
    [{ book: 8, plant: 10, lamp: 1 }, "lamp", "between", "book", "plant"],
    [{ lamp: 6, notebook: 0, backpack: 11 }, "notebook", "right of", "lamp"],
    [{ globe: 11, book: 5, ruler: 0 }, "book", "left of", "globe"],
    [{ plant: 9, globe: 2, backpack: 7 }, "globe", "next to", "plant"],
  ],
  "2-3": [
    [{ magnet: 5, battery: 0, globe: 7, book: 10 }, "battery", "between", "magnet", "globe"],
    [{ ruler: 9, magnet: 2, plant: 4, lamp: 7 }, "magnet", "right of", "ruler"],
    [{ notebook: 1, globe: 11, battery: 6, plant: 8 }, "globe", "left of", "notebook"],
    [{ lamp: 8, book: 10, ruler: 3, magnet: 5 }, "ruler", "between", "lamp", "book"],
    [{ battery: 7, plant: 0, notebook: 9, globe: 2 }, "plant", "under", "battery"],
    [{ globe: 10, magnet: 4, lamp: 1, book: 7 }, "magnet", "above", "globe"],
    [{ book: 0, notebook: 2, plant: 11, ruler: 5 }, "plant", "between", "book", "notebook"],
    [{ magnet: 6, lamp: 3, battery: 8, globe: 1 }, "lamp", "left of", "magnet"],
    [{ plant: 4, backpack: 10, ruler: 2, book: 7 }, "backpack", "right of", "plant"],
    [{ ruler: 9, battery: 11, globe: 0, notebook: 6 }, "globe", "between", "ruler", "battery"],
    [{ lamp: 3, magnet: 8, book: 5, plant: 10 }, "magnet", "under", "lamp"],
    [{ notebook: 8, plant: 2, globe: 11, battery: 5 }, "plant", "above", "notebook"],
  ],
};
function direction(band, [start, obj, place, a, b], i) {
  const P = PLACES[place];
  const cells = P.cells(start[a], start[b]).filter(
    (c) => !Object.entries(start).some(([k, at]) => k !== obj && at === c),
  );
  if (!cells.length) throw new Error(`Direction ${band}/${i + 1} has no free square`);
  const [en, es] = THINGS[obj];
  const placeEn = `${P.en || place} the ${THINGS[a][0]}${b ? ` and the ${THINGS[b][0]}` : ""}`;
  const placeEs = b ? `entre ${THINGS[a][1]} y ${THINGS[b][1]}` : `${P.es} ${THINGS[a][2]}`;
  return {
    id: `d${band}-${String(i + 1).padStart(2, "0")}`,
    kind: "one-step",
    scene: "lab",
    start,
    goal: [{ obj, cells }],
    terms: [place],
    say: t(`Put the ${en} ${placeEn}.`, `Pon ${es} ${placeEs}.`),
    hint: t(
      `Find the ${THINGS[a][0]} first. ${P.hint[0]}`,
      `Primero busca ${THINGS[a][1]}. ${P.hint[1]}`,
    ),
    explain: t(`Now the ${en} is ${placeEn}.`, `Ahora ${es} está ${placeEs}.`),
  };
}

// ── How to play, and what the student says or writes after the game ──
const YOUNG = ["K", "1"];
const RULES = {
  "word-search-adventure": (b) => [
    b === "2-3"
      ? t(
          "Read the clue. Find the word in the letters. Words go across or down.",
          "Lee la pista. Busca la palabra entre las letras. Las palabras van de lado o hacia abajo.",
        )
      : t(
          "Look at the picture and the word. Find the word in the letters.",
          "Mira la imagen y la palabra. Busca la palabra entre las letras.",
        ),
    t(
      "Tap the first letter. Then tap the last letter.",
      "Toca la primera letra. Luego toca la última.",
    ),
  ],
  "vocab-quest": () => [
    t(
      "First, tap a picture. Then tap its word.",
      "Primero, toca una imagen. Luego toca su palabra.",
    ),
    t("Next, put each meaning with its word.", "Después, pon cada significado con su palabra."),
    t(
      "Last, pick the word that fits the sentence.",
      "Al final, elige la palabra que va en la oración.",
    ),
  ],
  "word-bingo": () => [
    t(
      "Listen to Pip's clue. Tap the word that fits.",
      "Escucha la pista de Pip. Toca la palabra que encaja.",
    ),
    t("Get three in a row for BINGO.", "Consigue tres en fila para hacer BINGO."),
  ],
  "match-mania": () => [
    t("Tap two cards. Do they go together?", "Toca dos tarjetas. ¿Van juntas?"),
    t(
      "If not, remember where they are. Try again.",
      "Si no, recuerda dónde están. Prueba otra vez.",
    ),
    t("When you find a pair, say the word.", "Cuando encuentres una pareja, di la palabra."),
  ],
  "sound-word-studio": () => [
    t("Press Play to hear the word.", "Presiona Escuchar para oír la palabra."),
    t("Put the word parts in order.", "Pon las partes de la palabra en orden."),
    t("Then tap the part that sounds strongest.", "Luego toca la parte que suena más fuerte."),
  ],
  "direction-dash": () => [
    t(
      "Listen to Pip. Tap the thing. Then tap where it goes.",
      "Escucha a Pip. Toca la cosa. Luego toca dónde va.",
    ),
    t(
      "Press Check. You can move it and try again.",
      "Pulsa Comprobar. Puedes moverla y probar otra vez.",
    ),
  ],
};
const AFTER = {
  "word-search-adventure": [
    t(
      "Pick one word you found. Tell a friend about it.",
      "Elige una palabra que encontraste. Cuéntale a un amigo sobre ella.",
    ),
    "I found ___. It is ___.",
  ],
  "vocab-quest": [
    t(
      "Pick one new word. Use it to tell about your home or school.",
      "Elige una palabra nueva. Úsala para hablar de tu casa o tu escuela.",
    ),
    "I have a ___ at ___.",
  ],
  "word-bingo": [
    t(
      "Pick one word. Give a clue. Can a friend guess it?",
      "Elige una palabra. Da una pista. ¿Puede adivinarla un amigo?",
    ),
    "It can ___. It has ___.",
  ],
  "match-mania": [
    t(
      "Pick one pair. Say a sentence with the word.",
      "Elige una pareja. Di una oración con la palabra.",
    ),
    "I see a ___.",
  ],
  "sound-word-studio": [
    t(
      "Pick one word. Clap the parts and say them.",
      "Elige una palabra. Da una palmada por cada parte y dilas.",
    ),
    "___ has ___ parts.",
  ],
  "direction-dash": [
    t(
      "Look around your room. Tell a friend where to put one thing.",
      "Mira a tu alrededor. Dile a un amigo dónde poner una cosa.",
    ),
    "Put the ___ next to the ___.",
  ],
};
const transfer = (id, band) => {
  const [prompt, frame] = AFTER[id];
  const speak = YOUNG.includes(band);
  return {
    mode: speak ? "speak" : "write",
    prompt: speak ? prompt : t(`${prompt.en} Then write it.`, `${prompt.es} Luego escríbelo.`),
    frame,
    checks: speak
      ? ["I used a word from the game.", "I said it out loud."]
      : ["I used a word from the game.", "My sentence makes sense."],
    minWords: speak ? 1 : 4,
  };
};

export const EARLY_GAME_IDS = Object.keys(games);
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes("--check");
  const stale = [];
  for (const id of EARLY_GAME_IDS) {
    const file = path.join(root, `access-practice-lab/content/games/${id}.json`);
    const before = fs.readFileSync(file, "utf8");
    const doc = JSON.parse(before);
    for (const band of BANDS) {
      doc.rules[band] = RULES[id](band);
      doc.bands[band] = games[id](band);
      doc.transfer[band] = transfer(id, band);
    }
    const after = `${JSON.stringify(doc, null, 2)}\n`;
    if (JSON.stringify(JSON.parse(before)) === JSON.stringify(doc)) continue;
    if (check) stale.push(id);
    else fs.writeFileSync(file, after);
  }
  if (stale.length) {
    console.error(`Out of date: ${stale.join(", ")}. Run node tools/generate-early-games.mjs`);
    process.exit(1);
  }
  console.log(
    `Early studio games: ${EARLY_GAME_IDS.length} games for ${BANDS.join(", ")} ${check ? "are up to date" : "written"}.`,
  );
}
