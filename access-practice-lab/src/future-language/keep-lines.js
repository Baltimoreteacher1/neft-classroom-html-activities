// Future Language Lab: the lines a student keeps.
//
// At the end of a mission the student may keep one line: the sentence they are proudest of. It is saved on this
// device only and shown in the Language Passport with the mission it came from, so the student leaves the lab with
// words of their own to show a family member. Nothing is scored, ranked or shared.
//
// Pure logic first (Node tests import it), then markup. Colors: navy, teal, amber. No purple.

import { html, safeJson, storage } from "../util.js";

export const LINES_KEY = "accessPracticeLab:v1:flBestLines";
export const MAX_LINES = 12;
const MAX_TEXT = 500;

export function cleanLines(raw) {
  const list = Array.isArray(raw?.lines) ? raw.lines : [];
  const lines = [];
  for (const entry of list) {
    if (!entry || typeof entry !== "object") continue;
    const missionId = typeof entry.missionId === "string" ? entry.missionId.slice(0, 60) : "";
    const text = typeof entry.text === "string" ? entry.text.trim().slice(0, MAX_TEXT) : "";
    const at = typeof entry.at === "string" ? entry.at.slice(0, 40) : "";
    if (!missionId || !text) continue;
    if (lines.some((l) => l.text === text)) continue;
    lines.push({ missionId, text, at });
  }
  return { v: 1, lines: lines.slice(0, MAX_LINES) };
}

export function loadLines(read = (k) => storage.get(k)) {
  return cleanLines(safeJson(read(LINES_KEY), null));
}

export function saveLines(store, write = (k, v) => storage.set(k, v)) {
  try {
    write(LINES_KEY, JSON.stringify(cleanLines(store)));
    return true;
  } catch {
    return false;
  }
}

/** Newest first; keeping the same line twice changes nothing, and the oldest line falls off at the cap. */
export function addLine(store, { missionId, text, at = new Date().toISOString() }) {
  const clean = cleanLines(store);
  const line = String(text || "").trim().slice(0, MAX_TEXT);
  if (!line || !missionId) return clean;
  const without = clean.lines.filter((l) => l.text !== line);
  return { v: 1, lines: [{ missionId, text: line, at }, ...without].slice(0, MAX_LINES) };
}

/** Remove by the exact line text (two kept lines can share a mission). */
export function dropLine(store, text) {
  const clean = cleanLines(store);
  return { v: 1, lines: clean.lines.filter((l) => l.text !== text) };
}

export const hasLine = (store, text) => cleanLines(store).lines.some((l) => l.text === text);

/**
 * The line worth keeping from a mission: the answer the student just wrote to the new challenge (the line on screen
 * when they press the button), otherwise their revision, otherwise the draft they tested.
 */
export function lineToKeep(draft, transferDraft = "") {
  const candidates = [transferDraft, draft?.revisedDraft, draft?.draft];
  const found = candidates.map((c) => String(c || "").trim()).find((c) => c.length > 0);
  return (found || "").slice(0, MAX_TEXT);
}

/** The Passport section. `missionFor` resolves the mission so its title and system can be shown. */
export function linesHTML(I, store, missionFor = () => null) {
  const { lines } = cleanLines(store);
  if (!lines.length) return "";
  return html`<section class="fl-kept" aria-labelledby="flKeptTitle">
    <h3 id="flKeptTitle" tabindex="-1">${I.T("Lines I kept", "Líneas que guardé")}</h3>
    <p class="fl-kept-lede">${I.T(
      "Words you chose to keep from your missions. They stay on this device.",
      "Palabras que elegiste guardar de tus misiones. Se quedan en este dispositivo.",
    )}</p>
    <ul class="fl-kept-list" role="list">
      ${lines.map((l) => {
        const mission = missionFor(l.missionId);
        return html`<li class="fl-kept-line">
          <blockquote dir="auto">“${l.text}”</blockquote>
          <div class="fl-kept-foot">
            <span class="fl-kept-from">${mission ? I.T(mission.title.en, mission.title.es) : l.missionId}</span>
            <button type="button" class="fl-mini-btn" data-fl-drop-line="${l.text}">${I.T("Remove", "Quitar")}</button>
          </div>
        </li>`;
      })}
    </ul>
  </section>`;
}
