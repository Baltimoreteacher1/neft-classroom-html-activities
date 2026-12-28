// A student lesson made from the teacher's own lesson: grade, topic, one question to answer, how students will use
// language, and the key words with (optional) meanings and Spanish. The whole lesson travels in the part of a link after
// "#", which a browser never sends to a server. No account, no upload, no student information in it.
//
// Two readers on purpose. cleanLesson() is for the teacher's form: it tidies, drops what cannot be shared and says why.
// readLesson() is for a link, which anyone can write: it is strict, copies only the fields below and refuses the rest.
import { packCode, unpackCode } from "../quick-builder/codec.js";
import { textProblem } from "../quick-builder/set.js";
import { GRADES, TALK, USES, gradeInfo } from "./frames.js";

export const LIMITS = Object.freeze({ minWords: 3, maxWords: 10, word: 40, meaning: 140, topic: 80, question: 140 });
const VERSION = 1;
const HIDDEN = /[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g;
const WORD = /^[\p{L}\p{N}][\p{L}\p{M}\p{N} '’./%°²³-]*$/u;
const fold = (s) => s.toLocaleLowerCase();
const tidy = (v) => (typeof v === "string" ? v.normalize("NFC").replace(HIDDEN, " ").replace(/\s+/g, " ").trim() : "");

/** "" when a text may be shared, else "empty" | "long" | "unsafe" (a link, an email, a phone number, a blocked word). */
const problemIn = (text, max) => (text ? textProblem(text, max) : "");

/**
 * The teacher's form as a lesson that may be shared.
 * @returns {{ lesson: object|null, problems: { field: string, word?: string, why: string }[] }}
 */
export function cleanLesson({ grade, topic, question, use, words } = {}) {
  const problems = [];
  const keep = (field, value, max) => {
    const text = tidy(value);
    const why = problemIn(text, max);
    if (why) problems.push({ field, why });
    return why ? "" : text;
  };
  const t = keep("topic", topic, LIMITS.topic);
  const q = keep("question", question, LIMITS.question);
  if (!tidy(topic)) problems.push({ field: "topic", why: "empty" });
  const seen = new Set();
  const list = [];
  for (const row of Array.isArray(words) ? words : []) {
    const w = tidy(row?.w);
    if (!w || seen.has(fold(w))) continue;
    if (list.length === LIMITS.maxWords) break;
    const why = WORD.test(w) ? problemIn(w, LIMITS.word) : "letters";
    if (why) {
      problems.push({ field: "word", word: w.slice(0, LIMITS.word), why });
      continue;
    }
    seen.add(fold(w));
    const side = (field, value, max) => {
      const text = tidy(value);
      const bad = problemIn(text, max);
      if (bad) problems.push({ field, word: w, why: bad });
      return bad ? "" : text;
    };
    list.push({ w, m: side("meaning", row.m, LIMITS.meaning), s: side("spanish", row.s, LIMITS.word) });
  }
  if (list.length < LIMITS.minWords) problems.push({ field: "words", why: "few" });
  const known = GRADES.includes(String(grade)) && USES.some((u) => u.id === use);
  const lesson =
    known && t && list.length >= LIMITS.minWords ? { v: VERSION, grade: String(grade), topic: t, question: q, use, words: list } : null;
  return { lesson, problems };
}

/** A lesson from a link: exactly the shape cleanLesson() makes, with nothing it would have changed. Otherwise null. */
export function readLesson(raw) {
  if (!raw || typeof raw !== "object" || raw.v !== VERSION || !Array.isArray(raw.words)) return null;
  if (raw.words.length < LIMITS.minWords || raw.words.length > LIMITS.maxWords) return null;
  const { lesson, problems } = cleanLesson(raw);
  if (!lesson || problems.length || lesson.words.length !== raw.words.length) return null;
  const same = (a, b) => (a ?? "") === b;
  if (!same(raw.topic, lesson.topic) || !same(raw.question, lesson.question)) return null;
  if (!raw.words.every((r, i) => same(r?.w, lesson.words[i].w) && same(r?.m, lesson.words[i].m) && same(r?.s, lesson.words[i].s)))
    return null;
  return lesson;
}

// Positions, not names, and nothing after the last filled field: a short link makes a QR code that scans easily.
const trim = (row) => {
  const out = [...row];
  while (out.length > 1 && !out.at(-1)) out.pop();
  return out.length === 1 ? out[0] : out;
};
const pack = (l) => [VERSION, l.grade, USES.findIndex((u) => u.id === l.use), l.topic, l.question, l.words.map((r) => trim([r.w, r.m, r.s]))];
const unpack = (a) => {
  if (!Array.isArray(a) || a.length !== 6 || !Array.isArray(a[5])) return null;
  const words = a[5].map((r) => (Array.isArray(r) ? { w: r[0], m: r[1] ?? "", s: r[2] ?? "" } : { w: r, m: "", s: "" }));
  return { v: a[0], grade: a[1], use: USES[a[2]]?.id, topic: a[3], question: a[4], words };
};

const MAX_TEXT = 12_000;
export const encodeLesson = (lesson) => packCode(pack(lesson), MAX_TEXT);
export async function decodeLesson(code) {
  const raw = await unpackCode(code, MAX_TEXT);
  try {
    return readLesson(unpack(raw));
  } catch {
    return null;
  }
}
/** The code in a link's #l=… part, or in the all-digit #n=… part a QR code uses; "" when there is none. */
export const codeInHash = (hash) =>
  /^#l=([zp][\w-]+)$/.exec(hash || "")?.[1] || fromDigits(/^#n=(\d{12,3000})$/.exec(hash || "")?.[1]);
export const LESSON_PATH = "/access-practice-lab/my-lesson";
/** The student link, or the board view of the same lesson. */
export const lessonHref = (code, { board = false } = {}) => `${LESSON_PATH}${board ? "/board" : ""}#l=${code}`;


// A QR code stores digits in far less room than letters, so the code a student scans spells the same bytes as one long
// number. The leading 1 (deflate) or 2 (plain) keeps the first bytes from being lost as zeros.
const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
function toDigits(code) {
  let n = code[0] === "z" ? 1n : 2n;
  for (const ch of code.slice(1)) n = n * 64n + BigInt(B64.indexOf(ch));
  return `${String(code.length).padStart(4, "0")}${n}`;
}
function fromDigits(digits) {
  if (!digits) return "";
  const count = Number(digits.slice(0, 4)) - 1;
  let n = BigInt(digits.slice(4) || "0");
  if (!(count > 0) || n >= 3n << BigInt(6 * count)) return "";
  let out = "";
  for (let i = 0; i < count; i += 1) {
    out = B64[Number(n % 64n)] + out;
    n /= 64n;
  }
  return n === 1n ? `z${out}` : n === 2n ? `p${out}` : "";
}
/** The student link as a QR code should carry it: the same lesson, about a fifth less dense. */
export const scanHref = (code) => `${LESSON_PATH}#n=${toDigits(code)}`;

/** The same lesson always has the same id, so a link opened twice finds the student's saved work. */
export function lessonId(lesson) {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (const ch of JSON.stringify(pack(lesson))) {
    const c = ch.codePointAt(0);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  const part = (n) => (n >>> 0).toString(36).padStart(7, "0");
  return `l${(part(a) + part(b)).slice(3, 12)}`;
}

/** The question students answer: the teacher's own, or the one that fits the language use. */
export const questionFor = (lesson) => {
  if (lesson.question) return lesson.question;
  const text = TALK[lesson.use].ask.replaceAll("{topic}", lesson.topic);
  return text.charAt(0).toUpperCase() + text.slice(1);
};
export const isEarly = (lesson) => gradeInfo(lesson.grade).band === "k2";
