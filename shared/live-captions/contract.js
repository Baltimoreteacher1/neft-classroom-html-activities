/* =============================================================================
 * Live captions: the one contract the Pages Function, the teacher console and
 * the student view all import. Pure ES, no DOM, no network.
 *
 * What travels: ENGLISH caption text that the teacher's own device produced
 * (recognized on that device, or typed), plus a few closed-vocabulary marks.
 * What never travels: audio, a student's level, a translation. Each student's
 * device makes its own simpler and home-language version from the English line
 * (decision D-06), so nothing about a learner's support choice reaches the server.
 *
 * Ephemeral by design: every row expires CAPTION_LIMITS.ttlMs after it is written,
 * is never returned after that, and is purged on every write and read.
 * ========================================================================== */
import { cleanText } from "../class-platform/contract.js";

export const CAPTION_LIMITS = Object.freeze({
  /** A caption or reply is readable this long and then gone. The brief caps it at two minutes. */
  ttlMs: 90_000,
  /** One caption line: about two spoken sentences. */
  maxTextChars: 300,
  /** The most rows one poll returns, oldest first, so a long pause never makes a huge reply. */
  maxPerPoll: 40,
  /** A student's "my turn" reply, in English and in the language it was said in. */
  maxReplyChars: 240,
  /** One reply per student per this many ms. */
  replyGapMs: 3_000,
  pollMs: 3_000,
  /** The caption room itself lasts a school day, like every class room. */
  roomLifeMs: 6 * 60 * 60 * 1000,
  maxGlossaryTerms: 12,
  maxTermChars: 40,
  maxDefChars: 90,
  /** A teacher who goes quiet for this long without a segment still keeps the room (pause is explicit). */
  maxSegmentsPerMinute: 40,
});

export const ROOM_STATUSES = Object.freeze(["live", "paused", "ended"]);

/** Where a caption's words came from. `speech-local` and `whisper-local` run on the teacher's device. */
export const SOURCES = Object.freeze(["speech-local", "whisper-local", "typed"]);

/** Why a caption is marked "check this" for the teacher (see pipeline confidence rule). */
export const CHECK_FLAGS = Object.freeze([
  "low-confidence",
  "too-short",
  "repeat-loop",
  "silence-phrase",
  "level-fit",
]);

const SEG_ID = /^[a-z0-9][a-z0-9-]{5,31}$/;
const LANG = /^[a-z]{2,3}$/;
const CONTACT = /[@]|https?:|www\.|\d{4,}/i;

export const isSegId = (v) => typeof v === "string" && SEG_ID.test(v);

const fail = (error) => ({ ok: false, error });

/** A teacher's caption segment: English text, a source, optional recognizer confidence and check flags. */
export function validateSegment(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return fail("invalid-segment");
  if (!isSegId(raw.segId)) return fail("invalid-seg-id");
  const text = cleanText(raw.text, CAPTION_LIMITS.maxTextChars + 1);
  if (!text) return fail("empty-text");
  if (text.length > CAPTION_LIMITS.maxTextChars) return fail("text-too-long");
  const source = raw.source ?? "typed";
  if (!SOURCES.includes(source)) return fail("invalid-source");
  let conf = null;
  if (raw.conf !== undefined && raw.conf !== null) {
    if (typeof raw.conf !== "number" || !(raw.conf >= 0 && raw.conf <= 1))
      return fail("invalid-confidence");
    conf = Math.round(raw.conf * 100) / 100;
  }
  const flags = raw.flags ?? [];
  if (!Array.isArray(flags) || flags.length > CHECK_FLAGS.length) return fail("invalid-flags");
  if (!flags.every((f) => CHECK_FLAGS.includes(f))) return fail("invalid-flags");
  return {
    ok: true,
    segment: { segId: raw.segId, text, source, conf, flags: [...new Set(flags)] },
  };
}

/**
 * A student's "my turn" reply. `text` is what the teacher reads (English); `original` is what was said or
 * typed in the home language, shown beside it. Contact details are refused: a reply is a sentence, not a message.
 */
export function validateReply(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return fail("invalid-reply");
  const text = cleanText(raw.text, CAPTION_LIMITS.maxReplyChars + 1);
  if (!text) return fail("empty-text");
  if (text.length > CAPTION_LIMITS.maxReplyChars) return fail("text-too-long");
  const originalLang = raw.originalLang ?? "en";
  if (typeof originalLang !== "string" || !LANG.test(originalLang)) return fail("invalid-lang");
  let original = "";
  if (raw.original !== undefined && raw.original !== null && raw.original !== "") {
    original = cleanText(raw.original, CAPTION_LIMITS.maxReplyChars + 1);
    if (original.length > CAPTION_LIMITS.maxReplyChars) return fail("text-too-long");
  }
  if (CONTACT.test(text) || CONTACT.test(original)) return fail("reply-contact");
  const machine = raw.machine === true;
  return { ok: true, reply: { text, original, originalLang, machine } };
}

/**
 * The pinned glossary: a short list of the unit's key terms the teacher chose from authored unit data. Each term
 * carries its home-language word ONLY when an authored or reviewed entry supplied it, so nothing here is a guess.
 */
export function validateGlossary(raw) {
  if (raw === undefined || raw === null) return { ok: true, glossary: [] };
  if (!Array.isArray(raw) || raw.length > CAPTION_LIMITS.maxGlossaryTerms)
    return fail("invalid-glossary");
  const out = [];
  const seen = new Set();
  for (const item of raw) {
    if (!item || typeof item !== "object") return fail("invalid-glossary");
    const term = cleanText(item.term, CAPTION_LIMITS.maxTermChars + 1);
    if (!term || term.length > CAPTION_LIMITS.maxTermChars) return fail("invalid-glossary");
    if (seen.has(term.toLowerCase())) continue;
    seen.add(term.toLowerCase());
    const entry = { term };
    const def = cleanText(item.def, CAPTION_LIMITS.maxDefChars + 1);
    if (def) {
      if (def.length > CAPTION_LIMITS.maxDefChars) return fail("invalid-glossary");
      entry.def = def;
    }
    for (const lang of Object.keys(item.translations ?? {})) {
      if (!LANG.test(lang)) return fail("invalid-glossary");
      const word = cleanText(item.translations[lang], CAPTION_LIMITS.maxTermChars + 1);
      if (!word || word.length > CAPTION_LIMITS.maxTermChars) return fail("invalid-glossary");
      (entry.translations ||= {})[lang] = word;
    }
    out.push(entry);
  }
  return { ok: true, glossary: out };
}
