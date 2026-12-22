// The Singing Mural: how a sentence is built in each language. Pure functions, shared with the narration builder.
const join = (syllables) => syllables.join("");
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** "The red dog" / "El perro rojo": English puts the color first, Spanish puts the thing first. */
export function parts(color, thing, lang) {
  if (lang === "es") {
    const adjective = color[thing.g];
    return [
      { role: "art", syl: [thing.g === "f" ? "La" : "El"] },
      { role: "thing", syl: thing.es },
      { role: "color", syl: adjective },
    ];
  }
  return [
    { role: "art", syl: ["The"] },
    { role: "color", syl: color.en },
    { role: "thing", syl: thing.en },
  ];
}
export const phrase = (color, thing, lang) => parts(color, thing, lang).map((p) => join(p.syl)).join(" ");
export const verbWord = (verb, lang) => join(verb[lang]);
export const sentence = (color, thing, verb, lang) =>
  `${cap(phrase(color, thing, lang))} ${verbWord(verb, lang)}.`;
