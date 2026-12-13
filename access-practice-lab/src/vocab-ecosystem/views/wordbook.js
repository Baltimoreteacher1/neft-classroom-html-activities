// My Living Dictionary (/wordbook).
//
// One student-owned wordbook for the whole site. Words arrive from any
// vocabulary popup, from a teacher's word set, or from the student's own typing.
// Everything stays on this device under accessPracticeLab:v1:living-dictionary;
// no account, no second code, no upload. Cloud sync is not enabled because no
// approved student-data sync exists (store.js SYNC_ENABLED = false).
import { crumbsHTML } from "../../components.js";
import { i18nFor } from "../../i18n.js";
import { BASE, announce, ensureStylesheet, esc, raw, toHtml, storage } from "../../util.js";
import {
  BANDS,
  MASTERY,
  REVIEW_STEPS,
  SUBJECTS,
  cloze,
  dueEntries,
  exportBook,
  filterEntries,
  importBook,
  matchRound,
  shuffled,
} from "../model.js";
import { loadBank } from "../data.js";
import { say, saySlow } from "../speech.js";
import {
  deleteEntry,
  listEntries,
  mergeImported,
  readState,
  review,
  saveManual,
  updateEntry,
} from "../store.js";
import { openVocabCard } from "../ui.js";

const MODES = [
  ["flashcards", "Flashcards", "See the word, say the meaning."],
  ["match", "Match", "Pair four words with their meanings."],
  ["listen", "Listening", "Hear a word, then choose it."],
  ["speak", "Speaking", "Say the word in a sentence frame."],
  ["read", "Reading", "Fill the blank in a sentence."],
  ["write", "Writing", "Write your own sentence."],
  ["review", "Spaced review", "Return to words on their due day."],
];

const state = {
  tab: "words",
  q: "",
  subject: "All",
  mastery: "All",
  band: "All",
  source: "All",
  message: "",
  editing: "",
  mode: "",
  card: 0,
  revealed: false,
  match: null,
  pick: null,
  matched: [],
  listen: null,
  read: null,
  write: null,
  speak: null,
  review: null,
  feedback: "",
};

let rootEl = null;
let I = null;

const defaults = () => ({
  tab: "words",
  q: "",
  subject: "All",
  mastery: "All",
  band: "All",
  source: "All",
  message: "",
  editing: "",
  mode: "",
  card: 0,
  revealed: false,
  match: null,
  pick: null,
  matched: [],
  listen: null,
  read: null,
  write: null,
  speak: null,
  review: null,
  feedback: "",
});

const T = (en, es) => I?.S(en, es) || en;
const safe = (value) => esc(value == null ? "" : value);
const pct = (n, d) => (d ? Math.round((n / d) * 100) : 0);

function entriesForList() {
  return filterEntries(listEntries(), {
    q: state.q,
    subject: state.subject,
    mastery: state.mastery,
    band: state.band,
    source: state.source,
  });
}

function sources() {
  return [...new Set(listEntries().map((entry) => entry.source).filter(Boolean))].sort();
}

function shell(ctx) {
  return `${toHtml(crumbsHTML([
    [T("Lab", "Laboratorio"), `${BASE}/?grades=${ctx.band}`],
    [T("My Living Dictionary", "Mi diccionario vivo"), null],
  ]))}
  <div class="vx-page">
    <header class="vx-hero">
      <div>
        <p class="vx-kicker">📖 ${T("Vocabulary that belongs to you", "Vocabulario que te pertenece")}</p>
        <h1 tabindex="-1">${T("My Living Dictionary", "Mi diccionario vivo")}</h1>
        <p class="vx-lede">${T(
          "Save a word from any activity, add your own words, and come back to them. Your notes stay on this device.",
          "Guarda una palabra de cualquier actividad, agrega tus propias palabras y vuelve a ellas. Tus notas se quedan en este dispositivo.",
        )}</p>
        <div class="vx-hero-actions">
          <button type="button" class="vx-btn" data-act="tab" data-tab="add">＋ ${T("Add a word", "Agregar una palabra")}</button>
          <button type="button" class="vx-btn secondary" data-act="tab" data-tab="practice">▶ ${T("Practice", "Practicar")}</button>
          <a class="vx-btn secondary" href="${BASE}/reading-studio">📚 ${T("Reading Studio", "Estudio de lectura")}</a>
          <a class="vx-btn quiet" href="${BASE}/vocabulary">↩ ${T("Word Builder", "Constructor de palabras")}</a>
        </div>
      </div>
      <img src="${BASE}/pictures/vocab-ecosystem/vocab_ecosystem.jpg" alt="${T(
        "A pond ecosystem with frogs, lily pads and sunlight",
        "Un ecosistema de estanque con ranas, nenúfares y luz del sol",
      )}" width="900" height="675" loading="lazy" />
    </header>

    <nav class="vx-tabs" role="tablist" aria-label="${T("Wordbook sections", "Secciones del diccionario")}">
      ${[["words", T("Words", "Palabras")], ["practice", T("Practice", "Práctica")], ["review", T("Review", "Repaso")], ["add", T("Add", "Agregar")]]
        .map(
          ([key, label]) => `<button type="button" class="vx-tab" role="tab" id="vxTab-${key}" aria-selected="${state.tab === key}" aria-controls="vxMain" data-act="tab" data-tab="${key}">${label}</button>`,
        )
        .join("")}
    </nav>
    <p class="vx-note" role="status" id="vxMessage">${safe(state.message)}</p>
    <div id="vxMain"></div>
    <section class="vx-card vx-print-only" id="vxPrint" hidden></section>
  </div>`;
}

function wordsPanel() {
  const all = listEntries();
  const list = entriesForList();
  const due = dueEntries(all).length;
  return `<section class="vx-section" aria-labelledby="vxWordsH">
    <div class="vx-section-head">
      <h2 id="vxWordsH">${T("Your words", "Tus palabras")} <span class="vx-note">(${all.length})</span></h2>
      <p class="vx-note">${T("Due for review", "Para repasar")}: <strong>${due}</strong></p>
    </div>
    <div class="vx-row">
      <label class="vx-field"><span>${T("Search", "Buscar")}</span>
        <input type="search" data-field="q" value="${safe(state.q)}" placeholder="${T("word, meaning or note", "palabra, significado o nota")}" />
      </label>
      <label class="vx-field"><span>${T("Subject", "Materia")}</span>
        <select data-field="subject">
          ${["All", ...SUBJECTS].map((s) => `<option value="${safe(s)}" ${state.subject === s ? "selected" : ""}>${s === "All" ? T("All subjects", "Todas las materias") : safe(s)}</option>`).join("")}
        </select>
      </label>
      <label class="vx-field"><span>${T("Status", "Estado")}</span>
        <select data-field="mastery">
          ${["All", ...MASTERY].map((s) => `<option value="${safe(s)}" ${state.mastery === s ? "selected" : ""}>${s === "All" ? T("All", "Todos") : safe(s)}</option>`).join("")}
        </select>
      </label>
      <label class="vx-field"><span>${T("Grade band", "Banda de grado")}</span>
        <select data-field="band">
          ${["All", ...BANDS, "All grades"].map((s) => `<option value="${safe(s)}" ${state.band === s ? "selected" : ""}>${s}</option>`).join("")}
        </select>
      </label>
      <label class="vx-field"><span>${T("Source", "Origen")}</span>
        <select data-field="source">
          ${["All", ...sources()].map((s) => `<option value="${safe(s)}" ${state.source === s ? "selected" : ""}>${s === "All" ? T("All sources", "Todos los orígenes") : safe(s)}</option>`).join("")}
        </select>
      </label>
    </div>
    ${
      list.length
        ? `<div class="vx-list">${list.map(entryRow).join("")}</div>`
        : `<div class="vx-empty"><p><strong>${T("No words here yet.", "Aún no hay palabras aquí.")}</strong> ${T(
            "Open a word in an activity and choose Add to My Living Dictionary, or add your own word.",
            "Abre una palabra en una actividad y elige Agregar a Mi diccionario vivo, o agrega tu propia palabra.",
          )}</p><button type="button" class="vx-btn" data-act="tab" data-tab="add">＋ ${T("Add a word", "Agregar una palabra")}</button></div>`
    }
    <div class="vx-hero-actions">
      <button type="button" class="vx-btn secondary" data-act="print">🖨 ${T("Print wordbook", "Imprimir diccionario")}</button>
      <button type="button" class="vx-btn secondary" data-act="export">⬇ ${T("Export file", "Exportar archivo")}</button>
      <label class="vx-btn secondary" style="cursor:pointer">⬆ ${T("Import file", "Importar archivo")}<input type="file" accept="application/json,.json" data-act="import" hidden /></label>
    </div>
  </section>`;
}

function entryRow(entry) {
  const open = state.editing === entry.id;
  return `<details class="vx-entry" data-entry="${safe(entry.id)}" ${open ? "open" : ""}>
    <summary>
      <span class="vx-entry-word">${safe(entry.word)}</span>
      <span class="vx-badge ${safe(entry.mastery)}">${safe(entry.mastery)}</span>
      <span class="vx-badge">${safe(entry.subject)}</span>
      ${entry.homeTranslation ? `<span class="vx-note" lang="es">${safe(entry.homeTranslation)}</span>` : ""}
    </summary>
    <div class="vx-entry-body">
      <p><strong>${T("Meaning", "Significado")}:</strong> ${safe(entry.simpleDefinition || "—")}</p>
      ${entry.exampleSentence ? `<p><strong>${T("Example", "Ejemplo")}:</strong> <em>${safe(entry.exampleSentence)}</em></p>` : ""}
      ${entry.personalNote ? `<p><strong>${T("My note", "Mi nota")}:</strong> ${safe(entry.personalNote)}</p>` : ""}
      ${entry.customImage ? `<img src="${safe(entry.customImage)}" alt="${T("My picture for", "Mi dibujo para")} ${safe(entry.word)}" style="max-width:16rem;border-radius:.7rem" />` : ""}
      <p class="vx-note">${T("Source", "Origen")}: ${safe(entry.source || "—")} · ${T("Returns in", "Vuelve en")} ${Math.max(0, (Number(entry.due) || 0) - Math.floor(Date.now() / 86400000))} ${T("day(s)", "día(s)")} · ${T("Reviews", "Repasos")}: ${entry.reviews}</p>
      ${
        open
          ? `<form data-form="edit" data-id="${safe(entry.id)}">
              <div class="vx-row">
                <label class="vx-field"><span>${T("Meaning", "Significado")}</span><input name="simpleDefinition" value="${safe(entry.simpleDefinition)}" maxlength="400" /></label>
                <label class="vx-field"><span>${T("Example", "Ejemplo")}</span><input name="exampleSentence" value="${safe(entry.exampleSentence)}" maxlength="400" /></label>
              </div>
              <label class="vx-field"><span>${T("My note", "Mi nota")}</span><textarea name="personalNote" maxlength="800">${safe(entry.personalNote)}</textarea></label>
              <div class="vx-row">
                <label class="vx-field"><span>${T("Home language", "Idioma de casa")}</span><input name="homeLanguage" value="${safe(entry.homeLanguage)}" maxlength="60" /></label>
                <label class="vx-field"><span>${T("Translation", "Traducción")}</span><input name="homeTranslation" value="${safe(entry.homeTranslation)}" maxlength="160" /></label>
                <label class="vx-field"><span>${T("Subject", "Materia")}</span>
                  <select name="subject">${SUBJECTS.map((s) => `<option ${entry.subject === s ? "selected" : ""}>${s}</option>`).join("")}</select>
                </label>
                <label class="vx-field"><span>${T("Status", "Estado")}</span>
                  <select name="mastery">${MASTERY.map((s) => `<option ${entry.mastery === s ? "selected" : ""}>${s}</option>`).join("")}</select>
                </label>
              </div>
              <label class="vx-field"><span>${T("Add a picture", "Agregar un dibujo")}</span><input type="file" accept="image/*" data-act="picture" data-id="${safe(entry.id)}" /></label>
              <div class="vx-hero-actions">
                <button type="submit" class="vx-btn">${T("Save changes", "Guardar cambios")}</button>
                <button type="button" class="vx-btn secondary" data-act="say" data-word="${safe(entry.word)}">🔊 ${T("Hear it", "Escúchala")}</button>
                <button type="button" class="vx-btn secondary" data-act="say-slow" data-word="${safe(entry.word)}">${T("Slow", "Lento")}</button>
                <button type="button" class="vx-btn danger" data-act="delete" data-id="${safe(entry.id)}">${T("Delete", "Borrar")}</button>
              </div>
            </form>`
          : `<div class="vx-hero-actions">
              <button type="button" class="vx-btn secondary" data-act="edit" data-id="${safe(entry.id)}">${T("Edit", "Editar")}</button>
              <button type="button" class="vx-btn secondary" data-act="say" data-word="${safe(entry.word)}">🔊 ${T("Hear it", "Escúchala")}</button>
              ${entry.vocabId ? `<button type="button" class="vx-btn quiet" data-act="card" data-id="${safe(entry.vocabId.split("#")[0])}">${T("Open full card", "Abrir ficha completa")}</button>` : ""}
            </div>`}
    </div>
  </details>`;
}

function addPanel() {
  return `<section class="vx-section">
    <h2>${T("Add your own word", "Agrega tu propia palabra")}</h2>
    <p class="vx-note">${T("A word you met in class, at home, or in a book. You can add a picture and your home-language word.", "Una palabra que encontraste en clase, en casa o en un libro. Puedes agregar un dibujo y la palabra en tu idioma.")}</p>
    <form data-form="add" class="vx-card">
      <div class="vx-row">
        <label class="vx-field"><span>${T("Word", "Palabra")}</span><input name="word" required maxlength="60" autocomplete="off" /></label>
        <label class="vx-field"><span>${T("Part of speech", "Tipo de palabra")}</span>
          <select name="partOfSpeech">${["noun", "verb", "adjective", "adverb", "phrase", "connector"].map((s) => `<option>${s}</option>`).join("")}</select>
        </label>
        <label class="vx-field"><span>${T("Subject", "Materia")}</span>
          <select name="subject">${SUBJECTS.map((s) => `<option ${s === "My Words" ? "selected" : ""}>${s}</option>`).join("")}</select>
        </label>
      </div>
      <label class="vx-field"><span>${T("What it means", "Qué significa")}</span><input name="simpleDefinition" maxlength="400" /></label>
      <label class="vx-field"><span>${T("Example sentence", "Oración de ejemplo")}</span><input name="exampleSentence" maxlength="400" /></label>
      <label class="vx-field"><span>${T("My note", "Mi nota")}</span><textarea name="personalNote" maxlength="800"></textarea></label>
      <div class="vx-row">
        <label class="vx-field"><span>${T("Home language", "Idioma de casa")}</span><input name="homeLanguage" value="Spanish" maxlength="60" /></label>
        <label class="vx-field"><span>${T("Translation", "Traducción")}</span><input name="homeTranslation" maxlength="160" /></label>
        <label class="vx-field"><span>${T("Grade band", "Banda de grado")}</span>
          <select name="gradeBand">${[...BANDS, "All"].map((s) => `<option>${s}</option>`).join("")}</select>
        </label>
      </div>
      <button type="submit" class="vx-btn">＋ ${T("Save my word", "Guardar mi palabra")}</button>
    </form>
  </section>`;
}

function practicePanel() {
  const all = listEntries();
  if (all.length < 2) {
    return `<div class="vx-empty"><p><strong>${T("Practice opens after two words are saved.", "La práctica se abre después de guardar dos palabras.")}</strong></p>
      <a class="vx-btn" href="${BASE}/reading-studio">${T("Open Reading Studio", "Abrir el Estudio de lectura")}</a></div>`;
  }
  if (!state.mode) {
    return `<section class="vx-section"><h2>${T("Practice your words", "Practica tus palabras")}</h2>
      <div class="vx-grid">${MODES.map(
        ([key, title, note]) =>
          `<button type="button" class="vx-card" data-act="mode" data-mode="${key}" style="text-align:left;cursor:pointer">
            <h3>${title}</h3><p>${note}</p>
          </button>`,
      ).join("")}</div></section>`;
  }
  return `<section class="vx-practice" aria-live="polite">
    <div class="vx-section-head"><h2>${MODES.find((m) => m[0] === state.mode)?.[1] || "Practice"}</h2>
      <button type="button" class="vx-btn quiet" data-act="mode" data-mode="">${T("Change activity", "Cambiar actividad")}</button></div>
    ${practiceBody(all)}
  </section>`;
}

function pool(entries) {
  return entries.filter((entry) => entry.simpleDefinition || entry.word);
}

function practiceBody(entries) {
  if (state.mode === "flashcards") return flashcards(pool(entries));
  if (state.mode === "match") return matchGame(pool(entries));
  if (state.mode === "listen") return listenGame(entries);
  if (state.mode === "speak") return speakGame(entries);
  if (state.mode === "read") return readGame(entries);
  if (state.mode === "write") return writeGame(entries);
  if (state.mode === "review") return reviewGame(entries);
  return "";
}

function flashcards(entries) {
  const entry = entries[state.card % entries.length];
  return `<p class="vx-question">${safe(entry.word)}</p>
    ${state.revealed ? `<p class="vx-def-main">${safe(entry.simpleDefinition)}</p>${entry.exampleSentence ? `<p class="vx-quote">“${safe(entry.exampleSentence)}”</p>` : ""}` : `<p class="vx-note">${T("Say the meaning in your own words, then check.", "Di el significado con tus palabras y luego revisa.")}</p>`}
    <div class="vx-hero-actions">
      <button type="button" class="vx-btn secondary" data-act="say" data-word="${safe(entry.word)}">🔊 ${T("Hear it", "Escúchala")}</button>
      ${state.revealed ? "" : `<button type="button" class="vx-btn" data-act="reveal">${T("Show meaning", "Mostrar significado")}</button>`}
      <button type="button" class="vx-btn secondary" data-act="flash" data-known="0">${T("Practice again", "Practicar otra vez")}</button>
      <button type="button" class="vx-btn" data-act="flash" data-known="1">${T("I know it", "Ya la sé")}</button>
    </div>
    <p class="vx-note">${T("Card", "Tarjeta")} ${(state.card % entries.length) + 1} / ${entries.length}</p>`;
}

function matchGame(entries) {
  if (!state.match) state.match = matchRound(entries, 11);
  const pairs = state.match;
  const defs = shuffled(pairs, 29);
  return `<p class="vx-note">${T("Choose a word, then choose its meaning.", "Elige una palabra y luego su significado.")}</p>
    <div class="vx-grid">
      <div class="vx-options" role="group" aria-label="${T("Words", "Palabras")}">
        ${pairs.map((pair) => `<button type="button" class="vx-option ${state.pick?.word === pair.id ? "is-correct" : ""} ${state.matched.includes(pair.id) ? "is-correct" : ""}" data-act="match-word" data-id="${safe(pair.id)}" ${state.matched.includes(pair.id) ? "disabled" : ""}>${safe(pair.word)}</button>`).join("")}
      </div>
      <div class="vx-options" role="group" aria-label="${T("Meanings", "Significados")}">
        ${defs.map((pair) => `<button type="button" class="vx-option ${state.pick?.def === pair.id ? "is-correct" : ""} ${state.matched.includes(pair.id) ? "is-correct" : ""}" data-act="match-def" data-id="${safe(pair.id)}" ${state.matched.includes(pair.id) ? "disabled" : ""}>${safe(pair.definition)}</button>`).join("")}
      </div>
    </div>
    ${state.feedback ? `<p class="vx-feedback ${state.feedback === "ok" ? "ok" : "no"}">${state.feedback === "ok" ? T("Match!", "¡Pareja!") : T("Try again.", "Inténtalo otra vez.")}</p>` : ""}
    ${state.matched.length === pairs.length ? `<p class="vx-feedback ok">${T("All four matched.", "Las cuatro parejas están hechas.")}</p><button type="button" class="vx-btn" data-act="mode" data-mode="match">${T("New round", "Nueva ronda")}</button>` : ""}`;
}

function listenGame(entries) {
  if (!state.listen) {
    const options = shuffled(entries, 41).slice(0, 4);
    state.listen = { target: options[0].id, options: options.map((entry) => ({ id: entry.id, word: entry.word })) };
  }
  const target = listEntries().find((entry) => entry.id === state.listen.target);
  return `<p class="vx-question">${T("Listen, then choose the word you heard.", "Escucha y elige la palabra que oíste.")}</p>
    <button type="button" class="vx-btn" data-act="say" data-word="${safe(target?.word || "")}">🔊 ${T("Play the word", "Reproducir la palabra")}</button>
    <div class="vx-options">
      ${state.listen.options.map((option) => `<button type="button" class="vx-option ${state.feedback === option.id ? "is-correct" : ""}" data-act="listen-pick" data-id="${safe(option.id)}">${safe(option.word)}</button>`).join("")}
    </div>
    ${state.feedback === "ok" ? `<p class="vx-feedback ok">${T("That is the word.", "Esa es la palabra.")}</p>` : state.feedback ? `<p class="vx-feedback no">${T("Listen again and try once more.", "Escucha otra vez e inténtalo de nuevo.")}</p>` : ""}`;
}

function speakGame(entries) {
  if (!state.speak) state.speak = { id: shuffled(entries, 53)[0].id };
  const entry = listEntries().find((row) => row.id === state.speak.id) || entries[0];
  const frame = entry.exampleSentence ? entry.exampleSentence.replace(new RegExp(`\\b${entry.word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i"), "_____") : `I saw ${entry.word} when _____.`;
  return `<p class="vx-question">${safe(entry.word)}</p>
    <p class="vx-def-main">${safe(entry.simpleDefinition)}</p>
    <p class="vx-frame"><strong>${T("Say", "Di")}:</strong> ${safe(frame)}</p>
    <div class="vx-hero-actions">
      <button type="button" class="vx-btn secondary" data-act="say" data-word="${safe(entry.word)}">🔊 ${T("Hear the model", "Escucha el modelo")}</button>
      <button type="button" class="vx-btn secondary" data-act="say" data-word="${safe(entry.exampleSentence)}">${T("Hear the sentence", "Escucha la oración")}</button>
      <button type="button" class="vx-btn" data-act="spoke">${T("I said it aloud", "Lo dije en voz alta")}</button>
    </div>
    ${state.feedback === "ok" ? `<p class="vx-feedback ok">${T("Speaking practice recorded for you. Say it again tomorrow.", "Práctica oral registrada para ti. Diló otra vez mañana.")}</p>` : ""}`;
}

function readGame(entries) {
  if (!state.read) {
    const target = shuffled(entries, 67)[0];
    const options = shuffled(entries.filter((entry) => entry.id !== target.id), 71).slice(0, 3);
    state.read = { target: target.id, choices: shuffled([target, ...options], 73).map((entry) => ({ id: entry.id, word: entry.word })) };
  }
  const target = listEntries().find((entry) => entry.id === state.read.target) || entries[0];
  return `<p class="vx-question">${safe(cloze(target))}</p>
    <div class="vx-options">
      ${state.read.choices.map((choice) => `<button type="button" class="vx-option ${state.feedback === choice.id ? (choice.id === state.read.target ? "is-correct" : "is-wrong") : ""}" data-act="read-pick" data-id="${safe(choice.id)}">${safe(choice.word)}</button>`).join("")}
    </div>
    ${state.feedback === "ok" ? `<p class="vx-feedback ok">${T("That fits the sentence.", "Esa palabra completa la oración.")}</p>` : state.feedback ? `<p class="vx-feedback no">${T("Read the sentence again. One choice fits the meaning.", "Lee otra vez. Una opción coincide con el significado.")}</p>` : ""}
    <button type="button" class="vx-btn quiet" data-act="mode" data-mode="read">${T("Another sentence", "Otra oración")}</button>`;
}

function writeGame(entries) {
  if (!state.write) state.write = { id: shuffled(entries, 79)[0].id };
  const entry = listEntries().find((row) => row.id === state.write.id) || entries[0];
  return `<p class="vx-question">${T("Use", "Usa")} <strong>${safe(entry.word)}</strong> ${T("in your own sentence.", "en tu propia oración.")}</p>
    <p class="vx-note">${safe(entry.simpleDefinition)}</p>
    <label class="vx-field"><span>${T("Your sentence", "Tu oración")}</span><textarea data-field="write-text" maxlength="400"></textarea></label>
    <div class="vx-hero-actions">
      <button type="button" class="vx-btn" data-act="write-check" data-id="${safe(entry.id)}">${T("Check my sentence", "Revisar mi oración")}</button>
      <button type="button" class="vx-btn secondary" data-act="say" data-word="${safe(entry.word)}">🔊 ${T("Hear it", "Escúchala")}</button>
    </div>
    ${state.feedback ? `<p class="vx-feedback ${state.feedback === "ok" ? "ok" : "no"}" role="status">${state.feedback === "ok" ? T("Your sentence uses the word. Read it again and check the meaning.", "Tu oración usa la palabra. Léela otra vez y revisa el significado.") : T("Add the word to your sentence, then try again.", "Agrega la palabra a tu oración e inténtalo de nuevo.")}</p>` : ""}`;
}

function reviewGame(entries) {
  if (!state.review) state.review = { queue: dueEntries(entries).map((entry) => entry.id), index: 0, revealed: false };
  const queue = state.review.queue;
  if (!queue.length) return `<p class="vx-question">${T("Nothing is due today.", "No hay palabras para hoy.")}</p><p class="vx-note">${T("Words return on a 1, 3, 7, 14 and 30 day schedule.", "Las palabras vuelven en un horario de 1, 3, 7, 14 y 30 días.")}</p><button type="button" class="vx-btn" data-act="tab" data-tab="practice">${T("Practice anyway", "Practicar de todos modos")}</button>`;
  const entry = listEntries().find((row) => row.id === queue[state.review.index]);
  if (!entry) {
    state.review.index = 0;
    state.review.queue = dueEntries(entries).map((row) => row.id);
    if (!state.review.queue.length) return `<p class="vx-question">${T("Review finished.", "Repaso terminado.")}</p>`;
  }
  const current = listEntries().find((row) => row.id === state.review.queue[state.review.index]);
  return `<p class="vx-question">${safe(current.word)}</p>
    ${state.review.revealed ? `<p class="vx-def-main">${safe(current.simpleDefinition)}</p>${current.exampleSentence ? `<p class="vx-quote">“${safe(current.exampleSentence)}”</p>` : ""}` : `<p class="vx-note">${T("Say the meaning before you look.", "Di el significado antes de mirar.")}</p>`}
    <div class="vx-hero-actions">
      <button type="button" class="vx-btn secondary" data-act="say" data-word="${safe(current.word)}">🔊 ${T("Hear it", "Escúchala")}</button>
      <button type="button" class="vx-btn" data-act="review-reveal">${T("Show meaning", "Mostrar significado")}</button>
      <button type="button" class="vx-btn secondary" data-act="review-mark" data-known="0">${T("Practice again", "Practicar otra vez")}</button>
      <button type="button" class="vx-btn" data-act="review-mark" data-known="1">${T("I know it", "Ya la sé")}</button>
    </div>
    <div class="vx-progress" role="img" aria-label="${T("Review progress", "Progreso del repaso")}"><span style="width:${pct(state.review.index + 1, state.review.queue.length)}%"></span></div>
    <p class="vx-note">${state.review.index + 1} / ${state.review.queue.length} · ${T("Next correct review moves the word forward.", "El próximo repaso correcto avanza la palabra.")} ${REVIEW_STEPS.join(" → ")} ${T("days", "días")}.</p>`;
}

function paint() {
  if (!rootEl) return;
  const main = rootEl.querySelector("#vxMain");
  if (!main) return;
  const body =
    state.tab === "words"
      ? wordsPanel()
      : state.tab === "practice"
        ? practicePanel()
        : state.tab === "review"
          ? `<section class="vx-practice">${reviewGame(listEntries())}</section>`
          : addPanel();
  main.innerHTML = body;
  rootEl.querySelectorAll("[role='tab']").forEach((tab) => {
    tab.setAttribute("aria-selected", String(tab.dataset.tab === state.tab));
  });
  const msg = rootEl.querySelector("#vxMessage");
  if (msg) msg.textContent = state.message;
}

function setMessage(text) {
  state.message = text;
  const msg = rootEl?.querySelector("#vxMessage");
  if (msg) msg.textContent = text;
  announce(text);
}

function startPractice(mode) {
  state.mode = mode;
  state.card = 0;
  state.revealed = false;
  state.match = null;
  state.pick = null;
  state.matched = [];
  state.listen = null;
  state.read = null;
  state.write = null;
  state.speak = null;
  state.feedback = "";
  if (mode === "review") {
    state.tab = "review";
    state.review = null;
    state.tab = "practice";
  }
  paint();
}

function onClick(event) {
  const el = event.target.closest("[data-act]");
  if (!el) return;
  const act = el.dataset.act;
  if (act === "tab") {
    state.tab = el.dataset.tab;
    state.editing = "";
    state.feedback = "";
    if (state.tab !== "practice") state.mode = state.tab === "review" ? state.mode : "";
    if (state.tab === "review") state.review = null;
    paint();
    return;
  }
  if (act === "mode") {
    startPractice(el.dataset.mode || "");
    return;
  }
  if (act === "reveal") {
    state.revealed = true;
    paint();
    return;
  }
  if (act === "flash") {
    const entries = pool(listEntries());
    const entry = entries[state.card % entries.length];
    review(entry.id, el.dataset.known === "1");
    state.card += 1;
    state.revealed = false;
    setMessage(el.dataset.known === "1" ? "Word moved forward." : "Word returns tomorrow.");
    paint();
    return;
  }
  if (act === "say" || act === "say-slow") {
    const ok = act === "say-slow" ? saySlow(el.dataset.word) : say(el.dataset.word);
    if (!ok) setMessage("This device cannot read aloud here. Read the word slowly to a partner.");
    return;
  }
  if (act === "edit") {
    state.editing = el.dataset.id;
    paint();
    rootEl.querySelector(`[data-entry="${CSS.escape(el.dataset.id)}"]`)?.scrollIntoView({ block: "nearest" });
    return;
  }
  if (act === "delete") {
    if (!confirm("Delete this word from your wordbook? This cannot be undone.")) return;
    deleteEntry(el.dataset.id);
    state.editing = "";
    setMessage("Word deleted.");
    paint();
    return;
  }
  if (act === "card") {
    loadBank().then((bank) => {
      const item = bank.find((row) => row.id === el.dataset.id);
      if (item) openVocabCard(item, { sourceLabel: "My Living Dictionary", opener: el });
    });
    return;
  }
  if (act === "match-word") {
    state.pick = { ...(state.pick || {}), word: el.dataset.id };
    evaluateMatch();
    return;
  }
  if (act === "match-def") {
    state.pick = { ...(state.pick || {}), def: el.dataset.id };
    evaluateMatch();
    return;
  }
  if (act === "listen-pick") {
    if (el.dataset.id === state.listen.target) {
      state.feedback = "ok";
      review(el.dataset.id, true);
    } else {
      state.feedback = el.dataset.id;
    }
    paint();
    return;
  }
  if (act === "read-pick") {
    if (el.dataset.id === state.read.target) {
      state.feedback = "ok";
      review(el.dataset.id, true);
    } else {
      state.feedback = el.dataset.id;
    }
    paint();
    return;
  }
  if (act === "spoke") {
    review(state.speak.id, true);
    state.feedback = "ok";
    paint();
    return;
  }
  if (act === "write-check") {
    const value = rootEl.querySelector("[data-field='write-text']")?.value || "";
    const entry = listEntries().find((row) => row.id === el.dataset.id);
    const used = entry && new RegExp(`\\b${entry.word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\w*\\b`, "i").test(value);
    state.feedback = used ? "ok" : "no";
    if (used) review(el.dataset.id, true);
    paint();
    if (used) rootEl.querySelector("[data-field='write-text']")?.focus();
    return;
  }
  if (act === "review-reveal") {
    state.review.revealed = true;
    paint();
    return;
  }
  if (act === "review-mark") {
    const id = state.review.queue[state.review.index];
    review(id, el.dataset.known === "1");
    state.review.index += 1;
    state.review.revealed = false;
    if (state.review.index >= state.review.queue.length) state.review.index = 0;
    paint();
    return;
  }
  if (act === "print") {
    printBook();
    return;
  }
  if (act === "export") {
    const blob = new Blob([exportBook(listEntries())], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "my-living-dictionary.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 2000);
    setMessage("Wordbook exported.");
    return;
  }
}

function evaluateMatch() {
  if (!state.pick?.word || !state.pick?.def) {
    paint();
    return;
  }
  if (state.pick.word === state.pick.def) {
    state.matched = [...state.matched, state.pick.word];
    review(state.pick.word, true);
    state.feedback = "ok";
  } else {
    state.feedback = "no";
  }
  state.pick = null;
  paint();
}

function printBook() {
  const entries = entriesForList();
  const print = rootEl.querySelector("#vxPrint");
  if (!print) return;
  print.hidden = false;
  print.innerHTML = `<h1>My Living Dictionary</h1><p>${new Date().toLocaleDateString()} · ${entries.length} words</p>${entries
    .map(
      (entry) => `<article class="vx-entry" style="margin-bottom:.6rem">
        <h2 style="font-size:1.15rem">${safe(entry.word)} <span style="font-weight:400">(${safe(entry.partOfSpeech)})</span></h2>
        <p>${safe(entry.simpleDefinition)}</p>
        ${entry.exampleSentence ? `<p><em>${safe(entry.exampleSentence)}</em></p>` : ""}
        ${entry.homeTranslation ? `<p>${safe(entry.homeLanguage)}: ${safe(entry.homeTranslation)}</p>` : ""}
        ${entry.personalNote ? `<p>${T("My note", "Mi nota")}: ${safe(entry.personalNote)}</p>` : ""}
      </article>`,
    )
    .join("")}`;
  window.print();
  print.hidden = true;
  print.innerHTML = "";
}

function onInput(event) {
  const field = event.target.dataset.field;
  if (!field) return;
  if (field === "write-text") return;
  state[field] = event.target.value;
  if (["q", "subject", "mastery", "band", "source"].includes(field)) paint();
}

function onSubmit(event) {
  const form = event.target.closest("[data-form]");
  if (!form) return;
  event.preventDefault();
  const data = Object.fromEntries(new FormData(form).entries());
  if (form.dataset.form === "add") {
    const saved = saveManual({ ...data, source: "My own word" });
    if (!saved.length) {
      setMessage("Write a word first.");
      return;
    }
    form.reset();
    setMessage(`Saved “${data.word}”.`);
    state.tab = "words";
    paint();
    return;
  }
  if (form.dataset.form === "edit") {
    updateEntry({ id: form.dataset.id, ...data });
    state.editing = "";
    setMessage("Changes saved.");
    paint();
  }
}

async function onFile(event) {
  const input = event.target.closest("input[type='file']");
  if (!input) return;
  const file = input.files?.[0];
  if (!file) return;
  if (input.dataset.act === "import") {
    const text = await file.text();
    const { entries, error } = importBook(text);
    if (error) {
      setMessage(error);
      return;
    }
    mergeImported(entries);
    setMessage(`Imported ${entries.length} words.`);
    paint();
    return;
  }
  if (input.dataset.act === "picture") {
    try {
      const dataUrl = await shrinkImage(file);
      updateEntry({ id: input.dataset.id, customImage: dataUrl });
      setMessage("Picture added.");
      paint();
    } catch {
      setMessage("That picture could not be added.");
    }
  }
}

function shrinkImage(file) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) return reject(new Error("not an image"));
    if (file.size > 6 * 1024 * 1024) return reject(new Error("too large"));
    const image = new Image();
    const url = URL.createObjectURL(file);
    image.onload = () => {
      const scale = Math.min(1, 600 / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.72));
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("bad image"));
    };
    image.src = url;
  });
}

export async function render(ctx) {
  I = i18nFor(ctx);
  void ensureStylesheet("vocab-ecosystem.css");
  Object.assign(state, defaults());
  if (storage.isVolatile) state.message = "This device is not saving. Your words will disappear when you close the page.";
  return {
    title: `${T("My Living Dictionary", "Mi diccionario vivo")} · ${ctx.band === "6-8" ? "Grades 6–8" : ctx.band}`,
    html: raw(shell(ctx)),
  };
}

export function mount(root) {
  rootEl = root;
  paint();
  root.addEventListener("click", onClick);
  root.addEventListener("input", onInput);
  root.addEventListener("change", onFile);
  root.addEventListener("submit", onSubmit);
}

export function unmount() {
  rootEl = null;
}
