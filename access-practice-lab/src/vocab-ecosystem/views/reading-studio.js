// Reading Studio (/reading-studio).
//
// Five short passages across bands and content areas. Each passage links only
// its own Tier 2 and Tier 3 targets — first occurrence, at most twelve — so the
// page never becomes a wall of underlines. A tap opens the shared definition
// card; every word can be saved to My Living Dictionary.
import { crumbsHTML } from "../../components.js";
import { i18nFor } from "../../i18n.js";
import { BASE, announce, ensureStylesheet, esc, raw, toHtml, safeJson, storage } from "../../util.js";
import { BANDS } from "../model.js";
import { loadBank, loadPassages } from "../data.js";
import { saveWord } from "../store.js";
import { openVocabCard } from "../ui.js";

const ANSWERS_KEY = "accessPracticeLab:v1:vocab-reading-answers";
const MAX_MARKS = 12;

const state = { passage: "", band: "All", message: "" };
let rootEl = null;
let bank = [];
let passages = [];
let byId = new Map();
let I = null;

const T = (en, es) => I?.S(en, es) || en;
const safe = (v) => esc(v == null ? "" : v);
const escapeRe = (v) => String(v).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function readAnswers() {
  return safeJson(storage.get(ANSWERS_KEY), {}) || {};
}
function writeAnswer(id, text) {
  const answers = readAnswers();
  answers[id] = String(text || "").slice(0, 2000);
  storage.set(ANSWERS_KEY, JSON.stringify(answers));
}

function list() {
  return passages.filter((p) => state.band === "All" || p.gradeBand === state.band);
}

function current() {
  return list().find((p) => p.id === state.passage) || list()[0] || passages[0];
}

function shell(ctx) {
  return `${toHtml(crumbsHTML([
    [T("Lab", "Laboratorio"), `${BASE}/?grades=${ctx.band}`],
    [T("Reading Studio", "Estudio de lectura"), null],
  ]))}
  <div class="vx-page">
    <header class="vx-hero">
      <div>
        <p class="vx-kicker">📚 ${T("Read, notice, say it", "Leer, notar, decirlo")}</p>
        <h1 tabindex="-1">${T("Reading Studio", "Estudio de lectura")}</h1>
        <p class="vx-lede">${T(
          "Tap a highlighted word for its meaning, a picture, pronunciation, a home-language bridge, and a sentence frame. Save the words you want to keep.",
          "Toca una palabra resaltada para ver su significado, un dibujo, la pronunciación, un puente a tu idioma y una oración modelo. Guarda las palabras que quieras conservar.",
        )}</p>
        <div class="vx-hero-actions">
          <a class="vx-btn" href="${BASE}/wordbook">📖 ${T("My Living Dictionary", "Mi diccionario vivo")}</a>
          <a class="vx-btn secondary" href="${BASE}/vocabulary-classroom">🍎 ${T("Teacher program", "Programa para maestros")}</a>
        </div>
      </div>
      <img src="${BASE}/pictures/vocab-ecosystem/vocab_harbor_museum.jpg" alt="${T("A harbor museum with boats, a compass and a shell fossil", "Un museo del puerto con botes, una brújula y un fósil de concha")}" width="900" height="675" loading="lazy" />
    </header>
    <div class="vx-row">
      <label class="vx-field"><span>${T("Grade band", "Banda de grado")}</span>
        <select data-field="band">${["All", ...BANDS].map((b) => `<option ${state.band === b ? "selected" : ""}>${b}</option>`).join("")}</select>
      </label>
      <p class="vx-note" role="status" id="vxMessage">${safe(state.message)}</p>
    </div>
    <div class="vx-chips" role="tablist" aria-label="${T("Passages", "Pasajes")}">
      ${list().map((p) => `<button type="button" class="vx-chip" role="tab" aria-selected="${current()?.id === p.id}" data-act="passage" data-id="${safe(p.id)}">${safe(p.title)}</button>`).join("")}
    </div>
    <div id="vxMain"></div>
  </div>`;
}

function highlight(paragraph, items, seen) {
  const marks = [];
  for (const item of items) {
    if (seen.has(item.id) || seen.size + marks.length >= MAX_MARKS) continue;
    const forms = [item.word, ...(item.forms || [])].map(escapeRe);
    const re = new RegExp(`\\b(${forms.join("|")})\\b`, "i");
    const found = re.exec(paragraph);
    if (!found) continue;
    const start = found.index;
    const end = start + found[0].length;
    if (marks.some((mark) => start < mark.end && end > mark.start)) continue;
    marks.push({ item, start, end });
  }
  if (!marks.length) return safe(paragraph);
  marks.sort((a, b) => a.start - b.start);
  let out = "";
  let at = 0;
  for (const mark of marks) {
    out += safe(paragraph.slice(at, mark.start));
    out += `<button type="button" class="vx-term" data-vocab="${safe(mark.item.id)}" data-vocab-band="${safe(state.band === "All" ? "" : state.band)}" data-vocab-source="${safe(current()?.title || "Reading Studio")}">${safe(paragraph.slice(mark.start, mark.end))}</button>`;
    seen.add(mark.item.id);
    at = mark.end;
  }
  out += safe(paragraph.slice(at));
  return out;
}

function passageHTML(passage) {
  const items = (passage.featuredWordIds || []).map((id) => byId.get(id)).filter(Boolean);
  const seen = new Set();
  const paragraphs = passage.paragraphs.map((p) => `<p>${highlight(p, items, seen)}</p>`).join("");
  const answer = readAnswers()[passage.id] || "";
  const frame = passage.sentenceFrame || "";
  return `<article class="vx-section" data-passage="${safe(passage.id)}" data-vocab-source="${safe(passage.title)}">
    <div class="vx-card">
      <p class="vx-kicker">${safe(passage.sectionLabel)} · ${safe(passage.gradeBand)} · ${safe(passage.subject)} · ${safe(passage.widaUse)}</p>
      <h2>${safe(passage.title)}</h2>
      <p class="vx-note">${safe(passage.summary)}</p>
      <p class="vx-note" lang="es">${safe(passage.spanishSummary)}</p>
    </div>
    <div class="vx-card" style="font-size:1.08rem;line-height:1.75">${paragraphs}</div>
    <details class="vx-card">
      <summary><strong>${T("Word help", "Ayuda con palabras")}</strong> · ${items.length} ${T("target words", "palabras objetivo")} · ${T("keyboard reachable", "accesible con teclado")}</summary>
      <div class="vx-hero-actions">${items.map((item) => `<button type="button" class="vx-chip" data-vocab="${safe(item.id)}" data-vocab-band="${safe(passage.gradeBand)}" data-vocab-source="${safe(passage.title)}">${safe(item.word)} · ${safe(item.tier)}</button>`).join("")}</div>
    </details>
    <div class="vx-card">
      <h3>${T("Show your thinking", "Muestra tu pensamiento")}</h3>
      <p>${safe(passage.promptQuestion)}</p>
      ${frame ? `<p class="vx-frame"><strong>${T("Sentence frame", "Oración modelo")}:</strong> ${safe(frame)}</p>` : ""}
      <label class="vx-field"><span>${T("My answer", "Mi respuesta")}</span><textarea data-field="answer" data-id="${safe(passage.id)}" maxlength="2000">${safe(answer)}</textarea></label>
      <div class="vx-hero-actions">
        <button type="button" class="vx-btn" data-act="save-answer" data-id="${safe(passage.id)}">${T("Save my answer", "Guardar mi respuesta")}</button>
        <button type="button" class="vx-btn secondary" data-act="save-all" data-id="${safe(passage.id)}">＋ ${T("Save all target words", "Guardar todas las palabras")}</button>
      </div>
      <p class="vx-note">${T("Saved on this device for next time.", "Guardado en este dispositivo para la próxima vez.")}</p>
    </div>
    <div class="vx-card">
      <h3>${T("Target words in this passage", "Palabras objetivo del pasaje")}</h3>
      <div class="vx-words">
        ${items
          .map(
            (item) => `<article class="vx-word">
              <span class="vx-word-top"><strong>${safe(item.word)}</strong><span class="vx-tier">${safe(item.tier)}</span></span>
              <span class="vx-def">${safe(item.simpleDefinition)}</span>
              <button type="button" class="link" data-act="card" data-id="${safe(item.id)}">${T("Open card", "Abrir ficha")}</button>
            </article>`,
          )
          .join("")}
      </div>
    </div>
  </article>`;
}

function paint() {
  if (!rootEl) return;
  const main = rootEl.querySelector("#vxMain");
  if (!main) return;
  const passage = current();
  main.innerHTML = passage ? passageHTML(passage) : `<div class="vx-empty"><p>${T("No passage matches this grade band.", "Ningún pasaje coincide con esta banda de grado.")}</p></div>`;
  rootEl.querySelectorAll("[role='tab']").forEach((tab) => tab.setAttribute("aria-selected", String(tab.dataset.id === passage?.id)));
  const msg = rootEl.querySelector("#vxMessage");
  if (msg) msg.textContent = state.message;
}

function setMessage(text) {
  state.message = text;
  announce(text);
  const msg = rootEl?.querySelector("#vxMessage");
  if (msg) msg.textContent = text;
}

function onClick(event) {
  const el = event.target.closest("[data-act]");
  if (!el) return;
  if (el.dataset.act === "passage") {
    state.passage = el.dataset.id;
    paint();
    return;
  }
  if (el.dataset.act === "card") {
    const item = bank.find((row) => row.id === el.dataset.id);
    if (item) openVocabCard(item, { sourceLabel: current()?.title || "Reading Studio", opener: el, band: current()?.gradeBand || "" });
    return;
  }
  if (el.dataset.act === "save-answer") {
    const area = rootEl.querySelector(`textarea[data-id="${CSS.escape(el.dataset.id)}"]`);
    writeAnswer(el.dataset.id, area?.value || "");
    setMessage("Answer saved on this device.");
    return;
  }
  if (el.dataset.act === "save-all") {
    const passage = passages.find((row) => row.id === el.dataset.id);
    if (!passage) return;
    let count = 0;
    for (const id of passage.featuredWordIds || []) {
      const item = byId.get(id);
      if (item) {
        saveWord(item, { source: passage.title, gradeBand: passage.gradeBand });
        count += 1;
      }
    }
    setMessage(`${count} words added to My Living Dictionary.`);
  }
}

function onInput(event) {
  if (event.target.dataset.field !== "band") return;
  state.band = event.target.value;
  state.passage = "";
  paint();
}

export async function render(ctx) {
  I = i18nFor(ctx);
  void ensureStylesheet("vocab-ecosystem.css");
  [bank, passages] = await Promise.all([loadBank(), loadPassages()]);
  byId = new Map(bank.map((item) => [item.id, item]));
  state.band = "All";
  state.passage = "";
  state.message = "";
  return { title: `Reading Studio · ${ctx.band}`, html: raw(shell(ctx)) };
}

export function mount(root) {
  rootEl = root;
  paint();
  root.addEventListener("click", onClick);
  root.addEventListener("change", onInput);
  document.addEventListener("click", onDocumentClick);
}

function onDocumentClick(event) {
  const node = event.target.closest?.("[data-vocab]");
  if (!node) return;
  const item = byId.get(node.dataset.vocab);
  if (!item) return;
  event.preventDefault();
  event.stopPropagation();
  openVocabCard(item, {
    sourceLabel: node.dataset.vocabSource || current()?.title || "Reading Studio",
    band: node.dataset.vocabBand || current()?.gradeBand || "",
    opener: node,
  });
}

export function unmount() {
  document.removeEventListener("click", onDocumentClick);
  rootEl = null;
}
