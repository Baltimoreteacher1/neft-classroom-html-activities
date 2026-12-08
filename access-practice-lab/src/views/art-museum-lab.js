// Gallery Lab pieces that live inside the Art Museum Tour views: Look Closer hotspots, the lobby "experiments" doors,
// the support-fading suggestion, the curator's nudge and the Visitor's Journal. Loaded by views/art-museum.js.
import { artSVG } from "../art-museum/art.js";
import { HOTSPOTS } from "../art-museum/hotspots.js";
import { badgesFor, BADGE_DEFS, journalText, suggestTier } from "../art-museum/lab-model.js";
import { artworkOf, bandContent } from "../art-museum/model.js";
import { i18nFor } from "../i18n.js";
import { html } from "../util.js";

export const LAB_IDS = ["mystery", "barrier", "remix", "journal"];
const vocabOf = (band, artId, word) => artworkOf(band, artId)?.vocab.find((v) => v.en === word) || { en: word, es: word };

/** Look Closer: a button opens five picture spots; each reveals a word. Spots stay out of the tab order until opened. */
export function hotspotsHTML(I, band, art) {
  const spots = HOTSPOTS[art.id] || [];
  return html`<div class="am-look" data-am-look="${art.id}">
    <button type="button" class="ghost small" data-am-look-toggle aria-expanded="false">
      ${I.T("Look closer", "Mira de cerca")}
    </button>
    <div class="am-spots" hidden>
      ${spots.map(([x, y], i) => {
        return html`<span class="am-spot" style="left:${(x / 4).toFixed(1)}%;top:${(y / 3).toFixed(1)}%"
          ><button type="button" class="am-spot-btn" data-am-spot="${i}" aria-pressed="false"
            aria-label="${I.S(`Spot ${i + 1} of ${spots.length}`, `Punto ${i + 1} de ${spots.length}`)}">${i + 1}</button
          ></span
        >`;
      })}
    </div>
    <ul class="am-look-words">
      ${spots.map(([, , word], i) => {
        const v = vocabOf(band, art.id, word);
        return html`<li data-am-spot-word="${i}" hidden><strong lang="en">${v.en}</strong>${I.mode === "en" ? "" : html` <span lang="es">${v.es}</span>`} <button type="button" class="ghost small" data-say="${v.en}" aria-label="${I.S(`Hear ${v.en}`, `Escuchar ${v.en}`)}">🔊</button></li>`;
      })}
    </ul>
    <p class="am-fine am-look-count" aria-live="polite" hidden></p>
  </div>`;
}

export function doorsHTML(I, band, progress, hrefFor) {
  const earned = badgesFor(band, progress).filter((b) => b.earned).length;
  const door = (id, icon, en, es, den, des) =>
    html`<a class="am-door" href="${hrefFor(band, id)}"><span class="am-door-icon" aria-hidden="true">${icon}</span><span><strong>${I.T(en, es)}</strong><small>${I.T(den, des)}</small></span></a>`;
  return html`<section aria-labelledby="amLab">
    <h2 id="amLab">${I.T("Gallery Lab: experiments", "Laboratorio de la galería: experimentos")}</h2>
    <div class="am-doors">
      ${door("mystery", "🔍", "Mystery Artwork", "Obra misteriosa", "Clues appear one at a time. Guess the artwork.", "Las pistas aparecen una por una. Adivina la obra.")}
      ${door("barrier", "🗣️", "Describe-to-Draw", "Describe y dibuja", "Describe a picture. A robot artist draws what it hears.", "Describe una imagen. Un robot artista dibuja lo que entiende.")}
      ${door("remix", "🎛️", "Remix Studio", "Estudio de remix", "Change an artwork with sliders, then explain what changed.", "Cambia una obra con controles y explica qué cambió.")}
      ${door("journal", "📓", "Visitor's Journal", "Diario del visitante", `${earned} of ${BADGE_DEFS.length} badges. Save or print your work.`, `${earned} de ${BADGE_DEFS.length} insignias. Guarda o imprime tu trabajo.`)}
    </div>
  </section>`;
}

/** One optional step down: shown only when the learner has finished a few tasks at this tier. They can say no. */
export function fadeHTML(I, progress) {
  const to = suggestTier(progress);
  if (!to) return "";
  return html`<div class="am-fade" role="region" aria-label="${I.S("Try less help", "Prueba con menos ayuda")}">
    <p>${I.T(`You finished several tasks at this tier. Want to try one step with less help? The question stays the same.`, `Terminaste varias tareas en este nivel. ¿Quieres probar un paso con menos ayuda? La pregunta es la misma.`)}</p>
    <button type="button" class="btn btn-primary" data-am-fade="yes" data-am-fade-to="${to}">${I.T("Try less help", "Probar con menos ayuda")}</button>
    <button type="button" class="ghost" data-am-fade="no">${I.T("Keep my help", "Mantener mi ayuda")}</button>
  </div>`;
}

export const nudgeHTML = (I, nudge) =>
  nudge ? html`<span class="am-tip am-nudge">${I.T(nudge.en, nudge.es)}</span>` : "";

export function journalHTML(I, band, progress, hrefFor) {
  const rooms = bandContent(band).rooms;
  const badges = badgesFor(band, progress);
  const written = (room) => room.tasks.filter((t) => progress.tasks[t.id]?.text);
  return html`<div class="am am-journal">
    <nav class="am-crumbs" aria-label="${I.S("Breadcrumb", "Ruta")}">
      <a href="${hrefFor(band)}">${I.T("Art Museum Tour", "Recorrido por el museo de arte")}</a> <span aria-hidden="true">/</span>
      <span>${I.T("Visitor's Journal", "Diario del visitante")}</span>
    </nav>
    <h1 tabindex="-1">${I.T("Visitor's Journal", "Diario del visitante")}</h1>
    <p class="am-fine">${I.T("Everything here stays on this device. Save it as a text file or print it for your teacher or family.", "Todo esto se queda en este dispositivo. Guárdalo como archivo de texto o imprímelo para tu docente o tu familia.")}</p>
    <section aria-labelledby="amBadges"><h2 id="amBadges">${I.T("Badges", "Insignias")}</h2>
      <ul class="am-badges">${badges.map((b) => html`<li class="${b.earned ? "is-earned" : ""}"><strong>${I.T(b.en, b.es)}</strong> <span>${b.earned ? I.T("Earned ✓", "Lograda ✓") : I.T(b.note[0], b.note[1])}</span></li>`)}</ul>
    </section>
    ${rooms.map((room) => html`<section><h2>${I.TO(room.title)}</h2>${written(room).length ? written(room).map((t) => html`<article class="am-entry"><h3>${I.TO(t.question)}</h3><p lang="en">${progress.tasks[t.id].text}</p></article>`) : html`<p class="am-fine">${I.T("Nothing written yet. Visit this gallery.", "Aún no hay nada escrito. Visita esta galería.")}</p>`}</section>`)}
    <div class="am-actions">
      <button type="button" class="btn btn-primary" data-am-export>${I.T("Save as a text file", "Guardar como archivo de texto")}</button>
      <button type="button" class="ghost" data-am-print>${I.T("Print", "Imprimir")}</button>
    </div>
  </div>`;
}

/** Event wiring for everything above. `h` carries the view's load/save so this file never imports the view back. */
export function mountLab(host, ctx, band, h) {
  const lang = i18nFor(ctx).mode === "es" ? "es" : "en";
  host.addEventListener("click", (event) => {
    const toggle = event.target.closest("[data-am-look-toggle]");
    if (toggle) {
      const box = toggle.closest("[data-am-look]");
      const open = toggle.getAttribute("aria-expanded") !== "true";
      toggle.setAttribute("aria-expanded", String(open));
      box.querySelector(".am-spots").hidden = !open;
      return;
    }
    const spot = event.target.closest("[data-am-spot]");
    if (spot) {
      const box = spot.closest("[data-am-look]");
      const on = spot.getAttribute("aria-pressed") !== "true";
      spot.setAttribute("aria-pressed", String(on));
      box.querySelector(`[data-am-spot-word="${spot.dataset.amSpot}"]`).hidden = !on;
      const total = box.querySelectorAll("[data-am-spot]").length;
      const found = box.querySelectorAll('[data-am-spot][aria-pressed="true"]').length;
      const note = box.querySelector(".am-look-count");
      note.hidden = found === 0;
      note.textContent = lang === "es" ? `${found} de ${total} puntos encontrados.` : `${found} of ${total} spots found.`;
      if (found === total) {
        const p = h.load(band);
        const id = box.dataset.amLook;
        if (!p.lab.looked.includes(id)) h.save(band, { ...p, lab: { ...p.lab, looked: [...p.lab.looked, id] } });
      }
      return;
    }
    const fade = event.target.closest("[data-am-fade]");
    if (fade) {
      const p = h.load(band);
      const tier = fade.dataset.amFade === "yes" ? Number(fade.dataset.amFadeTo) : p.tier;
      h.save(band, { ...p, tier, lab: { ...p.lab, faded: fade.dataset.amFade !== "yes" } });
      ctx.rerender();
      return;
    }
    if (event.target.closest("[data-am-print]")) return window.print();
    if (event.target.closest("[data-am-export]")) {
      const text = journalText(band, h.load(band), lang);
      const a = Object.assign(document.createElement("a"), { download: "art-museum-journal.txt", href: URL.createObjectURL(new Blob([text], { type: "text/plain" })) });
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }
  });
}
