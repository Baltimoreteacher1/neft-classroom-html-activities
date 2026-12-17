// Clue rules for the word games, used by the lesson generator and by the word collection in the browser.

/** True when the word has a picture to hide (an emoji, not a letter or an icon name). */
export const hasPicture = (icon) => /[^\x00-\x7f]/.test(String(icon || ""));

const stemsOf = (term) =>
  String(term)
    .toLowerCase()
    .split(/[\s-]+/)
    .filter((w) => w.length >= 5)
    .map((w) => w.slice(0, Math.max(4, w.length - 2)));

/** Hide a word (and its usual endings) inside a clue, so the clue never says its own answer. Null when it still would. */
export function clueWithout(term, text) {
  const body = String(term)
    .trim()
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    .replace(/[\s-]+/g, "[\\s-]+");
  const out = String(text).replace(
    new RegExp(`(?<![\\p{L}\\p{N}])${body}(?:s|es|d|ed|ing)?(?![\\p{L}\\p{N}])`, "giu"),
    "___",
  );
  return stemsOf(term).some((s) => out.toLowerCase().includes(s)) ? null : out;
}

/** True when a text says the word or a close form of it. */
export const namesWord = (term, text) => clueWithout(term, text) !== String(text);
