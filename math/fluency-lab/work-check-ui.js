// The "Check my work" button and its line-by-line marks under the writing box. Hints grow while the same line stays
// wrong: the line, then where to look, then a worked step. Checking counts as help (the "vc-help" event app.js hears).
import { getLang, t } from "./i18n.js";
import { checkLines } from "./work-check.js";

const $ = (selector) => document.querySelector(selector);
const misses = new Map();
let question = "";
let ui = null;

// Strings passed to t() by variable (titles here, hints and place names from work-check.js), listed for the Spanish
// coverage test.
export const WORK_CHECK_I18N_KEYS = [
  "This line is true.",
  "Check this line.",
  "This does not match the line above. Is it a side calculation?",
  "Not checked.",
  "This is rounded. Use ≈ instead of =.",
  "There is something left over. Write the remainder with R.",
  "Each side of = must be equal. Start a new line for each step.",
  "Put your answer in the answer box to check it.",
  "ones",
  "tens",
  "hundreds",
  "thousands",
  "ten thousands",
  "Check the sign. Should this be above zero or below zero?",
  "Check the operation sign. Did you do the operation the line shows?",
  "In a column where the top digit is smaller, regroup. Do not flip the digits.",
  "That is one group too many or too few. Count the groups again.",
  "Check place value. About how big should this be?",
  "Check the regrouping: a ten or a hundred was carried or borrowed wrong.",
  "Very close. Count that part again.",
  "What is left must be smaller than the divisor. One more group fits.",
  "Multiply the quotient by the divisor, then add the remainder. Does it give the number you started with?",
  "This line changes the answer to the equation. Do the same thing to both sides.",
];

const TITLES = {
  ok: ["✓", "This line is true."],
  wrong: ["✗", "Check this line."],
  differs: ["?", "This does not match the line above. Is it a side calculation?"],
  rounded: ["?", "This is rounded. Use ≈ instead of =."],
  leftover: ["?", "There is something left over. Write the remainder with R."],
  answer: ["→", "Put your answer in the answer box to check it."],
  unchecked: ["–", "Not checked."],
};

function build() {
  const notes = $("#scratchpad");
  if (ui || !notes) return ui;
  const button = document.createElement("button");
  button.type = "button";
  button.className = "primary-action wc-check";
  const list = document.createElement("ul");
  list.className = "wc-list";
  list.setAttribute("aria-live", "polite");
  notes.after(button, list);
  button.addEventListener("click", run);
  // Marks describe what was checked; editing the work clears them.
  notes.addEventListener("input", () => list.replaceChildren());
  ui = { notes, button, list };
  return ui;
}

function openStep() {
  const next = [$("#show-hint"), $("#guided-next-step")].find((el) => el && !el.disabled && el.offsetParent !== null);
  next?.click();
}

function row(result) {
  const item = document.createElement("li");
  item.className = `wc-row wc-${result.status}`;
  const [mark, title] = TITLES[result.status];
  const head = document.createElement("p");
  head.textContent = `${mark} ${t("Line {n}", { n: result.n })}: ${result.line} — ${t(title)}`;
  item.append(head);
  if (result.status !== "wrong") return item;
  const seen = (misses.get(`${result.n}`) || 0) + 1;
  misses.set(`${result.n}`, seen);
  const hint = result.nudge ? result.nudge[getLang() === "es" ? "es" : "en"] : result.key ? t(result.key) : "";
  const extra = [hint];
  if (seen > 1 && result.place) extra.push(t("Look at the {place} place.", { place: t(result.place) }));
  for (const text of extra.filter(Boolean)) {
    const p = document.createElement("p");
    p.textContent = text;
    item.append(p);
  }
  if (seen > 2) {
    const step = document.createElement("button");
    step.type = "button";
    step.className = "outline-action wc-step";
    step.textContent = t("Open a worked step");
    step.addEventListener("click", openStep);
    item.append(step);
  }
  return item;
}

function run() {
  const results = checkLines(ui.notes.value, question);
  if (!results.length) {
    const empty = document.createElement("li");
    empty.textContent = t("Write one step on each line, then press Check my work.");
    ui.list.replaceChildren(empty);
    return;
  }
  document.dispatchEvent(new CustomEvent("vc-help"));
  ui.list.replaceChildren(...results.map(row));
}

/** Called with each problem. `allowed` is false in checkups and wherever help is switched off. */
export function workCheckProblem(item, { allowed, fresh }) {
  if (!build()) return;
  question = item.question;
  if (fresh) misses.clear();
  ui.list.replaceChildren();
  ui.button.hidden = !allowed;
  ui.button.textContent = t("Check my work");
  ui.notes.placeholder = t("Write one step on each line, like 40 + 7 = 47");
}
