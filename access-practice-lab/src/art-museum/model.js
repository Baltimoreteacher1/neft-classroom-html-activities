// Art Museum Tour: content model, tier logic and on-device progress. Pure functions only (no DOM), so
// tools/art-museum.test.mjs can prove the rules that matter:
//   - every grade band has its own rooms, art, vocabulary, language functions and task demand;
//   - the THINKING a task asks for is identical at all three tiers: tiers change English support, never the question;
//   - Tier 1 = light (the question and a starter), Tier 2 = sentence frames + word bank,
//     Tier 3 = frames + picture/word supports + an English/Spanish bridge + read-aloud;
//   - a spoken take or a written answer both count, and the written check asks for the same move at every tier.
// Spanish in this tour is a draft that still needs native-speaker review (see docs/language-platform/art-museum-tour.md).
import { BANDS_CONTENT } from "./content.js";
import { cleanDomains, cleanFound } from "./studio-model.js";
import { cleanPlacedWords } from "./draw-model.js";
import { QUESTION_KINDS } from "./interview-model.js";
import { cleanHolo } from "./holo-model.js";
import { cleanCurator } from "./curator-state.js";
import { FUNCTIONS, SCENES, TASK_KINDS } from "./frames.js";

export const GRADE_BANDS = Object.freeze(["K", "1", "2-3", "3-5", "6-8"]);
export const TIER_IDS = Object.freeze([1, 2, 3]);
export const TIERS = Object.freeze({
  1: {
    id: 1,
    en: "Tier 1: light support",
    es: "Nivel 1: poco apoyo",
    shortEn: "Light",
    shortEs: "Poco apoyo",
  },
  2: {
    id: 2,
    en: "Tier 2: frames and word bank",
    es: "Nivel 2: marcos y banco de palabras",
    shortEn: "Frames",
    shortEs: "Marcos",
  },
  3: {
    id: 3,
    en: "Tier 3: full support",
    es: "Nivel 3: apoyo completo",
    shortEn: "Full support",
    shortEs: "Apoyo completo",
  },
});

// Task demand per band: how much English a finished answer carries. Same at every tier (support fades, demand stays).
export const BAND_DEMAND = Object.freeze({
  K: { minWords: 3, targetWords: 6, adultGuided: true,
    audioFirst: true, labelEn: "Kindergarten", labelEs: "Kínder" },
  1: { minWords: 5, targetWords: 10, adultGuided: false,
    audioFirst: true, labelEn: "Grade 1", labelEs: "1.º grado" },
  "2-3": {
    minWords: 8,
    targetWords: 15,
    adultGuided: false,
    labelEn: "Grades 2–3",
    labelEs: "Grados 2–3",
  },
  "3-5": {
    minWords: 12,
    targetWords: 22,
    adultGuided: false,
    labelEn: "Grades 3–5",
    labelEs: "Grados 3–5",
  },
  "6-8": {
    minWords: 18,
    targetWords: 34,
    adultGuided: false,
    labelEn: "Grades 6–8",
    labelEs: "Grados 6–8",
  },
});

export const normalizeTier = (t) => (TIER_IDS.includes(Number(t)) ? Number(t) : 2);
export const bandContent = (band) => BANDS_CONTENT[GRADE_BANDS.includes(band) ? band : "6-8"];
export const roomOf = (band, roomId) =>
  bandContent(band).rooms.find((r) => r.id === roomId) || null;
export const artworkOf = (band, artId) =>
  bandContent(band)
    .rooms.flatMap((r) => r.artworks)
    .find((a) => a.id === artId) || null;
export const allTasks = (band) => bandContent(band).rooms.flatMap((r) => r.tasks);

/**
 * The supports one task offers at one tier. `question` and `kind` never depend on the tier.
 * Returns plain data; the view decides how it looks.
 */
export function supportsFor(band, task, tier) {
  const t = normalizeTier(tier);
  const fn = FUNCTIONS[band][task.kind];
  const room = bandContent(band).rooms.find((r) => r.tasks.includes(task));
  const arts = task.art.map((id) => room.artworks.find((a) => a.id === id));
  const words = arts
    .flatMap((a) => a.vocab)
    .filter((w, i, list) => list.findIndex((v) => v.en === w.en) === i);
  return {
    kind: task.kind,
    question: task.question,
    functionName: fn.name,
    starter: t === 1 ? fn.starter : null,
    frames: t >= 2 ? fn.frames : [],
    wordBank: t >= 2 ? [...words.map((w) => ({ en: w.en, es: w.es })), ...fn.connectors] : [],
    pictureWords: t === 3 ? words.map((w) => ({ en: w.en, es: w.es, pic: w.pic })) : [],
    bridge: t === 3 ? { question: task.question, frames: fn.frames } : null,
    // Read-aloud is a Tier 3 support; K and Grade 1 are audio-first, so they can always hear the question.
    readAloud: t === 3 || Boolean(BAND_DEMAND[band]?.audioFirst),
  };
}

const WORD = /[A-Za-zÀ-ÿ']+/g;
export const countWords = (text) => (String(text || "").match(WORD) || []).length;

/**
 * Check a written answer. The same move is asked at every tier: a description needs detail words, a comparison
 * needs a comparing word, an opinion needs a reason, a story needs a time-order word. Word count follows the band.
 * Returns { ok, words, minWords, missing } where `missing` names what to add ("words" | the move).
 */
export function reviewWriting(band, task, text) {
  const demand = BAND_DEMAND[band] || BAND_DEMAND["6-8"];
  const words = countWords(text);
  const lower = ` ${String(text || "")
    .toLowerCase()
    .replace(/[^a-z' ]+/g, " ")} `;
  const move = FUNCTIONS[band][task.kind].move;
  const hasMove = move.markers.some((m) => lower.includes(` ${m} `));
  const missing = [];
  if (words < demand.minWords) missing.push("words");
  if (!hasMove) missing.push(move.id);
  return {
    ok: missing.length === 0,
    words,
    minWords: demand.minWords,
    targetWords: demand.targetWords,
    missing,
    move,
  };
}

// ── progress (device only) ────────────────────────────────────────────────────────────────────────────────────────
export const STORE_PREFIX = "accessPracticeLab:v1:art-museum:";
export const MAX_TEXT = 1200;

export const REMIX_KEYS = Object.freeze(["warm", "light", "focus", "color"]);
const clampInt = (n, lo, hi) => Math.max(lo, Math.min(hi, Math.round(Number(n) || 0)));
const ids = (list, valid) => [...new Set((Array.isArray(list) ? list : []).filter((id) => valid.has(id)))];

/** Everything the Gallery Lab saves, rebuilt from storage: unknown ids and out-of-range values are dropped. */
export function cleanLab(band, raw) {
  const src = raw && typeof raw === "object" ? raw : {};
  const artIds = new Set(bandContent(band).rooms.flatMap((r) => r.artworks.map((a) => a.id)));
  const sceneIds = new Set((SCENES[band] || []).map((sc) => sc.id));
  const remix = {};
  for (const [id, v] of Object.entries(src.remix || {})) {
    if (!artIds.has(id) || !v || typeof v !== "object") continue;
    remix[id] = {
      ...Object.fromEntries(REMIX_KEYS.map((k) => [k, clampInt(v[k], -100, 100)])),
      text: typeof v.text === "string" ? v.text.slice(0, MAX_TEXT) : "",
      wrote: v.wrote === true,
    };
  }
  const mystery = src.mystery && typeof src.mystery === "object" ? src.mystery : {};
  const barrier = src.barrier && typeof src.barrier === "object" ? src.barrier : {};
  const match = src.match && typeof src.match === "object" ? src.match : {};
  const hunt = src.hunt && typeof src.hunt === "object" ? src.hunt : {};
  const exhibit = src.exhibit && typeof src.exhibit === "object" ? src.exhibit : {};
  const chat = src.chat && typeof src.chat === "object" ? src.chat : {};
  const themeIds = new Set(["calm", "bright", "story"]);
  const doneExhibit = {};
  for (const [id, v] of Object.entries(exhibit.done || {})) {
    if (!themeIds.has(id) || !v || typeof v !== "object") continue;
    doneExhibit[id] = { picks: ids(v.picks, artIds).slice(0, 3), text: typeof v.text === "string" ? v.text.slice(0, MAX_TEXT) : "" };
  }
  const day = (d) => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d);
  const quest = (d) => typeof d === "string" && /^\d{4}-\d{2}-\d{2}:[a-z]{3,10}$/.test(d);
  return {
    match: { done: ids(match.done, new Set(["r1", "r2", "r3"])), moves: clampInt(match.moves, 0, 99999) },
    hunt: { done: ids(hunt.done, artIds) },
    exhibit: { done: doneExhibit },
    chat: { done: ids(chat.done, artIds) },
    days: [...new Set((Array.isArray(src.days) ? src.days : []).filter(day))].slice(-60),
    questDone: [...new Set((Array.isArray(src.questDone) ? src.questDone : []).filter(quest))].slice(-60),
    looked: ids(src.looked, artIds),
    found: cleanFound(src.found, artIds),
    interview: Object.fromEntries(
      Object.entries(src.interview && typeof src.interview === "object" ? src.interview : {})
        .filter(([id, v]) => artIds.has(id) && Array.isArray(v))
        .map(([id, v]) => [id, QUESTION_KINDS.filter((k) => v.includes(k))])
        .filter(([, v]) => v.length),
    ),
    drawn: Object.fromEntries(
      Object.entries(src.drawn && typeof src.drawn === "object" ? src.drawn : {})
        .filter(([id, v]) => artIds.has(id) && v && typeof v === "object")
        .map(([id, v]) => [id, { text: typeof v.text === "string" ? v.text.slice(0, MAX_TEXT) : "", wrote: v.wrote === true, words: cleanPlacedWords(v.words) }]),
    ),
    domains: cleanDomains(src.domains, new Set(bandContent(band).rooms.map((r) => r.id))),
    warm: cleanWarm(src.warm, new Set(allTasks(band).map((t) => t.id))),
    holo: cleanHolo(src.holo, artIds),
    curator: cleanCurator(src.curator),
    mystery: { solved: ids(mystery.solved, artIds), points: clampInt(mystery.points, 0, 999), tries: clampInt(mystery.tries, 0, 9999) },
    barrier: { done: ids(barrier.done, sceneIds), tries: clampInt(barrier.tries, 0, 9999) },
    remix,
    maxTier: normalizeTier(src.maxTier || 1),
    faded: src.faded === true,
  };
}

/** The warm-up record as stored: { [taskId]: ["listen" | "read"] }, only real tasks. */
export function cleanWarm(raw, taskIds) {
  const src = raw && typeof raw === "object" ? raw : {};
  const out = {};
  for (const [id, list] of Object.entries(src)) {
    if (!taskIds.has(id) || !Array.isArray(list)) continue;
    const clean = ["listen", "read"].filter((d) => list.includes(d));
    if (clean.length) out[id] = clean;
  }
  return out;
}

/** Rebuild progress from whatever was stored, dropping anything that does not belong to this band. */
export function cleanProgress(band, raw) {
  const ids = new Set(allTasks(band).map((t) => t.id));
  const src = raw && typeof raw === "object" ? raw : {};
  const tasks = {};
  for (const [id, v] of Object.entries(src.tasks || {})) {
    if (!ids.has(id) || !v || typeof v !== "object") continue;
    tasks[id] = {
      spoke: v.spoke === true,
      wrote: v.wrote === true,
      text: typeof v.text === "string" ? v.text.slice(0, MAX_TEXT) : "",
      tier: normalizeTier(v.tier),
    };
  }
  return { tier: normalizeTier(src.tier), tasks, lab: cleanLab(band, src.lab) };
}

export const isDone = (entry) => Boolean(entry && (entry.spoke || entry.wrote));

export function markTask(progress, taskId, { spoke = false, wrote = false, text, tier } = {}) {
  const prev = progress.tasks[taskId] || {
    spoke: false,
    wrote: false,
    text: "",
    tier: progress.tier,
  };
  const next = {
    spoke: prev.spoke || spoke,
    wrote: prev.wrote || wrote,
    text: typeof text === "string" ? text.slice(0, MAX_TEXT) : prev.text,
    tier: normalizeTier(tier ?? prev.tier),
  };
  return { ...progress, tasks: { ...progress.tasks, [taskId]: next } };
}

export function roomProgress(band, roomId, progress) {
  const room = roomOf(band, roomId);
  const done = room ? room.tasks.filter((t) => isDone(progress.tasks[t.id])).length : 0;
  return { done, total: room ? room.tasks.length : 0 };
}

/** Structural validation of one band's content; returns a list of errors (empty = valid). */
export function validateBand(band) {
  const errors = [];
  const c = BANDS_CONTENT[band];
  if (!c) return [`No content for band ${band}`];
  const bi = (o, where) => {
    if (!o || typeof o.en !== "string" || !o.en.trim() || typeof o.es !== "string" || !o.es.trim())
      errors.push(`${where}: needs en and es`);
    else if (o.en.trim() === o.es.trim()) errors.push(`${where}: Spanish copies English`);
  };
  bi(c.welcome, `${band} welcome`);
  if (!Array.isArray(c.rooms) || c.rooms.length < 2) errors.push(`${band}: needs at least 2 rooms`);
  for (const room of c.rooms || []) {
    bi(room.title, `${room.id} title`);
    if (room.artworks.length !== 2) errors.push(`${room.id}: needs exactly 2 artworks`);
    for (const art of room.artworks) {
      bi(art.title, `${art.id} title`);
      bi(art.alt, `${art.id} alt`);
      bi(art.movement, `${art.id} movement`);
      bi(art.card, `${art.id} card`);
      if (typeof art.draw !== "function") errors.push(`${art.id}: no drawing`);
      if (!art.vocab || art.vocab.length < 4)
        errors.push(`${art.id}: needs at least 4 vocabulary words`);
      for (const w of art.vocab || []) {
        if (!w.en || !w.es || !w.pic)
          errors.push(`${art.id}: vocabulary ${w.en || "?"} needs en, es and pic`);
      }
    }
    const kinds = room.tasks.map((t) => t.kind).sort();
    if (kinds.join() !== [...TASK_KINDS].sort().join())
      errors.push(`${room.id}: needs one task of each kind (${TASK_KINDS.join(", ")})`);
    for (const t of room.tasks) {
      bi(t.question, `${t.id} question`);
      if (!t.art.length || t.art.some((id) => !room.artworks.some((a) => a.id === id)))
        errors.push(`${t.id}: art must be in its room`);
      if (t.kind === "compare" && t.art.length !== 2)
        errors.push(`${t.id}: compare needs both artworks`);
    }
  }
  return errors;
}
