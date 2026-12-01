#!/usr/bin/env node
// Build the alignment crosswalk CSV and the blind second-rater sheet from crosswalk.json.
// The blind sheet carries the task text but none of the first rater's labels. Usage: node tools/wida-slice/build-crosswalk-sheets.mjs
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const DIR = `${ROOT}docs/language-page/wida-slice-g3-ela-u4/`;
const cw = JSON.parse(fs.readFileSync(`${DIR}crosswalk.json`, "utf8"));
const CORPUS = `${ROOT}reports/wida-slice/phase2/corpus.json`;
if (!fs.existsSync(CORPUS))
  execFileSync("node", [`${ROOT}tools/wida-slice/dump-unit-corpus.mjs`, cw.unit, CORPUS], {
    stdio: "inherit",
  });
const corpus = JSON.parse(fs.readFileSync(CORPUS, "utf8"));
const field = (i, k) =>
  corpus.find((r) => r.src === "unit" && r.path === `activities[${i}].${k}`)?.text ?? "";
const q = (v) => `"${String(v ?? "").replaceAll('"', '""')}"`;
const row = (cells) => cells.map(q).join(",");

const full = [
  row([
    "id",
    "title",
    "domain",
    "kind",
    "klu",
    "kluSecondary",
    "dimension",
    "canDo",
    "confidence",
    "why",
  ]),
];
const blind = [
  row([
    "id",
    "title",
    "domain",
    "student-facing task",
    "supported version (middle tier)",
    "your KLU (Narrate/Inform/Explain/Argue/None)",
    "your secondary KLU",
    "dimension (discourse/sentence/word-phrase)",
    "lowest WIDA level (1-6) who can do this with the support shown",
    "confidence (high/medium/low)",
    "notes",
  ]),
];
for (const it of cw.items) {
  const i = Number(it.id.slice(1)) - 1;
  full.push(
    row([
      it.id,
      it.title,
      it.domain,
      it.kind,
      it.klu,
      it.kluSecondary,
      it.dimension,
      it.canDo,
      it.confidence,
      it.why,
    ]),
  );
  const task =
    field(i, "mission") ||
    (it.id === "A15"
      ? "Listen. Then tap the word that matches."
      : "Listen. Then tap the group where it belongs.");
  blind.push(
    row([it.id, it.title, it.domain, task, field(i, "support.l3_4"), "", "", "", "", "", ""]),
  );
}
fs.writeFileSync(`${DIR}crosswalk.csv`, `${full.join("\n")}\n`);
fs.writeFileSync(`${DIR}rater-2-blind.csv`, `${blind.join("\n")}\n`);
console.log(`${cw.items.length} items -> crosswalk.csv, rater-2-blind.csv`);
