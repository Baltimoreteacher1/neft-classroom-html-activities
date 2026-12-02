// WIDA Can Do Compass & Calm Spaced-Repetition Review (/can-do).
// Asset-based WIDA 2020 Can Do milestones by grade band & domain, generating a personalized next-step
// practice playlist, paired with a calm, untimed Leitner spaced-repetition academic vocabulary deck.
// Practice guidance only — never an official score or placement.
import { crumbsHTML, setComponentsI18n } from "../components.js";
import { award } from "../engagement.js";
import { i18nFor, makeI18n } from "../i18n.js";
import { speak, speakSpanish } from "../speech.js";
import {
  BASE,
  announce,
  ensureStylesheet,
  html,
  icon,
  safeJson,
  storage,
  todayISO,
} from "../util.js";

const STORE_KEY = "tlp_can_do_v1";
const BOX_DAYS = { 1: 1, 2: 3, 3: 7 };
const DOMAINS = ["Listening", "Speaking", "Reading", "Writing"];
const DOMAIN_ES = {
  Listening: "Escuchar",
  Speaking: "Hablar",
  Reading: "Leer",
  Writing: "Escribir",
};
const SUBJECT_LABELS = {
  all: { en: "All Subjects", es: "Todas las materias" },
  science: { en: "Science", es: "Ciencias" },
  "social-studies": { en: "Social Studies", es: "Estudios Sociales" },
  ela: { en: "ELA", es: "Lectura y Escritura" },
  math: { en: "Math", es: "Matemáticas" },
};
const STAGE_LABELS = {
  support: { en: "Support", es: "Apoyo" },
  steady: { en: "Steady", es: "Firme" },
  stretch: { en: "Stretch", es: "Desafío" },
};

let I = makeI18n("en");
let DATA = null;
let uiState = {
  tab: "compass", // "compass" | "review"
  band: "",
  domain: "all",
  subject: "all",
  revealed: false,
  feedback: "",
  activeCardId: "",
};

async function loadData() {
  if (!DATA) {
    const res = await fetch(`${BASE}/content/can-do.json`, { cache: "no-cache" });
    if (!res.ok) throw new Error(`can-do.json: HTTP ${res.status}`);
    DATA = await res.json();
  }
  return DATA;
}

function loadState() {
  const raw = safeJson(storage.get(STORE_KEY), {});
  return {
    checks: raw && typeof raw.checks === "object" && raw.checks ? raw.checks : {},
    vocab: raw && typeof raw.vocab === "object" && raw.vocab ? raw.vocab : {},
  };
}

function saveState(state) {
  storage.set(STORE_KEY, JSON.stringify(state));
}

function addDaysISO(iso, days) {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function defaultBand(ctxBand) {
  if (ctxBand === "K" || ctxBand === "1") return "K-1";
  if (ctxBand === "2-3") return "2-3";
  if (ctxBand === "6-8") return "6-8";
  return "3-5";
}

function dueCards(deck, vocabState, subject, today) {
  return deck.filter((card) => {
    if (subject !== "all" && card.subject !== subject) return false;
    const rec = vocabState[card.id];
    if (!rec) return true;
    return !rec.nextDue || rec.nextDue <= today;
  });
}

function playlistFromMilestones(milestones, checks, labBand) {
  const working = milestones.filter((m) => checks[m.id] === "working");
  const source = working.length ? working : milestones.filter((m) => checks[m.id] !== "confident").slice(0, 4);
  const seen = new Set();
  const out = [];
  for (const m of source) {
    if (seen.has(m.route)) continue;
    seen.add(m.route);
    out.push({
      ...m,
      href: `${BASE}/${m.route}?grades=${labBand}`,
    });
    if (out.length >= 5) break;
  }
  return out;
}

function compassHTML(data, state, activeBand) {
  const bandMeta = data.bands.find((b) => b.id === activeBand) || data.bands[2];
  const allBandItems = data.milestones.filter((m) => m.band === activeBand);
  const filtered = allBandItems.filter((m) => uiState.domain === "all" || m.domain === uiState.domain);
  const confidentCount = allBandItems.filter((m) => state.checks[m.id] === "confident").length;
  const workingCount = allBandItems.filter((m) => state.checks[m.id] === "working").length;
  const playlist = playlistFromMilestones(allBandItems, state.checks, bandMeta.labBand);

  return html`<div class="cd-controls">
      <div class="cd-filter-group" role="group" aria-label="${I.S("Grade band", "Grupo de grados")}">
        ${data.bands.map(
          (b) => html`<button
            type="button"
            class="cd-pill ${b.id === activeBand ? "is-active" : ""}"
            data-cd-band="${b.id}"
            aria-pressed="${b.id === activeBand ? "true" : "false"}"
          >
            ${I.TO(b.label)}
          </button>`,
        )}
      </div>
      <div class="cd-filter-group" role="group" aria-label="${I.S("Language skill", "Destreza de lenguaje")}">
        <button
          type="button"
          class="cd-pill ${uiState.domain === "all" ? "is-active" : ""}"
          data-cd-domain="all"
          aria-pressed="${uiState.domain === "all" ? "true" : "false"}"
        >
          ${I.T("All Skills", "Todas las destrezas")}
        </button>
        ${DOMAINS.map(
          (d) => html`<button
            type="button"
            class="cd-pill ${uiState.domain === d ? "is-active" : ""}"
            data-cd-domain="${d}"
            aria-pressed="${uiState.domain === d ? "true" : "false"}"
          >
            ${I.T(d, DOMAIN_ES[d])}
          </button>`,
        )}
      </div>
    </div>

    <section class="cd-summary-grid" aria-label="${I.S("My Can Do overview", "Resumen de lo que puedo hacer")}">
      <div class="cd-stat">
        <strong>${confidentCount} / ${allBandItems.length}</strong>
        <span>${I.T("Can do with confidence", "Puedo hacerlo con confianza")}</span>
      </div>
      <div class="cd-stat">
        <strong>${workingCount}</strong>
        <span>${I.T("Practicing next", "Practicando ahora")}</span>
      </div>
      <div class="cd-stat">
        <strong>${playlist.length}</strong>
        <span>${I.T("Recommended next stops", "Próximas actividades recomendadas")}</span>
      </div>
    </section>

    <section class="cd-playlist panel" aria-labelledby="cdPlanTitle">
      <div class="cd-section-head">
        <div>
          <p class="eyebrow">${I.T("Personalized Next Steps", "Próximos pasos personalizados")}</p>
          <h2 id="cdPlanTitle">${I.T("My Practice Queue", "Mi lista de práctica")}</h2>
        </div>
        <p class="fine">
          ${workingCount
            ? I.T(
                "Built directly from the milestones you marked 'Practicing next'.",
                "Creada directamente con las metas que marcaste como 'Practicando ahora'.",
              )
            : I.T(
                "Mark any milestone below as 'Practicing next' to customize this queue.",
                "Marca cualquier meta abajo como 'Practicando ahora' para personalizar esta lista.",
              )}
        </p>
      </div>
      <ol class="cd-queue">
        ${playlist.map(
          (item) => html`<li class="cd-queue-item">
            <div class="cd-queue-copy">
              <span class="cd-badge cd-badge--domain">${I.T(item.domain, DOMAIN_ES[item.domain])}</span>
              <span class="cd-badge cd-badge--klu">${item.klu}</span>
              <p class="cd-queue-tip">${I.TO(item.nextStep)}</p>
            </div>
            <a class="btn btn-primary small" href="${item.href}">
              ${I.TO(item.routeLabel)} ${icon("arrow-right")}
            </a>
          </li>`,
        )}
      </ol>
    </section>

    <section class="cd-milestones" aria-labelledby="cdListTitle">
      <h2 id="cdListTitle" class="cd-subheading">
        ${I.T(`WIDA Can Do Milestones · ${bandMeta.label.en}`, `Metas Can Do de WIDA · ${bandMeta.label.es}`)}
      </h2>
      <div class="cd-card-grid">
        ${filtered.map((m) => {
          const status = state.checks[m.id] || "";
          return html`<article class="cd-card ${status ? `is-${status}` : ""}">
            <div class="cd-card-meta">
              <span class="cd-badge cd-badge--domain">${I.T(m.domain, DOMAIN_ES[m.domain])}</span>
              <span class="cd-badge cd-badge--klu">${m.klu}</span>
              <span class="cd-badge cd-badge--stage">${I.TO(STAGE_LABELS[m.stage])}</span>
            </div>
            <p class="cd-cando-text">${I.TO(m.canDo)}</p>
            <p class="cd-next-hint"><strong>${I.T("Next move:", "Siguiente paso:")}</strong> ${I.TO(m.nextStep)}</p>
            <div class="cd-card-actions">
              <button
                type="button"
                class="cd-toggle ${status === "confident" ? "is-selected-confident" : ""}"
                data-cd-mark="${m.id}"
                data-cd-val="confident"
                aria-pressed="${status === "confident" ? "true" : "false"}"
              >
                ${icon("check")} ${I.T("I can do this", "Puedo hacerlo")}
              </button>
              <button
                type="button"
                class="cd-toggle ${status === "working" ? "is-selected-working" : ""}"
                data-cd-mark="${m.id}"
                data-cd-val="working"
                aria-pressed="${status === "working" ? "true" : "false"}"
              >
                ${I.T("Practice next", "Practicar ahora")}
              </button>
              <a class="cd-practice-link" href="${BASE}/${m.route}?grades=${bandMeta.labBand}">
                ${I.TO(m.routeLabel)} ${icon("arrow-right")}
              </a>
            </div>
          </article>`;
        })}
      </div>
    </section>`;
}

function reviewHTML(data, state) {
  const today = todayISO();
  const deck = data.reviewDeck || [];
  const due = dueCards(deck, state.vocab, uiState.subject, today);
  const mastered = deck.filter((c) => (state.vocab[c.id]?.box || 0) >= 3).length;
  const card =
    due.find((c) => c.id === uiState.activeCardId) ||
    due[0] ||
    deck.find((c) => uiState.subject === "all" || c.subject === uiState.subject) ||
    deck[0];

  const boxNum = card ? state.vocab[card.id]?.box || 1 : 1;

  return html`<section class="panel cd-review-panel" aria-labelledby="cdReviewTitle">
    <div class="cd-section-head">
      <div>
        <p class="eyebrow">${I.T("Calm Spaced Review · Untimed", "Repaso espaciado tranquilo · Sin reloj")}</p>
        <h2 id="cdReviewTitle">${I.T("Academic Word Review Deck", "Mazo de repaso de palabras académicas")}</h2>
      </div>
      <p class="fine">
        ${I.T(
          `${due.length} words ready to review · ${mastered} of ${deck.length} mastered`,
          `${due.length} palabras listas para repasar · ${mastered} de ${deck.length} dominadas`,
        )}
      </p>
    </div>

    <div class="cd-filter-group" role="group" aria-label="${I.S("Filter words by subject", "Filtrar palabras por materia")}">
      ${Object.entries(SUBJECT_LABELS).map(
        ([key, label]) => html`<button
          type="button"
          class="cd-pill ${uiState.subject === key ? "is-active" : ""}"
          data-cd-subject="${key}"
          aria-pressed="${uiState.subject === key ? "true" : "false"}"
        >
          ${I.TO(label)}
        </button>`,
      )}
    </div>

    ${card
      ? html`<div class="cd-flashcard">
          <div class="cd-card-meta">
            <span class="cd-badge cd-badge--domain">${I.TO(SUBJECT_LABELS[card.subject] || SUBJECT_LABELS.all)}</span>
            <span class="cd-badge cd-badge--stage">${I.T(`Review Box ${boxNum} of 3`, `Caja de repaso ${boxNum} de 3`)}</span>
            ${card.cognate
              ? html`<span class="cd-badge cd-badge--cognate">${I.T("Spanish Cognate", "Cognado en español")}</span>`
              : ""}
          </div>

          <div class="cd-word-row">
            <h3 class="cd-word" lang="en">${card.word}</h3>
            <div class="cd-audio-btns">
              <button type="button" class="btn small" data-cd-say="${card.word}">
                ${icon("listening")} ${I.T("Hear English", "Escuchar inglés")}
              </button>
              <button type="button" class="btn small" data-cd-say-es="${card.es}">
                ${I.T("Hear Spanish", "Escuchar español")}
              </button>
            </div>
          </div>

          <p class="cd-cloze" lang="en">“${card.cloze}”</p>

          ${uiState.revealed
            ? html`<div class="cd-reveal-box">
                <p><strong>${I.T("Meaning:", "Significado:")}</strong> ${I.TO(card.def)}</p>
                <p><strong>${I.T("Spanish:", "Español:")}</strong> <span lang="es">${card.es}</span></p>
                <div class="cd-rate-row">
                  <button type="button" class="btn" data-cd-rate="again" data-cd-card="${card.id}">
                    ${I.T("Review again tomorrow", "Repasar mañana otra vez")}
                  </button>
                  <button type="button" class="btn btn-primary" data-cd-rate="good" data-cd-card="${card.id}">
                    ${icon("check")} ${I.T("I know this word", "Ya sé esta palabra")}
                  </button>
                </div>
              </div>`
            : html`<div class="cd-rate-row">
                <button type="button" class="btn btn-primary" data-cd-reveal>
                  ${I.T("Show meaning & Spanish bridge", "Mostrar significado y puente en español")}
                </button>
              </div>`}
          ${uiState.feedback ? html`<p class="cd-status" role="status">${uiState.feedback}</p>` : ""}
        </div>`
      : html`<p>${I.T("All words in this subject are caught up for today!", "¡Todas las palabras de esta materia están al día hoy!")}</p>`}
  </section>`;
}

export async function render(ctx) {
  await ensureStylesheet("can-do.css");
  I = i18nFor(ctx);
  setComponentsI18n(I);
  const data = await loadData();
  const state = loadState();
  const activeBand = uiState.band || defaultBand(ctx.band);
  uiState.band = activeBand;

  return {
    title: I.S("Can Do Compass & Word Review", "Brújula Can Do y Repaso de Palabras"),
    html: html`${crumbsHTML([
        [I.T("Home", "Inicio"), `${BASE}/?grades=${ctx.band}`],
        [I.T("Can Do Compass", "Brújula Can Do")],
      ])}
      <section class="cd-hero atlas-band--warm" aria-labelledby="cdTitle">
        <p class="eyebrow">${I.T("WIDA 2020 Asset-Based Guide · Practice Only", "Guía basada en fortalezas WIDA 2020 · Solo práctica")}</p>
        <h1 id="cdTitle" tabindex="-1">${I.T("My Can Do Compass & Spaced Review", "Mi Brújula Can Do y Repaso Espaciado")}</h1>
        <p class="cd-lede">
          ${I.T(
            "Celebrate what you can already do in Listening, Speaking, Reading, and Writing, build a custom practice queue, and review key academic words at your own calm pace.",
            "Celebra lo que ya puedes hacer al Escuchar, Hablar, Leer y Escribir, arma tu lista de práctica personalizada y repasa palabras académicas clave a tu propio ritmo tranquilo.",
          )}
        </p>
        <div class="cd-tabs" role="tablist" aria-label="${I.S("Compass sections", "Secciones de la brújula")}">
          <button
            type="button"
            role="tab"
            class="cd-tab ${uiState.tab === "compass" ? "is-active" : ""}"
            aria-selected="${uiState.tab === "compass" ? "true" : "false"}"
            data-cd-tab="compass"
          >
            ${I.T("Can Do Checklist & Queue", "Lista Can Do y Mi Práctica")}
          </button>
          <button
            type="button"
            role="tab"
            class="cd-tab ${uiState.tab === "review" ? "is-active" : ""}"
            aria-selected="${uiState.tab === "review" ? "true" : "false"}"
            data-cd-tab="review"
          >
            ${I.T("Spaced Word Review", "Repaso Espaciado de Palabras")}
          </button>
        </div>
      </section>

      ${uiState.tab === "review" ? reviewHTML(data, state) : compassHTML(data, state, activeBand)}

      <p class="fine cd-disclaimer">
        ${I.T(
          "Saved only on this device. This checklist guides practice and never produces an official WIDA score or placement.",
          "Guardado solo en este dispositivo. Esta lista guía la práctica y nunca genera un puntaje ni una ubicación oficial de WIDA.",
        )}
      </p>`,
  };
}

export function onClick(e, ctx) {
  const tabBtn = e.target.closest("[data-cd-tab]");
  if (tabBtn) {
    uiState.tab = tabBtn.dataset.cdTab;
    uiState.revealed = false;
    uiState.feedback = "";
    ctx.rerender();
    return true;
  }
  const bandBtn = e.target.closest("[data-cd-band]");
  if (bandBtn) {
    uiState.band = bandBtn.dataset.cdBand;
    ctx.rerender();
    return true;
  }
  const domBtn = e.target.closest("[data-cd-domain]");
  if (domBtn) {
    uiState.domain = domBtn.dataset.cdDomain;
    ctx.rerender();
    return true;
  }
  const subjBtn = e.target.closest("[data-cd-subject]");
  if (subjBtn) {
    uiState.subject = subjBtn.dataset.cdSubject;
    uiState.revealed = false;
    uiState.feedback = "";
    uiState.activeCardId = "";
    ctx.rerender();
    return true;
  }
  const markBtn = e.target.closest("[data-cd-mark]");
  if (markBtn) {
    const id = markBtn.dataset.cdMark;
    const val = markBtn.dataset.cdVal;
    const state = loadState();
    state.checks[id] = state.checks[id] === val ? "" : val;
    if (!state.checks[id]) delete state.checks[id];
    saveState(state);
    award(ctx, `can-do:${id}`, 1, "Can Do reflection");
    announce(I.S("Updated your Can Do Compass.", "Se actualizó tu Brújula Can Do."));
    ctx.rerender();
    return true;
  }
  const sayBtn = e.target.closest("[data-cd-say]");
  if (sayBtn) {
    speak(sayBtn.dataset.cdSay);
    return true;
  }
  const sayEsBtn = e.target.closest("[data-cd-say-es]");
  if (sayEsBtn) {
    speakSpanish(sayEsBtn.dataset.cdSayEs);
    return true;
  }
  if (e.target.closest("[data-cd-reveal]")) {
    uiState.revealed = true;
    ctx.rerender();
    return true;
  }
  const rateBtn = e.target.closest("[data-cd-rate]");
  if (rateBtn) {
    const cardId = rateBtn.dataset.cdCard;
    const rating = rateBtn.dataset.cdRate;
    const state = loadState();
    const prev = state.vocab[cardId]?.box || 1;
    const nextBox = rating === "good" ? Math.min(3, prev + 1) : 1;
    const nextDue = addDaysISO(todayISO(), BOX_DAYS[nextBox] || 1);
    state.vocab[cardId] = { box: nextBox, nextDue, last: todayISO() };
    saveState(state);
    award(ctx, `can-do-review:${cardId}:${todayISO()}`, 1, "Spaced vocabulary review");
    uiState.revealed = false;
    uiState.activeCardId = "";
    uiState.feedback =
      rating === "good"
        ? I.S(`Saved! Moved to Box ${nextBox} (next review in ${BOX_DAYS[nextBox]} days).`, `¡Guardado! Pasó a la Caja ${nextBox} (próximo repaso en ${BOX_DAYS[nextBox]} días).`)
        : I.S("No rush—this word will return tomorrow for another calm check.", "Sin prisa: esta palabra volverá mañana para otro repaso tranquilo.");
    ctx.rerender();
    return true;
  }
  return false;
}
