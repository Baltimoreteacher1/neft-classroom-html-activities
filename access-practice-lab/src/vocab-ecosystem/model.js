// Vocabulary ecosystem · pure model.
//
// Everything here is data in, data out: no DOM, no storage, no network. The
// store, the views and the popover all use these functions, and
// tools/vocab-ecosystem.test.mjs can test them without a browser.
//
// Privacy: a Living Dictionary entry belongs to the student and stays on this
// device. Nothing in this module sends or receives a word, a name or a code.

export const BANDS = ["K-1", "2-3", "4-5", "6-8"];
export const SUBJECTS = ["ELA", "Science", "Social Studies", "Math", "Everyday", "My Words"];
export const TEACHER_SUBJECTS = ["ELA", "Science", "Social Studies", "Math", "WIDA ACCESS", "Newcomer"];
export const TIERS = ["Tier 1", "Tier 2", "Tier 3", "Custom"];
export const MASTERY = ["new", "practicing", "mastered"];
export const WIDA_USES = ["Narrate", "Inform", "Explain", "Argue", "Everyday"];
export const ENTRY_LIMIT = 500;

const text = (value, max = 400) => String(value == null ? "" : value).trim().slice(0, max);
const list = (value) => (Array.isArray(value) ? value.map((v) => text(v, 80)).filter(Boolean) : []);
const oneOf = (value, allowed, fallback) => (allowed.includes(value) ? value : fallback);

/** A vocabulary bank item with every field a popover needs, or null when it has no id or word. */
export function normalizeItem(raw) {
  if (!raw || typeof raw !== "object") return null;
  const id = text(raw.id, 80);
  const word = text(raw.word, 80);
  if (!id || !word) return null;
  const bands = list(raw.gradeBands).filter((b) => BANDS.includes(b));
  const morphology = raw.morphology && typeof raw.morphology === "object"
    ? {
        prefix: text(raw.morphology.prefix, 40),
        prefixMeaning: text(raw.morphology.prefixMeaning, 120),
        root: text(raw.morphology.root, 60),
        rootMeaning: text(raw.morphology.rootMeaning, 120),
        suffix: text(raw.morphology.suffix, 40),
        suffixMeaning: text(raw.morphology.suffixMeaning, 120),
        wordFamily: list(raw.morphology.wordFamily),
      }
    : null;
  const frames = raw.widaFrames && typeof raw.widaFrames === "object"
    ? {
        enteringEmerging: text(raw.widaFrames.enteringEmerging, 300),
        developingExpanding: text(raw.widaFrames.developingExpanding, 300),
        bridgingReaching: text(raw.widaFrames.bridgingReaching, 300),
      }
    : { enteringEmerging: "", developingExpanding: "", bridgingReaching: "" };
  return {
    id,
    word,
    syllables: text(raw.syllables, 80),
    pronunciation: text(raw.pronunciation, 80),
    partOfSpeech: oneOf(raw.partOfSpeech, ["noun", "verb", "adjective", "adverb", "phrase", "connector"], "noun"),
    tier: oneOf(raw.tier, ["Tier 1", "Tier 2", "Tier 3"], "Tier 2"),
    gradeBands: bands.length ? bands : BANDS,
    subject: oneOf(raw.subject, SUBJECTS.filter((s) => s !== "My Words"), "ELA"),
    widaUse: oneOf(raw.widaUse, WIDA_USES, "Everyday"),
    accessDomains: list(raw.accessDomains).filter((d) => ["Listening", "Reading", "Speaking", "Writing"].includes(d)),
    simpleDefinition: text(raw.simpleDefinition, 300),
    extendedDefinition: text(raw.extendedDefinition, 500),
    exampleSentence: text(raw.exampleSentence, 400),
    classroomCue: text(raw.classroomCue, 300),
    spanishTranslation: text(raw.spanishTranslation, 120),
    isCognate: raw.isCognate === true,
    cognateNote: text(raw.cognateNote, 300),
    visualKey: text(raw.visualKey || id, 80),
    imageUrl: text(raw.imageUrl, 300),
    imageAlt: text(raw.imageAlt, 300),
    morphology,
    widaFrames: frames,
    synonyms: list(raw.synonyms),
    antonyms: list(raw.antonyms),
    forms: list(raw.forms),
    source: text(raw.source, 300),
    reviewStatus: oneOf(raw.reviewStatus, ["unverified", "ai-drafted-reviewed", "teacher-reviewed", "published"], "unverified"),
    version: Number(raw.version) || 1,
  };
}

/** WIDA frame for a proficiency level (1–2, 3–4, 5–6). */
export function frameFor(item, level = "developingExpanding") {
  const frames = item?.widaFrames || {};
  if (level === "enteringEmerging" || level === 1 || level === 2) return frames.enteringEmerging;
  if (level === "bridgingReaching" || level === 5 || level === 6) return frames.bridgingReaching;
  return frames.developingExpanding;
}

/** The frame that matches a grade band when no proficiency level is set. */
export function frameForBand(item, band) {
  if (band === "K-1") return frameFor(item, "enteringEmerging");
  if (band === "6-8") return frameFor(item, "bridgingReaching");
  return frameFor(item, "developingExpanding");
}

/** A unique word-sense id. "bank-v1:observe" vs a second sense "bank-v1:observe#2". */
export function senseId(item, sense = 1) {
  return `${item.id}${sense > 1 ? `#${sense}` : ""}`;
}

/** Build a dictionary entry from a bank word. */
export function entryFromItem(item, { source = "", homeLanguage = "Spanish", gradeBand = "", now = Date.now() } = {}) {
  return normalizeEntry({
    id: `ld-${senseId(item)}`,
    vocabId: senseId(item),
    word: item.word,
    partOfSpeech: item.partOfSpeech,
    simpleDefinition: item.simpleDefinition,
    exampleSentence: item.exampleSentence,
    personalNote: "",
    homeLanguage,
    homeTranslation: homeLanguage === "Spanish" ? item.spanishTranslation : "",
    subject: item.subject,
    gradeBand: gradeBand || item.gradeBands[item.gradeBands.length - 1] || "All",
    tier: item.tier,
    source,
    mastery: "new",
    visualKey: item.visualKey,
    imageUrl: item.imageUrl,
    imageAlt: item.imageAlt,
    createdAtMs: now,
    updatedAtMs: now,
  });
}

/** A student's own manual entry. */
export function entryFromFields(fields = {}, { now = Date.now() } = {}) {
  const word = text(fields.word, 60);
  if (!word) return null;
  return normalizeEntry({
    id: `ld-own-${now.toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    vocabId: "",
    word,
    partOfSpeech: oneOf(fields.partOfSpeech, ["noun", "verb", "adjective", "adverb", "phrase", "connector"], "noun"),
    simpleDefinition: fields.simpleDefinition,
    exampleSentence: fields.exampleSentence,
    personalNote: fields.personalNote,
    homeLanguage: fields.homeLanguage || "Spanish",
    homeTranslation: fields.homeTranslation,
    subject: oneOf(fields.subject, SUBJECTS, "My Words"),
    gradeBand: oneOf(fields.gradeBand, [...BANDS, "All"], "All"),
    tier: "Custom",
    source: fields.source || "My own word",
    mastery: oneOf(fields.mastery, MASTERY, "new"),
    visualKey: "",
    imageUrl: "",
    imageAlt: "",
    createdAtMs: now,
    updatedAtMs: now,
  });
}

export function normalizeEntry(raw) {
  if (!raw || typeof raw !== "object") return null;
  const id = text(raw.id, 80);
  const word = text(raw.word, 60);
  if (!id || !word) return null;
  return {
    id,
    vocabId: text(raw.vocabId, 90),
    word,
    partOfSpeech: oneOf(raw.partOfSpeech, ["noun", "verb", "adjective", "adverb", "phrase", "connector"], "noun"),
    simpleDefinition: text(raw.simpleDefinition, 400),
    exampleSentence: text(raw.exampleSentence, 400),
    personalNote: text(raw.personalNote, 800),
    homeLanguage: text(raw.homeLanguage || "Spanish", 60),
    homeTranslation: text(raw.homeTranslation, 160),
    subject: oneOf(raw.subject, SUBJECTS, "My Words"),
    gradeBand: oneOf(raw.gradeBand, [...BANDS, "All"], "All"),
    tier: oneOf(raw.tier, TIERS, "Custom"),
    source: text(raw.source, 200),
    mastery: oneOf(raw.mastery, MASTERY, "new"),
    visualKey: text(raw.visualKey, 80),
    imageUrl: text(raw.imageUrl, 300),
    imageAlt: text(raw.imageAlt, 300),
    createdAtMs: Number(raw.createdAtMs) || Date.now(),
    updatedAtMs: Number(raw.updatedAtMs) || Number(raw.createdAtMs) || Date.now(),
    due: Number.isFinite(Number(raw.due)) ? Number(raw.due) : 0,
    streak: Math.max(0, Math.min(20, Number(raw.streak) || 0)),
    reviews: Math.max(0, Math.min(9999, Number(raw.reviews) || 0)),
    customImage: text(raw.customImage, 4000).startsWith("data:image/") ? text(raw.customImage, 4000) : "",
  };
}

/** Add or update a bank word without erasing the student's own note. */
export function upsertEntry(entries, next) {
  const list = Array.isArray(entries) ? entries.slice() : [];
  const at = list.findIndex((entry) => entry.id === next.id);
  if (at >= 0) {
    const kept = list[at];
    list[at] = normalizeEntry({
      ...next,
      personalNote: kept.personalNote || next.personalNote,
      homeTranslation: kept.homeTranslation || next.homeTranslation,
      customImage: kept.customImage || next.customImage,
      createdAtMs: kept.createdAtMs,
      due: kept.due,
      streak: kept.streak,
      reviews: kept.reviews,
      mastery: kept.mastery === "mastered" ? "mastered" : next.mastery,
      updatedAtMs: Date.now(),
    });
  } else {
    list.unshift(normalizeEntry(next));
  }
  return list.slice(0, ENTRY_LIMIT);
}

export function deleteEntry(entries, id) {
  return (Array.isArray(entries) ? entries : []).filter((entry) => entry.id !== id);
}

export function filterEntries(entries, { q = "", subject = "All", mastery = "All", source = "All", band = "All" } = {}) {
  const term = String(q).trim().toLowerCase();
  return (Array.isArray(entries) ? entries : []).filter((entry) => {
    if (subject !== "All" && entry.subject !== subject) return false;
    if (mastery !== "All" && entry.mastery !== mastery) return false;
    if (band !== "All" && entry.gradeBand !== band && entry.gradeBand !== "All") return false;
    if (source !== "All" && entry.source !== source) return false;
    if (!term) return true;
    return `${entry.word} ${entry.simpleDefinition} ${entry.personalNote} ${entry.homeTranslation} ${entry.source}`
      .toLowerCase()
      .includes(term);
  });
}

const DAY = 86400000;
const dayNumber = (ms) => Math.floor(ms / DAY);

/** Spaced retrieval: a correct recall moves the word along 1 → 3 → 7 → 14 → 30 days. */
export const REVIEW_STEPS = [1, 3, 7, 14, 30];

/**
 * Record one review. `known` true: the word moves forward and becomes
 * "practicing" (then "mastered" after three correct reviews). false: it
 * returns tomorrow and stays "practicing".
 */
export function reviewEntry(entry, known, now = Date.now()) {
  const streak = Math.max(0, Math.min(REVIEW_STEPS.length, Number(entry.streak) || 0));
  const nextStreak = known ? Math.min(REVIEW_STEPS.length, streak + 1) : 0;
  const gap = known ? REVIEW_STEPS[Math.min(nextStreak - 1, REVIEW_STEPS.length - 1)] : 1;
  return normalizeEntry({
    ...entry,
    streak: nextStreak,
    reviews: (Number(entry.reviews) || 0) + 1,
    due: dayNumber(now) + gap,
    mastery: known ? (nextStreak >= 3 ? "mastered" : "practicing") : "practicing",
    updatedAtMs: now,
  });
}

export function dueEntries(entries, now = Date.now()) {
  const today = dayNumber(now);
  return (Array.isArray(entries) ? entries : []).filter((entry) => (Number(entry.due) || 0) <= today);
}

/** Deterministic shuffle so a round can be rebuilt from a seed when needed. */
export function shuffled(items, seed = 7) {
  const list = items.slice();
  let state = seed >>> 0;
  for (let i = list.length - 1; i > 0; i -= 1) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const j = state % (i + 1);
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/** Matching round: four word/meaning pairs at most. */
export function matchRound(entries, seed = 7, size = 4) {
  return shuffled(entries.filter((entry) => entry.simpleDefinition), seed)
    .slice(0, size)
    .map((entry) => ({ id: entry.id, word: entry.word, definition: entry.simpleDefinition }));
}

/** Fill-in-the-blank from the entry's example sentence, or a simple frame. */
export function cloze(entry) {
  const sentence = String(entry?.exampleSentence || "").trim();
  if (sentence) {
    const escaped = entry.word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`\\b${escaped}\\b`, "i");
    if (re.test(sentence)) return sentence.replace(re, "_____");
  }
  return `I can use the word _____ in a sentence about ${entry?.subject || "class"}.`;
}

/** Export format: readable JSON with no device ids beyond what the student sees. */
export function exportBook(entries, now = new Date()) {
  return JSON.stringify(
    {
      format: "the-language-page-living-dictionary",
      version: 1,
      exportedAt: now.toISOString(),
      entries: (Array.isArray(entries) ? entries : []).map((entry) => ({
        word: entry.word,
        partOfSpeech: entry.partOfSpeech,
        simpleDefinition: entry.simpleDefinition,
        exampleSentence: entry.exampleSentence,
        personalNote: entry.personalNote,
        homeLanguage: entry.homeLanguage,
        homeTranslation: entry.homeTranslation,
        subject: entry.subject,
        gradeBand: entry.gradeBand,
        tier: entry.tier,
        source: entry.source,
        mastery: entry.mastery,
      })),
    },
    null,
    2,
  );
}

/** Import accepts our own export (entries array). Unknown fields are dropped. */
export function importBook(text, { now = Date.now() } = {}) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return { entries: [], error: "That file is not valid JSON." };
  }
  if (!data || data.format !== "the-language-page-living-dictionary" || !Array.isArray(data.entries)) {
    return { entries: [], error: "That file is not a Living Dictionary export." };
  }
  const entries = [];
  for (const row of data.entries.slice(0, ENTRY_LIMIT)) {
    const entry = entryFromFields(
      {
        word: row.word,
        partOfSpeech: row.partOfSpeech,
        simpleDefinition: row.simpleDefinition,
        exampleSentence: row.exampleSentence,
        personalNote: row.personalNote,
        homeLanguage: row.homeLanguage,
        homeTranslation: row.homeTranslation,
        subject: row.subject,
        gradeBand: row.gradeBand,
        source: row.source,
      },
      { now: now + entries.length },
    );
    if (entry) entries.push({ ...entry, mastery: oneOf(row.mastery, MASTERY, "new"), tier: oneOf(row.tier, TIERS, "Custom") });
  }
  return { entries, error: "" };
}

/** Coverage: which bank words appear in a studio's passages. */
export function passageCoverage(passages, items) {
  const byId = new Map(items.map((item) => [item.id, item]));
  return (Array.isArray(passages) ? passages : []).map((passage) => {
    const found = (passage.featuredWordIds || []).filter((id) => byId.has(id));
    return {
      id: passage.id,
      title: passage.title,
      studio: passage.sectionLabel,
      band: passage.gradeBand,
      linked: found.length,
      missing: (passage.featuredWordIds || []).filter((id) => !byId.has(id)),
      coverage: passage.featuredWordIds?.length ? found.length / passage.featuredWordIds.length : 0,
    };
  });
}
