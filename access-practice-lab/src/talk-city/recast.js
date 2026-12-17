// Talk to Bridge City: natural recasts. A character repeats back what the learner meant, in the correct form, the way
// a friendly adult does ("she go to the store" → "Oh, she goes to the store?"). Only high-confidence detectors from the
// lab's error engine (src/lang/errors.js) are used, only one thing is recast per turn, and nothing is ever called an
// error. If the echoed words would still carry another slip, the recast is skipped rather than modelling it.
import { detect, WRONG_ED_FORMS } from "../lang/errors.js";
import { IRREGULAR } from "../lang/lexicon.js";
import { tokenize } from "../lang/text.js";

const IRREGULAR_PLURAL = {
  man: "men",
  woman: "women",
  child: "children",
  person: "people",
  foot: "feet",
  tooth: "teeth",
};

function plural(noun) {
  const n = noun.toLowerCase();
  if (IRREGULAR_PLURAL[n]) return IRREGULAR_PLURAL[n];
  if (/[^aeiou]y$/.test(n)) return `${noun.slice(0, -1)}ies`;
  if (/(?:s|x|z|ch|sh)$/.test(n)) return `${noun}es`;
  return `${noun}s`;
}

function thirdPerson(verb) {
  const v = verb.toLowerCase();
  if (v === "have") return "has";
  if (v === "do") return "does";
  if (v === "go") return "goes";
  if (/[^aeiou]y$/.test(v)) return `${verb.slice(0, -1)}ies`;
  if (/(?:s|x|z|ch|sh|o)$/.test(v)) return `${verb}es`;
  return `${verb}s`;
}

function pastOf(verb) {
  const v = verb.toLowerCase();
  if (v === "is" || v === "am") return "was";
  if (v === "are") return "were";
  if (IRREGULAR[v]) return IRREGULAR[v][0];
  if (v.endsWith("e")) return `${verb}d`;
  if (/[^aeiou]y$/.test(v)) return `${verb.slice(0, -1)}ied`;
  return `${verb}ed`;
}

function beFor(subject, be) {
  const s = subject.toLowerCase();
  const pastBe = ["was", "were"].includes(be.toLowerCase());
  if (s === "i") return pastBe ? "was" : "am";
  if (["he", "she", "it"].includes(s)) return pastBe ? "was" : "is";
  return pastBe ? "were" : "are";
}

/** The fixed text for one detector hit, or null when this pattern has no safe spoken recast. */
const FIXERS = {
  "irregular-ed": (hit) => WRONG_ED_FORMS.get(hit.text.toLowerCase()) || null,
  "sv-agree-3sg": (hit) => {
    const [subj, verb] = hit.text.split(/\s+/);
    return subj && verb ? `${subj} ${thirdPerson(verb)}` : null;
  },
  "be-agree": (hit) => {
    const words = hit.text.split(/\s+/);
    if (words[0].toLowerCase() === "there" && words.length >= 3)
      return `${words[0]} ${words[1].toLowerCase() === "was" ? "were" : "are"} ${words.slice(2).join(" ")}`;
    const [subj, be] = words;
    return subj && be ? `${subj} ${beFor(subj, be)}` : null;
  },
  "past-marker": (hit) => {
    const [subj, verb] = hit.text.split(/\s+/);
    if (!subj || !verb) return null;
    const v = verb.toLowerCase();
    if (v === "are" || (v === "is" && subj.toLowerCase() === "they")) return `${subj} were`;
    return `${subj} ${pastOf(verb)}`;
  },
  "plural-after-number": (hit) => {
    const [num, noun] = hit.text.split(/\s+/);
    return num && noun ? `${num} ${plural(noun)}` : null;
  },
  "article-a-an": (hit) => {
    const m = hit.text.match(/^(a|an)\s+(.+)$/i);
    if (!m) return null;
    const art = m[1].toLowerCase() === "a" ? "an" : "a";
    return `${m[1][0] === m[1][0].toUpperCase() ? art[0].toUpperCase() + art.slice(1) : art} ${m[2]}`;
  },
  "adjective-position": (hit) => {
    const m = hit.text.match(/^(\w+)\s+(\w+)\s+(\w+)$/);
    return m ? `${m[1]} ${m[3]} ${m[2]}` : null;
  },
};
export const RECAST_PATTERNS = Object.keys(FIXERS);

// Patterns that are about writing (capitals, end marks, joined sentences) or that a spoken answer makes on purpose
// ("Because it is sweet." answers "Why?"). They do not stop an echo.
const IGNORE_IN_ECHO = new Set([
  "capital-punct",
  "comma-splice",
  "fragment-subordinate",
  "common-misspelling",
  "vague-word",
]);

const LOWER_START = new Set(["the", "a", "an", "she", "he", "it", "they", "there", "this", "that", "my", "his", "her", "their", "two", "three", "yesterday", "last"]);

/** First person becomes second person, so the character echoes the learner's own words back to them. */
function toSecondPerson(words) {
  const out = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const low = w.toLowerCase();
    const prev = out[out.length - 1]?.toLowerCase();
    if (low === "i") out.push("you");
    else if (low === "me") out.push("you");
    else if (low === "my") out.push("your");
    else if (low === "mine") out.push("yours");
    else if (low === "myself") out.push("yourself");
    else if (low === "we") out.push("you");
    else if (low === "our") out.push("your");
    else if (low === "us") out.push("you");
    else if (low === "am" && prev === "you") out.push("are");
    else if (low === "was" && prev === "you") out.push("were");
    else if (low === "i'm") out.push("you're");
    else out.push(w);
  }
  return out;
}

/**
 * Find one recast for a learner's turn. Returns null, or
 * { id, said, fixed, echo } where `echo` is the short phrase the character says back ("she goes to the store").
 */
export function findRecast(text) {
  const src = String(text || "");
  const hits = detect(src).filter((h) => h.confidence === "high" && FIXERS[h.id]);
  for (const hit of hits) {
    const fixed = FIXERS[hit.id](hit);
    if (!fixed || fixed.toLowerCase() === hit.text.toLowerCase()) continue;
    const sentence = hit.sentence;
    const corrected =
      src.slice(sentence.start, hit.start) + fixed + src.slice(hit.end, sentence.end);
    const toks = tokenize(corrected).map((t) => t.text);
    // The window starts at the fixed words (or two words before, to keep a subject) and runs at most ten words.
    const fixStartWord = tokenize(src.slice(sentence.start, hit.start)).length;
    const from = toks.length <= 10 ? 0 : Math.max(0, fixStartWord - 2);
    const windowWords = toks.slice(from, from + 10);
    const echoWords = toSecondPerson(windowWords);
    while (echoWords.length > 3 && ["please", "thanks", "thank", "you"].includes(echoWords.at(-1).toLowerCase()) && !/^(?:you)$/i.test(echoWords.at(-2) || "")) {
      if (echoWords.at(-1).toLowerCase() === "you" && echoWords.at(-2)?.toLowerCase() !== "thank") break;
      echoWords.pop();
    }
    while (echoWords.length > 3 && ["because", "so", "and", "but", "then", "well"].includes(echoWords[0].toLowerCase())) echoWords.shift();
    if (LOWER_START.has(echoWords[0]?.toLowerCase())) echoWords[0] = echoWords[0].toLowerCase();
    const echo = echoWords.join(" ");
    const residue = detect(`${echo}.`).filter(
      (h) => h.confidence === "high" && !IGNORE_IN_ECHO.has(h.id),
    );
    if (residue.length) continue;
    return { id: hit.id, said: hit.text, fixed, echo };
  }
  return null;
}
