// Pictures that belong to the text in front of the student: the activity's own vocabulary words that really appear in
// it, each with its word. When no word matches, nothing is shown; a picture about something else is worse than none.
import { el } from "./dom.js";

const MAX = 5;
const textOf = (v) =>
  typeof v === "string"
    ? v
    : Array.isArray(v)
      ? v.map(textOf).join(" ")
      : v && typeof v === "object"
        ? Object.values(v).map(textOf).join(" ")
        : "";

/** Does the word (or its plural) appear in the text as a whole word? */
export function mentions(text, term) {
  const body = String(term)
    .trim()
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    .replace(/[\s-]+/g, "[\\s-]+");
  return (
    Boolean(body) &&
    new RegExp(`(?<![\\p{L}\\p{N}])${body}(?:s|es|d|ed)?(?![\\p{L}\\p{N}])`, "iu").test(text)
  );
}

/** Words of `vocab` ([{term, icon}]) that have a picture and appear in `source` (any nested content), in order. */
export function topicWords(vocab, source) {
  const text = textOf(source);
  const seen = new Set();
  return (vocab || [])
    .filter(
      (v) => v?.term && v.icon && mentions(text, v.term) && !seen.has(v.icon) && seen.add(v.icon),
    )
    .slice(0, MAX);
}

export function topicPictures(vocab, source, label = "Pictures for this activity") {
  const words = topicWords(vocab, source);
  if (words.length < 2) return null;
  return el(
    "ul",
    { class: "at-pics", "aria-label": label },
    words.map((v) =>
      el(
        "li",
        null,
        el("span", { "aria-hidden": "true" }, v.icon),
        el("b", { lang: "en" }, v.term),
      ),
    ),
  );
}
