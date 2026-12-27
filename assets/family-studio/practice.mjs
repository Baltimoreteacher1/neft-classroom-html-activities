// Decision aids only. The lesson still owns every input, attempt, hint and saved result.
import { bi, el } from "./kit.mjs";

function button(copy) {
  const b = el("button", "", copy);
  b.type = "button";
  return b;
}

// Keep radios available even when crossed out. A student can always change their mind.
function addElimination(options) {
  const choices = [...options.querySelectorAll(".mc-option-label")];
  if (choices.length < 2 || choices.length > 6 || options.dataset.fsEliminate) return;
  options.dataset.fsEliminate = "ready";
  if (choices.some((label) => label.querySelector(".choice-text")?.textContent.trim().length > 5)) options.classList.add("fs-long");
  const box = el("details", "fs-eliminate fm-no-print");
  const summary = el("summary", "", bi("Rule out", "Descartar"));
  const row = el("div", "fs-marks");
  const tip = el("p", "fs-rule-tip", bi("Tap a letter to cross it out. Tap again to undo.", "Toca una letra para tacharla. Vuelve a tocarla para deshacerlo."));
  box.append(summary, tip, row);
  options.before(box);
  const refresh = () => {
    const labels = [...options.querySelectorAll(".mc-option-label")];
    row.replaceChildren();
    for (const [i, label] of labels.entries()) {
      const b = button(String.fromCharCode(65 + i));
      const input = label.querySelector("input");
      if (!input) continue;
      b.setAttribute("aria-pressed", String(label.hasAttribute("data-crossed")));
      b.disabled = input.checked;
      b.addEventListener("click", () => {
        b.setAttribute("aria-pressed", String(label.toggleAttribute("data-crossed")));
      });
      row.append(b);
    }
  };
  box.addEventListener("toggle", () => { if (box.open) refresh(); });
  options.addEventListener("change", (event) => {
    event.target.closest(".mc-option-label")?.removeAttribute("data-crossed");
    if (box.open) refresh();
  });
  options.closest(".problem-section")?.querySelector(".btn-check-one")?.addEventListener("click", () => {
    box.open = false;
  });
}

// Prefer corrected or uncertain answers. If there are none, offer just one
// solved problem. Units without a trail still have the active problem list.
function reviewCards() {
  const cards = [];
  let fallback;
  const sections = window.fpGetAllActiveProblems?.() ?? document.querySelectorAll("#hw_panel_check .problem-section");
  for (const section of sections) {
    if (!section.classList.contains("correct")) continue;
    const stem = section.querySelector(".problem-stem");
    const options = section.querySelector(".mc-options");
    if (!stem || !options?.dataset.explanation) continue;
    const selected = options.querySelector("input:checked");
    if (!selected || selected.value !== options.dataset.correct) continue;
    const key = section.id.replace("problem_", "");
    const dot = document.querySelector(`#fp_sets_nav [data-trail="${CSS.escape(key)}"]`);
    const card = { stem, options };
    fallback ??= card;
    if (dot?.dataset.state === "fixed" || section.querySelector(".hw-sure-next [data-why]")) cards.push(card);
  }
  return cards.length || !fallback ? cards : [fallback];
}

function renderReview(head) {
  head.querySelector(".fs-recall")?.remove();
  const cards = reviewCards();
  if (!cards.length) return;
  const deck = el("details", "fs-recall fm-no-print");
  const summary = el("summary", "", bi("Try again from memory", "Inténtalo de memoria"));
  const card = el("div", "fs-recall-card");
  deck.append(summary, card);
  head.append(deck);
  let index = 0;
  function show() {
    const { stem, options } = cards[index];
    const prompt = el("p", "fs-recall-prompt");
    prompt.tabIndex = -1;
    // Copy math formatting and language spans, without glossary buttons or duplicate IDs.
    const copy = (from, to) => {
      for (const node of from.childNodes) {
        if (node.nodeType === 3) to.append(node.textContent);
        else if (node.matches?.("span.lang-en, span.lang-es, sup, sub, br, em, strong")) {
          const child = el(node.localName, node.classList.contains("lang-es") ? "lang-es" :
            node.classList.contains("lang-en") ? "lang-en" : "");
          if (node.lang) child.lang = node.lang;
          to.append(child);
          copy(node, child);
        } else if (node.nodeType === 1 && !node.hidden && !node.matches('[aria-hidden="true"]')) copy(node, to);
      }
    };
    copy(stem, prompt);
    const tip = el("p", "", bi("Say your answer and explain how you know.", "Di tu respuesta y explica cómo lo sabes."));
    const choices = el("details", "fs-recall-options");
    choices.append(el("summary", "", bi("See choices", "Ver opciones")));
    const list = el("ol");
    list.type = "A";
    for (const text of options.querySelectorAll(".mc-option-label .choice-text")) {
      const item = el("li");
      copy(text, item);
      list.append(item);
    }
    choices.append(list);
    const reveal = button(bi("Check my thinking", "Comparar mi idea"));
    const result = el("div", "fs-reason");
    result.setAttribute("role", "status");
    const next = index + 1 < cards.length
      ? button(bi("Next card →", "Otra tarjeta →"))
      : button(bi("Finish review", "Terminar el repaso"));
    next.hidden = true;
    reveal.onclick = () => {
      const { explanation, explanationEs } = options.dataset;
      result.innerHTML = bi(explanation, explanationEs);
      reveal.hidden = true;
      next.hidden = false;
      next.focus({ preventScroll: true });
    };
    next.onclick = () => {
      if (++index === cards.length) {
        deck.open = false;
        index = 0;
        summary.focus();
      }
      show();
    };
    card.replaceChildren(tip, prompt, choices, reveal, result, next);
    if (cards.length > 1) card.prepend(el("strong", "", bi(`Card ${index + 1} of ${cards.length}`, `Tarjeta ${index + 1} de ${cards.length}`)));
    if (deck.open) prompt.focus();
  }
  deck.addEventListener("toggle", () => { if (deck.open) show(); });
}

export function preparePractice() {
  const panel = document.getElementById("hw_panel_check");
  if (!panel || panel.dataset.fsReady) return;
  panel.dataset.fsReady = "true";
  panel.querySelectorAll(".problem-section .mc-options").forEach(addElimination);
  const head = document.querySelector("#hw_panel_improve .fp-head");
  if (!head) return;
  const update = () => {
    if (document.body.dataset.activeTab === "improve") renderReview(head);
  };
  new MutationObserver(update).observe(document.body, { attributes: true, attributeFilter: ["data-active-tab"] });
  update();
}
