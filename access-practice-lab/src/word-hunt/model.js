// Home Word Hunt · pure model (no DOM, no network). tools/word-hunt.test.mjs imports it in Node.
//
// The detector reports COCO labels with a score. Only a label on the authored allowlist (content/word-hunt/words.json)
// at or above MIN_CONFIDENCE can become a suggestion, and the learner still confirms it ("Is it a cup?") before it
// is named or collected. "person" and every excluded label are rejected before anything else looks at them.

export const MIN_CONFIDENCE = 0.6;
/** Rejected whatever the words file says: people are never named or tracked; weapons-adjacent items never taught. */
export const ALWAYS_REJECTED = Object.freeze(["person", "knife", "baseball bat"]);
/** Frames in a row that must agree before a suggestion appears (about half a second at 4 fps). */
export const STABLE_FRAMES = 2;
export const STORE_KEY = "accessPracticeLab:v1:word-hunt";

const norm = (label) =>
  String(label ?? "")
    .trim()
    .toLowerCase();

/** Index the words file once: label -> word, id -> word, mission -> words. Throws on a malformed file. */
export function buildIndex(data) {
  if (!data || !Array.isArray(data.words) || !Array.isArray(data.missions))
    throw new Error("word-hunt: words.json needs words[] and missions[]");
  const threshold = Math.max(MIN_CONFIDENCE, Number(data.minConfidence) || MIN_CONFIDENCE);
  const excluded = new Set([
    ...ALWAYS_REJECTED,
    ...(data.excluded || []).map((e) => norm(e.label)),
  ]);
  const byLabel = new Map();
  const byId = new Map();
  for (const w of data.words) {
    const label = norm(w.label);
    if (!label || excluded.has(label)) continue;
    byLabel.set(label, w);
    byId.set(w.id, w);
  }
  const missions = data.missions.map((m) => ({
    ...m,
    wordIds: m.free
      ? [...byId.keys()]
      : data.words.filter((w) => w.missions?.includes(m.id)).map((w) => w.id),
    sceneIds: data.words.filter((w) => w.missions?.includes(m.id)).map((w) => w.id),
  }));
  return { threshold, excluded, byLabel, byId, missions, words: [...byId.values()] };
}

/** The word for one detection, or null when the label is rejected, unknown or below the threshold. */
export function acceptDetection(index, label, score) {
  const key = norm(label);
  if (!key || index.excluded.has(key)) return null;
  const word = index.byLabel.get(key);
  if (!word) return null;
  return Number(score) >= index.threshold ? word : null;
}

/**
 * Turn one frame's detections into at most one suggestion.
 * `memory` carries { label, frames } between frames; `skip` is a set of labels the learner just said "Not quite" to.
 * Returns { word, memory }; word is null until the same allowed label has led STABLE_FRAMES frames in a row.
 */
export function pickCandidate(
  index,
  detections,
  memory = { label: "", frames: 0 },
  skip = new Set(),
) {
  let best = null;
  for (const det of detections || []) {
    const cat = det?.categories?.[0] || det;
    const label = norm(cat?.categoryName ?? cat?.label);
    if (skip.has(label)) continue;
    const word = acceptDetection(index, label, cat?.score);
    if (word && (!best || cat.score > best.score)) best = { word, label, score: cat.score };
  }
  if (!best) return { word: null, memory: { label: "", frames: 0 } };
  const frames = memory.label === best.label ? memory.frames + 1 : 1;
  return {
    word: frames >= STABLE_FRAMES ? best.word : null,
    memory: { label: best.label, frames },
  };
}

/** "5 of 8" for a mission: found ids that belong to it. */
export function missionProgress(mission, found) {
  const total = mission.wordIds.length;
  const done = mission.wordIds.filter((id) => found?.[id]).length;
  return { done, total, complete: total > 0 && done === total };
}

/** Device record: which words were found, how, and which joined word review. No image, frame or label log is kept. */
export function normalizeState(raw) {
  const out = { v: 1, found: {}, mission: "kitchen" };
  if (!raw || typeof raw !== "object") return out;
  if (typeof raw.mission === "string") out.mission = raw.mission.slice(0, 20);
  for (const [id, rec] of Object.entries(raw.found || {})) {
    if (!/^[a-z0-9-]{1,30}$/.test(id) || !rec || typeof rec !== "object") continue;
    out.found[id] = { at: Number(rec.at) || 0, via: rec.via === "camera" ? "camera" : "picture" };
  }
  return out;
}

export function markFound(state, wordId, via, now = Date.now()) {
  if (state.found[wordId]) return { state, isNew: false };
  return {
    state: {
      ...state,
      found: {
        ...state.found,
        [wordId]: { at: now, via: via === "camera" ? "camera" : "picture" },
      },
    },
    isNew: true,
  };
}

/** A Living Dictionary entry (src/vocab-ecosystem) for one found word; a stable id so adding twice never duplicates. */
export function reviewEntryFor(word, now = Date.now()) {
  return {
    id: `ld-wordhunt-${word.id}`,
    vocabId: "",
    word: word.en,
    partOfSpeech: "noun",
    simpleDefinition: word.frameEn,
    exampleSentence: word.frameEn,
    homeLanguage: "Spanish",
    homeTranslation: word.es,
    subject: "My Words",
    gradeBand: "All",
    tier: "Custom",
    source: "Home Word Hunt",
    mastery: "new",
    createdAtMs: now,
    updatedAtMs: now,
  };
}
