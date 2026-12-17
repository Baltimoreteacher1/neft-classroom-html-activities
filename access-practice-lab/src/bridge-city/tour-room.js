// /path/<band>/tour: one minute that shows a teacher a week of Bridge City. Six scenes of ten seconds, drawn with the same
// art students see. It starts only when asked, can be paused at any time, and with reduced motion it moves by hand.
import { html, icon, raw } from "../util.js";
import { panelArt, placeArt } from "./art-places.js";
import { pathHref } from "./load.js";
import { pick } from "./task-ui.js";

export const SCENE_MS = 10000;
let T = null; // { i, on, timer }
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("calm-motion");

/** Scenes use the first written-line episode of the season, so every example is a real one. */
function scenes(band, eps) {
  const ep = eps.find((e) => e.line.mode === "write") || eps.find((e) => e.line.samples) || eps[0];
  const l = ep.line;
  const line = (q) => l.samples?.[q] || l.options?.find((o) => o.q === q)?.t[0] || l[q]?.[0] || "";
  const pic = (p) => panelArt(p, band, { stage: 0, extra: 2 });
  return [
    { t: ["On Monday the week is ready.", "El lunes la semana está lista."], d: ["Five short episodes, one for each school day. A missed day waits.", "Cinco episodios cortos, uno por día de clases. El día que se pierde espera."], art: pic(ep.open[0]) },
    { t: ["The story stops and needs words.", "La historia se detiene y necesita palabras."], d: l.ask, art: pic(ep.open.at(-1)) },
    { t: ["A short answer changes the story a little.", "Una respuesta corta cambia un poco la historia."], d: ep.weak[0].t, say: line("weak"), art: pic(ep.weak[0]) },
    { t: ["A fuller answer changes it more.", "Una respuesta más completa la cambia más."], d: ep.strong[0].t, say: line("strong"), art: pic(ep.strong[0]) },
    { t: ["Ten minutes together on the projector.", "Diez minutos juntos en el proyector."], d: ["The class votes on an answer with reasons, fixes a sign, and adds stones to its bridge.", "La clase vota por una respuesta con razones, arregla un letrero y agrega piedras a su puente."], art: placeArt("bridge", "day", { stage: 1, extra: 6 }) },
    { t: ["One question goes home.", "Una pregunta va a casa."], d: ep.home.q, art: pic(ep.end.at(-1)) },
  ];
}
export function tourHTML(I, { band, eps }) {
  T ||= { i: 0, on: false, timer: 0 };
  const list = scenes(band, eps);
  const s = list[T.i];
  const last = T.i === list.length - 1;
  return html`<div class="bc bc-tour" data-on="${String(T.on)}"><h1>${I.T("A week in one minute", "Una semana en un minuto")}</h1>
    <figure class="bc-panel"><div class="bc-pic" aria-hidden="true">${raw(s.art)}</div>
      <figcaption aria-live="${T.on ? "off" : "polite"}"><h2 tabindex="-1" data-bc-focus>${pick(I, s.t)}</h2>${s.say ? html`<blockquote class="bc-mine" lang="en">${s.say}</blockquote>` : ""}<p>${pick(I, s.d)}</p></figcaption></figure>
    <p class="bc-small">${I.T(`Scene ${T.i + 1} of ${list.length}`, `Escena ${T.i + 1} de ${list.length}`)}</p><div class="bc-tour-bar" aria-hidden="true"><i></i></div>
    <div class="bc-nav"><button type="button" class="btn btn-big" data-bc="tour" data-v="-1" data-fk="tour-back" ${T.i ? "" : raw('aria-disabled="true"')}>${I.T("Back", "Atrás")}</button>
      ${still() ? "" : html`<button type="button" class="btn btn-big" data-bc="tour-play" data-fk="tour-play">${icon(T.on ? "pause" : "play")} ${T.on ? I.T("Pause", "Pausa") : last ? I.T("Play again", "Ver otra vez") : I.T("Play", "Reproducir")}</button>`}
      ${last ? html`<a class="btn btn-primary btn-big" href="${pathHref(band, "week/1")}">${I.T("Open week 1", "Abrir la semana 1")}</a>` : html`<button type="button" class="btn btn-primary btn-big" data-bc="tour" data-v="1" data-fk="tour-next">${I.T("Next", "Siguiente")}</button>`}</div></div>`;
}
/** `show(focus)` repaints. A move by hand pauses the tour, so it never runs away from a reader. */
export function tourClick(b, count, show) {
  if (!T || b.getAttribute("aria-disabled") === "true") return true;
  clearTimeout(T.timer);
  const run = () => {
    T.timer = setTimeout(() => {
      if (!T?.on) return;
      if (T.i < count - 1) T.i++;
      T.on = T.i < count - 1;
      show("tour-play");
      if (T.on) run();
    }, SCENE_MS);
  };
  if (b.dataset.bc === "tour-play") {
    T.on = !T.on;
    if (T.on && T.i === count - 1) T.i = 0;
    show("tour-play");
    if (T.on) run();
    return true;
  }
  T.on = false;
  T.i = Math.max(0, Math.min(count - 1, T.i + Number(b.dataset.v)));
  show("");
  return true;
}
export const TOUR_SCENES = 6;
export function closeTour() {
  clearTimeout(T?.timer);
  T = null;
}
