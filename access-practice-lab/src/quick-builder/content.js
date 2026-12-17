// Builds each game's own content shape (content/games/*.json) from a Quick Set. Every sentence shown to a student is
// the teacher's text plus a short fixed frame; no meaning is added here.
//
// gameFit() says, for each game, which words it can use and why the others stay out, so the builder never drops a word
// without saying so.
import { placeWords } from "../games/word-search-adventure-grid.js";
import { rng } from "../games/engine.js";
import { blank, fold, wordIn } from "./set.js";

export const GAMES = Object.freeze(["word-jeopardy", "mystery-word", "word-search-adventure", "word-tiles"]);
export const MYSTERY = Object.freeze({ min: 3, max: 9 });
export const SEARCH = Object.freeze({ min: 3, max: 10, perGrid: 5 });
export const TILES = Object.freeze({ min: 3, max: 14 });

const capitals = (w) => fold(w).toUpperCase();
const isAZ = (w) => /^[A-Z]+$/.test(capitals(w));
/** The band whose rules and look the engine uses. The games' own files start at 3-5 for two of the three. */
export const playBand = (set) => (set.band === "6-8" ? "6-8" : "3-5");
const both = (en, es = en) => ({ en, es });
/** A frame line. In a Spanish set the frame is Spanish in every language mode, like the words in it. */
const framer = (set) => (en, es) => (set.lang === "es" ? both(es) : both(en, es));
const vowels = (w) => [...fold(w).toLowerCase()].filter((c) => "aeiou".includes(c)).length;
const letters = (w) => [...w].filter((c) => /\p{L}/u.test(c)).length;
/** The example with the word blanked, or "" when the example does not use the word. */
const gap = (r) => (r.x && wordIn(r.x, r.w) ? blank(r.x, r.w) : "");

const SENTENCE = /[\s]+/;
export const tileWords = (r) => r.x.trim().split(SENTENCE).filter(Boolean);

/** Why a game leaves a word out: "" | "space" | "letters" | "long" | "short" | "no-example" | "long-example" | "short-example". */
export function leftOut(game, r) {
  if (game === "word-jeopardy") return "";
  if (game === "word-tiles") {
    const n = tileWords(r).length;
    return !n ? "no-example" : n > TILES.max ? "long-example" : n < TILES.min ? "short-example" : "";
  }
  const { min, max } = game === "mystery-word" ? MYSTERY : SEARCH;
  if (/[\s'’-]/.test(r.w)) return "space";
  // The letter keyboard and the hidden-letter fill are A to Z, so a word with ñ or a digit stays out.
  if (!isAZ(r.w)) return "letters";
  return r.w.length > max ? "long" : r.w.length < min ? "short" : "";
}
/** Two spellings that fold to the same capitals (año is out already; "el"/"él") cannot both be hidden. */
export function wordsFor(game, set) {
  const seen = new Set();
  return set.words.filter((r) => {
    if (leftOut(game, r)) return false;
    if (game !== "mystery-word" && game !== "word-search-adventure") return true;
    const k = capitals(r.w);
    return !seen.has(k) && seen.add(k);
  });
}
export const gameFit = (game, set) => {
  const used = wordsFor(game, set);
  return { game, used, out: set.words.filter((r) => !used.includes(r)).map((r) => ({ w: r.w, why: leftOut(game, r) || "same" })), ready: used.length >= (game === "word-jeopardy" ? 4 : 1) };
};

// ── Word Jeopardy ────────────────────────────────────────────────────────────
export function jeopardyContent(set) {
  const F = framer(set);
  const words = set.words;
  const n = words.length;
  const rows = Math.min(4, n);
  const at = (i) => words[((i % n) + n) % n];
  /** The answer first, then three other rows that `clash` does not rule out. Reading order is mixed by the game. */
  const pick = (r, i, text, clash = () => false) => {
    const rest = Array.from({ length: n - 1 }, (_, k) => at(i + k + 1)).filter((o) => o !== r && !clash(o));
    return [r, ...rest.slice(0, 3)].map((o) => both(text(o)));
  };
  const word = (r) => r.w;
  const meaning = (r) => blank(r.d, r.w);
  const starts = (r) => F(`The word starts with “${r.w[0]}”.`, `La palabra empieza con «${r.w[0]}».`);
  const means = (r) => F(`“${r.w}” means: ${r.d}`, `«${r.w}» significa: ${r.d}`);
  const clue = (id, i, parts) => ({ id: `${set.id}-${id}-${i + 1}`, value: (i + 1) * 100, answer: 0, ...parts });
  const column = (id, name, short, skill, list, make) => ({ name, short, skill, clues: list.slice(0, rows).map((r, i) => clue(id, i, make(r, words.indexOf(r)))) });
  const turn = (k) => Array.from({ length: n }, (_, i) => at(i + k));
  const shape = (r) => `${r.w[0].toLowerCase()}${letters(r.w)}`;
  const end = (r) => [...r.w].slice(-2).join("");

  const categories = [
    column("word", both("Name the word", "Di la palabra"), both("Word", "Palabra"), "vocabulary", turn(0), (r, i) => ({
      clue: F(`Which word means this? ${meaning(r)}`, `¿Qué palabra significa esto? ${meaning(r)}`),
      choices: pick(r, i, word),
      hint: starts(r),
      explain: means(r),
    })),
    column("mean", both("What does it mean?", "¿Qué significa?"), both("Meaning", "Significado"), "vocabulary", turn(rows), (r, i) => ({
      clue: F(`What does “${r.w}” mean?`, `¿Qué significa «${r.w}»?`),
      choices: pick(r, i, meaning),
      hint: gap(r) ? F(`Read it in a sentence: ${r.x}`, `Léela en una oración: ${r.x}`) : F("First rule out the meanings of the words you know.", "Primero descarta los significados de las palabras que conoces."),
      explain: means(r),
    })),
  ];
  const told = words.filter(gap);
  if (told.length >= rows)
    categories.push(
      column("gap", both("Finish the sentence", "Completa la oración"), both("Sentence", "Oración"), "reading", told, (r, i) => ({
        clue: both(gap(r)),
        choices: pick(r, i, word),
        hint: F(`The missing word means: ${meaning(r)}`, `La palabra que falta significa: ${meaning(r)}`),
        explain: both(r.x),
      })),
    );
  categories.push(
    column("count", both("Letter clues", "Pistas de letras"), both("Letters", "Letras"), "spelling", turn(1), (r, i) => ({
      clue: F(`This word starts with “${r.w[0]}” and has ${letters(r.w)} letters.`, `Esta palabra empieza con «${r.w[0]}» y tiene ${letters(r.w)} letras.`),
      choices: pick(r, i, word, (o) => shape(o) === shape(r)),
      hint: F(`It means: ${meaning(r)}`, `Significa: ${meaning(r)}`),
      explain: F(`Count the letters in “${r.w}”: ${letters(r.w)}.`, `Cuenta las letras de «${r.w}»: ${letters(r.w)}.`),
    })),
    column("end", both("Last letters", "Últimas letras"), both("Ending", "Final"), "spelling", turn(2), (r, i) => ({
      clue: F(`This word ends with “${end(r)}”.`, `Esta palabra termina en «${end(r)}».`),
      choices: pick(r, i, word, (o) => end(o).toLowerCase() === end(r).toLowerCase()),
      hint: F(`It means: ${meaning(r)}`, `Significa: ${meaning(r)}`),
      explain: F(`Look at the end of “${r.w}”: “${end(r)}”.`, `Mira el final de «${r.w}»: «${end(r)}».`),
    })),
  );
  // Words that share a shape can leave a letter clue with too few choices; that column is left off the board.
  const board = categories.filter((c) => c.clues.every((q) => q.choices.length >= Math.min(3, n)));
  const i = told.length ? words.indexOf(told[told.length - 1]) : n - 1;
  const last = words[i];
  const final = {
    id: `${set.id}-final`,
    category: both("The last word", "La última palabra"),
    clue: gap(last) ? F(`Which word finishes it? ${gap(last)}`, `¿Qué palabra la completa? ${gap(last)}`) : F(`Which word starts with “${last.w[0]}” and ends with “${end(last)}”?`, `¿Qué palabra empieza con «${last.w[0]}» y termina en «${end(last)}»?`),
    choices: pick(last, i, word, gap(last) ? undefined : (o) => o.w[0].toLowerCase() === last.w[0].toLowerCase() && end(o) === end(last)),
    answer: 0,
    hint: F(`It has ${letters(last.w)} letters.`, `Tiene ${letters(last.w)} letras.`),
    explain: means(last),
    why: {
      prompt: F("Which meaning fits your answer?", "¿Qué significado va con tu respuesta?"),
      choices: pick(last, i, meaning),
      answer: 0,
      hint: F("Think about how people use the word.", "Piensa en cómo se usa la palabra."),
      explain: means(last),
    },
  };
  return { categories: board, final };
}

// ── Mystery Word ─────────────────────────────────────────────────────────────
export function mysteryContent(set) {
  const F = framer(set);
  const used = [...wordsFor("mystery-word", set)].sort((a, b) => a.w.length - b.w.length);
  const tiers = Math.min(3, used.length);
  return {
    open: true, // any guess of the right length counts: a teacher's list is not a dictionary
    words: used.map((r, i) => ({
      id: `${set.id}-w${set.words.indexOf(r) + 1}`,
      tier: 1 + Math.floor((i * tiers) / used.length),
      word: capitals(r.w),
      show: r.w,
      es: "",
      clue: both(blank(r.d, r.w)),
      context: gap(r) ? both(gap(r)) : null,
      tip: F(`Count the vowels (a, e, i, o, u): this word has ${vowels(r.w)}.`, `Cuenta las vocales (a, e, i, o, u): esta palabra tiene ${vowels(r.w)}.`),
      morph: F(`It ends with ${capitals(r.w).slice(-2)}.`, `Termina en ${capitals(r.w).slice(-2)}.`),
      parts: [],
      explain: both(r.d),
    })),
  };
}

// ── Word Search ──────────────────────────────────────────────────────────────
const inside = (a, b) => a.includes(b) || b.includes(a) || a.includes([...b].reverse().join("")) || b.includes([...a].reverse().join(""));
const fits = (words, size, dirs) => {
  try {
    for (let seed = 1; seed <= 25; seed += 1) placeWords(words, size, dirs, rng(seed));
    return true;
  } catch {
    return false;
  }
};
export function searchContent(set) {
  const F = framer(set);
  const used = wordsFor("word-search-adventure", set);
  const dirs = set.band === "6-8" ? ["across", "down", "diag", "up"] : ["across", "down"];
  const caps = used.map((r) => capitals(r.w));
  const size = Math.max(set.band === "6-8" ? 8 : 7, ...caps.map((w) => w.length));
  // Spread the words evenly, and keep apart a word that hides inside another (plan, plant).
  const target = Math.max(1, Math.ceil(used.length / SEARCH.perGrid));
  const grids = Array.from({ length: target }, () => []);
  used.forEach((r, i) => {
    const open = [...grids].sort((a, b) => a.length - b.length).find((g) => g.length < SEARCH.perGrid && !g.some((o) => inside(capitals(o.w), caps[i])) && fits([...g.map((o) => capitals(o.w)), caps[i]], size, dirs));
    if (open) open.push(r);
    else grids.push([r]);
  });
  return {
    size,
    dirs,
    themes: grids.filter((g) => g.length).map((g, i) => ({
      id: `${set.id}-g${i + 1}`,
      title: both(set.title),
      pic: "",
      words: g.map((r) => ({
        id: `${set.id}-f${set.words.indexOf(r) + 1}`,
        word: capitals(r.w),
        show: r.w,
        pic: "",
        es: "",
        clue: both(blank(r.d, r.w)),
        context: gap(r) ? both(gap(r)) : null,
        tip: F(`Count the vowels (a, e, i, o, u): this word has ${vowels(r.w)}.`, `Cuenta las vocales (a, e, i, o, u): esta palabra tiene ${vowels(r.w)}.`),
      })),
    })),
  };
}

// ── Word Tiles ───────────────────────────────────────────────────────────────
/** Rounds for tiles.js. `words` is the shuffled tray: never already in order. */
export function tilesContent(set) {
  return wordsFor("word-tiles", set).map((r, i) => {
    const answer = tileWords(r);
    const random = rng(i + 7);
    let words = answer;
    for (let n = 0; n < 6 && words.join(" ") === answer.join(" "); n += 1)
      words = answer.map((t) => [random(), t]).sort((a, b) => a[0] - b[0]).map(([, t]) => t);
    return { id: `${set.id}-t${set.words.indexOf(r) + 1}`, word: r.w, clue: r.d, words, answer };
  });
}

/** The object views/games.js plays in place of content/games/<game>.json. Rules come from that file. */
export function gameContent(game, set, rules = {}) {
  const band = playBand(set);
  const make = { "word-jeopardy": jeopardyContent, "mystery-word": mysteryContent, "word-search-adventure": searchContent }[game];
  return { id: game, rules, bands: { [band]: make(set) } };
}
