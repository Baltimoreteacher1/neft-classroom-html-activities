// Gallery room studio: the look → collect → use loop that turns a room from "a form beside a picture" into time spent
// with the art. Loaded by views/art-museum.js.
//   1. Flashlight: open a painting in a dark gallery and sweep a light (pointer, touch or arrow keys) to discover its
//      five hidden details. Each find shows the English word, its picture, a sound button and a sentence frame.
//      "Guide my light" moves the light onto the next detail, so keyboard and screen-reader users reach every find.
//   2. Word Pocket: found words are saved on the device and come back as tap-to-add chips in the writing task.
//   3. Words light up the art: while the learner writes, every art word they use glows on the painting.
// Pure rules live in art-museum/studio-model.js. Nothing here leaves the device.
import { artSVG } from "../art-museum/art.js";
import { HOTSPOTS } from "../art-museum/hotspots.js";
import { artworkOf } from "../art-museum/model.js";
import {
  addFound,
  ART_H,
  ART_W,
  artWordsIn,
  clampLight,
  LIGHT_R,
  noticeFrame,
  pocketWords,
  spotsInLight,
  stepLight,
} from "../art-museum/studio-model.js";
import { i18nFor } from "../i18n.js";
import { startProgressRive } from "../progress-rive.js";
import { drawButtonHTML, openDraw } from "./art-museum-draw.js";
import { interviewButtonHTML, openInterview } from "./art-museum-interview.js";
import { openZoom } from "./art-museum-zoom.js";
import { closeDialogs, markDomain } from "./art-museum-kit.js";
import { closeTerm, linkTerms, wireTerms } from "./art-museum-terms.js";
import { html, raw, toHtml } from "../util.js";

const vocabOf = (band, artId, word) =>
  artworkOf(band, artId)?.vocab.find((v) => v.en === word) || { en: word, es: word, pic: "" };
const pct = (x, y) =>
  `left:${((x / ART_W) * 100).toFixed(1)}%;top:${((y / ART_H) * 100).toFixed(1)}%`;

/** The button under each painting that opens the flashlight, with how many details are already found. */
export function exploreButtonHTML(I, art, found) {
  const total = (HOTSPOTS[art.id] || []).length;
  const n = (found[art.id] || []).length;
  const done = n === total && total > 0;
  return html`<button type="button" class="am-tool ${done ? "is-done" : ""}" data-am-explore="${art.id}">
    <span class="am-tool-ico" aria-hidden="true">🔦</span>
    <span class="am-tool-name">${I.T("Explore", "Explora")}</span>
    <span class="am-tool-state">${done ? I.T("All found ✓", "Todo encontrado ✓") : n ? I.T(`${n} of ${total} found`, `${n} de ${total}`) : I.T("Find 5 details", "Encuentra 5 detalles")}</span>
  </button>`;
}

/** The three things to do with a painting, side by side: explore, interview the artist, draw your version. */
export function toolsHTML(I, band, art, lab) {
  return html`<div class="am-tools" role="group" aria-label="${I.S(`Things to do with ${art.title.en}`, `Cosas para hacer con ${art.title.es}`)}">
    ${exploreButtonHTML(I, art, lab.found)}${interviewButtonHTML(I, art, lab.interview || {})}${drawButtonHTML(I, band, art, lab.drawn || {})}
  </div>`;
}

/** The learner's found words for one painting, as a quiet row under it. */
export function pocketHTML(I, band, art, found) {
  const words = pocketWords(found, [art.id]);
  if (!words.length) return "";
  return html`<div
    class="am-pocket"
    aria-label="${I.S("Words you found in this painting", "Palabras que encontraste en esta pintura")}"
  >
    <span class="am-pocket-label">${I.T("Your words:", "Tus palabras:")}</span>
    ${words.map((w) => {
      const v = vocabOf(band, art.id, w);
      return html`<button
        type="button"
        class="am-pocket-word"
        data-say="${v.en}"
        aria-label="${I.S(`Hear ${v.en}`, `Escuchar ${v.en}`)}"
      >
        <span aria-hidden="true">${v.pic || ""}</span> <span lang="en">${v.en}</span>
      </button>`;
    })}
  </div>`;
}

/** Dots over a painting that glow when the learner's writing uses that detail's word. Decorative: the word list says it. */
export function glowLayerHTML(art) {
  return html`<div class="am-glow" aria-hidden="true">
    ${(HOTSPOTS[art.id] || []).map(([x, y, word], i) => html`<span class="am-glow-dot" data-am-glow="${art.id}:${i}" style="${pct(x, y)}"><span>${word}</span></span>`)}
  </div>`;
}

/** Under the answer box: small copies of the room's paintings that light up for every art word used, plus the list. */
export function glowStripHTML(I, room) {
  return html`<div class="am-glowstrip" data-am-glowstrip>
    <div class="am-glowstrip-art" aria-hidden="true">
      ${room.artworks.map((a) => html`<div class="am-glowstrip-frame">${raw(artSVG(a.id))}${glowLayerHTML(a)}</div>`)}
    </div>
    <p class="am-glowstrip-text" aria-live="polite" data-am-glowtext>
      ${I.T("Use words from the art and watch the paintings light up.", "Usa palabras de las obras y mira cómo se iluminan.")}
    </p>
  </div>`;
}

/** Chips of every word found in this room, offered in the writing task at every tier: the learner earned them. */
export function foundChipsHTML(I, band, room, found, taskId) {
  const words = pocketWords(
    found,
    room.artworks.map((a) => a.id),
  );
  if (!words.length)
    return html`<p class="am-found-empty">
      🔦
      ${I.T("Explore a painting with the flashlight to collect words for your answer.", "Explora una pintura con la linterna para juntar palabras para tu respuesta.")}
    </p>`;
  return html`<div class="am-found">
    <h4 id="amFound-${taskId}">
      ${I.T("Words you found in the art: tap to add", "Palabras que encontraste: toca para agregar")}
    </h4>
    <div class="am-chips" role="group" aria-labelledby="amFound-${taskId}">
      ${words.map((w) => html`<button type="button" class="am-chip am-chip-found" data-am-insert="${w}" lang="en">${w}</button>`)}
    </div>
  </div>`;
}

function dialogHTML(I, band, art, found) {
  const spots = HOTSPOTS[art.id] || [];
  const frame = noticeFrame(band);
  return html`<dialog class="am-dark" aria-labelledby="amDarkTitle" data-am-dark="${art.id}">
    <div class="am-dark-inner">
      <header class="am-dark-head">
        <div>
          <p class="am-dark-kicker">${I.T("Flashlight tour", "Recorrido con linterna")}</p>
          <h2 id="amDarkTitle" lang="en">${I.TARGET(art.title.en, art.title.es)}</h2>
        </div>
        <button
          type="button"
          class="am-dark-close"
          data-am-dark-close
          aria-label="${I.S("Close the flashlight tour", "Cerrar el recorrido")}"
        >
          ✕
        </button>
      </header>
      <p class="am-dark-how">
        ${I.T("Move the light over the painting. Five details are hiding. Use a mouse, a finger, or the arrow keys.", "Mueve la luz sobre la pintura. Hay cinco detalles escondidos. Usa el ratón, el dedo o las flechas.")}
      </p>
      <div
        class="am-dark-stage"
        tabindex="0"
        role="group"
        aria-roledescription="${I.S("flashlight", "linterna")}"
        aria-label="${I.S(`${art.alt.en}. Arrow keys move the light.`, `${art.alt.es}. Las flechas mueven la luz.`)}"
        data-am-stage
      >
        ${raw(artSVG(art.id))}
        <div class="am-dark-shade" aria-hidden="true"></div>
        <div class="am-dark-tags" aria-hidden="true">
          ${spots.map(([x, y, word], i) => {
            const v = vocabOf(band, art.id, word);
            const edge = x < 70 ? " is-left" : x > 330 ? " is-right" : "";
            return html`<span class="am-dark-tag${edge}" data-am-tag="${i}" style="${pct(x, y)}" hidden
              ><span>${v.pic || ""}</span> ${v.en}</span
            >`;
          })}
        </div>
      </div>
      <div class="am-dark-bar">
        <div class="am-dark-meter" aria-hidden="true">
          ${spots.map((_, i) => html`<span class="am-dark-pip" data-am-pip="${i}"></span>`)}
        </div>
        <p class="am-dark-count" data-am-dark-count>
          ${I.T(`0 of ${spots.length} found`, `0 de ${spots.length}`)}
        </p>
        <button type="button" class="am-dark-guide" data-am-guide>
          💡 ${I.T("Guide my light", "Guía mi luz")}
        </button>
      </div>
      <p class="visually-hidden" aria-live="assertive" data-am-dark-live></p>
      <ol
        class="am-dark-found"
        data-am-dark-found
        aria-label="${I.S("Details you found", "Detalles encontrados")}"
      >
        ${spots.map(([, , word], i) => {
          const v = vocabOf(band, art.id, word);
          return html`<li data-am-found-item="${i}" hidden>
            <span class="am-dark-pic" aria-hidden="true">${v.pic || "✨"}</span>
            <span class="am-dark-word"
              ><strong lang="en">${v.en}</strong
              >${I.mode === "en" ? "" : html` <span lang="es">${v.es}</span>`}</span
            >
            <button
              type="button"
              class="am-dark-say"
              data-say="${v.en}"
              aria-label="${I.S(`Hear ${v.en}`, `Escuchar ${v.en}`)}"
            >
              🔊
            </button>
          </li>`;
        })}
      </ol>
      <div class="am-dark-frame">
        <p><span>${I.T("Say it:", "Dilo:")}</span> <strong lang="en">${frame.en}</strong></p>
        ${I.mode === "en" ? "" : html`<p class="am-fine" lang="es">${frame.es}</p>`}
        <button
          type="button"
          class="ghost small"
          data-say="${frame.en.replace(/_+/g, "something")}"
        >
          ${I.T("Hear the frame", "Escuchar el marco")}
        </button>
      </div>
      <div class="am-dark-done" data-am-dark-done hidden>
        <p>
          <strong>${I.T("You found every detail!", "¡Encontraste todos los detalles!")}</strong>
          ${I.T("Your words are waiting in the writing task.", "Tus palabras te esperan en la tarea de escritura.")}
        </p>
        <button type="button" class="btn btn-primary" data-am-dark-close>
          ${I.T("Use my words", "Usar mis palabras")}
        </button>
      </div>
    </div>
  </dialog>`;
}

/** Light up the glow dots and the word list for whatever art words the text uses. */
export function updateGlow(host, room, text, lang) {
  const hits = artWordsIn(
    text,
    room.artworks.map((a) => a.id),
  );
  const lit = new Set(hits.map((h) => `${h.artId}:${h.index}`));
  for (const dot of host.querySelectorAll("[data-am-glow]"))
    dot.classList.toggle("is-lit", lit.has(dot.dataset.amGlow));
  const out = host.querySelector("[data-am-glowtext]");
  if (!out) return;
  const words = [...new Set(hits.map((h) => h.word))];
  out.textContent = words.length
    ? lang === "es"
      ? `Palabras de las obras en tu respuesta (${words.length}): ${words.join(", ")}.`
      : `Art words in your answer (${words.length}): ${words.join(", ")}.`
    : lang === "es"
      ? "Usa palabras de las obras y mira cómo se iluminan."
      : "Use words from the art and watch the paintings light up.";
}

let open = null;

/** Wire the room. `h` carries the view's load/save; `rerender` refreshes pockets and chips when a tour ends. */
export function mountStudio(host, ctx, band, room, h) {
  const I = i18nFor(ctx);
  const lang = I.mode === "es" ? "es" : "en";
  const mark = (id) => markDomain(h, band, room.id, id, I);
  const box = host.querySelector("[data-am-text]");
  if (box) {
    updateGlow(host, room, box.value, lang);
    box.addEventListener("input", () => updateGlow(host, room, box.value, lang));
  }
  // Art terms become buttons that open a picture and a simple definition.
  linkTerms(host.querySelectorAll(".am-room-head p, .am-movement, .am-card p, #amTaskTitle, .am-frames li, .am-starter strong"));
  wireTerms(I, () => room.artworks.map((a) => a.id), () => mark("read"));
  startProgressRive();
  host.addEventListener("toggle", (event) => {
    if (event.target.matches?.(".am-card") && event.target.open) mark("read");
  }, true);
  host.addEventListener("click", (event) => {
    if (event.target.closest("[data-say]")) mark("listen");
    const pick = (attr) => {
      const btn = event.target.closest(`[${attr}]`);
      return btn ? room.artworks.find((a) => a.id === btn.getAttribute(attr)) : null;
    };
    const zoom = pick("data-am-zoom");
    if (zoom) return openZoom(I, zoom);
    const explore = pick("data-am-explore");
    if (explore) return openTour(I, band, room, explore, h, ctx, lang);
    const ask = pick("data-am-interview");
    if (ask) return openInterview(I, band, room, ask, h, ctx);
    const draw = pick("data-am-draw");
    if (draw) return openDraw(I, band, room, draw, h, ctx);
  });
}

function openTour(I, band, room, art, h, ctx, lang) {
  closeTour();
  const wrap = document.createElement("div");
  wrap.className = "am";
  wrap.style.display = "contents";
  wrap.innerHTML = toHtml(dialogHTML(I, band, art, h.load(band).lab.found));
  document.body.append(wrap);
  const dlg = wrap.querySelector("dialog");
  const stage = dlg.querySelector("[data-am-stage]");
  const spots = HOTSPOTS[art.id] || [];
  let found = [...(h.load(band).lab.found[art.id] || [])];
  let changed = false;
  let pos = { x: ART_W / 2, y: ART_H / 2 };

  const paint = () => {
    const r = stage.getBoundingClientRect();
    const scale = r.width / ART_W || 1;
    stage.style.setProperty("--lx", `${pos.x * scale}px`);
    stage.style.setProperty("--ly", `${pos.y * scale}px`);
    stage.style.setProperty("--lr", `${LIGHT_R * scale * 1.6}px`);
  };
  const show = (fresh) => {
    for (const i of found) {
      dlg.querySelector(`[data-am-tag="${i}"]`).hidden = false;
      dlg.querySelector(`[data-am-found-item="${i}"]`).hidden = false;
      dlg.querySelector(`[data-am-pip="${i}"]`).classList.add("is-on");
    }
    dlg.querySelector("[data-am-dark-count]").textContent =
      lang === "es"
        ? `${found.length} de ${spots.length} encontrados`
        : `${found.length} of ${spots.length} found`;
    const done = found.length === spots.length && spots.length > 0;
    dlg.querySelector("[data-am-dark-done]").hidden = !done;
    stage.classList.toggle("is-lit", done);
    dlg.querySelector("[data-am-guide]").hidden = done;
    if (fresh.length) {
      const words = fresh.map((i) => spots[i][2]);
      for (const i of fresh) dlg.querySelector(`[data-am-tag="${i}"]`).classList.add("is-new");
      dlg.querySelector("[data-am-dark-live]").textContent =
        (lang === "es"
          ? `Encontraste: ${words.join(", ")}. `
          : `You found: ${words.join(", ")}. `) +
        (done ? (lang === "es" ? "¡Todos los detalles!" : "Every detail found!") : "");
    }
  };
  const look = () => {
    paint();
    const { found: next, fresh } = addFound(found, spotsInLight(art.id, pos.x, pos.y));
    if (!fresh.length) return;
    found = next;
    changed = true;
    const p = h.load(band);
    const looked =
      found.length === spots.length && !p.lab.looked.includes(art.id)
        ? [...p.lab.looked, art.id]
        : p.lab.looked;
    h.save(band, { ...p, lab: { ...p.lab, looked, found: { ...p.lab.found, [art.id]: found } } });
    markDomain(h, band, room.id, "read", I);
    show(fresh);
  };
  const toPointer = (event) => {
    const r = stage.getBoundingClientRect();
    pos = clampLight(
      ((event.clientX - r.left) / r.width) * ART_W,
      ((event.clientY - r.top) / r.height) * ART_H,
    );
    look();
  };

  stage.addEventListener("pointermove", toPointer);
  stage.addEventListener("pointerdown", toPointer);
  stage.addEventListener("keydown", (event) => {
    const next = stepLight(pos, event.key, event.shiftKey);
    if (!next) return;
    event.preventDefault();
    pos = next;
    look();
  });
  dlg.addEventListener("click", (event) => {
    if (event.target.closest("[data-say]")) markDomain(h, band, room.id, "listen", I);
    if (event.target.closest("[data-am-dark-close]")) return dlg.close();
    if (event.target.closest("[data-am-guide]")) {
      const nextSpot = spots.findIndex((_, i) => !found.includes(i));
      if (nextSpot < 0) return;
      pos = clampLight(spots[nextSpot][0], spots[nextSpot][1]);
      look();
    }
  });
  dlg.addEventListener("close", () => {
    wrap.remove();
    open = null;
    if (changed) ctx.rerender();
  });
  window.addEventListener("resize", paint, { passive: true });
  open = { dlg, paint };
  show([]);
  dlg.showModal();
  paint();
  stage.focus();
}

export function closeTour() {
  closeTerm();
  closeDialogs();
  if (!open) return;
  window.removeEventListener("resize", open.paint);
  if (open.dlg.open) open.dlg.close();
  open = null;
}
