/**
 * Pack: answer-key-blind-solve. Turns the model's blind solves into a ranked review sheet.
 * Output (outDir): answer-key-review.csv (ranked disagreements, ambiguity, multiple-correct),
 * answer-key-all.jsonl (every item's verdict) and summary.json. Nothing here edits a key.
 */

import { writeCsv, writeJsonl, writeOut } from "../lib/io.mjs";
import { judgeItem, readSample, SCORES } from "./judge.mjs";

export const COLUMNS = [
  "rank",
  "priority_score",
  "finding",
  "item_id",
  "authored_key",
  "model_votes",
  "model_majority",
  "stem",
  "choices",
  "model_notes",
  "source_file",
  "source_path",
  "other_sources",
  "review_status",
  "note",
];
const NOTE =
  "AI first pass over public curriculum text. A person decides whether the key or the model is right.";

const choiceList = (item) =>
  item.choices ? item.choices.map((c, i) => `${i}: ${c}`).join(" | ") : "";

export async function parseResults({ results, requests, outDir, options = {} }) {
  const byItem = new Map();
  for (const r of requests) {
    const { itemId, item } = r.meta;
    byItem.set(itemId, byItem.get(itemId) ?? { item, samples: [] });
  }
  const resultById = new Map(results.map((x) => [x.id, x]));
  for (const r of requests) {
    byItem
      .get(r.meta.itemId)
      .samples.push(readSample(resultById.get(r.id) || { error: "missing" }, r.meta, r.meta.item));
  }
  const all = [];
  const counts = {};
  for (const { item, samples } of byItem.values()) {
    const v = judgeItem(item, samples);
    counts[v.finding] = (counts[v.finding] || 0) + 1;
    all.push({ item, v, samples });
  }
  const showAll = options.all === "1" || options.all === "true";
  const reported = all
    .filter((x) => showAll || (x.v.score > 0 && x.v.finding !== "NO_VALID_SAMPLES"))
    .sort((a, b) => b.v.score - a.v.score || (a.item.itemId < b.item.itemId ? -1 : 1));
  const rows = reported.map((x, i) => ({
    rank: i + 1,
    priority_score: x.v.score,
    finding: x.v.finding,
    item_id: x.item.itemId,
    authored_key:
      x.item.kind === "choice" ? `${x.item.keyIndex}: ${x.item.keyText}` : x.item.keyText,
    model_votes: JSON.stringify(x.v.votes),
    model_majority: x.v.majority ?? "",
    stem: x.item.stem,
    choices: choiceList(x.item),
    model_notes: x.samples
      .map((s) => s.note)
      .filter(Boolean)
      .join(" // "),
    source_file: x.item.sources[0].file,
    source_path: x.item.sources[0].path,
    other_sources: x.item.sources
      .slice(1)
      .map((s) => s.file)
      .join("; "),
    review_status: "ai_flag_unreviewed",
    note: NOTE,
  }));
  const files = [
    writeCsv(outDir, "answer-key-review.csv", COLUMNS, rows),
    writeJsonl(
      outDir,
      "answer-key-all.jsonl",
      all.map((x) => ({ itemId: x.item.itemId, ...x.v, sources: x.item.sources })),
    ),
  ];
  const summary = {
    items: all.length,
    reported: rows.length,
    byFinding: counts,
    scoreScale: SCORES,
  };
  files.push(writeOut(outDir, "summary.json", `${JSON.stringify(summary, null, 2)}\n`));
  return { ...summary, files };
}
