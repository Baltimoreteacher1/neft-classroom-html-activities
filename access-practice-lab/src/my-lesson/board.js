// The lesson on the projector: /my-lesson/board#l=… One idea fills the screen, in type a back row can read. Arrow keys,
// Page Up/Down (a clicker) and two big buttons move it; Escape leaves. It shows only what the teacher typed and the
// authored frames: no student work, no timer.
import { $, $$, html, icon } from "../util.js";
import { LEVELS, TALK, WORDS } from "./frames.js";
import { codeInHash, scanHref } from "./lesson.js";
import { framesFor } from "./parts.js";

/** A code students scan to open this lesson, drawn on this device; "" when the lesson is too long for one. */
async function joinCode(url) {
  const { fitsLarge, qrSvg } = await import("../../../shared/qr/qr-code.mjs");
  return fitsLarge(url) ? qrSvg(url, { px: 320, label: "QR code that opens this lesson", large: true }) : "";
}

let at = 0;
const gaps = (s) => s.split("___").flatMap((part, i) => (i ? [html`<span class="ml-blank"><span class="visually-hidden">blank</span></span>`, part] : [part]));

export function slidesFor(I, lesson, question) {
  const slide = (label, body) => ({ label, body });
  return [
    slide(I.S("Big question", "Gran pregunta"), html`<div class="mlb-open"><div><p class="mlb-topic" lang="en">${lesson.topic}</p><p class="mlb-big" lang="en">${question}</p></div><figure class="mlb-join" data-mlb-join hidden><div></div><figcaption>${I.T("Scan to open the lesson", "Escanea para abrir la lección")}</figcaption></figure></div>`),
    slide(I.S("Our words", "Nuestras palabras"), html`<ul class="mlb-words" role="list" data-n="${lesson.words.length}">${lesson.words.map((r) => html`<li><strong lang="en">${r.w}</strong>${r.s ? html`<span class="mlb-es" lang="es">${r.s}</span>` : ""}${r.m ? html`<span lang="en">${r.m}</span>` : ""}</li>`)}</ul>`),
    ...LEVELS.map((l) =>
      slide(I.S(`Sentence frames: ${l.name[0]}`, `Frases: ${l.name[1]}`), html`<ul class="mlb-frames" role="list" lang="en">${framesFor(lesson, l.id).map((f) => html`<li>${gaps(f)}</li>`)}</ul><p class="mlb-chips" lang="en">${WORDS[lesson.use][l.id].map((w) => html`<span>${w}</span>`)}</p>`),
    ),
    slide(I.S("Talk with a partner", "Habla con tu pareja"), html`<div class="mlb-talk"><p><strong>A</strong> <span lang="en">${question}</span></p><p><strong>B</strong> <span lang="en">${gaps(TALK[lesson.use].answer)}</span></p></div><p class="mlb-small">${I.T("Then trade places.", "Luego cambien.")}</p>`),
    slide(I.S("Before you go", "Antes de salir"), html`<p class="mlb-big" lang="en">${question}</p><p class="mlb-small">${I.T("Use at least two of today's words.", "Usa al menos dos palabras de hoy.")}</p><p class="mlb-chips" lang="en">${lesson.words.map((r) => html`<span>${r.w}</span>`)}</p>`),
  ];
}

export function boardHTML(I, lesson, question) {
  const slides = slidesFor(I, lesson, question);
  at = Math.min(at, slides.length - 1);
  return html`<section class="mlb" aria-roledescription="${I.S("slides", "diapositivas")}" aria-label="${lesson.topic}">
    <h1 class="visually-hidden" tabindex="-1">${lesson.topic}</h1>
    ${slides.map((s, i) => html`<article class="mlb-slide" data-mlb-slide ${i === at ? "" : "hidden"} aria-label="${`${i + 1} / ${slides.length}`}"><h2>${s.label}</h2>${s.body}</article>`)}
    <footer class="mlb-bar"><button type="button" class="btn" data-mlb="exit">${icon("close")} ${I.T("Close", "Cerrar")}</button>
      <span role="status" data-mlb-count>${at + 1} / ${slides.length}</span>
      <span class="mlb-nav"><button type="button" class="btn btn-big" data-mlb="back" aria-label="${I.S("Back", "Atrás")}">${icon("arrow-left")}</button><button type="button" class="btn btn-primary btn-big" data-mlb="next">${I.T("Next", "Siguiente")} ${icon("arrow-right")}</button></span></footer>
  </section>`;
}

const show = (i) => {
  const slides = $$("[data-mlb-slide]");
  if (!slides.length) return;
  at = Math.max(0, Math.min(slides.length - 1, i));
  slides.forEach((s, k) => s.toggleAttribute("hidden", k !== at));
  $("[data-mlb-count]").textContent = `${at + 1} / ${slides.length}`;
};
/** Leaves the board: back to the page that opened it, or the student view of the same lesson. */
const exit = () => {
  if (window.opener || history.length < 2) window.close();
  location.href = location.pathname.replace(/\/board\/?$/, "") + location.search + location.hash;
};
export function openBoard() {
  at = 0;
  show(0);
  document.documentElement.classList.add("ml-board-on");
  const join = $("[data-mlb-join]");
  void joinCode(`${location.origin}${scanHref(codeInHash(location.hash))}`).then(
    (svg) => {
      if (!svg || !join) return;
      join.firstElementChild.innerHTML = svg;
      join.hidden = false;
    },
    () => {},
  );
}
export const closeBoard = () => document.documentElement.classList.remove("ml-board-on");
export function boardMove(e) {
  const b = e.target.closest?.("[data-mlb]")?.dataset.mlb;
  if (!b) return false;
  if (b === "exit") exit();
  else show(at + (b === "next" ? 1 : -1));
  return true;
}
export function boardKey(e) {
  if (!$(".mlb") || e.altKey || e.ctrlKey || e.metaKey) return;
  if (["ArrowRight", "PageDown"].includes(e.key)) show(at + 1);
  else if (["ArrowLeft", "PageUp"].includes(e.key)) show(at - 1);
  else if (e.key === "Escape") exit();
  else return;
  e.preventDefault();
}
