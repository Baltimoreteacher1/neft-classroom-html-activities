// Every translatable string the Language Page ships, as units: { id, corpus, source, context, maxLen, placeholders, band? }.
// One catalog feeds the translator export, the import validator, the coverage report and the gate.
//
// Where a language's text lives: Spanish keeps its existing homes (the LEGACY table below), so nothing about the shipped
// Spanish moved. Every other language lives in data/translations/<code>/<corpus>.json, written only by the import tool.
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { loadActivities } from "../generate-language-page-tag-coverage.mjs";

export const CORPORA = ["ui", "directions", "feedback", "glossary"];
export const BANDS = ["gK", "g1", "g2-3", "g3-5", "g6-8"];
/** Import state for every string that arrives through the import tool. Only the review system can promote it. */
export const DRAFT = "draft-unreviewed";

const json = (root, rel) => JSON.parse(readFileSync(join(root, rel), "utf8"));
export const sha = (s, n = 10) => createHash("sha256").update(s).digest("hex").slice(0, n);
/** {name}, {{name}}, %s, %d, %1$s: tokens a translation must carry through unchanged. */
export const PLACEHOLDER = /\{\{[A-Za-z0-9_.]+\}\}|\{[A-Za-z0-9_.]+\}|%(?:\d+\$)?[sd]/g;
export const placeholders = (s) => [...String(s).matchAll(PLACEHOLDER)].map((m) => m[0]);
/** Room a translation may take: 1.6x the English, at least 24 characters. Longer text overflows buttons and cards. */
export const maxLenFor = (source) => Math.max(24, Math.ceil(String(source).length * 1.6));

const UI_CONTEXT = [
  ["nav.", "Main navigation link"],
  ["header.", "Header button or label"],
  ["footer.", "Footer link or heading"],
  ["display.", "Display settings panel"],
  ["practice.", "Practice page text"],
  ["home.", "Home page text"],
  ["search.", "Search page text"],
  ["crumb.", "Breadcrumb"],
];
const uiContext = (key) =>
  `${UI_CONTEXT.find(([p]) => key.startsWith(p))?.[1] ?? "Interface text"} (key ${key})`;

const unit = (corpus, id, source, context, extra = {}) => ({
  id,
  corpus,
  source,
  context,
  maxLen: maxLenFor(source),
  placeholders: placeholders(source),
  ...extra,
});

/** Activities once each, in band order: [{ band, a }]. */
export function listActivities(root) {
  const seen = new Map();
  for (const { band, a } of loadActivities(
    { bands: BANDS },
    join(root, "access-practice-lab/content"),
  ))
    if (!seen.has(a.id)) seen.set(a.id, { band, a });
  return [...seen.values()];
}
const guidance = (a) => [
  ...["hint", "support", "correct", "extension"]
    .map((k) => a[k])
    .filter((v) => typeof v === "string" && v.trim()),
  ...Object.values(a.distractorFeedback || {}).filter((v) => typeof v === "string"),
  ...Object.values(a.itemFeedback || {}).filter((v) => typeof v === "string"),
  ...[].concat(a.wida || []).filter((v) => typeof v === "string"),
];

const READERS = {
  ui: (root) =>
    Object.entries(json(root, "tools/lp/data/i18n.json").strings).map(([k, v]) =>
      unit("ui", `ui:${k}`, v.en, uiContext(k)),
    ),
  directions: (root) =>
    listActivities(root).flatMap(({ band, a }) => [
      ...(a.directions
        ? [
            unit(
              "directions",
              `directions:${a.id}`,
              a.directions,
              "Directions addressed to the learner, shown above an activity",
              { band },
            ),
          ]
        : []),
      ...(a.skill
        ? [
            unit(
              "directions",
              `skill:${a.id}`,
              a.skill,
              "Skill goal addressed to the caregiver, shown on the activity card",
              { band },
            ),
          ]
        : []),
    ]),
  feedback: (root) => {
    const out = new Map();
    for (const { a } of listActivities(root))
      for (const en of guidance(a))
        if (!out.has(en))
          out.set(
            en,
            unit(
              "feedback",
              `feedback:${sha(en)}`,
              en,
              "Hint, support, or feedback shown after an answer; words in quotes are English words being practiced and stay in English",
            ),
          );
    return [...out.values()];
  },
  glossary: (root) =>
    Object.entries(json(root, "data/family-glossary.json").terms).flatMap(([term, t]) => [
      unit(
        "glossary",
        `glossary:${term}:term`,
        term,
        "A vocabulary term on the family pages; give the one standard term in this language",
      ),
      unit(
        "glossary",
        `glossary:${term}:def`,
        t.en,
        `Plain definition of "${term}" for a family; no more than 14 words, and do not use the term itself`,
      ),
      ...(t.example?.en
        ? [
            unit(
              "glossary",
              `glossary:${term}:example`,
              t.example.en,
              `Example sentence for "${term}"`,
            ),
          ]
        : []),
    ]),
};

/** Units for one corpus, or every corpus. Throws on a duplicate id. */
export function catalog(root, corpora = CORPORA) {
  const units = corpora.flatMap((c) => READERS[c](root));
  const seen = new Set();
  for (const u of units) {
    if (seen.has(u.id)) throw new Error(`catalog: duplicate id ${u.id}`);
    seen.add(u.id);
  }
  return units;
}

/** Spanish's existing homes. Each returns Map id -> text. A new language never needs an entry here. */
const LEGACY = {
  es: {
    ui: (root) =>
      new Map(
        Object.entries(json(root, "tools/lp/data/i18n.json").strings)
          .filter(([, v]) => v.es)
          .map(([k, v]) => [`ui:${k}`, v.es]),
      ),
    directions: (root) => {
      const guide = json(root, "access-practice-lab/content/es-guide.json").activities;
      const m = new Map();
      for (const { a } of listActivities(root)) {
        const d = a.directionsEs || guide[a.id]?.directions;
        if (d) m.set(`directions:${a.id}`, d);
        if (guide[a.id]?.skill) m.set(`skill:${a.id}`, guide[a.id].skill);
      }
      return m;
    },
    feedback: (root) => {
      const strings = json(root, "access-practice-lab/content/es-strings.json").strings;
      return new Map(Object.entries(strings).map(([en, es]) => [`feedback:${sha(en)}`, es]));
    },
    glossary: (root) => {
      const m = new Map();
      for (const [term, t] of Object.entries(json(root, "data/family-glossary.json").terms)) {
        if (t.termEs) m.set(`glossary:${term}:term`, t.termEs);
        if (t.es) m.set(`glossary:${term}:def`, t.es);
        if (t.example?.es) m.set(`glossary:${term}:example`, t.example.es);
      }
      return m;
    },
  },
};

export const translationFile = (code, corpus) => `data/translations/${code}/${corpus}.json`;

/** Imported strings for a language: Map id -> { text, state, ... }. Empty when the language has no file. */
export function importedStrings(root, code, corpus) {
  const p = join(root, translationFile(code, corpus));
  if (!existsSync(p)) return new Map();
  return new Map(Object.entries(JSON.parse(readFileSync(p, "utf8")).strings || {}));
}

/** Map id -> text for a language and corpus, from its legacy home or from imported strings. */
export function existingText(root, code, corpus) {
  const legacy = LEGACY[code]?.[corpus];
  if (legacy) return legacy(root);
  return new Map([...importedStrings(root, code, corpus)].map(([id, v]) => [id, v.text]));
}

export const hasLegacySource = (code) => code in LEGACY;
