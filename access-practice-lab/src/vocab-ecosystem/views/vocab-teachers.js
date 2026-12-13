// Classroom Teacher Vocabulary Program (/vocabulary-classroom).
//
// K–8 academic vocabulary by grade band, subject and purpose; the five-day
// routine; a custom set builder that saves on this device; printable word
// cards; and a whiteboard projection mode. Student practice links to the
// Reading Studio and My Living Dictionary rather than duplicating them.
import { crumbsHTML } from "../../components.js";
import { i18nFor } from "../../i18n.js";
import { BASE, announce, ensureStylesheet, esc, raw, toHtml } from "../../util.js";
import { BANDS, TEACHER_SUBJECTS, WIDA_USES, frameFor, frameForBand } from "../model.js";
import { loadBank, loadTeacherPrograms } from "../data.js";
import { deleteSet, listSets, saveSet } from "../store.js";
import { openVocabCard } from "../ui.js";

const TABS = [
  ["scope", "Scope & sequence"],
  ["routine", "Five-day routine"],
  ["builder", "Set builder"],
  ["print", "Print & project"],
];

const state = {
  tab: "scope",
  band: "All",
  subject: "All",
  tier: "All",
  q: "",
  routineDay: 1,
  title: "",
  setBand: "4-5",
  setSubject: "Science",
  setWida: "Explain",
  setNotes: "",
  setCode: "",
  picked: [],
  message: "",
  project: null,
};

let rootEl = null;
let I = null;
let bank = [];
let programs = { FIVE_DAY_ROUTINE: [] };
let savedSets = [];

const T = (en, es) => I?.S(en, es) || en;
const safe = (v) => esc(v == null ? "" : v);

function filtered() {
  const q = state.q.trim().toLowerCase();
  return bank.filter((item) => {
    if (state.band !== "All" && !item.gradeBands.includes(state.band)) return false;
    if (state.subject !== "All" && item.subject !== state.subject) return false;
    if (state.tier !== "All" && item.tier !== state.tier) return false;
    if (q && !`${item.word} ${item.simpleDefinition} ${item.spanishTranslation}`.toLowerCase().includes(q)) return false;
    return true;
  });
}

const setWords = (set) => set.wordIds.map((id) => bank.find((item) => item.id === id)).filter(Boolean);

function shell(ctx) {
  return `${toHtml(crumbsHTML([
    [T("Lab", "Laboratorio"), `${BASE}/?grades=${ctx.band}`],
    [T("Classroom Teacher Vocabulary", "Vocabulario para maestros"), null],
  ]))}
  <div class="vx-page">
    <header class="vx-hero">
      <div>
        <p class="vx-kicker">🍎 ${T("Classroom teacher program", "Programa para maestros")}</p>
        <h1 tabindex="-1">${T("Vocabulary that teaches itself", "Vocabulario que se enseña solo")}</h1>
        <p class="vx-lede">${T(
          "Plan a week around Tier 2 and Tier 3 words, build a set for your class, print the cards, and project them on the whiteboard. Everything works without setup.",
          "Planea una semana con palabras de Nivel 2 y 3, crea un conjunto para tu clase, imprime las tarjetas y proyéctalas. Todo funciona sin configuración.",
        )}</p>
        <div class="vx-hero-actions">
          <a class="vx-btn" href="${BASE}/reading-studio">📚 ${T("Student reading practice", "Práctica de lectura")}</a>
          <a class="vx-btn secondary" href="${BASE}/vocabulary-esol">🌍 ${T("ESOL program", "Programa ESOL")}</a>
        </div>
      </div>
      <img src="${BASE}/pictures/vocab-ecosystem/hero_language_studio.jpg" alt="${T("A bright classroom word wall and reading corner", "Un rincón de lectura y pared de palabras en un salón luminoso")}" width="900" height="675" loading="lazy" />
    </header>

    <nav class="vx-tabs" role="tablist" aria-label="${T("Program sections", "Secciones del programa")}">
      ${TABS.map(([key, label]) => `<button type="button" class="vx-tab" role="tab" aria-selected="${state.tab === key}" data-act="tab" data-tab="${key}">${label}</button>`).join("")}
    </nav>
    <p class="vx-note" role="status" id="vxMessage">${safe(state.message)}</p>
    <div id="vxMain"></div>
  </div>`;
}

function scopePanel() {
  const rows = filtered();
  const groups = new Map();
  for (const item of rows) {
    const key = `${item.gradeBands[item.gradeBands.length - 1] || "6-8"} · ${item.subject}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }
  return `<section class="vx-section">
    <div class="vx-section-head"><h2>${T("K–8 scope and sequence", "Secuencia K–8")}</h2><p class="vx-note">${rows.length} ${T("words in view", "palabras a la vista")}</p></div>
    <div class="vx-row">
      <label class="vx-field"><span>${T("Grade band", "Banda de grado")}</span><select data-field="band">${["All", ...BANDS].map((b) => `<option ${state.band === b ? "selected" : ""}>${b}</option>`).join("")}</select></label>
      <label class="vx-field"><span>${T("Subject", "Materia")}</span><select data-field="subject">${["All", ...TEACHER_SUBJECTS].map((s) => `<option ${state.subject === s ? "selected" : ""}>${s}</option>`).join("")}</select></label>
      <label class="vx-field"><span>${T("Tier", "Nivel")}</span><select data-field="tier">${["All", "Tier 1", "Tier 2", "Tier 3"].map((s) => `<option ${state.tier === s ? "selected" : ""}>${s}</option>`).join("")}</select></label>
      <label class="vx-field"><span>${T("Search", "Buscar")}</span><input type="search" data-field="q" value="${safe(state.q)}" /></label>
    </div>
    ${
      rows.length
        ? [...groups.entries()]
            .map(
              ([group, items]) => `<h3 style="margin-top:1.2rem">${safe(group)}</h3>
              <div class="vx-words">${items.map(wordCard).join("")}</div>`,
            )
            .join("")
        : `<div class="vx-empty"><p>${T("No words match these filters.", "Ninguna palabra coincide con estos filtros.")}</p></div>`
    }
  </section>`;
}

function wordCard(item) {
  const saved = listSets().some((set) => set.wordIds.includes(item.id));
  return `<article class="vx-card">
    <div class="vx-word-top"><strong>${safe(item.word)}</strong><span class="vx-tier">${safe(item.tier)}</span></div>
    <p class="vx-def">${safe(item.simpleDefinition)}</p>
    <p class="vx-note">${safe(item.subject)} · ${safe(item.gradeBands.join(", "))} · ${safe(item.widaUse)}</p>
    <div class="vx-hero-actions">
      <button type="button" class="vx-btn secondary" data-act="pick" data-id="${safe(item.id)}">${saved || state.picked.includes(item.id) ? "✓ " : "＋ "}${T("Set", "Conjunto")}</button>
      <button type="button" class="vx-btn quiet" data-act="card" data-id="${safe(item.id)}">${T("Open card", "Abrir ficha")}</button>
    </div>
  </article>`;
}

function routinePanel() {
  const days = programs.FIVE_DAY_ROUTINE || [];
  const day = days.find((row) => row.day === state.routineDay) || days[0];
  if (!day) return `<div class="vx-empty"><p>${T("The routine is loading.", "La rutina se está cargando.")}</p></div>`;
  return `<section class="vx-section">
    <h2>${T("Five-day vocabulary routine", "Rutina de vocabulario de cinco días")}</h2>
    <p class="vx-lede">${T(
      "Ten focused minutes a day: see it, use it, say it, take it apart, write it.",
      "Diez minutos al día: verla, usarla, decirla, descomponerla, escribirla.",
    )}</p>
    <div class="vx-chips">${days.map((row) => `<button type="button" class="vx-chip" aria-pressed="${day.day === row.day}" data-act="day" data-day="${row.day}">${T("Day", "Día")} ${row.day}</button>`).join("")}</div>
    <article class="vx-card">
      <h3>${safe(day.title)}</h3>
      <p class="vx-note">${safe(day.duration)} · ${safe(day.goal)}</p>
      <ol>${(day.steps || []).map((step) => `<li>${safe(step)}</li>`).join("")}</ol>
      <p class="vx-check"><strong>${T("Look for", "Busca")}:</strong> ${safe(day.check)}</p>
    </article>
    <article class="vx-card">
      <h3>${T("Writing Revolution sentence-level moves", "Movimientos de oración de Writing Revolution")}</h3>
      <ul>
        <li><strong>Because / But / So:</strong> ${T("Students complete a sentence about a target word with one connector.", "Los estudiantes completan una oración sobre una palabra con un conector.")}</li>
        <li><strong>Appositive:</strong> ${T("“The word, a …, helps us …” gives a word a short defining phrase.", "“La palabra, un …, nos ayuda a …” da a la palabra una frase que la define.")}</li>
        <li><strong>Sentence expansion:</strong> ${T("Start with a kernel sentence and add where, when, why, or how.", "Empieza con una oración base y agrega dónde, cuándo, por qué o cómo.")}</li>
      </ul>
    </article>
    <article class="vx-card">
      <h3>${T("Check for understanding, then another attempt", "Comprobar la comprensión y volver a intentarlo")}</h3>
      <p>${T("Use three quick prompts with a target word: say the meaning, choose an example, use it in a frame. If the answer is not yet, show the card, name the missing idea, and ask again.", "Usa tres preguntas rápidas: decir el significado, elegir un ejemplo y usarla en una oración. Si aún no, muestra la ficha, nombra la idea que falta y pregunta otra vez.")}</p>
      <button type="button" class="vx-btn" data-act="quickcheck">${T("Open a quick check", "Abrir una comprobación rápida")}</button>
    </article>
  </section>`;
}

function builderPanel() {
  const picked = state.picked.map((id) => bank.find((item) => item.id === id)).filter(Boolean);
  return `<section class="vx-section">
    <h2>${T("Build a vocabulary set", "Crear un conjunto de vocabulario")}</h2>
    <div class="vx-row">
      <label class="vx-field"><span>${T("Title", "Título")}</span><input data-field="title" value="${safe(state.title)}" maxlength="80" placeholder="${T("Pond ecosystems, Week 3", "Ecosistemas, semana 3")}" /></label>
      <label class="vx-field"><span>${T("Grade band", "Banda")}</span><select data-field="setBand">${BANDS.map((b) => `<option ${state.setBand === b ? "selected" : ""}>${b}</option>`).join("")}</select></label>
      <label class="vx-field"><span>${T("Subject", "Materia")}</span><select data-field="setSubject">${TEACHER_SUBJECTS.map((s) => `<option ${state.setSubject === s ? "selected" : ""}>${s}</option>`).join("")}</select></label>
      <label class="vx-field"><span>${T("Key language use", "Uso del lenguaje")}</span><select data-field="setWida">${WIDA_USES.map((s) => `<option ${state.setWida === s ? "selected" : ""}>${s}</option>`).join("")}</select></label>
      <label class="vx-field"><span>${T("Class code (optional)", "Código de clase (opcional)")}</span><input data-field="setCode" value="${safe(state.setCode)}" maxlength="20" /></label>
    </div>
    <label class="vx-field"><span>${T("Notes for students", "Notas para estudiantes")}</span><textarea data-field="setNotes" maxlength="600">${safe(state.setNotes)}</textarea></label>
    <p class="vx-note">${T("Pick up to 24 words below. The set saves on this device and can be printed.", "Elige hasta 24 palabras. El conjunto se guarda en este dispositivo y se puede imprimir.")}</p>
    <div class="vx-words">
      ${filtered().map((item) => `<button type="button" class="vx-word" aria-pressed="${state.picked.includes(item.id)}" data-act="pick" data-id="${safe(item.id)}">
        <span class="vx-word-top"><strong>${safe(item.word)}</strong><span class="vx-tier">${safe(item.tier)}</span></span>
        <span class="vx-def">${safe(item.simpleDefinition)}</span>
        <small>${safe(item.subject)}</small>
      </button>`).join("")}
    </div>
    <div class="vx-card">
      <h3>${T("Selected", "Seleccionadas")} (${picked.length}/24)</h3>
      <p>${picked.map((item) => safe(item.word)).join(" · ") || T("No words selected yet.", "Aún no hay palabras.")}</p>
      <div class="vx-hero-actions">
        <button type="button" class="vx-btn" data-act="save-set" ${picked.length ? "" : "disabled"}>${T("Save set", "Guardar conjunto")}</button>
        <button type="button" class="vx-btn secondary" data-act="print-set" ${picked.length ? "" : "disabled"}>🖨 ${T("Print cards", "Imprimir tarjetas")}</button>
        <button type="button" class="vx-btn quiet" data-act="clear-picks">${T("Clear", "Limpiar")}</button>
      </div>
    </div>
    <h3>${T("Saved sets on this device", "Conjuntos guardados en este dispositivo")}</h3>
    ${
      savedSets.length
        ? `<div class="vx-list">${savedSets
            .map(
              (set) => `<article class="vx-entry">
                <div class="vx-section-head"><strong>${safe(set.title)}</strong><span class="vx-badge">${safe(set.hub)}</span></div>
                <p class="vx-note">${safe(set.gradeBand)} · ${safe(set.subject)} · ${set.wordIds.length} ${T(set.wordIds.length === 1 ? "word" : "words", set.wordIds.length === 1 ? "palabra" : "palabras")}${set.classCode ? ` · ${safe(set.classCode)}` : ""}</p>
                <div class="vx-hero-actions">
                  <button type="button" class="vx-btn secondary" data-act="load-set" data-id="${safe(set.id)}">${T("Open", "Abrir")}</button>
                  <button type="button" class="vx-btn secondary" data-act="print-set-id" data-id="${safe(set.id)}">🖨 ${T("Print", "Imprimir")}</button>
                  <button type="button" class="vx-btn danger" data-act="delete-set" data-id="${safe(set.id)}">${T("Delete", "Borrar")}</button>
                </div>
              </article>`,
            )
            .join("")}</div>`
        : `<p class="vx-note">${T("No saved sets yet.", "Aún no hay conjuntos guardados.")}</p>`
    }
  </section>`;
}

function printPanel() {
  return `<section class="vx-section">
    <h2>${T("Print and project", "Imprimir y proyectar")}</h2>
    <p class="vx-lede">${T(
      "Print word cards for the wall or project them one at a time. Each card shows the word, a plain definition, an example, word parts, a Spanish bridge, and three WIDA frames.",
      "Imprime tarjetas para la pared o proyéctalas una por una. Cada tarjeta muestra la palabra, una definición sencilla, un ejemplo, sus partes, un puente al español y tres oraciones WIDA.",
    )}</p>
    <div class="vx-row">
      <label class="vx-field"><span>${T("Grade band", "Banda")}</span><select data-field="band">${["All", ...BANDS].map((b) => `<option ${state.band === b ? "selected" : ""}>${b}</option>`).join("")}</select></label>
      <label class="vx-field"><span>${T("Subject", "Materia")}</span><select data-field="subject">${["All", ...TEACHER_SUBJECTS].map((s) => `<option ${state.subject === s ? "selected" : ""}>${s}</option>`).join("")}</select></label>
    </div>
    <div class="vx-hero-actions">
      <button type="button" class="vx-btn" data-act="print-filtered">🖨 ${T("Print these cards", "Imprimir estas tarjetas")}</button>
      <button type="button" class="vx-btn secondary" data-act="project-filtered">📽 ${T("Project on the whiteboard", "Proyectar en la pizarra")}</button>
    </div>
    <div class="vx-words" id="vxPrintCards">
      ${filtered().map((item) => `<article class="vx-card">
        <h3>${safe(item.word)}</h3>
        <p class="vx-note">${safe(item.syllables)} · ${safe(item.partOfSpeech)} · ${safe(item.tier)}</p>
        <p>${safe(item.simpleDefinition)}</p>
        <p><em>${safe(item.exampleSentence)}</em></p>
        ${item.morphology ? `<p class="vx-note">${safe([item.morphology.prefix, item.morphology.root, item.morphology.suffix].filter(Boolean).join(" + "))}</p>` : ""}
        ${item.spanishTranslation ? `<p class="vx-note">Español: ${safe(item.spanishTranslation)}${item.isCognate ? " · cognate" : ""}</p>` : ""}
        ${profileFrames(item)}
      </article>`).join("")}
    </div>
  </section>`;
}

function profileFrames(item) {
  return `<ul class="vx-note">
    <li><strong>1–2:</strong> ${safe(frameFor(item, "enteringEmerging"))}</li>
    <li><strong>3–4:</strong> ${safe(frameFor(item, "developingExpanding"))}</li>
    <li><strong>5–6:</strong> ${safe(frameFor(item, "bridgingReaching"))}</li>
  </ul>`;
}

function paint() {
  if (!rootEl) return;
  const main = rootEl.querySelector("#vxMain");
  if (!main) return;
  main.innerHTML =
    state.tab === "scope"
      ? scopePanel()
      : state.tab === "routine"
        ? routinePanel()
        : state.tab === "builder"
          ? builderPanel()
          : printPanel();
  rootEl.querySelectorAll("[role='tab']").forEach((tab) => tab.setAttribute("aria-selected", String(tab.dataset.tab === state.tab)));
  const msg = rootEl.querySelector("#vxMessage");
  if (msg) msg.textContent = state.message;
}

function setMessage(text) {
  state.message = text;
  const msg = rootEl?.querySelector("#vxMessage");
  if (msg) msg.textContent = text;
  announce(text);
}

function onClick(event) {
  const el = event.target.closest("[data-act]");
  if (!el) return;
  const act = el.dataset.act;
  if (act === "tab") {
    state.tab = el.dataset.tab;
    paint();
    return;
  }
  if (act === "day") {
    state.routineDay = Number(el.dataset.day);
    paint();
    return;
  }
  if (act === "pick") {
    const id = el.dataset.id;
    state.picked = state.picked.includes(id) ? state.picked.filter((x) => x !== id) : state.picked.length < 24 ? [...state.picked, id] : state.picked;
    if (state.tab === "builder") paint();
    else setMessage(`${state.picked.length} selected for a set.`);
    return;
  }
  if (act === "clear-picks") {
    state.picked = [];
    paint();
    return;
  }
  if (act === "card") {
    const item = bank.find((row) => row.id === el.dataset.id);
    if (item) openVocabCard(item, { sourceLabel: "Classroom Teacher Vocabulary", opener: el, band: state.setBand });
    return;
  }
  if (act === "save-set") {
    if (!state.title.trim()) {
      setMessage("Give the set a title first.");
      return;
    }
    saveSet({
      title: state.title,
      hub: "classroom",
      gradeBand: state.setBand,
      subject: state.setSubject === "WIDA ACCESS" || state.setSubject === "Newcomer" ? "ELA" : state.setSubject,
      widaFocus: state.setWida,
      wordIds: state.picked,
      customNotes: state.setNotes,
      classCode: state.setCode,
    });
    savedSets = listSets();
    setMessage(`Saved “${state.title}”.`);
    paint();
    return;
  }
  if (act === "load-set") {
    const set = listSets().find((row) => row.id === el.dataset.id);
    if (!set) return;
    state.picked = set.wordIds.slice();
    state.title = set.title;
    state.setBand = BANDS.includes(set.gradeBand) ? set.gradeBand : "4-5";
    state.setSubject = TEACHER_SUBJECTS.includes(set.subject) ? set.subject : "Science";
    state.setWida = set.widaFocus || "Explain";
    state.setNotes = set.customNotes || "";
    state.setCode = set.classCode || "";
    state.tab = "builder";
    paint();
    return;
  }
  if (act === "delete-set") {
    deleteSet(el.dataset.id);
    savedSets = listSets();
    setMessage("Set deleted.");
    paint();
    return;
  }
  if (act === "print-filtered" || act === "print-set" || act === "print-set-id") {
    const words =
      act === "print-filtered"
        ? filtered()
        : act === "print-set"
          ? state.picked.map((id) => bank.find((item) => item.id === id)).filter(Boolean)
          : setWords(listSets().find((row) => row.id === el.dataset.id) || { wordIds: [] });
    printCards(words);
    return;
  }
  if (act === "project-filtered") {
    const words = filtered();
    if (words.length) openProjection(words);
    return;
  }
  if (act === "quickcheck") {
    const item = filtered()[0];
    if (item) openVocabCard(item, { sourceLabel: "Quick check", opener: el, band: state.setBand });
    return;
  }
}

function printCards(words) {
  if (!words.length) return;
  const win = window.open("", "_blank");
  if (!win) {
    setMessage("Allow pop-ups to print the cards.");
    return;
  }
  win.document.write(`<!doctype html><html lang="en"><head><meta charset="utf-8" /><title>Vocabulary cards</title>
    <style>
      body{font-family:system-ui,sans-serif;margin:1.2rem;color:#0f172a}
      h1{font-size:1.4rem}
      .card{border:1px solid #94a3b8;border-radius:10px;padding:12px;margin:0 0 12px;break-inside:avoid}
      h2{margin:0 0 4px;font-size:1.3rem}
      .meta{color:#475569;font-size:.85rem;margin:0 0 6px}
      .frame{font-size:.85rem;color:#334155}
    </style></head><body><h1>Vocabulary cards</h1>${words
      .map(
        (item) => `<article class="card"><h2>${safe(item.word)}</h2>
        <p class="meta">${safe(item.syllables)} · ${safe(item.partOfSpeech)} · ${safe(item.tier)} · ${safe(item.subject)}</p>
        <p>${safe(item.simpleDefinition)}</p><p><em>${safe(item.exampleSentence)}</em></p>
        ${item.spanishTranslation ? `<p class="meta">Español: ${safe(item.spanishTranslation)}${item.isCognate ? " · cognate" : ""}</p>` : ""}
        <p class="frame">1–2: ${safe(frameFor(item, "enteringEmerging"))}</p>
        <p class="frame">3–4: ${safe(frameFor(item, "developingExpanding"))}</p>
        <p class="frame">5–6: ${safe(frameFor(item, "bridgingReaching"))}</p></article>`,
      )
      .join("")}</body></html>`);
  win.document.close();
  win.focus();
  win.print();
}

function openProjection(words) {
  closeProjection();
  let index = 0;
  const overlay = document.createElement("div");
  overlay.className = "vx-projection";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", "Word wall projection");
  const paintProjection = () => {
    const item = words[index];
    overlay.innerHTML = `<div class="vx-proj-top"><strong>Word wall · ${index + 1} / ${words.length}</strong>
        <button type="button" class="vx-btn secondary" data-proj-close>Close</button></div>
      <div class="vx-proj-body">
        <p class="vx-meta" style="color:#a7f3d0">${safe(item.syllables)} · ${safe(item.partOfSpeech)} · ${safe(item.tier)}</p>
        <p class="vx-proj-word">${safe(item.word)}</p>
        <p class="vx-proj-def">${safe(item.simpleDefinition)}</p>
        <p class="vx-proj-def" style="font-size:1rem;color:#a7f3d0">${safe(frameForBand(item, state.setBand))}</p>
      </div>
      <div class="vx-proj-foot">
        <button type="button" class="vx-btn" data-proj-prev>← Previous</button>
        <button type="button" class="vx-btn" data-proj-next>Next →</button>
      </div>`;
    overlay.querySelector("[data-proj-close]").onclick = closeProjection;
    overlay.querySelector("[data-proj-prev]").onclick = () => {
      index = (index - 1 + words.length) % words.length;
      paintProjection();
    };
    overlay.querySelector("[data-proj-next]").onclick = () => {
      index = (index + 1) % words.length;
      paintProjection();
    };
  };
  paintProjection();
  overlay.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeProjection();
    if (event.key === "ArrowRight") {
      index = (index + 1) % words.length;
      paintProjection();
    }
    if (event.key === "ArrowLeft") {
      index = (index - 1 + words.length) % words.length;
      paintProjection();
    }
  });
  document.body.append(overlay);
  overlay.querySelector("[data-proj-next]")?.focus();
}

function closeProjection() {
  document.querySelector(".vx-projection")?.remove();
}

function onInput(event) {
  const field = event.target.dataset.field;
  if (!field) return;
  state[field] = event.target.value;
  if (["band", "subject", "tier", "q"].includes(field)) paint();
}

export async function render(ctx) {
  I = i18nFor(ctx);
  void ensureStylesheet("vocab-ecosystem.css");
  bank = await loadBank();
  programs = await loadTeacherPrograms();
  savedSets = listSets();
  state.tab = "scope";
  state.message = "";
  return {
    title: `Classroom Teacher Vocabulary · ${ctx.band}`,
    html: raw(shell(ctx)),
  };
}

export function mount(root) {
  rootEl = root;
  paint();
  root.addEventListener("click", onClick);
  root.addEventListener("input", onInput);
}

export function unmount() {
  closeProjection();
  rootEl = null;
}
