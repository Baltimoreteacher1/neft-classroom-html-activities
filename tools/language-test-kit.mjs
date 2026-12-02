// Test kit for the language framework: a small fixture repo root and a throwaway right-to-left language, 'xx-test'.
// The fixture language exists only in tests. It is never in data/languages/registry.json or any shipped file, and its
// text is placeholder text that no one has reviewed.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

export const XX_TEST = {
  code: "xx-test",
  endonym: "اختبار",
  englishName: "Test language (fixture)",
  direction: "rtl",
  script: "Arab",
  fontStack: ["Noto Naskh Arabic", "system-ui", "sans-serif"],
  fontFallback: "Fixture only.",
  plural: { categories: ["one", "other"], note: "Fixture only." },
  status: "draft",
  evidence: null,
  review: { dimension: "translation", reviewerRole: "language", minReviewers: 1, who: "Fixture" },
  surfaces: ["lp-ui"],
};

export const ES_LIVE = {
  code: "es",
  endonym: "Español",
  englishName: "Spanish",
  direction: "ltr",
  script: "Latn",
  fontStack: ["Inter", "system-ui", "sans-serif"],
  fontFallback: "System fonts.",
  plural: { categories: ["one", "many", "other"], note: "CLDR." },
  status: "live",
  evidence: "Fixture: Spanish has data.",
  review: {
    dimension: "translation",
    reviewerRole: "language",
    minReviewers: 1,
    who: "Bilingual teacher",
  },
  surfaces: ["lp-ui", "directions", "feedback", "glossary", "fluency-lab"],
};

export const registryWith = (...languages) => ({
  source: {
    code: "en",
    endonym: "English",
    englishName: "English",
    direction: "ltr",
    script: "Latn",
  },
  languages,
});

const write = (root, rel, value) => {
  mkdirSync(dirname(join(root, rel)), { recursive: true });
  writeFileSync(
    join(root, rel),
    typeof value === "string" ? value : `${JSON.stringify(value, null, 1)}\n`,
  );
};

/** A temporary repo root holding just the files the catalog reads. Call cleanup() when done. */
export function makeFixtureRoot({ extraUi = {} } = {}) {
  const root = mkdtempSync(join(tmpdir(), "lang-fixture-"));
  write(root, "tools/lp/data/i18n.json", {
    strings: {
      "nav.practice": { en: "Practice", es: "Práctica" },
      "home.count": { en: "{n} lessons today", es: "{n} lecciones hoy" },
      "header.menu": { en: "Menu", es: "Menú" },
      ...extraUi,
    },
  });
  const act = (id, extra = {}) => ({
    id,
    directions: `Read the text ${id}.`,
    skill: `Skill ${id}`,
    hint: `Hint for ${id}.`,
    ...extra,
  });
  const content = "access-practice-lab/content";
  write(root, `${content}/gK/listening.json`, { activities: [act("k1"), act("k2")] });
  write(root, `${content}/g1/reading.json`, { activities: [act("o1")] });
  write(root, `${content}/g6-8/reading.json`, {
    activities: [act("s1"), act("s2", { directionsEs: "Lee el texto s2." })],
  });
  write(root, `${content}/es-guide.json`, {
    schema: 1,
    note: "fixture",
    activities: {
      k1: { skill: "Destreza k1", directions: "Lee el texto k1." },
      k2: { skill: "Destreza k2", directions: "Lee el texto k2." },
      o1: { skill: "Destreza o1", directions: "Lee el texto o1." },
      s1: { skill: "Destreza s1", directions: "Lee el texto s1." },
    },
  });
  write(root, `${content}/es-strings.json`, {
    schema: 1,
    note: "fixture",
    strings: { "Hint for k1.": "Pista para k1." },
  });
  write(root, "data/family-glossary.json", {
    terms: {
      "absolute value": {
        en: "How far a number is from zero.",
        es: "Qué tan lejos está un número del cero.",
        example: { en: "-3 is 3 steps from 0.", es: "-3 está a 3 pasos de 0." },
        termEs: "valor absoluto",
      },
    },
  });
  const band = (n, es) => ({ activities: n, es });
  write(root, "data/language-page-parity-baseline.json", {
    bands: {
      gK: band(2, 100),
      g1: band(1, 100),
      "g2-3": band(0, 0),
      "g3-5": band(0, 0),
      "g6-8": band(2, 100),
    },
  });
  return { root, cleanup: () => rmSync(root, { recursive: true, force: true }) };
}
