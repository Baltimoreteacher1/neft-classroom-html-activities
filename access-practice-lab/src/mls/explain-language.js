// Math Literacy Studio, Represent & Explain: the language side of the model. Support levels and how they fade,
// and the honest language check (a checklist of what a program can detect, never a score). Pure; re-exported by
// explain-model.js and tested in tools/mls-explain.test.mjs.

/* ------------------------------------------------------------------------------------------------ support levels */
/** Support choices, most support first. They describe what the page gives, never the student (not a WIDA score). */
export const LEVELS = ["1-2", "3-4", "5-6"];
export const cleanLevel = (v) => (LEVELS.includes(v) ? v : "1-2");
export const GOOD_TO_FADE = 2;
/** Count one explanation; only a fully-met checklist counts as good. Returns a new progress object. */
export function recordExplanation(progress, level, good) {
  const lv = cleanLevel(level);
  const counts = { ...(progress?.good || {}) };
  if (good) counts[lv] = (counts[lv] || 0) + 1;
  return { ...(progress || {}), good: counts };
}
/** The next lighter support level to offer after GOOD_TO_FADE good explanations, or null. */
export function fadeOffer(progress, level) {
  const i = LEVELS.indexOf(cleanLevel(level));
  if (i >= LEVELS.length - 1) return null;
  return (progress?.good?.[LEVELS[i]] || 0) >= GOOD_TO_FADE ? LEVELS[i + 1] : null;
}

/* ------------------------------------------------------------------------------------------------ language check */
export const CONNECTIVES = [
  { id: "because", re: /\bbecause\b/i },
  { id: "so", re: /\bso\b/i },
  { id: "but", re: /\bbut\b/i },
  { id: "both...and", re: /\bboth\b[\s\S]*\band\b/i },
  { id: "whereas", re: /\bwhereas\b/i },
  { id: "since", re: /\bsince\b/i },
  { id: "therefore", re: /\btherefore\b/i },
];
const NUMBER_WORDS =
  "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty".split(
    " ",
  );
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const wordRe = (w) => new RegExp(`(^|[^a-z])${escRe(w.toLowerCase())}(s|es)?(?![a-z])`, "i");
/** Every number written in a text, digits or words (to twenty), as normalized strings. */
export function numbersIn(text) {
  const t = String(text || "").toLowerCase();
  const out = new Set(
    (t.match(/\d+(?:\.\d+)?(?:\/\d+)?/g) || []).map((x) =>
      x.includes("/") ? x : String(Number(x)),
    ),
  );
  NUMBER_WORDS.forEach((w, i) => {
    if (new RegExp(`\\b${w}\\b`).test(t)) out.add(String(i));
  });
  return [...out];
}
/**
 * What a typed explanation shows that a program can honestly detect, as a checklist (never a score):
 * a number from the problem, a target math word, a connective, and both quantities named.
 * facts = { numbers: [string], words: [string], quantities: [{ label, words: [string] }] }
 */
export function languageCheck(text, facts) {
  const t = String(text || "").trim();
  const nums = numbersIn(t);
  const factNums = (facts.numbers || []).map(String);
  const numHits = nums.filter((n) => factNums.includes(n));
  const wordHits = (facts.words || []).filter((w) => wordRe(w).test(t));
  const connHits = CONNECTIVES.filter((c) => c.re.test(t)).map((c) => c.id);
  const qty = (facts.quantities || []).map((q) => ({
    label: q.label,
    met: q.words.some((w) => wordRe(w).test(t)),
  }));
  const items = [
    { id: "number", met: numHits.length > 0, found: numHits },
    { id: "math-word", met: wordHits.length > 0, found: wordHits },
    { id: "connective", met: connHits.length > 0, found: connHits },
    {
      id: "quantities",
      met: qty.length > 0 && qty.every((q) => q.met),
      found: qty.filter((q) => q.met).map((q) => q.label),
      missing: qty.filter((q) => !q.met).map((q) => q.label),
    },
  ];
  const words = t ? t.split(/\s+/).length : 0;
  return { empty: !t, words, items, good: !!t && items.every((i) => i.met) };
}
