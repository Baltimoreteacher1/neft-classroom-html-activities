// A Quick Set: what it may hold, what still stops a teacher from sharing it, and the strict reader for a set that
// arrives from a file or a link. A set is plain text: { v:1, id, title, band, lang, words:[{ w, d, x }] }.
//
// A teacher's draft also marks each row `ok`: the teacher has read this definition and agrees with it. Nothing leaves
// the builder while a row is not ok, and `ok` is never trusted from a file.
import { checkText } from "../../../shared/class-platform/social.js";

export const LIMITS = Object.freeze({ min: 4, max: 30, word: 30, def: 160, example: 140, title: 60, chars: 24_000 });
export const SET_BANDS = Object.freeze(["2-3", "3-5", "6-8"]);
export const SET_LANGS = Object.freeze(["en", "es"]);
export const SET_ID = /^q[a-z0-9]{8}$/;

export const fold = (s) => s.normalize("NFD").replace(/(?<!n)[̀-ͯ]|(?<=n)(?!̃)[̀-ͯ]/gi, "").normalize("NFC");
const key = (s) => s.toLocaleLowerCase();
const WORD = /^[\p{L}\p{M}][\p{L}\p{M}\p{N} '’-]*$/u;

/** Finds the word in a text, also with a short ending (plant, plants, planted). */
export function wordIn(text, w) {
  const body = w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
  return new RegExp(`(?<![\\p{L}\\p{N}])${body}(?:s|es|d|ed|ing)?(?![\\p{L}\\p{N}])`, "iu").exec(text);
}
/** The text with every use of the word replaced by a blank. */
export function blank(text, w, mark = "___") {
  let out = text;
  for (let n = 0; n < 8; n += 1) {
    const m = wordIn(out, w);
    if (!m) break;
    out = out.slice(0, m.index) + mark + out.slice(m.index + m[0].length);
  }
  return out;
}

/** "" when the text may be shared, else "long" | "unsafe". A date range such as 1861-1865 is not a phone number. */
export function textProblem(text, max) {
  if (text.length > max) return "long";
  const r = checkText(text, max, { required: false });
  if (r.ok || (r.error === "text-contact" && !text.includes("@") && !/\d{3}\D{0,2}\d{3}\D?\d{4}/.test(text))) return "";
  return "unsafe";
}

/** What is wrong with one row: { w?, d?, x? } with a code per field, plus `confirm` when only the teacher's OK is missing. */
export function rowIssues(row, rows = [row]) {
  const out = {};
  if (!WORD.test(row.w)) out.w = row.w ? "letters" : "empty";
  else if (textProblem(row.w, LIMITS.word)) out.w = textProblem(row.w, LIMITS.word);
  else if (rows.some((r) => r !== row && key(r.w) === key(row.w))) out.w = "twice";
  if (!row.d) out.d = "empty";
  else if (textProblem(row.d, LIMITS.def)) out.d = textProblem(row.d, LIMITS.def);
  else if (rows.some((r) => r !== row && r.d && key(r.d) === key(row.d))) out.d = "twice";
  else if (!blank(row.d, row.w).replace(/___|[^\p{L}]/gu, "")) out.d = "same";
  if (row.x) {
    const p = textProblem(row.x, LIMITS.example);
    if (p) out.x = p;
  }
  if (!out.d && row.ok !== true) out.confirm = true;
  return out;
}
/** Advice that does not stop anything. */
export const rowNotes = (row) => ({
  ...(row.d && row.w && wordIn(row.d, row.w) ? { d: "has-word" } : {}),
  ...(row.x && row.w && !wordIn(row.x, row.w) ? { x: "no-word" } : {}),
});

/** @returns {{ ready: boolean, rows: object[], count: ""|"few"|"many", title: string }} */
export function reviewDraft(draft) {
  const rows = draft.words.map((r) => rowIssues(r, draft.words));
  const count = draft.words.length < LIMITS.min ? "few" : draft.words.length > LIMITS.max ? "many" : "";
  const title = textProblem(draft.title || "", LIMITS.title);
  return { rows, count, title, ready: !count && !title && rows.every((r) => !Object.keys(r).length) };
}

/** The same words always give the same id, so one link opened twice is one set and its saved games stay with it. */
export function setId(set) {
  const text = JSON.stringify([set.title, set.band, set.lang, set.words.map((r) => [r.w, r.d, r.x])]);
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < text.length; i += 1) {
    const c = text.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  const part = (n) => (n >>> 0).toString(36).padStart(7, "0");
  return `q${(part(a) + part(b)).slice(3, 11)}`;
}

/** The set a student gets, or null while anything is unfinished. */
export function publishSet(draft, fallbackTitle = "Word set") {
  if (!reviewDraft(draft).ready) return null;
  const set = {
    v: 1,
    title: draft.title || fallbackTitle,
    band: draft.band,
    lang: draft.lang,
    words: draft.words.map(({ w, d, x }) => ({ w, d, x: x || "" })),
  };
  return { ...set, id: setId(set) };
}

const CONTROL = /[\u0000-\u001f\u007f​-‏‪-‮⁦-⁩﻿]/;
/**
 * Reads a set from a file or a link. Strict: an unknown shape, a control character, anything too long, too many or too
 * few words, or text that may not be shared refuses the whole set. Only the declared fields are copied.
 */
export function readSet(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw) || raw.v !== 1) return null;
  if (!SET_BANDS.includes(raw.band) || !SET_LANGS.includes(raw.lang) || !Array.isArray(raw.words)) return null;
  if (raw.words.length < LIMITS.min || raw.words.length > LIMITS.max) return null;
  const text = (v) => typeof v === "string" && v === v.trim() && !CONTROL.test(v);
  if (!text(raw.title) || !raw.title) return null;
  const words = [];
  for (const r of raw.words) {
    if (!r || typeof r !== "object" || !text(r.w) || !text(r.d) || !text(r.x ?? "")) return null;
    words.push({ w: r.w, d: r.d, x: r.x ?? "", ok: true });
  }
  return publishSet({ title: raw.title, band: raw.band, lang: raw.lang, words });
}
