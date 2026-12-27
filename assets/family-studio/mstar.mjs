// A short, ungraded rehearsal. No form fields, answer-store writes or lesson completion events.
import { bi, el, esc, langMode, lessonId } from "./kit.mjs";

export const hasWorksheet = (id) => /^[2-9]-\d+$/.test(id);
const styles = new URL("./mstar.css", import.meta.url).href;
const text = (node) => {
  const en = node.querySelector(".lang-en");
  const es = node.querySelector(".lang-es");
  return en && es ? bi(en.textContent, es.textContent) : esc(node.textContent);
};

// Prefer a challenge outside the default set that makes sense without a diagram.
export function itemPriority(set, stem) {
  const order = ["deeper", "more", "apply", "confidence"];
  const needsContext = /shown|picture|diagram|below|graph|table|model|image|above|figure|grid|dot plot|number line|display|the pattern rule|the rider makes|a different gym|here/i.test(stem);
  const level = order.indexOf(set);
  return (level < 0 ? order.length : level) + (needsContext ? 10 : 0);
}

// Some lessons are split over several nights. Never borrow the parent lesson's
// item or worksheet: part 4, for example, can cover a completely different skill.
function lessonQuestion() {
  const sections = [...document.querySelectorAll("#hw_panel_check .problem-section[data-problem-type='multiple-choice']")];
  const rank = (s) => itemPriority(s.dataset.setId, s.querySelector(".problem-stem .lang-en")?.textContent || "");
  for (const section of sections.sort((a, b) => rank(a) - rank(b))) {
    const stem = section.querySelector(".problem-stem");
    const options = section.querySelector(".mc-options");
    if (!stem || !options?.dataset.explanation) continue;
    const labels = [...options.querySelectorAll(".mc-option-label")];
    const correct = labels.findIndex((label) => label.querySelector("input")?.value === options.dataset.correct);
    if (correct < 0) continue;
    // Labels are shuffled. Authored feedback is indexed by input value, not position.
    const en = JSON.parse(options.dataset.choiceFeedback || "[]");
    const es = JSON.parse(options.dataset.choiceFeedbackEs || "[]");
    const feedback = labels.map((label) => {
      const key = label.querySelector("input").value;
      if (!en[key] || !es[key] || en[key] === options.dataset.explanation) return "";
      return bi(en[key], es[key]);
    });
    return {
      feedback,
      stem: text(stem),
      choices: labels.map((label) => text(label.querySelector(".choice-text"))),
      correct,
      explanation: bi(options.dataset.explanation, options.dataset.explanationEs),
    };
  }
}

// An independent two-part item for the GCF application night. The second
// question distinguishes an equal grouping from proof that it is the greatest.
function gcf() {
  return [
    {
      stem: bi("A club packs 32 pencils and 56 stickers into identical kits. It uses everything. What is the greatest number of kits?",
        "Un club reparte 32 lápices y 56 calcomanías en paquetes idénticos. No sobra nada. ¿Cuál es el mayor número de paquetes?"),
      choices: ["4", "8", "16", "24"],
      correct: 1,
      feedback: [
        bi("Four works. Can you split every kit in half?", "Cuatro funciona. ¿Puedes dividir cada paquete en dos?"),
        "",
        bi("Try dividing 56 stickers among 16 kits. Is there a remainder?", "Reparte 56 calcomanías en 16 paquetes. ¿Hay un residuo?"),
        bi("24 is the difference. Does it divide 32 evenly?", "24 es la diferencia. ¿Divide a 32 sin residuo?"),
      ],
      explanation: bi("8 kits work. Each gets 4 pencils and 7 stickers.", "Se pueden hacer 8 paquetes de 4 lápices y 7 calcomanías cada uno."),
    },
    {
      stem: bi("Which fact proves you cannot make more identical kits?", "¿Qué dato demuestra que no puedes hacer más paquetes idénticos?"),
      choices: [
        bi("32 and 56 are both even.", "32 y 56 son pares."),
        bi("32 + 56 = 88.", "32 + 56 = 88."),
        bi("The only factors shared by 32 and 56 are 1, 2, 4 and 8.", "Los únicos factores comunes de 32 y 56 son 1, 2, 4 y 8."),
      ],
      correct: 2,
      feedback: [
        bi("That proves two kits work. How can you rule out larger numbers?", "Eso demuestra que dos paquetes funcionan. ¿Cómo descartas números mayores?"),
        bi("The total counts all the supplies. The number of kits must divide each quantity.", "El total cuenta todos los materiales. El número de paquetes debe dividir cada cantidad."),
      ],
      explanation: bi("The largest shared factor is 8. A larger number would leave pencils or stickers over.", "El mayor factor común es 8. Con más paquetes sobrarían lápices o calcomanías."),
    },
  ];
}

// Use the same authored evidence-based item as the lesson and printable sheet.
// Those items are English only. Keep bilingual practice available in family modes.
async function questions(id, fallback, useEnglish) {
  if (id === "6-8-part4") return gcf();
  if (useEnglish) {
    try {
      const response = await fetch("/lessons/" + id + "/config.json", { signal: AbortSignal.timeout(3500) });
      if (response.ok) {
        const config = await response.json();
        const item = (config.reflect?.mstarPractice || config.mstarPractice)?.find((q) => q.type === "ebsr");
        if (item) return [item.partA, item.partB].map((part) => ({
          stem: esc(part.stem),
          choices: part.choices.map(esc),
          correct: part.correctIndex,
          feedback: part.choiceFeedback?.map(esc),
          explanation: esc(part.explanation),
        }));
      }
    } catch { /* A slow or unavailable connection still leaves the lesson's own item. */ }
  }
  return [fallback];
}

function action(label, run) {
  const button = el("button", "ms-action", label);
  button.type = "button";
  button.onclick = run;
  return button;
}

function runRound(card, items, body) {
  const label = (part) => el("strong", "ms-label", bi("Part " + part, "Parte " + part));
  const finish = () => {
    const done = el("p", "ms-result", bi("Practice complete. Your lesson progress stays the same.", "Práctica completa. Tu progreso en la lección sigue igual."));
    const close = action(bi("Back to the lesson", "Volver a la lección"), () => {
      card.open = false;
      card.querySelector("summary").focus();
    });
    body.append(done, close);
    done.tabIndex = -1;
    done.focus({ preventScroll: true });
    close.scrollIntoView({ block: "nearest" });
  };

  function explain() {
    const prompt = el("p", "ms-question", bi("How do you know? Tell someone or write one step on paper that supports your answer.",
      "¿Cómo lo sabes? Cuéntaselo a alguien o escribe en papel un paso que justifique tu respuesta."));
    const compare = action(bi("Compare reasoning", "Comparar razonamientos"), () => {
      compare.replaceWith(el("p", "ms-proof", items[0].explanation));
      finish();
    });
    body.append(label("B"), prompt, compare);
    compare.focus({ preventScroll: true });
    compare.scrollIntoView({ block: "nearest" });
  }

  function part(index) {
    const item = items[index];
    const prompt = el("p", "ms-question", item.stem);
    const group = el("div", "ms-choices");
    const feedback = el("p", "ms-note");
    feedback.setAttribute("role", "status");
    body.append(label(index ? "B" : "A"), prompt, group, feedback);
    const check = action(bi("Check answer", "Comprobar respuesta"), () => {
      const selected = group.querySelector('[aria-pressed="true"]');
      const i = [...group.children].indexOf(selected);
      if (i !== item.correct) {
        feedback.innerHTML = item.feedback?.[i] || bi("Try again. Which detail in the question rules this choice out?", "Inténtalo de nuevo. ¿Qué dato de la pregunta descarta esta opción?");
        check.disabled = true;
        feedback.scrollIntoView({ block: "nearest" });
        return;
      }
      group.replaceWith(el("p", "ms-answer", "✓ " + item.choices[i]));
      feedback.remove();
      check.remove();
      if (items.length === 1) return explain();
      if (index === 0) return part(1);
      body.append(el("p", "ms-proof", items.map((q) => q.explanation).join(" ")));
      finish();
    });
    check.disabled = true;
    for (const choice of item.choices) {
      const b = action('<span>' + choice + '</span>', () => {
        if (b.getAttribute("aria-pressed") === "true") return;
        for (const option of group.children) option.setAttribute("aria-pressed", String(option === b));
        feedback.textContent = "";
        check.disabled = false;
      });
      b.setAttribute("aria-pressed", "false");
      group.append(b);
    }
    body.append(check);
    if (index) {
      prompt.tabIndex = -1;
      prompt.focus();
      prompt.scrollIntoView({ block: "nearest" });
    }
  }
  body.replaceChildren();
  part(0);
}

export function mountMstar() {
  const hero = document.querySelector(".hw-hero");
  if (!hero || document.getElementById("fs-mstar")) return;
  const id = lessonId() || location.pathname.split("/")[2];
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = styles;
  document.head.append(link);
  const card = el("details", "fm-no-print");
  card.id = "fs-mstar";
  const summary = el("summary", "", '<span class="ms-star" aria-hidden="true">★</span>' +
    '<strong>' + bi("MSTAR practice", "Práctica MSTAR") + '</strong>' +
    '<span class="ms-tag">' + bi("Optional", "Opcional") + '</span>');
  const intro = el("p", "ms-intro", bi("One two-part question. No grade. This is practice, not an official Maryland test item.",
    "Una pregunta de dos partes, sin nota. Es una práctica, no una pregunta oficial del examen de Maryland."));
  const slot = el("div", "");
  card.append(summary, intro, slot);
  hero.after(card);
  if (hasWorksheet(id)) {
    const sheet = el("a", "", bi("Printable worksheet (English)", "Hoja para imprimir (inglés)"));
    sheet.href = "/lessons/" + id + "/mstar-worksheet.html";
    card.append(sheet);
  }

  // Switching to Spanish offers the bilingual item. Switching back restores
  // the English item in progress, even when a fetch finished in the meantime.
  const rounds = new Map();
  function show() {
    if (!card.open) return;
    const english = hasWorksheet(id) && langMode() === "en";
    if (!rounds.has(english)) {
      const body = el("div", "ms-body", bi("Loading…", "Cargando…"));
      rounds.set(english, body);
      questions(id, lessonQuestion(), english).then((items) => {
        if (items[0]) runRound(card, items, body);
        else body.innerHTML = bi("This question is unavailable.", "Esta pregunta no está disponible.");
      });
    }
    const round = rounds.get(english);
    if (slot.firstChild !== round) slot.replaceChildren(round);
  }
  card.addEventListener("toggle", show);
  if (hasWorksheet(id)) {
    new MutationObserver(show).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  }
}
