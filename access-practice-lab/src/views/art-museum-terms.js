// Art-term popups for the Art Museum Tour. After a room renders, the first use of each art term in its English text
// (the question, frames, museum cards, style names, the artist's answers) becomes a button. Tapping it opens a small
// card: a picture (a zoomed crop of the real painting where that detail is, or the tour painting in that style),
// the word, its Spanish in ES and EN+ES modes, a simple definition, and a sound button. Escape or ✕ closes it and
// focus goes back to the word. Terms and pictures live in art-museum/glossary.js.
import { bandContent } from "../art-museum/model.js";
import { findTerms, TERMS, termImage } from "../art-museum/glossary.js";
import { html, raw, toHtml } from "../util.js";

const SKIP = "button, a, textarea, input, select, label, .am-term, .am-chip, [data-am-noterms]";

/** Map each style name to the tour painting made in that style (any band). */
export function styleArtMap() {
  const out = {};
  for (const band of ["K", "1", "2-3", "3-5", "6-8"])
    for (const room of bandContent(band).rooms)
      for (const a of room.artworks) out[a.movement.en] ||= a.id;
  return out;
}
const STYLE_ART = styleArtMap();

/** Wrap the first use of each term inside `containers` (English text nodes only). `seen` spans all containers. */
export function linkTerms(containers, seen = new Set()) {
  for (const box of containers) {
    const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const el = node.parentElement;
        if (!el || el.closest(SKIP)) return NodeFilter.FILTER_REJECT;
        const lang =
          el.closest("[lang]")?.getAttribute("lang") || document.documentElement.lang || "en";
        return lang.startsWith("en") ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      },
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const node of nodes) {
      const hits = findTerms(node.nodeValue, seen);
      if (!hits.length) continue;
      const frag = document.createDocumentFragment();
      let at = 0;
      for (const hit of hits) {
        frag.append(node.nodeValue.slice(at, hit.start));
        const b = document.createElement("button");
        b.type = "button";
        b.className = "am-term";
        b.dataset.amTerm = hit.key;
        b.setAttribute("aria-haspopup", "dialog");
        b.textContent = node.nodeValue.slice(hit.start, hit.end);
        frag.append(b);
        at = hit.end;
      }
      frag.append(node.nodeValue.slice(at));
      node.replaceWith(frag);
    }
  }
}

function cardHTML(I, key, artIds) {
  const t = TERMS[key];
  const img = termImage(key, { artIds, styleArt: STYLE_ART });
  return html`<div
    class="am-term-pop"
    role="dialog"
    aria-modal="false"
    aria-labelledby="amTermWord"
    tabindex="-1"
    data-am-term-pop
  >
    ${img ? html`<div class="am-term-img ${img.source === "crop" ? "is-crop" : ""}" aria-hidden="true">${raw(img.svg)}</div>` : ""}
    <div class="am-term-body">
      <p class="am-term-word" id="amTermWord">
        <strong lang="en">${t.en}</strong
        >${I.mode === "en" ? "" : html` <span lang="es">${t.es}</span>`}
      </p>
      <p class="am-term-def" lang="en">${t.def}</p>
      ${I.mode === "en" ? "" : html`<p class="am-term-def am-term-es" lang="es">${t.defEs}</p>`}
      <p class="am-term-from">
        ${img?.source === "crop" ? I.T("Picture: a close-up of a painting in this tour.", "Imagen: un acercamiento a una pintura del recorrido.") : img?.source === "style" ? I.T("Picture: the painting in this style.", "Imagen: la pintura con este estilo.") : ""}
      </p>
    </div>
    <div class="am-term-actions">
      <button
        type="button"
        class="am-dark-say"
        data-say="${t.en}. ${t.def}"
        aria-label="${I.S(`Hear ${t.en}`, `Escuchar ${t.en}`)}"
      >
        🔊
      </button>
      <button
        type="button"
        class="am-term-close"
        data-am-term-close
        aria-label="${I.S("Close", "Cerrar")}"
      >
        ✕
      </button>
    </div>
  </div>`;
}

let openPop = null;
export function closeTerm() {
  if (!openPop) return;
  const { pop, from } = openPop;
  openPop = null;
  pop.remove();
  from?.setAttribute("aria-expanded", "false");
  if (from?.isConnected) from.focus();
}

function place(pop, from) {
  if (window.matchMedia("(max-width: 40rem)").matches) return; // a bottom sheet on phones (CSS)
  const r = from.getBoundingClientRect();
  const w = pop.offsetWidth;
  const h = pop.offsetHeight;
  const left = Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2));
  const below = r.bottom + 8 + h < window.innerHeight;
  pop.style.left = `${left}px`;
  pop.style.top = `${below ? r.bottom + 8 : Math.max(8, r.top - h - 8)}px`;
}

/** Open the card for a term button. `onRead` runs once the card is showing (the room marks Reading). */
export function openTerm(I, from, artIds, onRead) {
  const key = from.dataset.amTerm;
  if (!TERMS[key]) return;
  const again = openPop?.from === from;
  closeTerm();
  if (again) return;
  const holder = from.closest("dialog") || document.body;
  const wrap = document.createElement("div");
  wrap.innerHTML = toHtml(cardHTML(I, key, artIds));
  const pop = wrap.firstElementChild;
  holder.append(pop);
  from.setAttribute("aria-expanded", "true");
  openPop = { pop, from };
  place(pop, from);
  pop.focus();
  onRead?.();
}

let wired = false;
let current = null;
/** One set of document listeners: open on a term button, close on ✕, Escape, or a tap outside the card. */
export function wireTerms(I, getArtIds, onRead) {
  current = { I, getArtIds, onRead };
  if (wired) return;
  wired = true;
  document.addEventListener("click", (event) => {
    const term = event.target.closest("[data-am-term]");
    if (term) {
      event.preventDefault();
      openTerm(current.I, term, current.getArtIds(), current.onRead);
      return;
    }
    if (event.target.closest("[data-am-term-close]")) return closeTerm();
    if (openPop && !event.target.closest("[data-am-term-pop]")) closeTerm();
  });
  document.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Escape" && openPop) {
        event.stopPropagation();
        event.preventDefault();
        closeTerm();
      }
    },
    true,
  );
}
