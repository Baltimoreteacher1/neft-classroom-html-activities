#!/usr/bin/env node
/**
 * build-report.mjs: inventory + cached Rekognition findings -> the committed audit outputs.
 *
 *   docs/aws-credits/image-audit-2026-12-02.findings.json   snapshot (inputs of the rules)
 *   docs/aws-credits/image-audit-2026-12-02.csv             one row per unique image
 *   docs/aws-credits/image-audit-2026-12-02.md              summary, flagged lists, method, spend
 *
 *   node tools/image-audit/build-report.mjs --credits-before 199.64 --credits-after 199.0
 *
 * Reads $IMAGE_AUDIT_STATE (outside the repo) and the spend ledger; writes only under docs/aws-credits/.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { readLedger } from "../aws-credits/spend-guard.mjs";
import { classifyImage } from "./classify.mjs";
import { STATE_DIR } from "./inventory.mjs";
import { countBy, rowsFromSnapshot, toCsv } from "./report-rows.mjs";
import { LEDGER_PATH, readFinding } from "./run-rekognition.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
export const OUT = join(ROOT, "docs/aws-credits");
export const BASENAME = "image-audit-2026-12-02";
const arg = (n) => {
  const i = process.argv.indexOf(`--${n}`);
  return i >= 0 ? process.argv[i + 1] : null;
};

export function buildSnapshot(inv) {
  const images = inv.images.map((r) => {
    const f = readFinding(r.hash);
    const keep = r.status === "audit";
    return {
      hash: r.hash,
      paths: r.paths,
      bytes: r.bytes,
      width: r.width,
      height: r.height,
      status: r.status,
      codeRefs: r.codeRefs?.length ? r.codeRefs.slice(0, 1) : [],
      refs: r.refs.map(
        ({ page, alt, role, ariaHidden, cls, inControl, controlHasText, figure, line }) => ({
          page,
          alt,
          role,
          ariaHidden,
          cls,
          inControl,
          controlHasText,
          figure,
          line,
        }),
      ),
      text:
        keep && f.text
          ? {
              items: f.text.items
                .filter((t) => t.k === "LINE")
                .map(({ t, c, k, y, x }) => ({ t, c, k, y, x })),
            }
          : null,
      moderation: keep && f.moderation ? f.moderation : null,
      labels: keep && f.labels ? f.labels : null,
    };
  });
  return {
    schema: 1,
    generatedAt: new Date().toISOString(),
    counts: { ...inv.counts, missing: inv.counts.missing.length },
    images,
  };
}

/** Show the specific (leaf) moderation labels; the CSV keeps the full parent chain. */
const leafLabels = (s) => {
  const parts = s.split("; ");
  const leaves = parts.filter((p) => p.includes(">")).map((p) => p.split(">").pop());
  return [...new Set(leaves.length ? leaves : parts)].join("; ");
};
const esc = (s) => String(s).replace(/\|/g, "\\|").replace(/\n/g, " ");
const short = (s, n = 90) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

function render(snap, rows, extra) {
  const by = countBy(rows);
  const codeCount = {};
  for (const r of rows)
    for (const c of r.findings.split("; ").filter(Boolean)) {
      const k = c.split(":")[0];
      codeCount[k] = (codeCount[k] || 0) + 1;
    }
  const mod = rows.filter((r) => r.proposed_action === "moderation-flag");
  const modAny = rows.filter((r) => r.moderation_labels);
  const mism = rows.filter((r) => r.findings.includes("alt-mismatch"));
  const textNoAlt = rows.filter((r) => r.findings.includes("alt-empty-with-text"));
  const person = rows.filter((r) => r.findings.includes("person-photo-hint"));
  const skipped = rows.filter((r) => r.proposed_action.startsWith("skipped-"));
  const needs = rows.filter((r) => r.proposed_action === "needs-alt");
  const ledger = readLedger(LEDGER_PATH);
  const w = ledger.workloads.W9 || {};
  const tbl = (head, list, cols) =>
    list.length
      ? [
          `| ${head.join(" | ")} |`,
          `| ${head.map(() => "---").join(" | ")} |`,
          ...list.map((r) => `| ${cols(r).map(esc).join(" | ")} |`),
        ].join("\n")
      : "_None._";
  const pageRefs = snap.images.reduce((s, i) => s + i.refs.length, 0);
  return `# Image alt-text and safety audit, 2026-12-02

**Status: machine-generated audit. Nothing here is human-reviewed, and no alt text on the site was changed by this pass.** Amazon Rekognition (us-east-2) read each unique raster image. Its text, moderation and label results are evidence for a person to check, not verdicts. Labels are keywords to help someone write alt text; they are not alt text.

Row-per-image data: [\`${BASENAME}.csv\`](./${BASENAME}.csv). Inputs to every rule (raw Rekognition answers plus each page reference and its alt): [\`${BASENAME}.findings.json\`](./${BASENAME}.findings.json). \`node tools/validate-image-alt-audit.mjs\` re-derives the CSV from that snapshot offline.

## Scope

- Pages scanned: ${snap.counts.pages} tracked HTML files (dev-only folders, \`personal/\` and any path matching \`roster|student-work|grades|submissions|private|backup|export\` excluded).
- \`<img>\` tags found: ${snap.counts.imgTags}. SVG: ${snap.counts.svg} (excluded by design: text in SVG is already text). Inline \`data:\` images: ${snap.counts.data} (not audited). External \`src\`: ${snap.counts.external}. Templated \`src\` built by script: ${snap.counts.templated} (not resolvable statically). Broken local references: ${snap.counts.missing}.
- Raster files audited as unique contents: ${rows.length} (${pageRefs} page references). Rasters that no HTML page references are included when a script, stylesheet or JSON names them or they sit in a site asset folder (Blood on the River art, graphic novel art, game and adventure art), because script-built pages can still show them. The Reading Expeditions paintings are not on origin/main yet, so they are not in this audit and need the same pass after they merge.
- Skipped, never sent to AWS: ${skipped.length} (${Object.entries(countBy(skipped))
    .map(([k, v]) => `${k.replace("skipped-", "")} ${v}`)
    .join(", ")}).

## Counts per proposed action

| Proposed action | Images |
| --- | ---: |
${Object.entries(by)
  .sort((a, b) => b[1] - a[1])
  .map(([k, v]) => `| ${k} | ${v} |`)
  .join("\n")}

Finding codes (an image can carry several): ${
    Object.entries(codeCount)
      .sort((a, b) => b[1] - a[1])
      .map(([k, v]) => `\`${k}\` ${v}`)
      .join(", ") || "none"
  }.

Action meanings: \`moderation-flag\` (any Rekognition moderation label at 50% confidence or more), \`alt-mismatch\` (image holds readable text and the alt omits it), \`needs-alt\` (alt missing or empty on an image that carries text, acts as a link or button with no other name, or looks informative: 150px or larger, not marked decorative), \`decorative-ok\` (alt="" on a small, decorative or captioned image), \`ok\` (alt present, nothing found), \`unreferenced\` (no page <img> uses it, so there is no alt to judge).

## Moderation flags (child-safety check)

${mod.length} images carry a moderation label. Rekognition's classifier is built for photographs and is known to misread classical-style paintings and cartoon bodies, so each one needs a person to look at the image and decide. Nothing was removed or changed.

${tbl(["Image", "Labels @ confidence", "Used on"], modAny, (r) => [r.path, leafLabels(r.moderation_labels), r.reachability])}

## Images of text whose alt does not carry the text (WCAG 1.4.5)

Alt present but missing the visible words (${mism.length}):

${tbl(["Image", "Visible text", "Current alt"], mism, (r) => [r.path, short(r.visible_text), short(r.current_alt)])}

Alt empty or missing on an image with readable text (${textNoAlt.length}):

${tbl(["Image", "Visible text", "Min confidence", "Pages"], textNoAlt, (r) => [r.path, short(r.visible_text), r.text_min_confidence, r.page_count])}

## Other needs-alt images (${needs.length} total, text cases above included)

The CSV lists label keywords for each. Open it and filter \`proposed_action = needs-alt\`.

## Photographic-looking images with a person (review for real people)

Labels read Person plus Photography or Portrait. Most of these should be AI-painted or cartoon art; a person should confirm none is a photo of a real person (${person.length}).

${tbl(["Image", "Keywords"], person, (r) => [r.path, r.label_keywords])}

## Skipped for possible real people, never sent (${skipped.filter((r) => r.proposed_action === "skipped-possible-photo").length})

Stock or camera-style files (camera EXIF, photo-style names, video poster frames, publisher \`reveal-assets\` JPEGs). Listed so someone can check them by eye.

${tbl(["Image", "Reason"], skipped, (r) => [r.path, r.proposed_action.replace("skipped-", "")])}

## Method and limits

- Inventory: \`tools/image-audit/inventory.mjs\`. Unique by sha256; every referencing page and alt recorded in repo order. Cache outside the repo in \`~/neft-backups/aws-credits/vision/\`.
- Calls: \`tools/image-audit/run-rekognition.mjs\` (DetectText, DetectModerationLabels at MinConfidence 50, DetectLabels at 75), each priced through \`tools/aws-credits/spend-guard.mjs\` (workload W9). WebP, GIF, AVIF and files over 5 MB were sent as JPEG copies (quality 90, longest side up to 3,000 px) made in the cache; PNG and JPEG files under 5 MB were sent as they are.
- Rules: \`tools/image-audit/classify.mjs\`. Visible text is LINE detections at 90% confidence or more, photo-credit lines removed. An alt "carries" the text when 60% of the visible words (three letters or more) appear in it.
- Not covered: images created by script (alt set in JS), inline data: images, CSS backgrounds, PDFs, video frames, and Rekognition's own blind spots (stylised or handwritten text, very small text, non-Latin scripts).
- Prices: Rekognition Group 2 image APIs at $0.0010 per image, read from the AWS Price List API for us-east-2 (published 2026-09-11) and the pricing page on 2026-12-02.

## Spend

- Calls billed (ledger, workload W9): ${Object.entries(w.units || {})
    .map(([k, v]) => `${k.replace("rekognition.", "")} ${v}`)
    .join(", ")}.
- Ledger actual: $${(w.actualUsd ?? 0).toFixed(3)} (cap $${w.capUsd}).
- Credits remaining: ${extra.creditsAfter ? `$${extra.creditsAfter} after the run (was $${extra.creditsBefore})` : `$${extra.creditsBefore} at start; Cost data lags up to a day`}.
`;
}

async function main() {
  const inv = JSON.parse(readFileSync(join(STATE_DIR, "inventory.json"), "utf8"));
  const snap = buildSnapshot(inv);
  const rows = rowsFromSnapshot(snap);
  mkdirSync(OUT, { recursive: true });
  writeFileSync(join(OUT, `${BASENAME}.findings.json`), `${JSON.stringify(snap)}\n`);
  writeFileSync(join(OUT, `${BASENAME}.csv`), toCsv(rows));
  writeFileSync(
    join(OUT, `${BASENAME}.md`),
    render(snap, rows, {
      creditsBefore: arg("credits-before") || "199.64",
      creditsAfter: arg("credits-after"),
    }),
  );
  console.log(JSON.stringify({ rows: rows.length, byAction: countBy(rows) }, null, 2));
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
