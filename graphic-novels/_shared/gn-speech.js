/* Read-aloud for the Axiom City books: how story text is said, and the player that says it.
 *
 * One source of truth for spoken maths in the books: the page view, the text view (gn-read.js) and
 * Panel View (gn-cinema.js) all use toSpeech() from here. Single symbols are spelled out by the
 * learning supports' verbalizeToken(); this file adds what story text needs on top of it (fractions,
 * money, clock times, ratios written with spaces, grouping, blanks, lesson numbers).
 *
 * Pure except createPlayer(), which takes the speech engine as an argument. Tested by
 * tools/gn-speech.test.mjs.
 */

import { RATES } from "../../assets/learning-supports/ls-prefs.js";
import {
  buildChunks,
  splitWords,
  verbalizeToken,
} from "../../assets/learning-supports/ls-speech-text.js";

export { RATES };
export const SPEED_NAMES = Object.freeze(["Slower", "Normal", "Faster"]);

// ------------------------------------------------------------------ fractions
const DENOMINATORS = {
  2: ["half", "halves"],
  3: ["third", "thirds"],
  4: ["fourth", "fourths"],
  5: ["fifth", "fifths"],
  6: ["sixth", "sixths"],
  7: ["seventh", "sevenths"],
  8: ["eighth", "eighths"],
  9: ["ninth", "ninths"],
  10: ["tenth", "tenths"],
  11: ["eleventh", "elevenths"],
  12: ["twelfth", "twelfths"],
  100: ["hundredth", "hundredths"],
};
const UNICODE_FRACTIONS = {
  "½": [1, 2],
  "⅓": [1, 3],
  "⅔": [2, 3],
  "¼": [1, 4],
  "¾": [3, 4],
  "⅕": [1, 5],
  "⅖": [2, 5],
  "⅗": [3, 5],
  "⅘": [4, 5],
  "⅙": [1, 6],
  "⅚": [5, 6],
  "⅛": [1, 8],
  "⅜": [3, 8],
  "⅝": [5, 8],
  "⅞": [7, 8],
};
function fraction(n, d) {
  const names = DENOMINATORS[Number(d)];
  return names ? `${n} ${names[Number(n) === 1 ? 0 : 1]}` : `${n} over ${d}`;
}

// ------------------------------------------------------------------ units (for "per")
const UNITS = {
  kg: "kilogram",
  g: "gram",
  lb: "pound",
  oz: "ounce",
  mi: "mile",
  km: "kilometer",
  m: "meter",
  cm: "centimeter",
  ft: "foot",
  yd: "yard",
  L: "liter",
  mL: "milliliter",
  min: "minute",
  h: "hour",
  hr: "hour",
  sec: "second",
  s: "second",
};
const PLURAL = { foot: "feet" };
const UNIT_WORD =
  /^(?:mile|hour|minute|second|day|week|month|year|can|cup|ticket|pound|kilogram|gram|liter|ounce|foot|inch|meter|item|person|student|bag|box|pack|batch|serving|lap|ride)s?$/i;
const isUnit = (w) => w in UNITS || UNIT_WORD.test(w);
const unitName = (u) => UNITS[u] || u.replace(/(?<!es)s$/i, "");
const unitMany = (u) => (UNITS[u] ? PLURAL[UNITS[u]] || `${UNITS[u]}s` : u);

// ------------------------------------------------------------------ context helpers
const bare = (w = "") => w.replace(/^[("'“‘[]+|[)"'”’\].,;:!?…]+$/g, "");
const tailOf = (w) => (w.match(/[.,;:!?…]+$/) || [""])[0];
const endsAsNumber = (w = "") => /(?:[\d½⅓⅔¼¾⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞)\]|²³%°▢]|^[a-z])$/i.test(w);
const startsAsNumber = (w = "") =>
  /^(?:[(|$]*[−-]?\$?\.?[\d½⅓⅔¼¾⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞▢_]|[(]*[a-z](?![a-z]))/i.test(w);
const isCode = (w) => /\.[A-Z]+\./.test(w);
const SUPERSCRIPTS = { "⁴": 4, "⁵": 5, "⁶": 6, "⁷": 7, "⁸": 8, "⁹": 9 };

function isClockTime(body, prev, next) {
  const m = body.match(/^(\d{1,2}):([0-5]\d)$/);
  if (!m) return false;
  return (
    m[2][0] === "0" ||
    m[1][0] === "0" ||
    /^[ap]\.?m\b/i.test(next) ||
    /^sharp\b/i.test(next) ||
    /^(at|by|until)$/i.test(prev)
  );
}

function money(_all, sign, whole, decimals) {
  const neg = sign ? "negative " : "";
  const dollars = (n) => `${n} ${n === "1" ? "dollar" : "dollars"}`;
  if (!decimals) return `${neg}${dollars(whole)}`;
  if (decimals.length !== 3) return `${neg}${whole}${decimals} dollars`;
  const cents = Number(decimals.slice(1));
  const coins = `${cents} ${cents === 1 ? "cent" : "cents"}`;
  if (!cents) return `${neg}${dollars(whole)}`;
  return whole === "0" ? `${neg}${coins}` : `${neg}${dollars(whole)} and ${coins}`;
}

/** Positions of the parentheses that group an operation, so the grouping can be heard. */
function groups(text) {
  const open = new Map();
  const close = new Set();
  for (const m of text.matchAll(/\(([^()]*)\)/g)) {
    const inner = m[1];
    const math = /^[\d\sa-z.×÷+−*/·²³⁴-]+$/i.test(inner) && !/[a-z]{2}/i.test(inner);
    if (!math || !/[\da-z)²³]\s*[+−×÷]\s*[\da-z(−]/i.test(inner)) continue;
    open.set(
      m.index,
      /[\da-z²³)]$/i.test(text.slice(0, m.index)) ? " times the quantity " : "the quantity ",
    );
    close.add(m.index + m[0].length - 1);
  }
  return { open, close };
}

/** A token that is only punctuation or a separator: the word it stands for, or "" for a pause. */
function loneToken(w, prev, next) {
  const between = endsAsNumber(bare(prev)) && startsAsNumber(next);
  if (/^[·•▪|]+$/.test(w)) return "";
  // in these books a colon standing alone is a ratio, and the true minus sign is always maths
  if (w === ":") return prev && next ? "to" : "";
  if (w === "→") return between ? "to" : "";
  if (w === "−") return "minus";
  if (w === "-" || w === "–") return between ? "minus" : "";
  if (w === "$") return "dollars";
  if (w === "/") {
    if (isCode(prev) || isCode(next) || /^MP\d/.test(bare(prev))) return "and";
    if (isUnit(bare(next))) return "per";
    return between ? "divided by" : "or";
  }
  return null;
}

/** What to say for one token that has letters, numbers or notation in it. */
function sayToken(raw, prev) {
  let s = raw;
  s = s.replace(/[™®]/g, "");
  s = s.replace(/\$_{2,}/g, " blank dollars ").replace(/_{2,}|[▢□◻⬜]/g, " blank ");
  s = s.replace(/\?{3,}(?=(?:mm|cm|km|m|ft|in|yd)[²³])/g, "blank ");
  // a minus sign on its own, as in the pair (+, −)
  s = s.replace(/^([([“"]*)−(?=[,)\].;:”"]*$)/, "$1minus");
  // ranges: 0–9, Q1–Q3, $5–$8
  s = s.replace(/([\d%])\s*–\s*(?=[$Q]?\d)/g, "$1 to ");
  s = s.replace(/([−-])?\$(\d[\d,]*)(\.\d+)?/g, money);
  s = s.replace(
    /(^|\d|dollars?|cents?|(?<![A-Za-z])(?:km|cm|kg|mi|mL|ft|m|g|L|miles|cups))\/(kg|min|sec|hr|km|cm|mL|lb|oz|mi|ft|yd|m|g|L|h|s|hour|minute|second|day|week|mile|can|cup|ticket|pound|kilogram|item|lap|box|bag|pack)(?![A-Za-z])/g,
    (_m, before, unit) => `${before in UNITS ? unitMany(before) : before} per ${unitName(unit)}`,
  );
  s = s.replace(/(?<=[a-z]{3})\/(?=[a-z]{3})/gi, " or ");
  s = s.replace(/(\p{L}):(?=\p{L})/gu, "$1 to "); // gray:amber
  const mixed = /^\d+$/.test(prev) ? "and " : "";
  s = s.replace(/(\d)?([½⅓⅔¼¾⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞])/g, (_m, whole, f, at) => {
    const lead = whole ? `${whole} and ` : at === 0 ? mixed : "";
    return `${lead}${fraction(...UNICODE_FRACTIONS[f])}`;
  });
  s = s.replace(
    /(?<![\w./])(\d+)\/(\d+)(?![\w/]|\.\d)/g,
    (_m, n, d, at) => `${at === 0 ? mixed : ""}${fraction(n, d)}`,
  );
  s = s.replace(/(?<![A-Za-z])(\d*[a-z])\/(\d+)/g, "$1 over $2");
  // |−6| and |n|
  s = s.replace(/\|([^|\s]+)\|/g, " the absolute value of $1 ");
  s = s.replace(/^([("“]*)\|/, "$1the absolute value of ").replace(/\|/g, "");
  s = s.replace(/(\p{L}[.:;!?])(?=[−-]\d)/gu, "$1 ");
  // lesson numbers (the books write subtraction with a true minus sign)
  s = s.replace(/(\d)-(?=\d)/g, "$1 dash ");
  s = s.replace(/([\d)a-z²³])−(?=[\d(a-z])/gi, "$1 minus ");
  s = s.replace(/(^|[\s([=+×÷<>≤≥,“"])[−-](?=\.?\d|[a-z](?![a-z]))/gi, "$1negative ");
  s = s.replace(/(^|[\s(])\.(\d)/g, "$10.$2");
  s = s.replace(
    /([\p{L}\d)])([⁴⁵⁶⁷⁸⁹])/gu,
    (_m, b, e) => `${b} to the power of ${SUPERSCRIPTS[e]}`,
  );
  s = s.replace(/(?<=[\w)²³])·(?=[\w(])/g, " times ");
  s = s
    .replace(/#(?=\d)/g, "number ")
    .replace(/@/g, " at ")
    .replace(/→/g, " to ");
  return verbalizeToken(s, "en");
}

/** One entry per printed word: where it is in the text and what to say for it ("" = silent). */
export function sayWords(text) {
  const words = splitWords(text);
  const { open, close } = groups(text);
  const out = [];
  words.forEach((word, i) => {
    const prev = words[i - 1]?.text || "";
    const next = words[i + 1]?.text || "";
    const w = word.text;
    let said = loneToken(w, prev, next);
    if (said === "") {
      // a separator is heard as a pause after the word before it
      const last = out.findLast((o) => o.said);
      if (last && !/[.,;:!?]$/.test(last.said)) last.said += ",";
    } else if (said === null) {
      if (/^\?{3,}[.,]?$/.test(w)) said = "blank";
      else if (out.at(-1)?.said === "per" && bare(w) in UNITS) said = `${UNITS[bare(w)]}${tailOf(w)}`;
      else if (isClockTime(bare(w), prev, next)) said = w.replace(/(^|\D)0(?=\d:)/, "$1");
      else if (isCode(w)) said = w.replace(/\//g, " and ");
      else {
        let s = "";
        for (let j = 0; j < w.length; j++) {
          const at = word.start + j;
          s += open.has(at) ? open.get(at) : close.has(at) ? "," : w[j];
        }
        said = sayToken(s, prev);
      }
    }
    out.push({ from: word.start, to: word.end, said: said.trim() });
  });
  return out;
}

/** What to say, plus which characters of the printed text each spoken word belongs to. */
export function toSpeech(text) {
  const map = [];
  let say = "";
  for (const { from, to, said } of sayWords(text)) {
    if (!said) continue;
    if (say) say += " ";
    map.push({ at: say.length, from, to });
    say += said;
  }
  return { say, map };
}

// ------------------------------------------------------------------ voices and speed
/** A steady voice per character: the same name always sounds the same. */
export function voiceFor(name) {
  const key = (name || "").toUpperCase().trim();
  if (!key) return { pitch: 1, rate: 0.96, pick: 0 };
  if (/\bVEX\b/.test(key)) return { pitch: 0.7, rate: 0.98, pick: 1 };
  let n = 0;
  for (const c of key) n = (n * 31 + c.charCodeAt(0)) >>> 0;
  return { pitch: 0.9 + (n % 6) * 0.09, rate: 0.98, pick: n % 5 };
}

// the joke voices macOS lists as English: never a character
const NOVELTY =
  /^(albert|bad news|bahh|bells|boing|bubbles|cellos|eddy|flo|fred|good news|grandma|grandpa|jester|junior|kathy|organ|ralph|reed|rocko|sandy|shelley|superstar|trinoids|whisper|wobble|zarvox)\b/i;

/**
 * English voices, the ones saved on this device first so story text does not leave it.
 * `keepAll` leaves the joke voices in, for the held books, whose characters keep the voices they had.
 */
export function englishVoices(synth, { keepAll = false } = {}) {
  const all = (synth.getVoices?.() || []).filter((v) => /^en/i.test(v.lang));
  const plain = all.filter((v) => keepAll || !NOVELTY.test(v.name || ""));
  const en = plain.length ? plain : all;
  const local = en.filter((v) => v.localService);
  return local.length ? local : en;
}

/** One speed for every book on this device. Not part of a book's own prefs, which the engine rewrites. */
// @data field=ewl_gn_read_rate store=device purpose="Remember the read-aloud speed a reader chose for the graphic novels" retention="Until the reader changes it or the browser data is removed" delete="Clear this site's browser data" source=graphic-novels/_shared/gn-speech.js
export const RATE_KEY = "ewl_gn_read_rate";
export const DEFAULT_RATE = RATES[1];
export function readRate(store = globalThis.localStorage) {
  try {
    const n = Number(store.getItem(RATE_KEY));
    return RATES.includes(n) ? n : DEFAULT_RATE;
  } catch {
    return DEFAULT_RATE;
  }
}
export function writeRate(rate, store = globalThis.localStorage) {
  try {
    store.setItem(RATE_KEY, String(rate));
  } catch {
    /* storage blocked: the speed lasts for this page */
  }
}

// ------------------------------------------------------------------ player
const titleCase = (name) => name.toLowerCase().replace(/(^|\s)\p{L}/gu, (c) => c.toUpperCase());

/**
 * Says a list of lines, one at a time. A line is { who, text: () => string, ... }; text is read when
 * the line starts, so an Easy read switch in the middle of a page is heard on the next line.
 * Pause is stop-and-remember-the-line: native pause() does not work on every device.
 * Nothing speaks until play() or resume() is called.
 */
export function createPlayer({ synth, Utterance, getRate, onLine, onState }) {
  let lines = [];
  let index = 0;
  let state = "idle";
  let session = 0;
  let speaking = null; // held so the browser cannot collect an utterance mid-sentence

  const setState = (next, problem) => {
    state = next;
    onState?.(next, problem);
  };
  const halt = () => {
    session++;
    synth.cancel();
    speaking = null;
  };
  function finish(problem) {
    session++;
    speaking = null;
    index = 0;
    onLine?.(null);
    setState("idle", problem);
  }
  function speakLine() {
    const mine = session;
    let say = "";
    for (; index < lines.length; index++) {
      say = toSpeech(lines[index].text()).say;
      if (say) break;
    }
    if (!say) return finish();
    const line = lines[index];
    if (line.who && line.who !== lines[index - 1]?.who) say = `${titleCase(line.who)}: ${say}`;
    onLine?.(line, index);
    const chunks = buildChunks(say.split(" ").map((text) => ({ text, lang: "en" })));
    const voice = voiceFor(line.who);
    let c = 0;
    const next = () => {
      if (mine !== session) return;
      if (c >= chunks.length) {
        index++;
        speakLine();
        return;
      }
      const u = new Utterance(chunks[c++].text);
      u.lang = "en-US";
      const voices = englishVoices(synth);
      if (voices.length) u.voice = voices[voice.pick % voices.length];
      u.pitch = voice.pitch;
      u.rate = getRate();
      u.onend = next;
      u.onerror = (e) => {
        if (mine !== session) return;
        // our own cancel() changes the session first, so this one came from outside
        finish(e.error === "canceled" || e.error === "interrupted" ? undefined : "failed");
      };
      speaking = u;
      synth.speak(u);
    };
    next();
  }

  return {
    play(list, from = 0) {
      halt();
      lines = list;
      index = from;
      setState("playing");
      speakLine();
    },
    pause() {
      if (state !== "playing") return;
      halt();
      setState("paused");
    },
    resume() {
      if (state !== "paused") return;
      session++;
      setState("playing");
      speakLine();
    },
    stop() {
      if (state === "idle") return;
      halt();
      finish();
    },
    /** A new speed takes effect from the start of the line being read. */
    restartLine() {
      if (state !== "playing") return;
      halt();
      speakLine();
    },
    get state() {
      return state;
    },
    get utterance() {
      return speaking;
    },
  };
}
