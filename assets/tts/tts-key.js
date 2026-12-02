/**
 * tts-key.js: the ONE definition of how read-aloud text maps to a pre-rendered clip.
 *
 * Used by the browser player (assets/tts/clip-player.js) and by the build tools
 * (tools/tts/extract-tts-manifest.mjs, the Polly renderer). If the two ever normalized
 * differently, every clip would silently miss and fall back to the device voice, so both
 * import this file rather than copying it.
 *
 * A clip is keyed by sha256(voice|engine|lang|rate|text), truncated to 32 hex chars
 * (128 bits). Identical text renders once and is shared site-wide. Clips are rendered at
 * the voice's natural rate ("1"); a user's speed choice is applied with playbackRate, never
 * by rendering another clip.
 */

/**
 * The voices clips are rendered with, per primary language. Changing one re-keys every clip.
 * Amazon Polly's STANDARD engine is the only one this account can reach (us-east-2), so these voices
 * are less natural than neural ones: the player offers them as an opt-in "Recorded voice", never as
 * a silent replacement for the device voice.
 */
export const TTS_VOICES = Object.freeze({
  en: Object.freeze({ voice: "Joanna", engine: "standard", lang: "en-US" }),
  es: Object.freeze({ voice: "Lupe", engine: "standard", lang: "es-US" }),
});

/**
 * Extra voices for dialogues, so two speakers sound different. The first of each language is the
 * default voice above; a speaker's voice is part of the key, so the same line read by two voices is
 * two clips. Only these names are accepted (an unknown name would key a clip nobody renders).
 */
export const TTS_SPEAKER_VOICES = Object.freeze({
  en: Object.freeze(["Joanna", "Matthew", "Kendra", "Justin", "Ivy", "Joey", "Salli", "Kimberly"]),
  es: Object.freeze(["Lupe", "Miguel", "Penelope"]),
});

/** Dialogue voices in order of first speaker appearance (female/male alternating), per language. */
const DIALOGUE_ORDER = Object.freeze({
  en: ["Joanna", "Matthew", "Kendra", "Justin", "Salli", "Joey", "Kimberly", "Ivy"],
  es: ["Lupe", "Miguel", "Penelope"],
});

/** "Speaker: text" -> { speaker, text }; a line with no speaker label is the narrator's. */
export function parseDialogueLine(line) {
  const m = /^([^:\n]{1,40}):\s+([\s\S]*)$/.exec(String(line ?? "").trim());
  return m
    ? { speaker: m[1].trim(), text: m[2].trim() }
    : { speaker: "Narrator", text: String(line ?? "").trim() };
}

/**
 * The voice each speaker of one dialogue is read with: the k-th distinct speaker gets the k-th voice, so
 * two speakers never share a voice (up to 8 in English, 3 in Spanish, then voices repeat).
 * @param {string[]} lines "Speaker: text" lines, as spoken
 * @returns {{ speaker: string, text: string, voice: string }[]}
 */
export function dialogueTurns(lines, lang = "en-US") {
  const pool = DIALOGUE_ORDER[voiceFor(lang).lang.slice(0, 2)];
  const order = [];
  return lines
    .map(parseDialogueLine)
    .filter((t) => normalizeTtsText(t.text))
    .map((t) => {
      if (!order.includes(t.speaker)) order.push(t.speaker);
      return { ...t, voice: pool[order.indexOf(t.speaker) % pool.length] };
    });
}

/** Key of a whole dialogue (its timing map is /audio/<key>.dialogue.json). Same lines and voices -> same key,
 * so a map can be cached forever: reassigning a voice changes the key. */
export function dialogueKey(lines, lang = "en-US") {
  const body = dialogueTurns(lines, lang)
    .map((t) => `${t.speaker}@${t.voice}: ${normalizeTtsText(t.text)}`)
    .join("\n");
  return body ? sha256Hex(`dialogue|${voiceFor(lang).lang}|${body}`).slice(0, TTS_KEY_HEX) : "";
}

/** Whether a clip also gets word speech marks: passages, stories and scripts (150+ characters), not single words or sentences. */
export function wantsMarks(text) {
  const t = normalizeTtsText(text);
  return t.length >= 150 && t.split(" ").length >= 20;
}

/** Marks come from Polly as UTF-8 byte offsets; the page highlights by string index. */
export function byteToCharIndexer(text) {
  const t = String(text);
  const map = new Map();
  let bytes = 0;
  for (let i = 0; i < t.length; ) {
    map.set(bytes, i);
    const cp = t.codePointAt(i);
    bytes += cp < 0x80 ? 1 : cp < 0x800 ? 2 : cp < 0x10000 ? 3 : 4;
    i += cp > 0xffff ? 2 : 1;
  }
  map.set(bytes, t.length);
  return (b) => map.get(b) ?? -1;
}

/**
 * Marks are indexed into the NORMALIZED text; a caller highlights in the text it actually has. Returns
 * (start, end) => [start, end] in `original`, or null when the original is not NFC (indices would shift).
 */
export function originalIndexer(original) {
  const s = String(original ?? "");
  if (s.normalize("NFC") !== s) return null;
  const isWs = (ch) => /[\s\u00a0\u2000-\u200b\u2028\u2029\u202f\u205f\u3000]/.test(ch);
  const at = [];
  let i = 0;
  while (i < s.length && isWs(s[i])) i++;
  for (let prevWs = false; i < s.length; i++) {
    const ws = isWs(s[i]);
    if (!(ws && prevWs)) at.push(i);
    prevWs = ws;
  }
  while (at.length && isWs(s[at.at(-1)])) at.pop();
  return (start, end) =>
    start >= 0 && end > start && end <= at.length ? [at[start], at[end - 1] + 1] : null;
}

/** The sentinel stored in a voice setting (the LP access profile's `voice`, the ACCESS lab's `readingVoice`). */
export const RECORDED_VOICE = "recorded";

export const TTS_RENDER_RATE = "1";
export const TTS_KEY_HEX = 32;
/** Polly SynthesizeSpeech bills at most 3,000 characters per request; longer text is split. */
export const TTS_MAX_CHARS = 3000;

/** trim, collapse every run of whitespace (incl. NBSP and line breaks) to one space, NFC. */
export function normalizeTtsText(text) {
  return String(text ?? "")
    .normalize("NFC")
    .replace(/[\s\u00a0\u2000-\u200b\u2028\u2029\u202f\u205f\u3000]+/g, " ")
    .trim();
}

/** "es", "es-MX", "es_US" -> the es voice; everything else -> en. */
export function voiceFor(lang) {
  const primary = String(lang || "en")
    .toLowerCase()
    .split(/[-_]/)[0];
  return primary === "es" ? TTS_VOICES.es : TTS_VOICES.en;
}

/** voiceFor(lang), or that language's dialogue voice `name` (unknown names fall back to the default). */
export function voiceNamed(lang, name) {
  const base = voiceFor(lang);
  if (!name || name === base.voice) return base;
  const primary = base.lang.slice(0, 2);
  return TTS_SPEAKER_VOICES[primary].includes(name) ? { ...base, voice: name } : base;
}

/** The string that is hashed. Exported so tests can pin it. `voiceName` picks a dialogue voice. */
export function keyMaterial(text, lang, voiceName) {
  const v = voiceNamed(lang, voiceName);
  return `${v.voice}|${v.engine}|${v.lang}|${TTS_RENDER_RATE}|${normalizeTtsText(text)}`;
}

// SHA-256, synchronous. The player must compute a key INSIDE the click handler: iOS only lets
// audio.play() (and the device-voice fallback) start within the user's gesture, and the async
// crypto.subtle digest would end the gesture before play() runs.
const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

export function sha256Hex(str) {
  const msg = new TextEncoder().encode(str);
  const len = msg.length;
  const words = new Uint32Array(((len + 9 + 63) >> 6) << 4);
  for (let i = 0; i < len; i++) words[i >> 2] |= msg[i] << (24 - (i % 4) * 8);
  words[len >> 2] |= 0x80 << (24 - (len % 4) * 8);
  words[words.length - 1] = len * 8;
  words[words.length - 2] = Math.floor((len * 8) / 0x100000000);
  const h = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);
  const w = new Uint32Array(64);
  const rotr = (x, n) => (x >>> n) | (x << (32 - n));
  for (let off = 0; off < words.length; off += 16) {
    for (let t = 0; t < 64; t++) {
      if (t < 16) w[t] = words[off + t];
      else {
        const s0 = rotr(w[t - 15], 7) ^ rotr(w[t - 15], 18) ^ (w[t - 15] >>> 3);
        const s1 = rotr(w[t - 2], 17) ^ rotr(w[t - 2], 19) ^ (w[t - 2] >>> 10);
        w[t] = (w[t - 16] + s0 + w[t - 7] + s1) >>> 0;
      }
    }
    let [a, b, c, d, e, f, g, hh] = h;
    for (let t = 0; t < 64; t++) {
      const t1 =
        (hh + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[t] + w[t]) >>> 0;
      const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
      hh = g;
      g = f;
      f = e;
      e = (d + t1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (t1 + t2) >>> 0;
    }
    h[0] += a;
    h[1] += b;
    h[2] += c;
    h[3] += d;
    h[4] += e;
    h[5] += f;
    h[6] += g;
    h[7] += hh;
  }
  return Array.from(h, (x) => x.toString(16).padStart(8, "0")).join("");
}

/** The clip key for a piece of text, or "" for empty text. Synchronous (see sha256Hex). */
export function ttsKey(text, lang = "en-US", voiceName) {
  if (!normalizeTtsText(text)) return "";
  return sha256Hex(keyMaterial(text, lang, voiceName)).slice(0, TTS_KEY_HEX);
}

/**
 * Split text over the per-request limit on sentence boundaries (then on spaces, never inside
 * a word). Wording is never changed: joining the pieces with single spaces reproduces the
 * normalized text exactly.
 */
export function splitForSynthesis(text, max = TTS_MAX_CHARS) {
  const t = normalizeTtsText(text);
  if (t.length <= max) return t ? [t] : [];
  const sentences = t.split(/(?<=[.!?…])\s+/);
  const out = [];
  let cur = "";
  const push = (piece) => {
    if (!cur) cur = piece;
    else if (cur.length + 1 + piece.length <= max) cur += ` ${piece}`;
    else {
      out.push(cur);
      cur = piece;
    }
  };
  for (const s of sentences) {
    if (s.length <= max) push(s);
    else for (const w of s.split(" ")) push(w);
  }
  if (cur) out.push(cur);
  return out;
}
