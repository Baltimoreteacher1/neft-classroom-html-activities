// Word Lab: three short word activities generated for every practice set from the set's OWN validated text, so
// nothing here is separately authored and nothing can disagree with the set.
//   match  every glossary word to its picture and plain meaning
//   fill   a sentence from the passage / script / tasks with the word removed, choose it from a bank
//   build  put the words of a real sentence from the set back in order
// Pure and deterministic (seeded shuffle), so the build is reproducible and tools/lp/wordlab.test.mjs can prove it.
import { termSlug } from "../../../bcpss-teachers/bcpss-term-match.js";
import { setGlossary } from "./words.mjs";

const strip = (s) => s.replace(/\s+/g, " ").trim();
const wc = (s) => s.split(/\s+/).filter(Boolean).length;
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Every sentence the set shows a student, in reading order. */
export function setSentences(set) {
  const blocks = [];
  if (set.passage) blocks.push(...set.passage.paragraphs);
  if (set.script) blocks.push(...set.script.lines.map((l) => l.text));
  for (const t of set.tasks || []) {
    blocks.push(t.prompt);
    if (t.support) blocks.push(t.support);
    for (const m of t.models || []) blocks.push(m.text);
  }
  const out = [];
  const seen = new Set();
  for (const b of blocks)
    for (const part of b.split(/\n+/))
      for (const s of strip(part).split(/(?<=[.!?])\s+(?=[A-Z"“])/)) {
        const t = strip(s);
        const key = t.toLowerCase();
        if (t && !seen.has(key)) {
          seen.add(key);
          out.push(t);
        }
      }
  return out;
}

/** Small stable PRNG so the shuffles never change between builds. */
function rng(seedText) {
  let h = 2166136261;
  for (const ch of seedText) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}
function shuffled(list, seedText, mustDiffer = true) {
  const rand = rng(seedText);
  for (let tries = 0; tries < 20; tries++) {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    if (!mustDiffer || a.join("\u0001") !== list.join("\u0001")) return a;
  }
  return [...list].reverse();
}

export const seededShuffle = shuffled;

/** The whole word (with a plain plural / -ed / -ing ending) of `term` inside `sentence`, or null. */
function findForm(sentence, term) {
  const re = new RegExp(`(^|[^A-Za-z'’])(${escRe(term)}(?:s|es|d|ed|ing)?)(?![A-Za-z])`, "i");
  const m = re.exec(sentence);
  if (!m) return null;
  return { form: m[2], index: m.index + m[1].length };
}

export function buildWordLab(set, pictures) {
  const glossary = setGlossary(set);
  const terms = glossary
    .map((g) => {
      const pic = pictures[termSlug(g.term)];
      return pic?.emoji
        ? {
            term: g.term,
            def: g.definition,
            emoji: pic.emoji,
            alt: pic.alt,
            ...(g.es ? { es: g.es } : {}),
            ...(g.esDefinition ? { esDef: g.esDefinition } : {}),
          }
        : null;
    })
    .filter(Boolean);
  const sentences = setSentences(set);

  // fill: one sentence per word; the blank is the word, and the bank is the words that were blanked.
  const usedSentence = new Set();
  const fill = [];
  for (const t of terms) {
    const pick = sentences
      .map((s, i) => ({ s, i, hit: findForm(s, t.term) }))
      .filter((x) => x.hit && wc(x.s) >= 6 && wc(x.s) <= 24 && !usedSentence.has(x.i))
      // prefer a mid-length sentence a learner can read in one breath
      .sort((a, b) => Math.abs(wc(a.s) - 12) - Math.abs(wc(b.s) - 12))[0];
    if (!pick) continue;
    usedSentence.add(pick.i);
    fill.push({
      term: t.term,
      answer: pick.hit.form,
      before: pick.s.slice(0, pick.hit.index),
      after: pick.s.slice(pick.hit.index + pick.hit.form.length),
    });
  }
  // blanks whose answers repeat would make a bank ambiguous: keep the first of each answer
  const fillSeen = new Set();
  const fillClean = fill.filter(
    (f) => !fillSeen.has(f.answer.toLowerCase()) && fillSeen.add(f.answer.toLowerCase()),
  );

  // build: three real sentences of 6-13 words, preferring ones that carry a glossary word, in text order.
  const carries = (s) => terms.some((t) => findForm(s, t.term));
  const pool = sentences.filter(
    (s) => wc(s) >= 6 && wc(s) <= 13 && !usedSentence.has(sentences.indexOf(s)),
  );
  const ranked = [...pool.filter(carries), ...pool.filter((s) => !carries(s))];
  const picked = [];
  const step = Math.max(1, Math.floor(ranked.length / 3));
  for (let i = 0; i < ranked.length && picked.length < 3; i += step) picked.push(ranked[i]);
  for (const s of ranked) if (picked.length < 3 && !picked.includes(s)) picked.push(s);
  const build = picked.slice(0, 3).map((text, i) => {
    const tokens = text.split(" ");
    return { text, tokens: shuffled(tokens, `${set.id}:build:${i}`) };
  });

  return {
    terms,
    fill: fillClean.length >= 3 ? fillClean : [],
    fillBank:
      fillClean.length >= 3
        ? shuffled(
            fillClean.map((f) => f.answer),
            `${set.id}:bank`,
            false,
          )
        : [],
    build,
  };
}

/** True when this set has enough material for a worthwhile lab (at least the match game). */
export const hasWordLab = (lab) => lab.terms.length >= 3;
