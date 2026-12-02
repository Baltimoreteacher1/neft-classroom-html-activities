// What a student sees after a wrong choice, built only from what the item's author already wrote:
//   - the note for each wrong option the student picked (`item.distractors`), shown next to that option's own words;
//   - when the same kind of mistake (`item.meta.misconceptions`) happens again in this practice session, one short
//     nudge toward the next support on the item's own ladder (clue, language support, mentor model).
// Pure logic, no DOM, no storage: the session already keeps every checked attempt, so repeats are counted from it and
// nothing new is saved or sent. The tag text is a teacher-facing label and is never shown to the student.
//
// The notes and the nudge are English. The author's notes are English-only content, and the nudge sentences below are
// lab-team wording that has had no human review; the canvas marks both `data-i18n-skip` so a Spanish page does not
// machine-translate them.

const CHOICE_TYPES = new Set(["multiple-choice", "listening-response", "multiple-select"]);
const SUPPORT_KEYS = ["clue", "frame", "model"];
export const NUDGE_AFTER = 2; // checked wrong answers of one kind before the nudge appears

const picked = (response) =>
  Array.isArray(response) ? response : typeof response === "string" ? [response] : [];

/** The wrong options a response picked, with the author's note and tag for each. Empty for non-choice items. */
export function wrongPicks(item, response) {
  if (!CHOICE_TYPES.has(item?.type)) return [];
  const answer = [].concat(item.answer ?? []);
  return picked(response)
    .filter((id) => !answer.includes(id))
    .map((id) => ({
      id,
      text: item.options?.find((o) => o.id === id)?.text || "",
      note: typeof item.distractors?.[id] === "string" ? item.distractors[id].trim() : "",
      tag:
        typeof item.meta?.misconceptions?.[id] === "string"
          ? item.meta.misconceptions[id].trim()
          : "",
    }));
}

/** Notes for a miss: one line per wrong pick that has a note. */
export const missNotes = (item, response) => wrongPicks(item, response).filter((p) => p.note);

/** How many checked wrong answers in this session carried `tag` (each attempt counts once, however many options). */
export function tagMisses(items, attempts, tag) {
  if (!tag) return 0;
  let n = 0;
  for (const item of items || []) {
    for (const a of attempts?.[item.id] || []) {
      if (a?.status === "correct") continue;
      if (wrongPicks(item, a?.response).some((p) => p.tag === tag)) n += 1;
    }
  }
  return n;
}

/** The tag to nudge about for this attempt: a tag on the current miss that has now happened NUDGE_AFTER times or more. */
export function repeatedTag(items, attempts, item, response) {
  for (const p of wrongPicks(item, response)) {
    if (p.tag && tagMisses(items, attempts, p.tag) >= NUDGE_AFTER) return p.tag;
  }
  return "";
}

// Plain-language families for the author's free-text tags. Ordered: first match wins. Each line is about HOW to check,
// never about the tag, and never gives an answer. A tag that matches nothing gets the generic line.
const FAMILIES = [
  { re: /^(adds (?!instead)|invents\b)|\bnot (said|in the|mentioned|made|stated)\b/i, line: "Some choices add something that was never said. For each choice, can you find it in the text or hear it in the clip?" },
  { re: /\b(order|later (step|event|warning)|wrong time|steps|time of|earlier moment|first)\b/i, line: "Check the order. Look for words like first, then, after and finally." },
  { re: /^(reverses|contradicts)\b/i, line: "Check the direction. Does the choice say the same thing as the text, or the opposite?" },
  { re: /^(mixes up|credits|attaches|swaps|talks to|gives|reads the wrong|picks the wrong)\b.*\b(speaker|character|person|writer|company|companies|people|row|column|group|place)/i, line: "Check who or which one the question asks about. Match each choice to the right person, row or place first." },
  { re: /^(mistakes|uses|picks|mixes up an?)\b.*\b(claim|reason|evidence|fact|opinion|plan|background)\b/i, line: "Check what each part does. A claim says what is true. A reason or evidence explains why." },
];
const GENERIC = "Your last answers went wrong in a similar way. A support can help you see why.";

/** The nudge sentence for a tag. */
export const nudgeLine = (tag) => FAMILIES.find((f) => f.re.test(tag))?.line || GENERIC;

/**
 * The nudge for a repeated tag: its sentence, and the next support the learner has not opened on this item
 * (supports unlock in order: `tierEver + 1`). `support` is null when the item has none left to open.
 */
export function nudgeFor(tag, item, tierEver = 0) {
  if (!tag) return null;
  const tier = tierEver + 1;
  const key = SUPPORT_KEYS[tier - 1];
  return { line: nudgeLine(tag), tier: key && item?.support?.[key] ? tier : null };
}
