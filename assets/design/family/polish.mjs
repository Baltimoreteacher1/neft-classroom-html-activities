// Family Practice: long explanations read one sentence per line, extra sentences behind "More".
// The words and their order are unchanged; only their layout is.
const LONG = ".hw-answer-key-note, .coach-step-help";
const ALL = `${LONG}, .fp-steps li, .watch-for-list li`;
// A sentence ends at . ? ! before a capital. "A." choice letters and titles do not end one.
const BREAK = /(?<!\b(?:[A-Z]|Mr|Mrs|Dr|Sr|Sra|vs)\.)(?<=[.?!]["”»]?)\s+(?=["“«¿¡]?[A-ZÁÉÍÓÚÑ])/;

function lines(el) {
  if (el.children.length) return [];
  const parts = el.textContent.trim().split(BREAK);
  if (parts.length < 2) return [];
  const spans = parts.map((part) => {
    const span = document.createElement("span");
    span.className = "hw-line";
    span.textContent = `${part} `;
    return span;
  });
  el.replaceChildren(...spans);
  return spans;
}

// Each language folds on its own, so "More" always reveals text the reader can see.
function fold(target, spans) {
  const extra = spans.slice(2);
  if (!extra.length || target.textContent.split(/\s+/).length < 30) return;
  for (const span of extra) span.hidden = true;
  const button = document.createElement("button");
  button.type = "button";
  const lang = ["lang-en", "lang-es"].find((name) => target.classList.contains(name));
  button.className = lang ? `hw-more-btn ${lang}` : "hw-more-btn";
  // The label is drawn by CSS, so read-aloud never picks it up as part of the explanation.
  const label = lang === "lang-es" ? "Más" : "More";
  button.dataset.label = label;
  button.setAttribute("aria-label", label);
  button.setAttribute("aria-expanded", "false");
  button.addEventListener("click", () => {
    for (const span of extra) span.hidden = false;
    extra[0].tabIndex = -1;
    extra[0].focus({ preventScroll: true });
    button.remove();
  });
  if (lang) target.after(button);
  else target.append(button);
}

for (const box of document.querySelectorAll(ALL)) {
  const found = box.querySelectorAll(".lang-en, .lang-es");
  const targets = found.length ? [...found] : [box];
  for (const target of targets) {
    const spans = lines(target);
    if (box.matches(LONG)) fold(target, spans);
  }
}
