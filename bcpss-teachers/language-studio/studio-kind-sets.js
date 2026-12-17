// Which activity kinds need special care from the shell (the player and the lesson steps both read these).

// Activities that already have their own recorder: no second one in My tools.
export const SAYS_ALREADY = new Set(["speak_and_record", "say_it_back"]);

// Activities where the vocabulary word is the thing being tested: no word popups inside them.
export const TESTS_WORDS = new Set([
  "quiz",
  "cloze",
  "match",
  "word_sort",
  "exit_check",
  "unscramble",
  "clue_game",
  "error_analysis",
  "listen_and_show",
  "say_it_back",
  "mission_escape",
  "dictogloss",
  "cognate_detective",
  "morph_lab",
  "point_and_say",
  "sequence",
  "secret_word",
  "sentence_bridge",
  "picture_reveal",
]);

// Of those, the activities that ask for a word's meaning: My tools keeps the meanings closed there.
export const TESTS_MEANINGS = new Set([
  "quiz",
  "cloze",
  "match",
  "word_sort",
  "exit_check",
  "clue_game",
  "mission_escape",
  "cognate_detective",
  "morph_lab",
  "secret_word",
  "picture_reveal",
]);
