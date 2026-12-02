#!/usr/bin/env node
/**
 * validate-image-alt-audit.mjs: the committed image audit must be internally consistent.
 *
 * Offline: reads only docs/aws-credits/image-audit-2026-12-02.{findings.json,csv,md}. It does NOT
 * look at the site's current pages, so a new or edited image can never fail it (that would be a
 * nag, not a defect). It proves three things, each an exact comparison:
 *   1. the CSV is byte-identical to what tools/image-audit/classify.mjs derives from the saved
 *      Rekognition findings (a hand-edited row, or rules changed without regenerating, fails);
 *   2. every audited image carries all three API answers (no half-run);
 *   3. the per-action counts printed in the report equal the CSV's.
 * Regenerate with: node tools/image-audit/build-report.mjs
 */
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { countBy, rowsFromSnapshot, toCsv } from "./image-audit/report-rows.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DIR = join(ROOT, "docs/aws-credits");
const BASE = "image-audit-2026-12-02";
const problems = [];
const fail = (m) => problems.push(m);

export function check({ snap, csv, md }) {
  const out = [];
  if (!snap.images?.length) out.push("snapshot holds zero images");
  const rows = rowsFromSnapshot(snap);
  if (toCsv(rows) !== csv)
    out.push("CSV differs from the rows derived from the saved findings (stale or hand-edited)");
  for (const i of snap.images) {
    if (i.status === "audit" && !(i.text && i.moderation && i.labels))
      out.push(`${i.paths[0]}: audited image is missing an API answer`);
    if (i.status !== "audit" && (i.text || i.moderation || i.labels))
      out.push(`${i.paths[0]}: skipped image carries Rekognition data`);
  }
  for (const [action, n] of Object.entries(countBy(rows))) {
    if (!md.includes(`| ${action} | ${n} |`)) out.push(`report does not state "${action}: ${n}"`);
  }
  return out;
}

function selfTest() {
  const img = (extra) => ({
    hash: "a".repeat(64),
    paths: ["x.png"],
    width: 300,
    height: 300,
    status: "audit",
    refs: [{ page: "p.html", alt: "" }],
    text: { items: [] },
    moderation: { items: [] },
    labels: { items: [{ n: "Bridge", c: 90, parents: [] }] },
    ...extra,
  });
  const snap = { images: [img()] };
  const csv = toCsv(rowsFromSnapshot(snap));
  const md = "| needs-alt | 1 |";
  const good = check({ snap, csv, md });
  if (good.length) throw new Error(`self-test: clean fixture reported ${good}`);
  const mustFail = [
    ["edited CSV row", { snap, csv: csv.replace("needs-alt", "decorative-ok"), md }],
    [
      "missing API answer",
      {
        snap: { images: [img({ labels: null })] },
        csv: toCsv(rowsFromSnapshot({ images: [img({ labels: null })] })),
        md: "| not-audited | 1 |",
      },
    ],
    ["report count drift", { snap, csv, md: "| needs-alt | 2 |" }],
    ["empty snapshot", { snap: { images: [] }, csv: toCsv([]), md: "" }],
  ];
  for (const [name, input] of mustFail)
    if (!check(input).length) throw new Error(`self-test: "${name}" was not detected`);
}

selfTest();
const snap = JSON.parse(readFileSync(join(DIR, `${BASE}.findings.json`), "utf8"));
const csv = readFileSync(join(DIR, `${BASE}.csv`), "utf8");
const md = readFileSync(join(DIR, `${BASE}.md`), "utf8");
for (const p of check({ snap, csv, md })) fail(p);
if (problems.length) {
  console.error(`FAIL validate-image-alt-audit: ${problems.length} problem(s)`);
  for (const p of problems.slice(0, 20)) console.error(`  - ${p}`);
  process.exit(1);
}
console.log(
  `PASS validate-image-alt-audit: ${snap.images.length} images, CSV re-derived from saved findings (offline); self-tests 4/4`,
);
