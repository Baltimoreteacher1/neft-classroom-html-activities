/**
 * Free, deterministic Spanish checks that run before and beside the model. They reuse the detectors
 * behind `npm run validate:family-spanish` (tools/lib/family-spanish.mjs), so the style guide
 * (docs/family-homework-v3/es-style-guide.md) has one implementation: usted / vos / vosotros, one
 * register per audience, "el total" for the whole, percent without a space, no English left in Spanish,
 * no English copied over. Terminology is checked against data/family-glossary.json.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  DETECTORS,
  englishHits,
  identicalAllowed,
  registerFindings,
} from "../../../../tools/lib/family-spanish.mjs";

const strip = (s) => String(s).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Synthetic paths so the gate's audience rules apply to a pair we only know the audience of. */
const SYNTH = { adult: ".watchFor[0].es", student: ".conceptSteps[0].es", any: ".text.es" };

const WEIGHTS = {
  usted: 40,
  voseo: 40,
  vosotros: 40,
  register: 35,
  "concept-term": 30,
  identical: 30,
  english: 25,
  terminology: 15,
  "percent-space": 10,
  "doubled-label": 10,
  other: 15,
};

export function loadGlossaryTerms(root) {
  const g = JSON.parse(readFileSync(join(root, "data/family-glossary.json"), "utf8"));
  const cognates = new Set((g.sameInSpanish || []).map((w) => w.toLowerCase()));
  const terms = Object.entries(g.terms || {})
    .filter(([, v]) => v.termEs)
    .map(([en, v]) => ({
      en,
      es: v.termEs,
      also: v.alsoEs || [],
      re: new RegExp(`\\b${escapeRe(en.toLowerCase())}s?\\b`),
    }))
    .sort((a, b) => b.en.length - a.en.length);
  return { terms, cognates };
}

/** Glossary terms present in an English string; a term inside a longer matched term is dropped. */
export function requiredTerms(en, glossary, max = 5) {
  const low = en.toLowerCase();
  const hits = [];
  for (const t of glossary.terms) {
    if (!t.re.test(low)) continue;
    if (hits.some((h) => h.en.includes(t.en))) continue;
    hits.push(t);
    if (hits.length >= max) break;
  }
  return hits.map(({ en: e, es, also }) => ({ en: e, es, also }));
}

const stem = (w) => strip(w).replace(/(es|s)$/, "");

/** Local findings for one pair: [{ id, why, weight }]. */
export function localFlags(pair, glossary) {
  const out = [];
  const flag = (id, why, weightKey = id) =>
    out.push({ id, why, weight: WEIGHTS[weightKey] ?? WEIGHTS.other });
  for (const why of registerFindings(SYNTH[pair.audience] || SYNTH.any, pair.es))
    flag("register", why);
  for (const d of DETECTORS) {
    let hit = false;
    try {
      hit = Boolean(d.test(pair.es));
    } catch {
      hit = false;
    }
    if (hit) flag(d.id, d.why, WEIGHTS[d.id] ? d.id : "other");
  }
  const words = englishHits(pair.es);
  const intentional = /access-practice-lab|word-?lab|language-adventures/i.test(
    pair.sources[0].file,
  );
  if (words.length)
    out.push({
      id: "english",
      why: `English left in the Spanish: ${words.slice(0, 4).join(", ")}${intentional ? " (ACCESS practice may keep English words on purpose)" : ""}`,
      weight: intentional ? 8 : WEIGHTS.english,
    });
  if (strip(pair.es) === strip(pair.en) && !identicalAllowed(pair.en, pair.es, glossary.cognates))
    flag("identical", "Spanish is identical to the English (not translated)");
  const esStem = strip(pair.es);
  for (const t of requiredTerms(pair.en, glossary)) {
    const ok = [t.es, ...t.also].some((x) => esStem.includes(stem(x)));
    if (!ok) flag("terminology", `glossary: "${t.en}" should be "${t.es}"`);
  }
  return out;
}

export const localScore = (flags) =>
  Math.min(
    60,
    flags.reduce((s, f) => s + f.weight, 0),
  );
