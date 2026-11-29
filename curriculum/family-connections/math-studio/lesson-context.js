/** Family inquiry URLs carry only an authored lesson, context and language. */
export const studioPath = "/curriculum/family-connections/math-studio/";

export const familyWorlds = {
  household: { en: "Use something at home", es: "Usen algo de casa" },
  example: { en: "Use the example", es: "Usen el ejemplo" },
};

export function familyLesson(manifest, id) {
  const match = /^([1-9][0-9]*-[1-9][0-9]*)(?:-part2)?$/.exec(id ?? "");
  if (!match || !Object.hasOwn(manifest?.lessons ?? {}, match[1])) return null;
  return { id, canonical: match[1], record: manifest.lessons[match[1]] };
}

export function familyStudioHref(lesson, world, lang) {
  return `${studioPath}?${new URLSearchParams({ lesson, world, lang })}`;
}
