// Meet the Artists: the wing of the Art Museum Tour with real artworks (public domain) and their artists.
// Routes (inside art-museum, so the grade band and tier carry over):
//   /art-museum/artists?grades=<band>                      the gallery, the "Whose voice?" game and the Studio Wall
//   /art-museum/artists/<work>?grades=<band>&step=<station> one artwork, five stations
// Logic lives in src/art-museum/masters-model.js; station markup in art-museum-masters-stations.js.
// Everything is saved on the device only; recordings stay in the tab.
import { artistExample, artistWords } from "../art-museum/language-help.js";
import { languageHelpHTML, levelRowHTML } from "./art-museum-help.js";
import {
  GENRES,
  STATIONS,
  STORE_PREFIX,
  VISITOR,
  WORKS,
  brushHint,
  brushMatches,
  checkBecome,
  checkCard,
  checkReply,
  cleanMasters,
  doneCount,
  entryOf,
  routeQuestion,
  stationsDone,
  studioCards,
  voiceRound,
  withEntry,
  isPickFor,
  workOf,
  worksFor,
} from "../art-museum/masters-model.js";
import { BAND_DEMAND } from "../art-museum/model.js";
import { canSpeak, speak, stop as stopSpeech } from "../speech.js";
import { BASE, html, raw, safeJson, storage, toHtml } from "../util.js";
import { artworkEntry, challengeHref, teachHref } from "../art-museum/curator-catalog.js";
import { wireDictation } from "./art-museum-kit.js";
import {
  STEP_META,
  askHTML,
  becomeHTML,
  brushHTML,
  cardFaceHTML,
  cardHTML,
  imgSrc,
  wakeHTML,
} from "./art-museum-masters-stations.js";

const GENRE_LABEL = {
  painting: ["Paintings", "Pinturas"],
  print: ["Prints", "Grabados"],
  photo: ["Photos", "Fotos"],
  sculpture: ["3D art", "Arte en 3D"],
  textile: ["Cloth", "Tela"],
  book: ["Book art", "Arte de libros"],
  scroll: ["Scrolls", "Rollos"],
  comic: ["Comics", "Cómics"],
  abstract: ["Abstract", "Abstracto"],
  ancient: ["Ancient", "Antiguo"],
};
const PERSONA = {
  artist: { pitch: 0.9 },
  character: { pitch: 1.2 },
  visitor: { pitch: 1.05 },
  narrator: { pitch: 1 },
};
const QUIZ_ROUNDS = 5;
const FIRST_WORKS = 8; // the wall opens with a few artworks picked for the grade; one button shows the rest

const load = (band) => cleanMasters(safeJson(storage.get(STORE_PREFIX + band), {}));
const save = (band, state) => storage.set(STORE_PREFIX + band, JSON.stringify(state));
const galleryHref = (band) => `${BASE}/art-museum/artists?grades=${encodeURIComponent(band)}`;
const workHref = (band, id, step = "") =>
  `${BASE}/art-museum/artists/${id}?grades=${encodeURIComponent(band)}${step ? `&step=${step}` : ""}`;
const stepOf = (ctx) => {
  const s = new URLSearchParams(location.search).get("step");
  return STATIONS.includes(s) ? s : "brush";
};

// Screen state that does not need saving (the chat log, the open voice, messages). Kept across the app's re-renders
// (a recording re-renders the page) and reset when the learner opens a different artwork.
let ui = null;
let quiz = null;
let disposers = [];
// The gallery's level picker (set on each render); inside an artwork it sits in the help panel of the station.
let supportHTML = () => "";
const freshUi = (id) => ({
  id,
  chat: [],
  voice: -1,
  q: 0,
  msg: null,
  ideas: false,
  spot: "",
  cardText: "",
  brushText: "",
  becomeText: {},
  hint: -1,
});

// ── gallery ─────────────────────────────────────────────────────────────────────────────────────────────────────────
function galleryHTML(I, band, state, hrefFor) {
  const cards = studioCards(state);
  const picks = WORKS.filter((w) => isPickFor(w, band));
  const pool = picks.length ? picks : WORKS;
  const pick = pool[(new Date().getDate() * 7) % pool.length];
  const level = BAND_DEMAND[band] || BAND_DEMAND["6-8"];
  const hero = [
    "hokusai-wave",
    "vangogh-starry",
    "gayumars-court",
    "lange-mother",
    "exekias-dice",
  ].map(workOf);
  if (!quiz) quiz = { seed: new Date().getDate(), n: 0, right: 0, picked: "" };
  return html`<div class="am mw mta-gallery">
    <nav class="am-crumbs" aria-label="${I.S("Breadcrumb", "Ruta")}">
      <a href="${hrefFor(band, "")}">${I.T("Art Museum Tour", "Recorrido por el museo de arte")}</a>
      <span aria-hidden="true">›</span>
      <span aria-current="page">${I.T("Meet the Artists", "Conoce a los artistas")}</span>
    </nav>
    <section class="mta-hero">
      <div class="mta-hero-copy">
        <p class="mta-kicker">
          ${I.T(`New wing · ${WORKS.length} real masterpieces`, `Nueva sala · ${WORKS.length} obras maestras reales`)}
        </p>
        <h1>${I.T("Meet the Artists", "Conoce a los artistas")}</h1>
        <p>
          ${I.T(
            "Pick a famous artwork. Look at it, talk to the people in it and ask the artist a question.",
            "Elige una obra famosa. Mírala, habla con las personas del cuadro y hazle una pregunta al artista.",
          )}
        </p>
        <div class="mta-row">
          <a class="mta-go" href="${workHref(band, pick.id)}"
            >${I.T("Step inside today's artwork", "Entra en la obra de hoy")}</a
          >
          <button type="button" class="mta-ghost" data-mta-surprise>
            🎲 ${I.T("Surprise me", "Sorpréndeme")}
          </button>
        </div>
        <ol
          class="mta-howto"
          aria-label="${I.S("What you do inside each artwork", "Lo que haces en cada obra")}"
        >
          ${STATIONS.map((s) => html`<li><span aria-hidden="true">${STEP_META[s].icon}</span> ${I.T(STEP_META[s].en, STEP_META[s].es)}</li>`)}
        </ol>
      </div>
      <div class="mta-hero-wall" aria-hidden="true">
        ${hero.map((w) => html`<img src="${imgSrc(w, "thumb")}" alt="" width="140" height="${Math.round((140 * w.h) / w.w)}" decoding="async" />`)}
      </div>
    </section>

    ${supportHTML(I)}
    <section aria-labelledby="mta-collection-h">
      <h2 id="mta-collection-h">${I.T("Choose an artwork", "Elige una obra")}</h2>
      <div class="mta-filters" role="group" aria-label="${I.S("Show only", "Mostrar solo")}">
        <button type="button" class="mta-chip" data-mta-filter="" aria-pressed="false">
          ${I.T("All", "Todas")}
        </button>
        ${
          picks.length
            ? html`<button type="button" class="mta-chip" data-mta-filter="pick" aria-pressed="false">
                <span aria-hidden="true">⭐</span> ${I.T(`Picked for ${level.labelEn}`, `Elegidas para ${level.labelEs}`)}
              </button>`
            : ""
        }
      </div>
      <details class="mta-kinds">
        <summary>${I.T("Find a kind of art", "Busca un tipo de arte")}</summary>
        <div class="mta-filters" role="group" aria-label="${I.S("Kinds of art", "Tipos de arte")}">
        ${GENRES.map((g) => html`<button type="button" class="mta-chip" data-mta-filter="${g}" aria-pressed="false">${I.T(GENRE_LABEL[g][0], GENRE_LABEL[g][1])}</button>`)}
        </div>
      </details>
      <ul class="mta-grid">
        ${worksFor(band).map((w, i) => {
          const n = doneCount(w, entryOf(state, w.id));
          const picked = isPickFor(w, band);
          return html`<li data-mta-tags="${[...w.tags, ...(picked ? ["pick"] : [])].join(" ")}" ${i >= FIRST_WORKS ? raw("hidden") : ""}>
            <a class="mta-tile" href="${workHref(band, w.id)}">
              <span class="mta-tile-img"
                ><img
                  src="${imgSrc(w, "thumb")}"
                  alt=""
                  width="210"
                  height="${Math.round((210 * w.h) / w.w)}"
                  loading="lazy"
                  decoding="async"
              /></span>
              <span class="mta-tile-title">${I.T(w.title.en, w.title.es)}</span>
              <span class="mta-tile-meta">${w.artist}</span>
              <span
                class="mta-dots"
                aria-label="${I.S(`${n} of 5 stations done`, `${n} de 5 estaciones hechas`)}"
                >${STATIONS.map((_, i) => html`<i class="${i < n ? "is-on" : ""}"></i>`)}</span
              >
            </a>
          </li>`;
        })}
      </ul>
      <button type="button" class="mta-ghost mta-all" data-mta-all>${I.T(`Show all ${WORKS.length} artworks`, `Mostrar las ${WORKS.length} obras`)}</button>
    </section>

    <section class="mta-quiz" aria-labelledby="mta-quiz-h" data-mta-quiz>${raw(quizHTML(I))}</section>

    <section aria-labelledby="mta-wall-h">
      <h2 id="mta-wall-h">${I.T("My Studio Wall", "Mi muro del estudio")}</h2>
      ${
        cards.length
          ? html`<div class="mta-wall">
              ${cards.map((w) => cardFaceHTML(I, w, entryOf(state, w.id)))}
            </div>`
          : html`<p class="mta-tip">
              ${I.T("Finish all five stations in an artwork. Then its Studio card hangs here.", "Termina las cinco estaciones de una obra. Luego su tarjeta de estudio se cuelga aquí.")}
            </p>`
      }
      <p class="mta-fine">
        ${I.T("Saved only on this device. Your recordings never leave this tab.", "Se guarda solo en este dispositivo. Tus grabaciones nunca salen de esta pestaña.")}
      </p>
    </section>
  </div>`;
}

function quizHTML(I) {
  const head = html`<h2 id="mta-quiz-h">${I.T("Whose voice?", "¿De quién es la voz?")}</h2>`;
  if (quiz.n >= QUIZ_ROUNDS)
    return toHtml(
      html`${head}
        <p class="mta-win-line">
          🎧
          ${I.T(`You matched ${quiz.right} of ${QUIZ_ROUNDS} voices!`, `¡Acertaste ${quiz.right} de ${QUIZ_ROUNDS} voces!`)}
        </p>
        <button type="button" class="mta-go" data-mta-quiz-again>
          ${I.T("Play again", "Jugar otra vez")}
        </button>`,
    );
  const r = voiceRound(quiz.seed, quiz.n);
  return toHtml(
    html`${head}
      <p class="mta-lead">
        ${I.T("Read what an artist says in one of our scenes. Which artwork did that artist make?", "Lee lo que dice un artista en una de nuestras escenas. ¿Qué obra hizo ese artista?")}
        <small>(${quiz.n + 1}/${QUIZ_ROUNDS})</small>
      </p>
      <blockquote class="mta-quote">
        “${I.T(r.line.en, r.line.es)}”
        ${canSpeak() ? html`<button type="button" class="mta-hear" data-mta-say="${r.line.en}" data-mta-persona="artist" aria-label="${I.S("Hear it", "Escúchalo")}"><span aria-hidden="true">🔊</span></button>` : ""}
      </blockquote>
      <div class="mta-quiz-picks">
        ${r.choices.map((id) => {
          const w = workOf(id);
          const state = quiz.picked
            ? id === r.answer
              ? " is-right"
              : id === quiz.picked
                ? " is-wrong"
                : ""
            : "";
          return html`<button
            type="button"
            class="mta-quiz-pick${state}"
            data-mta-quiz-pick="${id}"
            ${quiz.picked ? "disabled" : ""}
          >
            <img
              src="${imgSrc(w, "thumb")}"
              alt=""
              width="120"
              height="${Math.round((120 * w.h) / w.w)}"
              loading="lazy"
            />
            <span>${I.T(w.title.en, w.title.es)}</span>
          </button>`;
        })}
      </div>
      ${
        quiz.picked
          ? html`<p
                class="mta-feedback ${quiz.picked === r.answer ? "is-ok" : "is-try"}"
                role="status"
              >
                ${quiz.picked === r.answer ? I.T("Yes! You know that voice.", "¡Sí! Conoces esa voz.") : I.T(`It was ${workOf(r.answer).artist}.`, `Era ${workOf(r.answer).artist}.`)}
              </p>
              <button type="button" class="mta-go" data-mta-quiz-next>
                ${I.T("Next voice", "Siguiente voz")}
              </button>`
          : ""
      }`,
  );
}

// ── one artwork ─────────────────────────────────────────────────────────────────────────────────────────────────────
function stageHTML(I, work, entry, step) {
  const ar = work.w / work.h;
  const faded = step === "brush" && !stationsDone(work, entry).brush;
  return html`<figure
    class="mta-stage${faded ? " is-faded" : ""}"
    style="--ar:${ar.toFixed(4)}"
    data-mta-stage
  >
    <div class="mta-frame">
      <img
        class="mta-base"
        src="${imgSrc(work)}"
        alt="${I.S(work.alt.en, work.alt.es)}"
        width="${work.w}"
        height="${work.h}"
        decoding="async"
        fetchpriority="high"
      />
      ${raw(spotsMarkup(work, entry, step))}
      ${step === "wake" ? work.voices.map((v, i) => html`<button type="button" class="mta-pin${entry.wake.includes(i) ? " is-done" : ""}" style="left:${v.x}%;top:${v.y}%" data-mta-voice="${i}" aria-label="${I.S(`Talk to ${v.who.en.toLowerCase()}`, `Habla con: ${v.who.es}`)}"><span aria-hidden="true">💬</span></button>`) : ""}
      <p class="mta-bubble" data-mta-bubble hidden></p>
    </div>
    <figcaption class="mta-credit">
      ${work.artist}, ${I.T(work.title.en, work.title.es)}, ${I.T(work.year.en, work.year.es)}.
      ${I.T(work.medium.en, work.medium.es)}.
      <a href="${work.credit.source}" target="_blank" rel="noopener"
        >${work.credit.license === "CC0" ? "CC0" : I.T("Public domain", "Dominio público")},
        Wikimedia Commons</a
      >
    </figcaption>
  </figure>`;
}

/** The restored circles of "Bring it back": a full-color copy clipped to each found detail. */
function spotsMarkup(work, entry, step) {
  if (step !== "brush" || stationsDone(work, entry).brush) return "";
  const ar = work.w / work.h;
  return entry.brush
    .map((i) => {
      const r = work.regions[i];
      return `<img class="mta-spot" src="${imgSrc(work)}" alt="" aria-hidden="true" style="clip-path:ellipse(${r.r}% ${(r.r * ar).toFixed(1)}% at ${r.x}% ${r.y}%)" data-mta-spot-i="${i}" />`;
    })
    .join("");
}

/** First-person lines are written for this wing. Said wherever the artist or the artwork speaks. */
const dramaHTML = (I) =>
  html`<p class="mta-fine mta-drama">${I.T("We wrote this scene, like a play. The facts come from what people know about the artwork. We made up the exact words and feelings. The voice is a computer voice, not a recording.", "Nosotros escribimos esta escena, como una obra de teatro. Los datos vienen de lo que se sabe de la obra. Inventamos las palabras exactas y los sentimientos. La voz es de computadora, no una grabación.")}</p>`;

function panelHTML(I, band, tier, work, entry, step) {
  ui.hrefWork = (id) => workHref(band, id);
  const at = WORKS.findIndex((w) => w.id === work.id);
  const q = Math.min(ui.q, VISITOR.length - 1);
  const become = step === "become";
  ui.help = languageHelpHTML(I, band, tier, become ? `artist:become:${q}` : `artist:${step}`, {
    extra: artistWords(work, step, tier, q),
    example: become ? artistExample(work, q) : null,
  });
  if (step === "brush") return brushHTML(I, band, tier, work, entry, ui);
  const scene = { wake: wakeHTML, ask: askHTML, become: becomeHTML }[step];
  if (scene) return html`${scene(I, band, tier, work, entry, ui)}${dramaHTML(I)}`;
  return cardHTML(I, band, tier, work, entry, ui, WORKS[(at + 5) % WORKS.length].id);
}

function workHTML(I, band, tier, work, state, step, hrefFor) {
  const entry = entryOf(state, work.id);
  const done = stationsDone(work, entry);
  const idx = STATIONS.indexOf(step);
  const initials = work.short
    .replace(/^The /, "")
    .split(/\s+/)
    .map((s) => s[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return html`<div class="am mw mta-work" data-mta-step="${step}">
    <nav class="am-crumbs" aria-label="${I.S("Breadcrumb", "Ruta")}">
      <a href="${hrefFor(band, "")}">${I.T("Art Museum Tour", "Recorrido por el museo de arte")}</a>
      <span aria-hidden="true">›</span>
      <a href="${galleryHref(band)}">${I.T("Meet the Artists", "Conoce a los artistas")}</a>
      <span aria-hidden="true">›</span> <span aria-current="page">${work.short}</span>
    </nav>
    <header class="mta-head">
      <span class="mta-avatar" aria-hidden="true">${initials}</span>
      <div>
        <h1>${I.T(work.title.en, work.title.es)}</h1>
        <p class="mta-meta">
          ${work.artist} · ${I.T(work.year.en, work.year.es)} · ${I.T(work.place.en, work.place.es)}
        </p>
      </div>
    </header>
    <ol class="mta-steps" aria-label="${I.S("Stations", "Estaciones")}">
      ${STATIONS.map(
        (s, i) =>
          html`<li>
            <a
              href="${workHref(band, work.id, s)}"
              class="mta-step${s === step ? " is-now" : ""}${done[s] ? " is-done" : ""}"
              ${s === step ? raw('aria-current="step"') : ""}
              data-mta-label="${i + 1}. ${I.S(STEP_META[s].en, STEP_META[s].es)}"
              aria-label="${i + 1}. ${I.S(STEP_META[s].en, STEP_META[s].es)}${done[s] ? ` (${I.S("done", "hecho")})` : ""}"
            >
              <span class="mta-step-n" aria-hidden="true">${done[s] ? "✓" : STEP_META[s].icon}</span>
              <span class="mta-step-name"
                ><small>${i + 1}</small> ${I.T(STEP_META[s].en, STEP_META[s].es)}</span
              >
            </a>
          </li>`,
      )}
    </ol>
    <div class="mta-room">
      ${stageHTML(I, work, entry, step)}
      <section
        class="mta-panel"
        data-mta-panel
        aria-label="${I.S(STEP_META[step].en, STEP_META[step].es)}"
      >
        ${panelHTML(I, band, tier, work, entry, step)}
      </section>
    </div>
    ${artworkEntry(work.id) ? html`<p class="mta-row"><a class="mta-ghost" href="${challengeHref(band, work.id)}">${I.T("Curator challenge: describe it to Imani", "Reto de curaduría: descríbela para Imani")}</a> <a class="mta-ghost" href="${teachHref(work.id, band)}">${I.T("Teach this artwork", "Enseña esta obra")}</a></p>` : ""}
    <nav class="mta-pager" aria-label="${I.S("Next and back", "Siguiente y atrás")}">
      ${idx > 0 ? html`<a class="mta-ghost" href="${workHref(band, work.id, STATIONS[idx - 1])}">← ${I.T(STEP_META[STATIONS[idx - 1]].en, STEP_META[STATIONS[idx - 1]].es)}</a>` : html`<a class="mta-ghost" href="${galleryHref(band)}">← ${I.T("All artworks", "Todas las obras")}</a>`}
      ${idx < STATIONS.length - 1 ? html`<a class="mta-go" href="${workHref(band, work.id, STATIONS[idx + 1])}">${I.T(STEP_META[STATIONS[idx + 1]].en, STEP_META[STATIONS[idx + 1]].es)} →</a>` : html`<a class="mta-go" href="${galleryHref(band)}">${I.T("Back to the gallery", "Volver a la galería")} →</a>`}
    </nav>
  </div>`;
}

export function renderMasters(ctx, I, band, progress, hrefFor) {
  supportHTML = (I2) =>
    levelRowHTML(I2, progress.tier);
  const state = load(band);
  const title = I.S("Meet the Artists", "Conoce a los artistas");
  const work = ctx.route.sub ? workOf(ctx.route.sub) : null;
  if (!work) {
    ui = null;
    return { title, html: galleryHTML(I, band, state, hrefFor) };
  }
  if (ui?.id !== work.id) ui = freshUi(work.id);
  const step = stepOf(ctx);
  if (ui.step !== step) ui.msg = null;
  ui.step = step;
  return {
    chrome: "activity",
    title: `${I.S(work.title.en, work.title.es)} · ${title}`,
    html: workHTML(I, band, progress.tier, work, state, step, hrefFor),
  };
}

// ── behaviour ───────────────────────────────────────────────────────────────────────────────────────────────────────
function say(text, persona) {
  if (!canSpeak() || !text) return;
  speak(text, {
    persona: persona === "narrator" ? "narrator" : "character",
    pitch: PERSONA[persona]?.pitch ?? 1,
  });
}

export function mountMasters(host, ctx, I, band, progress) {
  unmountMasters();
  const work = ctx.route.sub ? workOf(ctx.route.sub) : null;
  const tier = progress.tier;
  disposers.push(
    wireDictation(host, I, (_text, box) =>
      box?.dispatchEvent(new Event("input", { bubbles: true })),
    ),
  );
  const onClick = (event) => {
    const bubble = event.target.closest("[data-mta-bubble]");
    if (bubble) {
      bubble.hidden = true;
      return;
    }
    const sayBtn = event.target.closest("[data-mta-say]");
    if (sayBtn) return say(sayBtn.dataset.mtaSay, sayBtn.dataset.mtaPersona);
    if (!work) return galleryClick(event, host, I, band);
    workClick(event, host, ctx, I, band, tier, work);
  };
  host.addEventListener("click", onClick);
  const onSubmit = (event) => {
    if (!work || !event.target.closest("[data-mta-askform]")) return;
    event.preventDefault();
    const box = host.querySelector("[data-mta-q]");
    ask(host, I, band, tier, work, box?.value || "");
  };
  host.addEventListener("submit", onSubmit);
  const onInput = (event) => {
    if (!ui) return;
    if (event.target.matches("[data-mta-brush-text]")) ui.brushText = event.target.value;
    if (event.target.matches("[data-mta-card-text]")) ui.cardText = event.target.value;
    if (event.target.matches("[data-mta-spot]")) ui.spot = event.target.value;
  };
  host.addEventListener("input", onInput);
  host.addEventListener("change", onInput);
  disposers.push(() => {
    host.removeEventListener("click", onClick);
    host.removeEventListener("submit", onSubmit);
    host.removeEventListener("input", onInput);
    host.removeEventListener("change", onInput);
  });
}

function galleryClick(event, host, I, band) {
  if (event.target.closest("[data-mta-all]")) {
    const first = host.querySelector("[data-mta-tags][hidden] a");
    host.querySelector('[data-mta-filter=""]').click();
    first?.focus();
    return;
  }
  const filter = event.target.closest("[data-mta-filter]");
  if (filter) {
    host.querySelector("[data-mta-all]")?.remove();
    const g = filter.dataset.mtaFilter;
    for (const b of host.querySelectorAll("[data-mta-filter]")) {
      b.classList.toggle("is-on", b === filter);
      b.setAttribute("aria-pressed", String(b === filter));
    }
    for (const li of host.querySelectorAll("[data-mta-tags]"))
      li.hidden = Boolean(g) && !li.dataset.mtaTags.split(" ").includes(g);
    return;
  }
  if (event.target.closest("[data-mta-surprise]")) {
    const w = WORKS[Math.floor(Math.random() * WORKS.length)];
    location.assign(workHref(band, w.id));
    return;
  }
  const pick = event.target.closest("[data-mta-quiz-pick]");
  const box = host.querySelector("[data-mta-quiz]");
  if (pick && !quiz.picked) {
    quiz.picked = pick.dataset.mtaQuizPick;
    if (quiz.picked === voiceRound(quiz.seed, quiz.n).answer) quiz.right++;
  } else if (event.target.closest("[data-mta-quiz-next]")) {
    quiz.n++;
    quiz.picked = "";
  } else if (event.target.closest("[data-mta-quiz-again]")) {
    quiz = { seed: quiz.seed + 1, n: 0, right: 0, picked: "" };
  } else return;
  box.innerHTML = quizHTML(I);
  box.querySelector("[data-mta-quiz-next], [data-mta-quiz-again], [data-mta-quiz-pick]")?.focus();
}

/** Re-draw the station panel (and the stage, when a station changes it) without reloading the page. */
function repaint(host, I, band, tier, work, { stage = false, focus = "" } = {}) {
  const state = load(band);
  const entry = entryOf(state, work.id);
  const panel = host.querySelector("[data-mta-panel]");
  if (panel) panel.innerHTML = toHtml(panelHTML(I, band, tier, work, entry, ui.step));
  if (stage) {
    const old = host.querySelector("[data-mta-stage]");
    const tmp = document.createElement("div");
    tmp.innerHTML = toHtml(stageHTML(I, work, entry, ui.step));
    old?.replaceWith(tmp.firstElementChild);
  }
  for (const step of STATIONS) {
    const link = host.querySelector(`.mta-step[href*="step=${step}"]`);
    const isDone = stationsDone(work, entry)[step];
    link?.classList.toggle("is-done", isDone);
    link?.setAttribute("aria-label", `${link.dataset.mtaLabel}${isDone ? ` (${I.S("done", "hecho")})` : ""}`);
  }
  if (focus) host.querySelector(focus)?.focus();
}

function update(band, work, patch) {
  const state = load(band);
  const next = withEntry(state, work.id, patch(entryOf(state, work.id)));
  save(band, next);
  return entryOf(next, work.id);
}

function paintWords(host, I, band, tier, work, text) {
  const found = brushMatches(work, text);
  const before = entryOf(load(band), work.id).brush;
  const fresh = found.filter((i) => !before.includes(i));
  const entry = update(band, work, (e) => ({ brush: [...new Set([...e.brush, ...found])].sort() }));
  const finished = stationsDone(work, entry).brush;
  ui.msg = fresh.length
    ? {
        ok: true,
        text: I.S(
          `You painted back: ${fresh.map((i) => work.regions[i].label.en).join(", ")}!${finished ? " The whole artwork glows with color again." : ""}`,
          `Devolviste el color a: ${fresh.map((i) => work.regions[i].label.es).join(", ")}.${finished ? " ¡Toda la obra brilla otra vez!" : ""}`,
        ),
      }
    : found.length
      ? {
          ok: false,
          text: I.S(
            "Those parts already have color. Look at a new part!",
            "Esas partes ya tienen color. ¡Mira una parte nueva!",
          ),
        }
      : {
          ok: false,
          text: I.S(
            "No color came back yet. Name something you see: a thing, a person, an animal or a color.",
            "Todavía no volvió el color. Nombra algo que ves: una cosa, una persona, un animal o un color.",
          ),
        };
  ui.brushText = "";
  repaint(host, I, band, tier, work, {
    stage: true,
    focus: "[data-mta-brush-text], [data-mta-brush-word]",
  });
  if (fresh.length) say(fresh.map((i) => work.regions[i].label.en).join(", "), "narrator");
}

function ask(host, I, band, tier, work, text) {
  const q = String(text || "").trim();
  if (!q) return;
  const route = routeQuestion(work, q);
  ui.chat.push({ who: "me", en: q });
  let reply;
  if (route.kind === "answer") {
    const a = work.answers[route.intent];
    reply = { en: a.en, es: a.es };
    update(band, work, (e) => ({ ask: [...new Set([...e.ask, route.intent])] }));
  } else if (route.kind === "detail") {
    const r = work.regions[route.region];
    reply = {
      en: `Ah, you noticed ${r.label.en}! I put it there on purpose. What do you think it adds to the artwork?`,
      es: `¡Ah, te fijaste en ${r.label.es}! Lo puse ahí a propósito. ¿Qué crees que le aporta a la obra?`,
    };
  } else if (route.kind === "notQuestion") {
    reply = {
      en: "Hmm, that sounds like a sentence, not a question. Can you start with What, Why, How, Where or When?",
      es: "Mmm, eso parece una oración, no una pregunta. ¿Puedes empezar con Qué, Por qué, Cómo, Dónde o Cuándo?",
    };
  } else {
    reply = {
      en: "Good question! I can tell you who I am. I can tell you when, where, how and why I made this. You can ask about my colors, the feeling, the hard part or a secret.",
      es: "¡Buena pregunta! Puedo decirte quién soy. Puedo decirte cuándo, dónde, cómo y por qué hice esto. Puedes preguntar por mis colores, el sentimiento, la parte difícil o un secreto.",
    };
  }
  ui.chat.push({ who: "artist", ...reply });
  ui.chat = ui.chat.slice(-12);
  ui.msg =
    route.tip === "mark"
      ? {
          ok: false,
          text: I.S(
            "Nice question! Next time, end it with a question mark (?).",
            "¡Buena pregunta! La próxima vez, termínala con signo de interrogación (?).",
          ),
        }
      : null;
  repaint(host, I, band, tier, work, { focus: "[data-mta-q], [data-mta-askcard]" });
  host.querySelector(".mta-chat")?.lastElementChild?.scrollIntoView({ block: "nearest" });
  say(reply.en, "artist");
}

function showBubble(host, I, work, i, text) {
  const v = work.voices[i];
  const bubble = host.querySelector("[data-mta-bubble]");
  if (!bubble) return;
  bubble.textContent = `${v.who.en}: “${text}”`;
  bubble.style.left = `${Math.min(70, Math.max(4, v.x - 12))}%`;
  bubble.style.top = `${v.y > 55 ? Math.max(2, v.y - 34) : v.y + 6}%`;
  bubble.hidden = false;
}

function workClick(event, host, ctx, I, band, tier, work) {
  const t = event.target;
  // 1 Bring it back
  if (t.closest("[data-mta-brush]"))
    return paintWords(
      host,
      I,
      band,
      tier,
      work,
      host.querySelector("[data-mta-brush-text]")?.value || "",
    );
  const word = t.closest("[data-mta-brush-word]");
  if (word) return paintWords(host, I, band, tier, work, word.dataset.mtaBrushWord);
  if (t.closest("[data-mta-hint]")) {
    const h = brushHint(work, entryOf(load(band), work.id).brush);
    if (!h) return;
    ui.msg = {
      ok: false,
      text: I.S(
        `Look at the ${h.where.en} of the artwork. The word starts with “${h.letter}”.`,
        `Mira ${h.where.es} de la obra. La palabra en inglés empieza con “${h.letter}”.`,
      ),
    };
    repaint(host, I, band, tier, work);
    const r = work.regions[h.index];
    const frame = host.querySelector(".mta-frame");
    frame?.querySelector(".mta-ring")?.remove();
    frame?.insertAdjacentHTML(
      "beforeend",
      `<span class="mta-ring" style="left:${r.x}%;top:${r.y}%" aria-hidden="true"></span>`,
    );
    return;
  }
  // 2 Wake the art
  const voice = t.closest("[data-mta-voice]");
  if (voice) {
    ui.voice = Number(voice.dataset.mtaVoice);
    ui.msg = null;
    const v = work.voices[ui.voice];
    repaint(host, I, band, tier, work, { focus: "[data-mta-reply-text], [data-mta-said-voice]" });
    showBubble(host, I, work, ui.voice, v.says.en);
    say(v.says.en, "character");
    return;
  }
  const replied = t.closest("[data-mta-reply]") || t.closest("[data-mta-said-voice]");
  if (replied && ui.voice >= 0) {
    const text = host.querySelector("[data-mta-reply-text]")?.value || "";
    const check = t.closest("[data-mta-said-voice]") ? { ok: true } : checkReply(band, text);
    if (!check.ok) {
      ui.msg = {
        ok: false,
        text: I.S(
          `Say a little more: ${check.need} or more words.`,
          `Di un poco más: ${check.need} palabras o más.`,
        ),
      };
      return repaint(host, I, band, tier, work, { focus: "[data-mta-reply-text]" });
    }
    const i = ui.voice;
    update(band, work, (e) => ({ wake: [...new Set([...e.wake, i])] }));
    ui.msg = { ok: true, text: I.S("It heard you!", "¡Te escuchó!") };
    repaint(host, I, band, tier, work, { stage: true });
    showBubble(host, I, work, i, work.voices[i].reply.en);
    say(work.voices[i].reply.en, "character");
    return;
  }
  // 3 Ask the artist
  const card = t.closest("[data-mta-askcard]");
  if (card) return ask(host, I, band, tier, work, card.dataset.mtaAskcard);
  const starter = t.closest("[data-mta-starter]");
  if (starter) {
    const box = host.querySelector("[data-mta-q]");
    if (box) {
      box.value = starter.dataset.mtaStarter;
      box.focus();
    }
    return;
  }
  if (t.closest("[data-mta-ideas]")) {
    ui.ideas = true;
    return repaint(host, I, band, tier, work);
  }
  // 4 Be the artist
  const go = t.closest("[data-mta-q-go]");
  if (go) {
    ui.q = Number(go.dataset.mtaQGo);
    ui.msg = null;
    return repaint(host, I, band, tier, work);
  }
  const pick = t.closest("[data-mta-pick]");
  if (pick) {
    if (pick.dataset.mtaPick !== "1") {
      pick.disabled = true;
      pick.classList.add("is-wrong");
      ui.msg = {
        ok: false,
        text: I.S(
          `Hmm, that sounds like ${workOf(pick.dataset.mtaPickId).artist}. Try another one.`,
          `Mmm, eso suena a ${workOf(pick.dataset.mtaPickId).artist}. Prueba otra.`,
        ),
      };
      const fb = host.querySelector(".mta-feedback");
      if (fb) fb.textContent = ui.msg.text;
      else
        pick.parentElement.insertAdjacentHTML(
          "afterend",
          toHtml(html`<p class="mta-feedback is-try" role="status">${ui.msg.text}</p>`),
        );
      return;
    }
    return finishBecome(host, I, band, tier, work, pick.textContent.trim());
  }
  if (t.closest("[data-mta-become]")) {
    const text = host.querySelector("[data-mta-become-text]")?.value || "";
    const check = checkBecome(band, work, ui.q, text);
    if (!check.ok) {
      const tips = [];
      if (!check.firstPerson)
        tips.push(I.S("Talk as the artist. Use I or my.", "Habla como el artista. Usa I o my."));
      if (!check.fact)
        tips.push(
          I.S(
            "Add one true fact. Look at your interview notes.",
            "Añade un dato verdadero. Mira tus notas de la entrevista.",
          ),
        );
      if (check.words < check.need)
        tips.push(I.S(`Use ${check.need} or more words.`, `Usa ${check.need} palabras o más.`));
      ui.msg = { ok: false, text: tips.join(" ") };
      return repaint(host, I, band, tier, work, { focus: "[data-mta-become-text]" });
    }
    return finishBecome(host, I, band, tier, work, text);
  }
  // 5 Studio card
  if (t.closest("[data-mta-card]")) {
    const text = host.querySelector("[data-mta-card-text]")?.value || "";
    const check = checkCard(band, text);
    if (!ui.spot || !check.ok) {
      const tips = [];
      if (!ui.spot) tips.push(I.S("Pick a place to hang it.", "Elige un lugar para colgarla."));
      if (!check.reason)
        tips.push(I.S("Tell why. Use because or so.", "Di por qué. Usa because o so."));
      if (check.words < check.need)
        tips.push(I.S(`Use ${check.need} or more words.`, `Usa ${check.need} palabras o más.`));
      ui.msg = { ok: false, text: tips.join(" ") };
      return repaint(host, I, band, tier, work, { focus: "[data-mta-card-text]" });
    }
    update(band, work, () => ({ spot: ui.spot, card: text.trim() }));
    ui.msg = null;
    repaint(host, I, band, tier, work, { focus: ".mta-card" });
  }
}

function finishBecome(host, I, band, tier, work, text) {
  const q = ui.q;
  update(band, work, (e) => ({ become: [...new Set([...e.become, q])] }));
  ui.becomeText[q] = text.slice(0, 300);
  const entry = entryOf(load(band), work.id);
  const nextQ = VISITOR.findIndex((_, i) => !entry.become.includes(i));
  ui.msg = { ok: true, text: I.S("The visitor believes you!", "¡El visitante te cree!") };
  if (nextQ >= 0) ui.q = nextQ;
  repaint(host, I, band, tier, work, { focus: "[data-mta-become-text], .mta-choice, .mta-win-line" });
}

/** A finished recording answers the visitor question it was made for. */
export function mastersRecorded(key, band) {
  const [, , id, q] = key.split(":");
  const work = workOf(id);
  const n = Number(q);
  if (!work || !(n >= 0 && n < VISITOR.length)) return;
  update(band, work, (e) => ({ become: [...new Set([...e.become, n])] }));
  if (ui?.id === id) {
    ui.msg = { ok: true, text: "The visitor heard you speak as the artist!" };
    const entry = entryOf(load(band), id);
    const nextQ = VISITOR.findIndex((_, i) => !entry.become.includes(i));
    if (nextQ >= 0) ui.q = nextQ;
  }
}

export function unmountMasters() {
  for (const d of disposers) d?.();
  disposers = [];
  stopSpeech();
}
