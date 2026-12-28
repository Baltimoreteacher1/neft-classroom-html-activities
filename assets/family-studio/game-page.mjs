/**
 * Tonight's Game, Unit 10: the lesson's questions, read from the family page they are already on.
 *
 * Unit 10 notes files hold no questions of their own. The page does: every multiple-choice problem carries both
 * languages, the right answer and a reason for each wrong one. Reading them here keeps one copy of the math.
 */

/* Problems left out: they lean on another problem or a table beside them, or they print the mystery's answer early. */
export const LEFT_OUT = {
  "10-1": ["That same planter"],
  "10-1-part2": ["Each person saves 2,920 gallons"],
  "10-3": ["The table shows 1 disc", "Use the pattern rule to complete the table", "What is the minimum number of steps to solve a FIVE-disc"],
  "10-3-part2": ["Using 'double and add one', how many moves"],
  "10-4": ["You are about to ride up a steep hill", "The rider makes 3 full pedal rotations", "With the chain on the 12-tooth gear"],
  "10-5": ["Same pattern."],
};
/* The problem that works out tonight's mystery. It is the last question, so nothing gives the ending away early. */
export const ANSWERS_MYSTERY = {
  "10-1-part2": "One person saves 8 gallons a day",
  "10-3": "What is the fewest number of moves",
  "10-4": "The pedal gear turns 48 teeth",
  "10-5": "The pattern unit circle-square-triangle repeats",
  "10-6": "Now stretch the September estimate",
};

const tidy = (s) => String(s || "").replace(/\s+/g, " ").trim();
/** Both languages of a page element. Null when it has words in only one of them. */
function words(node) {
  const en = node?.querySelector(".lang-en");
  const es = node?.querySelector(".lang-es");
  if (en && es) return tidy(es.textContent) ? { en: tidy(en.textContent), es: tidy(es.textContent) } : null;
  const same = tidy(node?.textContent);
  return same && !/\p{L}{2,}/u.test(same) ? { en: same, es: same } : null;
}
function list(box, name) {
  try {
    const kept = JSON.parse(box.getAttribute(name) || "[]");
    return Array.isArray(kept) ? kept : [];
  } catch {
    return [];
  }
}
/* "Check your choice." tells a student to look again on the page. In the game the answer is already showing. */
const reason = (s) => tidy(s).replace(/^(?:Check your choice|Revisa tu (?:respuesta|elección|opción))\.\s*/, "");

/** The page's multiple-choice problems, in the shape play.mjs gives the notes' own. */
export function pageQuestions(root, id) {
  const out = [];
  for (const box of root.querySelectorAll('.problem-section[data-problem-type="multiple-choice"] .mc-options')) {
    const q = words(box.closest(".problem-section").querySelector(".problem-stem"));
    if (!q || (LEFT_OUT[id] || []).some((start) => q.en.startsWith(start))) continue;
    const right = box.getAttribute("data-correct");
    const why = { en: tidy(box.getAttribute("data-explanation")), es: tidy(box.getAttribute("data-explanation-es")) };
    const [en, es] = [list(box, "data-choice-feedback"), list(box, "data-choice-feedback-es")];
    const options = [...box.querySelectorAll(".mc-option-label")].map((label) => {
      const value = label.querySelector("input")?.value;
      return { value, text: words(label.querySelector(".choice-text")) };
    });
    const correct = options.findIndex((o) => o.value === right);
    if (correct < 0 || options.length < 2 || options.some((o) => !o.text) || !why.en || !why.es) continue;
    out.push({
      q,
      choices: options.map((o) => o.text),
      correct,
      feedback: options.map((o) => (o.value === right ? { en: "", es: "" } : { en: reason(en[o.value]), es: reason(es[o.value]) })),
      why,
      last: Boolean(ANSWERS_MYSTERY[id] && q.en.startsWith(ANSWERS_MYSTERY[id])),
    });
  }
  return out;
}
