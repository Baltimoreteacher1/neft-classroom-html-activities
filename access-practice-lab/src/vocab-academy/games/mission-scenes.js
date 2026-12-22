// Illustration themes for the Vocabulary Arcade shelf and its progress route.
const SCENES = {
  "word-quest": "quest", "context-detective": "detective", "word-builder": "factory",
  "meaning-match": "studio", "word-sort": "strategy", "vocab-arena": "world",
  "sentence-lab": "factory", "word-connections": "expedition",
  "reading-mystery": "theater", "word-mastery": "bingo",
};
export const vocabScene = (id) => SCENES[id] || "quest";
