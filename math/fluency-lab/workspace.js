// "Show your work": the writing and drawing space sits open beside every practice problem and starts clean on each
// new one. It reuses the lab's own scratchpad, so writing here never counts as help. The long-division board is
// one press away for long-division problems (that opens the math tools, which does count).
import { t } from "./i18n.js";
import { resetScratchpad } from "./scratchpad-entry.js";
import { workCheckProblem } from "./work-check-ui.js";

const $ = (selector) => document.querySelector(selector);
let problemKey = "";
let openBoard = () => {};
let backgroundChosen = false;
let shown = null;

// The language button swaps the interface without showing the problem again.
document.addEventListener("click", (event) => {
  if (event.target.closest("#lang-toggle") && shown) requestAnimationFrame(() => workspaceProblem(shown));
});

function backgroundFor(question) {
  if (/coordinate|slope|quadrant|ordered pair|\(\s*[−-]?\d+\s*,\s*[−-]?\d+\s*\)/i.test(question)) return "coordinate";
  if (/(^|[(=+×÷−]\s*)[−-]\d/.test(question)) return "numberline";
  return /\d\s*[+−×÷]\s*\d/.test(question) ? "grid" : "lined";
}

const nudgeText = () =>
  shown?.canCheck ? t("Not yet. Write your steps below and press Check my work.") : t("Not yet. Check your work one line at a time.");

function ensureHead(panel) {
  let head = panel.querySelector(".ws-head");
  if (head) return head;
  head = document.createElement("div");
  head.className = "ws-head";
  head.innerHTML = `<p class="ws-problem"></p>
    <button type="button" class="outline-action ws-board" hidden></button>
    <p class="ws-nudge" role="status" aria-live="polite"></p>`;
  panel.querySelector("summary").after(head);
  head.querySelector(".ws-board").addEventListener("click", () => openBoard());
  panel.addEventListener("click", (event) => {
    if (event.target.closest("[data-scratchpad-bg], [data-scratchpad-action='background']")) backgroundChosen = true;
  });
  return head;
}

/** Called each time a problem is shown, including after a language change (the work is kept then). */
export function workspaceProblem({ item, key, timed, longDivisionBoard, canCheck }) {
  shown = { item, key, timed, longDivisionBoard, canCheck };
  const panel = $(".scratchpad-wrap");
  if (!panel || !item) return;
  panel.classList.add("ws-panel");
  const head = ensureHead(panel);
  head.querySelector(".ws-problem").textContent = `${t("Your problem")}: ${item.question}`;
  const board = head.querySelector(".ws-board");
  openBoard = longDivisionBoard || (() => {});
  board.hidden = !longDivisionBoard;
  board.textContent = t("Work it on the long-division board");
  workCheckProblem(item, { allowed: canCheck, fresh: key !== problemKey });
  const nudge = head.querySelector(".ws-nudge");
  if (key === problemKey) {
    if (nudge.textContent) nudge.textContent = nudgeText();
    return;
  }
  problemKey = key;
  nudge.textContent = "";
  const notes = $("#scratchpad");
  if (notes) notes.value = "";
  // Column work lines up on squared paper.
  resetScratchpad(backgroundChosen ? null : backgroundFor(item.question));
  // Timed sets and flash cards stay uncluttered: the space is there, closed.
  panel.open = !timed;
}

export function workspaceMiss() {
  const nudge = $(".ws-panel .ws-nudge");
  if (nudge) nudge.textContent = nudgeText();
}
