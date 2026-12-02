// Coverage per language: how much of each corpus is translated, in what state, and (for directions) per band against the
// parity baseline. Counts only; no text. The gate, the docs report and the teacher API all read this.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  BANDS,
  CORPORA,
  catalog,
  DRAFT,
  existingText,
  hasLegacySource,
  importedStrings,
  listActivities,
  sha,
} from "./language-catalog.mjs";

export const PARITY_BASELINE = "data/language-page-parity-baseline.json";
const pct = (n, d) => (d ? Math.round((n / d) * 1000) / 10 : 0);

export function parityBaseline(root) {
  return JSON.parse(readFileSync(join(root, PARITY_BASELINE), "utf8"));
}

/** Coverage of one language. `units` is the catalog (pass it in to avoid rebuilding it per language). */
export function languageCoverage(root, lang, units = catalog(root)) {
  const legacy = hasLegacySource(lang.code);
  const corpora = {};
  for (const corpus of CORPORA) {
    const mine = units.filter((u) => u.corpus === corpus);
    const have = existingText(root, lang.code, corpus);
    const imported = importedStrings(root, lang.code, corpus);
    const states = {};
    let translated = 0;
    let stale = 0;
    for (const u of mine) {
      if (!have.get(u.id)) continue;
      translated++;
      const rec = imported.get(u.id);
      const state = legacy ? DRAFT : (rec?.state ?? "missing-state");
      states[state] = (states[state] ?? 0) + 1;
      if (rec && rec.sourceHash !== sha(u.source, 12)) stale++;
    }
    corpora[corpus] = {
      total: mine.length,
      translated,
      pct: pct(translated, mine.length),
      stale,
      states,
    };
  }
  // Directions per band: the strings the parity baseline pins (share of activities that carry directions in the language).
  const dirs = existingText(root, lang.code, "directions");
  const baseline = parityBaseline(root).bands;
  const bands = {};
  for (const b of BANDS) bands[b] = { n: 0, translated: 0, pct: 0, baseline: baseline[b]?.es ?? 0 };
  for (const { band, a } of listActivities(root)) {
    bands[band].n++;
    if (dirs.get(`directions:${a.id}`)) bands[band].translated++;
  }
  for (const b of BANDS) bands[b].pct = pct(bands[b].translated, bands[b].n);
  return {
    code: lang.code,
    endonym: lang.endonym,
    englishName: lang.englishName,
    status: lang.status,
    direction: lang.direction,
    legacyHome: legacy,
    corpora,
    directionsByBand: bands,
  };
}

export function coverageReport(root, registry) {
  const units = catalog(root);
  return registry.languages.map((l) => languageCoverage(root, l, units));
}
