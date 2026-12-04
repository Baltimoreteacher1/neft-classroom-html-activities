// Sentence Frame Builder logic (teacher-tools/sentence-frames/frames-logic.js): pure functions, no DOM, no storage.
import { BANDS, FUNCTIONS } from "./frames-data.js";

export const BLANK = "____";
const MAX_WORDS = 24;
const MAX_FRAMES = 12;
const MAX_SETS = 40;

const clean = (s, n = 200) =>
  String(s ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, n);

export const findFunction = (id) => FUNCTIONS.find((f) => f.id === id) || FUNCTIONS[0];
export const findBand = (id) => BANDS.find((b) => b.id === id) || BANDS[1];

/** "ice, water; melts" or one word per line -> ["ice", "water", "melts"] (deduped, capped). */
export function parseWords(text) {
  const seen = new Set();
  const out = [];
  for (const w of String(text ?? "").split(/[,;\n]/)) {
    const word = clean(w, 40);
    const key = word.toLowerCase();
    if (!word || seen.has(key)) continue;
    seen.add(key);
    out.push(word);
    if (out.length >= MAX_WORDS) break;
  }
  return out;
}

/** Puts the topic name and first two topic words into a template; a missing one becomes a blank. */
export function fillFrame(template, { topic = "", words = [] } = {}) {
  const text = String(template)
    .replace(/\{topic\}/g, clean(topic, 60) || BLANK)
    .replace(/\{w1\}/g, words[0] || BLANK)
    .replace(/\{w2\}/g, words[1] || BLANK);
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function suggestedFrames({ fn, band, topic, words }) {
  const templates = findFunction(fn).bands[findBand(band).id].frames;
  return templates.map((t) => fillFrame(t, { topic, words }));
}

/** Teacher's topic words first, then the function words for the level band. */
export function suggestedBank({ fn, band, words }) {
  const fnWords = findFunction(fn).bands[findBand(band).id].words;
  const seen = new Set();
  return [...words, ...fnWords].filter((w) => {
    const k = w.toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

export function defaultTitle({ fn, band, topic }) {
  const parts = [findFunction(fn).label, findBand(band).label];
  if (clean(topic, 60)) parts.push(clean(topic, 60));
  return parts.join(" - ");
}

/** The sheet as plain text, ready to paste into a slide, doc, or message. */
export function toText({ title, frames, bank }) {
  const lines = [clean(title, 120), ""];
  for (const f of frames) if (clean(f)) lines.push(`- ${clean(f)}`);
  if (bank.length) lines.push("", `Word bank: ${bank.join(", ")}`);
  return lines.join("\n");
}

export function normalizeSet(raw) {
  const fn = findFunction(raw?.fn).id;
  const band = findBand(raw?.band).id;
  const list = (v) => (Array.isArray(v) ? v : []);
  return {
    id:
      clean(raw?.id, 40) ||
      `set${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    name: clean(raw?.name, 80) || defaultTitle({ fn, band, topic: raw?.topic }),
    fn,
    band,
    topic: clean(raw?.topic, 60),
    words: parseWords(list(raw?.words).join(",")),
    frames: list(raw?.frames)
      .map((f) => clean(f))
      .filter(Boolean)
      .slice(0, MAX_FRAMES),
    bank: parseWords(list(raw?.bank).join(",")),
    savedAt: Number(raw?.savedAt) || 0,
  };
}

export function normalizeSets(raw) {
  return (Array.isArray(raw) ? raw : []).map(normalizeSet).slice(0, MAX_SETS);
}

/** Adds or replaces (same id) a saved set, newest first. Returns { sets, full }. */
export function upsertSet(sets, set) {
  const rest = sets.filter((s) => s.id !== set.id);
  if (rest.length >= MAX_SETS) return { sets, full: true };
  return { sets: [set, ...rest], full: false };
}
