#!/usr/bin/env node
// npm run validate:lp-review — the human-review gate for the LP lab's Spanish and lesson checks.
//   1. The registry and its packs equal a fresh build (a stale hash would let an edit keep its old review).
//   2. Every block's hash is the hash of its descriptor; every block asks for a Spanish review; sweep floor.
//   3. Every surface that shows Spanish calls a review mark; no surface text claims a review (only the status
//      module may, and only from a human record whose hash equals the page's).
//   4. A Learning Cycle lesson that records reviewers or a reviewed Spanish status has a human record for its
//      current text in data/lp-review/status-snapshot.json.
//   5. The snapshot's records are well formed. Prints reviewed / stale / pending counts.
// Seeded defects for 1, 3, 4 run first: a detector that stopped firing fails the gate.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { descriptorOf } from "../functions/_lib/review/lp-blocks.js";
import { contentHash } from "../shared/content-schema/v2.mjs";
import { LP_REVIEW_BLOCKS } from "../shared/lp-review/registry.generated.js";
import { diskIo, staleness } from "./generate-lp-review-registry.mjs";
import {
  claimsReviewed,
  dataStatusClaims,
  lessonClaims,
  MACHINE_DRAFTED,
  scanSurfaceClaims,
  snapshotProblems,
  surfaceProblems,
  tallyTargets,
} from "./lib/lp-review-gate.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FLOOR = 40;
const failures = [];
const fail = (m) => failures.push(m);

/* ---- seeded defects: each detector must catch its own ---- */
const entry = LP_REVIEW_BLOCKS.find((e) => e.group === "cycle" && e.targets.length > 1);
const seeded = [
  [
    "a line claiming a native-speaker review",
    claimsReviewed("Spanish reviewed by a native speaker."),
  ],
  [
    "a Spanish line reviewed by a bilingual teacher (es)",
    claimsReviewed("Revisado por una maestra bilingüe."),
  ],
  [
    "a lesson file with reviewers and no record",
    lessonClaims(
      [
        {
          file: "x",
          json: {
            id: entry.id.slice(9),
            review: { reviewers: [{ name: "A" }], spanish: MACHINE_DRAFTED },
          },
        },
      ],
      LP_REVIEW_BLOCKS,
      { blocks: {} },
    ).length === 1,
  ],
  [
    "a lesson file claiming a reviewed Spanish status",
    lessonClaims(
      [
        {
          file: "x",
          json: { id: entry.id.slice(9), review: { reviewers: [], spanish: "reviewed" } },
        },
      ],
      LP_REVIEW_BLOCKS,
      { blocks: {} },
    ).length === 1,
  ],
  [
    "a record for other text",
    lessonClaims(
      [{ file: "x", json: { id: entry.id.slice(9), review: { reviewers: [{ name: "A" }] } } }],
      LP_REVIEW_BLOCKS,
      {
        blocks: {
          [entry.id]: {
            targets: [
              {
                dimension: "translation",
                lang: "es",
                state: "reviewed",
                reviewedHash: "0".repeat(64),
                role: "language",
                date: "2026-12-02",
              },
            ],
          },
        },
      },
    ).length === 1,
  ],
  [
    "a data status beyond draft with no record",
    dataStatusClaims(
      [{ blockId: "lp:scaffold:pilot", status: "native-reviewed", where: "x" }],
      LP_REVIEW_BLOCKS,
      { blocks: {} },
    ).length === 1,
  ],
  [
    "a reviewed record with no role",
    snapshotProblems(
      { blocks: { [entry.id]: { targets: [{ dimension: "translation", state: "reviewed" }] } } },
      LP_REVIEW_BLOCKS,
    ).length === 1,
  ],
];
const negatives = [
  [
    "a denial is not a claim",
    !claimsReviewed("The Spanish has not been reviewed by a native speaker."),
  ],
  [
    "a Spanish denial is not a claim",
    !claimsReviewed("No ha sido revisado por un traductor humano."),
  ],
  [
    "a record for the current text backs a lesson",
    lessonClaims(
      [{ file: "x", json: { id: entry.id.slice(9), review: { reviewers: [{ name: "A" }] } } }],
      LP_REVIEW_BLOCKS,
      {
        blocks: {
          [entry.id]: {
            targets: [
              {
                dimension: "translation",
                lang: "es",
                state: "reviewed",
                reviewedHash: entry.hash,
                role: "language",
                date: "2026-12-02",
              },
            ],
          },
        },
      },
    ).length === 0,
  ],
];
for (const [name, caught] of seeded) if (!caught) fail(`self-test: the gate did not catch ${name}`);
for (const [name, quiet] of negatives) if (!quiet) fail(`self-test: false positive: ${name}`);
const edited = await staleness({
  ...diskIo,
  read: (p) => diskIo.read(p).replace(/("es": ")([^"]{3})/, "$1X$2"),
});
if (!edited.issues.length)
  fail("self-test: editing a Spanish string did not make the registry stale");

/* ---- 1 + 2: registry ---- */
const fresh = await staleness();
for (const i of fresh.issues) fail(`registry: ${i.file} ${i.why} (run npm run generate:lp-review)`);
if (LP_REVIEW_BLOCKS.length < FLOOR)
  fail(`registry: ${LP_REVIEW_BLOCKS.length} blocks, expected at least ${FLOOR}`);
for (const e of LP_REVIEW_BLOCKS) {
  if ((await contentHash(descriptorOf(e))) !== e.hash)
    fail(`registry: ${e.id} hash is not the hash of its descriptor`);
  if (!e.targets.some((t) => t.dimension === "translation" && t.lang === "es"))
    fail(`registry: ${e.id} asks for no Spanish review`);
}

/* ---- 3: surfaces ---- */
const read = (f) =>
  fs.existsSync(path.join(ROOT, f)) ? fs.readFileSync(path.join(ROOT, f), "utf8") : null;
for (const p of surfaceProblems(LP_REVIEW_BLOCKS, read)) fail(`surface: ${p}`);
const walk = (dir, ok) =>
  fs.existsSync(path.join(ROOT, dir))
    ? fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((d) => {
        const rel = `${dir}/${d.name}`;
        return d.isDirectory() ? walk(rel, ok) : ok(rel) ? [rel] : [];
      })
    : [];
const surfaceFiles = [
  ...walk(
    "access-practice-lab/src",
    (f) => /\.js$/.test(f) && !f.startsWith("access-practice-lab/src/review/"),
  ),
  ...walk("lp", (f) => /\.html$/.test(f)),
  // review-status.mjs is the status mark itself: it prints "Spanish reviewed by <role>" only when
  // tools/lp/data/spanish-review.json holds a recorded review, so its own text is not a claim.
  ...walk("tools/lp/site", (f) => /\.mjs$/.test(f) && f !== "tools/lp/site/review-status.mjs"),
  ...walk(
    "access-teacher",
    (f) => /\.(js|html)$/.test(f) && !f.startsWith("access-teacher/review/"),
  ),
].map((file) => ({ file, text: read(file) }));
if (surfaceFiles.length < 200)
  fail(`surface sweep covered ${surfaceFiles.length} files, expected at least 200`);
for (const c of scanSurfaceClaims(surfaceFiles))
  fail(`claim: ${c.file}:${c.line} says content was reviewed: "${c.text}"`);

/* ---- 4 + 5: lessons and snapshot ---- */
const snapshot = JSON.parse(read("data/lp-review/status-snapshot.json") || '{"blocks":{}}');
const lessons = LP_REVIEW_BLOCKS.filter(
  (e) => e.group === "cycle" && e.id !== "lp:cycle:demo-journey",
).map((e) => {
  const file = `access-practice-lab/content/cycle/${e.id.slice(9)}.json`;
  return { file, json: JSON.parse(read(file)) };
});
if (!lessons.length) fail("no Learning Cycle lessons were checked");
for (const c of lessonClaims(lessons, LP_REVIEW_BLOCKS, snapshot))
  fail(`lesson: ${c.file} ${c.why}`);
for (const p of snapshotProblems(snapshot, LP_REVIEW_BLOCKS)) fail(`snapshot: ${p}`);
const pilot = JSON.parse(read("access-practice-lab/content/scaffold/pilot.json"));
const statuses = [];
(function find(node, trail) {
  if (Array.isArray(node)) return node.forEach((v, i) => find(v, `${trail}[${i}]`));
  if (!node || typeof node !== "object") return;
  for (const [k, v] of Object.entries(node)) {
    if (k === "status" && typeof v === "string")
      statuses.push({
        blockId: "lp:scaffold:pilot",
        status: v,
        where: `scaffold/pilot.json ${trail}`,
      });
    else find(v, `${trail}/${k}`);
  }
})(pilot, "");
if (!statuses.length)
  fail("scaffold/pilot.json: no review statuses found; the data-driven label check swept nothing");
for (const p of dataStatusClaims(statuses, LP_REVIEW_BLOCKS, snapshot)) fail(`data: ${p}`);

const n = tallyTargets(LP_REVIEW_BLOCKS, snapshot);
console.log(
  `LP review: ${LP_REVIEW_BLOCKS.length} blocks, ${n.targets} checks: ${n.reviewed} reviewed by a person at the current text, ${n.stale} reviewed but the text changed since, ${n.pending} pending. Snapshot ${snapshot.capturedAt ? `captured ${snapshot.capturedAt}` : "empty (no human review recorded)"}; ${surfaceFiles.length} surface files swept.`,
);
if (failures.length) {
  for (const f of failures) console.error(`FAIL ${f}`);
  process.exit(1);
}
console.log("PASS validate:lp-review");
