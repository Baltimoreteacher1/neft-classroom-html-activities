// Pure logic for the gallery room's look → collect → use loop: the flashlight that discovers hidden details, the
// Word Pocket that keeps what a learner found, and the matcher that lights up the art for every art word they use.
// No DOM, no storage. Positions are in the artworks' own 400x300 drawing units (see hotspots.js).
import { HOTSPOTS } from "./hotspots.js";

export const ART_W = 400;
export const ART_H = 300;
/** The flashlight's radius in drawing units: big enough to find a detail, small enough that looking still matters. */
export const LIGHT_R = 46;
/** One arrow-key press moves the light this far (Shift moves it three times as far). */
export const LIGHT_STEP = 20;

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

/** Keep the light's centre on the picture. */
export function clampLight(x, y) {
  return {
    x: clamp(Math.round(Number(x) || 0), 0, ART_W),
    y: clamp(Math.round(Number(y) || 0), 0, ART_H),
  };
}

/** Move the light one keyboard step. Unknown keys return null so the caller can let the key through. */
export function stepLight(pos, key, big = false) {
  const d = LIGHT_STEP * (big ? 3 : 1);
  const move = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, -d], ArrowDown: [0, d] }[key];
  if (!move) return null;
  return clampLight(pos.x + move[0], pos.y + move[1]);
}

/** Indices of an artwork's detail spots that sit inside the light. */
export function spotsInLight(artId, x, y, r = LIGHT_R) {
  const spots = HOTSPOTS[artId] || [];
  const out = [];
  spots.forEach(([sx, sy], i) => {
    if ((sx - x) ** 2 + (sy - y) ** 2 <= r * r) out.push(i);
  });
  return out;
}

/** Add newly lit spots to what was already found. Returns { found, fresh } where `fresh` are the new indices. */
export function addFound(prev, lit) {
  const have = new Set(Array.isArray(prev) ? prev : []);
  const fresh = lit.filter((i) => !have.has(i));
  return { found: [...have, ...fresh].sort((a, b) => a - b), fresh };
}

/** The Word Pocket as stored: { [artId]: [spot index] }, only real artworks and real spot indices. */
export function cleanFound(raw, artIds) {
  const src = raw && typeof raw === "object" ? raw : {};
  const out = {};
  for (const [id, list] of Object.entries(src)) {
    if (!artIds.has(id) || !Array.isArray(list)) continue;
    const n = (HOTSPOTS[id] || []).length;
    const idx = [
      ...new Set(list.map(Number).filter((i) => Number.isInteger(i) && i >= 0 && i < n)),
    ].sort((a, b) => a - b);
    if (idx.length) out[id] = idx;
  }
  return out;
}

/** The words a learner has found for some artworks, in spot order, without repeats. */
export function pocketWords(found, artIds) {
  const words = [];
  for (const id of artIds) {
    for (const i of found?.[id] || []) {
      const w = HOTSPOTS[id]?.[i]?.[2];
      if (w && !words.includes(w)) words.push(w);
    }
  }
  return words;
}

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** A pattern for one art word that also accepts the everyday endings a learner writes: -s, -es, -ed, -ing. */
export function wordPattern(word) {
  const parts = word.toLowerCase().split(/\s+/).map(esc);
  const last = parts.pop();
  const stem = last.endsWith("e")
    ? `${last.slice(0, -1)}(?:e|es|ed|ing)`
    : `${last}(?:s|es|ed|ing)?`;
  return new RegExp(`(?:^|[^a-z])${[...parts, stem].join("\\s+")}(?![a-z])`, "i");
}

/**
 * Which of the artworks' detail words appear in a piece of writing.
 * Returns [{ artId, index, word }] in artwork then spot order. "reflections" lights "reflection"; "harbors" lights
 * "harbor"; "primary colors" needs both words.
 */
export function artWordsIn(text, artIds) {
  const src = String(text || "");
  if (!src.trim()) return [];
  const hits = [];
  for (const id of artIds) {
    (HOTSPOTS[id] || []).forEach(([, , word], index) => {
      if (wordPattern(word).test(src)) hits.push({ artId: id, index, word });
    });
  }
  return hits;
}

/**
 * A sentence frame for talking about a detail the light found, sized to the grade band. The frame keeps a blank on
 * purpose: the found word is offered beside it and the learner builds the sentence (some detail words are adjectives,
 * so splicing them in would print broken English). Spanish is a draft for native-speaker review.
 */
export function noticeFrame(band) {
  if (band === "K" || band === "1") return { en: "I see ___.", es: "Veo ___." };
  if (band === "2-3") return { en: "I notice ___ in the painting.", es: "Noto ___ en la pintura." };
  if (band === "3-5") return { en: "I notice ___. It helps show ___.", es: "Noto ___. Ayuda a mostrar ___." };
  return { en: "The artist uses ___ to show ___.", es: "El artista usa ___ para mostrar ___." };
}

// ── WIDA language domains a room has used ─────────────────────────────────────────────────────────────────────────
/** The four domains, with how a learner lights each one in a gallery room. Spanish is a draft. */
export const DOMAINS = Object.freeze([
  { id: "listen", icon: "👂", en: "Listening", es: "Escuchar", how: ["Hear a word or the artist.", "Escucha una palabra o al artista."] },
  { id: "speak", icon: "🗣️", en: "Speaking", es: "Hablar", how: ["Say a question or an answer.", "Di una pregunta o una respuesta."] },
  { id: "read", icon: "📖", en: "Reading", es: "Leer", how: ["Read an art word or the artist's answer.", "Lee una palabra de arte o la respuesta del artista."] },
  { id: "write", icon: "✏️", en: "Writing", es: "Escribir", how: ["Write a question or an answer.", "Escribe una pregunta o una respuesta."] },
]);
const DOMAIN_IDS = DOMAINS.map((d) => d.id);

/** Add one domain to a room's list. Returns { list, fresh }. Unknown ids are ignored. */
export function addDomain(prev, id) {
  const list = (Array.isArray(prev) ? prev : []).filter((d) => DOMAIN_IDS.includes(d));
  if (!DOMAIN_IDS.includes(id) || list.includes(id)) return { list, fresh: false };
  return { list: DOMAIN_IDS.filter((d) => d === id || list.includes(d)), fresh: true };
}

/** Numbers for the room's progress medallion (rive/progress contract): progress 0..1, level 0..3, milestones. */
export function domainView(list) {
  const n = (Array.isArray(list) ? list : []).filter((d) => DOMAIN_IDS.includes(d)).length;
  return { progress: n / 4, level: n === 0 ? 0 : n < 3 ? 1 : n < 4 ? 2 : 3, milestones: n, done: n };
}

/** A domain list as stored: { [roomId]: [domain] } for this band's rooms only. */
export function cleanDomains(raw, roomIds) {
  const src = raw && typeof raw === "object" ? raw : {};
  const out = {};
  for (const [id, list] of Object.entries(src)) {
    if (!roomIds.has(id)) continue;
    const clean = DOMAIN_IDS.filter((d) => Array.isArray(list) && list.includes(d));
    if (clean.length) out[id] = clean;
  }
  return out;
}
