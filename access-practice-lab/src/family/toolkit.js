// Bilingual Family Co-Learning Toolkit (English & Spanish only).
// Seamlessly embedded into the Family Hub (/access-practice-lab/family):
//  1) WIDA 2020 Key Language Uses for Families (plain-language EN/ES guide)
//  2) "Tonight's 5-Minute Pick" one-tap spotlight + Interactive Kitchen-Table Talk Cards
//     ("Talk in Spanish first -> Bridge to English") with "We talked about this!" tracker & 1-click Copy for SMS/TalkingPoints
//  3) Printable Bilingual Reading & School-Advocacy Tip Sheets
import {
  BASE,
  announce,
  copyText,
  ensureStylesheet,
  html,
  icon,
  safeJson,
  storage,
} from "../util.js";

const STORE_KEY = "tlp_family_toolkit_v1";

let DATA = null;
let selectedBand = "all";
let selectedKlu = "all";
let spotlightId = "";
let statusMsg = "";

async function loadToolkit() {
  if (!DATA) {
    const res = await fetch(`${BASE}/content/family-toolkit.json`, { cache: "no-cache" });
    if (!res.ok) throw new Error(`family-toolkit.json: HTTP ${res.status}`);
    DATA = await res.json();
  }
  return DATA;
}

function loadState() {
  const raw = safeJson(storage.get(STORE_KEY), {});
  return {
    done: raw && typeof raw.done === "object" && raw.done ? raw.done : {},
  };
}

function saveState(state) {
  storage.set(STORE_KEY, JSON.stringify(state));
}

const BAND_PILLS = [
  { id: "all", en: "All Ages", es: "Todas las edades" },
  { id: "K-2", en: "Grades K–2", es: "Grados K–2" },
  { id: "3-5", en: "Grades 3–5", es: "Grados 3–5" },
  { id: "6-8", en: "Grades 6–8", es: "Grados 6–8" },
];

const KLU_PILLS = [
  { id: "all", en: "All Uses", es: "Todos los usos" },
  { id: "Narrate", en: "Narrate", es: "Narrar" },
  { id: "Inform", en: "Inform", es: "Informar" },
  { id: "Explain", en: "Explain", es: "Explicar" },
  { id: "Argue", en: "Argue", es: "Argumentar" },
];

// Existing lab illustrations give families something concrete to notice as they talk.
const TALK_VISUALS = {
  "tk-k2-narrate-1": [
    "35-speaking-family-dinner.svg",
    "A family sharing a moment at the table.",
    "Una familia comparte un momento en la mesa.",
  ],
  "tk-k2-inform-1": [
    "35-speaking-family-dinner.svg",
    "Rice and fruit on a family table to compare by color, shape, and taste.",
    "Arroz y fruta en una mesa familiar para comparar por color, forma y sabor.",
  ],
  "tk-k2-explain-1": [
    "packs/time-calendar-morning.svg",
    "A morning routine with steps in order.",
    "Una rutina de la mañana con pasos en orden.",
  ],
  "tk-k2-argue-1": [
    "packs/school-book.svg",
    "A book to choose and talk about.",
    "Un libro para elegir y conversar.",
  ],
  "tk-35-narrate-1": [
    "35-speaking-family-dinner.svg",
    "Family members listening to a story.",
    "Familiares escuchan una historia.",
  ],
  "tk-35-inform-1": [
    "35-speaking-classroom-jobs.svg",
    "A student sharing something learned at school.",
    "Un estudiante comparte algo que aprendió en la escuela.",
  ],
  "tk-35-explain-1": [
    "35-speaking-lemonade.svg",
    "Ingredients mixed to make lemonade.",
    "Ingredientes mezclados para preparar limonada.",
  ],
  "tk-35-argue-1": [
    "35-speaking-neighborhood-map.svg",
    "A neighborhood map with places to improve.",
    "Un mapa del vecindario con lugares que se pueden mejorar.",
  ],
  "tk-68-narrate-1": [
    "35-speaking-family-dinner.svg",
    "A family member telling a story while others listen.",
    "Un familiar cuenta una historia mientras los demás escuchan.",
  ],
  "tk-68-inform-1": [
    "35-speaking-market.svg",
    "A market scene with information to compare.",
    "Una escena de mercado con información para comparar.",
  ],
  "tk-68-explain-1": [
    "35-speaking-recycling.svg",
    "Recycling materials moving through a process.",
    "Materiales reciclables que avanzan por un proceso.",
  ],
  "tk-68-argue-1": [
    "35-speaking-family-dinner.svg",
    "Family members sharing different ideas.",
    "Familiares comparten distintas ideas.",
  ],
};

function formatShareText(card) {
  return [
    `${card.title.en} / ${card.title.es} (${card.band} · ${card.klu})`,
    "",
    `EN: ${card.homeFirst.en}`,
    `ES: ${card.homeFirst.es}`,
    `English bridge: "${card.englishBridge}"`,
  ].join("\n");
}

function talkCardHTML(I, c, isDone, isSpotlight = false) {
  const [visual, altEn, altEs] = TALK_VISUALS[c.id] || [
    "ds/family-home.svg",
    "Family members talking together.",
    "Familiares conversan juntos.",
  ];
  return html`<article
    class="ftk-talk-card ${isDone ? "is-done" : ""} ${isSpotlight ? "is-spotlight" : ""}"
  >
    <div class="ftk-meta">
      ${isSpotlight ? html`<span class="ftk-badge ftk-badge--pick">${I.T("Tonight's 5-Min Pick", "Idea de 5 min para hoy")}</span>` : ""}
      <span class="ftk-badge ftk-badge--band">${c.band}</span>
      <span class="ftk-badge ftk-badge--klu">${c.klu}</span>
      ${isDone ? html`<span class="ftk-badge ftk-badge--done">${icon("check")} ${I.T("Talked!", "¡Conversado!")}</span>` : ""}
    </div>
    <h4>${I.TO(c.title)}</h4>
    <figure class="ftk-talk-visual">
      <button
        type="button"
        class="ftk-visual-open"
        data-ftk-zoom
        data-src="${BASE}/pictures/${visual}"
        data-alt="${I.S(altEn, altEs)}"
        aria-haspopup="dialog"
        aria-label="${I.S(`Enlarge picture: ${altEn}`, `Ampliar imagen: ${altEs}`)}"
      >
        <img src="${BASE}/pictures/${visual}" alt="" loading="lazy" width="280" height="175" />
      </button>
      <figcaption>
        ${I.T("Select to enlarge. Look together, then talk.", "Seleccionen para ampliar. Miren juntos y luego conversen.")}
      </figcaption>
    </figure>
    <p class="ftk-prompt">${I.TO(c.homeFirst)}</p>
    <p class="ftk-bridge-frame">
      <strong>${I.T("English bridge:", "Puente al inglés:")}</strong>
      <span lang="en">“${c.englishBridge}”</span>
    </p>
    <p class="fine">${I.TO(c.bridgeTip)}</p>
    <div class="ftk-audio-row">
      <button type="button" class="ghost small" data-say="${c.homeFirst.en} ${c.englishBridge}">
        ${icon("listening")} ${I.T("Listen EN", "Escuchar EN")}
      </button>
      <button type="button" class="ghost small" data-say-es="${c.homeFirst.es}">
        ${I.T("Listen ES", "Escuchar ES")}
      </button>
      <button
        type="button"
        class="ftk-action-btn ${isDone ? "is-done" : ""}"
        data-ftk-done="${c.id}"
        aria-pressed="${isDone ? "true" : "false"}"
      >
        ${icon("check")}
        ${isDone ? I.T("We talked!", "¡Hablamos!") : I.T("We talked about this", "Hablamos de esto")}
      </button>
      <button type="button" class="ftk-action-btn" data-ftk-copy="${c.id}">
        ${I.T("Copy to Share", "Copiar para compartir")}
      </button>
    </div>
  </article>`;
}

export async function familyToolkitHTML(I, ctxBand = "") {
  try {
    await ensureStylesheet("family-toolkit.css");
    const data = await loadToolkit();
    const state = loadState();
    const activeBand =
      selectedBand !== "all"
        ? selectedBand
        : ctxBand === "K" || ctxBand === "1" || ctxBand === "2-3"
          ? "K-2"
          : ctxBand === "6-8"
            ? "6-8"
            : ctxBand === "3-5"
              ? "3-5"
              : "all";

    const allCards = data.talkCards || [];
    const cards = allCards.filter(
      (c) =>
        (activeBand === "all" || c.band === activeBand) &&
        (selectedKlu === "all" || c.klu === selectedKlu),
    );
    const doneCount = allCards.filter((c) => state.done[c.id]).length;
    if (!spotlightId && cards.length) {
      const day = new Date();
      const seed = `${day.getFullYear()}-${day.getMonth()}-${day.getDate()}:${activeBand}`;
      const n = [...seed].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
      spotlightId = cards[n % cards.length].id;
    }
    const spotlightCard = spotlightId ? allCards.find((c) => c.id === spotlightId) : null;

    return html`<section class="ftk-wrap panel" aria-labelledby="ftkTitle">
      <div class="ftk-head">
        <p class="eyebrow">
          ${I.T("Home-Language Superpower · English & Español", "El poder del idioma en casa · Inglés y Español")}
        </p>
        <h2 id="ftkTitle">
          ${I.T("Kitchen-Table Talk Cards & Family Toolkit", "Tarjetas de conversación y guía para familias")}
        </h2>
        <p class="fine">
          ${I.T(
            "Research shows that talking and thinking in Spanish at home makes school English stronger. Start in the language your family loves best, then try one English bridge sentence together.",
            "Las investigaciones demuestran que conversar y pensar en español en casa fortalece el inglés escolar. Empiecen en el idioma que su familia prefiera y luego prueben juntos una oración puente en inglés.",
          )}
        </p>
        <div class="ftk-hero-bar">
          <button type="button" class="btn btn-primary" data-ftk-pick="${activeBand}">
            ${I.T("Pick a 5-Minute Card for Tonight", "Elegir una tarjeta de 5 min para hoy")}
          </button>
          <span class="ftk-counter" role="status">
            ${icon("check")}
            ${I.T(
              `${doneCount} of ${allCards.length} family conversations celebrated`,
              `${doneCount} de ${allCards.length} conversaciones familiares celebradas`,
            )}
          </span>
        </div>
        <p class="ftk-live-status" role="status" aria-live="polite">${statusMsg}</p>
      </div>

      ${
        spotlightCard
          ? html`<div
              class="ftk-spotlight-wrap"
              aria-label="${I.S("Tonight's spotlight talk card", "Tarjeta destacada para hoy")}"
            >
              ${talkCardHTML(I, spotlightCard, Boolean(state.done[spotlightCard.id]), true)}
            </div>`
          : ""
      }

      <div class="ftk-block" aria-labelledby="ftkKluHeading">
        <h3 id="ftkKluHeading">
          ${I.T("The 4 Ways Students Use Language at School (WIDA)", "Las 4 formas de usar el lenguaje en la escuela (WIDA)")}
        </h3>
        <div class="ftk-klu-grid">
          ${(data.kluGuides || []).map(
            (g) =>
              html`<article class="ftk-klu-card">
                <h4>${I.TO(g.title)}</h4>
                <p>${I.TO(g.plain)}</p>
                <p class="ftk-home-idea">
                  <strong>${I.T("At home:", "En casa:")}</strong> ${I.TO(g.atHome)}
                </p>
                <p class="ftk-bridge-words"><span>${I.TO(g.bridgeWords)}</span></p>
              </article>`,
          )}
        </div>
      </div>

      <div class="ftk-block" aria-labelledby="ftkTalkHeading">
        <div class="ftk-row-head">
          <h3 id="ftkTalkHeading">
            ${I.T("5-Minute Kitchen-Table Talk Cards", "Tarjetas de conversación de 5 minutos")}
          </h3>
          <div
            class="ftk-filters"
            role="group"
            aria-label="${I.S("Filter talk cards by grade", "Filtrar tarjetas por grado")}"
          >
            ${BAND_PILLS.map(
              (b) =>
                html`<button
                  type="button"
                  class="ftk-pill ${(selectedBand === "all" ? activeBand : selectedBand) === b.id ? "is-active" : ""}"
                  data-ftk-band="${b.id}"
                  aria-pressed="${(selectedBand === "all" ? activeBand : selectedBand) === b.id ? "true" : "false"}"
                >
                  ${I.T(b.en, b.es)}
                </button>`,
            )}
          </div>
          <div
            class="ftk-filters"
            role="group"
            aria-label="${I.S("Filter talk cards by language use", "Filtrar tarjetas por uso del lenguaje")}"
          >
            ${KLU_PILLS.map(
              (k) =>
                html`<button
                  type="button"
                  class="ftk-pill ${selectedKlu === k.id ? "is-active" : ""}"
                  data-ftk-klu="${k.id}"
                  aria-pressed="${selectedKlu === k.id ? "true" : "false"}"
                >
                  ${I.T(k.en, k.es)}
                </button>`,
            )}
          </div>
        </div>

        <div class="ftk-card-grid">
          ${cards.map((c) => talkCardHTML(I, c, Boolean(state.done[c.id]), false))}
        </div>
      </div>

      <dialog class="ftk-visual-dialog" id="ftkVisualDialog" aria-labelledby="ftkVisualDialogTitle">
        <div class="ftk-visual-dialog-head">
          <h3 id="ftkVisualDialogTitle">${I.T("Talk card picture", "Imagen de la tarjeta")}</h3>
          <button type="button" class="ftk-action-btn" data-ftk-close>
            ${I.T("Close", "Cerrar")}
          </button>
        </div>
        <img id="ftkVisualDialogImage" src="" alt="" />
      </dialog>

      <div class="ftk-block" aria-labelledby="ftkTipsHeading">
        <div class="ftk-row-head ftk-row-head--inline">
          <h3 id="ftkTipsHeading">
            ${I.T("Bilingual Reading & School-Partnership Tip Sheets", "Guías bilingües de lectura y colaboración escolar")}
          </h3>
          <button type="button" class="btn small" data-print>
            ${I.T("Print Tip Sheets", "Imprimir guías")}
          </button>
        </div>
        <div class="ftk-tips-list">
          ${(data.tipSheets || []).map(
            (t) =>
              html`<details class="ftk-tip-sheet">
                <summary>${I.TO(t.title)}</summary>
                <p class="ftk-tip-summary">${I.TO(t.summary)}</p>
                <ul>
                  ${(t.bullets || []).map((b) => html`<li>${I.TO(b)}</li>`)}
                </ul>
              </details>`,
          )}
        </div>
      </div>
    </section>`;
  } catch {
    return "";
  }
}

export function onFamilyToolkitClick(e, ctx) {
  const zoomBtn = e.target.closest("[data-ftk-zoom]");
  if (zoomBtn) {
    const dialog = document.getElementById("ftkVisualDialog");
    const image = dialog?.querySelector("#ftkVisualDialogImage");
    if (dialog && image && typeof dialog.showModal === "function") {
      image.src = zoomBtn.dataset.src || "";
      image.alt = zoomBtn.dataset.alt || "";
      dialog.showModal();
    }
    return true;
  }
  if (e.target.closest("[data-ftk-close]")) {
    document.getElementById("ftkVisualDialog")?.close();
    return true;
  }
  const bandBtn = e.target.closest("[data-ftk-band]");
  if (bandBtn) {
    selectedBand = bandBtn.dataset.ftkBand;
    statusMsg = "";
    ctx.rerender();
    return true;
  }
  const kluBtn = e.target.closest("[data-ftk-klu]");
  if (kluBtn) {
    selectedKlu = kluBtn.dataset.ftkKlu;
    statusMsg = "";
    ctx.rerender();
    return true;
  }
  const pickBtn = e.target.closest("[data-ftk-pick]");
  if (pickBtn && DATA?.talkCards?.length) {
    const band = pickBtn.dataset.ftkPick;
    const pool = DATA.talkCards.filter((c) => band === "all" || c.band === band);
    const candidates = pool.length > 1 ? pool.filter((c) => c.id !== spotlightId) : pool;
    const picked = candidates[Math.floor(Math.random() * candidates.length)] || DATA.talkCards[0];
    spotlightId = picked.id;
    statusMsg =
      ctx.prefs?.lang === "es"
        ? `Tarjeta elegida para hoy: ${picked.title.es}`
        : `Picked for tonight: ${picked.title.en}`;
    announce(statusMsg);
    ctx.rerender();
    return true;
  }
  const doneBtn = e.target.closest("[data-ftk-done]");
  if (doneBtn) {
    const id = doneBtn.dataset.ftkDone;
    const state = loadState();
    state.done[id] = !state.done[id];
    if (!state.done[id]) delete state.done[id];
    saveState(state);
    statusMsg = state.done[id]
      ? ctx.prefs?.lang === "es"
        ? "¡Qué gran conversación familiar! Guardado en este dispositivo."
        : "Great family conversation! Saved on this device."
      : "";
    if (statusMsg) announce(statusMsg);
    ctx.rerender();
    return true;
  }
  const copyBtn = e.target.closest("[data-ftk-copy]");
  if (copyBtn && DATA?.talkCards?.length) {
    const card = DATA.talkCards.find((c) => c.id === copyBtn.dataset.ftkCopy);
    if (card) {
      copyText(formatShareText(card));
      statusMsg =
        ctx.prefs?.lang === "es"
          ? `Tarjeta copiada para compartir por mensaje: ${card.title.es}`
          : `Copied bilingual card to share via text or TalkingPoints: ${card.title.en}`;
      announce(statusMsg);
      ctx.rerender();
    }
    return true;
  }
  return false;
}
