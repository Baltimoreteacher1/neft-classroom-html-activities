// Art Museum Tour: gallery rooms of original artworks, each with five English tasks (describe, notice, compare,
// opinion with evidence, tell the story). The learner picks a support tier; the question never changes with it.
// Speaking (recorder) and writing both count. Progress stays on this device. Separate from the Language Museum.
import { artSVG } from "../art-museum/art.js";
import { artworkEntry, challengeHref, CURATOR_TITLES, exhibitHref, leadFor } from "../art-museum/curator-catalog.js";
import { curatorWork, isStarted } from "../art-museum/curator-state.js";
import { curatorNudge } from "../art-museum/lab-model.js";
import {
  BAND_DEMAND,
  bandContent,
  cleanProgress,
  GRADE_BANDS,
  isDone,
  markTask,
  reviewWriting,
  roomOf,
  roomProgress,
  STORE_PREFIX,
  supportsFor,
  TIER_IDS,
  TIERS,
} from "../art-museum/model.js";
import { recorderHTML } from "../components.js";
import { CURATOR_IDS, doorsHTML, fadeHTML, hotspotsHTML, hudHTML, journalHTML, LAB_IDS, mountLab, nudgeHTML, PLAY_ROUTES } from "./art-museum-lab.js";
import { addDay } from "../art-museum/play-model.js";
import { holoCards, holoArtworks } from "../art-museum/holo-model.js";
import { closeTour, foundChipsHTML, glowLayerHTML, glowStripHTML, mountStudio, pocketHTML, toolsHTML } from "./art-museum-studio.js";
import { drawingThumbHTML } from "./art-museum-draw.js";
import { zoomButtonHTML } from "./art-museum-zoom.js";
import { domainStripHTML, markDomain } from "./art-museum-kit.js";
import { meterHTML, mountDomains, passportHTML, pathHTML, refreshPathFor, stepNavHTML, taskStep, warmupHTML } from "./art-museum-domains.js";
import { i18nFor } from "../i18n.js";
import { isRecording } from "../recorder.js";
import { labBackHTML } from "../future-language/lab-bar.js";
import { BASE, ensureStylesheet, html, raw, safeJson, storage } from "../util.js";

const BAND_PICKS = [
  ["K", "Kindergarten", "Kínder"],
  ["1", "Grade 1", "1.º grado"],
  ["2-3", "Grades 2–3", "Grados 2–3"],
  ["3-5", "Grades 3–5", "Grados 3–5"],
  ["6-8", "Grades 6–8", "Grados 6–8"],
];
const href = (band, roomId = "", task = 0) =>
  `${BASE}/art-museum${roomId ? `/${roomId}` : ""}?grades=${encodeURIComponent(band)}${task ? `&task=${task}` : ""}`;
const labHref = (band, id, n = 0) => `${BASE}/art-museum/${id}?grades=${encodeURIComponent(band)}${n ? `&task=${n}` : ""}`;
const recKey = (taskId) => `art-museum:${taskId}`;
const MOVE_TIPS = {
  words: [
    "Add more words: say what you see and why.",
    "Agrega más palabras: di qué ves y por qué.",
  ],
};

// One feedback message survives the re-render that follows a check.
let flash = null;
// The task on screen in the room last rendered.
let current = null;
// The games module, loaded only on a game route.
let games = null;
// The Holo Tour module, loaded only on its route.
let holo = null;
// Meet the Artists (real artworks), loaded only on its route.
let masters = null;
// The curator challenge and its teach and at-home pages, loaded only on their routes.
let curator = null;
let teach = null;
// Stops read-along speech when the room view leaves.
let domainsCleanup = null;
const helpers = { load: (band) => load(band), save: (band, p) => save(band, p) };

const load = (band) => cleanProgress(band, safeJson(storage.get(STORE_PREFIX + band), {}));
// Every save notes today as a visit day (a date only, never a name) so the streak can be derived.
const save = (band, progress) =>
  storage.set(STORE_PREFIX + band, JSON.stringify({ ...progress, lab: { ...progress.lab, days: addDay(progress.lab.days, new Date().toLocaleDateString("en-CA")) } }));
const bandOf = (ctx) => (GRADE_BANDS.includes(ctx.band) ? ctx.band : "6-8");
// "Curate an Exhibit" with an artwork in the link is the last step of the curator challenge.
const isCurator = (route) => route.id === "curator" || (route.id === "exhibit" && Boolean(artworkEntry(route.sub)));
// A shared challenge, teach or at-home link opens without a grade; it uses the saved grade if the artwork is for it.
const opensWithoutGrade = (route) => isCurator(route) || CURATOR_IDS.includes(route.id);
const curatorBand = (ctx) => {
  const band = bandOf(ctx);
  const bands = artworkEntry(ctx.route.sub)?.bands;
  return ctx.route.grades || !bands || bands.includes(band) ? band : bands[bands.length - 1];
};
const viewBand = (ctx) => (opensWithoutGrade(ctx.route) ? curatorBand(ctx) : bandOf(ctx));
const es = (text) => html`<span lang="es">${text}</span>`;

/** The landing's three doors: the curator challenge, saved work, and the galleries further down the page. */
function curatorDoorsHTML(I, band, progress) {
  const id = leadFor(band);
  const last = progress.lab.curator.last;
  const work = curatorWork(progress, last);
  const open = last && isStarted(work) && !work.label.done;
  return html`<div class="cu-door">
    <h2>${I.T("The Artwork You Can't See", "La obra que no puedes ver")}</h2>
    <p>${I.T("Imani cannot see this picture. Pick words that tell about it. She will draw what you say.", "Imani no puede ver esta imagen. Elige palabras que la describen. Ella dibujará lo que digas.")}</p>
    <div class="am-picks">
      ${open ? html`<a class="btn btn-primary" href="${work.step === "curate" ? exhibitHref(band, last) : challengeHref(band, last, work.step)}" data-cu-continue>${I.T("Continue", "Continuar")}<span class="visually-hidden">: ${I.T(CURATOR_TITLES[last].title.en, CURATOR_TITLES[last].title.es)}</span></a>` : ""}
      <a class="btn ${open ? "" : "btn-primary"}" href="${challengeHref(band, id)}" data-cu-try>${I.T("Try the curator challenge", "Prueba el reto de curaduría")}</a>
      <button type="button" class="btn" data-cu-browse>${I.T("Browse the galleries", "Recorrer las galerías")}</button>
    </div>
  </div>`;
}
const leadArtHTML = (I, band) => {
  const id = leadFor(band);
  const t = CURATOR_TITLES[id];
  return t.w
    ? html`<figure class="am-hero-art"><img src="${BASE}/masterworks/${id}.webp" alt="${I.S(`${t.title.en}, ${t.artist}`, `${t.title.es}, ${t.artist}`)}" width="${t.w}" height="${t.h}" decoding="async" fetchpriority="high" /></figure>`
    : html`<figure class="am-hero-art">${raw(artSVG(id))}</figure>`;
};

function pickerHTML(I) {
  return html`<div class="am">
    <section class="am-hero">
      <div>
        <p class="am-kicker">${I.T("Art Museum Tour", "Recorrido por el museo de arte")}</p>
        <h1>
          ${I.T("Walk the galleries. Talk about art in English.", "Recorre las galerías. Habla de arte en inglés.")}
        </h1>
        <p>
          ${I.T("Pick your grade. Each grade has its own art, words and activities.", "Elige tu grado. Cada grado tiene su propio arte, sus palabras y sus actividades.")}
        </p>
        <div class="am-picks">
          ${BAND_PICKS.map(([b, en, esLabel]) => html`<a class="btn btn-primary" href="${href(b)}">${I.T(en, esLabel)}</a>`)}
        </div>
      </div>
      <figure class="am-hero-art">${raw(artSVG("g35-deco"))}</figure>
    </section>
  </div>`;
}

function tierPickerHTML(I, tier) {
  return html`<fieldset class="am-tiers">
    <legend>
      ${I.T("How much English support do you want?", "¿Cuánto apoyo en inglés quieres?")}
    </legend>
    <div class="am-tier-options">
      ${TIER_IDS.map(
        (t) =>
          html`<label class="am-tier ${t === tier ? "is-on" : ""}"
            ><input
              type="radio"
              name="am-tier"
              value="${t}"
              data-am-tier
              ${t === tier ? raw("checked") : ""}
            /><span
              ><strong>${I.T(TIERS[t].shortEn, TIERS[t].shortEs)}</strong>
              <small>${I.T(TIERS[t].en, TIERS[t].es)}</small></span
            ></label
          >`,
      )}
    </div>
    <p class="am-fine">
      ${I.T("Pick how much help you want. The question stays the same. You can change your help any time.", "Elige cuánta ayuda quieres. La pregunta es la misma. Puedes cambiar tu ayuda en cualquier momento.")}
    </p>
  </fieldset>`;
}

/** The Holo Tour door: the one recommended path through all four language domains on a single artwork. */
function holoFeatureHTML(I, band, progress) {
  const arts = holoArtworks(band);
  const cards = holoCards(progress.lab.holo);
  return html`<a class="am-holo-feature" href="${labHref(band, "holo")}">
    <span class="am-holo-feature-art" aria-hidden="true">${raw(artSVG(arts[Math.min(cards, arts.length - 1)].id))}</span>
    <span class="am-holo-feature-copy">
      <small>Holo Tour · ${I.T("New", "Nuevo")}</small>
      <strong>${I.T("Listen, read, speak and write about one artwork", "Escucha, lee, habla y escribe sobre una obra")}</strong>
      <span>${I.T(`Earn a holo card for each artwork. Your vault: ${cards} of ${arts.length}.`, `Gana una tarjeta holográfica por cada obra. Tu bóveda: ${cards} de ${arts.length}.`)}</span>
    </span>
    <span class="am-holo-feature-go" aria-hidden="true">→</span>
  </a>`;
}

// The door to Meet the Artists (real public-domain artworks). Thumbnails only; the wing loads its own code.
const ARTIST_DOOR_THUMBS = ["hokusai-wave", "vangogh-starry", "nebamun-tomb", "tanner-banjo"];
function artistsDoorHTML(I, band) {
  return html`<a class="am-artists-door" href="${labHref(band, "artists")}">
    <span class="am-artists-door-wall" aria-hidden="true">${ARTIST_DOOR_THUMBS.map((id) => html`<img src="${BASE}/masterworks/thumbs/${id}.webp" alt="" width="96" height="72" loading="lazy" decoding="async" />`)}</span>
    <span class="am-artists-door-copy">
      <small>${I.T("New wing · 48 real masterpieces", "Nueva sala · 48 obras maestras reales")}</small>
      <strong>${I.T("Meet the Artists", "Conoce a los artistas")}</strong>
      <span>${I.T("Look at famous art. Tell about it in English. Talk to the people in it. Then make your own.", "Mira arte famoso. Habla de él en inglés. Habla con las personas del cuadro. Luego haz el tuyo.")}</span>
    </span>
    <span class="am-holo-feature-go" aria-hidden="true">→</span>
  </a>`;
}

function lobbyHTML(I, band, progress) {
  const c = bandContent(band);
  const d = BAND_DEMAND[band];
  return html`<div class="am">
    ${labBackHTML(I, band)}
    <section class="am-hero">
      <div>
        <p class="am-kicker">
          ${I.T("Art Museum Tour", "Recorrido por el museo de arte")} · ${I.T(d.labelEn, d.labelEs)}
        </p>
        <h1 tabindex="-1">${I.T("Welcome to the galleries.", "Bienvenidos a las galerías.")}</h1>
        <p class="am-welcome">${I.T("Look at art. Talk about it in English. Then make your own.", "Mira arte. Habla de él en inglés. Luego haz el tuyo.")}</p>
        ${d.adultGuided ? html`<p class="am-note">${I.T("Grown-ups: read the questions aloud and let your child point and talk. Every answer counts.", "Personas adultas: lean las preguntas en voz alta y dejen que su hijo señale y hable. Toda respuesta cuenta.")}</p>` : ""}
        ${curatorDoorsHTML(I, band, progress)}
      </div>
      ${leadArtHTML(I, band)}
    </section>
    ${fadeHTML(I, progress)}
    <section aria-labelledby="amPlaces">
      <h2 id="amPlaces" tabindex="-1">${I.T("Pick a place to start", "Elige un lugar para empezar")}</h2>
      <div class="am-places">
        ${artistsDoorHTML(I, band)}
        ${holoFeatureHTML(I, band, progress)}
      </div>
    </section>
    <section aria-labelledby="amRooms">
      <h2 id="amRooms" tabindex="-1">${I.T("Choose a gallery", "Elige una galería")}</h2>
      <div class="am-rooms">
        ${c.rooms.map((room) => {
          const rp = roomProgress(band, room.id, progress);
          return html`<a class="am-room-card" href="${href(band, room.id)}"
            ><div class="am-room-thumbs">${room.artworks.map((a) => raw(artSVG(a.id)))}</div>
            <div class="am-room-copy">
              <h3>${I.TO(room.title)}</h3>
              <p>${I.TO(room.intro)}</p>
              <span class="am-status"
                >${rp.done === rp.total ? I.T("Gallery complete ✓", "Galería completa ✓") : I.T(`${rp.done} of ${rp.total} tasks done`, `${rp.done} de ${rp.total} tareas hechas`)}</span
              >
            </div></a
          >`;
        })}
      </div>
    </section>
    ${doorsHTML(I, band, progress, labHref)}
    <details class="am-more" data-am-more>
      <summary>${I.T("My progress and help level", "Mi progreso y nivel de ayuda")}</summary>
      ${hudHTML(I, band, progress, labHref)}
      ${passportHTML(I, band, progress, href)}
      ${tierPickerHTML(I, progress.tier)}
    </details>
    <p class="am-fine">
      ${I.T("This is practice. It is not a test. Your work stays on this device. Recordings are never uploaded.", "Esto es práctica. No es una prueba. Tu trabajo se queda en este dispositivo. Las grabaciones nunca se suben.")}
      ${I.T("The gallery artworks are original art made for this tour in the style of each art movement. Meet the Artists shows real artworks that are in the public domain.", "Las obras de las galerías son arte original hecho para este recorrido con el estilo de cada movimiento artístico. Conoce a los artistas muestra obras reales de dominio público.")}
    </p>
  </div>`;
}

function artworkHTML(I, band, art, n, lab, gold) {
  const found = lab.found;
  const titleId = `am-art-${art.id}`;
  return html`<figure class="am-artwork${gold ? " is-gold" : ""}" aria-labelledby="${titleId}">
    <div class="am-frame">${raw(artSVG(art.id, { label: I.S(art.alt.en, art.alt.es) }))}${glowLayerHTML(art)}${hotspotsHTML(I, band, art)}${zoomButtonHTML(I, art)}</div>
    ${toolsHTML(I, band, art, lab)}
    <figcaption>
      <span class="am-plaque-n" aria-hidden="true">${n}</span
      ><span
        ><strong id="${titleId}" lang="en">${I.TARGET(art.title.en, art.title.es)}</strong
        ><span class="am-movement">${I.T(art.movement.en, art.movement.es)}</span></span
      >
    </figcaption>
    <div class="am-keep">${pocketHTML(I, band, art, found)}${drawingThumbHTML(I, band, art, lab.drawn || {})}</div>
    <details class="am-card">
      <summary>${I.T("Read the museum card", "Leer la ficha del museo")}</summary>
      <p lang="en">${I.TARGET(art.card.en, art.card.es)}</p>
      <button type="button" class="ghost small" data-say="${art.card.en}">
        ${I.T("Hear the card", "Escuchar la ficha")}
      </button>
    </details>
  </figure>`;
}

function supportsHTML(I, s, task) {
  return html`${s.starter ? html`<p class="am-starter"><span>${I.T("Start with:", "Empieza con:")}</span> <strong lang="en">${s.starter.en}</strong></p>` : ""}
  ${
    s.frames.length
      ? html`<div class="am-frames">
          <h4>${I.T("Sentence frames", "Marcos de oración")}</h4>
          <ul>
            ${s.frames.map((f) => html`<li lang="en">${f.en}</li>`)}
          </ul>
        </div>`
      : ""
  }
  ${
    s.wordBank.length
      ? html`<div class="am-bank">
          <h4 id="amBank-${task.id}">
            ${I.T("Word bank: tap a word to add it", "Banco de palabras: toca una palabra para agregarla")}
          </h4>
          <div class="am-chips" role="group" aria-labelledby="amBank-${task.id}">
            ${s.wordBank.map((wd) => html`<button type="button" class="am-chip" data-am-insert="${wd.en}" lang="en">${wd.en}</button>`)}
          </div>
        </div>`
      : ""
  }
  ${
    s.pictureWords.length
      ? html`<div class="am-pictures">
          <h4>${I.T("Picture words", "Palabras con imagen")}</h4>
          <ul>
            ${s.pictureWords.map(
              (wd) =>
                html`<li>
                  <span class="am-pic" aria-hidden="true">${wd.pic}</span
                  ><span><strong lang="en">${wd.en}</strong> ${es(wd.es)}</span
                  ><button
                    type="button"
                    class="am-hear"
                    data-say="${wd.en}"
                    aria-label="${I.S(`Hear ${wd.en}`, `Escuchar ${wd.en}`)}"
                  >
                    🔊
                  </button>
                </li>`,
            )}
          </ul>
        </div>`
      : ""
  }
  ${
    s.bridge
      ? html`<div class="am-bridge">
          <h4>${I.T("English and Spanish bridge", "Puente inglés y español")}</h4>
          <p><strong lang="en">${s.bridge.question.en}</strong><br />${es(s.bridge.question.es)}</p>
          <ul>
            ${s.bridge.frames.map((f) => html`<li><span lang="en">${f.en}</span> ${es(`(${f.es})`)}</li>`)}
          </ul>
          <button type="button" class="ghost small" data-say-es="${s.bridge.question.es}">
            ${I.T("Hear the question in Spanish", "Escuchar la pregunta en español")}
          </button>
          <p class="am-fine">
            ${I.T("Spanish here is a draft; answer in English.", "El español aquí es un borrador; responde en inglés.")}
          </p>
        </div>`
      : ""
  }`;
}

function feedbackHTML(I, result, nudge) {
  if (!result) return "";
  if (result.ok)
    return html`<span class="am-stamp" aria-hidden="true">✓ ${I.T("Stamped", "Sellado")}</span>${I.T(`Saved! You wrote ${result.words} words, and you answered the question.`, `¡Guardado! Escribiste ${result.words} palabras y respondiste la pregunta.`)}${nudgeHTML(I, nudge)}`;
  const tips = result.missing.map((m) =>
    m === "words"
      ? I.T(
          `${MOVE_TIPS.words[0]} (${result.words} of ${result.minWords})`,
          `${MOVE_TIPS.words[1]} (${result.words} de ${result.minWords})`,
        )
      : I.T(result.move.en, result.move.es),
  );
  return html`${I.T("Almost there.", "Ya casi.")}
  ${tips.map((t) => html`<span class="am-tip">${t}</span>`)}`;
}

function taskHTML(I, band, room, task, index, progress) {
  const s = supportsFor(band, task, progress.tier);
  const entry = progress.tasks[task.id];
  const d = BAND_DEMAND[band];
  const key = recKey(task.id);
  const fb = flash?.taskId === task.id ? flash.result : null;
  const next = room.tasks[index + 1];
  return html`<section class="am-task" data-am-task="${task.id}" data-am-step="${taskStep(progress, task.id)}" aria-labelledby="amTaskTitle">
    <p class="am-kicker">
      ${I.T(`Task ${index + 1} of ${room.tasks.length}`, `Tarea ${index + 1} de ${room.tasks.length}`)}
      · ${I.T(s.functionName.en, s.functionName.es)}
    </p>
    <h2 id="amTaskTitle" tabindex="-1" lang="en">${task.question.en}</h2>
    ${I.mode !== "en" && !s.bridge ? html`<p class="am-gloss">${es(task.question.es)}</p>` : ""}
    ${s.readAloud ? html`<button type="button" class="btn" data-say="${task.question.en}">${I.T("Hear the question", "Escuchar la pregunta")}</button>` : ""}
    ${pathHTML(I, progress, task)}
    ${warmupHTML(I, band, task, progress)}
    <div class="am-support am-tier-${progress.tier}">${supportsHTML(I, s, task)}${foundChipsHTML(I, band, room, progress.lab.found, task.id)}</div>
    <div class="am-respond">
      <section class="am-say" aria-labelledby="amSay">
        <h3 id="amSay"><span class="am-step-n" aria-hidden="true">3</span> ${I.T("Say it", "Dilo")}</h3>
        <p class="am-fine">
          ${I.T("Record your answer. A recording counts as a finished task.", "Graba tu respuesta. Una grabación cuenta como tarea terminada.")}
        </p>
        ${recorderHTML(key, { i18n: I, recording: isRecording(key) })}${entry?.spoke ? html`<p class="am-done-note">✓ ${I.T("Spoken answer counted.", "Respuesta hablada contada.")}</p>` : ""}
      </section>
      <section class="am-write" aria-labelledby="amWrite">
        <h3 id="amWrite"><span class="am-step-n" aria-hidden="true">4</span> ${I.T("Write it", "Escríbelo")}</h3>
        <label for="amText-${task.id}"
          >${I.T(`Your answer in English (aim for about ${d.targetWords} words)`, `Tu respuesta en inglés (intenta unas ${d.targetWords} palabras)`)}</label
        >
        <textarea
          id="amText-${task.id}"
          data-am-text="${task.id}"
          rows="${band === "K" || band === "1" ? 3 : 5}"
          maxlength="1200"
          lang="en"
          spellcheck="true"
        >
${entry?.text || ""}</textarea>
        ${meterHTML(I, band, task, progress.tier, entry?.text || "")}
        ${glowStripHTML(I, room)}
        <button type="button" class="btn btn-primary" data-am-check="${task.id}">
          ${I.T("Check my writing", "Revisar mi escritura")}
        </button>
        <p class="am-feedback ${fb?.ok ? "is-ok" : ""}" role="status" aria-live="polite">
          ${feedbackHTML(I, fb, flash?.taskId === task.id ? flash.nudge : null)}
        </p>
        ${entry?.wrote && !fb ? html`<p class="am-done-note">✓ ${I.T("Written answer saved.", "Respuesta escrita guardada.")}</p>` : ""}
      </section>
    </div>
    ${stepNavHTML(I, progress, task)}
    <div class="am-next">
      ${isDone(entry) ? html`<span class="am-done-note">✓ ${I.T("Task done", "Tarea hecha")}</span>` : html`<span class="am-fine">${I.T("Say it or write it to finish this task.", "Dilo o escríbelo para terminar esta tarea.")}</span>`}
      ${next ? html`<a class="btn ${isDone(entry) ? "btn-primary" : ""}" href="${href(band, room.id, index + 2)}">${I.T("Next task", "Siguiente tarea")} →</a>` : html`<a class="btn ${isDone(entry) ? "btn-primary" : ""}" href="${href(band)}">${I.T("Back to the galleries", "Volver a las galerías")}</a>`}
    </div>
  </section>`;
}

// The help picker re-renders the page; it stays open while the learner is choosing.
let helpOpen = false;

function roomHTML(I, band, room, index, progress) {
  const rp = roomProgress(band, room.id, progress);
  const task = room.tasks[index];
  const other = bandContent(band).rooms.find((r) => r.id !== room.id);
  return html`<div class="am am-room">
    <nav class="am-crumbs" aria-label="${I.S("Breadcrumb", "Ruta")}">
      <a href="${href(band)}">${I.T("Art Museum Tour", "Recorrido por el museo de arte")}</a>
      <span aria-hidden="true">/</span> <span>${I.TO(room.title)}</span>
    </nav>
    <header class="am-room-head">
      <div>
        <h1>${I.TO(room.title)}</h1>
        <p>${I.TO(room.intro)}</p>
      </div>
      <span class="am-status" aria-live="polite"
        >${I.T(`${rp.done} of ${rp.total} tasks done`, `${rp.done} de ${rp.total} tareas hechas`)}</span
      >
    </header>
    <section
      class="am-wall"
      aria-label="${I.S("Artworks in this gallery", "Obras en esta galería")}"
    >
      ${room.artworks.map((a, i) => artworkHTML(I, band, a, i + 1, progress.lab, rp.done === rp.total))}
    </section>
    ${fadeHTML(I, progress)}
    <nav class="am-steps" aria-label="${I.S("Tasks in this gallery", "Tareas en esta galería")}">
      <ol>
        ${room.tasks.map((t, i) => {
          const s = supportsFor(band, t, progress.tier);
          return html`<li>
            <a
              href="${href(band, room.id, i + 1)}"
              ${i === index ? raw('aria-current="step"') : ""}
              class="${isDone(progress.tasks[t.id]) ? "is-done" : ""}"
              ><span aria-hidden="true">${isDone(progress.tasks[t.id]) ? "✓" : i + 1}</span
              >${I.T(s.functionName.en, s.functionName.es)}${isDone(progress.tasks[t.id]) ? html`<span class="visually-hidden">${I.S(" (done)", " (hecha)")}</span>` : ""}</a
            >
          </li>`;
        })}
      </ol>
    </nav>
    <details class="am-more" data-am-help ${helpOpen ? raw("open") : ""}>
      <summary>${I.T("Change my help:", "Cambiar mi ayuda:")} ${I.T(TIERS[progress.tier].shortEn, TIERS[progress.tier].shortEs)}</summary>
      ${tierPickerHTML(I, progress.tier)}
    </details>
    ${taskHTML(I, band, room, task, index, progress)}
    <details class="am-more">
      <summary>${I.T("My skills in this gallery", "Mis destrezas en esta galería")}</summary>
    ${domainStripHTML(I, band, room.id, progress.lab.domains?.[room.id] || [])}
    <p class="am-holo-link"><a href="${labHref(band, "holo", holoArtworks(band).findIndex((a) => a.roomId === room.id) + 1)}">${I.T("Use all four on one artwork in the Holo Tour →", "Usa los cuatro en una obra en el Holo Tour →")}</a></p>
    </details>
    ${
      rp.done === rp.total
        ? html`<section class="am-complete">
            <h2>${I.T("Gallery complete!", "¡Galería completa!")}</h2>
            <p>
              ${I.T("You described, noticed, compared, argued and told a story about art in English.", "Describiste, observaste, comparaste, argumentaste y contaste una historia sobre arte en inglés.")}
            </p>
            ${other ? html`<a class="btn btn-primary" href="${href(band, other.id)}">${I.T("Visit the next gallery:", "Visita la siguiente galería:")} ${I.TO(other.title)}</a>` : ""}
          </section>`
        : ""
    }
  </div>`;
}

export async function render(ctx) {
  await Promise.all([ensureStylesheet("art-museum.css"), ensureStylesheet("fl-bar.css")]);
  const I = i18nFor(ctx);
  const title = I.S("Art Museum Tour", "Recorrido por el museo de arte");
  if (!ctx.route.grades && !opensWithoutGrade(ctx.route)) return { title, html: pickerHTML(I) };
  const band = viewBand(ctx);
  const progress = load(band);
  if (isCurator(ctx.route)) {
    [curator] = await Promise.all([import("./art-museum-curator.js"), ensureStylesheet("art-museum-curator.css"), ensureStylesheet("living.css")]);
    return curator.renderCurator(ctx, I, band, progress, labHref, tierPickerHTML(I, progress.tier));
  }
  curator?.unmountCurator();
  curator = null;
  if (CURATOR_IDS.includes(ctx.route.id)) {
    [teach] = await Promise.all([import("./art-museum-teach.js"), ensureStylesheet("art-museum-curator.css")]);
    return teach.renderTeach(ctx, I, band, progress, labHref);
  }
  teach?.unmountTeach();
  teach = null;
  if (ctx.route.id === "holo") {
    [holo] = await Promise.all([import("./art-museum-holo.js"), ensureStylesheet("art-museum-holo.css")]);
    games = null;
    return { chrome: "activity", title: `Holo Tour · ${title}`, html: holo.renderHolo(ctx, I, band, progress, labHref) };
  }
  holo?.unmountHolo();
  holo = null;
  if (ctx.route.id === "artists") {
    [masters] = await Promise.all([import("./art-museum-masters.js"), ensureStylesheet("art-museum-masters.css")]);
    games = null;
    return masters.renderMasters(ctx, I, band, progress, href, tierPickerHTML(I, progress.tier));
  }
  masters?.unmountMasters();
  masters = null;
  if (LAB_IDS.includes(ctx.route.id)) {
    if (ctx.route.id === "journal") return { title, html: journalHTML(I, band, progress, labHref) };
    games = PLAY_ROUTES.includes(ctx.route.id)
      ? await import("./art-museum-play.js")
      : await import("./art-museum-games.js");
    return { chrome: "activity", title, html: games.renderGame(ctx, I, band, progress, labHref) };
  }
  games = null;
  const room = ctx.route.id ? roomOf(band, ctx.route.id) : null;
  if (!room) return { title, html: lobbyHTML(I, band, progress) };
  const asked = Number(ctx.route.tab);
  const firstOpen = room.tasks.findIndex((t) => !isDone(progress.tasks[t.id]));
  // Without ?task=, stay on the task in view: finishing it must not swap the screen under the learner's feedback.
  const index = asked >= 1 && asked <= room.tasks.length ? asked - 1 : current?.key === `${band}/${room.id}` ? current.index : Math.max(0, firstOpen);
  current = { key: `${band}/${room.id}`, index };
  if (flash && !room.tasks.some((t) => t.id === flash.taskId)) flash = null;
  return {
    chrome: "activity",
    title: `${I.S(room.title.en, room.title.es)} · ${title}`,
    html: roomHTML(I, band, room, index, progress),
  };
}

export function mount(root, ctx) {
  const host = root.querySelector(".am");
  if (!host || (!ctx.route.grades && !opensWithoutGrade(ctx.route))) return;
  const band = viewBand(ctx);
  mountLab(host, ctx, band, helpers);
  curator?.mountCurator(host, ctx, i18nFor(ctx), band, helpers);
  teach?.mountTeach(host, ctx, i18nFor(ctx), band, helpers);
  host.querySelector("[data-cu-browse]")?.addEventListener("click", () => {
    const heading = host.querySelector("#amRooms");
    heading.scrollIntoView({ block: "start" });
    heading.focus({ preventScroll: true });
  });
  const studioRoom = ctx.route.id ? roomOf(band, ctx.route.id) : null;
  if (studioRoom && host.classList.contains("am-room")) {
    mountStudio(host, ctx, band, studioRoom, helpers);
    domainsCleanup = mountDomains(host, ctx, band, studioRoom, helpers, i18nFor(ctx));
  }
  games?.mountGame(host, ctx, band, helpers);
  if (ctx.route.id === "holo") holo?.mountHolo(host, ctx, band, helpers);
  if (ctx.route.id === "artists") masters?.mountMasters(host, ctx, i18nFor(ctx), band, load(band));
  host.querySelector("[data-am-help]")?.addEventListener("toggle", (event) => {
    helpOpen = event.target.open;
  });
  host.addEventListener("change", (event) => {
    const radio = event.target.closest("[data-am-tier]");
    if (!radio) return;
    const progress = load(band);
    const tier = Number(radio.value);
    save(band, { ...progress, tier, lab: { ...progress.lab, maxTier: Math.max(progress.lab.maxTier, progress.tier, tier), faded: false } });
    flash = null;
    ctx.rerender();
  });
  host.addEventListener("input", (event) => {
    const box = event.target.closest("[data-am-text]");
    if (!box) return;
    const progress = load(band);
    const prev = progress.tasks[box.dataset.amText];
    save(band, {
      ...progress,
      tasks: {
        ...progress.tasks,
        [box.dataset.amText]: {
          ...(prev || { spoke: false, wrote: false, tier: progress.tier }),
          text: box.value.slice(0, 1200),
        },
      },
    });
  });
  host.addEventListener("click", (event) => {
    const chip = event.target.closest("[data-am-insert]");
    if (chip) {
      const box = host.querySelector("[data-am-text]");
      if (!box) return;
      const word = chip.dataset.amInsert;
      const at = box.selectionStart ?? box.value.length;
      const before = box.value.slice(0, at);
      const glue = before && !/\s$/.test(before) ? " " : "";
      box.value = `${before}${glue}${word} ${box.value.slice(box.selectionEnd ?? at)}`.slice(
        0,
        1200,
      );
      box.dispatchEvent(new Event("input", { bubbles: true }));
      box.focus();
      const caret = before.length + glue.length + word.length + 1;
      box.setSelectionRange(caret, caret);
      return;
    }
    const check = event.target.closest("[data-am-check]");
    if (check) {
      const taskId = check.dataset.amCheck;
      const progress = load(band);
      const room = roomOf(band, ctx.route.id);
      const task = room?.tasks.find((t) => t.id === taskId);
      if (!task) return;
      const text = host.querySelector(`[data-am-text="${CSS.escape(taskId)}"]`)?.value || "";
      const result = reviewWriting(band, task, text);
      flash = { taskId, result, nudge: result.ok ? curatorNudge(band, task, text) : null };
      save(
        band,
        markTask(progress, taskId, {
          wrote: result.ok,
          text,
          tier: result.ok ? progress.tier : undefined,
        }),
      );
      if (result.ok) markDomain(helpers, band, room.id, "write");
      ctx.rerender();
    }
  });
}

/** Called by the app after a recording ends: a spoken answer counts as a finished task. */
export function onRecorded(key, ctx) {
  if (!key.startsWith("art-museum:")) return;
  // Saying a description aloud in the curator challenge is private rehearsal: nothing is marked or kept.
  if (key.startsWith("art-museum:curator:")) return;
  const band = bandOf(ctx);
  if (key.startsWith("art-museum:artists:")) {
    masters?.mastersRecorded(key, band);
    return;
  }
  if (key.startsWith("art-museum:holo:")) {
    holo?.holoRecorded(key, band, helpers);
    return;
  }
  const progress = load(band);
  save(
    band,
    markTask(progress, key.slice("art-museum:".length), { spoke: true, tier: progress.tier }),
  );
  if (ctx.route.id) {
    markDomain(helpers, band, ctx.route.id, "speak", i18nFor(ctx));
    refreshPathFor(band, ctx.route.id, key.slice("art-museum:".length), helpers, i18nFor(ctx));
  }
}

export function unmount() {
  domainsCleanup?.();
  domainsCleanup = null;
  closeTour();
  games?.unmountGame?.();
  games = null;
  holo?.unmountHolo();
  holo = null;
  masters?.unmountMasters();
  masters = null;
  curator?.unmountCurator();
  curator = null;
  teach?.unmountTeach();
  teach = null;
  flash = null;
  current = null;
}
