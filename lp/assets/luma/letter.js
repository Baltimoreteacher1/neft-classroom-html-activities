// Luma's school letter helper: a family pastes or types a note from school, and Luma marks what to DO (sign, send
// back, bring, pay…), every date, time and amount, and the school words in it, with a plain meaning in the family's
// language. A date can go to the phone's calendar as a file made on this device.
// Everything runs here, in the browser: the letter is never sent, saved or logged (a letter can name a child). No
// model reads it; the marks come from fixed patterns below, so the same letter always reads the same way.
import { fold, pick } from "./contract.js";
import { PHRASES } from "./phrases.js";

export const LETTER_MAX = 6000;

const MONTHS = [
  "january",
  "february",
  "march",
  "april",
  "may",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december",
];
const MON =
  "jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?";
const DAY = "(?:mon|tues|wednes|thurs|fri|satur|sun)day";
const PATTERNS = [
  {
    kind: "date",
    re: new RegExp(
      `\\b(?:${DAY},?\\s+)?(${MON})\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s+(\\d{4}))?\\b`,
      "gi",
    ),
    date: (m) => ({ month: monthIndex(m[1]), day: +m[2], year: m[3] ? +m[3] : 0 }),
  },
  {
    kind: "date",
    re: /\b(1[0-2]|0?[1-9])\/(3[01]|[12]\d|0?[1-9])(?:\/(\d{4}|\d{2}))?\b/g,
    date: (m) => ({
      month: +m[1] - 1,
      day: +m[2],
      year: m[3] ? +(m[3].length === 2 ? `20${m[3]}` : m[3]) : 0,
    }),
  },
  {
    kind: "date",
    re: new RegExp(`\\b${DAY}s?\\b|\\b(?:today|tomorrow|tonight|this week|next week)\\b`, "gi"),
  },
  {
    kind: "time",
    re: /\b(?:1[0-2]|0?[1-9])(?::[0-5]\d)?\s?(?:a\.?m\.?|p\.?m\.?)(?![a-z])|\b(?:noon|midnight)\b|\b(?:[01]?\d|2[0-3]):[0-5]\d\b/gi,
  },
  { kind: "money", re: /\$\s?\d+(?:[.,]\d{2})?|\b\d+(?:\.\d{2})?\s?dollars\b/gi },
];
const monthIndex = (s) => MONTHS.findIndex((m) => m.startsWith(s.toLowerCase().slice(0, 3)));

/** What a sentence asks the family to do. First match wins, so the more specific rows come first. */
export const ACTIONS = [
  {
    id: "fill",
    re: /\bfill (?:out|in)\b|\bcomplete the\b|\bregister\b|\bsign up\b/i,
    en: "Fill out or sign up",
    es: "Llenar o inscribirse",
  },
  { id: "sign", re: /\bsign(?:ed)?\b(?!\s+up)|\bsignature\b/i, en: "Sign", es: "Firmar" },
  {
    id: "return",
    re: /\breturn(?:ed)?\b|\bsend (?:it |them |this )?back\b|\bturn(?:ed)? in\b/i,
    en: "Send it back",
    es: "Devolverlo",
  },
  { id: "pay", re: /\bpay(?:ment)?\b|\bfees?\b|\bcosts?\b|\$\s?\d/i, en: "Pay", es: "Pagar" },
  { id: "bring", re: /\bbring\b|\bpack\b/i, en: "Bring", es: "Traer" },
  { id: "wear", re: /\bwear\b|\bdress (?:up|in)\b/i, en: "Wear", es: "Ponerse" },
  {
    id: "reply",
    re: /\brsvp\b|\breply\b|\brespond\b|\blet us know\b|\bcall (?:the|us|our)\b|\bcontact\b|\bemail\b/i,
    en: "Answer the school",
    es: "Responder a la escuela",
  },
  {
    id: "day",
    re: /\bdismissal\b|\bno school\b|\bschool (?:is |will be )?closed\b|\bhalf day\b|\bpick up\b|\blate start\b/i,
    en: "The school day changes",
    es: "Cambia el horario de la escuela",
  },
  {
    id: "attend",
    re: /\battend\b|\bjoin us\b|\binvited?\b|\bcome to\b|\bmeeting\b|\bconferences?\b|\bnight\b|\bassembly\b/i,
    en: "Go to the school",
    es: "Ir a la escuela",
  },
  {
    id: "event",
    re: /\bpicture day\b|\bfield trip\b|\bconcert\b|\bfair\b|\bfestival\b|\bcelebration\b|\bparty\b|\bspirit (?:day|week)\b|\bopen house\b/i,
    en: "Something happens at school",
    es: "Hay un evento en la escuela",
  },
];
const DEADLINE = /\bby\b|\bdue\b|\bno later than\b|\bdeadline\b|\bbefore\b/i;

// Only export a date directly attached to the deadline wording. Other dates still remain highlighted.
const DEADLINE_DATE_PREFIX =
  /\b(?:no later than|by|due(?:\s+(?:on|by))?|deadline(?:\s+is)?)\s*:?\s*$/i;
const NO_PAYMENT =
  /\b(?:do not (?:need to |have to )?pay|don['’]t (?:need to |have to )?pay|no (?:fee|payment)(?:\s+is)?\s+(?:due|required|needed)|(?:fee|payment)\s+(?:is\s+)?not\s+(?:due|required|needed))\b/i;

function calendarDate(sentence, marks, deadline) {
  const dates = marks.filter((mark) => mark.kind === "date");
  if (!deadline) return dates.length === 1 ? dates.at(0)?.date : undefined;
  const linked = dates.filter((mark) => DEADLINE_DATE_PREFIX.test(sentence.slice(0, mark.start)));
  if (linked.length !== 1) return undefined;
  const match = linked[0];
  const next = dates[dates.indexOf(match) + 1];
  if (next && /^\s*(?:,\s*)?(?:or|to|through)\s*$/i.test(sentence.slice(match.end, next.start))) {
    return undefined;
  }
  return match.date;
}

/** Ranges of dates, times and money in the text: [{start, end, kind, text, date?}], sorted, never overlapping. */
export function findMarks(text) {
  const found = [];
  for (const p of PATTERNS) {
    for (const m of text.matchAll(p.re)) {
      const date = p.date?.(m);
      found.push({
        start: m.index,
        end: m.index + m[0].length,
        kind: p.kind,
        text: m[0],
        ...(date && date.month >= 0 ? { date } : {}),
      });
    }
  }
  found.sort((a, b) => a.start - b.start || b.end - a.end);
  const out = [];
  for (const f of found) if (!out.length || f.start >= out[out.length - 1].end) out.push(f);
  return out;
}

/** The text cut into plain and marked pieces, for drawing (no HTML is ever built from the letter). */
export function segments(text, marks = findMarks(text)) {
  const out = [];
  let at = 0;
  for (const m of marks) {
    if (m.start > at) out.push({ text: text.slice(at, m.start) });
    out.push({ text: m.text, kind: m.kind });
    at = m.end;
  }
  if (at < text.length) out.push({ text: text.slice(at) });
  return out;
}

/** The letter cut into sentences (for reading it aloud one sentence at a time). */
export const sentencesOf = (text) =>
  text
    .replace(/([.!?])\s+(?=[A-Z0-9"“])/g, "$1\n")
    .split(/\n+/)
    .map((s) => s.replace(/\s+/g, " ").trim())
    .filter((s) => /[a-z]/i.test(s));

const WORDS = PHRASES.filter((p) => p.group === "words");
/** School words that appear in the text (a word inside a longer one found, like "dismissal" in "early dismissal", is left out). */
export function schoolWords(text) {
  const norm = (s) => fold(s).replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
  const hay = ` ${norm(text)} `;
  const hits = WORDS.filter((w) => hay.includes(` ${norm(w.en)} `) || hay.includes(` ${norm(w.en)}s `));
  return hits.filter((w) => !hits.some((o) => o !== w && norm(o.en).includes(norm(w.en))));
}

/**
 * Read a letter. Returns { todo: [{action, sentence, marks, deadline, date?}], marks, words, empty }.
 * `todo` keeps the letter's order; a sentence with no action is not a to-do.
 */
export function readLetter(raw = "") {
  const text = String(raw).slice(0, LETTER_MAX);
  const todo = [];
  for (const sentence of sentencesOf(text)) {
    const action = ACTIONS.find((a) => a.re.test(sentence));
    if (!action || (action.id === "pay" && NO_PAYMENT.test(sentence))) continue;
    const marks = findMarks(sentence);
    const deadline = DEADLINE.test(sentence) && marks.some((m) => m.kind === "date");
    const date = calendarDate(sentence, marks, deadline);
    todo.push({
      action,
      sentence,
      marks,
      deadline,
      ...(date ? { date } : {}),
    });
  }
  const marks = findMarks(text);
  return { todo: todo.slice(0, 15), marks, words: schoolWords(text), empty: !text.trim() };
}

/** The next calendar day matching {month, day, year?} on or after `now` (a past date with no year means next year). */
export function resolveDate({ month, day, year }, now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let y = year || now.getFullYear();
  let d = new Date(y, month, day);
  if (!year && d < today) d = new Date(++y, month, day);
  return d.getMonth() === month && d.getDate() === day ? d : null;
}

const pad = (n) => String(n).padStart(2, "0");
const ymd = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
const icsText = (s) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\r?\n/g, "\\n");

/** A one-day calendar event (RFC 5545, all-day) built on this device. */
export function toIcs(date, title, now = new Date()) {
  const end = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
  const stamp = now.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//The Language Page//Luma//EN",
    "BEGIN:VEVENT",
    `UID:${ymd(date)}-${Math.random().toString(36).slice(2, 10)}@thelanguagepage.com`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${ymd(date)}`,
    `DTEND;VALUE=DATE:${ymd(end)}`,
    `SUMMARY:${icsText(title.slice(0, 120))}`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}

/** A made-up letter for "Try an example" (no real school, no child). */
export const SAMPLE = {
  en: [
    "Dear Families,",
    "Picture Day is Thursday, December 11. Students may wear their school uniform.",
    "Please return the order form by December 8 with $12 for each photo package.",
    "There will be early dismissal on Friday, December 19 at 12:30 p.m. Please make sure someone can pick up your child.",
    "Parent-teacher conferences are January 6. Please sign up on the sheet in the main office or call the school.",
    "Thank you,",
    "The school office",
  ].join("\n"),
};

/**
 * The answer Luma suggests first in "Write back": going to something if the letter invites the family, "signed and
 * sent back" if it asks for a form, money if it asks to pay, otherwise a question. The family can pick another.
 */
export function suggestReply(todo = []) {
  const has = (...ids) => todo.some((t) => ids.includes(t.action.id));
  if (has("sign", "return", "fill")) return "sent";
  if (has("attend", "event", "reply")) return "attend";
  if (has("pay")) return "pay";
  return "question";
}

export const actionLabel = (a, lang) => pick(a, lang);
