/**
 * Pack: spanish-backtranslation-qa. Merges the judge's verdicts, the blind back-translations and the
 * free local checks into one ranked reviewer worklist.
 *
 * Output (outDir):
 *   spanish-review-worklist.csv   ranked, one row per pair worth a reviewer's time (default top 5,000)
 *   spanish-qa-all.jsonl          every pair's verdict
 *   summary.json
 * Worklist columns follow the LP review vocabulary (block_hint, dimension, lang) so it can be imported
 * into the review queue: dimension "translation", lang "es", origin "ai_triage", review_state
 * "unreviewed". pair_hash changes whenever the English or Spanish changes, so a stale row is detectable.
 * Nothing here marks Spanish as reviewed.
 */

import { writeCsv, writeJsonl, writeOut } from "../lib/io.mjs";
import { extractJson } from "../lib/json-reply.mjs";
import { loadGlossaryTerms, localFlags, localScore } from "./local-flags.mjs";

export const COLUMNS = [
  "rank",
  "priority",
  "block_hint",
  "dimension",
  "lang",
  "source_kind",
  "audience",
  "source_file",
  "key_path",
  "pair_hash",
  "english",
  "spanish",
  "back_translation",
  "drift_score",
  "flags",
  "ai_notes",
  "origin",
  "review_state",
];
const DRIFT_POINTS = [0, 5, 20, 50, 80, 100];
const ROOT = new URL("../../../..", import.meta.url).pathname;

const blockHint = (p) => {
  const s = p.sources[0];
  if (p.kind === "family-sidecar") return `family:${p.lesson}`;
  if (p.kind === "lesson-config") return `lesson:${p.lesson}`;
  return s.file;
};

/** Judge reply for item k (0-based) of one record, or null. */
function verdictFor(res, k) {
  const j = res?.text ? extractJson(res.text) : null;
  const item = Array.isArray(j) ? j.find((x) => x && x.n === k + 1) : null;
  return item || null;
}

export function scorePair(pair, verdict, local) {
  const drift = Number.isInteger(verdict?.drift) ? Math.max(0, Math.min(5, verdict.drift)) : null;
  const flags = local.map((f) => `${f.id}: ${f.why}`);
  let score = drift === null ? 10 : DRIFT_POINTS[drift];
  if (verdict) {
    if (verdict.reg && verdict.reg !== "ok") {
      score += 40;
      flags.push(`register (model): ${verdict.reg}`);
    }
    const terms = Array.isArray(verdict.term) ? verdict.term.filter(Boolean) : [];
    if (terms.length) {
      score += Math.min(2, terms.length) * 20;
      flags.push(`terminology (model): ${terms.slice(0, 3).join(", ")}`);
    }
    const eng = Array.isArray(verdict.eng) ? verdict.eng.filter(Boolean) : [];
    if (eng.length) {
      score += 25;
      flags.push(`untranslated English (model): ${eng.slice(0, 4).join(", ")}`);
    }
  } else flags.push("no judge verdict for this pair");
  score += localScore(local);
  if (pair.kind === "family-sidecar") score += 10; // families read these pages directly
  return { priority: Math.min(100, Math.round(score)), drift, flags };
}

export async function parseResults({ results, requests, stage1, outDir, options = {} }) {
  const glossary = loadGlossaryTerms(options.root || ROOT);
  const byId = new Map(results.map((r) => [r.id, r]));
  const top = Number(options.top || 5000);
  const minPriority = Number(options.min || 15);
  const all = [];
  for (const req of requests) {
    const res = byId.get(req.id);
    req.meta.pairs.forEach((p, k) => {
      const v = verdictFor(res, k);
      const local = localFlags(p, glossary);
      const s = scorePair(p, v, local);
      all.push({ pair: p, verdict: v, ...s, local });
    });
  }
  all.sort((a, b) => b.priority - a.priority || (a.pair.id < b.pair.id ? -1 : 1));
  const rows = all
    .filter((x) => x.priority >= minPriority)
    .slice(0, top)
    .map((x, i) => ({
      rank: i + 1,
      priority: x.priority,
      block_hint: blockHint(x.pair),
      dimension: "translation",
      lang: "es",
      source_kind: x.pair.kind,
      audience: x.pair.audience,
      source_file: x.pair.sources[0].file,
      key_path: x.pair.sources[0].path,
      pair_hash: x.pair.id,
      english: x.pair.en,
      spanish: x.pair.es,
      back_translation: x.pair.bt ?? "",
      drift_score: x.drift ?? "",
      flags: x.flags.join(" | "),
      ai_notes: String(x.verdict?.why ?? "").slice(0, 300),
      origin: "ai_triage",
      review_state: "unreviewed",
    }));
  const drifts = {};
  for (const x of all) drifts[x.drift ?? "none"] = (drifts[x.drift ?? "none"] || 0) + 1;
  const summary = {
    pairs: all.length,
    onWorklist: rows.length,
    driftHistogram: drifts,
    withLocalFlags: all.filter((x) => x.local.length).length,
    noVerdict: all.filter((x) => !x.verdict).length,
    stage1Records: stage1?.results?.length ?? 0,
  };
  const files = [
    writeCsv(outDir, "spanish-review-worklist.csv", COLUMNS, rows),
    writeJsonl(
      outDir,
      "spanish-qa-all.jsonl",
      all.map((x) => ({
        id: x.pair.id,
        priority: x.priority,
        drift: x.drift,
        flags: x.flags,
        sources: x.pair.sources,
      })),
    ),
  ];
  files.push(writeOut(outDir, "summary.json", `${JSON.stringify(summary, null, 2)}\n`));
  return { ...summary, files };
}
