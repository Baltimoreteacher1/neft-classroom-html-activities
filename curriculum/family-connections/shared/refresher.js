/* =============================================================================
 * shared/refresher.js — "I don't remember this math": one minute for the grown-up.
 * -----------------------------------------------------------------------------
 * Shows a lesson's own caregiver notes (data/family-homework-notes/<id>.json,
 * authored in English and Spanish) one small card at a time: the idea in plain
 * words, the worked example a step at a time, a drawing of the math, then what
 * to ask. Nothing here is new mathematics, nothing is graded or stored.
 * ========================================================================== */
import { el } from "./hub-dom.js";

const both = (value) => Boolean(value?.en?.trim() && value?.es?.trim());

/** The cards, or [] when a lesson's notes are not complete in both languages. */
export function refresherCards(notes) {
  const steps = (notes?.conceptSteps || []).filter(both);
  const ask = (notes?.stuckTips?.say || []).filter(both).slice(0, 3);
  if (!both(notes?.learningTonight) || steps.length < 2 || !ask.length) return [];
  return [
    { kind: "idea", lines: [notes.learningTonight] },
    ...steps.map((_, index) => ({ kind: "example", lines: steps.slice(0, index + 1), step: index + 1, steps: steps.length })),
    ...(notes?.v3?.model?.kind && notes.v3.model.kind !== "none" ? [{ kind: "picture", lines: [notes.v3.model.alt], model: notes.v3.model }] : []),
    { kind: "ask", lines: ask },
  ];
}

const HEAD = {
  idea: { en: "In plain words", es: "En palabras sencillas" },
  example: { en: "See one worked out", es: "Vean un ejemplo resuelto" },
  picture: { en: "See it as a picture", es: "Véanlo en un dibujo" },
  ask: { en: "Your job: ask, don’t tell", es: "Su papel: preguntar, no dar la respuesta" },
};

export function mountRefresher(host, { lessonId, lang, load = fetchNotes, draw = drawModel, startHref, startLabel }) {
  const t = (en, es) => (lang === "es" ? es : en);
  const toggle = el("button", t("I don’t remember this math. Show me (1 min)", "No recuerdo este tema. Muéstrenme (1 min)"), "refresher-toggle");
  toggle.type = "button";
  toggle.setAttribute("aria-expanded", "false");
  const panel = el("div", undefined, "refresher");
  panel.id = "refresher-panel";
  panel.hidden = true;
  toggle.setAttribute("aria-controls", panel.id);
  host.append(toggle, panel);

  let cards = null;
  let at = 0;
  const canSpeak = "speechSynthesis" in globalThis && "SpeechSynthesisUtterance" in globalThis;
  const hush = () => canSpeak && speechSynthesis.cancel();

  function speak(text) {
    hush();
    const words = new SpeechSynthesisUtterance(text);
    words.lang = lang === "es" ? "es-US" : "en-US";
    words.rate = 0.92;
    speechSynthesis.speak(words);
  }

  function paint(focus) {
    hush();
    const card = cards[at];
    panel.replaceChildren();
    const count = el("p", t(`${at + 1} of ${cards.length}`, `${at + 1} de ${cards.length}`), "refresher-count");
    const title = el("h3", t(HEAD[card.kind].en, HEAD[card.kind].es));
    title.tabIndex = -1;
    const list = el(card.kind === "idea" ? "div" : card.kind === "example" ? "ol" : "ul", undefined, `refresher-lines is-${card.kind}`);
    for (const [index, line] of card.lines.entries()) {
      const node = el(card.kind === "idea" ? "p" : "li", t(line.en, line.es));
      if (card.kind === "example" && index === card.lines.length - 1) node.className = "is-new";
      list.append(node);
    }
    panel.append(count, title);
    if (card.kind === "picture") {
      const figure = el("figure", undefined, "refresher-picture");
      // Our own drawing library, from the lesson's own numbers; if it cannot load, the words below still say it all.
      draw(card.model, lang).then((svg) => figure.isConnected && (figure.innerHTML = svg), () => figure.remove());
      panel.append(figure, el("p", t(card.lines[0].en, card.lines[0].es), "refresher-caption"));
    } else panel.append(list);
    if (canSpeak) {
      const listen = el("button", t("🔊 Listen", "🔊 Escuchar"), "refresher-listen");
      listen.type = "button";
      const heard = card.kind === "example" ? card.lines.slice(-1) : card.lines;
      listen.addEventListener("click", () => speak(heard.map((line) => t(line.en, line.es)).join(" ")));
      panel.append(listen);
    }
    const nav = el("div", undefined, "refresher-nav");
    if (at > 0) {
      const back = el("button", t("Back", "Atrás"), "refresher-back");
      back.type = "button";
      back.addEventListener("click", () => move(-1));
      nav.append(back);
    }
    if (at < cards.length - 1) {
      const label = card.kind === "idea" ? t("Show an example", "Ver un ejemplo") : cards[at + 1].kind === "example" ? t("Next step", "Siguiente paso") : cards[at + 1].kind === "picture" ? t("See the picture", "Ver el dibujo") : t("What do I ask?", "¿Qué pregunto?");
      const next = el("button", label, "refresher-next");
      next.type = "button";
      next.addEventListener("click", () => move(1));
      nav.append(next);
    } else {
      const start = el("a", startLabel, "refresher-next");
      start.href = startHref;
      nav.append(start);
    }
    panel.append(nav);
    if (focus) title.focus({ preventScroll: true });
  }
  function move(by) {
    at = Math.max(0, Math.min(cards.length - 1, at + by));
    paint(true);
  }

  toggle.addEventListener("click", async () => {
    const open = toggle.getAttribute("aria-expanded") !== "true";
    toggle.setAttribute("aria-expanded", String(open));
    panel.hidden = !open;
    if (!open) return hush();
    if (cards?.length) return paint(true);
    panel.replaceChildren(el("p", t("Loading…", "Cargando…")));
    try {
      cards = refresherCards(await load(lessonId));
      if (!cards.length) throw new Error("no notes");
      at = 0;
      paint(true);
    } catch {
      cards = null;
      panel.replaceChildren(
        el("p", t("This did not load. The lesson page shows the same example.", "No se pudo cargar. La página de la lección muestra el mismo ejemplo.")),
      );
    }
  });
}

async function drawModel(model, lang) {
  const { renderModel } = await import("/assets/design/family/art/math-models.mjs");
  return renderModel(model, { lang });
}

const notesById = new Map();
/** One lesson's caregiver notes, fetched once per visit. A failed load is forgotten so the next tap retries. */
export function fetchNotes(lessonId) {
  if (!notesById.has(lessonId)) {
    const loading = readNotes(lessonId);
    notesById.set(lessonId, loading);
    loading.catch(() => notesById.delete(lessonId));
  }
  return notesById.get(lessonId);
}
async function readNotes(lessonId) {
  const response = await fetch(`/data/family-homework-notes/${encodeURIComponent(lessonId)}.json`);
  if (!response.ok) throw new Error("notes unavailable");
  return response.json();
}
