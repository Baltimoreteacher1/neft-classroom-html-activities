// Gallery Lab pieces that live inside the Art Museum Tour views: Look Closer hotspots, the lobby "experiments" doors,
// the support-fading suggestion, the curator's nudge and the Visitor's Journal. Loaded by views/art-museum.js.
import { languageHelpHTML } from "./art-museum-help.js";
import { studioArtHTML } from "../lang/studio-art.js";
import { artSVG } from "../art-museum/art.js";
import { HOTSPOTS } from "../art-museum/hotspots.js";
import { badgesFor, BADGE_DEFS, journalText, suggestTier } from "../art-museum/lab-model.js";
import { artworkOf, bandContent } from "../art-museum/model.js";
import { i18nFor } from "../i18n.js";
import { dailyQuest, levelOf, questDoneToday, streakOf, xpOf } from "../art-museum/play-model.js";
import { html } from "../util.js";

export const LAB_IDS = ["mystery", "barrier", "remix", "journal", "match", "hunt", "exhibit", "chat"];
/** The curator challenge and its classroom and family pages (views/art-museum-curator.js, art-museum-teach.js). */
export const CURATOR_IDS = ["curator", "teach", "at-home"];
export const PLAY_ROUTES = ["match", "hunt", "exhibit", "chat"];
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

const QUEST_LABEL = {
  mystery: ["Mystery Artwork", "Obra misteriosa"],
  barrier: ["Describe-to-Draw", "Describe y dibuja"],
  remix: ["Remix Studio", "Estudio de remix"],
  match: ["Word Match", "Word Match"],
  hunt: ["Treasure Hunt", "Búsqueda del tesoro"],
  exhibit: ["Curate an Exhibit", "Arma una exposición"],
  chat: ["Chat with the Curator", "Habla con la curadora"],
};
const todayISO = () => new Date().toLocaleDateString("en-CA");

/** Level, XP bar, streak and today's quest, in one compact strip. Everything is derived from saved progress. */
export function hudHTML(I, band, progress, hrefFor) {
  const lv = levelOf(xpOf(band, progress));
  const today = todayISO();
  const quest = dailyQuest(band, today);
  const done = questDoneToday(progress, band, today);
  const streak = streakOf(progress.lab.days, today);
  return html`<section class="am-hud" aria-label="${I.S("Your museum progress", "Tu progreso en el museo")}">
    <div class="am-hud-level"><strong>${I.T("Level", "Nivel")} ${lv.level}: ${I.T(lv.title.en, lv.title.es)}</strong>
      <progress max="100" value="${lv.pct}" aria-label="${I.S("Progress to the next level", "Progreso al siguiente nivel")}">${lv.pct}%</progress>
      <small>${lv.next ? I.T(`${lv.xp} of ${lv.next} XP`, `${lv.xp} de ${lv.next} XP`) : I.T(`${lv.xp} XP. Top level!`, `${lv.xp} XP. ¡Nivel máximo!`)}</small></div>
    <div class="am-hud-streak"><strong>🔥 ${streak}</strong><small>${I.T(streak === 1 ? "day" : "days in a row", streak === 1 ? "día" : "días seguidos")}</small></div>
    <a class="am-hud-quest ${done ? "is-done" : ""}" href="${hrefFor(band, quest)}"><small>${I.T("Today's quest", "Misión de hoy")}</small><strong>${I.T(QUEST_LABEL[quest][0], QUEST_LABEL[quest][1])}</strong><small>${done ? I.T("Done ✓ +20 XP", "Hecha ✓ +20 XP") : I.T("Bonus +20 XP", "Bono +20 XP")}</small></a>
  </section>`;
}

export function doorsHTML(I, band, progress, hrefFor) {
  const earned = badgesFor(band, progress).filter((b) => b.earned).length;
  const door = (id, icon, en, es, den, des) =>
    html`<a class="am-door" href="${hrefFor(band, id)}"><span class="am-door-icon" aria-hidden="true">${icon}</span><span><strong>${I.T(en, es)}</strong><small>${I.T(den, des)}</small></span></a>`;
  return html`<section aria-labelledby="amLab">
    <h2 id="amLab">${I.T("Gallery Lab", "Laboratorio de la galería")}</h2>
    <div class="am-doors">
      ${door("mystery", "🔍", "Mystery Artwork", "Obra misteriosa", "Clues, one at a time.", "Pistas, una por una.")}
      ${door("hunt", "🗺️", "Treasure Hunt", "Búsqueda del tesoro", "Find the word in the art.", "Encuentra la palabra en la obra.")}
      ${door("match", "🃏", "Word Match", "Word Match", "Match pictures and words.", "Une imágenes y palabras.")}
      ${door("barrier", "🗣️", "Describe-to-Draw", "Describe y dibuja", "A robot draws what you say.", "Un robot dibuja lo que dices.")}
      ${door("remix", "🎛️", "Remix Studio", "Estudio de remix", "Change art, explain why.", "Cambia la obra, explica por qué.")}
      ${door("exhibit", "🖼️", "Curate an Exhibit", "Arma una exposición", "Pick three, say why.", "Elige tres, di por qué.")}
      ${door("chat", "💬", "Chat with the Curator", "Habla con la curadora", "Three questions about art.", "Tres preguntas sobre arte.")}
      ${door("journal", "📓", "Visitor's Journal", "Diario del visitante", `${earned} of ${BADGE_DEFS.length} badges. Save or print.`, `${earned} de ${BADGE_DEFS.length} insignias. Guarda o imprime.`)}
    </div>
  </section>`;
}

/** One optional step down: shown only when the learner has finished a few tasks at this tier. They can say no. */
export function fadeHTML(I, progress) {
  const to = suggestTier(progress);
  if (!to) return "";
  return html`<div class="am-fade" role="region" aria-label="${I.S("Try less help", "Prueba con menos ayuda")}">
    <p>${I.T(`You finished some tasks with this much help. Do you want to try one step with less help? The question stays the same.`, `Terminaste algunas tareas con esta ayuda. ¿Quieres probar un paso con menos ayuda? La pregunta es la misma.`)}</p>
    <button type="button" class="btn btn-primary" data-am-fade="yes" data-am-fade-to="${to}">${I.T("Try less help", "Probar con menos ayuda")}</button>
    <button type="button" class="ghost" data-am-fade="no">${I.T("Keep my help", "Mantener mi ayuda")}</button>
  </div>`;
}

export const nudgeHTML = (I, nudge) =>
  nudge ? html`<span class="am-tip am-nudge">${I.T(nudge.en, nudge.es)}</span>` : "";

export function journalHTML(I, band, progress, hrefFor) {
  const rooms = bandContent(band).rooms;
  const badges = badgesFor(band, progress);
  const labels = Object.values(progress.lab.curator.works).filter((e) => e.label.done);
  const written = (room) => room.tasks.filter((t) => progress.tasks[t.id]?.text);
  return html`<div class="am am-journal">
    <nav class="am-crumbs" aria-label="${I.S("Breadcrumb", "Ruta")}">
      <a href="${hrefFor(band)}">${I.T("Art Museum Tour", "Recorrido por el museo de arte")}</a> <span aria-hidden="true">/</span>
      <span>${I.T("Visitor's Journal", "Diario del visitante")}</span>
    </nav>
    <h1 tabindex="-1">${I.T("Visitor's Journal", "Diario del visitante")}</h1>
    ${studioArtHTML("journal", { I, grades: band })}
    ${languageHelpHTML(I, band, progress.tier, "journal")}
    ${hudHTML(I, band, progress, hrefFor)}
    <p class="am-fine">${I.T("Your work stays on this device. Save it as a text file. Or print it for your teacher or family.", "Tu trabajo se queda en este dispositivo. Guárdalo como archivo de texto. O imprímelo para tu docente o tu familia.")}</p>
    <section aria-labelledby="amBadges"><h2 id="amBadges">${I.T("Badges", "Insignias")}</h2>
      <ul class="am-badges">${badges.map((b) => html`<li class="${b.earned ? "is-earned" : ""}"><strong>${I.T(b.en, b.es)}</strong> <span>${b.earned ? I.T("Earned ✓", "Lograda ✓") : I.T(b.note[0], b.note[1])}</span></li>`)}</ul>
    </section>
    ${rooms.map((room) => html`<section><h2>${I.TO(room.title)}</h2>${written(room).length ? written(room).map((t) => html`<article class="am-entry"><h3>${I.TO(t.question)}</h3><p lang="en">${progress.tasks[t.id].text}</p></article>`) : html`<p class="am-fine">${I.T("Nothing here yet. Visit this gallery.", "Todavía no hay nada aquí. Visita esta galería.")}</p>`}</section>`)}
    ${labels.length ? html`<section aria-labelledby="amLabels"><h2 id="amLabels">${I.T("My museum labels", "Mis etiquetas del museo")}</h2>${labels.map((e) => html`<article class="am-entry"><p class="am-label-card" lang="en">${e.label.card}</p></article>`)}</section>` : ""}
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
