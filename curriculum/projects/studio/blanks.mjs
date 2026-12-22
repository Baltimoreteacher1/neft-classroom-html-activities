/** Unfilled blanks in a sentence starter. A box that still has one is a started answer, not a finished one. */
export const BLANK = /_{3,}/;
export const isWritten = (value) => String(value ?? "").trim().length > 0 && !BLANK.test(value);
export const countBlanks = (value) => (String(value ?? "").match(/_{3,}/g) || []).length;
export function firstBlank(text, from) {
  const found = /_{3,}/.exec(text.slice(from));
  return found ? [from + found.index, from + found.index + found[0].length] : null;
}
