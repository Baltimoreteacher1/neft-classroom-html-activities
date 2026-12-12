// Future Language Lab: Words that come back.
//
// Retrieval, not review. A word the student met in a mission returns a few minutes later, then a day later, then
// three days, then seven. One word at a time; never more than three waiting. The student brings a word back by using
// it in a sentence of their own, and the check is plain and visible: the word is there and the sentence is long
// enough to be a sentence. Nothing is timed, ranked or scored, and there is no streak. The record stays on this
// device, like the garden (twist.js).
//
// Pure logic first (Node tests import it), then markup. Colors: navy, teal, amber. No purple.

import { html, icon, safeJson, storage } from "../util.js";
import { matchesAny, normalize } from "./action-engine.js";

export const COMEBACK_KEY = "accessPracticeLab:v1:flComeback";
export const MAX_DUE = 3;
export const STAGE_MAX = 3;
export const MIN_SENTENCE_WORDS = 4;
// The gap before a word comes back, by how many times it has already come back. Five minutes fits inside one class
// period; the later gaps put the word in another week.
export const GAPS_MS = [5 * 60 * 1000, 24 * 60 * 60 * 1000, 3 * 24 * 60 * 60 * 1000, 7 * 24 * 60 * 60 * 1000];

export const gapFor = (stage) => GAPS_MS[Math.min(Math.max(0, Number(stage) || 0), GAPS_MS.length - 1)];
const keyOf = (word) => normalize(word);
const wordsIn = (text) => normalize(text).split(" ").filter(Boolean);

// ── Stored shape ─────────────────────────────────────────────────────────────────────────────────
/** Anything unreadable, tampered or from another version becomes an empty queue, never a broken page. */
export function cleanComeback(raw) {
  const empty = { v: 1, words: {} };
  if (!raw || typeof raw !== "object" || !raw.words || typeof raw.words !== "object") return empty;
  const words = {};
  for (const [key, entry] of Object.entries(raw.words)) {
    if (!entry || typeof entry !== "object") continue;
    const word = typeof entry.word === "string" ? entry.word.trim().slice(0, 40) : "";
    const missionId = typeof entry.missionId === "string" ? entry.missionId.slice(0, 60) : "";
    const due = Number(entry.due);
    if (!word || !missionId || !Number.isFinite(due)) continue;
    const stage = Math.min(STAGE_MAX, Math.max(0, Math.round(Number(entry.stage) || 0)));
    const cleanKey = keyOf(word) || key.slice(0, 40);
    if (!cleanKey || words[cleanKey]) continue;
    words[cleanKey] = { word, missionId, stage, due };
  }
  return { v: 1, words };
}

export function loadComeback(read = (k) => storage.get(k)) {
  return cleanComeback(safeJson(read(COMEBACK_KEY), null));
}

export function saveComeback(store, write = (k, v) => storage.set(k, v)) {
  try {
    write(COMEBACK_KEY, JSON.stringify(cleanComeback(store)));
    return true;
  } catch {
    return false;
  }
}

/**
 * Remember the words of a mission the student has just tested. A word that is already in the queue keeps its own
 * due date, so testing the same mission again never pushes a word further away.
 */
export function seedComeback(store, mission, now = Date.now()) {
  const words = { ...store.words };
  for (const v of mission?.vocabulary || []) {
    const key = keyOf(v.word);
    if (!key || words[key]) continue;
    words[key] = { word: v.word, missionId: mission.id, stage: 0, due: now + gapFor(0) };
  }
  return { v: 1, words };
}

/** The sentence brought the word back: it uses the word (or a listed form) and reads as a sentence. */
export function sentenceUses(text, vocab) {
  const words = wordsIn(text);
  const used = matchesAny(normalize(text), [vocab.word, ...(vocab.aliases || [])]);
  return { used, long: words.length >= MIN_SENTENCE_WORDS, words: words.length };
}

/**
 * Words that are due now, oldest first, at most MAX_DUE. A word the mission no longer defines is dropped, so the
 * card can always show its meaning.
 */
export function dueWords(store, { now = Date.now(), missionFor = () => null } = {}) {
  const out = [];
  for (const [key, entry] of Object.entries(cleanComeback(store).words)) {
    if (entry.due > now) continue;
    const mission = missionFor(entry.missionId);
    const vocab = (mission?.vocabulary || []).find((v) => keyOf(v.word) === key);
    if (!mission || !vocab) continue;
    out.push({ key, ...entry, vocab, missionTitle: mission.title });
  }
  return out.sort((a, b) => a.due - b.due || a.word.localeCompare(b.word)).slice(0, MAX_DUE);
}

export const waitingCount = (store) => Object.keys(cleanComeback(store).words).length;

/** A word came back: it moves one step further away (5 minutes, 1 day, 3 days, 7 days). */
export function bringBack(store, key, now = Date.now()) {
  const clean = cleanComeback(store);
  const entry = clean.words[key];
  if (!entry) return clean;
  const stage = Math.min(STAGE_MAX, entry.stage + 1);
  return { v: 1, words: { ...clean.words, [key]: { ...entry, stage, due: now + gapFor(stage) } } };
}

/** "Not now" is not a failure: the word waits five minutes and the next one is offered. */
export function postponeComeback(store, key, now = Date.now()) {
  const clean = cleanComeback(store);
  const entry = clean.words[key];
  if (!entry) return clean;
  return { v: 1, words: { ...clean.words, [key]: { ...entry, due: now + gapFor(0) } } };
}

// ── Markup ───────────────────────────────────────────────────────────────────────────────────────
const nextGapLabel = (stage) =>
  stage >= STAGE_MAX ? ["in a week", "en una semana"] : stage >= 2 ? ["in three days", "en tres días"] : ["tomorrow", "mañana"];

/** The hub card: one word at a time, its plain meaning, and one sentence to bring it back. */
export function comebackCardHTML(I, due, { done = null } = {}) {
  if (!due.length && !done) return "";
  const head =
    done && !due.length
      ? I.T("Every word came back.", "Todas las palabras regresaron.")
      : I.T(
          `${due.length} ${due.length === 1 ? "word" : "words"} from your missions ${due.length === 1 ? "is" : "are"} ready to come back.`,
          `${due.length} ${due.length === 1 ? "palabra" : "palabras"} de tus misiones ${due.length === 1 ? "está lista" : "están listas"} para volver.`,
        );
  return html`<section class="fl-cb" aria-labelledby="flCbTitle" tabindex="-1" data-fl-comeback>
    <header class="fl-cb-head">
      <p class="fl-kicker">${icon("growth")} ${I.T("Words that come back", "Palabras que regresan")}</p>
      <h2 id="flCbTitle">${head}</h2>
      <p class="fl-cb-lede">${I.T(
        "Use one of your own mission words in a sentence. It helps your memory hold on to it.",
        "Usa una palabra de tu misión en una oración. Tu memoria la recordará mejor.",
      )}</p>
    </header>
    ${
      done
        ? html`<p class="fl-cb-done">${icon("sparkle")} ${I.T(
            `Back: “${done.word}”. It will return ${done.next}.`,
            `Volvió: «${done.word}». Regresará ${done.next}.`,
          )}</p>`
        : ""
    }
    ${
      due.length
        ? html`${due.slice(0, 1).map(
            (w) => html`<div class="fl-cb-word" data-fl-cb-word="${w.key}">
              <p class="fl-cb-term">
                <strong lang="en">${w.vocab.word}</strong>
                <span class="fl-cb-from">${I.T("From:", "De:")} ${I.T(w.missionTitle.en, w.missionTitle.es)}</span>
                <button type="button" class="fl-mini-btn" data-fl-cb-hear="${w.vocab.word}">${icon("volume")}<span class="visually-hidden">${I.S("Hear the word and its meaning", "Escuchar la palabra y su significado")}</span></button>
              </p>
              <p class="fl-cb-def">${I.T(w.vocab.def.en, w.vocab.def.es)}</p>
              <label class="fl-cb-label" for="flCbInput">${I.S(`Write a sentence with “${w.vocab.word}”.`, `Escribe una oración con «${w.vocab.word}».`)}</label>
              <textarea id="flCbInput" class="fl-textarea" rows="2" data-fl-cb-input placeholder="${I.S("Use the word in your own sentence…", "Usa la palabra en tu propia oración…")}"></textarea>
              <div class="fl-action-row">
                <button type="button" class="fl-primary-btn" data-fl-cb-check="${w.key}">${I.T("Bring it back", "Traerla de vuelta")}</button>
                <button type="button" class="fl-secondary-btn fl-quiet-btn" data-fl-cb-later="${w.key}">${I.T("Not now", "Ahora no")}</button>
              </div>
              <p class="fl-cb-msg" role="status" data-fl-cb-msg></p>
            </div>`,
          )}${due.length > 1 ? html`<p class="fl-cb-left">${I.T(`${due.length - 1} more waiting after this one.`, `${due.length - 1} más esperando después de esta.`)}</p>` : ""}`
        : ""
    }
    <p class="fl-cb-note">${I.T(
      "Nothing here is scored, and nothing leaves this device.",
      "Nada aquí se califica y nada sale de este dispositivo.",
    )}</p>
  </section>`;
}

/** What to say for the word itself: the word, then its meaning, so listening to it teaches it. */
export const listenText = (vocab) => `${vocab.word}. ${vocab.def?.en || ""}`.trim();

export const nextGapText = (stage, I) => I.S(...nextGapLabel(stage));
