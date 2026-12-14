/**
 * clip-player.js: play a pre-rendered "Recorded voice" clip (/audio/<key>.mp3), or fall back to the
 * device voice exactly as before.
 *
 * WHY: the browser's speechSynthesis voice differs on every Chromebook, iPad and phone and is missing
 * on some. Clips rendered once with Amazon Polly (standard voices) sound the same everywhere. They are
 * less natural than the best device voices, so Recorded voice is a CHOICE the learner makes, never a
 * silent replacement: nothing here plays a clip unless that choice is on.
 *
 * The choice is a value of the voice setting each surface already has: the sentinel "recorded"
 * (RECORDED_VOICE) in `lp:a11y`.voice / .voiceEs (the Language Page access profile), the legacy `lp:voice`,
 * `nt-read-aloud-voice(-es)` (lessons) and the ACCESS lab's `readingVoice` (that surface passes `recorded`).
 *
 * Rules the callers rely on:
 * - Call from the click handler: iOS only lets audio start within the user's gesture.
 * - One sound at a time: starting a clip stops the previous clip and cancels device speech.
 * - The learner's speed applies as playbackRate (pitch preserved); clips are never re-rendered.
 * - No autoplay: nothing here runs except from a caller.
 * - A missing clip changes nothing: the player reports "missing" and the caller speaks with the device voice.
 *   Existence comes from clip-index.js (a small filter of every rendered key), so text with no clip never
 *   touches the network and never logs a 404. A key that 404s anyway is remembered for the page.
 *
 * Opt out for a device: localStorage "nt-tts-clips" = "off".
 */
import { loadIndex } from "./clip-index.js";
import { dialogueKey, originalIndexer, RECORDED_VOICE, ttsKey, wantsMarks } from "./tts-key.js";

export const AUDIO_BASE = "/audio/";
const START_TIMEOUT_MS = 4000;
const missing = new Set();
let current = null;
let element = null;
let dialogueToken = null;

/** Where each surface keeps its voice choice: [localStorage key, field of its JSON object or ""]. */
const SETTINGS = {
  en: [
    ["lp:a11y", "voice"],
    ["lp:voice", ""],
    ["nt-read-aloud-voice", ""],
  ],
  es: [
    ["lp:a11y", "voiceEs"],
    ["nt-read-aloud-voice-es", ""],
  ],
};

function stored(key, field) {
  try {
    const raw = localStorage.getItem(key);
    if (raw == null) return "";
    if (!field) {
      try {
        const v = JSON.parse(raw);
        return typeof v === "string" ? v : "";
      } catch {
        return raw;
      }
    }
    const v = JSON.parse(raw)?.[field];
    return typeof v === "string" ? v : "";
  } catch {
    return "";
  }
}

/** True when the learner picked Recorded voice for this language, on any surface that stores it. */
export function recordedVoiceChosen(lang = "en-US") {
  const primary = String(lang).toLowerCase().split(/[-_]/)[0] === "es" ? "es" : "en";
  return SETTINGS[primary].some(([key, field]) => stored(key, field) === RECORDED_VOICE);
}

function clipsDisabled() {
  if (typeof window === "undefined" || typeof Audio === "undefined") return true;
  if (typeof navigator !== "undefined" && navigator.onLine === false) return true;
  try {
    return localStorage.getItem("nt-tts-clips") === "off";
  } catch {
    return false;
  }
}

/** `recorded` is the caller's own answer when it keeps its own setting; otherwise the shared keys decide. */
const eligible = (lang, recorded) =>
  !clipsDisabled() && (recorded ?? recordedVoiceChosen(lang)) === true;

/** True when a clip was rendered for this key (the index says so; an unreadable index says no). */
async function exists(key) {
  const has = await loadIndex();
  return Boolean(has?.(key));
}

/** The one audio element, reused for every clip so a dialogue's later turns inherit the first gesture. */
function audioElement() {
  element ??= new Audio();
  return element;
}

/** A silent blob WAV (media-src allows blob:, not data:), played inside the gesture to unlock the element. */
function unlock() {
  try {
    const bytes = new Uint8Array(44 + 800);
    const v = new DataView(bytes.buffer);
    const tag = (o, t) => [...t].forEach((c, i) => bytes.set([c.charCodeAt(0)], o + i));
    tag(0, "RIFF");
    v.setUint32(4, 36 + 800, true);
    tag(8, "WAVEfmt ");
    v.setUint32(16, 16, true);
    v.setUint16(20, 1, true);
    v.setUint16(22, 1, true);
    v.setUint32(24, 8000, true);
    v.setUint32(28, 8000, true);
    v.setUint16(32, 1, true);
    v.setUint16(34, 8, true);
    tag(36, "data");
    v.setUint32(40, 800, true);
    bytes.fill(128, 44);
    const a = audioElement();
    a.src = URL.createObjectURL(new Blob([bytes], { type: "audio/wav" }));
    a.play()?.catch?.(() => {});
  } catch {}
}

/** Stop the clip that is playing, if any. Device speech is the caller's to cancel. */
export function stopClip() {
  if (!current) return;
  const c = current;
  current = null;
  c.finish("stopped");
}

export const isClipPlaying = () => Boolean(current && element && !element.paused);

export function clipUrl(text, lang, voice) {
  const key = ttsKey(text, lang, voice);
  return key ? `${AUDIO_BASE}${key}.mp3` : "";
}

/** Word marks for highlighting (<key>.marks.json). Resolves [] when there are none. */
async function loadMarks(key) {
  try {
    const r = await fetch(`${AUDIO_BASE}${key}.marks.json`);
    if (!r.ok) return [];
    const list = await r.json();
    return Array.isArray(list) ? list.filter((m) => m.type === "word") : [];
  } catch {
    return [];
  }
}

/** Index of the last mark whose time has passed at `ms`, or -1 before the first. Marks are sorted by time. */
export function markAt(marks, ms) {
  let lo = 0;
  let hi = marks.length - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (marks[mid].time <= ms) {
      found = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  return found;
}

const raf = (fn) =>
  typeof requestAnimationFrame === "function" ? requestAnimationFrame(fn) : setTimeout(fn, 50);
const cancelRaf = (id) =>
  typeof cancelAnimationFrame === "function" ? cancelAnimationFrame(id) : clearTimeout(id);

/**
 * Play one clip by key. Resolves "ended" (heard to the end), "stopped" (another sound or stopClip
 * took over after it started), or "missing" (it never started: a 404, a decode error or a blocked
 * start, so the caller should use the device voice).
 */
function playKey(key, { rate = 1, volume = 1, onStart, onWord, text, keepDialogue = false } = {}) {
  if (!keepDialogue) dialogueToken = null; // any other sound ends a dialogue waiting between turns
  stopClip();
  try {
    window.speechSynthesis?.cancel();
  } catch {}
  const audio = audioElement();
  return new Promise((resolve) => {
    const c = { started: false, done: false, timer: 0, frame: 0, off: [] };
    const listen = (type, fn) => {
      audio.addEventListener(type, fn);
      c.off.push(() => audio.removeEventListener?.(type, fn));
    };
    c.finish = (outcome) => {
      if (c.done) return;
      c.done = true;
      clearTimeout(c.timer);
      cancelRaf(c.frame);
      for (const fn of c.off) fn();
      if (current === c) current = null;
      if (outcome === "stopped" || outcome === "missing") {
        try {
          audio.pause();
        } catch {}
      }
      if (outcome === "missing" && !c.started) missing.add(key);
      resolve(outcome);
    };
    current = c;
    audio.preload = "auto";
    audio.preservesPitch = true;
    const r = Number(rate);
    audio.playbackRate = Number.isFinite(r) && r > 0 ? Math.min(2, Math.max(0.5, r)) : 1;
    // Set on every play: the element is shared, so one caller's volume must not carry over to the next.
    const v = Number(volume);
    audio.volume = Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 1;
    listen("error", () => c.finish("missing"));
    listen("ended", () => c.finish("ended"));
    listen("playing", () => {
      if (c.done || c.started) return;
      c.started = true;
      clearTimeout(c.timer);
      onStart?.();
      if (!onWord || !text || !wantsMarks(text)) return; // only passages have marks files
      const toOriginal = text ? originalIndexer(text) : null;
      loadMarks(key).then((marks) => {
        if (!marks.length || c.done) return;
        let last = -1;
        const tick = () => {
          if (c.done) return;
          const i = markAt(marks, audio.currentTime * 1000);
          if (i !== last && i >= 0) {
            last = i;
            const span = toOriginal ? toOriginal(marks[i].start, marks[i].end) : null;
            if (span) onWord(span[0], span[1]);
          }
          c.frame = raf(tick);
        };
        tick();
      });
    });
    c.timer = setTimeout(() => c.finish("missing"), START_TIMEOUT_MS);
    audio.src = `${AUDIO_BASE}${key}.mp3`;
    const p = audio.play();
    // A blocked play() (no gesture) is not "no clip here": the caller's device voice is the right answer.
    if (p && typeof p.catch === "function") p.catch(() => c.finish("missing"));
  });
}

/**
 * Play text as a Recorded-voice clip.
 * @param {string} text exactly what the caller would have spoken
 * @param {{ lang?: string, rate?: number, volume?: number, voice?: string, recorded?: boolean,
 *   onStart?: () => void, onWord?: (start: number, end: number) => void }} opts
 *   volume    0–1, default 1 (applies to this clip only)
 *   recorded  the caller's own answer to "did the learner choose Recorded voice" (else the shared keys)
 *   onWord    character range, in `text`, of the word being spoken (needs the clip's speech marks)
 * @returns {Promise<"ended"|"stopped"|"missing">}
 */
export async function playClipAsync(text, opts = {}) {
  const { lang = "en-US", voice, recorded } = opts;
  const key = ttsKey(text, lang, voice);
  if (!key || missing.has(key) || !eligible(lang, recorded)) return "missing";
  if (!(await exists(key))) return "missing";
  return playKey(key, { ...opts, text });
}

/**
 * Callback form for call sites that already have a device-voice call: plays the clip when Recorded voice
 * is chosen and the clip exists, otherwise runs `fallback` at once or if the clip fails to start.
 * @returns {boolean} true when a clip was attempted, false when the fallback ran at once
 */
export function playClip(text, opts) {
  const { lang = "en-US", fallback, onEnd, skip } = opts || {};
  if (typeof fallback !== "function") throw new TypeError("playClip needs the caller's fallback");
  const key = ttsKey(text, lang, opts?.voice);
  if (skip || !key || missing.has(key) || !eligible(lang, opts?.recorded)) {
    fallback();
    return false;
  }
  playClipAsync(text, opts).then((outcome) => {
    if (outcome === "missing") fallback();
    else if (outcome === "ended" || outcome === "stopped") onEnd?.();
  });
  return true;
}

/**
 * Play a multi-voice dialogue ("Speaker: text" lines) from its timing map /audio/<key>.dialogue.json.
 * onTurn(i, turn) fires as each line starts. Resolves "ended", "stopped", or "missing" when there is no
 * map or its first clip cannot start (the caller then speaks the dialogue with device voices).
 */
export async function playDialogueAsync(lines, opts = {}) {
  const { lang = "en-US", rate = 1, recorded, onTurn, gapMs = 340 } = opts;
  const key = dialogueKey(lines, lang);
  if (!key || missing.has(key) || !eligible(lang, recorded)) return "missing";
  if (!(await exists(key))) return "missing";
  stopClip();
  unlock();
  let map;
  try {
    const r = await fetch(`${AUDIO_BASE}${key}.dialogue.json`);
    if (!r.ok) throw new Error("no map");
    map = await r.json();
  } catch {
    missing.add(key);
    return "missing";
  }
  if (!Array.isArray(map?.turns) || !map.turns.length) return "missing";
  const token = {};
  dialogueToken = token;
  for (let i = 0; i < map.turns.length; i++) {
    if (dialogueToken !== token) return "stopped";
    onTurn?.(i, map.turns[i]);
    const outcome = await playKey(map.turns[i].key, { rate, keepDialogue: true });
    if (outcome === "missing") return i === 0 ? "missing" : "stopped";
    if (outcome === "stopped") return "stopped";
    await new Promise((r) => setTimeout(r, gapMs / Math.max(rate, 0.5)));
  }
  return dialogueToken === token ? "ended" : "stopped";
}
/** Stop a clip or dialogue that is playing (device speech is the caller's to cancel). */
export function stopRecorded() {
  dialogueToken = null;
  stopClip();
}

/**
 * Read the index ahead of the first tap when the learner has already chosen Recorded voice, so the first
 * clip starts inside the tap (iOS only lets audio begin there). Nothing is fetched for anyone else.
 */
if (!clipsDisabled() && (recordedVoiceChosen("en") || recordedVoiceChosen("es"))) loadIndex();
