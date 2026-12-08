// Pure logic for the two Art Museum games. No DOM, no storage.
//  - Mystery Artwork: clues come from the artwork's own description, one sentence at a time.
//  - Describe-to-Draw: the learner describes a hidden scene; a forgiving parser draws what it understood.
// Same task at every tier: Tier 1 shows the picture words, Tier 2 adds sentence starters, Tier 3 adds read-aloud.
// Spanish is a draft for native-speaker review.
import { artworkOf, bandContent } from "./model.js";
import { BAND_GAME, GAME_COLORS, GAME_SHAPES, SCENES } from "./frames.js";

// ── Mystery Artwork ──────────────────────────────────────────────────────────────────────────────────────────────
const sentences = (s) => String(s || "").split(/(?<=[.!?])\s+/).map((x) => x.trim()).filter(Boolean);
const STOP = new Set("a an the and of in on at to is are with this that it its for by as from or".split(" "));
export const contentWords = (text) =>
  String(text || "").toLowerCase().replace(/[^a-z' ]+/g, " ").split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));

/** Clues for one artwork, easiest-to-guess last. The last clue names the movement/style. */
export function mysteryClues(band, artId) {
  const art = artworkOf(band, artId);
  if (!art) return [];
  const en = sentences(art.alt.en);
  const es = sentences(art.alt.es);
  const phrases = (t, re = /,\s+(?:and\s+)?/) => t.replace(/\.$/, "").split(re).map((x) => x.trim()).filter(Boolean);
  const cap = (t) => `${t.charAt(0).toUpperCase()}${t.slice(1)}.`;
  const clues = [];
  en.forEach((sentence, i) => {
    const e = phrases(sentence);
    const spanish = phrases(es[i] || es[es.length - 1] || sentence, /,\s+(?:y\s+)?|\s+y\s+(?=(?:un|una|unos|unas|el|la|los|las)\s)/);
    if (e.length === spanish.length) e.forEach((x, k) => clues.push({ en: cap(x), es: cap(spanish[k]) }));
    else clues.push({ en: sentence, es: es[i] || sentence });
  });
  const w = art.vocab?.[0];
  if (w) clues.push({ en: `One word for this artwork: ${w.en}.`, es: `Una palabra para esta obra: ${w.es}.` });
  clues.push({ en: `It is in the style of: ${art.movement.en}.`, es: `Está en el estilo de: ${art.movement.es}.` });
  return clues;
}
export const mysteryPoints = (cluesSeen, total) => Math.max(1, total - cluesSeen + 1);

/** The reason must reuse a content word from the clues the learner has seen (evidence, not a guess). */
export function checkReason(band, artId, cluesSeen, text) {
  const seen = mysteryClues(band, artId).slice(0, cluesSeen).map((c) => c.en).join(" ");
  const pool = new Set(contentWords(seen));
  const used = contentWords(text).filter((w) => pool.has(w));
  return { ok: used.length > 0, used: [...new Set(used)] };
}
/** A model reason built from the first clue, so tests can prove the check accepts it. */
export const modelReason = (band, artId) => {
  const c = mysteryClues(band, artId)[0];
  return c ? `I picked it because ${c.en.replace(/\.$/, "").toLowerCase()}.` : "";
};

// ── Describe-to-Draw ─────────────────────────────────────────────────────────────────────────────────────────────
const ROW = { top: 0, upper: 0, bottom: "last", lower: "last" };
const COL = { left: 0, right: "last" };
const AMBIG = new Set(["middle", "center", "centre"]);
const NUM = { one: 1, two: 2, three: 3 };
const WORDS_SHAPE = { circle: "circle", circles: "circle", square: "square", squares: "square", triangle: "triangle", triangles: "triangle", star: "star", stars: "star" };
const WORDS_SIZE = { big: "big", large: "big", huge: "big", small: "small", little: "small", tiny: "small" };

/** Optimal-string-alignment distance, so "triangel" still reads as "triangle". */
export function editDistance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  return d[a.length][b.length];
}
const VOCAB = [
  ...Object.keys(GAME_COLORS).map((w) => ["color", w, w]),
  ...Object.entries(WORDS_SHAPE).map(([w, v]) => ["shape", w, v]),
  ...Object.entries(WORDS_SIZE).map(([w, v]) => ["size", w, v]),
];
function fuzzy(word) {
  if (word.length < 3) return null;
  for (const [kind, w, v] of VOCAB) if (w === word) return { kind, value: v };
  let best = null;
  for (const [kind, w, v] of VOCAB) {
    if (w.length < 4) continue;
    const dist = editDistance(word, w);
    if (dist <= 1 && Math.abs(word.length - w.length) <= 1 && (!best || dist < best.dist)) best = { kind, value: v, dist };
  }
  return best;
}
const place = (v, n) => (v === "last" ? n - 1 : v === "mid" ? Math.floor((n - 1) / 2) : v);

/**
 * Read a description into objects. Splits on "." "," "and" "then"; each chunk becomes one object with the
 * color / shape / size it names and a cell from its position words (top/bottom/left/right/middle).
 */
export function parseDescription(band, text) {
  const g = BAND_GAME[band] || BAND_GAME["6-8"];
  const chunks = String(text || "").toLowerCase().replace(/[^a-z ,.;]/g, " ").split(/[.;,]|\band\b|\bthen\b/).map((c) => c.trim()).filter(Boolean);
  const out = [];
  for (const chunk of chunks) {
    const o = { color: null, shape: null, size: null, r: null, c: null };
    let mid = 0;
    for (const word of chunk.split(/\s+/)) {
      const f = fuzzy(word);
      if (f) o[f.kind] = f.value;
      else if (word in ROW) o.r = place(ROW[word], g.rows);
      else if (word in COL) o.c = place(COL[word], g.cols);
      else if (AMBIG.has(word)) mid++;
    }
    if (mid) {
      if (o.r === null && (o.c !== null || mid > 1 || g.cols === 1)) o.r = place("mid", g.rows);
      if (o.c === null) o.c = place("mid", g.cols);
    }
    if (o.color || o.shape) out.push(o);
  }
  return out.map((o) => ({ ...o, size: o.size || "big", r: o.r ?? (g.rows === 1 ? 0 : null), c: o.c ?? null }));
}

/** Score a parse against a target scene: per target object, found when color+shape match (size and cell when the band asks). */
export function scoreScene(band, scene, parsed) {
  const g = BAND_GAME[band] || BAND_GAME["6-8"];
  const used = new Set();
  const results = scene.objects.map((t) => {
    const idx = parsed.findIndex((p, i) => !used.has(i) && p.color === t.color && p.shape === t.shape);
    if (idx < 0) return { target: t, found: false, hints: ["object"] };
    used.add(idx);
    const p = parsed[idx];
    const hints = [];
    if (g.attrs.includes("size") && p.size !== t.size) hints.push("size");
    if (g.attrs.includes("position") && (p.r !== t.r || p.c !== t.c)) hints.push("position");
    return { target: t, found: true, hints };
  });
  const perfect = results.every((r) => r.found && r.hints.length === 0);
  return { results, perfect, found: results.filter((r) => r.found).length, total: results.length, extra: parsed.length - used.size };
}

const POS_R = (r, rows) => (rows === 1 ? "" : r === 0 ? "top" : r === rows - 1 ? "bottom" : "middle");
const POS_C = (c, cols) => (c === 0 ? "left" : c === cols - 1 ? "right" : "middle");
/** A model description of a scene, in the words the parser reads. Tests prove it reproduces its own target. */
export function modelDescription(band, scene) {
  const g = BAND_GAME[band] || BAND_GAME["6-8"];
  return scene.objects.map((o) => {
    const pos = [g.attrs.includes("position") ? POS_R(o.r, g.rows) : "", g.attrs.includes("position") || g.cols > 1 ? POS_C(o.c, g.cols) : ""].filter(Boolean).join(" ");
    const size = g.attrs.includes("size") ? `${o.size} ` : "";
    return `${size}${o.color} ${o.shape}${pos ? ` ${pos}` : ""}`;
  }).join(", ");
}

export const sceneList = (band) => SCENES[band] || [];
export const gameShapes = GAME_SHAPES;
export const gameBands = (band) => bandContent(band);
