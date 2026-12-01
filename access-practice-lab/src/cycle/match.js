// Matching a learner's words against an authored idea. Pure.
//
// An idea is { any?: string[], all?: string[][] }. It is found when any phrase in `any` appears, or when every
// group in `all` has at least one hit. Phrases are whole words ("distribut*" matches any ending), accents are ignored
// so Spanish works, and a phrase that starts with "=" is read as mathematics: spaces and multiplication signs are
// normalised, so "3 × x", "3 times x" and "3x" are the same. This finds words and symbols; it does not understand
// them. A teacher decides what a response means (docs/language-page/learning-cycle/feedback-rules.md).
import { hasPhrase } from "../flagship/checks.js";

export const plain = (s) =>
  String(s || "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[’‘]/g, "'");

const NUMBER_WORDS = {
  zero: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  twelve: 12,
  fifteen: 15,
  eighteen: 18,
  uno: 1,
  dos: 2,
  tres: 3,
  cuatro: 4,
  cinco: 5,
  seis: 6,
};

/** Compact form of the mathematics in a sentence: "3 times (x + 2)" -> "3(x+2)", "three × x" -> "3x". */
export function mathForm(text) {
  return plain(text)
    .toLowerCase()
    .replace(/[−–—]/g, "-")
    .replace(
      /\b(zero|one|two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|eighteen|uno|dos|tres|cuatro|cinco|seis)\b/g,
      (w) => String(NUMBER_WORDS[w]),
    )
    .replace(/\s*(?:multiplied by|times|por)\s*(?=[\d(]|[a-z](?![a-z]))/g, "*")
    .replace(/\s*[×·∙•*]\s*/g, "*")
    .replace(/\s*\bplus\b\s*|\s*\bmas\b\s*/g, "+")
    .replace(/\s*([+\-=()/])\s*/g, "$1")
    .replace(/(\d|\))\*(?=[a-z(])/g, "$1");
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function hasMath(text, expr) {
  const body = mathForm(expr);
  const left = /^[\da-z]/.test(body) ? "(?<![a-z\\d])(?<!\\d\\.)" : "";
  // A sentence may end right after a term ("... is 6."), but "6.5" and "61" are other numbers.
  const right = /\d$/.test(body) ? "(?!\\d|\\.\\d|[a-z](?![a-z]))" : /[a-z]$/.test(body) ? "(?![a-z\\d])" : "";
  return new RegExp(`${left}${escapeRe(body)}${right}`).test(mathForm(text));
}

export const hasTerm = (text, phrase) =>
  phrase.startsWith("=") ? hasMath(text, phrase.slice(1)) : hasPhrase(plain(text), plain(phrase));

export function matches(text, rule = {}) {
  if ((rule.any || []).some((p) => hasTerm(text, p))) return true;
  const groups = rule.all || [];
  return groups.length > 0 && groups.every((g) => g.some((p) => hasTerm(text, p)));
}

export const splitSentences = (text) =>
  String(text || "")
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);

/** The first sentence that satisfies a rule (the evidence to quote back), or the whole text when ideas span sentences. */
export function quoteFor(text, rule) {
  const sentence = splitSentences(text).find((s) => matches(s, rule));
  if (sentence) return sentence;
  return matches(text, rule) ? String(text).trim() : "";
}

const NEGATION = [
  "not",
  "isn't",
  "aren't",
  "doesn't",
  "don't",
  "never",
  "wrong",
  "mistake",
  "incorrect",
  "different",
  "unequal",
  "no es",
  "no era",
  "no eran",
  "no fue",
  "no fueron",
  "no trata",
  "no trataba",
  "no trataban",
  "no son",
  "error",
  "nunca",
  "no tienen",
  "no tiene",
];

/** A misconception sentence counts only when the writer is not rejecting it ("3x + 2 is NOT equivalent"). */
export function misconceptionIn(text, rule) {
  return (
    splitSentences(text).find(
      (s) =>
        matches(s, rule) &&
        !(rule.negatable !== false && NEGATION.some((n) => hasPhrase(plain(s), n))),
    ) || ""
  );
}

const ES_WORDS = new Set(
  "el la los las un una porque es son que y de del en con para por se lo si no tiene tienen cada igual valor numero tambien primero luego cuando como mas pero esta este mismo misma dos tres ambos iguales entonces ley personas".split(
    " ",
  ),
);
const EN_WORDS = new Set(
  "the a an because is are that and of in with for by it if not has have each equal value number also first then when how more but this same both so the they their was were law people shows".split(
    " ",
  ),
);

const AMBIGUOUS = new Set(["no", "son", "con", "se", "si", "como", "mas", "dos", "valor", "numero"]);

/** "en" | "es" | "mixed": which language the response is mostly written in. Used to be fair, never to penalise. */
export function responseLanguage(text) {
  const words =
    plain(text)
      .toLowerCase()
      .match(/[a-z']+/g) || [];
  const es = words.filter((w) => ES_WORDS.has(w) && !EN_WORDS.has(w)).length;
  const en = words.filter((w) => EN_WORDS.has(w) && !ES_WORDS.has(w)).length;
  // A short answer such as "El agua sube" has few listed words: with no English word at all, one clearly Spanish
  // word or a Spanish-only letter decides it. Words that are also ordinary English never decide alone.
  if (!en && (words.some((w) => ES_WORDS.has(w) && !EN_WORDS.has(w) && !AMBIGUOUS.has(w)) || /[ñ¿¡áéíóú]/i.test(text))) return "es";
  if (es < 2) return "en";
  if (en < 2) return "es";
  return es > en * 1.5 ? "es" : "mixed";
}
