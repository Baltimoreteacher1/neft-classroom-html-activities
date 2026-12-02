// Content-Area Leveled Reading & Language Studio (/content-studio and /content-studio/<id>).
// Cross-curricular Science, Social Studies, ELA, and Math studio with live 3-tier Support/Steady/Stretch
// text switching, WIDA Language Lens highlighting, bespoke inline SVG diagrams, tap-to-gloss academic
// vocabulary with cognate badges, 3-question evidence checks with misconception feedback, and a tiered
// Speaking & Writing Transfer Studio with live Language Moves self-check.
// Untimed. Asset-based labels only (Support / Steady / Stretch — never score, level 1, or proficiency).

import { crumbsHTML, setComponentsI18n } from "../components.js";
import { renderDiagramSVG } from "../content-studio/diagrams.js";
import { award } from "../engagement.js";
import { i18nFor, makeI18n } from "../i18n.js";
import { speak, speakSpanish, stop as stopSpeech } from "../speech.js";
import { BASE, announce, copyText, ensureStylesheet, esc, html, icon, raw, safeJson, storage, toHtml } from "../util.js";

const STORAGE_KEY = "tlp_content_studio_v1";

const SUBJECTS = [
  { id: "all", en: "All Subjects", es: "Todas las materias" },
  { id: "science", en: "Science", es: "Ciencias" },
  { id: "social-studies", en: "Social Studies", es: "Estudios Sociales" },
  { id: "ela", en: "ELA", es: "Artes del Lenguaje" },
  { id: "math", en: "Math", es: "Matemáticas" },
];

const BANDS = [
  { id: "all", en: "All Grades", es: "Todos los grados" },
  { id: "K-2", en: "K–2", es: "K–2" },
  { id: "3-5", en: "3–5", es: "3–5" },
  { id: "6-8", en: "6–8", es: "6–8" },
];

const KLUS = [
  { id: "all", en: "All Language Uses", es: "Todos los usos" },
  { id: "Narrate", en: "Narrate", es: "Narrar" },
  { id: "Inform", en: "Inform", es: "Informar" },
  { id: "Explain", en: "Explain", es: "Explicar" },
  { id: "Argue", en: "Argue", es: "Argumentar" },
];

const LEVELS = [
  { id: "support", en: "Support", es: "Apoyo", descEn: "Shorter sentences, clear connectors", descEs: "Oraciones más cortas, conectores claros" },
  { id: "steady", en: "Steady", es: "Firme", descEn: "Grade-level academic text", descEs: "Texto académico del grado" },
  { id: "stretch", en: "Stretch", es: "Desafío", descEn: "Richer syntax & precision", descEs: "Sintaxis más rica y precisión" },
];

const LENSES = [
  { id: "off", en: "Lens Off", es: "Sin lente" },
  { id: "discourse", en: "Discourse Connectors", es: "Conectores del discurso" },
  { id: "sentence", en: "Sentence Moves", es: "Movimientos de oración" },
  { id: "words", en: "Academic Words", es: "Palabras académicas" },
];

const KLU_VERB_ES = {
  Narrate: "narrar",
  Inform: "informar",
  Explain: "explicar",
  Argue: "argumentar",
};

let I = makeI18n("en");
let DATA = null;
let DATA_PROMISE = null;

// Ephemeral view state (filters, search, active lens, line focus, active vocab card)
const UI = {
  subject: "all",
  band: "all",
  klu: "all",
  search: "",
  lens: "off",
  activeVocab: "",
  lineFocus: false,
  focusedSentence: -1,
  rate: 1.0,
  appliedQueryKey: "",
  activeUnitId: "",
};

async function loadData() {
  if (DATA) return DATA;
  if (!DATA_PROMISE) {
    DATA_PROMISE = fetch(`${BASE}/content/content-studio.json`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((json) => {
        DATA = json;
        return json;
      })
      .catch((err) => {
        DATA_PROMISE = null;
        throw err;
      });
  }
  return DATA_PROMISE;
}

function loadState() {
  const parsed = safeJson(storage.get(STORAGE_KEY), {});
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { units: {}, comfort: { wide: false, contrast: false } };
  }
  const c = parsed.comfort && typeof parsed.comfort === "object" ? parsed.comfort : {};
  return {
    units: parsed.units && typeof parsed.units === "object" ? parsed.units : {},
    comfort: {
      wide: Boolean(c.wide),
      contrast: Boolean(c.contrast),
    },
  };
}

function saveState(state) {
  storage.set(STORAGE_KEY, JSON.stringify(state));
}

function saveComfort(patch) {
  const state = loadState();
  state.comfort = { ...state.comfort, ...patch };
  saveState(state);
  return state.comfort;
}

function unitProgress(state, unitId) {
  const u = state.units[unitId] || {};
  return {
    level: ["support", "steady", "stretch"].includes(u.level) ? u.level : "steady",
    answers: u.answers && typeof u.answers === "object" ? u.answers : {},
    draft: typeof u.draft === "string" ? u.draft : "",
    oralRehearsed: Boolean(u.oralRehearsed),
    completed: Boolean(u.completed),
  };
}

function saveUnitProgress(unitId, patch) {
  const state = loadState();
  const prev = unitProgress(state, unitId);
  state.units[unitId] = { ...prev, ...patch };
  saveState(state);
  return state.units[unitId];
}

function splitSentences(text) {
  const clean = String(text || "").trim();
  if (!clean) return [];
  return clean
    .split(/(?<!\b(?:Mr|Mrs|Ms|Dr|St|Jr|Sr|vs|U\.S))(?<=[.!?]["”']?)\s+(?=[A-Z“"'(0-9])/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function matchesSearch(u, query) {
  const q = String(query || "").trim().toLowerCase();
  if (!q) return true;
  const haystack = [
    u.title?.en,
    u.title?.es,
    u.summary?.en,
    u.summary?.es,
    ...(u.vocab || []).flatMap((v) => [v.word, v.es]),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return haystack.includes(q);
}

function findNextUnit(units, currentId, state) {
  if (!Array.isArray(units) || units.length < 2) return null;
  const idx = units.findIndex((u) => u.id === currentId);
  if (idx === -1) return units[0];
  for (let offset = 1; offset < units.length; offset += 1) {
    const candidate = units[(idx + offset) % units.length];
    if (unitStatus(candidate, unitProgress(state, candidate.id)).key !== "done") {
      return candidate;
    }
  }
  return units[(idx + 1) % units.length];
}

function subjectMeta(id) {
  return SUBJECTS.find((s) => s.id === id) || { id, en: id, es: id };
}

function kluMeta(id) {
  return KLUS.find((k) => k.id === id) || { id, en: id, es: id };
}

function escapeRegExp(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Highlight WIDA Language Lens features inline in the passage text without mutating non-matching words.
 * Longest phrases are matched first so multi-word sentence moves win over shorter fragments.
 */
function highlightPassageHTML(text, features, lens) {
  if (lens === "off" || !Array.isArray(features) || !features.length) {
    return esc(text);
  }
  const unique = [...new Set(features.map((f) => String(f || "").trim()).filter(Boolean))].sort(
    (a, b) => b.length - a.length,
  );
  if (!unique.length) return esc(text);

  const pattern = new RegExp(`(${unique.map(escapeRegExp).join("|")})`, "gi");
  const parts = String(text).split(pattern);
  const lowerSet = new Set(unique.map((u) => u.toLowerCase()));

  return parts
    .map((part) => {
      if (lowerSet.has(part.toLowerCase())) {
        return `<mark class="cs-mark cs-mark-${esc(lens)}">${esc(part)}</mark>`;
      }
      return esc(part);
    })
    .join("");
}

function phraseUsedInDraft(draft, phrase) {
  const cleanDraft = String(draft || "").toLowerCase();
  const cleanPhrase = String(phrase || "")
    .toLowerCase()
    .replace(/[.,;:!?]+$/g, "")
    .trim();
  if (!cleanDraft || !cleanPhrase) return false;
  const rx = new RegExp(`(^|[^a-z0-9])${escapeRegExp(cleanPhrase)}([^a-z0-9]|$)`, "i");
  return rx.test(cleanDraft);
}

function selfCheckHTML(unit, draft) {
  const connectors = unit.transfer.targetConnectors || [];
  const words = unit.transfer.targetWords || [];
  const usedConn = connectors.filter((c) => phraseUsedInDraft(draft, c));
  const usedWords = words.filter((w) => phraseUsedInDraft(draft, w));
  const totalUsed = usedConn.length + usedWords.length;
  const totalTargets = connectors.length + words.length;

  return html`<div class="cs-selfcheck-head">
      <h3 class="cs-subhead">${icon("evidence")} ${I.T("Live Language Moves Self-Check", "Autoevaluación de movimientos del lenguaje")}</h3>
      <span class="cs-selfcheck-count" aria-live="polite">
        ${I.T(`${totalUsed} of ${totalTargets} moves spotted`, `${totalUsed} de ${totalTargets} movimientos detectados`)}
      </span>
    </div>
    <div class="cs-check-groups">
      <div class="cs-check-group">
        <p class="cs-check-label">${I.T("Target Connectors", "Conectores objetivo")}</p>
        <div class="cs-check-pills">
          ${connectors.map((c) => {
            const hit = phraseUsedInDraft(draft, c);
            return html`<button
              type="button"
              class="cs-chip cs-chip-conn ${hit ? "is-used" : ""}"
              data-cs-insert="${c} "
              title="${I.S(`Insert "${c}" into your response`, `Insertar "${c}" en tu respuesta`)}"
            >
              ${hit ? icon("check") : raw('<span class="cs-chip-plus" aria-hidden="true">+</span>')}
              <span lang="en">${c}</span>
            </button>`;
          })}
        </div>
      </div>
      <div class="cs-check-group">
        <p class="cs-check-label">${I.T("Academic Words", "Palabras académicas")}</p>
        <div class="cs-check-pills">
          ${words.map((w) => {
            const hit = phraseUsedInDraft(draft, w);
            return html`<button
              type="button"
              class="cs-chip cs-chip-word ${hit ? "is-used" : ""}"
              data-cs-insert="${w} "
              title="${I.S(`Insert "${w}" into your response`, `Insertar "${w}" en tu respuesta`)}"
            >
              ${hit ? icon("check") : raw('<span class="cs-chip-plus" aria-hidden="true">+</span>')}
              <span lang="en">${w}</span>
            </button>`;
          })}
        </div>
      </div>
    </div>`;
}

function unitStatus(unit, prog) {
  const rightCount = unit.questions.filter((q, idx) => prog.answers[idx] === q.answer).length;
  const answeredCount = Object.keys(prog.answers).length;
  if (prog.completed || rightCount === unit.questions.length) return { key: "done", rightCount, answeredCount };
  if (answeredCount > 0 || prog.draft.trim().length > 0 || prog.oralRehearsed) {
    return { key: "started", rightCount, answeredCount };
  }
  return { key: "new", rightCount: 0, answeredCount: 0 };
}

function hubResultsHTML(units, state) {
  const filtered = units.filter((u) => {
    if (UI.subject !== "all" && u.subject !== UI.subject) return false;
    if (UI.band !== "all" && u.band !== UI.band) return false;
    if (UI.klu !== "all" && u.klu !== UI.klu) return false;
    if (!matchesSearch(u, UI.search)) return false;
    return true;
  });

  const hasFilter = UI.subject !== "all" || UI.band !== "all" || UI.klu !== "all" || UI.search.trim().length > 0;

  return html`<p class="cs-result-count" role="status" aria-live="polite">
      ${I.T(
        `Showing ${filtered.length} of ${units.length} units`,
        `Mostrando ${filtered.length} de ${units.length} unidades`,
      )}
      ${
        hasFilter
          ? html` <button type="button" class="cs-link-btn" data-cs-reset-filters>
              ${I.T("Reset filters", "Restablecer filtros")}
            </button>`
          : ""
      }
    </p>

    ${
      filtered.length
        ? html`<div class="cs-grid">
            ${filtered.map((u) => {
              const prog = unitProgress(state, u.id);
              const status = unitStatus(u, prog);
              const sub = subjectMeta(u.subject);
              const klu = kluMeta(u.klu);
              return html`<a class="cs-card cs-subj-${u.subject}" href="${BASE}/content-studio/${u.id}">
                <div class="cs-card-thumb" aria-hidden="true">${raw(renderDiagramSVG(u.diagram, I.mode))}</div>
                <div class="cs-card-body">
                  <div class="cs-badges">
                    <span class="cs-badge cs-badge-subj-${u.subject}">${I.T(sub.en, sub.es)}</span>
                    <span class="cs-badge cs-badge-band">${u.band}</span>
                    <span class="cs-badge cs-badge-klu">${I.T(klu.en, klu.es)}</span>
                  </div>
                  <h2 class="cs-card-title">${I.TO(u.title)}</h2>
                  <p class="cs-card-summary">${I.TO(u.summary)}</p>
                  <div class="cs-card-foot">
                    <span class="cs-progress-tag is-${status.key}">
                      ${
                        status.key === "done"
                          ? html`${icon("check")} ${I.T("Completed", "Completada")}`
                          : status.key === "started"
                            ? I.T(`${status.rightCount}/3 checks right`, `${status.rightCount}/3 correctas`)
                            : I.T("Open studio", "Abrir estudio")
                      }
                    </span>
                    <span class="cs-card-go" aria-hidden="true">${icon("arrow-right")}</span>
                  </div>
                </div>
              </a>`;
            })}
          </div>`
        : html`<div class="cs-empty">
            <p>${I.T("No units match that search or filter combination.", "Ninguna unidad coincide con esa búsqueda o combinación de filtros.")}</p>
            <button type="button" class="cs-btn cs-btn-primary" data-cs-reset-filters>
              ${I.T("Show all 18 units", "Mostrar las 18 unidades")}
            </button>
          </div>`
    }`;
}

function hubHTML(units, state) {
  const doneCount = units.filter((u) => unitStatus(u, unitProgress(state, u.id)).key === "done").length;

  return html`<div class="cs-shell">
    <header class="cs-hero">
      <div class="cs-hero-copy">
        <p class="cs-kicker">${icon("reading")} ${I.T("Content-Area Language Studio", "Estudio de lectura y lenguaje por materia")}</p>
        <h1 tabindex="-1">${I.T("Leveled Reading & Language Studio", "Estudio de lectura nivelada y lenguaje")}</h1>
        <p class="cs-lead">
          ${I.T(
            "Explore 18 cross-curricular units in Science, Social Studies, ELA, and Math. Switch live between Support, Steady, and Stretch texts, turn on the WIDA Language Lens, tap academic vocabulary, and build your own response.",
            "Explora 18 unidades transversales de Ciencias, Estudios Sociales, Artes del Lenguaje y Matemáticas. Cambia en vivo entre textos de Apoyo, Firme y Desafío, activa el Lente de Lenguaje WIDA, toca el vocabulario académico y construye tu propia respuesta.",
          )}
        </p>
        <p class="cs-fine">
          ${I.T(
            "Untimed practice on this device. Support, Steady, and Stretch are reading choices—not grades, test labels, or placements.",
            "Práctica sin reloj en este dispositivo. Apoyo, Firme y Desafío son opciones de lectura, no calificaciones ni ubicaciones.",
          )}
        </p>
      </div>
      <div class="cs-hero-stat" aria-label="${I.S("Units completed", "Unidades completadas")}">
        <span class="cs-stat-num">${doneCount}<span class="cs-stat-of">/${units.length}</span></span>
        <span class="cs-stat-lbl">${I.T("Units completed", "Unidades completadas")}</span>
      </div>
    </header>

    <section class="cs-filters" aria-label="${I.S("Search and filter units", "Buscar y filtrar unidades")}">
      <div class="cs-filter-row cs-search-row">
        <label class="cs-filter-label" for="csHubSearch">
          ${icon("search")} ${I.T("Search Units", "Buscar unidades")}
        </label>
        <div class="cs-search-wrap">
          <input
            id="csHubSearch"
            type="search"
            class="cs-search-input"
            data-cs-search
            value="${UI.search}"
            placeholder="${I.S("Search title, topic, or vocabulary (EN/ES)...", "Buscar título, tema o vocabulario (EN/ES)...")}"
            autocomplete="off"
          />
        </div>
      </div>

      <div class="cs-filter-row">
        <span class="cs-filter-label">${I.T("Subject", "Materia")}</span>
        <div class="cs-pills" role="group" aria-label="${I.S("Subject filter", "Filtro de materia")}">
          ${SUBJECTS.map(
            (s) => html`<button
              type="button"
              class="cs-pill ${UI.subject === s.id ? "is-active" : ""}"
              data-cs-filter-subject="${s.id}"
              aria-pressed="${UI.subject === s.id}"
            >
              ${I.T(s.en, s.es)}
            </button>`,
          )}
        </div>
      </div>

      <div class="cs-filter-row">
        <span class="cs-filter-label">${I.T("Grade Band", "Grados")}</span>
        <div class="cs-pills" role="group" aria-label="${I.S("Grade band filter", "Filtro de grados")}">
          ${BANDS.map(
            (b) => html`<button
              type="button"
              class="cs-pill ${UI.band === b.id ? "is-active" : ""}"
              data-cs-filter-band="${b.id}"
              aria-pressed="${UI.band === b.id}"
            >
              ${I.T(b.en, b.es)}
            </button>`,
          )}
        </div>
      </div>

      <div class="cs-filter-row">
        <span class="cs-filter-label">${I.T("Key Language Use", "Uso clave del lenguaje")}</span>
        <div class="cs-pills" role="group" aria-label="${I.S("Key Language Use filter", "Filtro de uso del lenguaje")}">
          ${KLUS.map(
            (k) => html`<button
              type="button"
              class="cs-pill ${UI.klu === k.id ? "is-active" : ""}"
              data-cs-filter-klu="${k.id}"
              aria-pressed="${UI.klu === k.id}"
            >
              ${I.T(k.en, k.es)}
            </button>`,
          )}
        </div>
      </div>
    </section>

    <div data-cs-hub-results>${hubResultsHTML(units, state)}</div>
  </div>`;
}

function passageContentHTML(levelData, lensFeatures) {
  if (!UI.lineFocus) {
    return html`<p>${raw(highlightPassageHTML(levelData.text, lensFeatures, UI.lens))}</p>`;
  }
  const sentences = splitSentences(levelData.text);
  return html`<div
      class="cs-sentences"
      role="group"
      aria-label="${I.S("Tap any sentence to focus and hear it aloud", "Toca cualquier oración para enfocarla y escucharla")}"
    >
      ${sentences.map(
        (sentence, idx) => html`<button
          type="button"
          class="cs-sentence-btn ${UI.focusedSentence === idx ? "is-focused-sentence" : ""}"
          data-cs-sentence="${idx}"
          aria-pressed="${UI.focusedSentence === idx}"
        >
          ${raw(highlightPassageHTML(sentence, lensFeatures, UI.lens))}
        </button>`,
      )}
    </div>`;
}

function unitHTML(unit, prog, state, units) {
  const sub = subjectMeta(unit.subject);
  const klu = kluMeta(unit.klu);
  const levelKey = prog.level;
  const levelMeta = LEVELS.find((l) => l.id === levelKey) || LEVELS[1];
  const levelData = unit.levels[levelKey] || unit.levels.steady;
  const lensFeatures = UI.lens === "off" ? [] : levelData.kluFeatures?.[UI.lens] || [];
  const frames = unit.transfer.frames?.[levelKey] || unit.transfer.frames?.steady || [];
  const exampleFrame = frames[0] || "";
  const rightCount = unit.questions.filter((q, i) => prog.answers[i] === q.answer).length;
  const activeVocabObj = unit.vocab.find((v) => v.word === UI.activeVocab) || null;
  const comfort = state.comfort || { wide: false, contrast: false };
  const connectors = unit.transfer.targetConnectors || [];
  const targetWords = unit.transfer.targetWords || [];
  const kluVerbEs = KLU_VERB_ES[unit.klu] || unit.klu.toLowerCase();
  const nextUnit = findNextUnit(units, unit.id, state);
  const nextSub = nextUnit ? subjectMeta(nextUnit.subject) : null;

  return html`<div class="cs-shell cs-unit-page">
    <header class="cs-unit-header cs-subj-${unit.subject}">
      <div class="cs-unit-toprow">
        <div class="cs-badges">
          <span class="cs-badge cs-badge-subj-${unit.subject}">${I.T(sub.en, sub.es)}</span>
          <span class="cs-badge cs-badge-band">${unit.band}</span>
          <span class="cs-badge cs-badge-klu">${I.T(klu.en, klu.es)}</span>
          <span class="cs-badge cs-badge-tier cs-print-only">
            ${I.T(levelMeta.en, levelMeta.es)}
          </span>
        </div>
        <a class="cs-back-link" href="${BASE}/content-studio">
          ${icon("arrow-left")} ${I.T("All 18 units", "Todas las 18 unidades")}
        </a>
      </div>
      <h1 tabindex="-1">${I.TO(unit.title)}</h1>
      <div class="cs-eq-box">
        <span class="cs-eq-label">${icon("bulb")} ${I.T("Essential Question", "Pregunta esencial")}</span>
        <p class="cs-eq-text">${I.TO(unit.essentialQuestion)}</p>
      </div>
    </header>

    <!-- Collapsible Teacher Classroom Tools (hidden in print) -->
    <details class="cs-teacher-panel">
      <summary class="cs-teacher-summary">
        <span class="cs-teacher-summary-title">
          ${icon("teacher")} ${I.T("Teacher Classroom Tools", "Herramientas docentes para el aula")}
        </span>
        <span class="cs-teacher-summary-hint">
          ${I.T("WIDA Objective · Share Tier Link · Print Worksheet", "Objetivo WIDA · Enlace por versión · Imprimir hoja")}
        </span>
      </summary>
      <div class="cs-teacher-body">
        <div class="cs-objective-card">
          <div class="cs-objective-head">
            <span class="cs-objective-kicker">
              ${icon("classroom")} ${I.T("WIDA Language Objective", "Objetivo de lenguaje WIDA")}
            </span>
            <div class="cs-badges">
              <span class="cs-badge cs-badge-klu">${I.T(klu.en, klu.es)}</span>
              <span class="cs-badge cs-badge-band">${unit.band}</span>
              <span class="cs-badge cs-badge-subj-${unit.subject}">${I.T(levelMeta.en, levelMeta.es)}</span>
            </div>
          </div>
          <p class="cs-objective-text">
            ${I.T(
              `Students will ${unit.klu.toLowerCase()} about "${unit.title.en}" using target connectors (${connectors.join(", ")}) and academic vocabulary (${targetWords.join(", ")}).`,
              `Los estudiantes podrán ${kluVerbEs} sobre "${unit.title.es}" usando conectores objetivo (${connectors.join(", ")}) y vocabulario académico (${targetWords.join(", ")}).`,
            )}
          </p>
          <div class="cs-objective-lists">
            <div>
              <span class="cs-objective-sub">${I.T("Target Connectors:", "Conectores objetivo:")}</span>
              <span class="cs-objective-chips">
                ${connectors.map((c) => html`<span class="cs-mark-chip cs-mark-discourse" lang="en">${c}</span>`)}
              </span>
            </div>
            <div>
              <span class="cs-objective-sub">${I.T("Academic Words:", "Palabras académicas:")}</span>
              <span class="cs-objective-chips">
                ${targetWords.map((w) => html`<span class="cs-mark-chip cs-mark-words" lang="en">${w}</span>`)}
              </span>
            </div>
          </div>
        </div>

        <div class="cs-teacher-actions">
          <button type="button" class="cs-btn cs-btn-primary" data-cs-copy-link>
            ${icon("copy")} ${I.T(`Copy ${levelMeta.en} Student Link`, `Copiar enlace (${levelMeta.es})`)}
          </button>
          <button type="button" class="cs-btn" data-cs-print>
            ${icon("print")} ${I.T("Print Clean Student Worksheet", "Imprimir hoja de trabajo limpia")}
          </button>
          <span class="cs-teacher-status" data-cs-copy-status role="status" aria-live="polite"></span>
        </div>
      </div>
    </details>

    <!-- Reading & Language Lens Panel -->
    <section class="cs-panel" aria-labelledby="csPassageHeading">
      <div class="cs-panel-head">
        <h2 id="csPassageHeading">${icon("reading")} ${I.T("Leveled Passage", "Texto nivelado")}</h2>
        <span class="cs-readtime">${levelData.readTime}</span>
      </div>

      <!-- Live 3-Level Switcher -->
      <div class="cs-switcher-block">
        <span class="cs-control-label">${I.T("Reading Version (switch anytime)", "Versión de lectura (cambia cuando quieras)")}</span>
        <div class="cs-level-switch" role="group" aria-label="${I.S("Choose reading version", "Elige la versión de lectura")}">
          ${LEVELS.map(
            (lvl) => html`<button
              type="button"
              class="cs-level-btn ${levelKey === lvl.id ? "is-active" : ""}"
              data-cs-level="${lvl.id}"
              aria-pressed="${levelKey === lvl.id}"
            >
              <strong>${I.T(lvl.en, lvl.es)}</strong>
              <span>${I.T(lvl.descEn, lvl.descEs)}</span>
            </button>`,
          )}
        </div>
      </div>

      <!-- Read-Aloud Controls -->
      <div class="cs-audio-bar" role="group" aria-label="${I.S("Read-aloud controls", "Controles de lectura en voz alta")}">
        <button type="button" class="cs-btn cs-btn-primary" data-cs-read="1.0">
          ${icon("play")} ${I.T("Listen 1.0×", "Escuchar 1.0×")}
        </button>
        <button type="button" class="cs-btn" data-cs-read="0.85">
          ${icon("volume")} ${I.T("Listen Slower 0.85×", "Más lento 0.85×")}
        </button>
        <button type="button" class="cs-btn cs-btn-ghost" data-cs-stop>
          ${icon("stop")} ${I.T("Stop", "Detener")}
        </button>
        ${
          I.mode !== "en"
            ? html`<button type="button" class="cs-btn cs-btn-es" data-cs-read-es>
                ${icon("language")} ${I.T("Spanish Summary", "Resumen en español")}
              </button>`
            : ""
        }
      </div>

      <!-- Student Accessibility & Reading Comfort Toolbar -->
      <div class="cs-comfort-bar">
        <span class="cs-control-label">${icon("text-size")} ${I.T("Reading Comfort", "Comodidad de lectura")}</span>
        <div class="cs-pills" role="group" aria-label="${I.S("Reading comfort controls", "Controles de comodidad de lectura")}">
          <button
            type="button"
            class="cs-pill cs-comfort-pill ${UI.lineFocus ? "is-active" : ""}"
            data-cs-line-focus
            aria-pressed="${UI.lineFocus}"
          >
            ${icon("list")} ${I.T("Line Focus", "Enfoque por oración")}
          </button>
          <button
            type="button"
            class="cs-pill cs-comfort-pill ${comfort.wide ? "is-active" : ""}"
            data-cs-comfort="wide"
            aria-pressed="${comfort.wide}"
          >
            ${icon("text-size")} ${I.T("Wide Spacing", "Texto amplio")}
          </button>
          <button
            type="button"
            class="cs-pill cs-comfort-pill ${comfort.contrast ? "is-active" : ""}"
            data-cs-comfort="contrast"
            aria-pressed="${comfort.contrast}"
          >
            ${icon("tools")} ${I.T("High Contrast", "Alto contraste")}
          </button>
        </div>
      </div>

      <!-- WIDA Language Lens Toggle -->
      <div class="cs-lens-bar">
        <span class="cs-control-label">${icon("search")} ${I.T("WIDA Language Lens", "Lente de Lenguaje WIDA")}</span>
        <div class="cs-pills" role="group" aria-label="${I.S("WIDA Language Lens", "Lente de Lenguaje WIDA")}">
          ${LENSES.map(
            (l) => html`<button
              type="button"
              class="cs-pill cs-lens-pill-${l.id} ${UI.lens === l.id ? "is-active" : ""}"
              data-cs-lens="${l.id}"
              aria-pressed="${UI.lens === l.id}"
            >
              ${I.T(l.en, l.es)}
            </button>`,
          )}
        </div>
      </div>

      ${
        UI.lineFocus
          ? html`<p class="cs-linefocus-hint" role="status">
              ${icon("volume")}
              ${I.T(
                "Line Focus is on: tap any sentence below to highlight and hear that sentence aloud.",
                "Enfoque por oración activado: toca cualquier oración abajo para resaltarla y escucharla.",
              )}
            </p>`
          : ""
      }

      <!-- Passage Text -->
      <article
        class="cs-passage ${comfort.wide ? "cs-comfort-wide" : ""} ${comfort.contrast ? "cs-comfort-contrast" : ""} ${UI.lineFocus ? "is-line-focus" : ""}"
        lang="en"
      >
        ${passageContentHTML(levelData, lensFeatures)}
      </article>

      ${
        UI.lens !== "off" && lensFeatures.length
          ? html`<div class="cs-lens-legend" role="status">
              <span class="cs-lens-legend-title">
                ${I.T("Spotted in this text:", "Encontrado en este texto:")}
              </span>
              <div class="cs-lens-chips">
                ${lensFeatures.map((f) => html`<span class="cs-mark-chip cs-mark-${UI.lens}" lang="en">${f}</span>`)}
              </div>
            </div>`
          : ""
      }

      ${
        I.mode !== "en"
          ? html`<p class="cs-es-summary" lang="es">
              <strong>Resumen en español:</strong> ${unit.summary.es}
            </p>`
          : ""
      }
    </section>

    <!-- Bespoke Visual Diagram -->
    <section class="cs-panel" aria-labelledby="csDiagramHeading">
      <h2 id="csDiagramHeading">${icon("worlds")} ${I.T("Visual Concept Diagram", "Diagrama visual del concepto")}</h2>
      <figure class="cs-diagram-frame">
        ${raw(renderDiagramSVG(unit.diagram, I.mode))}
        <figcaption class="cs-diagram-cap">${I.TO(unit.summary)}</figcaption>
      </figure>
    </section>

    <!-- Interactive Tap-to-Gloss Academic Vocabulary -->
    <section class="cs-panel" aria-labelledby="csVocabHeading">
      <div class="cs-panel-head">
        <h2 id="csVocabHeading">${icon("words")} ${I.T("Academic Vocabulary", "Vocabulario académico")}</h2>
        <span class="cs-fine">${I.T("Tap a word to hear it and open its meaning.", "Toca una palabra para escucharla y ver su significado.")}</span>
      </div>
      <div class="cs-vocab-grid">
        ${unit.vocab.map((v) => {
          const isOpen = UI.activeVocab === v.word;
          return html`<button
            type="button"
            class="cs-vocab-card ${isOpen ? "is-open" : ""}"
            data-cs-vocab="${v.word}"
            aria-expanded="${isOpen}"
          >
            <div class="cs-vocab-top">
              <span class="cs-vocab-word" lang="en">${v.word}</span>
              <span class="cs-vocab-audio" aria-hidden="true">${icon("volume")}</span>
            </div>
            <div class="cs-vocab-meta">
              <span class="cs-vocab-es" lang="es">${v.es}</span>
              ${v.cognate ? html`<span class="cs-cognate-badge">${I.T("Spanish Cognate", "Cognado")}</span>` : ""}
            </div>
          </button>`;
        })}
      </div>
      ${
        activeVocabObj
          ? html`<div class="cs-vocab-drawer" role="region" aria-live="polite">
              <div class="cs-vocab-drawer-head">
                <strong lang="en">${activeVocabObj.word}</strong>
                <span class="cs-vocab-drawer-es" lang="es">(${activeVocabObj.es})</span>
                ${activeVocabObj.cognate ? html`<span class="cs-cognate-badge">${I.T("Spanish Cognate", "Cognado")}</span>` : ""}
                <button type="button" class="cs-btn cs-btn-sm" data-cs-say-word="${activeVocabObj.word}">
                  ${icon("volume")} EN
                </button>
                <button type="button" class="cs-btn cs-btn-sm" data-cs-say-es="${activeVocabObj.es.split("/")[0].trim()}">
                  ${icon("volume")} ES
                </button>
              </div>
              <p class="cs-vocab-def">${I.TO(activeVocabObj.def)}</p>
              <p class="cs-vocab-ex">
                <em>${I.T("In context:", "En contexto:")}</em> <span lang="en">“${activeVocabObj.example}”</span>
              </p>
            </div>`
          : ""
      }
      <!-- Print-only clean Vocabulary Table -->
      <table class="cs-print-vocab-table">
        <thead>
          <tr>
            <th>${I.T("Academic Word", "Palabra académica")}</th>
            <th>Español</th>
            <th>${I.T("Meaning", "Significado")}</th>
          </tr>
        </thead>
        <tbody>
          ${unit.vocab.map(
            (v) => html`<tr>
              <td lang="en"><strong>${v.word}</strong></td>
              <td lang="es">${v.es}${v.cognate ? " ★" : ""}</td>
              <td>${I.TO(v.def)}</td>
            </tr>`,
          )}
        </tbody>
      </table>
    </section>

    <!-- 3-Question Comprehension & Evidence Check -->
    <section class="cs-panel" aria-labelledby="csQuizHeading">
      <div class="cs-panel-head">
        <h2 id="csQuizHeading">${icon("evidence")} ${I.T("Comprehension & Evidence Check", "Comprobación de comprensión y evidencia")}</h2>
        <span class="cs-quiz-tally" role="status">
          ${I.T(`${rightCount} of ${unit.questions.length} verified`, `${rightCount} de ${unit.questions.length} verificadas`)}
        </span>
      </div>
      <div class="cs-questions">
        ${unit.questions.map((q, qi) => {
          const picked = prog.answers[qi];
          const answered = typeof picked === "number";
          const isRight = answered && picked === q.answer;
          const fb = answered ? q.feedback[picked] : null;
          return html`<fieldset class="cs-question ${answered ? (isRight ? "is-right" : "is-miss") : ""}">
            <legend>
              <span class="cs-q-num">${qi + 1}.</span> ${I.TO(q.q)}
            </legend>
            <div class="cs-choices">
              ${q.choices.map(
                (choice, ci) => html`<label class="cs-choice ${picked === ci ? "is-picked" : ""} ${answered && isRight && ci === q.answer ? "is-correct" : ""}">
                  <input
                    type="radio"
                    name="cs-q-${unit.id}-${qi}"
                    value="${ci}"
                    data-cs-q="${qi}"
                    ${picked === ci ? "checked" : ""}
                  />
                  <span lang="en">${choice}</span>
                </label>`,
              )}
            </div>
            ${
              fb
                ? html`<p class="cs-feedback ${isRight ? "is-right" : "is-miss"}" role="status">
                    ${icon(isRight ? "check" : "bulb")}
                    <span>${I.TO(fb)}</span>
                  </p>`
                : ""
            }
          </fieldset>`;
        })}
      </div>
      ${
        rightCount === unit.questions.length
          ? html`<div class="cs-complete-banner" role="status">
              ${icon("star")}
              <span>
                ${I.T(
                  "All three evidence checks verified! Now put these language moves into your own words below.",
                  "¡Las tres comprobaciones de evidencia están verificadas! Ahora usa estos movimientos del lenguaje en tus propias palabras abajo.",
                )}
              </span>
            </div>`
          : ""
      }
    </section>

    <!-- Speaking & Writing Transfer Studio -->
    <section class="cs-panel" aria-labelledby="csTransferHeading">
      <div class="cs-panel-head">
        <h2 id="csTransferHeading">${icon("writing")} ${I.T("Speaking & Writing Transfer Studio", "Estudio de transferencia oral y escrita")}</h2>
        <span class="cs-badge cs-badge-band">
          ${I.T(levelMeta.en, levelMeta.es)}
        </span>
      </div>
      <p class="cs-transfer-prompt">${I.TO(unit.transfer.prompt)}</p>

      <div class="cs-frames-block">
        <p class="cs-control-label">
          ${I.T("Sentence Frames (tap to add to your response):", "Marcos de oración (toca para agregar a tu respuesta):")}
        </p>
        <div class="cs-frame-list">
          ${frames.map(
            (frame) => html`<button type="button" class="cs-frame-btn" data-cs-insert="${frame} ">
              <span class="cs-chip-plus" aria-hidden="true">+</span>
              <span lang="en">${frame}</span>
            </button>`,
          )}
        </div>
      </div>

      ${
        exampleFrame
          ? html`<div class="cs-oral-card ${prog.oralRehearsed ? "is-checked" : ""}">
              <div class="cs-oral-head">
                <span class="cs-oral-kicker">
                  ${icon("speaking")} ${I.T("Practice Saying It Aloud", "Practica decirlo en voz alta")}
                </span>
                <span class="cs-fine">
                  ${I.T("Say your answer out loud using this frame before or after writing.", "Di tu respuesta en voz alta usando este marco antes o después de escribir.")}
                </span>
              </div>
              <p class="cs-oral-frame" lang="en">${exampleFrame}</p>
              <div class="cs-oral-actions">
                <button type="button" class="cs-btn cs-btn-es" data-cs-hear-frame>
                  ${icon("volume")} ${I.T("Hear Example Frame", "Escuchar marco de ejemplo")}
                </button>
                <button
                  type="button"
                  class="cs-btn cs-oral-check ${prog.oralRehearsed ? "is-checked" : ""}"
                  data-cs-oral-toggle
                  aria-pressed="${prog.oralRehearsed}"
                >
                  ${prog.oralRehearsed ? icon("check") : raw('<span class="cs-oral-box" aria-hidden="true"></span>')}
                  ${I.T("I practiced saying my idea aloud", "Practiqué decir mi idea en voz alta")}
                </button>
              </div>
            </div>`
          : ""
      }

      <label class="cs-textarea-wrap">
        <span class="cs-control-label">${I.T("Your Response (write or rehearse aloud)", "Tu respuesta (escribe o practica en voz alta)")}</span>
        <textarea
          class="cs-textarea"
          rows="5"
          lang="en"
          data-cs-draft
          placeholder="${I.S("Write your response here, or tap a frame or word chip to start...", "Escribe tu respuesta aquí, o toca un marco o ficha de palabra para empezar...")}"
        >${prog.draft}</textarea>
      </label>

      <!-- Print-only lined writing space -->
      <div class="cs-print-lines" aria-hidden="true">
        <div class="cs-print-line"></div>
        <div class="cs-print-line"></div>
        <div class="cs-print-line"></div>
        <div class="cs-print-line"></div>
        <div class="cs-print-line"></div>
        <div class="cs-print-line"></div>
      </div>

      <div class="cs-transfer-actions">
        <button type="button" class="cs-btn cs-btn-primary" data-cs-speak-draft>
          ${icon("speaking")} ${I.T("Hear my response aloud", "Escuchar mi respuesta en voz alta")}
        </button>
        <button type="button" class="cs-btn cs-btn-ghost" data-cs-clear-draft>
          ${I.T("Clear draft", "Borrar borrador")}
        </button>
      </div>

      <div class="cs-selfcheck" data-cs-selfcheck>${selfCheckHTML(unit, prog.draft)}</div>
    </section>

    ${
      nextUnit
        ? html`<nav class="cs-unit-footer" aria-label="${I.S("Unit navigation", "Navegación de unidades")}">
            <a class="cs-back-link" href="${BASE}/content-studio">
              ${icon("arrow-left")} ${I.T("All 18 units", "Todas las 18 unidades")}
            </a>
            <a class="cs-next-link" href="${BASE}/content-studio/${nextUnit.id}" data-cs-next-unit>
              <span class="cs-next-meta">
                <span class="cs-next-kicker">${I.T("Next Unit", "Siguiente unidad")} · ${I.T(nextSub.en, nextSub.es)} (${nextUnit.band})</span>
                <strong class="cs-next-title">${I.TO(nextUnit.title)}</strong>
              </span>
              <span class="cs-next-arrow" aria-hidden="true">${icon("arrow-right")}</span>
            </a>
          </nav>`
        : ""
    }
  </div>`;
}

function currentUnit(ctx) {
  if (!DATA?.units) return null;
  const id = ctx.route?.id || ctx.route?.slug || "";
  if (!id) return null;
  return DATA.units.find((u) => u.id === id) || null;
}

function insertIntoDraft(unit, text) {
  const ta = document.querySelector("[data-cs-draft]");
  if (!ta) return;
  const start = ta.selectionStart ?? ta.value.length;
  const end = ta.selectionEnd ?? ta.value.length;
  const before = ta.value.slice(0, start);
  const after = ta.value.slice(end);
  const needsSpace = before.length > 0 && !/\s$/.test(before);
  const inserted = (needsSpace ? " " : "") + text;
  const nextVal = (before + inserted + after).slice(0, 3000);
  ta.value = nextVal;
  const cursor = Math.min(nextVal.length, before.length + inserted.length);
  ta.focus();
  ta.setSelectionRange?.(cursor, cursor);

  saveUnitProgress(unit.id, { draft: nextVal });
  const box = document.querySelector("[data-cs-selfcheck]");
  if (box) box.innerHTML = toHtml(selfCheckHTML(unit, nextVal));
}

export async function render(ctx) {
  I = i18nFor(ctx);
  setComponentsI18n(I);
  await ensureStylesheet("content-studio.css");
  const data = await loadData();
  let state = loadState();
  const unit = currentUnit(ctx);
  const hubTitle = I.S("Content-Area Studio", "Estudio por materias");

  if (unit) {
    if (UI.activeUnitId !== unit.id) {
      UI.activeUnitId = unit.id;
      UI.focusedSentence = -1;
      UI.activeVocab = "";
    }
    if (UI.activeVocab && !unit.vocab.some((v) => v.word === UI.activeVocab)) {
      UI.activeVocab = "";
    }
    // Honor ?level=support|steady|stretch when opening a teacher-shared tiered link
    const search = typeof location !== "undefined" ? location.search || "" : "";
    const queryKey = `${unit.id}:${search}`;
    if (search && UI.appliedQueryKey !== queryKey) {
      UI.appliedQueryKey = queryKey;
      const qLevel = new URLSearchParams(search).get("level")?.toLowerCase();
      if (["support", "steady", "stretch"].includes(qLevel)) {
        saveUnitProgress(unit.id, { level: qLevel });
        state = loadState();
      }
    }
  } else {
    UI.activeUnitId = "";
    UI.focusedSentence = -1;
  }

  return {
    title: unit ? I.S(unit.title.en, unit.title.es) : hubTitle,
    html: html`${crumbsHTML([
        [I.S("Home", "Inicio"), `${BASE}/`],
        [hubTitle, unit ? `${BASE}/content-studio` : null],
        ...(unit ? [[I.S(unit.title.en, unit.title.es), null]] : []),
      ])}
      ${unit ? unitHTML(unit, unitProgress(state, unit.id), state, data.units) : hubHTML(data.units, state)}`,
  };
}

export function onClick(event, ctx) {
  const btn = event.target?.closest?.("button");
  if (!btn || !DATA) return false;

  // Hub filters
  if (btn.hasAttribute("data-cs-filter-subject")) {
    UI.subject = btn.dataset.csFilterSubject;
    ctx.rerender();
    return true;
  }
  if (btn.hasAttribute("data-cs-filter-band")) {
    UI.band = btn.dataset.csFilterBand;
    ctx.rerender();
    return true;
  }
  if (btn.hasAttribute("data-cs-filter-klu")) {
    UI.klu = btn.dataset.csFilterKlu;
    ctx.rerender();
    return true;
  }
  if (btn.hasAttribute("data-cs-reset-filters")) {
    UI.subject = "all";
    UI.band = "all";
    UI.klu = "all";
    UI.search = "";
    ctx.rerender();
    return true;
  }

  const unit = currentUnit(ctx);
  if (!unit) return false;
  const state = loadState();
  const prog = unitProgress(state, unit.id);

  // Teacher Classroom Tools: Copy Tiered Student Link & Print Clean Worksheet
  if (btn.hasAttribute("data-cs-copy-link")) {
    const levelKey = prog.level;
    const levelMeta = LEVELS.find((l) => l.id === levelKey) || LEVELS[1];
    const origin = typeof location !== "undefined" ? location.origin : "";
    const url = `${origin}${BASE}/content-studio/${unit.id}?level=${levelKey}`;
    const statusEl = document.querySelector("[data-cs-copy-status]");
    const msg = I.S(
      `Copied ${levelMeta.en} link!`,
      `¡Enlace de ${levelMeta.es} copiado!`,
    );
    copyText(url).then((ok) => {
      if (statusEl) {
        statusEl.textContent = ok ? msg : url;
      }
      announce(msg);
    });
    return true;
  }
  if (btn.hasAttribute("data-cs-print")) {
    window.print?.();
    return true;
  }

  // Live 3-Level Switcher
  if (btn.hasAttribute("data-cs-level")) {
    const nextLevel = btn.dataset.csLevel;
    if (["support", "steady", "stretch"].includes(nextLevel) && nextLevel !== prog.level) {
      stopSpeech();
      UI.focusedSentence = -1;
      saveUnitProgress(unit.id, { level: nextLevel });
      const label = LEVELS.find((l) => l.id === nextLevel);
      announce(I.S(`Switched passage to ${label?.en || nextLevel}.`, `Texto cambiado a ${label?.es || nextLevel}.`));
      ctx.rerender();
    }
    return true;
  }

  // Reading Comfort Toolbar: Line Focus, Wide Spacing, High Contrast
  if (btn.hasAttribute("data-cs-line-focus")) {
    UI.lineFocus = !UI.lineFocus;
    UI.focusedSentence = -1;
    if (!UI.lineFocus) stopSpeech();
    announce(
      UI.lineFocus
        ? I.S("Line Focus on. Tap any sentence to highlight and hear it.", "Enfoque por oración activado.")
        : I.S("Line Focus off.", "Enfoque por oración desactivado."),
    );
    ctx.rerender();
    return true;
  }
  if (btn.hasAttribute("data-cs-sentence")) {
    const idx = Number(btn.dataset.csSentence);
    const levelData = unit.levels[prog.level] || unit.levels.steady;
    const sentences = splitSentences(levelData.text);
    const sentence = sentences[idx];
    if (sentence) {
      UI.focusedSentence = idx;
      document.querySelectorAll("[data-cs-sentence]").forEach((el) => {
        const active = Number(el.dataset.csSentence) === idx;
        el.classList.toggle("is-focused-sentence", active);
        el.setAttribute("aria-pressed", String(active));
      });
      speak(sentence, { rate: UI.rate });
    }
    return true;
  }
  if (btn.hasAttribute("data-cs-comfort")) {
    const mode = btn.dataset.csComfort;
    if (mode === "wide" || mode === "contrast") {
      const nextVal = !state.comfort?.[mode];
      saveComfort({ [mode]: nextVal });
      announce(
        mode === "wide"
          ? nextVal
            ? I.S("Wide spacing and larger text enabled.", "Texto amplio activado.")
            : I.S("Standard spacing restored.", "Espaciado estándar restaurado.")
          : nextVal
            ? I.S("High contrast passage enabled.", "Alto contraste activado.")
            : I.S("Standard contrast restored.", "Contraste estándar restaurado."),
      );
      ctx.rerender();
    }
    return true;
  }

  // WIDA Language Lens toggle
  if (btn.hasAttribute("data-cs-lens")) {
    UI.lens = btn.dataset.csLens;
    ctx.rerender();
    return true;
  }

  // Read-aloud controls
  if (btn.hasAttribute("data-cs-read")) {
    const rate = Number(btn.dataset.csRead) || 1.0;
    UI.rate = rate;
    const text = (unit.levels[prog.level] || unit.levels.steady).text;
    speak(text, { rate });
    return true;
  }
  if (btn.hasAttribute("data-cs-read-es")) {
    speakSpanish(unit.summary.es);
    return true;
  }
  if (btn.hasAttribute("data-cs-stop")) {
    stopSpeech();
    return true;
  }

  // Tap-to-gloss vocabulary card
  if (btn.hasAttribute("data-cs-vocab")) {
    const word = btn.dataset.csVocab;
    UI.activeVocab = UI.activeVocab === word ? "" : word;
    if (UI.activeVocab) speak(word, { rate: 0.9 });
    ctx.rerender();
    return true;
  }
  if (btn.hasAttribute("data-cs-say-word")) {
    speak(btn.dataset.csSayWord, { rate: 0.9 });
    return true;
  }
  if (btn.hasAttribute("data-cs-say-es")) {
    speakSpanish(btn.dataset.csSayEs);
    return true;
  }

  // Oral Rehearsal Check inside Transfer Studio
  if (btn.hasAttribute("data-cs-hear-frame")) {
    const frames = unit.transfer.frames?.[prog.level] || unit.transfer.frames?.steady || [];
    const example = frames[0] || "";
    if (example) {
      const spoken = example.replace(/_+/g, " ... ");
      speak(spoken, { rate: 0.9 });
    }
    return true;
  }
  if (btn.hasAttribute("data-cs-oral-toggle")) {
    const nextOral = !prog.oralRehearsed;
    saveUnitProgress(unit.id, { oralRehearsed: nextOral });
    announce(
      nextOral
        ? I.S("Marked oral rehearsal complete.", "Práctica en voz alta marcada como completa.")
        : I.S("Unchecked oral rehearsal.", "Práctica en voz alta desmarcada."),
    );
    ctx.rerender();
    return true;
  }

  // Insert frame or word chip into Transfer Studio textarea
  if (btn.hasAttribute("data-cs-insert")) {
    insertIntoDraft(unit, btn.dataset.csInsert);
    return true;
  }
  if (btn.hasAttribute("data-cs-speak-draft")) {
    const draft = document.querySelector("[data-cs-draft]")?.value?.trim() || prog.draft.trim();
    if (!draft) {
      announce(I.S("Write a sentence first to hear it aloud.", "Escribe primero una oración para escucharla."));
    } else {
      speak(draft, { rate: 0.95 });
    }
    return true;
  }
  if (btn.hasAttribute("data-cs-clear-draft")) {
    saveUnitProgress(unit.id, { draft: "" });
    ctx.rerender();
    return true;
  }

  return false;
}

export function onChange(event, ctx) {
  const input = event.target;
  if (!input?.matches?.("[data-cs-q]") || !DATA) return;
  const unit = currentUnit(ctx);
  if (!unit) return;

  const qi = Number(input.dataset.csQ);
  const ci = Number(input.value);
  const state = loadState();
  const prog = unitProgress(state, unit.id);
  const nextAnswers = { ...prog.answers, [qi]: ci };
  const allRight = unit.questions.every((q, idx) => nextAnswers[idx] === q.answer);
  const wasCompleted = prog.completed;

  saveUnitProgress(unit.id, { answers: nextAnswers, completed: wasCompleted || allRight });

  if (allRight && !wasCompleted) {
    award(ctx, `content-studio:${unit.id}`, 8, "Content-Area Studio");
  }
  ctx.rerender();
}

export function onInput(event, ctx) {
  const target = event.target;
  if (!target || !DATA) return;

  // Instant search on the 18-unit hub without disrupting input focus
  if (target.matches?.("[data-cs-search]")) {
    UI.search = target.value;
    const box = document.querySelector("[data-cs-hub-results]");
    if (box) box.innerHTML = toHtml(hubResultsHTML(DATA.units, loadState()));
    return;
  }

  if (!target.matches?.("[data-cs-draft]")) return;
  const unit = currentUnit(ctx);
  if (!unit) return;

  const draft = target.value.slice(0, 3000);
  saveUnitProgress(unit.id, { draft });

  // Live-update Language Moves self-check in place without disrupting textarea cursor
  const box = document.querySelector("[data-cs-selfcheck]");
  if (box) box.innerHTML = toHtml(selfCheckHTML(unit, draft));
}
