// WIDA Can Do Compass & Calm Spaced-Repetition Review (/can-do).
// Asset-based WIDA 2020 Can Do milestones by grade band, domain, & Key Language Use (KLU),
// generating a personalized next-step practice playlist and conference snapshot, paired with
// a calm, untimed Leitner spaced-repetition academic vocabulary deck with active-recall cloze.
// Practice guidance only — never an official score or placement.
import { crumbsHTML, setComponentsI18n } from "../components.js";
import { award } from "../engagement.js";
import { i18nFor, makeI18n } from "../i18n.js";
import { speak, speakSpanish } from "../speech.js";
import {
  BASE,
  announce,
  copyText,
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
const KLUS = ["Narrate", "Inform", "Explain", "Argue"];
const KLU_ES = {
  Narrate: "Narrar",
  Inform: "Informar",
  Explain: "Explicar",
  Argue: "Argumentar",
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
  klu: "all",
  subject: "all",
  revealed: false,
  clozeSolved: false,
  clozeFeedback: "",
  wrongPicks: [],
  feedback: "",
  toolFeedback: "",
  confirmReset: false,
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

function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function clozeChoices(card, deck) {
  const sameSubject = deck.filter((c) => c.id !== card.id && c.subject === card.subject);
  const others = deck.filter((c) => c.id !== card.id && c.subject !== card.subject);
  const pool = [...sameSubject, ...others];
  const h = hashStr(card.id);
  const distractors = [];
  if (pool.length >= 2) {
    const i1 = h % pool.length;
    const i2 = (i1 + 1 + ((h >>> 4) % (pool.length - 1))) % pool.length;
    distractors.push(pool[i1].word, pool[i2].word);
  } else {
    for (const p of pool) distractors.push(p.word);
  }
  return [card.word, ...distractors].sort(
    (a, b) => hashStr(`${card.id}:${a}`) - hashStr(`${card.id}:${b}`),
  );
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
  const source = working.length
    ? working
    : milestones.filter((m) => checks[m.id] !== "confident").slice(0, 4);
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

function textForMode(pair) {
  if (!pair || typeof pair !== "object") return String(pair || "");
  if (I.mode === "es") return pair.es || pair.en;
  if (I.mode === "bi") return `${pair.en} / ${pair.es}`;
  return pair.en;
}

function buildCanDoSummary(bandMeta, allBandItems, checks) {
  const confident = allBandItems.filter((m) => checks[m.id] === "confident");
  const working = allBandItems.filter((m) => checks[m.id] === "working");
  const bandTitle = textForMode(bandMeta.label);
  const header = I.S(
    `WIDA Can Do Snapshot — ${bandMeta.label.en} (${todayISO()})`,
    `Resumen Can Do de WIDA — ${bandMeta.label.es} (${todayISO()})`,
  );
  const disclaimer = I.S(
    "Practice reflection only — not an official WIDA score or placement.",
    "Solo reflexión de práctica — no es un puntaje ni una ubicación oficial de WIDA.",
  );
  const domainCounts = DOMAINS.map((d) => {
    const items = allBandItems.filter((m) => m.domain === d);
    const done = items.filter((m) => checks[m.id] === "confident").length;
    return `${I.S(d, DOMAIN_ES[d])}: ${done}/${items.length}`;
  }).join(" | ");

  const lines = [
    header,
    disclaimer,
    `${I.S("Grade band", "Grupo de grados")}: ${bandTitle}`,
    `${I.S("Domain progress", "Progreso por destreza")}: ${domainCounts}`,
    "",
    `${I.S("Can Do with Confidence", "Puedo hacerlo con confianza")} (${confident.length}/${allBandItems.length}):`,
  ];
  if (confident.length) {
    for (const m of confident) {
      lines.push(
        `- [${I.S(m.domain, DOMAIN_ES[m.domain])} · ${I.S(m.klu, KLU_ES[m.klu])}] ${textForMode(m.canDo)}`,
      );
    }
  } else {
    lines.push(
      `- ${I.S("None marked yet — check off strengths as you reflect together.", "Ninguna marcada todavía: marca tus fortalezas al reflexionar juntos.")}`,
    );
  }
  lines.push("");
  lines.push(`${I.S("Practicing Next", "Practicando ahora")} (${working.length}):`);
  if (working.length) {
    for (const m of working) {
      lines.push(
        `- [${I.S(m.domain, DOMAIN_ES[m.domain])} · ${I.S(m.klu, KLU_ES[m.klu])}] ${textForMode(m.canDo)} (${I.S("Next", "Siguiente")}: ${textForMode(m.nextStep)})`,
      );
    }
  } else {
    lines.push(
      `- ${I.S("None marked yet — choose 1–3 focus goals for upcoming practice.", "Ninguna marcada todavía: elige de 1 a 3 metas para tu próxima práctica.")}`,
    );
  }
  return lines.join("\n");
}

function compassHTML(data, state, activeBand) {
  const bandMeta = data.bands.find((b) => b.id === activeBand) || data.bands[2];
  const allBandItems = data.milestones.filter((m) => m.band === activeBand);
  const filtered = allBandItems.filter(
    (m) =>
      (uiState.domain === "all" || m.domain === uiState.domain) &&
      (uiState.klu === "all" || m.klu === uiState.klu),
  );
  const confidentCount = allBandItems.filter((m) => state.checks[m.id] === "confident").length;
  const workingCount = allBandItems.filter((m) => state.checks[m.id] === "working").length;
  const savedCount = confidentCount + workingCount;
  const playlist = playlistFromMilestones(allBandItems, state.checks, bandMeta.labBand);

  const domainStats = DOMAINS.map((d) => {
    const items = allBandItems.filter((m) => m.domain === d);
    const confident = items.filter((m) => state.checks[m.id] === "confident").length;
    const working = items.filter((m) => state.checks[m.id] === "working").length;
    const pct = items.length ? Math.round((confident / items.length) * 100) : 0;
    return { domain: d, total: items.length, confident, working, pct };
  });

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
      <div class="cd-filter-group" role="group" aria-label="${I.S("Key Language Use", "Uso clave del lenguaje")}">
        <button
          type="button"
          class="cd-pill cd-pill--klu ${uiState.klu === "all" ? "is-active" : ""}"
          data-cd-klu="all"
          aria-pressed="${uiState.klu === "all" ? "true" : "false"}"
        >
          ${I.T("All Uses", "Todos los usos")}
        </button>
        ${KLUS.map(
          (k) => html`<button
            type="button"
            class="cd-pill cd-pill--klu ${uiState.klu === k ? "is-active" : ""}"
            data-cd-klu="${k}"
            aria-pressed="${uiState.klu === k ? "true" : "false"}"
          >
            ${I.T(k, KLU_ES[k])}
          </button>`,
        )}
      </div>
    </div>

    <section class="cd-conference-bar" aria-label="${I.S("Conference and sharing tools", "Herramientas para compartir e imprimir")}">
      <div class="cd-conference-actions">
        <button type="button" class="cd-tool-btn" data-cd-copy-summary>
          ${I.T("Copy Can Do Summary", "Copiar resumen Can Do")}
        </button>
        <button type="button" class="cd-tool-btn" data-cd-print>
          ${I.T("Print My Can Do Snapshot", "Imprimir mi resumen Can Do")}
        </button>
        ${savedCount > 0 && !uiState.confirmReset
          ? html`<button type="button" class="cd-tool-btn cd-tool-btn--quiet" data-cd-reset-ask>
              ${I.T("Reset this band", "Reiniciar este grupo")}
            </button>`
          : ""}
      </div>
      ${uiState.confirmReset
        ? html`<div class="cd-reset-confirm" role="region" aria-label="${I.S("Confirm reset", "Confirmar reinicio")}">
            <p class="cd-reset-msg">
              ${I.T(
                `Clear saved checks for ${bandMeta.label.en}? Other grade bands and word review stay saved.`,
                `¿Borrar las marcas guardadas de ${bandMeta.label.es}? Los demás grados y el repaso de palabras siguen guardados.`,
              )}
            </p>
            <div class="cd-reset-btns">
              <button type="button" class="cd-tool-btn cd-tool-btn--warn" data-cd-reset-confirm>
                ${I.T("Yes, clear this band", "Sí, borrar este grupo")}
              </button>
              <button type="button" class="cd-tool-btn" data-cd-reset-cancel>
                ${I.T("Keep my checks", "Conservar mis marcas")}
              </button>
            </div>
          </div>`
        : ""}
      <p class="cd-tool-status" role="status" aria-live="polite">${uiState.toolFeedback}</p>
    </section>

    <section class="cd-domain-strip" aria-label="${I.S("Confident milestones by language domain", "Metas con confianza por destreza de lenguaje")}">
      ${domainStats.map(
        (ds) => html`<div class="cd-domain-card">
          <div class="cd-domain-head">
            <span class="cd-domain-name">${I.T(ds.domain, DOMAIN_ES[ds.domain])}</span>
            <strong class="cd-domain-count">${ds.confident} / ${ds.total}</strong>
          </div>
          <div
            class="cd-progress-track"
            role="progressbar"
            aria-valuemin="0"
            aria-valuemax="${ds.total}"
            aria-valuenow="${ds.confident}"
            aria-label="${I.S(
              `${ds.domain}: ${ds.confident} of ${ds.total} confident`,
              `${DOMAIN_ES[ds.domain]}: ${ds.confident} de ${ds.total} con confianza`,
            )}"
          >
            <span class="cd-progress-fill" style="width:${ds.pct}%"></span>
          </div>
          <span class="cd-domain-sub">
            ${ds.working
              ? I.T(`${ds.working} practicing next`, `${ds.working} practicando ahora`)
              : I.T(`${ds.pct}% confident`, `${ds.pct}% con confianza`)}
          </span>
        </div>`,
      )}
    </section>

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
              <span class="cd-badge cd-badge--klu">${I.T(item.klu, KLU_ES[item.klu])}</span>
              <p class="cd-queue-tip">${I.TO(item.nextStep)}</p>
            </div>
            <a class="btn btn-primary small cd-queue-link" href="${item.href}">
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
      ${filtered.length
        ? html`<div class="cd-card-grid">
            ${filtered.map((m) => {
              const status = state.checks[m.id] || "";
              return html`<article class="cd-card ${status ? `is-${status}` : ""}">
                <div class="cd-card-meta">
                  <span class="cd-badge cd-badge--domain">${I.T(m.domain, DOMAIN_ES[m.domain])}</span>
                  <span class="cd-badge cd-badge--klu">${I.T(m.klu, KLU_ES[m.klu])}</span>
                  <span class="cd-badge cd-badge--stage">${I.TO(STAGE_LABELS[m.stage])}</span>
                  ${status
                    ? html`<span class="cd-print-status">
                        ${status === "confident"
                          ? I.T("✓ Can do with confidence", "✓ Puedo hacerlo con confianza")
                          : I.T("→ Practicing next", "→ Practicando ahora")}
                      </span>`
                    : ""}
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
          </div>`
        : html`<div class="cd-empty">
            <p>
              ${I.T(
                "No milestones match this skill + Key Language Use combination in this band. Try switching a filter back to All.",
                "Ninguna meta coincide con esta combinación de destreza y uso clave del lenguaje en este grupo. Prueba volver un filtro a Todos.",
              )}
            </p>
          </div>`}
    </section>`;
}

function reviewHTML(data, state) {
  const today = todayISO();
  const deck = data.reviewDeck || [];
  const subjectDeck =
    uiState.subject === "all" ? deck : deck.filter((c) => c.subject === uiState.subject);
  const due = dueCards(deck, state.vocab, uiState.subject, today);
  const mastered = deck.filter((c) => (state.vocab[c.id]?.box || 0) >= 3).length;

  const box1Count = subjectDeck.filter((c) => (state.vocab[c.id]?.box || 1) <= 1).length;
  const box2Count = subjectDeck.filter((c) => (state.vocab[c.id]?.box || 1) === 2).length;
  const box3Count = subjectDeck.filter((c) => (state.vocab[c.id]?.box || 1) >= 3).length;
  const totalInView = subjectDeck.length || 1;
  const b1Pct = Math.round((box1Count / totalInView) * 100);
  const b2Pct = Math.round((box2Count / totalInView) * 100);
  const b3Pct = Math.max(0, 100 - b1Pct - b2Pct);

  const card =
    due.find((c) => c.id === uiState.activeCardId) ||
    due[0] ||
    subjectDeck[0] ||
    deck[0];

  const boxNum = card ? state.vocab[card.id]?.box || 1 : 1;
  const choices = card ? clozeChoices(card, deck) : [];
  const clozeParts = card ? card.cloze.split("___") : [""];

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

    <div class="cd-mastery-box" aria-label="${I.S("Mastery boxes overview", "Resumen de cajas de dominio")}">
      <div class="cd-mastery-bar" role="img" aria-label="${I.S(
        `Box 1 Learning: ${box1Count}, Box 2 Growing: ${box2Count}, Box 3 Strong: ${box3Count}`,
        `Caja 1 Aprendiendo: ${box1Count}, Caja 2 Creciendo: ${box2Count}, Caja 3 Fuerte: ${box3Count}`,
      )}">
        ${box1Count ? html`<span class="cd-mastery-seg cd-mastery-seg--b1" style="width:${b1Pct}%"></span>` : ""}
        ${box2Count ? html`<span class="cd-mastery-seg cd-mastery-seg--b2" style="width:${b2Pct}%"></span>` : ""}
        ${box3Count ? html`<span class="cd-mastery-seg cd-mastery-seg--b3" style="width:${b3Pct}%"></span>` : ""}
      </div>
      <div class="cd-mastery-legend">
        <span class="cd-mastery-chip cd-mastery-chip--b1">
          <strong>${box1Count}</strong> ${I.T("Box 1 · Learning", "Caja 1 · Aprendiendo")}
        </span>
        <span class="cd-mastery-chip cd-mastery-chip--b2">
          <strong>${box2Count}</strong> ${I.T("Box 2 · Growing", "Caja 2 · Creciendo")}
        </span>
        <span class="cd-mastery-chip cd-mastery-chip--b3">
          <strong>${box3Count}</strong> ${I.T("Box 3 · Strong", "Caja 3 · Fuerte")}
        </span>
      </div>
    </div>

    ${card
      ? html`<div class="cd-flashcard">
          <div class="cd-card-meta">
            <span class="cd-badge cd-badge--domain">${I.TO(SUBJECT_LABELS[card.subject] || SUBJECT_LABELS.all)}</span>
            <span class="cd-badge cd-badge--stage">${I.T(`Review Box ${boxNum} of 3`, `Caja de repaso ${boxNum} de 3`)}</span>
            ${card.cognate && uiState.revealed
              ? html`<span class="cd-badge cd-badge--cognate">${I.T("Spanish Cognate", "Cognado en español")}</span>`
              : ""}
          </div>

          ${uiState.revealed
            ? html`<div class="cd-word-row">
                <h3 class="cd-word" lang="en">${card.word}</h3>
                <div class="cd-audio-btns">
                  <button type="button" class="btn small" data-cd-say="${card.word}">
                    ${icon("listening")} ${I.T("Hear English", "Escuchar inglés")}
                  </button>
                  <button type="button" class="btn small" data-cd-say-es="${card.es}">
                    ${I.T("Hear Spanish", "Escuchar español")}
                  </button>
                </div>
              </div>`
            : html`<div class="cd-word-row">
                <h3 class="cd-word cd-word--prompt">${I.T("Choose the word that completes the sentence", "Elige la palabra que completa la oración")}</h3>
                <div class="cd-audio-btns">
                  <button type="button" class="btn small" data-cd-say="${card.cloze.replace("___", "blank")}">
                    ${icon("listening")} ${I.T("Hear sentence", "Escuchar oración")}
                  </button>
                </div>
              </div>`}

          <p class="cd-cloze" lang="en">
            “${clozeParts[0]}${uiState.revealed
              ? html`<mark class="cd-cloze-answer">${card.word}</mark>`
              : html`<span class="cd-cloze-blank" aria-label="${I.S("blank", "espacio en blanco")}">___</span>`}${clozeParts.slice(1).join("___")}”
          </p>

          ${!uiState.revealed
            ? html`<div class="cd-cloze-choices" role="group" aria-label="${I.S("Word choices", "Opciones de palabras")}">
                ${choices.map((word) => {
                  const tried = uiState.wrongPicks.includes(word);
                  return html`<button
                    type="button"
                    class="cd-cloze-btn ${tried ? "is-tried" : ""}"
                    data-cd-cloze-pick="${word}"
                    data-cd-card="${card.id}"
                    lang="en"
                  >
                    ${word}
                  </button>`;
                })}
              </div>`
            : ""}

          ${uiState.clozeFeedback
            ? html`<p class="cd-cloze-feedback ${uiState.clozeSolved ? "is-correct" : "is-retry"}" role="status" aria-live="polite">
                ${uiState.clozeFeedback}
              </p>`
            : ""}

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
                <button type="button" class="btn" data-cd-reveal data-cd-card="${card.id}">
                  ${I.T("Show meaning & Spanish bridge", "Mostrar significado y puente en español")}
                </button>
              </div>`}
          ${uiState.feedback ? html`<p class="cd-status" role="status" aria-live="polite">${uiState.feedback}</p>` : ""}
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
    uiState.clozeSolved = false;
    uiState.clozeFeedback = "";
    uiState.wrongPicks = [];
    uiState.feedback = "";
    uiState.toolFeedback = "";
    uiState.confirmReset = false;
    ctx.rerender();
    return true;
  }
  const bandBtn = e.target.closest("[data-cd-band]");
  if (bandBtn) {
    uiState.band = bandBtn.dataset.cdBand;
    uiState.confirmReset = false;
    uiState.toolFeedback = "";
    ctx.rerender();
    return true;
  }
  const domBtn = e.target.closest("[data-cd-domain]");
  if (domBtn) {
    uiState.domain = domBtn.dataset.cdDomain;
    ctx.rerender();
    return true;
  }
  const kluBtn = e.target.closest("[data-cd-klu]");
  if (kluBtn) {
    uiState.klu = kluBtn.dataset.cdKlu;
    ctx.rerender();
    return true;
  }
  if (e.target.closest("[data-cd-copy-summary]")) {
    if (!DATA) return true;
    const state = loadState();
    const activeBand = uiState.band || defaultBand(ctx.band);
    const bandMeta = DATA.bands.find((b) => b.id === activeBand) || DATA.bands[2];
    const allBandItems = DATA.milestones.filter((m) => m.band === activeBand);
    const summary = buildCanDoSummary(bandMeta, allBandItems, state.checks);
    copyText(summary).then((ok) => {
      uiState.toolFeedback = ok
        ? I.S(
            "Copied your Can Do summary to the clipboard.",
            "Se copió tu resumen Can Do al portapapeles.",
          )
        : I.S(
            "Clipboard was unavailable—use Print My Can Do Snapshot to save a copy.",
            "El portapapeles no está disponible: usa Imprimir mi resumen Can Do para guardar una copia.",
          );
      announce(uiState.toolFeedback, { tone: ok ? "success" : "info", toast: false });
      ctx.rerender();
    });
    return true;
  }
  if (e.target.closest("[data-cd-print]")) {
    uiState.confirmReset = false;
    if (typeof window !== "undefined" && typeof window.print === "function") {
      window.print();
    }
    return true;
  }
  if (e.target.closest("[data-cd-reset-ask]")) {
    uiState.confirmReset = true;
    uiState.toolFeedback = "";
    ctx.rerender();
    return true;
  }
  if (e.target.closest("[data-cd-reset-cancel]")) {
    uiState.confirmReset = false;
    uiState.toolFeedback = I.S("Kept your saved checks.", "Se conservaron tus marcas guardadas.");
    announce(uiState.toolFeedback, { toast: false });
    ctx.rerender();
    return true;
  }
  if (e.target.closest("[data-cd-reset-confirm]")) {
    if (!DATA) return true;
    const state = loadState();
    const activeBand = uiState.band || defaultBand(ctx.band);
    for (const m of DATA.milestones) {
      if (m.band === activeBand) delete state.checks[m.id];
    }
    saveState(state);
    uiState.confirmReset = false;
    uiState.toolFeedback = I.S(
      "Cleared saved checks for this grade band.",
      "Se borraron las marcas guardadas de este grupo de grados.",
    );
    announce(uiState.toolFeedback, { toast: false });
    ctx.rerender();
    return true;
  }
  const subjBtn = e.target.closest("[data-cd-subject]");
  if (subjBtn) {
    uiState.subject = subjBtn.dataset.cdSubject;
    uiState.revealed = false;
    uiState.clozeSolved = false;
    uiState.clozeFeedback = "";
    uiState.wrongPicks = [];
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
    uiState.confirmReset = false;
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
  const clozeBtn = e.target.closest("[data-cd-cloze-pick]");
  if (clozeBtn) {
    const picked = clozeBtn.dataset.cdClozePick;
    const cardId = clozeBtn.dataset.cdCard;
    const card = (DATA?.reviewDeck || []).find((c) => c.id === cardId);
    if (!card) return true;
    uiState.activeCardId = card.id;
    uiState.feedback = "";
    if (picked === card.word) {
      uiState.revealed = true;
      uiState.clozeSolved = true;
      uiState.clozeFeedback = I.S(
        `Nice work! "${card.word}" completes the sentence. Check the meaning and Spanish bridge below.`,
        `¡Buen trabajo! "${card.word}" completa la oración. Revisa el significado y el puente en español abajo.`,
      );
      announce(uiState.clozeFeedback, { tone: "success", toast: false });
    } else {
      if (!uiState.wrongPicks.includes(picked)) {
        uiState.wrongPicks = [...uiState.wrongPicks, picked];
      }
      uiState.clozeSolved = false;
      uiState.clozeFeedback = I.S(
        "Not that one yet—check the clue in the sentence and try again.",
        "Todavía no es esa: revisa la pista en la oración e inténtalo de nuevo.",
      );
      announce(uiState.clozeFeedback, { tone: "info", toast: false });
    }
    ctx.rerender();
    return true;
  }
  const revealBtn = e.target.closest("[data-cd-reveal]");
  if (revealBtn) {
    uiState.revealed = true;
    if (revealBtn.dataset.cdCard) uiState.activeCardId = revealBtn.dataset.cdCard;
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
    uiState.clozeSolved = false;
    uiState.clozeFeedback = "";
    uiState.wrongPicks = [];
    uiState.activeCardId = "";
    uiState.feedback =
      rating === "good"
        ? I.S(
            `Saved! Moved to Box ${nextBox} (next review in ${BOX_DAYS[nextBox]} days).`,
            `¡Guardado! Pasó a la Caja ${nextBox} (próximo repaso en ${BOX_DAYS[nextBox]} días).`,
          )
        : I.S(
            "No rush—this word will return tomorrow for another calm check.",
            "Sin prisa: esta palabra volverá mañana para otro repaso tranquilo.",
          );
    ctx.rerender();
    return true;
  }
  return false;
}
