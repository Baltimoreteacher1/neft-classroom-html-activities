// The reviews each kind of LP lab block asks for. One definition: the registry generator and the pages both read it.
export const SPANISH_TARGETS = Object.freeze([{ dimension: "translation", lang: "es" }]);

/** A full lesson: Spanish, the language (WIDA/ELD) check, content and teaching, and accuracy for math and science. */
export const lessonTargets = (discipline) =>
  Object.freeze([
    ...SPANISH_TARGETS,
    { dimension: "language_qa" },
    { dimension: "pedagogy" },
    ...(["math", "science"].includes(discipline) ? [{ dimension: "math_science_accuracy" }] : []),
  ]);

/** Block groups, as the reviewer page and the generator name them. */
export const GROUP_LABEL = Object.freeze({
  cycle: "Learning Cycle lessons",
  lab: "Family coaching",
  mls: "Math Literacy Studio",
  quest: "Language Quest",
  packs: "Lesson packs",
  scaffold: "Scaffold Studio",
  talk: "Talk with a character",
  "es-strings": "Activity feedback in Spanish",
  "es-guide": "Activity directions in Spanish",
});
