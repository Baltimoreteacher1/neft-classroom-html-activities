// Teach-Back Postcard + Home Echo: the shared payload contract (schema version 1).
// One pure ES module, imported by the postcard builder, the family view, the teacher's Home Echo panel and the tests.
// Contract and reasons: docs/teach-back-echo-contracts.md. Nothing here touches the network, storage or the DOM.
//
// Postcard: lives in the URL fragment (#...), which browsers never send to a server.
//   pc1-<KEY>-<WORDS>-<LEVEL>-<WEEK>-<LANG>-<CHECK>        e.g. pc1-K7F3Q2-012-2-2650-S-9F3A
// Echo: a short code a child can carry back to school on paper, or a QR of the teacher-panel URL with the code in its fragment.
//   E1-<KEY>-<WEEK>-<C><L><R><G>-<NONCE>-<CHECK>            e.g. E1-K7F3Q2-2650-1S2C-7HQX-3F9A
// Neither carries a name, free text, a device id or a time finer than an ISO week.

export const POSTCARD_VERSION = 1;
export const ECHO_VERSION = 1;
export const POSTCARD_PREFIX = "pc1";
export const ECHO_PREFIX = "E1";

/** Crockford base32: no I, L, O or U, so a code copied by hand survives. */
export const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
export const KEY_LENGTH = 6;
export const CHECK_LENGTH = 4;
export const NONCE_LENGTH = 4;
export const WORD_COUNT = 3;

/** Family language shown first on the postcard. */
export const POSTCARD_LANGS = Object.freeze({ E: "en", S: "es", B: "both" });
/** Proficiency band of the frame on the postcard: catalog `frames` keys. */
export const LEVELS = Object.freeze({ 1: "L1-2", 2: "L3-4", 3: "L5-6" });
/** Language the family used at home. X = another home language (not O: hand-copy normalization reads O as zero). */
export const ECHO_LANGS = Object.freeze({ E: "en", S: "es", B: "both", X: "other" });
/** The fixed reflections a family can tap. Order is part of the contract: never renumber. */
export const REFLECTIONS = Object.freeze({
  1: "taught", // My child taught me
  2: "cognate", // We found a cognate
  3: "home-language", // We talked about the idea in our home language
  4: "more-help", // We need more help
});
/** Optional grade band. X = not given. */
export const GRADE_BANDS = Object.freeze({ K: "K-1", 2: "2-3", 4: "4-5", 6: "6-8", X: null });

/** The only fields an Echo may carry. tools/teachback-privacy.test.mjs fails on any other. */
export const ECHO_FIELDS = Object.freeze([
  "v",
  "key",
  "week",
  "completed",
  "lang",
  "reflection",
  "grade",
  "nonce",
]);
/** The only fields a decoded postcard may carry. */
export const POSTCARD_FIELDS = Object.freeze(["v", "key", "words", "level", "week", "lang"]);

const invert = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [v, k]));
const LANG_CODE = invert(POSTCARD_LANGS);
const ECHO_LANG_CODE = invert(ECHO_LANGS);
const REFLECTION_CODE = invert(REFLECTIONS);
const LEVEL_CODE = invert(LEVELS);
const GRADE_CODE = Object.fromEntries(
  Object.entries(GRADE_BANDS).map(([k, v]) => [v === null ? "none" : v, k]),
);

/** FNV-1a 32-bit over the UTF-8 bytes of a string. Deterministic in every JS engine. */
export function fnv1a(text) {
  let h = 0x811c9dc5;
  for (const byte of new TextEncoder().encode(String(text))) {
    h ^= byte;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/** `n` Crockford characters from the high bits of a 32-bit number (n <= 6). */
function base32(num, n) {
  let out = "";
  for (let i = 0; i < n; i++) out += ALPHABET[(num >>> (32 - 5 * (i + 1))) & 31];
  return out;
}

/** The stable catalog key of an activity id ("lp:grades-6-8-reading-1"), 6 Crockford characters (30 bits). */
export const activityKey = (activityId) => base32(fnv1a(activityId), KEY_LENGTH);
/** The checksum of everything before it in a code: 4 Crockford characters (20 bits). */
export const checksum = (body) => base32(fnv1a(body), CHECK_LENGTH);

/** Untrusted input as a string, never throwing (objects with hostile toString, null prototypes). */
const asText = (v) => (typeof v === "string" ? v : "");

/** Hand-copy normalization: upper case, O->0, I/L->1, U->V; spaces and stray dashes are tolerated by the parsers. */
export function normalizeCode(raw) {
  return asText(raw)
    .trim()
    .toUpperCase()
    .replace(/O/g, "0")
    .replace(/[IL]/g, "1")
    .replace(/U/g, "V");
}

/** ISO 8601 week of a date as YYWW ("2650" = 2026 week 50). The only time either payload carries. */
export function isoWeek(date = new Date()) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
  return `${String(d.getUTCFullYear() % 100).padStart(2, "0")}${String(week).padStart(2, "0")}`;
}

const WEEK_RE = /^\d{2}(0[1-9]|[1-4]\d|5[0-3])$/;
const KEY_RE = new RegExp(`^[${ALPHABET}]{${KEY_LENGTH}}$`);
const fail = (reason) => ({ ok: false, reason });

/* ---------- postcard ---------- */

/**
 * Encode a postcard fragment (without the leading #). Throws on bad input: callers build it from catalog data.
 * @param {{key:string, words:number[], level:1|2|3, week:string, lang:"en"|"es"|"both"}} p
 */
export function encodePostcard({ key, words, level, week, lang }) {
  if (!KEY_RE.test(key)) throw new Error("postcard: bad key");
  if (!Array.isArray(words) || words.length !== WORD_COUNT)
    throw new Error("postcard: need 3 words");
  if (words.some((w) => !Number.isInteger(w) || w < 0 || w > 31))
    throw new Error("postcard: bad word index");
  if (new Set(words).size !== WORD_COUNT) throw new Error("postcard: repeated word");
  if (!LEVELS[level]) throw new Error("postcard: bad level");
  if (!WEEK_RE.test(week)) throw new Error("postcard: bad week");
  if (!LANG_CODE[lang]) throw new Error("postcard: bad lang");
  const body = [
    POSTCARD_PREFIX,
    key,
    words.map((w) => ALPHABET[w]).join(""),
    level,
    week,
    LANG_CODE[lang],
  ].join("-");
  return `${body}-${checksum(body)}`;
}

/**
 * Decode a postcard fragment ("#pc1-..." or "pc1-..."). Never throws.
 * Returns { ok:true, postcard } or { ok:false, reason } with reason one of:
 * "empty" | "version" | "format" | "checksum".
 */
export function decodePostcard(fragment) {
  const raw = asText(fragment)
    .replace(/^#/, "")
    .trim();
  if (!raw) return fail("empty");
  const parts = normalizeCode(raw).split("-");
  const prefix = parts[0];
  if (/^PC\d+$/.test(prefix) && prefix !== POSTCARD_PREFIX.toUpperCase()) return fail("version");
  if (prefix !== POSTCARD_PREFIX.toUpperCase() || parts.length !== 7) return fail("format");
  const [, key, w, level, week, lang, check] = parts;
  const body = [POSTCARD_PREFIX, key, w, level, week, lang].join("-");
  if (
    !KEY_RE.test(key) ||
    !/^[0-9A-Z]{3}$/.test(w) ||
    !LEVELS[level] ||
    !WEEK_RE.test(week) ||
    !POSTCARD_LANGS[lang]
  )
    return fail("format");
  if (check !== checksum(body)) return fail("checksum");
  const words = [...w].map((c) => ALPHABET.indexOf(c));
  if (words.some((i) => i < 0) || new Set(words).size !== WORD_COUNT) return fail("format");
  return {
    ok: true,
    postcard: {
      v: POSTCARD_VERSION,
      key,
      words,
      level: Number(level),
      week,
      lang: POSTCARD_LANGS[lang],
    },
  };
}

/* ---------- echo ---------- */

/** A fresh per-Echo nonce so two families with the same answers are still two Echoes. Not stored, not a device id. */
export function newNonce(random = globalThis.crypto) {
  const bytes = new Uint8Array(NONCE_LENGTH);
  random.getRandomValues(bytes);
  return [...bytes].map((b) => ALPHABET[b & 31]).join("");
}

/**
 * Encode a Home Echo code. Throws on bad input.
 * @param {{key:string, week:string, completed:boolean, lang:"en"|"es"|"both"|"other",
 *          reflection:"taught"|"cognate"|"home-language"|"more-help", grade?:string|null, nonce?:string}} e
 */
export function encodeEcho({
  key,
  week,
  completed,
  lang,
  reflection,
  grade = null,
  nonce = newNonce(),
}) {
  if (!KEY_RE.test(key)) throw new Error("echo: bad key");
  if (!WEEK_RE.test(week)) throw new Error("echo: bad week");
  if (typeof completed !== "boolean") throw new Error("echo: completed must be boolean");
  if (!ECHO_LANG_CODE[lang]) throw new Error("echo: bad lang");
  if (!REFLECTION_CODE[reflection]) throw new Error("echo: bad reflection");
  const g = GRADE_CODE[grade === null || grade === undefined ? "none" : grade];
  if (!g) throw new Error("echo: bad grade");
  if (!new RegExp(`^[${ALPHABET}]{${NONCE_LENGTH}}$`).test(nonce))
    throw new Error("echo: bad nonce");
  const flags = `${completed ? 1 : 0}${ECHO_LANG_CODE[lang]}${REFLECTION_CODE[reflection]}${g}`;
  const body = [ECHO_PREFIX, key, week, flags, nonce].join("-");
  return `${body}-${checksum(body)}`;
}

/**
 * Decode a Home Echo code, typed, pasted or read from a QR (a full URL with the code in its fragment works too).
 * Never throws. Returns { ok:true, echo, code } where `code` is the canonical form (the dedupe key),
 * or { ok:false, reason } with reason "empty" | "version" | "format" | "checksum".
 */
export function decodeEcho(input) {
  let raw = asText(input).trim();
  const hash = raw.indexOf("#");
  if (hash >= 0) raw = raw.slice(hash + 1);
  raw = normalizeCode(raw).replace(/\s+/g, "");
  if (!raw) return fail("empty");
  // Accept the code with or without its dashes.
  let parts = raw.split("-").filter(Boolean);
  if (parts.length === 1 && /^E\d/.test(raw)) {
    const m = raw.match(/^(E\d)(.{6})(.{4})(.{4})(.{4})(.{4})$/);
    if (m) parts = m.slice(1);
  }
  if (/^E\d+$/.test(parts[0]) && parts[0] !== ECHO_PREFIX) return fail("version");
  if (parts[0] !== ECHO_PREFIX || parts.length !== 6) return fail("format");
  const [, key, week, flags, nonce, check] = parts;
  if (
    !KEY_RE.test(key) ||
    !WEEK_RE.test(week) ||
    !/^[01][EBSX][1-4][K246X]$/.test(flags) ||
    !new RegExp(`^[${ALPHABET}]{${NONCE_LENGTH}}$`).test(nonce)
  )
    return fail("format");
  const body = [ECHO_PREFIX, key, week, flags, nonce].join("-");
  if (check !== checksum(body)) return fail("checksum");
  return {
    ok: true,
    code: `${body}-${check}`,
    echo: {
      v: ECHO_VERSION,
      key,
      week,
      completed: flags[0] === "1",
      lang: ECHO_LANGS[flags[1]],
      reflection: REFLECTIONS[flags[2]],
      grade: GRADE_BANDS[flags[3]],
      nonce,
    },
  };
}

/** Canonical routes. The fragment never reaches a server; these paths are served by the front layer / BCPSS studio. */
export const POSTCARD_PATH = "/family/postcard/";
export const ECHO_PANEL_PATH = "/bcpss-teachers/home-echo/";
export const postcardUrl = (origin, fragment) => `${origin}${POSTCARD_PATH}#${fragment}`;
export const echoUrl = (origin, code) => `${origin}${ECHO_PANEL_PATH}#${code}`;
