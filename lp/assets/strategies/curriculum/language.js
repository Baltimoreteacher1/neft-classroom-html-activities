// The language row of one lesson: what students say, read, hear or write to show the lesson's target. Templates and
// word lists only. Every field is a starting point that the teacher can change, and a changed field is kept.
import { value, words } from "./facts.js";
import { clean } from "./limits.js";
import { tokens } from "./match.js";

export const KLUS = ["Narrate", "Inform", "Explain", "Argue"];
export const DOMAIN_IDS = ["Listening", "Speaking", "Reading", "Writing"];

const KLU_WORDS = [
  ["Argue", /\b(argue|claim|defend|justify|critique|persuade|evidence|opinion|agree)\b/i],
  ["Narrate", /\b(retell|narrate|recount|story|stories|fable|personal narrative|sequence of events)\b/i],
  ["Explain", /\b(explain|why|how|cause|effect|solve|find|prove|model|calculate|use)\b/i],
  ["Inform", /\b(describe|compare|identify|define|classify|record|list|label|report|summari[sz]e|write)\b/i],
];
const DOMAIN_WORDS = [
  ["Listening", /\b(listen|podcast|audio|hear)\b/i],
  ["Reading", /\b(read|passage|article|locate|text evidence)\b/i],
  ["Writing", /\b(write(?! (an? |the )?(\w+ )?(expression|equation|inequalit|ratio|number|fraction))|draft|essay|paragraph|record|compose)\b/i],
];
export const guessKlu = (text) => KLU_WORDS.find(([, re]) => re.test(text))?.[0] || "Inform";
export const guessDomain = (text) => DOMAIN_WORDS.find(([, re]) => re.test(text))?.[0] || "Speaking";

const VERB = { Narrate: "tell", Inform: "describe", Explain: "explain", Argue: "argue" };
const CHANNEL = {
  Listening: "Listen to a partner or a recording to",
  Speaking: "Speak to",
  Reading: "Read to",
  Writing: "Write to",
};
// Objectives that already name a language act keep their own verb.
const LANGUAGE_ACT = /^(explain|describe|argue|retell|tell|compare|define|summari[sz]e|discuss|justify|narrate|report|identify)\b/i;
const ACTION = /^(use|find|solve|write|develop|record|graph|divide|multiply|add|subtract|perform|build|make|measure|draw|create|analy[sz]e|read|calculate|convert|represent|plot|classify|model|apply|determine|interpret|design|plan|test|order|round|estimate|evaluate|label)\b/i;

/** The objective as a bare phrase: no "Students will", no full stop. */
export const target = (objective) =>
  clean(objective)
    .replace(/^(students (will|can)( be able to)?|swbat|i can|the student will)\s*:?\s*/i, "")
    .replace(/[.;]+$/, "");
const lower = (s) => (/^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);
const list = (ws) => (ws.length < 2 ? ws.join("") : `${ws.slice(0, -1).join(", ")} and ${ws.at(-1)}`);

/** A language objective from the lesson's own target. Blank when there is no target to build on. */
export function languageObjective({ objective, klu, domain, vocabulary = [] }) {
  const t = lower(target(objective));
  if (!t) return "";
  const receptive = domain === "Listening" || domain === "Reading";
  const channel = CHANNEL[domain] || CHANNEL.Speaking;
  let act;
  if (LANGUAGE_ACT.test(t)) act = receptive ? `find the details needed to ${t}` : t;
  else if (ACTION.test(t)) act = receptive ? `find out how to ${t}` : `${VERB[klu]} how to ${t}`;
  else act = `${receptive ? "find out" : VERB[klu]} the main ideas of this target: ${t}`;
  const ws = vocabulary.slice(0, 3);
  return `${channel} ${act}${ws.length ? `, using the word${ws.length > 1 ? "s" : ""} ${list(ws)}` : ""}.`;
}

const FRAME = {
  Narrate: "First, ___. Then, ___. At the end, ___.",
  Inform: "___ is ___. It has ___.",
  Explain: "I know ___ because ___.",
  Argue: "I think ___ because ___. My evidence is ___.",
};
/** The same question for every student; only the way in changes. */
export function supportsFor(klu, ws) {
  const named = ws.length ? ` (${ws.slice(0, 4).join(", ")})` : "";
  return {
    pictures: `Show a picture or object for each key word${named}. Students point, match or label, then say one sentence that answers the question.`,
    frames: `Give this frame: ${FRAME[klu]} Students finish it with their own idea and say it to a partner first.`,
    independent: "Students answer the same question in their own sentences, with the word list turned over.",
  };
}
const CHECK = {
  Listening: "After listening, each student says or marks one detail that answers the question",
  Speaking: "Each student says one answer to a partner while you listen to four or five",
  Reading: "Each student points to the sentence that answers the question",
  Writing: "Each student writes one or two sentences before leaving",
};
export const evidenceCheck = (domain, ws) =>
  `${CHECK[domain] || CHECK.Speaking}. Look for the idea first${ws.length ? `, then for ${list(ws.slice(0, 3))} used with the right meaning` : ""}.`;

/** Key words: the file's own list, or words picked from the target and marked as picked. */
export function keyWords(lesson) {
  const own = words(lesson);
  if (own.length) return { words: own, picked: false };
  const text = `${value(lesson, "title")} ${value(lesson, "objective")}`;
  const seen = new Set();
  const found = [];
  for (const w of clean(text).toLowerCase().match(/[\p{L}]{5,}/gu) || []) {
    const [stem] = tokens(w); // none for an everyday or task word; one form for "plant" and "plants"
    if (!stem || seen.has(stem) || ACTION.test(w) || LANGUAGE_ACT.test(w)) continue;
    seen.add(stem);
    found.push(w);
  }
  return { words: found.slice(0, 5), picked: true };
}

export const MAP_FIELDS = ["lang", "words", "klu", "domain", "supports", "evidence", "match"];
/**
 * The map row for a lesson. `prev` is the row already there: a field the teacher changed (prev.edited) stays as it is.
 * match: {id, by: "suggested"|"teacher"} | {id: "", by} for a gap. `rank` comes from makeMatcher(catalog).
 */
export function mapLesson(lesson, rank, prev = lesson.map) {
  const edited = prev?.edited || {};
  const keep = (f, make) => (edited[f] ? prev[f] : make());
  const objective = value(lesson, "objective");
  const text = `${value(lesson, "title")} ${objective}`;
  const klu = keep("klu", () => guessKlu(target(objective) || text));
  const domain = keep("domain", () => guessDomain(target(objective)));
  const kw = keyWords(lesson);
  const list_ = keep("words", () => kw.words);
  const own = value(lesson, "language");
  const row = {
    klu,
    domain,
    words: list_,
    picked: edited.words ? false : kw.picked,
    lang: keep("lang", () => own || languageObjective({ objective, klu, domain, vocabulary: list_ })),
    langFrom: edited.lang ? "teacher" : own ? "file" : "template",
    supports: keep("supports", () => supportsFor(klu, list_)),
    evidence: keep("evidence", () => evidenceCheck(domain, list_)),
    edited,
  };
  row.match = keep("match", () => {
    const top = rank ? rank({ ...lesson, map: row }, { limit: 1 })[0] : null;
    return top?.topic ? { id: top.row.id, by: "suggested" } : { id: "", by: "suggested" };
  });
  return row;
}

/** Change one map field by hand; the rest of the row follows, and the changed field is kept from now on. */
export function editMap(lesson, field, v, rank) {
  lesson.map = { ...lesson.map, [field]: v, edited: { ...lesson.map.edited, [field]: true } };
  lesson.map = mapLesson(lesson, rank);
}
