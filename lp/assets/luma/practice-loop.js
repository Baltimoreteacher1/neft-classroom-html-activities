import { mountRiveAsset } from "/assets/rive/rive-stage.js";
import { LUMA_PATH, PRACTICE_REVIEW_KEY as KEY, practiceReturn } from "./entry.js";
import { familyStoryboard } from "./family-visuals.js";
import { MOVES } from "./practice-moves.js";
import { el, put } from "./ui.js";
import { capabilities, speak, stopSpeaking } from "./voice.js";

const DELAYS = [1, 3, 7];
const DAY = 86_400_000;
const own = (id) => Object.prototype.hasOwnProperty.call(MOVES, id);

function readReview() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY));
    return Object.fromEntries(Object.keys(MOVES).flatMap((id) => {
      const item = data?.[id];
      return Number.isSafeInteger(item?.due) && item.due > 0 && item.due <= Date.now() + 7 * DAY && DELAYS.includes(item?.days) ? [[id, item]] : [];
    }));
  } catch {
    return {};
  }
}

export function mountPracticeLoop(host, params) {
  const topic = params.get("practice");
  const es = params.get("lang") === "es" ||
    (!params.has("lang") && document.documentElement.lang === "es");
  const bi = (en, spanish) => es ? spanish : en;
  const local = (pair) => pair[es ? 1 : 0];
  const lang = es ? "es" : "en";
  const returnTo = own(topic) ? practiceReturn(params, topic) : null;
  const hub = `${LUMA_PATH}?practice=review&lang=${lang}`;
  const status = el("p.luma-loop-status", { "aria-live": "polite" });
  const card = el("section.luma-loop-card", { lang, "aria-labelledby": "luma-loop-step" });
  const heading = el("h2", { id: "luma-loop-step", tabindex: "-1" });
  const body = el("div.luma-loop-body");
  const graphic = el("div.luma-loop-graphic", { "aria-hidden": "true" });
  const fallback = el("span.luma-loop-meter");
  graphic.append(fallback);
  const steps = el("ol.luma-loop-steps", { role: "list", "aria-label": bi("Practice steps", "Pasos de práctica") },
    ...[bi("Model", "Modelo"), bi("Try", "Prueba"), bi("Review", "Repaso")].map((text) => el("li", { text })),
  );
  const button = (text, click, primary = false) => el(
    primary ? "button.luma-btn.luma-primary" : "button.luma-btn",
    { type: "button", on: { click } }, text,
  );
  const link = (text, href) => el("a", { href, text });
  const nav = el("nav.luma-loop-nav", { "aria-label": bi("Luma practice links", "Enlaces de práctica de Luma") },
    link(bi("Back to Luma", "Volver a Luma"), es ? `${LUMA_PATH}?lang=es` : LUMA_PATH),
    link(bi("Practice and review", "Práctica y repaso"), hub),
    returnTo ? link(bi("Return to previous page", "Volver a la página anterior"), returnTo) : null,
  );
  put(host, el("div.luma-loop", { lang }, nav,
    el("header.luma-loop-head", {}, el("p", { text: "Luma" }),
      el("h1", { text: bi("Practice a language move", "Practica cómo expresar una idea") })),
    card, status));
  let ctl;
  function syncMotion() {
    if (!own(topic)) return;
    if (document.documentElement.dataset.a11yMotion === "reduce" || document.documentElement.hasAttribute("data-a11y-lowdata")) {
      ctl?.dispose();
      ctl = null;
      graphic.dataset.rive = "fallback";
    } else {
      ctl ||= mountRiveAsset(graphic, "luma-practice", { fallback, values: { progress: phase / 2 } });
    }
  }
  window.addEventListener("pagehide", stopSpeaking);
  let voiceRun = 0;
  let phase = 0;
  let review = readReview();
  let reviewing = false;

  function show(title, nodes, focus = true) {
    voiceRun++;
    stopSpeaking();
    status.textContent = "";
    heading.textContent = title;
    put(body, ...nodes);
    if (focus) heading.focus();
  }
  function setPhase(next) {
    phase = next;
    graphic.dataset.phase = String(next);
    ctl?.set("progress", next / 2);
    for (const [i, item] of [...steps.children].entries()) {
      if (i === phase) item.setAttribute("aria-current", "step");
      else item.removeAttribute("aria-current");
    }
  }
  function audioButton(label, text) {
    const audio = button(label, async () => {
      if (audio.dataset.playing === "true") {
        voiceRun++;
        stopSpeaking();
        delete audio.dataset.playing;
        audio.textContent = label;
        return;
      }
      const run = ++voiceRun;
      audio.dataset.playing = "true";
      audio.textContent = bi("Stop audio", "Detener el audio");
      const ok = await speak(text, { lang: "en", rate: 0.85 }).catch(() => false);
      if (run !== voiceRun) return;
      delete audio.dataset.playing;
      audio.textContent = label;
      if (!ok) status.textContent = bi("Audio is unavailable. Use the written version here.", "El audio no está disponible. Usa la versión escrita.");
    });
    return audio;
  }
  function start(focus = true) {
    const move = MOVES[topic];
    put(card, graphic, steps, heading, body);
    setPhase(0);
    show(local(move.title), [
      topic === "family"
        ? familyStoryboard({ lang, translate: bi, audioButton: capabilities().speak ? audioButton : null })
        : el("p.luma-loop-model", { lang: "en", text: move.model }),
      el("div.luma-row", {},
        move.model && capabilities().speak ? audioButton(bi("Hear the model", "Escuchar el modelo"), move.model) : null,
        button(bi("Try it", "Pruébalo"), tryMove, true)),
    ], focus);
  }
  function tryMove() {
    const move = MOVES[topic];
    setPhase(1);
    show(bi("Try it in another situation", "Pruébalo en otra situación"), [
      move.directions && capabilities().speak ? audioButton(bi("Hear the directions", "Escuchar las instrucciones"), move.directions) : null,
      move.directions ? el("details.luma-loop-frame", {},
        el("summary", { text: bi("Read the directions", "Leer las instrucciones") }),
        el("p", { lang: "en", text: move.directions })) : null,
      move.passage ? el("p.luma-loop-model", { lang: "en", text: move.passage }) : null,
      el("p", { text: local(move.prompt) }),
      el("p", { text: bi("Say your answer aloud or write it on paper.", "Di tu respuesta en voz alta o escríbela en papel.") }),
      el("details.luma-loop-frame", {},
        el("summary", { text: bi("Show a sentence starter", "Ver cómo empezar la oración") }),
        el("p", { lang: "en", text: move.frame })),
      el("div.luma-row", {},
        button(bi("See the self-check", "Revisar mi respuesta"), check, true),
        button(bi("Back to model", "Volver al modelo"), () => start())),
    ]);
  }
  function check() {
    setPhase(2);
    const move = MOVES[topic];
    show(bi("Check your response", "Revisa tu respuesta"), [
      el("p.luma-loop-model", { text: local(move.check) }),
      el("p", { text: bi("If you missed a detail, try again. You can save this move for another day.", "Si faltó un detalle, inténtalo de nuevo. Puedes guardar esta práctica para otro día.") }),
      el("div.luma-row", {},
        button(bi("Save for review", "Guardar para repasar"), save, true),
        button(bi("Try again", "Volver a intentar"), tryMove)),
    ]);
  }
  function save() {
    review = readReview();
    const previous = review[topic];
    const days = reviewing && previous
      ? DELAYS[Math.min(DELAYS.indexOf(previous.days) + 1, DELAYS.length - 1)]
      : previous?.days || DELAYS[0];
    const due = reviewing || !previous ? Date.now() + days * DAY : previous.due;
    review[topic] = { due, days };
    try {
      localStorage.setItem(KEY, JSON.stringify(review));
    } catch {
      status.textContent = bi("This browser could not save the practice.", "Este navegador no pudo guardar la práctica.");
      return;
    }
    show(bi("Saved on this device", "Guardado en este dispositivo"), [
      el("p", { text: bi("Next review", "Próximo repaso") + " · " + new Date(due).toLocaleDateString(lang, { dateStyle: "long" }) }),
      el("div.luma-row", {},
        link(bi("See my review list", "Ver mi lista de repaso"), hub),
        returnTo ? link(bi("Return to previous page", "Volver a la página anterior"), returnTo) : null),
    ]);
  }
  function showReview(focus = true) {
    put(card, heading, body);
    const now = Date.now();
    const saved = Object.entries(review).sort((a, b) => a[1].due - b[1].due);
    const date = (time) => new Date(time).toLocaleDateString(lang, { dateStyle: "medium" });
    const href = (id, repeat = false) => `${LUMA_PATH}?practice=${id}&lang=${lang}${repeat ? "&review=1" : ""}`;
    show(bi("Practice and review", "Práctica y repaso"), [
      el("p", { text: bi("This device saves only the moves you choose to review and their review dates.", "Este dispositivo solo guarda las prácticas que eliges repasar y sus fechas.") }),
      saved.length ? el("ul.luma-loop-list", {}, ...saved.map(([id, { due }]) =>
        el("li", {}, link(local(MOVES[id].title), href(id, due <= now)),
          el("span", { text: due <= now ? bi("Ready to review", "Listo para repasar") : date(due) })))) : null,
      saved.length ? el("details.luma-loop-frame", {},
        el("summary", { text: bi("Manage saved practice", "Administrar prácticas guardadas") }),
        button(bi("Clear saved practice", "Borrar prácticas guardadas"), () => {
          try { localStorage.removeItem(KEY); }
          catch {
            status.textContent = bi("The browser could not clear saved practice.", "El navegador no pudo borrar las prácticas guardadas.");
            return;
          }
          review = {};
          showReview();
          status.textContent = bi("Saved practice cleared.", "Se borraron las prácticas guardadas.");
        })) : null,
      el("h3", { text: bi("Choose a move", "Elige qué practicar") }),
      el("ul.luma-loop-list", {}, ...Object.entries(MOVES).map(([id, move]) => el("li", {}, link(local(move.title), href(id))))),
    ], focus);
  }
  if (own(topic)) {
    reviewing = params.get("review") === "1" && review[topic]?.due <= Date.now();
    if (reviewing) tryMove();
    else start(false);
    syncMotion();
    window.lpA11y?.subscribe?.(syncMotion);
  } else {
    showReview(false);
  }
  document.addEventListener("lp:lang", ({ detail }) => {
    const next = detail?.lang === "es" ? "es" : "en";
    if (next === lang) return;
    const url = new URL(location.href);
    url.searchParams.set("lang", next);
    location.replace(url);
  });
}
