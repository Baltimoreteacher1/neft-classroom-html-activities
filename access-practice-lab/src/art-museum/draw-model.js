// Pure logic for the Draw-your-version studio upgrades: art-word stickers, shape stamps, mirror painting, the rainbow
// brush, and the "art words you used" meter. No DOM, no storage. Positions are in the 800x600 canvas.
import { artWordsIn } from "./studio-model.js";

export const CANVAS_W = 800;
export const CANVAS_H = 600;
/** Most word stickers a picture keeps in its saved record. */
export const MAX_WORDS = 12;

/** Shape stamps a learner can press onto the picture: emoji drawn with the canvas's own text. */
export const STAMPS = Object.freeze([
  { id: "star", glyph: "⭐", en: "Star", es: "Estrella" },
  { id: "heart", glyph: "❤️", en: "Heart", es: "Corazón" },
  { id: "sun", glyph: "☀️", en: "Sun", es: "Sol" },
  { id: "flower", glyph: "🌸", en: "Flower", es: "Flor" },
  { id: "leaf", glyph: "🍃", en: "Leaf", es: "Hoja" },
  { id: "bird", glyph: "🐦", en: "Bird", es: "Pájaro" },
]);

/** The artwork's own vocabulary as chips: { en, es, pic }, without repeats, in the artwork's order. */
export function wordBank(vocab) {
  const seen = new Set();
  const out = [];
  for (const v of Array.isArray(vocab) ? vocab : []) {
    const en = String(v?.en || "").trim();
    if (!en || seen.has(en.toLowerCase())) continue;
    seen.add(en.toLowerCase());
    out.push({ en, es: String(v?.es || ""), pic: String(v?.pic || "") });
  }
  return out;
}

/** Keep a canvas point on the canvas. */
export function clampPoint(x, y) {
  const c = (n, hi) => Math.max(0, Math.min(hi, Number.isFinite(+n) ? +n : 0));
  return { x: c(x, CANVAS_W), y: c(y, CANVAS_H) };
}

/** The mirrored copy of a point across the picture's vertical centre line. */
export const mirrorPoint = (p) => ({ x: CANVAS_W - p.x, y: p.y });

/** A rainbow colour for the nth mark: hue turns 12 degrees per mark. */
export const rainbowColor = (n) => `hsl(${((Math.max(0, n | 0) * 12) % 360).toFixed(0)} 85% 55%)`;

/** Where the next sticker goes when the learner places it with the keyboard and no brush position is known. */
export function nextStickerSpot(count) {
  const n = Math.max(0, count | 0);
  return clampPoint(160 + (n % 4) * 160, 120 + (Math.floor(n / 4) % 4) * 120);
}

/** Add a placed word to the picture's list (no repeats, capped). */
export function addPlacedWord(prev, word) {
  const list = (Array.isArray(prev) ? prev : []).filter((w) => typeof w === "string");
  const w = String(word || "").trim().toLowerCase();
  if (!w || list.includes(w)) return list.slice(0, MAX_WORDS);
  return [...list, w].slice(0, MAX_WORDS);
}

/** The placed-words list as stored. */
export function cleanPlacedWords(raw) {
  const out = [];
  for (const w of Array.isArray(raw) ? raw : []) {
    if (typeof w !== "string") continue;
    const t = w.trim().toLowerCase().slice(0, 24);
    if (t && !out.includes(t)) out.push(t);
  }
  return out.slice(0, MAX_WORDS);
}

/**
 * Which of the artwork's words the learner has used so far, by writing them or by placing them on the picture.
 * Returns { used: [en], missing: [en], total }.
 */
export function wordMeter(bank, text, placed, artId) {
  const written = new Set(artWordsIn(text, [artId]).map((h) => h.word.toLowerCase()));
  const stuck = new Set((Array.isArray(placed) ? placed : []).map((w) => String(w).toLowerCase()));
  const used = [];
  const missing = [];
  for (const b of bank) {
    (written.has(b.en.toLowerCase()) || stuck.has(b.en.toLowerCase()) ? used : missing).push(b.en);
  }
  return { used, missing, total: bank.length };
}

/** The meter's short sentence for screen readers and the page. */
export function meterLine(m, lang) {
  if (!m.total) return "";
  const all = m.used.length === m.total;
  if (lang === "es")
    return `Palabras de arte usadas: ${m.used.length} de ${m.total}.${all ? " ¡Usaste todas!" : ""}`;
  return `Art words used: ${m.used.length} of ${m.total}.${all ? " You used them all!" : ""}`;
}
