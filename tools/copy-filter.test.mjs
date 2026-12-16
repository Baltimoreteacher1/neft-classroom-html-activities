#!/usr/bin/env node
/* =============================================================================
 * copy-filter.test.mjs — the static-copy filter must be rooted, not absolute.
 * -----------------------------------------------------------------------------
 * `scripts/ship.sh` assembles its deploy worktree under `.claude/worktrees/`,
 * and cpSync hands the filter ABSOLUTE paths. When the filter tested those, the
 * `/.claude/` branch of the pattern matched every file in the worktree and the
 * entire static copy silently did nothing — Rollup's own output still landed,
 * so `dist/` looked populated while containing none of the committed statics.
 *
 * That was invisible until vite.config.js grew a fail-loudly check for four
 * critical assets, at which point every deploy was blocked by a bug that only
 * ever existed in the deploy harness. Production was never wrong: Cloudflare
 * builds on a runner with no `.claude` ancestor. That asymmetry is exactly why
 * this needs a test rather than a comment — the failure mode is invisible in
 * the environment that matters and fatal in the one you develop in.
 * ========================================================================== */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { makeCopyFilter, SKIP_COPY_RE } from "../scripts/lib/copy-filter.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

/* --- 1. The regression: a repo checked out under a `.claude/` ancestor ------ */
const WT = "/Users/x/repo/.claude/worktrees/deploy-abc";
const inWorktree = makeCopyFilter(WT);

for (const rel of [
  "assets/neft-theme.js",
  "assets/nt-page-enhance.js",
  "assets/nt-usage.js",
  "shared/save-resume/save-resume-engine.js",
  "curriculum/index.html",
  "math/unit-1/index.html",
]) {
  assert.equal(
    inWorktree(`${WT}/${rel}`),
    true,
    `"${rel}" must copy even when the repo root sits under a .claude/ directory — this is the bug that blocked every deploy`,
  );
}

/* --- 2. It must still reject what it was written to reject ----------------- */
const plain = makeCopyFilter("/Users/x/repo");
for (const rel of [
  ".claude/settings.json",
  "curriculum/thing/.claude/notes.json",
  "activities/demo/node_modules/pkg/index.js",
  "activities/demo/.git/HEAD",
  "engine/_engine/scratch.js",
  "docs/README.md",
  "activities/demo/NOTES.md",
  "lti-worker/wrangler.toml",
  "results-worker/migrations/0001_init.sql",
  "focus-school/sync-worker/src/sync-room.js",
  "math-fluency-lab/src/engine/GhostDB.ts",
  "focus-school/functions/api/state.js",
  "shai-school/functions/api/config.js",
]) {
  assert.equal(
    plain(`/Users/x/repo/${rel}`),
    false,
    `"${rel}" must NOT be copied into the published site`,
  );
}

// Build/review data is retained in source but not published when no shipped
// runtime references it. Runtime manifests remain included.
for (const rel of [
  "data/auth-baseline.json",
  "data/es-translations/hints-01.json",
  "data/audit/studio-audit/report.json",
  "data/small-group-build/2-1.json",
  "data/small-group-practice/2-1.json",
  "data/small-group-investigations/2-1.json",
  "blood-on-the-river/art/botr/ch01-scene-01.jpg",
  "data/family-background/2-1.json",
  "data/word-problems/unit-2.json",
  "data/practice-studio/skill-graph.json",
  "data/math-studio/registry.json",
  "data/curriculum-resource-taxonomy.json",
]) {
  assert.equal(plain(`/Users/x/repo/${rel}`), false, `${rel} is build-only or a duplicate asset`);
}
for (const rel of [
  "data/catalog.json",
  "data/curriculum-launch-manifest.json",
  // Fetched at runtime by assets/family-studio/index.mjs and the practice studios.
  "data/family-homework-notes/2-1.json",
  "data/practice-studio/2-1.json",
  "data/practice-studio/curiosity.json", // curriculum/family-connections/math-studio/lesson-investigation.js
  "data/invent-first/4-3.json", // engine/components/invent-scene.js
  "math/word-problems/unit-2.json", // the published copy of data/word-problems/unit-2.json
  "blood-on-the-river/art/botr/ch01-scene-01.webp",
  "blood-on-the-river/images/chapter-1/scene-01.png",
]) {
  assert.equal(plain(`/Users/x/repo/${rel}`), true, `${rel} is required runtime content`);
}

/* --- 3. Paths outside the copy root are refused, not silently relativised --- */
assert.equal(
  plain("/Users/x/other/assets/app.js"),
  false,
  "a path outside the copy root must be refused",
);

/* --- 4. The root itself copies (cpSync tests it first) --------------------- */
assert.equal(plain("/Users/x/repo"), true, "the copy root itself must not be filtered out");

/* --- 5. vite.config.js must use the rooted factory, not a bare regex -------- */
const vite = readFileSync(join(ROOT, "vite.config.js"), "utf8");
assert.match(
  vite,
  /makeCopyFilter\(__dirname\)/,
  "vite.config.js must build its copy filter with makeCopyFilter(__dirname)",
);
assert.doesNotMatch(
  vite,
  /copyFilter\s*=\s*\(src\)\s*=>\s*!SKIP_COPY_RE\.test\(src\)/,
  "vite.config.js must not test the ABSOLUTE path again — that is the bug this file exists for",
);

/* --- 6. The pattern still contains the branches the site depends on --------- */
for (const frag of ["claude", "node_modules", "_engine"]) {
  assert.ok(SKIP_COPY_RE.source.includes(frag), `SKIP_COPY_RE lost its "${frag}" branch`);
}

/* --- 7. Source stays off the public site, and counts against the 20,000-file limit -- */
// Cloudflare Pages refuses a deployment over 20,000 files ("Pages only supports up to
// 20,000 files"), which froze production on 2026-11-03 while 94 test files and the 105-file
// functions/ directory were being published. Tests are never content...
const repoFilter = makeCopyFilter("/repo");
for (const rel of [
  "assets/game-score.test.mjs",
  "algebra-balance-scale/session.test.mjs",
  "assets/class-investigation/client.test.js",
  "math/x/spec-runner.spec.ts",
]) {
  assert.equal(
    repoFilter(`/repo/${rel}`),
    false,
    `${rel} is a test file and must not be published`,
  );
}
// ...but look-alike names are real content and must still ship.
for (const rel of [
  "assets/contest.js",
  "assets/latest.mjs",
  "assets/test-utils.js",
  "math/games/testing-lab/index.html",
  "assets/respect.js",
  "curriculum/projects/studio/math.mjs",
]) {
  assert.equal(repoFilter(`/repo/${rel}`), true, `${rel} is content and must still be published`);
}
// Developer-only shared/ trees stay out of dist/ (their prose pins modules in the dist bundler); runtime files ship.
for (const rel of [
  "shared/privacy/inventory.mjs",
  "shared/privacy/inventory-annotations/device.js",
  "shared/privacy/inventory-forbidden-baseline.json",
  "shared/privacy/fixtures/pii-bad.json",
  "shared/fixtures/classes.js",
  "shared/flags/negative/bad-registry.json",
]) {
  assert.equal(
    repoFilter(`/repo/${rel}`),
    false,
    `${rel} is developer tooling and must not be published`,
  );
}
for (const rel of [
  "shared/privacy/pii.mjs",
  "shared/flags/evaluate.js",
  "shared/content-schema/v2.mjs",
]) {
  assert.equal(
    repoFilter(`/repo/${rel}`),
    true,
    `${rel} is runtime code and must still be published`,
  );
}
assert.equal(
  repoFilter("/repo/data/content/word-frequency.json"),
  false,
  "the vocab-tier word list is a build input and must not be published",
);
// The Functions source is deployed from functions/, never served from dist/.
assert.match(vite, /"functions",/, "vite.config.js SKIP_DIRS must exclude functions/");

console.log(
  "Static-copy filter: rooted at the copy root, 7 groups + the .claude-worktree regression covered.",
);
