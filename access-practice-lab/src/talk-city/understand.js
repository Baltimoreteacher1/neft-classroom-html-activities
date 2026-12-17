// Talk to Bridge City: on-device understanding. No model, no network.
//
// The learner's words are normalised (tokens, lemmas, numbers, contractions) with the lab's own text engine, then
// matched against the authored intents of the current turn. Slots (a fruit, a place, a reason word) are filled from
// authored values and synonyms; an intent is a confident match only when every slot it requires is filled. Anything
// weaker becomes a follow-up question, a clarifying question or a gentle steer back, never a guessed answer.
import { IRREGULAR } from "../lang/lexicon.js";
import { isStop, stem, tokenize } from "../lang/text.js";

const PAST_TO_BASE = new Map(
  Object.entries(IRREGULAR).flatMap(([base, [past, part]]) => [
    [past, base],
    [part, base],
  ]),
);
const LEMMA = new Map(
  Object.entries({
    goes: "go",
    does: "do",
    has: "have",
    is: "be",
    am: "be",
    are: "be",
    was: "be",
    were: "be",
    been: "be",
    children: "child",
    people: "person",
    men: "man",
    women: "woman",
    feet: "foot",
    teeth: "tooth",
    mice: "mouse",
    leaves: "leaf",
    knives: "knife",
    shelves: "shelf",
    halves: "half",
    lives: "life",
    wolves: "wolf",
    cheaper: "cheap",
    cheapest: "cheap",
    bigger: "big",
    biggest: "big",
    smaller: "small",
    faster: "fast",
    fastest: "fast",
    slower: "slow",
    warmer: "warm",
    hotter: "hot",
    colder: "cold",
    better: "good",
    best: "good",
    worse: "bad",
    closer: "close",
    farther: "far",
    further: "far",
    easier: "easy",
    harder: "hard",
    heavier: "heavy",
    lighter: "light",
    longer: "long",
    shorter: "short",
    taller: "tall",
    larger: "large",
    safer: "safe",
    notes: "note", votes: "vote", yeah: "yes",
    yep: "yes",
    yup: "yes",
    okay: "ok",
    nope: "no",
    nah: "no",
    thanks: "thank",
    kids: "kid",
  }),
);
const CONTRACTIONS = {
  "i'm": "i am",
  im: "i am",
  "don't": "do not",
  dont: "do not",
  "doesn't": "does not",
  doesnt: "does not",
  "didn't": "did not",
  didnt: "did not",
  "can't": "can not",
  cant: "can not",
  cannot: "can not",
  "won't": "will not",
  "isn't": "is not",
  "aren't": "are not",
  "wasn't": "was not",
  "it's": "it is",
  its: "its",
  "that's": "that is",
  "what's": "what is",
  "there's": "there is",
  "let's": "let us",
  "you're": "you are",
  "we're": "we are",
  "they're": "they are",
  "i'd": "i would",
  "i'll": "i will",
  "i've": "i have",
  "he's": "he is",
  "she's": "she is",
  "shouldn't": "should not",
  "couldn't": "could not",
  "wouldn't": "would not",
};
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
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,
  hundred: 100,
  uno: 1,
  una: 1,
  dos: 2,
  tres: 3,
  cuatro: 4,
  cinco: 5,
  seis: 6,
  siete: 7,
  ocho: 8,
  nueve: 9,
  diez: 10,
};
const NEGATORS = new Set(["not", "no", "never", "nothing"]);
// Story verbs for retelling turns: a past-tense verb, or one of these actions in any form.
const PAST_FORMS = new Set(Object.values(IRREGULAR).map(([p]) => p));
const EXTRA_PAST = new Set("woke hid shook bit dug fed fought hung led slid stuck swung tore lay".split(" "));
const STORY_VERBS = new Set(
  "find lose help meet look eat fly sleep wake make see want live play run jump climb cry laugh fall hide open build swim walk ask tell say get take give come try decide learn save catch chase follow rescue find share".split(" "),
);
const NOT_PAST = new Set(["need", "seed", "feed", "speed", "red", "bed", "shed", "indeed", "hundred", "bred", "sled"]);
function isEventVerb(t) {
  if (PAST_FORMS.has(t.lower) || EXTRA_PAST.has(t.lower)) return true;
  if (/ed$/.test(t.lower) && t.lower.length > 4 && !NOT_PAST.has(t.lower)) return true;
  return STORY_VERBS.has(t.lemma) && !t.lower.endsWith("ing");
}

/** One word to its matching form: irregular past to base, a few irregular plurals and comparatives, then the stemmer. */
export function lemma(word) {
  const w = String(word || "").toLowerCase();
  if (LEMMA.has(w)) return LEMMA.get(w);
  if (PAST_TO_BASE.has(w) && w.length > 2) return PAST_TO_BASE.get(w);
  return stem(w);
}

/** Tokens with lemmas, contractions expanded. `[{ text, lower, lemma }]`. */
export function normalize(text) {
  const out = [];
  for (const t of tokenize(String(text || ""))) {
    const expanded = CONTRACTIONS[t.lower];
    for (const w of expanded ? expanded.split(" ") : [t.lower])
      out.push({ text: t.text, lower: w, lemma: lemma(w) });
  }
  return out;
}

/** Numbers the learner said, as digits or number words: ["3", "12"]. */
export function numbersSaid(tokens) {
  const out = [];
  for (const t of tokens) {
    if (/^\d+(?:\.\d+)?$/.test(t.lower)) out.push(t.lower);
    else if (t.lower in NUMBER_WORDS) out.push(String(NUMBER_WORDS[t.lower]));
  }
  return out;
}

const phraseCache = new Map();
const phraseLemmas = (phrase) => {
  if (!phraseCache.has(phrase))
    phraseCache.set(
      phrase,
      normalize(phrase).map((t) => t.lemma),
    );
  return phraseCache.get(phrase);
};

/** Index of the first place `phrase` occurs (whole words, by lemma) that is not negated, or -1. */
export function findLemmaPhrase(tokens, phrase) {
  const want = phraseLemmas(phrase);
  if (!want.length) return -1;
  for (let i = 0; i + want.length <= tokens.length; i++) {
    if (!want.every((w, k) => tokens[i + k].lemma === w || tokens[i + k].lower === w)) continue;
    const before = tokens.slice(Math.max(0, i - 2), i).map((t) => t.lower);
    if (before.some((w) => NEGATORS.has(w)) && !want.some((w) => NEGATORS.has(w))) continue;
    return i;
  }
  return -1;
}

/**
 * Fill one slot from the learner's tokens. Returns { values: [canonical...], firstAt } where values are in the order
 * the learner said them. A number slot takes numbers; any other slot takes authored values and their synonyms.
 */
export function fillSlot(slot, tokens, { spanish = false } = {}) {
  if (slot.type === "number") {
    const nums = numbersSaid(tokens);
    return { values: nums.slice(0, 1), firstAt: nums.length ? 0 : -1 };
  }
  if (slot.type === "event") {
    const at = tokens.findIndex((t) => isEventVerb(t));
    const question = tokens.length && /^(?:can|could|may|what|where|when|why|how|do|does|is|are)$/.test(tokens[0].lower);
    return at >= 0 && !question ? { values: [tokens[at].lower], firstAt: at } : { values: [], firstAt: -1 };
  }
  const hits = [];
  for (const [value, def] of Object.entries(slot.values || {})) {
    const phrases = spanish ? def.es || [] : [value, ...(def.syn || [])];
    let best = null;
    for (const p of phrases) {
      const i = findLemmaPhrase(tokens, p);
      const len = phraseLemmas(p).length;
      if (i >= 0 && (!best || i < best.at || (i === best.at && len > best.len))) best = { value, at: i, len };
    }
    if (best) hits.push(best);
  }
  // A match inside a longer match is not its own answer ("should" inside "should not").
  const kept = hits.filter((h) => !hits.some((o) => o !== h && o.len > h.len && o.at <= h.at && o.at + o.len >= h.at + h.len));
  kept.sort((a, b) => a.at - b.at);
  return { values: kept.map((h) => h.value), firstAt: kept[0]?.at ?? -1 };
}

// Requests to hear it again, or to say it more simply, in English or Spanish.
const REPAIR_EN =
  /\b(?:say (?:it|that) again|again,? please|repeat (?:that|it|please)|^repeat\W*$|one more time|i (?:do not|don'?t|dont) (?:understand|get it|know)|what do you mean|what does .{1,30} mean|pardon|slow(?:er|ly)|i'?m not sure|not sure|i don'?t get it)\b/;
const REPAIR_ES =
  /(?:no entiendo|otra vez|rep[ií]te|m[aá]s despacio|no s[eé]\b|qu[eé] significa|no comprendo|ay[uú]dame)/;
const REPAIR_ALONE = /^(?:what|huh|sorry|what\?|eh|qu[eé])\??$/;

export function isRepair(text) {
  const t = String(text || "")
    .toLowerCase()
    .replace(/’/g, "'")
    .trim();
  if (!t) return false;
  return REPAIR_ALONE.test(t.replace(/[¿?!.\s]+/g, "")) || REPAIR_EN.test(t) || REPAIR_ES.test(t);
}

const SPANISH = new Set(
  "el la los las un una unos unas yo mi mis tu es está están estoy soy eres quiero quisiera gusta gustan encanta porque por favor para con del que qué y pero muy tengo tiene hay sí también cuando donde dónde cómo como más menos primero después luego mejor grande pequeño hoy ayer bueno buena gracias hola necesito puedo creo pienso debemos deberíamos ir voy vamos ella él ellos nosotros libro escuela parque".split(
    " ",
  ),
);
const ACCENTED = /[áéíóúñü¿¡]/i;

/** True when the turn is mostly Spanish: Spanish function words or this scene's Spanish slot words outnumber English. */
export function isSpanish(text, sceneSpanishWords = new Set()) {
  const raw = String(text || "");
  const toks = tokenize(raw);
  if (!toks.length) return false;
  let es = 0;
  let en = 0;
  for (const t of toks) {
    if (SPANISH.has(t.lower) || ACCENTED.test(t.text) || sceneSpanishWords.has(t.lower)) es++;
    else if (isStop(t.lower) || /^[a-z]+$/.test(t.lower)) en++;
  }
  if (/[¿¡]/.test(raw)) es++;
  if (toks.length <= 2) return es >= 1 && en === 0;
  return es >= 2 && es >= en;
}

const contentLemmas = (tokens) =>
  new Set(tokens.filter((t) => !isStop(t.lower) && t.lower.length > 1).map((t) => t.lemma));

/** Share of an example's content words the learner also used (0..1). */
export function exampleOverlap(tokens, examples = []) {
  const have = contentLemmas(tokens);
  let best = 0;
  for (const ex of examples) {
    const want = contentLemmas(normalize(ex));
    if (!want.size) continue;
    let hit = 0;
    for (const w of want) if (have.has(w)) hit++;
    best = Math.max(best, hit / want.size);
  }
  return best;
}

/**
 * Score every intent of a turn. Returns the ranked list
 * [{ intent, filled: {slot: [values]}, missing: [slot], ambiguous: slot|null, coverage, keywordHits, overlap, score }].
 */
export function scoreIntents(node, slots, tokens) {
  return (node.intents || [])
    .map((intent) => {
      const filled = {};
      let ambiguous = null;
      let near = false;
      for (const name of intent.slots || intent.requires || []) {
        const got = fillSlot(slots[name], tokens);
        // An intent may need one particular value (the street that goes to the museum); another value is not a fill.
        const want = intent.equals?.[name];
        if (want && !got.values.includes(want)) {
          near ||= got.values.length > 0;
          continue;
        }
        if (want) got.values = [want];
        if (!got.values.length) continue;
        filled[name] = got.values;
        const single = !slots[name].many;
        const saidOr = tokens.some((t) => t.lower === "or");
        if (single && got.values.length > 1 && saidOr && !ambiguous) ambiguous = name;
      }
      const required = intent.requires || [];
      const missing = required.filter((r) => !filled[r]);
      const coverage = required.length ? (required.length - missing.length) / required.length : 0;
      const keywordHits = (intent.keywords || []).filter(
        (k) => findLemmaPhrase(tokens, k) >= 0,
      ).length;
      const overlap = exampleOverlap(tokens, intent.examples);
      const score = 0.6 * coverage + 0.2 * Math.min(1, keywordHits / 2) + 0.2 * overlap;
      return { intent, filled, missing, ambiguous, near, coverage, keywordHits, overlap, score };
    })
    .sort((a, b) => b.score - a.score);
}

/** Thresholds, named so the tests and the authoring notes can point at them. */
export const UNSURE_BELOW = 0.2;

/**
 * Understand one turn. Returns { kind, best, ranked } where kind is
 *   "repair"   the learner asked to hear it again or more simply
 *   "spanish"  the learner answered in Spanish (best.filled holds slots found through the Spanish lexicon)
 *   "match"    every required slot of one intent is filled, and no other intent is equally filled
 *   "partial"  part of an intent is there (some slot or a clear keyword and example overlap): ask one follow-up
 *   "unsure"   the turn could mean two things (two choices, or two intents tie): ask a clarifying question
 *   "offtopic" nothing in the turn belongs to this question
 */
export function understand(text, node, slots, { spanishWords = new Set() } = {}) {
  const tokens = normalize(text);
  if (!tokens.length) return { kind: "empty", tokens, ranked: [] };
  if (isRepair(text)) return { kind: "repair", tokens, ranked: [] };
  if (isSpanish(text, spanishWords)) {
    const filled = {};
    for (const intent of node.intents || [])
      for (const name of intent.slots || intent.requires || []) {
        if (filled[name]) continue;
        const got = fillSlot(slots[name], tokens, { spanish: true });
        if (got.values.length) filled[name] = got.values;
        else if (slots[name]?.type === "number") {
          const nums = numbersSaid(tokens);
          if (nums.length) filled[name] = nums.slice(0, 1);
        }
      }
    return { kind: "spanish", tokens, ranked: [], best: { intent: node.intents?.[0], filled } };
  }
  const ranked = scoreIntents(node, slots, tokens);
  const complete = ranked.filter(
    (r) => r.missing.length === 0 && (r.intent.requires || []).length > 0,
  );
  if (complete.length) {
    const [a, b] = complete;
    if (a.ambiguous) return { kind: "unsure", tokens, ranked, best: a, reason: "choice" };
    if (b && Math.abs(a.score - b.score) < 0.05 && a.intent.id !== b.intent.id)
      return { kind: "unsure", tokens, ranked, best: a, reason: "tie", other: b };
    return { kind: "match", tokens, ranked, best: a };
  }
  const best = ranked[0];
  if (best && (best.coverage > 0 || best.near || (best.keywordHits > 0 && best.overlap >= 0.34)))
    return { kind: "partial", tokens, ranked, best };
  if (best && best.score >= UNSURE_BELOW)
    return { kind: "unsure", tokens, ranked, best, reason: "weak" };
  return { kind: "offtopic", tokens, ranked, best };
}
