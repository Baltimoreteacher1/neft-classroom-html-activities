// The four games' names and one-line invitations, shared by the builder and the student page.
/** Finished and saved games of teacher sets on this device (src/quick-builder/store.js). */
export const PLAY_KEY = "accessPracticeLabLocal:v1:quickPlay";
export const GAME_NAMES = Object.freeze({
  "word-jeopardy": { name: ["Word Jeopardy", "Jeopardy de palabras"], line: ["Pick a square. Answer the clue.", "Elige una casilla. Responde la pista."], color: "gold" },
  "mystery-word": { name: ["Mystery Word", "Palabra misteriosa"], line: ["Find the hidden word, letter by letter.", "Descubre la palabra escondida, letra por letra."], color: "green" },
  "word-search-adventure": { name: ["Word Search", "Sopa de letras"], line: ["Read the clue. Spot the word.", "Lee la pista. Encuentra la palabra."], color: "teal" },
  "word-tiles": { name: ["Word Tiles", "Fichas de palabras"], line: ["Put the sentence in order.", "Ordena la oración."], color: "orange" },
});
export const WHY_OUT = Object.freeze({
  space: ["has a space or a mark", "tiene un espacio o un signo"],
  letters: ["uses a letter or number this game does not have", "usa una letra o un número que este juego no tiene"],
  long: ["is too long", "es demasiado larga"],
  short: ["is too short", "es demasiado corta"],
  same: ["has the same letters as another word", "tiene las mismas letras que otra palabra"],
  "no-example": ["has no example sentence", "no tiene oración de ejemplo"],
  "long-example": ["has a long example sentence", "tiene una oración de ejemplo larga"],
  "short-example": ["has an example of only one or two words", "tiene un ejemplo de solo una o dos palabras"],
});
