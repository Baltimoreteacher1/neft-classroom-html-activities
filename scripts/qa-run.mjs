#!/usr/bin/env node
/* =============================================================================
 * qa-run.mjs — parallel, de-duplicated, change-scoped QA runner.
 * -----------------------------------------------------------------------------
 *   node scripts/qa-run.mjs              # FULL gate (what pre-push runs)
 *   node scripts/qa-run.mjs --changed    # inner-loop gate, scoped to git diff
 *   node scripts/qa-run.mjs --only a,b   # run named checks only
 *   node scripts/qa-run.mjs --list       # print the resolved check set, run none
 *   node scripts/qa-run.mjs --jobs 4     # override concurrency
 *
 * WHY THIS EXISTS
 * ---------------
 * scripts/qa-loop.sh ran 18 npm scripts strictly serially, and six of them
 * (test, validate:static, validate:reveal-math, validate:save-resume,
 * validate:injection, audit:links) were ALREADY members of `npm run validate`,
 * so they executed twice. Measured on 2026-08-01: 90s wall, ~24s of it pure
 * duplicate work, and 39 of the 45 distinct checks finish in under a second
 * while three long poles (build 15s, validate:js-syntax 21s, test 21s) blocked
 * everything behind them.
 *
 * This runner keeps the check SET identical — nothing is dropped, so the
 * deploy gate is exactly as strict — and only changes the scheduling:
 *
 *   • `validate` is EXPANDED into its members (read out of package.json, never
 *     hard-coded here) so they can run concurrently.
 *   • Every check runs at most once.
 *   • Independent checks run in a worker pool; only declared dependencies wait.
 *
 * CHANGE-SCOPED MODE (--changed) is for the inner dev loop, NOT for the deploy
 * gate. It is DEFAULT-DENY: a changed path that matches no coverage rule
 * escalates to the full set. It can only ever run fewer checks when every
 * changed file is provably covered by a narrower set.
 * ========================================================================== */

import { execFile, execFileSync } from "node:child_process";
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { cpus, setPriority, tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SKIP_EXIT } from "../tools/lib/skip-exit.mjs";
import { UNIT4 } from "./generate-practice-studios.mjs";
import { acquireGateLock } from "./lib/qa-lock.mjs";
import { execGroup } from "./lib/run-group.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
const SCRIPTS = pkg.scripts || {};

/* --------------------------------------------------------------------------
 * The gate definition. This list is the SUPERSET of what scripts/qa-loop.sh
 * ran; `validate` is expanded below, which pulls in everything it chains.
 * Generators, formatters and anything that deploys stay out — this must remain
 * read-only apart from `build`.
 * ------------------------------------------------------------------------ */
/**
 * Turn a child process error into one of three outcomes.
 *
 * PASS / FAIL / SKIP, never two of them wearing the same face. Exit 3 is the
 * repo-wide SKIP code (tools/lib/skip-exit.mjs): the check could not run and
 * verified nothing. Exported so tools/skip-honesty.test.mjs can pin the mapping
 * — the whole point is that this classification cannot quietly regress to
 * "non-zero means fail, zero means pass".
 */
function classifyResult(err) {
  // A killed child is a TIMEOUT, and a timeout is a FAILURE — never a skip.
  // `execFile` reports the kill as `err.killed`, and the exit code it carries
  // is the signal's, not the check's, so this must be tested BEFORE the
  // SKIP_EXIT comparison or a check killed mid-run could land on exit 3 and be
  // waved through as "did not run" instead of stopping the push.
  if (err?.killed) return { ok: false, skipped: false, timedOut: true, status: "TIMEOUT" };
  const skipped = err?.code === SKIP_EXIT;
  const ok = !err;
  return { ok, skipped, timedOut: false, status: skipped ? "SKIP" : ok ? "PASS" : "FAIL" };
}

/* How long any one check may run before it is killed and failed.
 *
 * There was no timeout at all until 2026-08-20: `execFile` was called without
 * one, so a check that hung hung `git push` with it, forever, with no output
 * saying which check was stuck. The realistic outcome of that is not a patient
 * wait — it is `--no-verify` becoming muscle memory, which disables the entire
 * gate. A bounded, named, loud failure is strictly better than an unbounded
 * wait.
 *
 * The ceiling is deliberately far above the slowest real check (`test`, ~76s;
 * `validate:production`, ~138s when run): this exists to catch a HANG, not to
 * police slowness, and a timeout tight enough to trip on a loaded laptop is a
 * flake that trains people to bypass it. Override with QA_TIMEOUT_MS. */
const TIMEOUT_MS = Number(process.env.QA_TIMEOUT_MS || 15 * 60 * 1000);

const GATE = [
  "validate:learning-sequence",
  "validate:prep-rigor",
  "build",
  "audit:content",
  // `check` (biome check), NOT `lint` (biome lint). Both are read-only, but
  // `lint` ignores formatting, and `biome check` -- the thing the PR-only
  // Pre-Deploy Gate actually runs -- does not. Because every deploy here goes
  // straight to `main` via `npm run ship`, which opens no PR, nothing ran
  // `biome check` for weeks and 32 format errors banked up unseen on `main`.
  // `check` is a strict superset of `lint`, so this only ever catches more.
  "check",
  "validate",
  "validate:homework",
  "validate:practice",
  "validate:lesson-boot",
  "validate:palette",
  "validate:no-purple",
  "validate:studio-guess-browser",
  "validate:studio-layout-browser",
  "validate:studio-answer-bias",
  "validate:u4-whole-check-browser",
  "audit",
  "audit:curriculum",
  "audit:homework",
  // Boots six representative built pages in a real browser and fails on any
  // page error, non-/api 4xx, or raw JS leaked into body text. It served the
  // SOURCE tree until 2026-08-20, so it failed 6/6 on Vite-resolved specifiers
  // and was never wired; it now serves dist/, which is what Cloudflare serves.
  "smoke:injection",
  "validate:html-experiences-browser",
  "validate:game-transformation-browser",
  "validate:language-page-mystery-studio",
  "validate:language-page-mystery-studio-browser",
  "validate:axiom-legends",
];

/* `build` is a BARRIER, not just a peer. It is the only member of the gate that
 * writes to the working tree — the injectors under tools/inject-*.mjs rewrite
 * curriculum pages, generate-printable-lesson.mjs emits lesson HTML, and vite
 * populates dist/. Every validator reads some of that, so running one
 * concurrently with the build would let it observe a half-written tree. The
 * serial loop got this right by accident (build was simply first); here it is
 * declared. Cost: the build's 15s stays on the critical path. Benefit: the
 * remaining 46 checks then collapse from ~75s of queueing to one ~21s wave.
 *
 * In --changed mode `build` is only added when a check in NEEDS_DIST is
 * selected (and either --push is set or dist/index.html is missing). */
const needsOf = (c) => (c === "build" ? [] : ["build"]);

/* Checks that serve or inspect `dist/` directly. When `--changed` runs with
 * `--push` (or in a worktree without `dist/index.html`) and any of these is in
 * the selected set, `build` is prepended automatically. */
const NEEDS_DIST = new Set([
  "validate:engine-games-dist",
  "validate:universe-games-dist",
  "validate:lesson-game-buttons-dist",
  "validate:game-transformation-browser",
  "validate:fluency-family-browser",
  "validate:html-experiences-browser",
  "validate:language-page-mystery-studio-browser",
  "validate:hub",
  "validate:resource-baseline",
  "validate:dist-file-budget",
  "validate:projects-registry",
  "validate:projects-identity",
  "validate:notebook",
  "validate:notebook-render",
  "validate:flow-walk",
  "validate:visibility",
  "validate:lesson-boot",
  "smoke:injection",
]);

/* Never run more than one of these at a time. `validate:lesson-boot` binds a
 * fixed port; `smoke:injection` launches a second Chromium, and two browser
 * harnesses racing on a loaded machine is how a gate becomes flaky enough to
 * get bypassed.
 *
 * `validate:visibility` joined them on 2026-08-26. It was already a browser
 * harness with its own static server, and it got heavier that day — it now
 * opens five pages instead of three and DRIVES them (answering a warm-up and
 * submitting it) rather than just measuring a first paint. Run alongside the
 * other two it produced exactly the failures this comment describes, and they
 * were the convincing kind: `Failed to resolve module specifier "web-vitals"`
 * and an `ERR_HTTP_RESPONSE_CODE_FAILURE` for a file that was on disk the whole
 * time. Both read as real page defects. Both vanish when the check runs on its
 * own against the same dist/. A third Chromium was the difference. */
const EXCLUSIVE = new Set([
  "validate:nexus-browser",
  "validate:unit-7-museum-browser",
  "validate:engine-games-browser",
  "validate:engine-games-dist",
  "validate:universe-games-browser",
  "validate:universe-games-dist",
  "validate:lesson-game-buttons",
  "validate:lesson-game-buttons-dist",
  "validate:game-transformation-browser",
  "validate:language-page-mystery-studio-browser",
  "validate:html-experiences-browser",
  "validate:project-studio-browser",
  "validate:projects-gallery-browser",
  "validate:projects-portfolio-browser",
  "validate:projects-views-browser",
  "validate:fluency-workshops-browser",
  "validate:lesson-boot",
  "validate:palette",
  "validate:no-purple",
  "validate:learning-labs-browser",
  "validate:family-experience-browser",
  "validate:family-design-tokens",
  "validate:family-visual",
  "validate:family-body-tokens",
  "validate:family-a11y",
  "validate:family-performance",
  "validate:fluency",
  "validate:fluency-family-browser",
  "validate:fluency-family-session",
  "validate:fluency-v7-browser",
  "validate:fluency-investigations-browser",
  "validate:family-expedition-browser",
  "validate:studio-enhancements-browser",
  "validate:studio-linked-models-browser",
  "validate:studio-pathways-browser",
  "validate:studio-curiosity-browser",
  "validate:curiosity-scorm-browser",
  "validate:studio-lab-browser",
  "validate:motion-exponents-browser",
  "validate:studio-guess-browser",
  "validate:studio-layout-browser",
  "validate:u4-whole-check-browser",
  "validate:u4-adaptive-browser",
  "validate:math-workbench-browser",
  "validate:all-resources-browser",
  "validate:find-browser",
  "validate:lp-core-design",
  "validate:access-lab",
  "smoke:injection",
  "validate:visibility",
  // `validate:flow-walk` joined them on 2026-08-28. It is the heaviest browser
  // member of the set — it opens two pages per lesson (one to read the taught
  // sequence, one to walk it clean) and drives ~10 navigations on each.
  "validate:flow-walk",
  // `validate:injection` joined them on 2026-10-22, for a different reason: it scans the working tree, and
  // `tools/gate-mutation.test.mjs` (inside `test`) briefly plants `lessons/zz-gate-mutation.html` there to prove
  // that very check can fail. Run side by side, the scan sometimes saw the planted file and failed the push
  // ("1 unbalanced") while passing on its own; on 2026-10-22 it failed four ship attempts in a row. ALONE it runs
  // after everything else has finished, so it can only ever see the real tree.
  "validate:injection",
  // A Chromium sweep of every Language Studio screen; it is the heaviest browser check in the BCPSS rule.
  "validate:bcpss-studio-sweep",
  "validate:bcpss-studio-links-e2e",
  "validate:bcpss-module-e2e",
]);

/* --------------------------------------------------------------------------
 * Change coverage. Each rule is [RegExp, checks[]]. A changed path uses the
 * FIRST matching rule. Unmatched paths force the full gate, so adding a new
 * kind of file is safe by default — it just costs a full run until someone
 * teaches this table about it.
 * ------------------------------------------------------------------------ */
/* Always-on (cheap). `validate:js-syntax` is deliberately NOT here: it sweeps
 * ~1,000 files plus ~3,100 inline blocks and costs 23s, which would be the
 * whole budget of a "fast" lane. It is added below only when a changed path can
 * actually carry a script, and the full gate at push time runs it regardless. */
const UNIVERSAL = ["check"];

/* COMMIT TIER. A commit is an inner-loop save point (this repo auto-commits during sessions), so the
 * commit hook runs only checks that are static (no dist/, no browser), measured at under ~25 s each
 * (.qa-logs: check 5, validate:static 3, validate:secrets 8, validate:js-syntax 23, the rest 0-3 s).
 * Everything else the change-scoped set selects (`test`, `validate:access-lab`, browser sweeps,
 * `build`) is DEFERRED to pre-push, which diffs origin/main...HEAD and so selects a superset for the
 * same commits. Deferral never drops a check from the path to production; it only moves it from every
 * commit to the one push that deploys. tools/qa-run.test.mjs pins this. */
const COMMIT_FAST = new Set([
  "check",
  "typecheck",
  "validate:deps-installed",
  "validate:sync-conflicts",
  "validate:workflow-yaml",
  "validate:determinism",
  "validate:extra-help",
  "validate:static",
  "validate:secrets",
  "validate:js-syntax",
  "validate:css-integrity",
  "validate:gate-coverage",
  "validate:plan-notes",
  "validate:data-contracts",
  "validate:lp-separation",
]);
/** Split a resolved check list into what the commit hook runs and what waits for push. */
function commitTier(checks) {
  return {
    run: checks.filter((c) => COMMIT_FAST.has(c)),
    deferred: checks.filter((c) => !COMMIT_FAST.has(c)),
  };
}
const CARRIES_SCRIPT = /\.(js|mjs|cjs|html?)$/i;
// Anything thelanguagepage.com serves or rewrites: a change here could put the EduWonderLab name or an eduwonderlab.com
// link back on that host (decision lp-separate-from-eduwonderlab). validate:lp-separation takes about 1.5s, so it rides
// along with whichever rule covers the path instead of competing for the first match.
const LP_SEPARATION =
  /^(access-practice-lab\/|access-teacher\/|lp\/|tools\/lp\/|learning-studios\/|bcpss-teachers\/|math\/fluency-lab\/|shared\/save-resume\/|assets\/(nt-chrome|lp-brand-guard)\.js$|functions\/_lib\/(language-page|studios-proxy|lp-front)[^/]*\.js$|data\/lp-separation-allowlist\.json$|tools\/validate-lp-separation\.mjs$)/;
// THELANGUAGEPAGE.COM CORE DESIGN (Joel, 2026-12-16: "ensure that the other builds do not ruin the fundamental design of
// the site (the homepage, the usability/accessibility, etc... -- and the classroom teacher experience"). ADDITIVE, like
// LP_SEPARATION: any change to the homepage, the lab shell and nav, the design-system and home stylesheets, the login bar
// or a classroom-teacher surface also runs validate:lp-core-design, whatever else covers the path. It is added to the
// full-gate fallback too, so an uncovered path next to a core one cannot skip it.
const LP_CORE_DESIGN =
  /^(access-practice-lab\/(index\.html|sw\.js|(ds|home|home-start|wayfinding|acc|comfort|classroom-studio|launch-studio|lesson-builder|students|section-bar|nav)\.css|src\/(main|shell|nav|sitemap|sitemap-ui|wayfinding|i18n|comfort|home-registry|home-resume)\.js|src\/views\/(home[^/]*|students[^/]*|classroom[^/]*|launch-studio|lesson-builder|explore)\.js)|access-teacher\/(index\.html|[^/]+\.(css|js)|classroom\/[^/]+)|bcpss-teachers\/(index\.html|bcpss-teachers\.(css|js))|lp\/connect\/(index\.html|classroom\/[^/]+)|lp\/assets\/a11y-[^/]+|functions\/_lib\/(account-bar|language-page[^/]*|lp-front|lp-routes)\.js|tools\/(validate-lp-core-design|lp-core-design\.test)\.mjs|tools\/lib\/lp-core-(design|serve)\.mjs|data\/lp-core-design-baseline\.json)$/;
const COVERAGE = [
  // Lesson Resource Studio and its canonical public catalog.
  [
    /^(?:assets\/curriculum-studio\/|curriculum\/lesson-materials\/|scripts\/lib\/canonical-resource-registry\.mjs$|scripts\/generate-lesson-resource-catalog\.mjs$|data\/lesson-resource-catalog\.json$|tools\/lesson-studio-navigation\.browser\.mjs$|docs\/lesson-resource-studio-presenter\.md$)/,
    ["test", "validate:static", "validate:js-syntax", "validate:data-contracts", "check"],
  ],
  // Opt-in browser audit tooling. Its tests use synthetic responses and never crawl.
  [/^scripts\/browser-audit\//, ["test:browser-audit", "validate:js-syntax"]],
  [/^(?:\.agents\/skills\/lightpanda\/|\.claude\/skills\/lightpanda$)/, ["test:browser-audit"]],
  // validate:lp-core-design's own files and its baseline (the gate, judge, server, baseline JSON, doc and screenshots).
  [
    /^(tools\/(validate-lp-core-design|lp-core-design\.test)\.mjs|tools\/lib\/lp-core-(design|serve)\.mjs|data\/lp-core-design-baseline\.json|docs\/language-page\/core-design-baseline(\.md|\/[^/]+\.jpg)|reports\/lp-core-design-review(\.md|\/[^/]+\.jpg))$/,
    ["validate:lp-core-design", "test", "validate:js-syntax", "check"],
  ],
  // WORLDQUEST + LANGUAGE MUSEUM (AI Studio exports): the export sources, their committed bundles, the two
  // Cloudflare Functions that serve the guide, and their data/bundle test.
  [
    /^(?:scripts\/app-exports\/|access-practice-lab\/future-language\/worldquest\/|functions\/api\/worldquest\/|tools\/worldquest-export\.test\.mjs$|docs\/integrations\/worldquest-and-language-museum\.md$)/,
    ["test:worldquest", "validate:static", "validate:js-syntax", "check"],
  ],
  // The vocabulary hub links to the ecosystem pages; static pinning catches a dead href.
  [/^vocab-hub\/index\.html$/, ["validate:static", "validate:vocab-ecosystem", "check"]],
  // VOCABULARY ECOSYSTEM (My Living Dictionary, Reading Studio, teacher programs).
  [
    /^(access-practice-lab\/(?:src\/vocab-ecosystem\/|vocab-ecosystem\.css$|content\/vocab-ecosystem\/|pictures\/vocab-ecosystem\/)|tools\/(?:validate-vocab-ecosystem|vocab-ecosystem\.test)\.mjs$|docs\/vocabulary-ecosystem\/)/,
    ["validate:vocab-ecosystem", "test", "validate:js-syntax", "check"],
  ],
  [
    /^(?:access-practice-lab\/(?:src\/sequence\/|src\/views\/learning-path\.js$|learning-sequence\.css$)|access-teacher\/predictive\/(?:sequence-recommendation|view-learning-path)\.js$|tools\/access-sequence(?:-recommendation\.test|\.test|-e2e|-teacher-e2e)\.mjs$)/,
    ["validate:learning-sequence", "check", "validate:js-syntax", "validate:no-purple"],
  ],
  // BRIDGE CITY (the Path): episodes, the pure model, the art kit and their tools (access-practice-lab/CITY-CONTENT.md).
  [
    /^(?:access-practice-lab\/(?:content\/city\/|src\/bridge-city\/|src\/views\/city-path\.js$|bridge-city\.css$|CITY-CONTENT\.md$)|tools\/(?:city\/|validate-city-episodes\.mjs$|bridge-city[\w-]*\.mjs$))/,
    ["validate:city-episodes", "test", "validate:js-syntax", "validate:no-purple", "check"],
  ],
  // BRIDGE CITY Episode Maker: the .bridge import gate and its fixtures and tests.
  [
    /^tools\/(?:validate-bridge-files|bridge-maker(?:\.test|-e2e))\.mjs$|^tools\/city\/bridge-fixtures\.mjs$/,
    ["validate:bridge-files", "test", "validate:js-syntax", "check"],
  ],
  // THELANGUAGEPAGE.COM SEPARATION GATE: its own script, allowlist and the runtime brand guard.
  [
    /^(tools\/validate-lp-separation\.mjs|data\/lp-separation-allowlist\.json|assets\/lp-brand-guard\.js)$/,
    ["validate:lp-separation", "validate:js-syntax", "check"],
  ],
  // CASE FILE ENGINE (docs/casefile/README.md)
  [
    /^(assets\/casefile\/|tools\/casefile\/|tools\/(casefile-scenes\.test|verify-casefile-browser)\.mjs$|docs\/casefile\/)/,
    ["validate:casefile", "validate:casefile-browser", "validate:js-syntax", "check"],
  ],
  // LUMA FAMILY GUIDES
  [
    /^(lp\/assets\/luma\/demo|tools\/(luma-demos\.test|verify-luma-demos-browser)\.mjs$)/,
    ["test", "verify:luma-demos-browser", "validate:js-syntax", "check"],
  ],
  // VISUAL MODEL BUILDER (/teacher-tools/model-builder/ and /models/)
  [
    /^(models\/|teacher-tools\/model-builder\/|assets\/docx-export\.js$|tools\/(visual-model-builder\.test|verify-visual-model-builder-browser)\.mjs$)/,
    ["test", "verify:visual-model-builder-browser", "validate:js-syntax", "check"],
  ],
  // ACCESS CONTEXT LAB
  [
    /^tools\/(access-domain-lab\.test|verify-access-domain-lab-browser)\.mjs$/,
    ["test", "verify:domain-lab-browser", "validate:js-syntax", "check"],
  ],
  // MATH LITERACY: REPRESENT & EXPLAIN
  [
    /^tools\/(mls-explain\.test|verify-mls-explain-browser)\.mjs$/,
    ["test", "verify:mls-explain-browser", "validate:js-syntax", "check"],
  ],
  // BOOK STUDIO STORY EXPLORER
  [
    /^tools\/(book-explore\.test|verify-book-explore-browser)\.mjs$/,
    ["test", "verify:book-explore-browser", "validate:js-syntax", "check"],
  ],
  // FAMILY EXPLAINERS (both sites)
  [
    /^(assets\/family-explainers\/|scripts\/generate-family-explainers\.mjs$|curriculum\/family-connections\/explainers\/|tools\/(family-explainers\.test|verify-family-explainers-browser)\.mjs$)/,
    ["test", "verify:family-explainers-browser", "validate:js-syntax", "check"],
  ],
  // MANIPULATIVES, GRADES 1-4
  [
    /^tools\/(manip-g1-4\.test|verify-manip-g1-4-browser)\.mjs$/,
    ["test", "verify:manip-g1-4-browser", "validate:js-syntax", "check"],
  ],
  // MANIPULATIVES, GRADES 5-8
  [
    /^tools\/(manipulatives-g5-8\.test|verify-manipulatives-g5-8-browser)\.mjs$/,
    ["test", "verify:manip-g5-8-browser", "validate:js-syntax", "check"],
  ],
  // FUTURE LANGUAGE WORLD MISSIONS
  [
    /^tools\/verify-fl-worlds-browser\.mjs$/,
    ["verify:fl-worlds-browser", "validate:js-syntax", "check"],
  ],
  // FUTURE LANGUAGE 10x STAGES: every lab, engine, hub and Passport atlas at 390/1366/1440, calm mode, rive=off, axe
  [
    /^tools\/verify-fl-award-browser\.mjs$/,
    ["verify:fl-award-browser", "validate:js-syntax", "check"],
  ],
  // FUTURE LANGUAGE Sure-meter, Stretch it, Curveball, Word Garden (3D) and depth styling
  [
    /^tools\/future-language-boost(\.test|-e2e)\.mjs$/,
    ["test", "verify:fl-boost-browser", "validate:js-syntax", "check"],
  ],
  // FUTURE LANGUAGE listen-loop missions (90-second mission, heat council), the front door and the mission finder
  [
    /^tools\/future-language-(loop(\.test|-e2e)|seq-e2e)\.mjs$/,
    ["test", "verify:fl-loop-browser", "verify:fl-loop-seq-browser", "validate:js-syntax", "check"],
  ],
  // EXPRESSION LENS on the expressions Practice Studios (assets/studio/expression-lens*): the model, the widget and its
  // Chromium journey. The studio rules still run their own checks for the same paths.
  [
    /^(assets\/studio\/expression-lens(-model)?\.(mjs|css)$|tools\/(expression-lens\.test|verify-expression-lens-browser)\.mjs$)/,
    ["verify:expression-lens-browser", "validate:js-syntax", "check"],
  ],
  // EXPRESSION & EQUATION LAB (/curriculum/expression-lab/): sources, built bundle and its checks.
  [
    /^(scripts\/expression-lab\/|scripts\/build-expression-lab\.mjs$|curriculum\/expression-lab\/|tools\/(expression-lab\.test|verify-expression-lab-browser)\.mjs$)/,
    ["validate:expression-lab", "verify:expression-lab-browser", "validate:js-syntax", "check"],
  ],
  // RIVE EXPERIENCE LAYER: authoring sources, compiled assets + manifest, the shared adapter, the vendored runtime,
  // the build/check script and its tests (docs/rive/README.md). The host integrations (Luma avatar, Future
  // Language partner, Axiom gate machine) keep their own rules; verify:rive-browser drives all three.
  [
    /^(rive\/|assets\/rive\/|assets\/vendor\/rive-canvas-lite-|scripts\/rive\/|tools\/(rive-assets\.test|rive-math-engine\.test|verify-rive-browser|validate-rive-alignment|sweep-rive-coverage|verify-rive-studio|rive-studio-probe|perf-rive-studio)\.mjs$|assets\/vendor\/rive-canvas-2|access-teacher\/predictive\/rive\/|tools\/rive(?:-journeys)?\/|docs\/rive\/)/,
    [
      "validate:rive",
      "validate:rive-alignment",
      "test",
      "verify:rive-browser",
      "verify:rive-studio",
      "validate:js-syntax",
      "check",
    ],
  ],
  // MATH MUSEUM: the optional gallery inside practice studios, learning labs and family pages, and its two checks.
  [
    /^(assets\/math-museum\/|tools\/(math-museum\.test|verify-math-museum-browser)\.mjs$)/,
    ["validate:math-museum", "validate:math-museum-browser", "validate:js-syntax", "check"],
  ],
  // IMAGE ALT-TEXT AUDIT (Rekognition): the inventory, classifier and report tools, their tests and the saved
  // findings. The validator re-derives the CSV from the findings offline, so it is the check for the docs too.
  [
    /^(tools\/image-audit\/|tools\/validate-image-alt-audit\.mjs$|docs\/aws-credits\/image-audit-)/,
    ["test", "validate:image-alt-audit", "validate:js-syntax", "check"],
  ],
  // AWS CREDITS TOOLING (Bedrock batch runner and packs): offline tests with a mocked Bedrock; nothing here calls AWS
  // unless a human runs a pack. The packs read the real curriculum data, so they are tests, not validators. The spend
  // guard and prices.json are not matched here: tools/tts imports them, so they fall to the RECORDED VOICE rule below.
  [
    /^tools\/aws-credits\/(bedrock\/|packs\/|bedrock-batch)/,
    ["test:aws-credits", "validate:js-syntax", "check"],
  ],
  // PRIVACY (Prompt 3): the data inventory, the never-collect scan, deletion + receipts + retention and their
  // docs. First in the table because `shared/`, `functions/api/` and `docs/` have broader rules below that would
  // otherwise claim these paths. The two validators also run inside `test` (the real-repo cases of
  // tools/privacy-inventory.test.mjs), so a full gate covers them without a line in `validate`.
  [
    /^(docs\/privacy\/(data-inventory|restore-policy|privacy-page-draft)\.md$|docs\/runbooks\/retention\.md$|shared\/privacy\/|tools\/privacy-[a-z0-9-]+\.(test\.)?mjs$|functions\/(_lib|api)\/privacy\/|migrations\/00(20|21)_)/,
    [
      "test:privacy",
      "validate:privacy-inventory",
      "validate:privacy-forbidden",
      "validate:js-syntax",
      "check",
    ],
  ],
  // DATA MAP: data/data-map.json is the single source of truth for what the site collects, sends and keeps; the page
  // /about/data-map/ is generated from it. The gate scans functions/, the Workers and shipped client code, so a
  // change to the map, the scanner or the page runs only this check (plus a syntax pass).
  [
    /^(data\/data-map\.json$|about\/data-map\/|tools\/(validate-data-map|generate-data-map-page|data-map)(\.test)?\.mjs$|tools\/lib\/data-map-scan\.mjs$)/,
    ["validate:data-map", "validate:js-syntax", "check"],
  ],
  // RECORDED VOICE (pre-rendered Polly clips): the key/player modules, the extract/render/upload tools, the spend
  // guard and the /audio/ Pages Function. Their tests run in `test`; no generated page depends on them.
  [
    /^(assets\/tts\/|tools\/(tts|aws-credits)\/|functions\/audio\/)/,
    ["test", "validate:js-syntax", "check"],
  ],
  // PRACTICE / FAMILY / ASSIGNMENTS (PFA): the Pages-Function-rendered /lessons/<id>/practice, /family-guide,
  // /assignment pages and /practice-hub/. Before this rule a change here fell through to the broad `functions/`
  // rule (test + data-contracts) and never ran validate:pfa; a change to the bundle builder or the gate escalated
  // to the full sweep. validate:pfa rebuilds and --checks the generated bundle, so it covers the builder too.
  [
    /^(functions\/_lib\/pfa\/|functions\/(lessons|practice-hub)\/\[\[path\]\]\.js$|scripts\/pfa\/|tools\/pfa\/|docs\/family-practice-v2\/|data\/(practice|family|pfa-glossary)\/|data\/assignments\.json$|docs\/PRACTICE_FAMILY_ASSIGNMENTS_REPORT\.md$)/,
    ["validate:pfa", "validate:pfa-browser", "test", "validate:js-syntax", "check"],
  ],
  // CONTENT REVIEW (Prompt 3): the review workflow, queue, provenance badges and release trains. Migration 0022,
  // the review library and API, the review modules of the content schema, the Studio's review views and their
  // tests. `bundle-syntax` proves the Functions still compile; the privacy pair covers the new tables.
  [
    /^(migrations\/0022_|functions\/(_lib|api)\/review\/|shared\/content-schema\/review-[a-z-]+\.js$|bcpss-teachers\/studio\/views\/review\/|tools\/(review-[a-z-]+|release-[a-z-]+)(\.test)?\.mjs$|docs\/content\/review-workflow\.md$)/,
    [
      "test:review",
      "test:bundle-syntax",
      "validate:privacy-inventory",
      "validate:privacy-forbidden",
      "validate:js-syntax",
      "check",
    ],
  ],
  // LP HUMAN REVIEW (thelanguagepage.com): the registry of reviewable lab content, the reviewer page, the public status
  // marks and the gate that refuses a "reviewed" claim without a human record at the current hash. The registry hashes
  // the lab's Spanish sources, so an edit to any of them must re-run the gate (a stale registry keeps an old review valid).
  [
    /^(shared\/lp-review\/|shared\/content-schema\/|access-teacher\/review\/|access-practice-lab\/src\/(review\/|cycle\/ui\/|nav\.js$|shell\.js$)|access-practice-lab\/content\/(cycle\/|es-strings\.json$|es-guide\.json$|family-coach\.json$|mls\/skills\/|quest\/|scaffold\/pilot\.json$|g(?:K|\d(?:-\d)?)\/)|functions\/_lib\/review\/lp-|functions\/api\/review\/lp\/|tools\/(lp-review(?:-browser|\.test|-api\.test)?|validate-lp-review|generate-lp-review-registry|snapshot-lp-review|lib\/lp-review-(?:build|gate))\.mjs$|data\/lp-review\/)/,
    [
      "validate:lp-review",
      "test:lp-review",
      "test:bundle-syntax",
      "validate:privacy-inventory",
      "validate:privacy-forbidden",
      "validate:js-syntax",
      "check",
    ],
  ],
  // FORMATIVE ENGINE (Prompt 3, 7.3-7.4): exit-ticket scoring, error tracker, migration 0023, its API and Studio view.
  // `bundle-syntax` proves the Functions still compile; the privacy pair covers the two new tables.
  [
    /^(migrations\/0023_|shared\/formative\/|functions\/(_lib|api)\/formative\/|bcpss-teachers\/studio\/views\/formative\/|shared\/privacy\/inventory-annotations\/d1-formative\.js$|tools\/formative-[a-z-]+\.test\.mjs$|docs\/formative\/)/,
    [
      "test:formative",
      "test:bundle-syntax",
      "validate:privacy-inventory",
      "validate:privacy-forbidden",
      "validate:js-syntax",
      "check",
    ],
  ],
  // ANONYMOUS ACTIVITY SIGNALS: the shared client and vocabulary, the counting endpoint and the owner report, migration
  // 0024, the allow-list generator and the owner page. `test:signals` covers the schema, the client's opt-outs and the
  // endpoint; the privacy pair covers the new tables; `check:lp` covers the generated pages the footer switch lives on.
  [
    /^(migrations\/0024_|shared\/signals\/|functions\/(_lib|api)\/signals\/|shared\/privacy\/inventory-annotations\/(d1|device)-signals\.js$|tools\/(signals-[a-z0-9-]+|generate-signal-allowlist)(\.test)?\.mjs$|tools\/lp\/site\/signals-page\.mjs$|lp\/assets\/tools\/activity-signals\.js$)/,
    [
      "test:signals",
      "test:bundle-syntax",
      "validate:privacy-inventory",
      "validate:privacy-forbidden",
      "validate:lp",
      "validate:js-syntax",
      "check",
    ],
  ],
  // The two link audits and the audit note they were written against. Each audit script is run by its own npm
  // script, so a change to one is covered by that check; without a rule here an edit escalated to the full gate.
  [
    /^(scripts\/audit-curriculum|tools\/audit-internal-links)\.mjs$/,
    ["audit:links", "audit", "validate:js-syntax", "check"],
  ],
  // BCPSS lesson-source registry and item-level supplemental activity audit generators.
  [
    /^tools\/generate-bcpss-(curriculum-registry|activity-specificity-audit)\.mjs$/,
    [
      "validate:bcpss-curriculum-registry",
      "validate:bcpss-activity-audit",
      "validate:bcpss-activity-lessons",
      "validate:js-syntax",
      "check",
    ],
  ],
  [/^docs\/bcpss-premium-audit-\d{4}-\d{2}-\d{2}\.md$/, ["check"]],
  // The Language Page award-panel audit and its companion build prompt: prose read by people and agents, never
  // served (copyStandaloneHtml strips .md) and read by no gate.
  [
    /^docs\/language-page\/(award-panel-audit-\d{4}-\d{2}-\d{2}|award-program-prompt)\.md$/,
    ["check"],
  ],
  [
    /^(?:docs\/language-page\/(?:oss-integration-registry|oss-license-audit|upstream-source-inventory|platform-implementation-report|platform-advancement-report)-\d{4}-\d{2}-\d{2}\.(?:md|json)|docs\/language-page\/screenshots-\d{4}-\d{2}-\d{2}\/.*|docs\/language-page\/teacher-feature-guide\.md|assets\/vendor\/(?:pdfjs-3\.11\.174\.LICENSE|(?:echarts-6\.1\.0|inkjs-2\.4\.0|pdfmake-0\.2\.20)\/.*)|games\/vendor\/phaser\/LICENSE\.md)$/,
    ["check"],
  ],
  [
    /^tools\/(?:audio-pipeline|oss-platform-e2e|oss-.*\.test)\.mjs$/,
    ["validate:js-syntax", "check"],
  ],
  [
    /^tools\/(validate-reading-path|validate-decodables|access-reading-path(?:-e2e|\.test))\.mjs$/,
    ["validate:access-lab", "test", "validate:js-syntax", "check"],
  ],
  [
    /^(tools\/language-page-mystery-club\/.*|language-adventures\/mystery-club\/.*|tools\/sync-static-apps\.mjs)$/,
    [
      "validate:language-page-mystery-studio",
      "validate:language-page-mystery-studio-browser",
      "validate:static",
      "validate:catalog",
      "validate:js-syntax",
      "check",
    ],
  ],
  // Connected Learning: dedicated identity, activity sync and voice bindings.
  [
    /^(functions\/(?:api|_lib|connect)\/connect\/.*|functions\/connect\/.*|migrations-connect\/.*|tools\/lp\/(?:connect\/.*|connect-e2e\.mjs)|docs\/language-page\/connect(?:-[a-z-]+)?\.md)$/,
    [
      "test",
      "validate:lp",
      "validate:auth-contract",
      "validate:route-contract",
      "validate:js-syntax",
      "check",
    ],
  ],
  // Luma, the family guide (lp/assets/luma, docs/language-page/LUMA.md): the front-layer gates its pages ride on.
  // Its own suites run by hand before a ship (node --test tools/luma.test.mjs; node tools/luma-e2e.mjs) and the unit
  // suite runs in npm test; give them npm scripts here once the full gate is green on main.
  [
    /^(lp\/assets\/luma\/.*|tools\/luma(-e2e|\.test)\.mjs|tools\/luma-eval(-holdout|-safety)?\.json|functions\/api\/language-guide\.js|functions\/_lib\/luma-guide\.js|tools\/lp\/site\/luma-page\.mjs|docs\/language-page\/(LUMA|luma-pilot-protocol)\.md|scripts\/lib\/luma-spanish(-sheet)?\.mjs|data\/luma-(spanish-review|resource-graph)\.json|tools\/luma-(spanish|resources)\.test\.mjs)$/,
    ["validate:lp", "validate:js-syntax", "check"],
  ],
  // Teach-Back Postcard + Home Echo (docs/teach-back-echo.md): the shared codec and the family/builder scripts also run
  // their unit and privacy tests (npm run test:teachback), which the general lp/ rule below does not.
  [
    /^(lp\/assets\/teachback\/.*|bcpss-teachers\/home-echo\/.*|tools\/lp\/site\/(postcards|postcard-page|review-status)\.mjs)$/,
    ["test:teachback", "validate:lp", "validate:language-framework", "validate:js-syntax", "check"],
  ],
  // Strategy Studio (/strategies/, docs/language-page/strategy-studio/): content validator, rule/data-layer tests and
  // the Teacher Hub widgets and Language Quest guide links that read its files.
  [
    /^(lp\/assets\/strategies\/.*|lp\/strategies\/.*|tools\/lp\/strategies(\/.*|\.test\.mjs)|tools\/lp\/data\/strategies\/.*|tools\/lp\/data\/i18n\/(strategies|ss-[a-z]+)\.json|tools\/lp\/site\/strategies\.mjs|functions\/strategies\/.*|access-teacher\/strategy-widgets\.js)$/,
    [
      "validate:strategies",
      "validate:strategies-export",
      "test:strategies",
      "test:workspace",
      "validate:lesson-player",
      "validate:lp",
      "validate:js-syntax",
      "check",
    ],
  ],
  // Teacher workspace (docs/language-page/teacher-workspace/): lessons, curriculum import, packs, plans and the optional
  // adult account. `npm run verify:workspace-browser` (plus the curriculum and account e2e scripts) runs before a ship.
  [
    /^(tools\/lp\/(lesson|curriculum|packs|workspace)\/.*|tools\/lp\/data\/packs\/.*|tools\/lp\/site\/(lessons|packs|catalog|curriculum-page|account-page)\.mjs|functions\/(_lib|api)\/workspace\/.*|docs\/language-page\/teacher-workspace\/.*)$/,
    [
      "test:workspace",
      "validate:lesson-player",
      "validate:lp",
      "validate:strategies",
      "validate:auth-contract",
      "validate:js-syntax",
      "check",
    ],
  ],
  // Student accounts (docs/language-page/accounts/): API, saved-work sync, the login bar and the activity registry.
  // `node tools/lp/accounts/accounts-e2e.mjs` and `workers-check.mjs` run by hand before a ship.
  [
    /^(shared\/accounts\/.*|tools\/lp\/(accounts|connect)\/.*|tools\/lp\/site\/account-pages\.mjs|functions\/(_lib|api)\/connect\/.*|functions\/_lib\/account-bar\.js|migrations-connect\/.*|data\/language-page\/account-coverage\.json|docs\/language-page\/accounts\/.*)$/,
    ["test:accounts", "validate:lp", "validate:auth-contract", "validate:js-syntax", "check"],
  ],
  // The Language Page front layer (thelanguagepage.com): generated pages in lp/, their generator, data and gates in
  // tools/lp/, and the generated route table. validate:lp is the browser-free half of check:lp (links, URL
  // preservation, no purple, content, math, privacy, disclaimer, i18n, freshness); `npm run check:lp` adds axe,
  // Lighthouse, network, exports and visual checks before a ship.
  [
    /^(lp\/.*|tools\/lp\/.*|docs\/lp\/.*|functions\/_lib\/lp-(front|routes)\.js)$/,
    ["validate:lp", "validate:language-framework", "validate:js-syntax", "check"],
  ],
  // The home-language framework: registry, compiled modules, translator bundles, coverage report and its gate. Tests run in
  // npm test; the right-to-left browser test (language-rtl.browser.test.mjs) is part of it and exits 3 when no browser exists.
  [
    /^(data\/(languages|translations)\/.*|docs\/language-page\/language-(coverage|framework)\.md|functions\/(_lib\/language-(registry|coverage|review-counts)|api\/language-coverage)\.js|tools\/(lib\/language-.*|language-.*|generate-language-(registry|coverage)|validate-language-framework)\.mjs)$/,
    ["validate:language-framework", "test", "validate:js-syntax", "check"],
  ],
  // The site-wide access profile (lp/assets/a11y-*): its unit test checks the schema, migration, contrast and that every
  // surface loads it first in <head>; the browser sweep is `npm run verify:a11y-profile-browser` (opt-in, minutes).
  [
    /^(tools\/(a11y-profile(-browser)?\.(test\.)?mjs|wire-a11y-profile\.mjs|lib\/a11y-profile-pages\.mjs)|docs\/language-page\/a11y-profile[a-z0-9-]*\.md)$/,
    ["validate:a11y-profile", "validate:js-syntax"],
  ],
  [
    /^((language-adventures|language-studio)\/.*|data\/static-app-mounts\.json|curriculum\/index\.html|functions\/_lib\/language-page\.js|functions\/language-page-host\.test\.mjs)$/,
    ["validate:rendered-text", "validate:static", "validate:catalog", "test", "check"],
  ],
  // The workspace-role default and the share card: both live in the lab, and the role test drives the lab in a browser.
  [
    /^(tools\/(access-role-default(?:-e2e|\.test)|access-back-nav-e2e|generate-og-card)\.mjs|access-practice-lab\/pictures\/og-the-language-page\.png)$/,
    ["validate:access-lab", "test", "check"],
  ],
  // THE LANGUAGE PAGE PROGRAM, TRANCHE 3: the tag-coverage ratchet and its vocabulary, the listening-audio manifest and recording
  // registry, the AI model cards, the performance budget, and the /method page. Tests run in npm test; the browser pieces
  // run inside validate:access-lab.
  [
    /^(tools\/(generate-language-page-(tag-coverage|audio-manifest|curriculum-map)|language-page-(tag-coverage|audio|ai-cards|curriculum-map)\.test|validate-language-page-performance|access-method-e2e)\.mjs|data\/language-page-(perf-budget|tag-coverage-baseline|audio-manifest|audio-recordings|parity-baseline)\.json|access-practice-lab\/(content\/metadata\/vocab\.json|src\/views\/method\.js)|docs\/language-page\/(ai-model-cards|coverage-matrix|curriculum-map)\.md)$/,
    ["validate:access-lab", "test", "check"],
  ],
  // THE LANGUAGE PAGE LEARNING CYCLE (docs/language-page/learning-cycle/): lesson records, the feedback, support and
  // evidence rules, teacher records, source registry and synthetic learner profiles (validate:learning-cycle runs the
  // content gate, unit tests and the browser journey; the unit tests also run in `test`).
  [
    /^(access-practice-lab\/(src\/cycle\/|content\/cycle\/|cycle\.css$|src\/views\/learn-cycle\.js$)|tools\/(cycle\/|access-learning-cycle(\.test|-e2e)\.mjs$)|docs\/language-page\/learning-cycle\/)/,
    ["validate:learning-cycle", "test", "validate:js-syntax", "check"],
  ],
  // ACCESS PREP RIGOR: the prep activities (content/g<band>/<Domain>.json), the skill builders (content/prep/) and the
  // specs that generate them are held to the WIDA Practice Tests' item rules (tools/validate-prep-rigor.mjs, which
  // reads its thresholds from validate-wida-practice.mjs, so a threshold change re-runs it too).
  [
    /^(access-practice-lab\/content\/(g(K|1|2-3|3-5|6-8)\/(Listening|Reading|Speaking|Writing)\.json|prep\/[^/]+\.json)|tools\/(access-early-content\/|access-g68-content\/|validate-prep-rigor\.mjs$|validate-wida-practice\.mjs$))/,
    ["validate:prep-rigor", "check"],
  ],
  // WIDA PRACTICE TESTS (/wida-tests, /wida-test/...): the forms, the engine, the player and its gates
  // (WIDA-PRACTICE.md). The browser half is `npm run e2e:wida-practice`.
  [
    /^(access-practice-lab\/(content\/wida\/|pictures\/wida\/|src\/wida\/|src\/views\/wida-tests?\.js$|wida\.css$|WIDA-PRACTICE\.md$)|tools\/(validate-wida-practice|wida-practice(\.test|-e2e))\.mjs$)/,
    ["validate:wida-practice", "validate:js-syntax", "check"],
  ],
  // LEARN ENGLISH IN EVERY CLASS (/subjects): the generated subject index, its generator, the authored subject model and
  // the pages that show subject cards (tools/lp-subjects.test.mjs runs in `test`).
  [
    /^(access-practice-lab\/(content\/subjects-index\.json|src\/subjects\/|src\/views\/subjects\.js|subjects\.css)|tools\/(generate-lp-subjects|lp-subjects\.test)\.mjs)/,
    ["validate:access-lab", "test", "validate:js-syntax", "check"],
  ],
  // THE LANGUAGE PAGE TRUST GATES: what the host sends over the network, what its copy claims, and what its docs say
  // about the code. The network gate opens a browser; a missing one is a SKIP locally and a FAIL in CI.
  [
    /^(tools\/(validate-language-page-network|access-lab-claims\.test|language-page-docs-truth\.test|generate-language-page-privacy-doc|language-page-privacy-doc\.test)\.mjs|data\/(language-page-third-parties|language-page-claims-review)\.json|docs\/language-page\/(claims-ledger|award-entry-kit|decisions-2026-11-24|privacy|acr|logic-model|efficacy-plan|usability-protocol|pilot-kit|program-state|human-required)\.md|docs\/(language-page-migration|wida-data-studio-architecture|wida-data-privacy|class-platform)\.md)$/,
    ["validate:language-page-network", "test", "check"],
  ],
  // THE LANGUAGE PAGE PUBLISHING GATES: nothing visible is a placeholder, and every public lab route carries its own
  // title, description and readable summary. The placeholder gate sweeps the lab in a browser (SKIP locally without one).
  [
    /^(tools\/(validate-language-page-placeholders|generate-language-page-lab-seo|language-page-lab-seo\.test)\.mjs|tools\/lib\/language-page-lab-seo-rules\.mjs|functions\/_lib\/language-page-lab-seo\.js|data\/language-page-placeholder-allow\.json)$/,
    ["validate:language-page-placeholders", "test", "check"],
  ],
  // ACCESS PRACTICE LAB 2.0 ENGINE (Prompt 3 Wave 3) — pure logic under shared/access-lab2 (items, practice test builder,
  // diagnostic, Road plan, readiness, bank health) and its tests/docs. Listed BEFORE the broad `shared/` rule below
  // (first match wins) and keeps that rule's checks.
  [
    /^(shared\/access-lab2\/|tools\/access-lab2-[\w-]+\.(test\.)?mjs$|docs\/access-lab2\/)/,
    [
      "test:access-lab2",
      "validate:js-syntax",
      "check",
      "validate:data-contracts",
      "validate:static",
      "validate:plan-notes",
      "validate:gate-coverage",
    ],
  ],
  // The Math Fluency Lab page: its unit test and its browser journeys, on top of the shared page checks.
  [
    /^(math-fluency-lab\/(index\.html$|lab\.browser\.test\.mjs$|src\/lab\/)|tools\/math-fluency-lab\.test\.mjs$)/,
    [
      "validate:math-fluency-lab",
      "validate:js-syntax",
      "check",
      "validate:data-contracts",
      "validate:static",
      "validate:plan-notes",
      "validate:gate-coverage",
    ],
  ],
  [
    /^(scripts\/qa-run\.mjs|qa-exempt\.json|math-fluency-lab\/|shared\/|tools\/validate-discourse-cra-studios\.mjs|data\/catalog\.json|functions\/_lib\/plan-vocab\.js|access-practice-lab\/(app-shell|index\.html|sw\.js|src\/studios\/|language-studios\.html|discourse-architect\.css|speaking-sparring\.css|translanguaging-bridge\.css)|math\/fluency-lab\/(cra-kinetic-engine|forensic-debugging|ghost-racing|fluency-innovations))/,
    [
      "validate:js-syntax",
      "check",
      "validate:data-contracts",
      "validate:static",
      "validate:plan-notes",
      "validate:gate-coverage",
    ],
  ],
  // The Reality Lab: its unit and browser suites run inside validate:fluency, so its files are covered change-scoped.
  [/^math\/fluency-lab\/reality\/lab\//, ["validate:fluency", "test", "check"]],
  [
    /^tools\/lib\/(?:fl4-family-fixtures|fl4-stubs)\.mjs$/,
    ["validate:fluency", "validate:fluency-family-browser", "test", "check"],
  ],
  [/^tools\/lib\/mini-lesson-solver\.mjs$/, ["validate:fluency", "test", "check"]],
  // Teacher Lab 4 browser fixtures feed synthetic backups to a temporary local browser session.
  [
    /^tools\/lib\/teacher-4-fixtures\.mjs$/,
    ["validate:fluency-family-browser", "validate:js-syntax", "test", "check"],
  ],
  // Keep the reviewed write-safety registry under its direct validator as well as the data contracts.
  [
    /^data\/test-writes-review\.json$/,
    ["validate:test-writes", "validate:data-contracts", "validate:nervous-system", "test"],
  ],
  // COPY AND NOTATION — the render-time math formatter, the microcopy dictionary,
  // the two gates that hold them, their scanner and the logged config fixer. The
  // gates sweep all 84 configs and every engine string; `test` carries the
  // formatter, answer-matching and seeded-defect tests. A change to a SHARED file
  // these read (i18n.js, answer-match.js, a lesson config) is covered by its own
  // rule or by the default-deny full gate, never by this one.
  [
    /^(engine\/core\/(math-typography|copy-dictionary)(\.test)?\.m?js|tools\/(validate-math-notation|validate-microcopy|report-copy-scan)(\.test)?\.mjs|tools\/lib\/copy-scan(-hand-verified)?\.mjs|scripts\/fix-copy-config\.mjs|data\/(math-notation|microcopy)-review\.json|docs\/copy-change-log\.md)$/,
    [
      "validate:math-notation",
      "validate:microcopy",
      "validate:js-syntax",
      "typecheck",
      "check",
      "test",
    ],
  ],
  // BROWSER STYLE AND QUALITY GATES (contrast, typography, responsive, console, axe) and the
  // publisher scorecard. Editing the gates themselves is covered by their own negative-control
  // tests (run via `test`, SKIP without a browser) plus the gate-coverage ratchet. The sweeps
  // are NOT selected here by style-path changes: the first baseline fails on real findings and
  // takes tens of minutes, so they are run by hand (`npm run validate:browser-gates`) until
  // Joel decides the fleet is clean enough to enforce. See their qa-exempt.json entries.
  [
    /^(tools\/(validate-(contrast-browser|typography-browser|responsive|console-clean|axe-lessons)(\.test)?|run-browser-gates|publisher-scorecard)\.mjs|tools\/lib\/(lesson-gate-kit|gate-test-kit|readability)\.mjs|tools\/fixtures\/browser-gates\/[^/]+|data\/browser-gate-review\.json)$/,
    ["test", "validate:gate-coverage", "validate:js-syntax", "check"],
  ],
  // STUDIO VIDEOS — the manifest, the shared player, its generator and the two generated hubs. Every
  // generated output is proved fresh by validate:studio-videos (it re-runs the generator in --check mode),
  // and tools/studio-videos.test.mjs (run via `test`) proves each detector can fail. The mapped
  // pages (math/index.html, math/unit-6/index.html, the lesson and game pages carrying a clip, ...) are
  // shared pages and are deliberately NOT listed: an edit to them still takes the default-deny full gate.
  [
    /^(data\/studio-videos\.json|assets\/studio-videos?\/.*|tools\/(lib\/studio-videos?(-anchor)?|studio-videos\.test|validate-studio-videos)\.mjs|scripts\/generate-studio-videos\.mjs|videos\/index\.html|access-practice-lab\/(videos\/index\.html|src\/studio-video-(mount|routes)\.js))$/,
    [
      "validate:studio-videos",
      "validate:static",
      "validate:js-syntax",
      "validate:catalog",
      "test",
      "check",
    ],
  ],
  // SITEMAP — regenerated by most lesson/page commits. Before this rule the
  // path was uncovered, so every ship that touched it escalated to the FULL gate
  // (~6 min, `test` alone 180s). tools/sitemap.test.mjs (run via `test`) owns the
  // contract; validate:static checks the file is present and reachable.
  [
    /^(sitemap\.xml|scripts\/(generate-sitemap\.mjs|lib\/sitemap\.mjs)|tools\/sitemap\.test\.mjs)$/,
    ["validate:static", "test"],
  ],
  // UNIT PROJECT PAGES — a post-test project page and the self-contained shared
  // widget it loads (shared/bg-picker). Before this rule every edit to a page here
  // escalated to the FULL gate. The pages are standalone HTML: structure, injected
  // blocks and save/resume wiring are what an edit can break; the download manifest
  // records their byte sizes and has its own rule.
  [
    /^(post-test\/unit\d+-[a-z0-9-]+\.html|shared\/bg-picker\/.*)$/,
    [
      "validate:static",
      "validate:save-resume",
      "validate:injection",
      "validate:js-syntax",
      "validate:shared-claims",
      "check",
    ],
  ],
  // NOTES PACKET PDFs — the print stylesheet, the PDF renderer and the 672
  // rendered binaries. `validate:notes-pdf-layout` is the only check that can see
  // a header-only page or a printed "Type your name" placeholder (both lint clean
  // and render fine on screen); `validate:pdf-tagged` holds the accessibility
  // stamp that the renderer's post-processing must not lose.
  [
    /^(scripts\/(generate-pdf|validate-pdf-tagged)\.mjs|scripts\/lib\/notes-print\.mjs|tools\/validate-notes-pdf-layout\.mjs|lessons\/[^/]+\/downloads\/(\.pdf-manifest\.json|[^/]+-notes(-teacher)?(-l[123])?\.pdf))$/,
    [
      "validate:notes-pdf-layout",
      "validate:pdf-tagged",
      "validate:downloads",
      "validate:js-syntax",
    ],
  ],
  // A11Y TEMPLATE SAMPLER — resolves one representative page per layout for the
  // a11y audit; tools/a11y-coverage.test.mjs (in `test`) proves every template
  // still resolves to a page on disk.
  [/^scripts\/lib\/page-templates\.mjs$/, ["test", "check"]],
  // MATH UNIVERSE — math/games/universe/: real-time games on one shared runtime.
  // The browser gate PLAYS level 1 of every game through its driver; the node
  // tests prove each game's mathematics and play every level through the rules.
  // The hub link generator and the lab generator read the registry. Must precede
  // the generic /^math\/games\// rule below.
  [
    /^(math\/games\/universe\/|tools\/(validate-(universe-games-browser|lesson-game-buttons)\.mjs$|universe\/)|assets\/universe-shots\/|scripts\/generate-universe-links\.mjs$|docs\/math-universe\/)/,
    [
      "validate:universe-games-browser",
      "validate:universe-games-dist",
      "validate:lesson-game-buttons",
      "validate:lesson-game-buttons-dist",
      "validate:dist-file-budget",
      "validate:game-rules",
      "validate:js-syntax",
      "test",
      "check",
    ],
  ],
  // ENGINE GAMES — math/games/engines/<slug>/ physics machines on one shared core.
  // The browser gate drives every game by keyboard and audits SR, axe, reflow,
  // FPS under 4x throttle and per-frame heap allocation. Must precede the
  // generic /^math\/games\// rule below.
  [
    /^(math\/games\/engines\/|tools\/(validate-engine-games-browser\.mjs$|bundle-dist-modules\.mjs$|engines\/))/,
    [
      "validate:engine-games-browser",
      "validate:engine-games-dist",
      "validate:dist-file-budget",
      "validate:game-rules",
      "validate:js-syntax",
      "test",
      "check",
    ],
  ],
  [
    /^(math\/games\/|games\/3d\/|tools\/(percent-construction\.test|verify-game-transformation-browser)\.mjs$)/,
    [
      "validate:game-transformation-browser",
      "validate:game-rules",
      "test",
      "validate:rendered-text",
    ],
  ],
  [
    /^(tools\/verify-html-experiences-browser\.mjs|assets\/(worksheet|practice)-(screen\.css|work\.js)|engine\/homework-lesson-models\.js)$/,
    ["validate:html-experiences-browser", "validate:static", "validate:css-integrity"],
  ],
  // LESSON FLOW — the forward control, the act step strip and the fixed chrome
  // that floats over them. These three files are where "press Next and see
  // where it lands" is decided, and on 2026-08-28 all three were individually
  // correct while the pill on Act 2's Launch read "Next: Exit Ticket". The
  // browser walk is the only check that can see that, so any edit here pays for
  // it; `test` comes along for act-flow-contract.test.mjs, the source-text twin.
  [
    /^(engine\/core\/(app|lesson-renderer)\.js|engine\/styles\/present-mode\.css|engine\/core\/present-mode\.js|tools\/(validate-lesson-flow-walk|act-flow-contract\.test)\.mjs)$/,
    [
      "validate:flow-walk",
      "test",
      "validate:visibility",
      "validate:js-syntax",
      "typecheck",
      "check",
    ],
  ],

  // LEARNING STUDIOS landing page (a static page on The Language Page host). The scoped `test` run reaches the tests
  // that read it (language-page-host, studios-proxy, access-sitemap, studio-app-listing).
  [/^learning-studios\/index\.html$/, ["test", "validate:static", "validate:js-syntax", "check"]],
  // The presented live tour (/tour/) and its audience room: its own tests are in `test`
  // (tools/tour-live.test.mjs, functions/api/tour-room/tour-room.test.mjs); the browser run is tools/tour-live-e2e.mjs.
  [
    /^(tour\/|shared\/tour-live\/|functions\/api\/tour-room\/|tools\/tour-live)/,
    ["test", "validate:static", "validate:js-syntax", "validate:save-resume", "check"],
  ],

  // LIVE CLASS MODE and the PRESENTER TOOLKIT (docs/language-page/live-class.md): rules, front door and toolkit in
  // tools/live-class.test.mjs (in `test`). The room on real workerd and the browser runs (tools/lp/live/) need wrangler
  // and a browser, so they are run by hand before a ship.
  [
    /^(functions\/api\/live\/|workers\/live-room\/|tools\/live-class\.test\.mjs$|tools\/lp\/live\/)/,
    ["test", "validate:route-contract", "validate:data-map", "validate:js-syntax", "check"],
  ],

  // ACCESS PRACTICE LAB — one content contract (access-practice-lab/CONTENT.md)
  // read by the app, the teacher hub, printables and inventory. The gate pins
  // answer-revealing visuals, on-screen listening scripts and "look at the
  // picture" with no picture, all of which shipped in the pre-2026-10 lab.
  // FAMILY TOUR — picks.json is generated from the lab content; the test pins both languages, real activity ids and links.
  [
    /^(tools\/(family-tour\.test|build-family-tour-picks)\.mjs|tools\/lib\/family-tour-skill-es\.mjs)$/,
    ["validate:family-tour", "validate:js-syntax", "check"],
  ],
  [
    /^(access-teacher\/evidence\.js|access-teacher\/math-fluency-report\.js|tools\/access-teacher-math-report\.test\.mjs)$/,
    ["validate:teacher-math-report", "validate:js-syntax", "check"],
  ],
  [
    /^(tools\/(access-integration-e2e|generate-access-finder-metadata|generate-access-packs|generate-newcomer-packs|generate-program-content)\.mjs|tools\/(access-finder-facets|access-packs|family-today-plan|lesson-pack|live-rooms|newcomer-packs|program-content|speaking-enterprise|speaking-task-packs)\.test\.mjs)$/,
    ["validate:access-lab", "test", "validate:js-syntax", "check"],
  ],
  // KLU RESOLUTION — seed connections carry blueprint_id, not wida_klu; lesson drafts and family cards read it through
  // functions/_lib/bcpss/klu.js. A change there (or to the seed blueprints) re-runs the 162-unit regression.
  [
    /^(functions\/_lib\/bcpss\/(klu|lessons)\.js|tools\/bcpss-klu\.test\.mjs)$/,
    ["test:klu", "validate:gate-coverage", "validate:js-syntax", "check"],
  ],
  // FUNCTIONS BUNDLE SYNTAX — Cloudflare's Pages Functions bundler rejects JSON import attributes anywhere under
  // functions/ or shared/ (it failed the build of 39ab247b90 and 07c72b6ab9). Static scan, no browser.
  [
    /^tools\/functions-bundle-syntax\.test\.mjs$/,
    ["test:bundle-syntax", "validate:gate-coverage", "validate:js-syntax", "check"],
  ],
  // CONTENT SCHEMA v2 (Prompt 3 Wave 1) — shared/content-schema (v2 + migration), the conditional-read helpers and
  // the unit detail endpoint they wrap. G-25 round trip over all 162 units, G-26 provenance and hash invalidation.
  [
    /^(shared\/content-schema\/|functions\/_lib\/bcpss\/conditional\.js$|functions\/api\/bcpss\/units\/\[unitId\]\.js$|tools\/(content-schema|bcpss-conditional)\.test\.mjs$)/,
    ["test:content-schema", "validate:gate-coverage", "validate:js-syntax", "check"],
  ],
  // CONTENT VERIFIERS A (Prompt 3 Wave 2) — arithmetic, readability and vocab-tier verifiers, their shared lib, the
  // driver/registry, ceilings, baselines and the word-frequency table. They read the unit and lesson content, so a change
  // to the studio schema or the verifiers re-runs the ratchet. Cognate/standards/spanish/frames (verifiers B) have their
  // own rule.
  [
    /^(tools\/content\/(verifiers\/(arithmetic|readability|vocab-tier)\.mjs|verifiers\/lib\/|verify\.mjs|registry\.mjs|ceilings\.json|baselines\/(arithmetic|readability|vocab-tier)\.json|build-word-frequency\.mjs|verifiers-a\.test\.mjs)|data\/content\/)/,
    [
      "test:verifiers-a",
      "validate:content-verifiers-a",
      "validate:gate-coverage",
      "validate:js-syntax",
      "check",
    ],
  ],
  // CONTENT VERIFIERS B (Prompt 3 Wave 2) — cognate, standards, spanish and frames verifiers, their runner, the two exporters,
  // false-friend list and committed baselines. Path pattern deliberately disjoint from the A verifiers (arithmetic, readability,
  // vocab-tier, lib, ceilings, verify, registry, word-frequency). The runner sweeps all 162 units and the term bank (~3s).
  [
    /^tools\/content\/(verifiers\/(b-common|cognate|standards|spanish|frames)\.mjs|verifiers-b(\.test)?\.mjs|standards-coverage\.mjs|spanish-review-export\.mjs|data\/false-friends\.json|baselines\/(cognate|standards|spanish|frames)\.json)$|^docs\/content\/verifiers-b\.md$/,
    ["test:verifiers-b", "validate:content-verifiers-b", "validate:js-syntax", "check"],
  ],
  // LEARNER ENGINE (Prompt 3 Wave 3) — pure on-device learner model: skill graph + tagging (G-29), transparent estimation,
  // Leitner + activity scheduler, daily plan and anonymous item analytics (G-28). The tagging sweep reads all 162 units,
  // so a change to the studio schema or the seed re-runs it through the broad rules; its own tests live next to it.
  [
    /^(shared\/learner\/|tools\/learner-[\w-]+\.test\.mjs$|docs\/learner\/)/,
    ["test:learner", "validate:gate-coverage", "validate:js-syntax", "check"],
  ],
  // MY WEEK PLANNER (Prompt 3 Wave 3, G-30) — the pure planner (shared/planner), its server glue and exports, the
  // stateless /api/bcpss/week-plan route and the #/week Studio view. The core test sweeps all 162 units x 3 band mixes x
  // 3 block lengths with negative controls; the export test checks Word/HTML text and page breaks; the view test runs jsdom.
  [
    /^(shared\/planner\/|functions\/_lib\/bcpss\/week-plan[\w-]*\.js$|functions\/api\/bcpss\/week-plan\.js$|bcpss-teachers\/studio\/views\/week\/|docs\/planner\/|tools\/planner-[\w-]+\.test\.mjs$)/,
    ["test:planner", "validate:gate-coverage", "validate:js-syntax", "check"],
  ],
  // DESIGN SYSTEM + LOCAL PREVIEW (Prompt 3 Wave 3) — shared/ui, the Studio #/design specimen, the dev-local preview tool
  // and their docs. Listed before the broad `shared/` rule below. The tests are static plus jsdom (no browser, no server).
  [
    /^(shared\/ui\/|bcpss-teachers\/studio\/design\/|tools\/(ui-[\w-]+\.test|dev-local)\.mjs$|docs\/design\/shared-ui\.md$|docs\/runbooks\/preview\.md$|docs\/testing\/local-env\.md$)/,
    ["test:ui", "validate:design-tokens", "validate:js-syntax", "check"],
  ],
  // CONTENT VERIFIERS C (Prompt 3 Wave 3) — no-manipulatives, duplicates, sensitivity and alt-text verifiers, their committed
  // baselines, the verifier-counts publisher and the generated counts module the review queue reads. The counts module is
  // regenerated from EVERY verifier (A, B and C) over all units, so a change to the studio or lesson content or to any verifier
  // makes it stale: its freshness check runs with the C gate. Disjoint from the A and B patterns above.
  [
    /^(tools\/content\/(verifiers\/(no-manipulatives|duplicates|sensitivity|alt-text)\.mjs|baselines\/(no-manipulatives|duplicates|sensitivity|alt-text)\.json|publish-verifier-counts\.mjs|verifiers-c\.test\.mjs)|functions\/_lib\/review-generated\/|shared\/content-schema\/review-verifier-counts\.js$|docs\/content\/verifiers-c\.md$)/,
    [
      "test:verifiers-c",
      "validate:content-verifiers-c",
      "validate:content-verifier-counts",
      "validate:js-syntax",
      "check",
    ],
  ],
  // CLASS PACKETS AND PRINT KITS (Prompt 3 Wave 3, worker PK) — the shared pure logic, the document builders and export route, the
  // Studio #/packets view and their tests. Listed before the broad `shared/` and BCPSS rules. `tools/packet-print-check.mjs`
  // needs a browser and runs by hand (`npm run check:packet-print`), so it carries no rule of its own here.
  [
    /^(shared\/packets\/|functions\/_lib\/bcpss\/packet-[\w-]+\.js$|functions\/api\/bcpss\/packet[\w-]*\.js$|bcpss-teachers\/studio\/views\/packets\/|docs\/packets\/|tools\/packet-[\w-]+(\.test)?\.mjs$)/,
    ["test:packets", "test:bundle-syntax", "validate:gate-coverage", "validate:js-syntax", "check"],
  ],
  // FLAGS, FIXTURES, EGRESS PROBE — the flag registry/evaluator/endpoint, the synthetic fixture library and the egress
  // probe harness. Listed before the broad `shared/` rule below so these paths get their own gates. The probe selftest
  // opens a browser (a missing one is a SKIP locally, a FAIL in CI).
  [
    /^(shared\/(flags|fixtures)\/|functions\/_lib\/flags\.js$|functions\/api\/flags\.js$|tools\/(flags-[\w-]+|fixtures-[\w-]+)(\.test)?\.mjs$|tools\/egress-probe\/|docs\/(flags|testing)\/)/,
    [
      "validate:flags",
      "validate:fixtures-digest",
      "validate:egress-probe",
      "test:flags",
      "validate:gate-coverage",
      "validate:js-syntax",
      "check",
    ],
  ],
  // AI GUARD — the one implementation of the AI promise, the shared model client it sits in, and its offline evaluation.
  // The tests drive the real routes with a stub model; `npm run ai-eval` is the same fixtures as a report.
  [
    /^(functions\/_lib\/(ai-guard|model-call)\.js$|tools\/ai-eval(\.test\.mjs|\/)|docs\/ai\/)/,
    ["test", "validate:data-map", "validate:js-syntax", "check"],
  ],
  // SCAFFOLD STUDIO — the support layer (src/scaffold, scaffold-studio.css, content/scaffold, the /styleguide view) and its
  // gates. Contrast and content are static; the logic test is `test:scaffold`; the styleguide browser check is on demand
  // (qa-exempt.json). The shell files the sync script rewrites are covered by the access-lab rules below when they change alone.
  [
    /^(access-practice-lab\/(src\/scaffold\/|src\/views\/styleguide\.js$|scaffold-studio\.css$|content\/scaffold\/)|docs\/scaffold-studio\/|tools\/(scaffold-studio\.test|scaffold-studio-runtime\.test|validate-scaffold-contrast|validate-scaffold-content|verify-scaffold-browser|build-scaffold-pilot|eval-scaffold-ai|normalize-scaffold-audio)\.mjs$)/,
    [
      "validate:scaffold-contrast",
      "validate:scaffold-content",
      "validate:scaffold-ai-eval",
      "test:scaffold",
      "validate:gate-coverage",
      "validate:js-syntax",
      "check",
    ],
  ],
  // MATH LITERACY STUDIO (docs/math-literacy/architecture.md): the skill content, problem generators, independent solvers, exports and the teacher
  // view. `validate:mls` locks the inventory, validates every authored skill, re-solves every generated problem with exact arithmetic, and checks the
  // machine-readable coverage report. The browser suites (e2e:mls and the per-module checks in tools/mls-*-check.mjs) need a browser and a server.
  [
    /^(access-practice-lab\/(content\/mls\/|src\/mls\/|src\/views\/math-literacy[a-z-]*\.js$|mls[a-z-]*\.css$)|docs\/math-literacy\/|tools\/(validate-mls|build-mls-index|mls-investigate-e2e|mls-[a-z-]+(\.test)?)\.mjs$|tools\/mls-verify\/|tools\/fixtures\/mls-)/,
    ["validate:mls", "validate:js-syntax", "check", "test"],
  ],
  // VOCABULARY ACADEMY — K-8 content (access-practice-lab/content/vocab-academy), its docs and its validator tooling.
  // `validate:vocab-academy` self-tests every detector against mutations of docs/vocab-academy/reference-unit.json and
  // then sweeps all grade.json + unit files; the tools' own tests run in `test`. Content, docs and tools cannot affect
  // the lab's other content contract, so they stay off `validate:access-lab`; the app code and styles can, so they add it.
  [
    /^(access-practice-lab\/content\/vocab-academy\/|docs\/vocab-academy\/|tools\/(validate-vocab-academy|validate-vocab-academy-print|validate-vocab-academy-readings|build-vocab-academy-index|generate-vocab-academy-pdfs|vocab-academy-[a-z-]+\.test|vocab-academy-[a-z-]+-e2e|vocab-academy-editorial-sample)\.mjs$|tools\/lib\/vocab-academy-[a-z-]+\.mjs$)/,
    [
      "validate:vocab-academy",
      "validate:vocab-academy-print",
      "validate:vocab-academy-readings",
      "test",
      "validate:js-syntax",
      "check",
    ],
  ],
  [
    /^access-practice-lab\/(src\/vocab-academy\/|vocab-academy-[a-z-]+\.css$|VOCAB-ACADEMY\.md$)/,
    [
      "validate:vocab-academy",
      "validate:vocab-academy-print",
      "validate:vocab-academy-readings",
      "validate:access-lab",
      "test",
      "validate:js-syntax",
      "check",
    ],
  ],
  // WIDA Data Studio synthetic 25-student class (and its generator): read by tools/access-predictive-import.test.mjs.
  [/^tools\/fixtures\/(?:access-class-25\.(?:csv|xlsx)|generate-access-class-25\.mjs)$/, ["test"]],
  // LANGUAGE PAGE FONT BUNDLE — the self-hosted Inter / Plus Jakarta Sans / Source Serif 4 / JetBrains Mono faces.
  [
    /^public\/assets\/fonts\/(?:inter|plus-jakarta-sans|source-serif-4|jetbrains-mono)[a-z0-9-]*\.(?:css|woff2)$/,
    ["validate:self-hosted-fonts", "validate:css-integrity"],
  ],
  // LESSON BUILDER LEVEL CHECK (access-practice-lab/src/lesson-builder/level-check.js): the teacher's optional reading-level
  // panel. The jsdom test runs in `test:lesson-builder-level`; the Chromium walk (`npm run e2e:lesson-builder-level`) needs a
  // browser, so run it by hand before shipping a change here. Edits to views/lesson-builder.js itself keep the broad rule.
  [
    /^(access-practice-lab\/src\/lesson-builder\/level-check\.js$|tools\/lesson-builder-level(-e2e)?(\.test)?\.mjs$)/,
    ["test:lesson-builder-level", "validate:js-syntax", "validate:no-purple", "check"],
  ],
  // SNAP A PAGE (access-practice-lab/src/snap/, src/views/snap-a-page.js): a teacher's photographed page read on the device.
  // The jsdom test runs in `test:snap-a-page`; the Chromium walk with real OCR (`npm run e2e:snap-a-page`) needs a browser, so run
  // it by hand before shipping a change here. The data-map flow `dev-snap-a-page` must stay true to the code.
  [
    /^(access-practice-lab\/(src\/snap\/|src\/views\/snap-a-page\.js$|snap-a-page\.css$)|tools\/snap-a-page(-e2e)?(\.test)?\.mjs$)/,
    ["test:snap-a-page", "validate:js-syntax", "validate:no-purple", "validate:data-map", "check"],
  ],
  // LIVE CAPTIONS (teacher and student pages, family message composer, shared client, caption room server). The jsdom and server
  // tests run in `test:live-captions`; the two-browser Chromium walk (`npm run e2e:live-captions`) needs a browser, so run it by
  // hand before shipping a change here. Declared flows: validate:data-map.
  [
    /^(access-practice-lab\/(src\/captions\/|src\/views\/captions\.js$|captions\.css$)|shared\/live-captions\/|functions\/_lib\/class-platform\/caption|functions\/api\/class\/captions\.test\.mjs$|tools\/live-captions(-e2e)?(\.test)?\.mjs$|migrations\/0026_caption_room\.sql$)/,
    [
      "test:live-captions",
      "validate:data-map",
      "validate:js-syntax",
      "validate:no-purple",
      "check",
    ],
  ],
  // ART MUSEUM TOUR (access-practice-lab/src/art-museum/, src/views/art-museum.js, art-museum.css): content model, tier logic and
  // original SVG art, plus the Meet the Artists wing (masters-*, masterworks/ images). The unit tests (tools/art-museum.test.mjs,
  // tools/art-museum-masters.test.mjs) run inside `test`; the Chromium checks (`node tools/art-museum-e2e.mjs`,
  // `node tools/art-museum-masters-e2e.mjs`, `node tools/art-museum-curator-e2e.mjs`) need a browser, so run them by hand before shipping a change here.
  [
    /^(access-practice-lab\/(src\/art-museum\/|src\/views\/art-museum(-lab|-games|-play|-holo|-masters|-masters-stations|-curator|-curator-parts|-teach)?\.js$|art-museum(-holo|-masters|-curator)?\.css$|masterworks\/)|tools\/art-museum(-masters|-curator)?(-e2e)?(\.test)?\.mjs$)/,
    ["test", "validate:js-syntax", "validate:no-purple", "validate:css-integrity", "check"],
  ],
  // ASSESSMENT SIMULATOR PICTURE LAYER (access-practice-lab/src/acc/picture/, acc-picture.css, content/assess/pictures.json):
  // scaffold model, picture map rules against the real bank (fairness, verbatim evidence), art budget and session help
  // counting run inside `test` (tools/acc-picture.test.mjs). The Chromium walk (`node tools/acc-picture-e2e.mjs`, also in
  // `npm run e2e:access-acc`) needs a browser, so run it by hand before shipping a change here.
  [
    /^(access-practice-lab\/(src\/acc\/picture\/|acc-picture\.css$|content\/assess\/pictures\.json$)|tools\/acc-picture(-e2e|-sheet|-perf)?(\.test)?\.mjs$|tools\/acc-activity-audit\.mjs$)/,
    ["test", "validate:js-syntax", "validate:no-purple", "validate:css-integrity", "check"],
  ],
  // SCENE STAGE (access-practice-lab/src/scene-stage/, scene-stage.css, content/scene-stages.json): pictures a learner acts
  // on. The sidecar is checked by validate:access-lab, the rules by tools/access-scene-stage.test.mjs (npm test). The
  // browser check (tools/access-scene-stage-e2e.mjs) is run by hand before shipping a change here.
  [
    /^(access-practice-lab\/(src\/scene-stage\/|scene-stage\.css$|content\/scene-stages\.json$)|tools\/access-scene-stage(-e2e)?(\.test)?\.mjs$|docs\/access-practice-lab\/scene-stage\.md$)/,
    ["validate:access-lab", "test", "validate:js-syntax", "check"],
  ],
  // TALK WITH A CHARACTER (access-practice-lab/src/talk/, src/views/talk-characters.js, talk-characters.css): authored scene scripts and
  // their walker. The jsdom/source test runs in `test:talk-characters`; the Chromium walk (`npm run e2e:talk-characters`) needs a
  // browser, so run it by hand before shipping a change here.
  [
    /^(access-practice-lab\/(src\/talk\/|src\/views\/talk-characters\.js$|talk-characters\.css$)|tools\/talk-characters(-e2e)?(\.test)?\.mjs$)/,
    ["test:talk-characters", "validate:js-syntax", "validate:no-purple", "check"],
  ],
  // GRAMMAR PROGRAM (access-practice-lab/src/grammar/, content/grammar/program/): 72 authored lessons and their player. The
  // content test runs in `test:grammar-program`; the Chromium walk (`npm run e2e:grammar-program`, `-- --all` for every lesson)
  // needs a browser, so run it by hand before shipping a change here.
  [
    /^(access-practice-lab\/(src\/grammar\/|src\/views\/grammar\.js$|grammar-(program|activities|visual)\.css$|content\/grammar\/program\/|grammar-workbooks\/)|tools\/access-grammar(-program(-e2e)?|-workbooks)?(\.test)?\.mjs$)/,
    [
      "test:grammar-program",
      "validate:js-syntax",
      "validate:no-purple",
      "validate:css-integrity",
      "check",
    ],
  ],
  // LEVEL ENGINE, UTTERANCE BANKS, LANGUAGE REGISTRY AND SHARED UI PIECES (access-practice-lab/src/level/, src/ui/shared/): pure
  // modules plus authored JSON. Their unit tests (tools/level-engine.test.mjs, tools/shared-ui.test.mjs) run inside `test`, which
  // also proves the generated modules are fresh. Listed before the broad lab rule so a change here does not pay for the ~35 minute
  // validate:access-lab chain; the Spanish bridges are checked against the review pipeline by validate:lp-review.
  [
    /^(access-practice-lab\/(src\/level\/|src\/ui\/shared\/|content\/(level-rules|languages)\.json$|content\/utterances\/)|tools\/(level-engine|shared-ui)\.test\.mjs$|tools\/generate-level-data\.mjs$)/,
    [
      "test",
      "validate:js-syntax",
      "validate:no-purple",
      "validate:css-integrity",
      "validate:lp-review",
      "check",
    ],
  ],
  [
    /^(directory\/index\.html$|access-practice-lab\/|access-teacher\/|access-expedition\/|access-family-expedition\/|access-family-tour\/|docs\/access-reading-room-2\/|docs\/languageos\/(intro-curated-activities|pd-presenter-notes)\.md$|scripts\/generate-intro-guide\.mjs$|tools\/paper-passport\/|tools\/(offline-unit-packs(?:-e2e|\.test)?|build-offline-pack-manifests|generate-intro-curated-list|access-lab-(?:integrity|baseline|inventory|v2-e2e|axe)|access-labs-interactive-e2e|lab-inventory|directory-partition\.test|access-intro-[a-z-]+-e2e|access-intro-e2e|access-tour2-e2e|validate-access-units|validate-access-game-studio|access-game-studio-e2e|generate-lantern-harbor|lantern-harbor\.test|generate-tidepool-twins|tidepool-twins\.test|generate-moonlight-bakery|moonlight-bakery\.test|access-language-city-e2e|access-living-studio-e2e|access-move-e2e|access-move|access-path-e2e|(?:demand|teach-back|claim-check|teacher-links)-e2e|lib\/lab-e2e|access-experience-e2e|access-experience-curiosity-e2e|validate-curiosity-missions|access-axe-sweep|access-hall-art|access-visual-qa|validate-access-lab|access-lab-index|access-lab-e2e|access-grade-focus-e2e|access-engagement-e2e|access-studio-e2e|low-data-e2e|share-assign-e2e|low-data-mode\.test|share-link\.test|studio-customize-e2e|access-lingua-e2e|access-publisher-e2e|access-reality-e2e|access-lab-sweep|validate-publisher-journey|access-evidence-e2e|access-predictive-e2e|access-family-e2e|access-journey-e2e|access-journey-routes-e2e|gen-journey-inventory|access-es-leak-scan|generate-access-printables|gen-access-inventory|sync-access-shell|access-home-first-paint(?:-e2e|\.test)?|bundle-access-styles|access-critical-styles(?:-e2e|\.test)?|validate-reading-room|validate-reading-adventures|access-reading-room-e2e|expand-reading-room-library|author-reading-room-additions|author-reading-room-sustained-reads|access-comfort-e2e|access-reader-e2e|access-assign-loop-e2e|access-start-card-e2e|access-practice-fade-e2e|assign-receipt\.test)\.mjs$|tools\/lib\/(qr-decode|offline-pack-graph|access-units-rules|access-lab-content|access-early-rules|access-serve|access-hub|journey-routes|journey-inventory-rows)\.mjs$|tools\/access-early-content\/[a-z0-9-]+\.mjs$|tools\/access-g68-content\/[A-Za-z0-9-]+\.mjs$|tools\/build-access-(?:early|g68)-content\.mjs$|tools\/access-early-[a-z-]+\.test\.mjs$|tools\/(access-acc-[a-z-]+\.(test\.)?mjs|validate-access-bank\.mjs)$|\.access_upgrade_(state\.json|checkpoint\.md)$|tools\/(access-reader|access-language-city|access-lab|access-grade-focus|access-living-studio|access-path|access-move|access-design-system|access-engagement|access-skill-graph|access-teacher-evidence|access-i18n|access-calibration|access-evidence-tools|access-student-tools|access-game-studio-contract|access-reality|access-journey|access-predict|access-units|access-experience|access-intro|access-start-card|access-practice-fade)[^/]*\.test\.mjs$)/,
    // validate:language-page-performance is also inside validate:access-lab, a ~35 minute chain that nobody
    // waits for, so the lab shell's weight budget was overrun three times in one day (385.1 -> 386.1 KB) with
    // every commit green. It is browser-free and takes 0.2 s, so it is named here to run on every lab change.
    [
      "validate:access-lab",
      "validate:language-page-performance",
      "test",
      "validate:js-syntax",
      "check",
    ],
  ],

  // TEACHER UPGRADES (vocabulary sets, assignment status, book editions, presentation mode) — the unit tests are in `npm test`; the browser test needs a server, so (like the other
  // access-*-e2e files) it is run by hand before shipping a change: `node tools/<name>-e2e.mjs` (vocab-sets, assign-status,
  // book-editions, present-mode).
  [
    /^(engine\/components\/living\/[a-z0-9-]+\.(?:js|test\.mjs)|tools\/(living-scene-configs|access-city-(?:market|episodes)|vocab-academy-word-architect)\.test\.mjs|scripts\/lib\/homework-living-print\.mjs|reports\/family-spanish-review\.csv)$/,
    ["validate:js-syntax", "validate:no-purple", "validate:engine-imports", "typecheck"],
  ],
  // CREATE (Project Studio): the coverage sweep, browser e2e and export lab need a server, Chromium or LibreOffice, so they
  // are run by hand before shipping (see access-practice-lab/CREATE.md); the unit test is in `npm test`.
  [
    /^tools\/create-(coverage|e2e|export-lab|pdf-upload-e2e)\.mjs$/,
    ["test", "validate:js-syntax", "check"],
  ],
  // ACTIVITY STUDIO: the customize-adapter sweep's shared helpers (read by the adapter tests in `npm test`) and the K-2
  // starters browser run (needs Chromium; run by hand before shipping: `node tools/studio-k2-e2e.mjs`).
  [
    /^tools\/(studio-customize-adapters-helpers|studio-k2-e2e)\.mjs$/,
    ["test", "validate:js-syntax", "check"],
  ],
  // VOCAB CONCEPT CARDS: the generated per-term SVGs. tools/vocab-context-images.test.mjs (in `test`) proves each term
  // resolves to a file that exists and that a shared term keeps one example across lessons.
  [/^assets\/vocab-images\/[a-z0-9-]+\.svg$/, ["test", "check"]],
  // CREATE-STUDIO ADAPTERS: the expected-output helpers read by tools/create-adapters-{a,b,c}.test.mjs (in `test`).
  [/^tools\/create-adapters-[a-c]-expected\.mjs$/, ["test", "validate:js-syntax", "check"]],
  [
    /^tools\/(vocab-sets|assign-status|book-editions|present-mode)-e2e\.mjs$|^tools\/vocab-sets\.test\.mjs$/,
    ["test", "validate:js-syntax", "check"],
  ],
  // READING X-RAY (Language Page Reading Room lenses): the authored lens data and its validator test, run by `npm test`.
  [/^tools\/lp-reading-xray\.test\.mjs$/, ["test", "validate:js-syntax", "check"]],

  // UNIT 4 PRACTICE STUDIO — ten hand-authored pages share one stylesheet and
  // one engagement layer (stars, trail, Bonus Round). The test re-derives every
  // Bonus Round trio from its own text and holds each page to the shared layer
  // (init called, sync inside updateProgressHeader, no retired token, no call to
  // an undefined quiz-results function).
  [
    /^(assets\/u4-(studio|adaptive-investigation)[^/]*\.(js|css)|assets\/studio\/lab-embed\.(js|css)|math\/unit-4\/[^/]*practice-studio[^/]*\/index\.html|tools\/(unit4-(studio|mc-contract|guess)|u4-whole-check)\.test\.mjs|tools\/verify-u4-(whole-check|adaptive)-browser\.mjs|tools\/lib\/u4-(mc-items|page-dom)\.mjs|scripts\/lib\/u4-traps\.mjs)$/,
    [
      "test",
      "validate:studio-enhancements-browser",
      "validate:studio-lab-browser",
      "validate:u4-whole-check-browser",
      "validate:u4-adaptive-browser",
      "validate:save-resume",
      "validate:js-syntax",
      "validate:css-integrity",
      "typecheck",
      "check",
    ],
  ],
  // Word problems after every curriculum practice studio (/math/word-problems/): authored data, the shared page and
  // runtime, its generator and gate, and the button the studio generators write. Must precede the assets/studio rule.
  [
    /^(data\/word-problems\/|math\/word-problems\/|assets\/studio\/word-problems[^/]*\.(mjs|css)$|scripts\/(generate-studio-word-problems\.mjs|lib\/word-problems-(data|page)\.mjs)$|tools\/validate-word-problems\.mjs$)/,
    [
      "validate:word-problems",
      "validate:practice-studio-data",
      "validate:math-studio",
      "validate:static",
      "validate:js-syntax",
      "test",
      "check",
    ],
  ],
  [
    /^(assets\/studio(-act|-gen)?\/|assets\/studio-(comfort\.js|polish\.css)|assets\/studio-viz[^/]*\.js|assets\/u4-(studio|adaptive-investigation)[^/]*\.(js|css)|curriculum\/learning-labs\/shared\/models\/|data\/practice-studio\/|math\/practice-studio\/|scripts\/(generate-practice-studios|generate-practice-skill-graph)\.mjs|scripts\/lib\/practice-studio-[^/]+\.mjs|tools\/lib\/studio-boot\.mjs|tools\/(studio-[^/]+\.test\.mjs|verify-studio-(guess|layout|linked-models|pathways)-browser\.mjs))$/,
    [
      "validate:math-museum",
      "validate:math-museum-browser",
      "test",
      "validate:practice-studio-data",
      "validate:studio-answer-bias",
      "validate:studio-guess-browser",
      "validate:studio-layout-browser",
      "validate:studio-enhancements-browser",
      "validate:studio-lab-browser",
      "validate:studio-linked-models-browser",
      "validate:studio-pathways-browser",
      "validate:gate-coverage",
      "validate:js-syntax",
      "check",
    ],
  ],

  // Family Practice CAS compiler build: the exact algebra engine, the 6-6 structured lesson source, the generated
  // homework and print/DOCX/PDF surfaces. Keep this above the broad sidecar and PDF rules so feature work gets its
  // complete domain gates plus focused tests, not a repository-wide fallback sweep.
  [
    /^(engine\/core\/algebra\/.*|tools\/(lib\/lesson-cas\.mjs|validate-lesson-cas(?:\.test)?\.mjs)|data\/family-homework-notes\/6-6\.json|lessons\/6-6\/(?:config\.json|homework\.html|downloads\/6-6-family-(?:guide|sheet)(?:-es)?\.(?:docx|pdf))|scripts\/lib\/family-takehome-css\.mjs|assets\/homework\/homework-legacy-[^/]+\.css|data\/(?:curriculum-download-manifest|retrieval-bank|student-pdf-manifest)\.json)$/,
    [
      "test:algebra",
      "validate:lesson-cas",
      "validate:radar",
      "validate:engine-imports",
      "validate:family-homework-content",
      "validate:family-v3",
      "validate:family-readability",
      "validate:family-mission-content",
      "validate:family-plain-definitions",
      "validate:family-spanish",
      "validate:family-print",
      "validate:student-pdfs",
      "validate:js-syntax",
      "check",
    ],
  ],

  // Family Practice Misconception Radar: the pattern registry, the per-lesson distractor tags, the pure engine, the
  // CAS-verified mini-practice templates, and the page runtime that ships as hashed files beside the 6-6 page.
  [
    /^(engine\/core\/radar\/.*|data\/misconception-radar\/.*|tools\/(lib\/radar(?:-data)?\.mjs|validate-radar(?:\.test)?\.mjs)|scripts\/lib\/homework-radar(?:-ui)?\.mjs|assets\/homework\/homework-radar-[^/]+\.(?:js|json)|shared\/flags\/registry\.js)$/,
    [
      "test:algebra",
      "validate:lesson-cas",
      "validate:radar",
      "validate:engine-imports",
      "validate:family-performance",
      "validate:family-no-leakage",
      "validate:js-syntax",
      "check",
    ],
  ],

  // Lesson-specific family homework content: the corner, the watch-out, the power-up and six basic practice items per page.
  // The pages are generated by scripts/generate-homework-html.mjs from these sidecars.
  [
    /^(data\/family-homework-notes\/|tools\/(validate-family-homework-content\.mjs|lib\/family-homework-content\.mjs|validate-family-readability\.mjs|lib\/family-readability\.mjs)$|data\/family-readability-budget\.json$|scripts\/homework-family-guidance\.mjs$)/,
    [
      "validate:family-homework-content",
      "validate:family-v3",
      "validate:family-readability",
      "validate:family-mission-content",
      "validate:family-plain-definitions",
      "validate:family-spanish",
      "validate:homework",
      "test",
      "check",
    ],
  ],

  // v3.0 lesson-keyed family content: the validators, the Learn-stop renderer, the model library and the docs that define them.
  // The generated pages are checked for wrong-lesson content by validate:family-no-leakage.
  [
    /^(tools\/(validate-family-v3|validate-family-no-leakage|family-v3-packet|family-homework-scorecard|family-math-models\.test|homework-v3-learn\.test|homework-svg-models\.test)\.mjs$|tools\/lib\/family-v3\.mjs$|tools\/fixtures\/family-math-models-lessons\.json$|scripts\/(export-family-spanish-review\.mjs|lib\/homework-(v3-|center-css)[a-z-]*\.mjs)$|assets\/design\/family\/|docs\/(family-homework-v3\/|specs\/family-homework-v3\.md$))/,
    ["validate:family-v3", "validate:family-no-leakage", "validate:homework", "test", "check"],
  ],

  // The Spanish of the family homework (docs/family-homework-v3/es-style-guide.md): the sidecars, the homework-*-spanish and
  // family-*.json data, the glossary, and the generators' Spanish literals. The gate also reads every generated page.
  [
    /^(data\/(family-homework-notes\/|homework-[a-z-]*spanish\.json$|family-[a-z-]+(\.json$|\/)|homework-confused-grownup-tags\.json$)|docs\/family-homework-v3\/es-style-guide\.md$|tools\/(validate-family-spanish\.mjs|lib\/family-spanish\.mjs)$|scripts\/(homework-[a-z-]+|generate-homework-html|generate-word-problems|lib\/(homework|family)-[a-z0-9-]+)\.mjs$)/,
    ["validate:family-spanish", "validate:homework", "test", "check"],
  ],

  // The "Learn more online" links on every family homework page: topics, verification record, renderer.
  // scripts/verify-family-resources.mjs (network + browser) writes the record; the gate only reads it.
  [
    /^(data\/homework-external-resources\.json|scripts\/(homework-external-resources|verify-family-resources)\.mjs|tools\/(validate-family-resources\.mjs|family-resources\.test\.mjs|lib\/family-resources\.mjs))$/,
    ["validate:family-resources", "validate:homework", "test", "check"],
  ],

  // Plain-language definitions for families (EN/ES, grade 5 or lower). The data file is the source of truth;
  // scripts/lib/family-plain-definitions.mjs applies it to the homework glossary and the family guides, and the
  // gate holds every vocabulary term to the rules (length, reading grade, no circular wording, numbers the lesson states).
  [
    /^(data\/family-glossary\.json|tools\/(validate-family-plain-definitions\.mjs|family-plain-definitions\.test\.mjs|lib\/family-plain-definitions\.mjs)|scripts\/lib\/family-plain-definitions\.mjs)$/,
    [
      "validate:family-plain-definitions",
      "validate:family-spanish",
      "validate:homework",
      "test",
      "check",
    ],
  ],

  // The optional curiosity loop spans practice, Family Studio, and the live SCORM wrapper.
  [
    /^(assets\/studio\/curiosity[^/]*|data\/practice-studio\/curiosity\.json|scripts\/lib\/curiosity-content\.mjs|curriculum\/family-connections\/math-studio\/[^/]+|tools\/(?:verify-studio-curiosity-browser|studio-curiosity\.test|scorm\/verify-curiosity-passback-browser)\.mjs)$/,
    [
      "validate:math-museum",
      "validate:math-museum-browser",
      "test",
      "test:algebra",
      "validate:studio-curiosity-browser",
      "validate:curiosity-scorm-browser",
      "validate:practice-studio-data",
      "validate:family-experience-browser",
      "validate:family-no-leakage",
      "validate:family-print",
    ],
  ],
  // Generated per-lesson practice studios for Units 2-9 (/math/practice-studio/). The pages and the
  // hub links are written by scripts/generate-practice-studios.mjs from the lesson configs; the test
  // proves they are current and that every answer is the lesson's own.
  [
    /^(assets\/workspace\/|scripts\/lib\/family-workspace\.mjs$|scripts\/lib\/homework-spark\.(?:js|css)$|tools\/family-workspace\.test\.mjs$|docs\/specs\/problem-workspace\.md$|math\/practice-studio\/|assets\/studio\/|assets\/studio-(gen|act)\/|assets\/studio-(viz[\w-]*\.js|v2\.css|worlds\.css|dimension\.css|comfort\.(js|css))$|data\/practice-studio(-u4)?\/|scripts\/(generate-practice-studios|generate-practice-skill-graph|inject-u4-lab-bench)\.mjs$|scripts\/lib\/practice-studio-[\w-]+\.mjs$|tools\/(practice-studios|studio-[\w-]+)\.test\.mjs$|tools\/(report-practice-studio-coverage|verify-practice-studio-fleet-browser)\.mjs$|docs\/audits\/practice-studio\/|tools\/validate-practice-studio-data\.mjs$|tools\/verify-studio-(enhancements|lab|guess|layout|linked-models|pathways)-browser\.mjs$|tools\/lib\/studio-vm\.mjs$)/,
    [
      "test",
      "validate:practice-studio-data",
      "validate:rive-alignment",
      "validate:studio-answer-bias",
      "validate:studio-enhancements-browser",
      "validate:studio-lab-browser",
      "validate:studio-linked-models-browser",
      "validate:studio-pathways-browser",
      "validate:studio-guess-browser",
      "validate:save-resume",
      "validate:js-syntax",
      "validate:css-integrity",
      "validate:static",
      "typecheck",
      "check",
    ],
  ],

  // PRODUCT DECISIONS — the registry of choices a human made that a gate now
  // enforces, and the provenance test that keeps an agent's own default out of
  // it. Editing either is editing what the gates are ALLOWED to insist on.
  [/^(data\/product-decisions\.json|tools\/product-decisions\.test\.mjs)$/, ["test", "check"]],

  // GATE COVERAGE — the check that decides which validators are allowed not to
  // gate. Its own inputs are the gate definition and the exemption registry, so
  // a change to either must re-run it; `check` comes along because both files
  // are Biome-formatted.
  [
    /^(tools\/validate-gate-coverage\.mjs|qa-exempt\.json|tools\/lib\/non-empty\.mjs)$/,
    ["validate:gate-coverage", "test", "check"],
  ],

  // SLIDE ↔ LEARN IT ALIGNMENT — the projected deck and the Learn It stepper
  // both derive from launch.conceptIntro, and this gate is what proves the
  // committed deck, the runtime config, and the panel's math transformations
  // still present ONE problem. Its first sweep caught two live false
  // equations (0.7v → 7v, 2.5h → 5h) that every other gate was green on.
  [
    /^(tools\/validate-learn-slide-alignment\.mjs|engine\/core\/learn-step-model(\.test)?\.(js|mjs)|scripts\/generate-slides\.mjs|engine\/components\/vocab-learn-panel\.js)$/,
    ["test", "validate:learn-slide-alignment", "validate:js-syntax", "check"],
  ],
  // NOTEBOOK CHECKPOINTS — the three "write it in your notebook" gates every
  // core lesson declares. The validator is the only thing that can see a
  // checkpoint pointing at a phase the lesson does not have (it renders nowhere
  // and gates nothing while looking authored), and it is the only place the
  // default classroom copy is counted — a silent 100%-default forever is the
  // state this reporting exists to expose.
  [
    /^(engine\/core\/notebook-checkpoint\.js|engine\/styles\/notebook-checkpoint\.css|assets\/math-notes\/.*|curriculum\/student-supports\/math-notes\/.*|tools\/(validate-notebook-checkpoints|attach-notebook-checkpoints|validate-copy-panel-provenance)\.mjs|scripts\/generate-notebook-copy-panels\.mjs)$/,
    [
      "test",
      "validate:notebook",
      "validate:copy-panels",
      "validate:js-syntax",
      "validate:css-integrity",
      "check",
    ],
  ],
  // SHARED COMPONENT CLAIMS — a string hardcoded in a component is not lesson
  // data, so every provenance gate is blind to it. Twice now a shared surface
  // has taught one lesson's mathematics to all of them.
  [
    /^(engine\/(components|core)\/.*\.js|shared\/.*\.js|assets\/math-notes\/.*|tools\/validate-shared-component-claims\.mjs|data\/shared-component-claims-review\.json)$/,
    ["validate:shared-claims", "validate:js-syntax", "check"],
  ],
  // AUTHENTICATION — frozen at 4c2e13dab, documented in AUTH_CONTRACT.md.
  // Nothing here may change as a side effect of unrelated work: on 2026-08-16 a
  // teacher sign-in rewrite left teachers locked out for eleven hours while
  // every gate in this repo stayed green, because each one asked whether the
  // code was well-formed and none asked whether the auth MODEL was still the one
  // that works. `validate:auth-contract` holds the invariants AND a content pin
  // over these files, so touching one is a blocking event rather than an
  // invisible one. The browser half (`e2e:auth`, both engines) needs a server and
  // is not in the gate — run it before shipping any change to these paths.
  //
  // `validate:route-contract` rides along on the same paths and asks the OTHER
  // question. The auth contract asks whether the model is intact; the route
  // contract asks whether any URL changed what it ANSWERS. On 2026-08-25
  // `/curriculum/` was turned from a public 200 into a 302 and shipped with
  // qa:loop 99/99, e2e:auth 32/32 in both engines and smoke:live 34/34 — every
  // gate asked "does this behave as specified?" and none asked "should this
  // URL's answer change at all?". It was reverted within the hour.
  [
    /^(functions\/_middleware\.js|functions\/_lib\/teacher-surface\.js|engine\/core\/teacher-mode\.js|curriculum\/planning\/planning-store\.js|functions\/api\/pacing\/.*|tools\/(validate-auth-contract|validate-route-contract|auth-contract\.test|e2e-auth)\.mjs|data\/(auth-baseline|public-route-contract)\.json|AUTH_CONTRACT\.md)$/,
    [
      "test",
      "validate:auth-contract",
      "validate:route-contract",
      "validate:planning",
      "validate:js-syntax",
      "check",
    ],
  ],
  // Cloudflare Pages refuses a deployment over 20,000 files, at the LAST build step, so every push
  // to main shows a red build and production silently stays on the old commit. The static copy
  // (vite.config.js SKIP_DIRS, scripts/lib/copy-filter.mjs) is what decides how many files ship.
  [
    /^(vite\.config\.js|scripts\/lib\/copy-filter\.mjs|tools\/(copy-filter\.test|validate-dist-file-budget)\.mjs)$/,
    ["validate:dist-file-budget", "test", "validate:js-syntax", "check"],
  ],
  // Zero-resource-loss baseline: every resource, tool page and hub link that
  // resolved before a redesign must still resolve. Reads dist/, so NEEDS_DIST.
  [
    /^(curriculum\/(index|units\/index)\.html|data\/(curriculum-download-manifest|curriculum-resource-baseline)\.json|tools\/curriculum-resource-baseline\.mjs)$/,
    [
      "validate:resource-baseline",
      "validate:downloads",
      "validate:lesson-game-buttons",
      "validate:lesson-game-buttons-dist",
      "check",
    ],
  ],
  // Shared interactive components + anything that ships CSS. `validate:css-integrity`
  // is the only check that can see the three ways malformed style reaches a
  // browser and is silently recovered from: a committed conflict marker, a file
  // losing a third of its rules to a parse error, and a <style> block inside a
  // JS template literal that a stray backtick in a COMMENT truncated — which
  // parses clean, throws at runtime, and renders the component unstyled.
  [
    /^(engine\/components\/(tool-tokens|long-division-[a-z]+)\.js|tools\/validate-css-integrity\.mjs)$/,
    ["test", "validate:css-integrity", "validate:js-syntax", "check"],
  ],
  // Student practice-sheet enhancements shared by the generated small-group packets.
  [
    /^assets\/practice-(?:screen\.css|work\.js)$/,
    [
      "test",
      "validate:js-syntax",
      "validate:small-group-practice",
      "validate:save-resume",
      "validate:static",
    ],
  ],
  // The small-group visual shell. Styled centrally for all 204 variants, so a
  // token change here is a change to every one of them. The browser sweep that
  // proves it (`sweep:small-group`) needs a preview server and is not in the
  // gate; what IS checkable without one is that the sheets still parse and the
  // shell's own tests still hold.
  [
    /^(assets\/small-group-[a-z]+\.css|engine\/core\/small-group-ui\.js|tools\/sweep-small-group-shell\.mjs)$/,
    ["test", "validate:js-syntax", "validate:small-groups", "eval:small-groups", "check"],
  ],
  // The lesson ADAPTATION layer: the shared catalogue, the in-lesson layer that
  // consumes it, the manifest generator that supplies variant/intrinsic data,
  // and the teacher surface that writes the profile. `validate:lesson-supports`
  // is the only check that can see the failure that matters here — a support
  // naming a capability the engine does not implement, which lints clean, types
  // clean, renders a correct-looking toggle, and does nothing.
  [
    /^(shared\/supports\/.*|assets\/learning-supports\/(learning-supports|supports-schema|supports-adaptations)\.js|curriculum\/student-supports\/.*|teacher-tools\/support-audit\/.*|scripts\/(generate-learning-supports-manifest|generate-support-overrides|generate-printable-lesson|generate-worksheets|generate-handout-html|generate-notes)\.mjs|engine\/core\/export\.js|tools\/(validate-lesson-supports|validate-support-equivalence|validate-learning-supports|validate-student-supports|lesson-supports\.test|learning-supports\.test|support-print\.test)\.mjs|data\/(lesson-support-overrides|lesson-support-applicability-review)\.json)$/,
    [
      "test",
      "validate:lesson-supports",
      "validate:support-equivalence",
      "validate:notes-pdf-layout",
      "validate:supports",
      "validate:student-supports",
      "validate:js-syntax",
      "typecheck",
      "validate:worksheet-audience",
      "validate:html-experiences-browser",
    ],
  ],
  // The SCORM pipeline: the SCO builder, the ZIP writer, the two endpoints, the
  // CLI builders and the lesson-side bridge. `validate:scorm` greps the source
  // for the hardening guards, `validate:scorm:fleet` opens every generated
  // archive, and `test` runs the jsdom lifecycle suite against a mock LMS —
  // three different failure classes, none of which subsumes the others.
  [
    /^(functions\/(_lib\/scorm\.js|api\/scorm(-bundle)?\.js)|assets\/(lib\/zip-store\.js|canvas-bridge\.js)|tools\/scorm\/.*)$/,
    [
      "test",
      "validate:scorm",
      "validate:scorm:fleet",
      "validate:scorm-self-contained",
      "validate:canvas-coverage",
      "validate:js-syntax",
    ],
  ],
  // The bulk downloader is a generator + a gate + two front-end assets. The gate
  // re-derives the inventory's invariants and also re-checks the ?v= cache stamps
  // on both hub pages, which is the half of this feature a lint pass cannot see.
  [
    /^(scripts\/(generate-download-manifest\.mjs|lib\/download-taxonomy\.mjs)|data\/curriculum-download-manifest\.json|assets\/(curriculum-download\.(js|css)|lib\/zip-store\.js)|tools\/(validate-download-manifest|download-manifest\.test)\.mjs)$/,
    ["test", "validate:downloads", "validate:js-syntax", "validate:scorm"],
  ],
  // Student games, arcade cabinets & game progression
  [
    /^(math\/games\/.*|math\/unit-\d+\/games\/.*|math\/statistics\/games\/.*|tools\/validate-(game-rules|expeditions)\.mjs)$/,
    [
      "test",
      "validate:game-rules",
      "validate:expeditions",
      "validate:arcade-models",
      "validate:js-syntax",
      "check",
    ],
  ],
  // The arcade registry, its hub, the shared renderers and the model gate must agree on topic.
  [
    /^(data\/arcade-games\.json|curriculum\/arcade\/index\.html|assets\/game-studio\.js|tools\/(validate-arcade-models|audit-arcade-games|arcade-models\.test)\.mjs|tools\/lib\/arcade-(registry|models-check)\.mjs)$/,
    [
      "test",
      "validate:arcade-models",
      "validate:lesson-game-buttons",
      "validate:lesson-game-buttons-dist",
      "validate:rendered-text",
      "validate:js-syntax",
      "check",
    ],
  ],
  // Unit identity metadata is keyed by the CURRENT unit number; an edit here or
  // to the units page must re-run the identity + placement pins.
  [
    /^(data\/curriculum-unit-identities\.json|tools\/unit-identities\.test\.mjs|scripts\/generate-lesson-platform-config\.mjs)$/,
    ["test", "validate:downloads", "validate:curriculum-top1"],
  ],
  // The units page is the authority on which unit an End-of-Unit resource belongs
  // to, so an edit there must re-run the placement gate.
  [
    /^tools\/generate-project-studio\.mjs$/,
    [
      "validate:projects-registry",
      "validate:projects-gallery-browser",
      "validate:project-studio-browser",
      "validate:projects-publication",
      "validate:projects-award",
      "validate:solve-along",
      "validate:projects-check",
      "validate:injection",
      "validate:unit-placement",
    ],
  ],
  [
    /^(curriculum\/units\/index\.html|tools\/(validate-unit-resource-placement|unit-placement\.test|validate-curriculum-links|sync-lesson-novels|lesson-novels\.test)\.mjs|scripts\/lib\/download-taxonomy\.mjs)$/,
    [
      "validate:unit-placement",
      "validate:curriculum-links",
      "test",
      "validate:downloads",
      "validate:hub",
      "validate:static",
    ],
  ],
  // The three catalogues that decide what the unit hub offers on each lesson
  // row. Their keys are lesson ids and the hub looks them up with the CURRENT
  // id, so a stale key serves a different lesson's worksheet with a 200.
  [
    /^(curriculum\/lesson-(bonus-activities|family-homework)\.js|assets\/curriculum-hub-search\.js|tools\/validate-lesson-catalogues\.mjs|scripts\/generate-lesson-(bonus-map|family-homework-map)\.mjs)$/,
    ["validate:lesson-catalogues", "validate:js-syntax", "validate:hub", "test"],
  ],
  // Routing: data/routes.json is the source of truth for BOTH _redirects and
  // functions/_lib/redirect-map.js, and the middleware replays the map on a 404.
  // validate:routes catches a half-applied edit (the map generated but the
  // static file not, or vice versa); the test run pins the fallback behaviour.
  [
    /^(data\/routes\.json|_redirects|functions\/_lib\/redirect-map\.js|functions\/_middleware\.js|tools\/generate-route-files\.mjs|scripts\/lib\/live-lesson-shadows\.mjs)$/,
    ["test", "validate:static", "validate:js-syntax", "audit:links"],
  ],
  // The Pacing Planner spans a page, a shared engine, an API route, the seeded
  // baseline and a surface gate. The gate cross-checks the day-type vocabulary
  // across all three places it appears, and the test run covers the engine's
  // cascade rules, the D1 round-trip and the workbook export — so an edit here
  // stays on the fast lane instead of escalating to the full gate.
  [
    /^(curriculum\/planning\/|shared\/pacing\/|functions\/api\/pacing\/|data\/pacing-(baseline-2026-27|unit-ranges)\.json|docs\/pacing-sources\/|assets\/(curriculum-district-pacing|pacing-unit-dates\.generated)\.js|tools\/(validate-planning|validate-pacing-unit-order|import-pacing-baseline|lib\/pacing-dates|pacing-date-parity\.test|pacing-baseline-fresh\.test)\.mjs)/,
    [
      "test",
      "validate:planning",
      "validate:pacing-unit-order",
      "validate:static",
      "validate:js-syntax",
      "typecheck",
    ],
  ],
  // Plan Notes owns a page, an API route, a generated vocabulary and a write
  // gate. All four are covered by the one surface validator plus the test run,
  // which is what makes an edit here cheap instead of a full-gate escalation.
  [
    /^(curriculum\/plan-notes\/|functions\/_lib\/plan-(notes-validate|vocab)\.js|functions\/api\/plan-notes\/|scripts\/generate-plan-vocab\.mjs|tools\/validate-plan-notes\.mjs)/,
    ["test", "validate:plan-notes", "validate:static", "validate:js-syntax"],
  ],
  [
    /^(scripts\/sync-curriculum-to-drive\.mjs|scripts\/sync-lesson-html-to-documents\.sh|tools\/validate-drive-sync\.mjs|scripts\/lib\/drive-sync-classify\.mjs)$/,
    ["test", "validate:drive-sync", "validate:js-syntax"],
  ],
  [
    /^(tools\/validate-secrets\.mjs|scripts\/validate-production\.mjs|tools\/validate-production\.test\.mjs)$/,
    ["test", "validate:secrets", "validate:js-syntax"],
  ],
  [
    /^(scripts\/diagnose-(student|production)-access\.mjs|scripts\/lib\/cloudflare-access\.mjs|tools\/smoke-live-access\.test\.mjs)$/,
    ["test"],
  ],
  [/^scripts\/generate-warmups\.mjs$/, ["test"]],
  // Test files and the two small-group validators: nothing else imports them,
  // and the validators' own gates plus the test run exercise them.
  [/^engine\/core\/[^/]+\.test\.mjs$/, ["test", "validate:js-syntax"]],
  // BCPSS pilot lessons: the browser walk-through and the review ledger builder (its merge rules are unit tested).
  [/^tools\/bcpss-pilot-e2e\.mjs$/, ["validate:bcpss-pilot-e2e", "validate:js-syntax", "check"]],
  // Lesson games (Secret Word, Roll and Talk, Sentence Bridge, What Is Hiding?), the big question and the word collection.
  [
    /^tools\/bcpss-lesson-games-e2e\.mjs$/,
    ["validate:bcpss-lesson-games-e2e", "validate:js-syntax", "check"],
  ],
  [/^tools\/generate-bcpss-lesson-review-ledger\.mjs$/, ["test", "validate:js-syntax", "check"]],
  // Lesson-aware BCPSS Teacher Studio activity cards and their API context.
  [
    /^(bcpss-teachers\/(studio-tab\.js|bcpss-teachers\.js|overview\.css)|functions\/api\/bcpss\/units\/\[unitId\]\/lessons\.js|tools\/bcpss-lesson-workspace-e2e\.mjs)$/,
    [
      "validate:bcpss-lesson-workspace-e2e",
      "validate:bcpss-activity-lessons",
      "validate:bcpss-studio",
      "validate:static",
      "validate:js-syntax",
    ],
  ],
  [
    /^tools\/validate-small-group-(build|practice)\.mjs$/,
    ["test", "validate:small-group-build", "validate:small-group-practice", "validate:js-syntax"],
  ],
  [
    /^(tools\/validate-small-group-investigations\.mjs|data\/small-group-investigations\/[^/]+\.json)$/,
    ["test", "validate:small-group-investigations", "validate:js-syntax"],
  ],
  // Language Studio player: the content gates plus the full render sweep (162 units x 3 bands x every activity x
  // 3 viewports). Ahead of the generic BCPSS rule so the sweep runs for player changes, not for every BCPSS edit.
  [
    /^(bcpss-teachers\/(language-studio|companion)\/|db\/seeds\/bcpss\/v2\/(lesson-links\/|module-facts\/|index\.mjs$)|data\/ela-modules\.json$|functions\/_lib\/bcpss\/(lesson-links|module-facts)\.js$|functions\/api\/bcpss\/(units\/\[unitId\]\/lessons|lessons\/\[lessonId\])\.js$|tools\/(bcpss-studio-sweep|bcpss-studio-links-e2e|bcpss-module-e2e|bcpss-companion-e2e|bcpss-companion(-views)?\.test|build-bcpss-activity-lessons|validate-bcpss-activity-lessons|build-bcpss-module-facts|validate-bcpss-module-facts|extract-ela-modules|ela-module-facts\.test|bcpss-activity-lessons\.test)\.mjs$|tools\/lib\/(bcpss-studio-serve|bcpss-activity-lessons|ela-module-facts)\.mjs$)/,
    [
      "test",
      "validate:bcpss",
      "validate:bcpss-studio",
      "validate:bcpss-studio-sweep",
      "validate:bcpss-lesson-games-e2e",
      "validate:bcpss-studio-links-e2e",
      "validate:bcpss-companion-e2e",
      "validate:bcpss-module-e2e",
      "validate:static",
      "validate:js-syntax",
      "validate:save-resume",
      "typecheck",
      "check",
    ],
  ],
  // SECURITY + OBSERVABILITY (Prompt 3 Wave 1): shared HTTP plumbing and its logger/CSP/limits, the free-text PII screen, the
  // health and CSP-report endpoints, and the abuse, synthetic-check and secret-scan tools. `test` runs their suites (they are
  // *.test.mjs, found by tools/run-tests.mjs); `validate:bcpss` carries api-contract.test.mjs for the shared handler.
  [
    /^(functions\/_lib\/(http\.js|http\.test\.mjs|security\/)|functions\/api\/(health(\.test)?|csp-report)\.m?js|shared\/privacy\/|tools\/(abuse-endpoints|synthetic-check|secret-scan)(\.test)?\.mjs|docs\/(security\/|runbooks\/observability\.md))/,
    ["test", "validate:bcpss", "validate:secrets", "validate:js-syntax", "typecheck", "check"],
  ],
  // Language Page truthfulness gates (G-01..G-12): vocabulary cards, cognate stats, telemetry/insights contract,
  // provenance, palette. Runs the real modules in jsdom, the real handlers in-process and two browser probes.
  [
    /^(shared\/bcpss-[a-z-]+\.js|tools\/(validate-language-page\.mjs|language-page\/|audit\/language-page-baseline\.mjs)|data\/language-page-baselines\.json)/,
    ["validate:language-page", "validate:bcpss", "validate:js-syntax", "check"],
  ],
  // BCPSS K–8 Curriculum-to-Language Hub: standalone pages, Neon/D1 migrations,
  // modular K–8 seed data, and Cloudflare Pages Functions.
  [
    /^(bcpss-teachers\/|family\/bcpss\/|db\/|data\/bcpss-curriculum-seed\.mjs|docs\/(esol-premium|reports\/esol-premium-phases-0-3\.md)|scripts\/(generate-bcpss-packets|audit-bcpss-content)\.mjs|tools\/(validate-bcpss-studio|validate-bcpss-writing|build-bcpss-studio-index|bcpss-studio-context|validate-bcpss-lessons|validate-bcpss-terms|build-bcpss-terms|lesson-kinds\.test|lesson-ui\.test|bcpss-writing-context|bcpss-grammar-gate|bcpss-kinds-visual|package-bcpss-marketplace|build-bcpss-wida|bcpss-wida-browser)\.mjs|schemas\/|config\/ip-denylist\.txt|functions\/(api\/bcpss|api\/public|bcpss-teachers|family|_lib\/bcpss)\/|migrations\/0018_bcpss_ecosystem\.sql)/,
    [
      "validate:bcpss",
      "test",
      "validate:bcpss-studio",
      "validate:static",
      "validate:js-syntax",
      "validate:save-resume",
      "typecheck",
      "check",
    ],
  ],
  // BCPSS Teacher Studio tooling: its validator, manifest builder and tests.
  [
    /^tools\/(validate-studio|build-studio-manifest|studio-(create|engine-fixes|engines-[234]|engines-4-fixtures|lens|lens-view|print-fixtures|print-qc|projects-view|shell|unit-view|visuals|vocab|vocab-fixtures|wida-view))\.m?js$|^tools\/studio-lens-fixtures\//,
    ["validate:bcpss-studio", "test", "validate:js-syntax", "check"],
  ],
  // The deploy driver is covered by tools/deploy-path.test.mjs (bash -n, lock,
  // per-worktree engine link, manifest regeneration); nothing else reads it.
  [/^(scripts\/ship\.sh|tools\/deploy-path\.test\.mjs)$/, ["test"]],
  // Answer keys in every multiple-choice bank that is not a lesson config (those
  // are covered by validate:math through the lessons/*/config.json rule below).
  [
    /^(spiral-review\/bank\.json|data\/(family-homework-ladder|part-two-session2-practice|retrieval-bank)\.json|teacher-tools\/do-now-generator\/lessons-manifest\.json|curriculum\/learning-labs\/[^/]+\/content\.json|tools\/(validate-bank-answers\.mjs|lib\/answer-match\.mjs)|scripts\/lib\/rational\.mjs)$/,
    ["validate:bank-answers"],
  ],
  [
    /^lessons\/[^/]+\/config\.json$/,
    [
      "validate:math",
      "validate:ccss",
      "validate:connect",
      "validate:homework",
      "validate:family-games",
      "validate:practice",
      "validate:scope",
      "audit:homework",
      // a config edit is how an image stops being referenced
      "validate:reveal-assets",
      // vocabulary, the objective and the worked example all live here, and
      // scope drift is a change to one of them without the others
      "validate:interactive-alignment",
      "validate:learn-it-scope",
      // every vocabulary term needs its short family definition
      "validate:family-plain-definitions",
    ],
  ],
  // the generators and the two libraries that keep them contained
  [
    /^(tools\/(generate-small-group-lessons|generate-catchup-lessons|validate-generator-safety)\.mjs|tools\/lib\/(authored-overlay|write-set)\.mjs|scripts\/generate-editable-slides-page\.mjs)$/,
    ["test", "validate:generator-safety", "check"],
  ],
  // the two scope audits and the artifacts they read
  [
    /^(tools\/(lib\/)?(interactive-alignment|learn-it-scope)[.a-z-]*\.mjs|data\/(interactive-alignment|learn-it-scope)-review\.json)$/,
    ["test", "validate:interactive-alignment", "validate:learn-it-scope", "check"],
  ],
  // must precede the generic /^lessons\// rule below — first match wins
  [/^lessons\/[^/]+\/reveal-assets\//, ["validate:reveal-assets"]],
  // the retention manifest is part of the same contract as the files it records
  [/^data\/reveal-assets-retained\.json$/, ["validate:reveal-assets"]],
  // The Family Take-Home Sheet (PDF + Word, EN + ES) and the one-standard-code rule: generator, shared modules, the files, both gates.
  [
    /^(lessons\/[^/]+\/downloads\/[^/]+-family-(sheet|guide)(-es)?\.(pdf|docx)|scripts\/(generate-family-takehome\.mjs|lib\/(family-takehome-[a-z]+|pdf-text-sizes|lesson-identity|homework-print-plan)\.mjs)|shared\/qr\/qr-code\.mjs|tools\/(validate-family-print|validate-family-standards|qr-code\.test)\.mjs|docs\/family-homework-v3\/standards\.md)$/,
    [
      "validate:family-print",
      "validate:family-standards",
      "validate:docx-a11y",
      "validate:student-pdfs",
      "test",
      "check",
    ],
  ],
  // Student homework Word files: opened and read as XML (headings, alt text, title,
  // language, internal labels). Covers the generator, the publisher-file remediation
  // pass and the gate itself.
  [
    /^(lessons\/[^/]+\/homework(-es)?\.docx|scripts\/(generate-homework|remediate-homework-docx)\.mjs|scripts\/lib\/homework-docx-a11y\.mjs|tools\/validate-docx-a11y\.mjs)$/,
    ["validate:docx-a11y", "validate:downloads", "test", "check"],
  ],
  // The print-ready PDFs of the homework and the three practice sheets.
  [
    /^(lessons\/[^/]+\/downloads\/[^/]+-(homework|worksheet(-2|-level-0)?)\.pdf|data\/student-pdf-manifest\.json|scripts\/(generate-(homework|worksheet)-pdf\.mjs|lib\/student-pdf\.mjs)|tools\/validate-student-pdfs\.mjs)$/,
    ["validate:student-pdfs", "validate:downloads", "test", "check"],
  ],
  [/^lessons\/[^/]+\/worksheet(-2)?(-answer-key)?\.html$/, ["test", "validate:worksheet-audience"]],
  [/^tools\/validate-worksheet-audience\.mjs$/, ["test", "validate:worksheet-audience"]],
  // the deploy graph maps artifacts, mirrors and hook commands to real files;
  // editing any of those three is how the map starts lying
  [/^tools\/graph\//, ["validate:graph"]],
  [/^(\.claude\/(settings\.json|hooks\/)|\.codex\/)/, ["validate:graph"]],
  [
    /^lessons\//,
    ["validate:static", "validate:save-resume", "validate:lesson-boot", "audit:links"],
  ],
  [/^curriculum\/ai-hub\//, ["validate:ai-hub", "validate:hub", "audit:links"]],
  [/^curriculum\/forge\//, ["validate:forge"]],
  // Project Nexus: the Living Resource core (tools/nexus.test.mjs, in `test`) and the Mission
  // Builder + player driven in Chromium. Both pages are Rollup entries, so a change also builds.
  [
    /^(curriculum\/nexus\/|tools\/nexus\.test\.mjs$|tools\/validate-nexus-browser\.mjs$)/,
    ["test", "validate:nexus-browser", "validate:js-syntax"],
  ],
  // Zero Point, the Unit 7 museum: pure math, text and saves (tools/unit-7-museum.test.mjs, in `test`), then the
  // journey in Chromium, in 3D and in Gallery Guide. The lessons own the titles and standards it restates.
  [
    /^(curriculum\/unit-7-museum\/|tools\/(validate-|verify-)?unit-7-museum[^/]*\.mjs$|tools\/lib\/zero-point-[^/]*\.mjs$)/,
    [
      "test",
      "validate:unit-7-museum-browser",
      "validate:unit-7-museum-sympy",
      "validate:js-syntax",
      "validate:static",
    ],
  ],
  [/^curriculum\/showcase\//, ["validate:showcase"]],
  [/^curriculum\/publisher-demo\//, ["validate:publisher-demo", "audit:links", "check"]],
  [/^tools\/validate-publisher-demo\.mjs$/, ["validate:publisher-demo", "check"]],
  [/^curriculum\/class-boss\//, ["validate:class-boss"]],
  [/^curriculum\/teach-the-machine\//, ["validate:teach-machine"]],
  // The weekly hub (and its optional "A note from Mr. Neft" data): its own tests
  // drive the shipped page in jsdom, and the welcome gate holds the data file.
  [
    /^(curriculum\/family-connections\/|scripts\/generate-weekly-sheets\.mjs$|data\/family-welcome\.json$|docs\/family-welcome-script\.md$|tools\/validate-family-welcome\.mjs$)/,
    ["validate:family-broadcast", "validate:family-welcome", "test", "check"],
  ],
  [
    /^(data\/family-homework-notes\/|data\/homework-confused-grownup-tags\.json|tools\/validate-family-bridge\.mjs|tools\/lib\/family-bridge-check\.mjs)/,
    ["validate:family-bridge"],
  ],
  [/^algebra-balance-scale\//, ["validate:game-rules", "test"]],
  [
    /^(assets\/(my-progress|learning-supports|class-investigation|family-share|family-engagement|family-table)\/|functions\/api\/(class-data|family-engagement))/,
    ["test"],
  ],
  // The class platform (docs/class-platform.md): its endpoint tests run the real
  // Function over node:sqlite; the migration is pinned to SCHEMA by that test.
  [
    /^(functions\/(api\/(class|owner)\/|_lib\/class-platform\/|_lib\/model-call\.js$)|shared\/class-platform\/|migrations\/0011_class_platform\.sql$|migrations\/0016_class_assign_status\.sql$|migrations\/0017_teacher_library\.sql$|docs\/class-platform\.md$)/,
    ["test"],
  ],
  [
    /^(engine\/components\/lab-|data\/(spanish-review-queue|part-two-feedback-additions)\.json|scripts\/(lib\/(part-two-feedback-additions|spanish-review-queue)|spanish-review-sheet)\.mjs)/,
    ["test"],
  ],
  [/^curriculum\/about\//, ["validate:about", "audit:links"]],
  // PROJECT IDENTITY — one look per project: themes + scenes (tools/lib/project-identity), the generated
  // tokens/art and the shared layout (shared/projects/identity). The identity gate reruns the builder
  // in --check mode and sweeps every page that carries the layer. Must precede the generic rules below.
  [
    /^(shared\/projects\/identity\/|tools\/(lib\/project-identity\/|(build|inject|validate)-projects?-identity\.mjs$)|public\/assets\/fonts\/project-identity\.css$)/,
    [
      "validate:projects-identity",
      "validate:projects-registry",
      "validate:projects-gallery-browser",
      "validate:js-syntax",
      "validate:injection",
      "validate:static",
    ],
  ],
  // Project Studio (8 unit studios x 3 phases in Chromium) — scoped to its own
  // surface so unrelated deploys do not pay ~90s for it. Must precede the
  // generic /^curriculum\/projects\// rule below.
  [
    /^(curriculum\/projects\/studio\/|tools\/verify-project-studio-browser\.mjs$|tools\/lib\/project-studio-(?:oracle|probes-b)\.mjs$)/,
    [
      "validate:projects-registry",
      "validate:projects-gallery-browser",
      "validate:projects-portfolio-browser",
      "validate:project-studio-browser",
      "validate:projects-publication",
      "validate:projects-award",
      "validate:solve-along",
      "validate:projects-check",
      "validate:injection",
      "validate:unit-placement",
    ],
  ],
  // PROJECTS PORTFOLIO — /math/projects/portfolio/ (generated from the registry by
  // tools/lib/projects-portfolio.mjs) and the Studio completion record it reads. The registry
  // check reruns the generator and fails on drift; the browser gate drives the page, the
  // certificate and the Studio completion flow. (Edits to curriculum/projects/studio/completion*.mjs
  // match the Studio rule above, which lists the portfolio gate too.) Must precede the generic
  // /^math\/projects\// rule below.
  [
    /^(math\/projects\/portfolio\/|tools\/(validate-projects-portfolio-browser\.mjs|verify-projects-views-browser\.mjs|projects-roster\.test\.mjs|lib\/projects-portfolio(-seed)?\.mjs)|docs\/specs\/projects-completion-record\.md)/,
    [
      "validate:projects-registry",
      "validate:projects-portfolio-browser",
      "validate:projects-views-browser",
      "validate:save-resume",
      "validate:js-syntax",
      "validate:injection",
      "validate:static",
      "check",
    ],
  ],
  // PROJECTS GALLERY — /curriculum/projects/ and /math/projects/, generated from the registry
  // (tools/generate-project-studio.mjs + tools/lib/projects-gallery*.mjs). The registry check
  // reruns the generator and fails on drift; the browser gate drives both pages. Must precede
  // the generic /^curriculum\/projects\// rule below.
  [
    /^(curriculum\/projects\/(index\.html|gallery\.(js|css))|math\/projects\/index\.html|tools\/(validate-projects-gallery-browser\.mjs|lib\/projects-gallery(-art)?\.mjs))$/,
    [
      "validate:projects-registry",
      "validate:projects-gallery-browser",
      "validate:js-syntax",
      "validate:injection",
      "validate:static",
      "check",
    ],
  ],
  [
    /^curriculum\/projects\//,
    [
      "validate:projects-registry",
      "validate:projects-publication",
      "validate:projects-award",
      "validate:solve-along",
      "validate:projects-check",
      "validate:injection",
    ],
  ],
  /* The culminating-project PAGES live under math/, not curriculum/. A page
     edited there used to run no project validator at all — the projects rule
     above matches only the hub. */
  [
    /^math\/(?:pre-unit|unit-\d+|statistics)\/projects\//,
    [
      "validate:projects-registry",
      "validate:projects-publication",
      "validate:projects-award",
      "validate:solve-along",
      "validate:projects-check",
      "validate:preunit-project",
      "validate:injection",
    ],
  ],
  [/^tools\/lib\/project-units\.mjs$/, ["validate:preunit-project", "validate:projects-check"]],
  // PROJECTS REGISTRY — the registry, its zero-loss baseline inventory, the scanner and
  // the gate. The gate re-scans every project page, so an edit to any of them re-runs it.
  [
    /^(tools\/(validate-projects-registry|build-projects-baseline-inventory)\.mjs|tools\/lib\/(project-registry|projects-inventory)\.mjs|data\/(project-registry|projects-baseline-inventory)\.json|docs\/specs\/projects-platform-audit\.md)$/,
    [
      "validate:projects-registry",
      "validate:projects-gallery-browser",
      "validate:projects-portfolio-browser",
      "validate:gate-coverage",
      "validate:js-syntax",
      "check",
    ],
  ],
  // The projects gallery and portfolio under math/projects/ (the unit pages are matched above).
  [
    /^math\/projects\//,
    ["validate:projects-registry", "validate:save-resume", "validate:injection", "validate:static"],
  ],
  [
    /^shared\/projects\//,
    ["validate:projects-check", "validate:projects-award", "validate:preunit-project"],
  ],
  // Fluency workshops & Fluency Lab — the 24-workshop Chromium sweep (~46s)
  // runs when workshop pages or their generator/verifier change; Fluency Lab
  // edits run the fast structural/contract validator.
  [
    /^(curriculum\/fluency\/|tools\/fluency-guide\/)/,
    [
      "validate:fluency",
      "validate:fluency-workshops-browser",
      "validate:static",
      "audit:links",
      "test",
    ],
  ],
  [
    /^(src\/components\/MathFluencyLabEngine\.(?:ts|js)|tools\/build-fluency-publisher-engine\.mjs)$/,
    [
      "validate:fluency",
      "validate:publisher-demo",
      "validate:no-purple",
      "typecheck",
      "check",
      "validate:static",
      "test",
    ],
  ],
  [
    /^(math\/fluency-lab\/|docs\/fluency-family-implementation-matrix\.md$|docs\/family-homework-v3\/fluency-family-matrix\.md$|tools\/(validate-fluency-lab|package-fluency-desktop|verify-fluency-family-browser|verify-fluency-family-session|verify-fluency-v7-browser|verify-fluency-investigations-browser|fluency-v7(?:\.test)?|verify-family-expedition-browser|generate-guided-skill-index|fluency-family(?:-guided)?(?:\.test)?)\.mjs$)/,
    [
      "validate:fluency",
      "validate:fluency-family-browser",
      "validate:fluency-family-session",
      "validate:fluency-v7-browser",
      "validate:fluency-investigations-browser",
      "validate:family-expedition-browser",
      "validate:static",
      "test",
    ],
  ],
  // The Discovery Studio's on-demand browser suite (qa-exempt.json): an edit to it is linted and parsed. Its own run
  // stays on demand; it has expected the retired #visual-studio mount since 6e2f87e905 and needs updating first.
  [/^tools\/verify-fluency-studio-browser\.mjs$/, ["check", "validate:js-syntax"]],
  // Family Math Studio v3 art kit: its builders, shared libs, gallery page and validator (the design tokens have their own rules).
  [
    /^(design\/family-system\/art\.html$|tools\/(build-family-(?:art|brand-icons)|validate-family-art|verify-family-art-browser)\.mjs$|tools\/lib\/family-art-[\w-]+\.mjs$)/,
    ["validate:family-art", "validate:static", "test"],
  ],
  // The save/resume injector configuration decides which pages carry the engine.
  [/^tools\/save-resume-config\.js$/, ["validate:save-resume", "validate:injection", "test"]],
  // Professional Development hub, interactive participant pages, and AI for the Classroom decks/handouts.
  [
    /^pd\//,
    ["validate:static", "validate:js-syntax", "validate:css-integrity", "validate:no-purple"],
  ],
  // Family Math 2.0 — requirement ledger and its suites (unit suites run inside `test`).
  [/^(docs\/family-math-2-|tools\/fm2\/)/, ["validate:fm2", "validate:static", "test"]],
  // FIND — plain-language search over every resource (/curriculum/find/). The gate proves the page's
  // lock, that data/curriculum-find-index.json is current, and the engine's answers to real requests
  // (tools/curriculum-find.test.mjs). The browser half is the all-resources-style drive in validate:find.
  // Must precede ALL RESOURCES and /^curriculum\// below.
  [
    /^(curriculum\/find\/|data\/curriculum-find-index\.json$|scripts\/generate-curriculum-find-index\.mjs$|tools\/(validate-find(-browser)?|curriculum-find(-plan)?\.test)\.mjs$)/,
    ["validate:find", "validate:find-browser", "validate:js-syntax", "check"],
  ],
  // Axiom Legends missions. Must precede ALL RESOURCES so the hub index is not treated as a tool page,
  // and precede /^curriculum\// so the mission pages do not pull the full curriculum browser sweep.
  [
    /^(curriculum\/axiom-legends\/|tools\/(validate-axiom-legends\.mjs|axiom-legends\.test\.mjs|build-axiom-legends\.mjs)$)/,
    ["validate:axiom-legends", "validate:js-syntax", "test"],
  ],
  // ALL RESOURCES — the complete directory. The static gate proves coverage (every manifest
  // resource flattened, tools.json current, one icon family); the browser gate drives it as a
  // teacher does. A tool page's own <title> feeds tools.json, so any curriculum/<tool>/index.html
  // edit re-checks it. Must precede /^curriculum\/ below.
  [
    /^(curriculum\/all-resources\/|curriculum\/[^/]+\/index\.html$|scripts\/generate-all-resources-tools\.mjs$|tools\/validate-all-resources(-browser)?\.mjs$)/,
    ["validate:all-resources", "validate:all-resources-browser", "validate:js-syntax", "check"],
  ],
  // MATH WORKBENCH — the student whiteboard. The static gate proves its promises in text
  // (preset wording, Spanish coverage, no second Teacher PIN, offline precache, worked
  // arithmetic); the browser gate proves them where a student sees them (first-viewport
  // empty state, one-row top bar, Spanish leftovers, teacher lock, calculator keyboard,
  // axe in both languages). Must precede /^curriculum\// below.
  [
    /^(curriculum\/math-workbench\/|assets\/math-workbench-launcher\.js$|tools\/(validate-math-workbench(-browser)?|math-workbench-[^/]*)\.mjs$)/,
    [
      "validate:math-workbench",
      "validate:math-workbench-browser",
      "validate:js-syntax",
      "test",
      "check",
    ],
  ],
  // Math Studio (72 lessons): its runtime, generator, pages, registry and tests. Must precede the lab, /^data\// and
  // /^math\// rules. The studio imports the lab model, so a lab change also reaches it through the lab rule below.
  [
    /^(assets\/math-studio\/|math\/studio\/|data\/math-studio\/|docs\/math-studio\/|scripts\/(generate-math-studio\.mjs|lib\/math-studio-[^/]+\.mjs)$|tools\/(math-studio(-visuals|-mstar|-discover)?\.test\.mjs|skill-game\.test\.mjs|validate-math-studio-plus\.mjs|verify-(math-studio|math-studio-mstar|math-studio-discover|skill-game)-browser\.mjs|lib\/(math-facts|math-studio-(plus-path|tool-rules))\.mjs)$)/,
    ["validate:math-studio", "validate:math-studio-browser", "validate:static", "test"],
  ],
  // Learning Labs (77 labs in Chromium, ~35s) — runs when learning lab pages,
  // data, generator, or verifier change. Must precede /^curriculum\// and /^data\//.
  [
    /^(curriculum\/learning-labs\/|data\/learning-labs\.json$|tools\/(learning-labs\/|generate-learning-labs\.mjs$|learning-labs(-lens|-bridge|-pictures)?\.test\.mjs$|verify-learning-labs(-bridge)?-browser\.mjs$))/,
    [
      "validate:math-museum",
      "validate:math-museum-browser",
      "validate:learning-labs",
      "validate:rive-alignment",
      "validate:learning-labs-browser",
      // The practice studios import the lab modules at runtime (docs/specs/practice-studio-v2.md section 10).
      "validate:studio-lab-browser",
      "validate:static",
      "audit:links",
      "test",
    ],
  ],
  [
    /^curriculum\/index\.html$/,
    [
      "validate:hub",
      "validate:curriculum-top1",
      "validate:teacher-workflow",
      "validate:guided-path",
      "validate:curriculum-product",
      "audit:links",
    ],
  ],
  [
    /^curriculum\//,
    [
      "validate:hub",
      "validate:runtime",
      "validate:static",
      "audit:links",
      "audit:curriculum",
      "validate:html-experiences-browser",
    ],
  ],
  // The family homework body sheet and the gate that holds it to the design tokens
  [
    /^(assets\/design\/family\/(body|tokens|family)\.css$|tools\/(validate-family-body-tokens\.mjs|lib\/family-design-(browser|checks)\.mjs|lib\/family-tokens\.mjs)$|scripts\/lib\/homework-(design-links|chrome)\.mjs$|scripts\/lib\/homework-legacy-shell\.css$)/,
    [
      "validate:family-body-tokens",
      "validate:family-v3",
      "validate:family-mission-content",
      "validate:family-no-leakage",
      "test",
      "check",
    ],
  ],
  // Families hub, bilingual weekly homework pages, and guided notes
  [
    /^(assets\/workspace\/|scripts\/lib\/family-workspace\.mjs$|tools\/family-workspace\.test\.mjs$|docs\/specs\/problem-workspace\.md$|families\/|assets\/(homework\/|family-mission\/|family-paper\.css$|family-landing\.js$|learning-supports\/ls-supports\.css$)|data\/(family-game-pairs-es|family-landing-units)\.json$|data\/(?:family|student)-word-problems\/|lessons\/[^/]+\/(?:family|word-problems)\/|scripts\/(homework-[a-z-]+|lib\/homework-[a-z0-9-]+|generate-homework|generate-homework-html|generate-family-pages|generate-lesson-support-pages|generate-family-week-notes|verify-family-pages|validate-homework-guided-notes|audit-homework-alignment)\.mjs$|scripts\/lib\/(family-landing|family-content|family-paper-css|family-word-problems|family-word-problems-page|family-word-problems-client|student-word-problems|student-word-problems-client|word-problems-check|word-problems-engine)\.mjs$|scripts\/generate-word-problems\.mjs$|tools\/(validate-family-exit-ticket|validate-family-games|verify-family-experience-browser|homework-experience\.test|family-landing\.test|family-paper\.test|family-word-problems\.test|student-word-problems\.test)\.mjs$|scripts\/generate-practice-workbook-index\.mjs$|scripts\/lib\/homework-actions\.runtime\.js$|data\/family-performance-budget\.json$|tools\/(verify-family-a11y|validate-family-performance)\.mjs$|tools\/lib\/family-(a11y|performance)[a-z-]*\.mjs$|tools\/(homework-a11y-markup|family-a11y-gate)\.test\.mjs$|docs\/family-homework-v3\/a11y-manual-checks\.md$)/,
    [
      "verify:families",
      "validate:homework",
      "audit:homework",
      "validate:family-exit-ticket",
      "validate:family-games",
      "validate:family-experience-browser",
      "validate:family-design-tokens",
      "validate:family-visual",
      "validate:family-body-tokens",
      "validate:family-a11y",
      "validate:family-performance",
      "validate:static",
      "audit:links",
      "test",
    ],
  ],
  // The shared motion modules and their browser suite: unit tests, syntax, lint, and the exponent model driven in a real browser
  [
    /^(shared\/motion\/|tools\/verify-motion-exponents-browser\.mjs$)/,
    ["validate:motion-exponents-browser", "validate:js-syntax", "check", "test"],
  ],
  // Motion audit: the coverage manifest, its generator, its data and the motion unit tests (shared/motion/ is covered by the shared/ rule above)
  [
    /^(docs\/motion-(audit\.md|ledger\.md|manifest\.json)|data\/motion\/|scripts\/generate-motion-manifest\.mjs|tools\/motion-[\w-]+\.test\.mjs)$/,
    ["validate:motion-manifest", "test", "check"],
  ],
  // The Family Practice content gate (concept, count, bilingual, answer and link checks) and its inventory
  [
    /^(tools\/(validate-family-mission-content(\.test)?\.mjs|lib\/(family-mission-[\w-]+|mini-dom)\.mjs)|scripts\/build-family-mission-inventory\.mjs|docs\/family-mission\/|data\/family-mission-content-baseline\.json$)/,
    ["validate:family-mission-content", "test", "check"],
  ],
  // Original Family Practice lesson source compiler and its deliberate failure fixtures
  [
    /^(data\/family-practice-source\/|scripts\/lib\/family-content-validation\.mjs$|tools\/(validate-family-content-compiler|family-content-validation\.test)\.mjs$|tools\/fixtures\/family-content-compiler\/)/,
    ["validate:family-content-compiler", "test", "check"],
  ],
  // Family Math Studio design system, hero and visual gate (assets/design/family, hero modules, baselines)
  [
    /^(assets\/design\/family\/|design\/family-system\/|docs\/design\/family-|docs\/family-homework-v3\/(visual-baseline|design-system)\/|tools\/(validate-family-design-tokens|verify-family-visual|verify-family-design-system-browser)\.mjs$|tools\/lib\/family-(design|visual|tokens)[\w-]*\.mjs$|scripts\/lib\/(homework-hero|family-icons)\.mjs$|tools\/homework-hero\.test\.mjs$)/,
    ["validate:family-design-tokens", "validate:family-visual", "test"],
  ],
  // Readiness & ESOL Reveal Math study guides
  [
    /^(scripts\/readiness\/|scripts\/generate-readiness-(html|docx)\.mjs$|esol\/reveal-math-guides\/|tools\/validate-lesson-labels\.mjs$)/,
    ["validate:lesson-labels", "validate:static", "audit:links", "test"],
  ],
  // Family practice picture models use the shared SVG grammar and family design tokens.
  [
    /^(assets\/family-studio\/picture-kit\.mjs|tools\/family-studio-picture\.test\.mjs)$/,
    ["test", "validate:family-body-tokens", "validate:family-visual", "check"],
  ],
  // Tonight's Game on the family practice pages.
  [
    /^(assets\/family-studio\/game[\w-]*\.(mjs|css)|tools\/family-game(\.browser)?\.test\.mjs)$/,
    [
      "test",
      "validate:js-syntax",
      "validate:family-body-tokens",
      "validate:family-performance",
      "validate:family-a11y",
      "validate:family-experience-browser",
      "validate:no-purple",
      "check",
    ],
  ],
  // Family Studio loader + Language Bridge (Read it 3 ways, Word Bridge) on the family practice pages.
  [
    /^(assets\/family-studio\/(index|language-bridge|language-logic)\.mjs|assets\/family-studio\/studio\.css|tools\/family-language-bridge\.test\.mjs|docs\/family-homework-v3\/language-bridge\.md)$/,
    [
      "validate:math-museum",
      "validate:math-museum-browser",
      "test",
      "validate:js-syntax",
      "validate:family-body-tokens",
      "validate:family-performance",
      "validate:family-a11y",
      "validate:family-experience-browser",
      "check",
    ],
  ],
  // Curriculum discovery routes and their shared source palette
  [
    /^(curriculum\/(?:index\.html|units\/index\.html)|assets\/curriculum-system\.css|tools\/validate-no-purple(?:\.test)?\.mjs)$/,
    ["validate:no-purple", "validate:hub", "validate:static", "test"],
  ],
  // Curriculum hub shared styles and scripts
  [
    /^assets\/(curriculum-[^/]+\.(js|css)|pacing-[^/]+\.css)$/,
    [
      "validate:rendered-text",
      "validate:no-purple",
      "validate:html-experiences-browser",
      "validate:lesson-game-buttons",
      "validate:lesson-game-buttons-dist",
      "validate:hub",
      "validate:curriculum-top1",
      "validate:teacher-workflow",
      "validate:guided-path",
      "validate:curriculum-product",
      "validate:static",
      "validate:css-integrity",
      "test",
    ],
  ],
  // Mentor Lab phone layout and its dedicated browser assertion.
  [
    /^(mentor-lab\/mentor-lab\.css|tools\/mentor-universe\.browser\.test\.mjs)$/,
    ["validate:js-syntax", "validate:css-integrity", "validate:static"],
  ],
  // Standalone student & teacher surfaces not matched by a narrower rule above
  [
    /^(teacher-tools\/(sub-plans|standards-shift-studio)|math\/student-board)\//,
    [
      "validate:rendered-text",
      "validate:static",
      "validate:save-resume",
      "validate:game-rules",
      "audit:links",
      "test",
    ],
  ],
  [
    /^(math|games|activities|webquests|hyperdocs|mstar-practice|teacher-tools|esol|wida-access)\//,
    ["validate:static", "validate:save-resume", "validate:game-rules", "audit:links", "test"],
  ],
  [/^\.github\/workflows\//, ["validate:workflow-yaml", "test"]],
  [/^data\/ccss-standards\.json$/, ["validate:ccss", "validate:scope", "validate:rive-alignment"]],
  [/^data\/routes\.json$/, ["test", "validate:static", "audit:links"]],
  [
    /^data\/curriculum-manifest\.json$/,
    ["validate:data-contracts", "validate:nervous-system", "validate:rendered-text"],
  ],
  [/^data\//, ["validate:data-contracts", "validate:nervous-system"]],
  [/^tools\/inject-/, ["validate:injection", "validate:supports"]],
  [/^(tools|scripts)\/lib\/small-group/, ["validate:small-groups", "eval:small-groups"]],
  [/^functions\//, ["test", "validate:data-contracts"]],
  // Unit tests, Playwright specs, and QA runner / hook plumbing
  [
    /^(tools\/[^/]+\.test\.mjs$|tests\/[^/]+\.spec\.ts$|scripts\/(qa-run\.mjs|lib\/(qa-lock|run-group)\.mjs|codex\/codex-verify\.sh)$|tools\/(run-tests|validate-js-syntax)\.mjs|tools\/lib\/test-(scope|trace-preload|trace-commands)\.mjs|data\/test-reads\.json$|\.githooks\/)/,
    ["test", "validate:gate-coverage", "validate:js-syntax"],
  ],
  // Living Math Canvas / Math Reality Lab / Forge / Cockpit engine (assets/ewl/**,
  // 77 files). Every browser-free behaviour has a dedicated tools/ewl-*.test.mjs
  // (13 files, all traced by test-scope.mjs, so `test` runs only those that read
  // a changed file). Previously uncovered: 112 path hits in the last 300 commits
  // on main, ~27% of commits escalated to the FULL gate for it. validate:lesson-boot
  // renders the lesson pages in a real browser, which is the check that sees a
  // broken engine load on a live page.
  [
    /^assets\/ewl\//,
    ["test", "validate:lesson-boot", "validate:static", "validate:js-syntax", "check"],
  ],
  // Graphic novels (graphic-novels/**). Their only validator, graphic-novels/_engine/validate.cjs,
  // is not wired into any gate, so the checks that see these files are `test` (their
  // _engine tests are discovered by run-tests), static links and syntax. 39 of the last 300
  // commits on main touched this folder and escalated to the FULL gate for no check that reads it.
  [/^graphic-novels\//, ["test", "validate:static", "validate:js-syntax", "check"]],
  // The shared graphic-novel layer's tooling (inject / extract / verify). Its behaviour is pinned by
  // tools/gn-layer.test.mjs (jsdom, all 39 books, in `npm test`); the browser sweep is
  // `node tools/verify-gn-layer-browser.mjs` and needs a real Chromium, so it is run by hand.
  [
    /^tools\/(?:lib\/)?(?:gn-|build-gn-library|inject-gn-layer|verify-gn-layer)/,
    ["test", "validate:js-syntax", "check"],
  ],
  // Shared mobile layout rules and standalone classroom hubs. Static links,
  // hub structure, syntax, and tests reading these files cover their changes.
  // The browser audit is run against a local server with tools/site-mobile-audit.mjs.
  [
    /^(assets\/(?:grade6-editorial|mobile-access|language-home-mobile)\.css|card-builder\/styles\.css|(?:family-jeopardy|misconception-museum|sports-analytics)\/index\.html|tools\/site-mobile-audit\.mjs)$/,
    ["test", "validate:static", "validate:hub", "validate:js-syntax", "check"],
  ],
  // Family app (family-app/**): a static PWA shell. Its behaviour is pinned by
  // tools/family-app-pwa.test.mjs and tools/family-today.test.mjs (both traced by
  // test-scope.mjs, so `test` runs only the ones that read a changed file). With no
  // rule here every commit touching it escalated to the FULL gate, which takes the
  // machine-wide gate lock and queues every other session's commit behind it.
  [/^family-app\//, ["test", "validate:static", "validate:js-syntax", "check"]],
  // Unit tests outside tools/ (engine components, scripts, the legacy test/ folder). Each is a plain
  // node script that `test` discovers by name and scopes by what it reads, so editing one needs the
  // test check, not the whole gate. Fixtures sit beside their tests and are covered the same way.
  [
    /^(engine\/(?:[^/]+\/)*[^/]+\.test\.mjs|engine\/components\/living\/(?:_fixtures\.mjs|authored-fixtures\.json)|scripts\/[^/]+\.test\.mjs|test\/(?:[^/]+\/)*[^/]+\.test\.mjs)$/,
    ["test", "validate:gate-coverage", "validate:js-syntax"],
  ],
  [/^docs\/|\.md$/, []],
];

/* Read-only verifier scripts (browser e2e, audits, sweeps) are covered by exactly the npm scripts
 * that name them on their command line. A gate member that runs the file is the check that proves
 * it still works; a file only a hand-run script names has no gate check, so `test` (which traces
 * reads) and the syntax check are all that can see it. Generators and anything else stay
 * default-deny: their outputs are read by other checks. Returns null when no npm script names the
 * file, so an orphan still takes the full gate. */
const VERIFIER_FILE =
  /^(?:tools|scripts)\/(?:[^/]+\/)*(?:[^/]*-(?:e2e|browser)|(?:audit|verify|sweep|diagnose)-[^/]*)\.(?:mjs|js|cjs)$/;
function checksRunningFile(path) {
  if (!VERIFIER_FILE.test(path)) return null;
  const named = Object.keys(SCRIPTS).filter((k) => SCRIPTS[k].split(/\s+/).includes(path));
  if (named.length === 0) return null;
  const gate = new Set(resolveSet(GATE));
  return [...named.filter((k) => gate.has(k)), "test", "validate:js-syntax"];
}

/* -------------------------------------------------------------------------- */

const args = process.argv.slice(2);
const flag = (n) => args.includes(n);
const optVal = (n) => {
  const i = args.indexOf(n);
  return i === -1 ? null : args[i + 1];
};
const MODE_CHANGED = flag("--changed");
const LIST_ONLY = flag("--list");
/* --commit (passed by .githooks/pre-commit): when --changed escalates to the
 * full set, leave out the EXCLUSIVE browser checks. They are the serial
 * critical path (~4 of the gate's ~5 min) and 75% of the last 200 commits on
 * main escalated, so every commit was paying for them.
 * --push (passed by .githooks/pre-push): diffs against origin/main...HEAD as
 * well as the working tree, keeps browser checks when scoped or escalated, and
 * automatically prepends `build` only when a check in NEEDS_DIST is selected. */
const COMMIT_MODE = flag("--commit");
const PUSH_MODE = flag("--push");
/* How many EXCLUSIVE browser checks may run at once (each still runs with no
 * non-exclusive check beside it). The lane was fully serial (1) and is the
 * longest stretch of a gate. Measured 2026-10-09, six browser checks, 8 rounds
 * at 2 vs 3 rounds at 1, load average 3-34: 98-140s vs 150-200s, and zero
 * failures or per-check slowdowns at 2. The documented races (EXCLUSIVE, above)
 * came from ~100 other checks saturating the CPU beside a browser; two browsers
 * alone do not do that. QA_EXCLUSIVE_JOBS=1 restores the serial lane. */
const EXCLUSIVE_JOBS = Math.max(1, Number(process.env.QA_EXCLUSIVE_JOBS) || 2);
const ONLY = optVal("--only");
/** Runs with at least this many checks take the machine-wide gate lock even without a browser check. */
const WIDE_RUN_CHECKS = Number(process.env.QA_WIDE_RUN_CHECKS) || 8;
/* Run the whole gate (and every check it spawns, which inherits this) below
 * interactive work, so a gate never starves Claude Code hooks or the terminal. */
try {
  setPriority(0, 10);
} catch {}
const JOBS =
  Number(optVal("--jobs")) ||
  Number(process.env.QA_JOBS) ||
  Math.max(2, Math.min(8, cpus().length - 1));

/** Expand `npm run a && npm run b` chains into their members, recursively.
 *  Only pure chains expand; anything with a bare command stays atomic so we
 *  never reorder a script whose steps depend on each other. */
function expand(name, seen = new Set()) {
  if (seen.has(name)) return [];
  seen.add(name);
  const body = SCRIPTS[name];
  if (!body) return [];
  const parts = body.split("&&").map((s) => s.trim());
  if (!parts.every((p) => /^npm run [\w:@.-]+$/.test(p))) return [name];
  return parts.flatMap((p) => expand(p.replace(/^npm run /, ""), seen));
}

function resolveSet(names) {
  const out = [];
  const seen = new Set();
  for (const n of names) {
    for (const leaf of expand(n)) {
      if (!seen.has(leaf) && SCRIPTS[leaf]) {
        seen.add(leaf);
        out.push(leaf);
      }
    }
  }
  return out;
}

/** `noRenames` lists BOTH sides of a rename: a test may have read the old path. */
function changedPaths(noRenames = false) {
  const run = (a) => {
    try {
      return execFileSync("git", a, { cwd: ROOT, encoding: "utf8" });
    } catch {
      return "";
    }
  };
  const override = optVal("--paths");
  if (override)
    return override
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  const diff = ["diff", "--name-only", ...(noRenames ? ["--no-renames"] : [])];
  const worktree = `${run([...diff, "HEAD"])}\n${run(["ls-files", "--others", "--exclude-standard"])}`;
  const branchDiff = PUSH_MODE || !worktree.trim() ? run([...diff, "origin/main...HEAD"]) : "";
  return [
    ...new Set(
      `${worktree}\n${branchDiff}`
        .split("\n")
        .map((s) => s.trim())
        .filter((s) => Boolean(s) && !/^(\.qa-logs|output)\//.test(s)),
    ),
  ];
}

/** Lifecycle scripts npm runs implicitly: editing one changes install/publish, not just a command. */
const LIFECYCLE =
  /^(pre|post)?(install|uninstall|publish|prepare|pack|version|shrinkwrap)$|^prepublishOnly$/;

/** Scripts reachable from `root` by `npm run X` (and its pre/post hooks) inside `scripts`. */
function scriptClosure(scripts, root) {
  const seen = new Set();
  const visit = (name) => {
    if (seen.has(name) || typeof scripts[name] !== "string") return;
    seen.add(name);
    for (const m of scripts[name].matchAll(/npm run (?:-s )?([\w:.-]+)/g)) visit(m[1]);
    visit(`pre${name}`);
    visit(`post${name}`);
  };
  visit(root);
  return seen;
}

/**
 * Is an edit to package.json provably confined to `scripts` entries that do not
 * feed the build or the install? Only then may it skip the full gate: every other
 * field (dependencies, workspaces, engines, type, exports, overrides ...) changes
 * how code is resolved or run, so those — and anything unparseable — stay FULL.
 * `changed` names the scripts whose text differs (added, removed or edited).
 */
function packageScriptsDelta(oldText, newText) {
  const unsafe = (why) => ({ safe: false, changed: [], why });
  let before;
  let after;
  try {
    before = JSON.parse(oldText);
    after = JSON.parse(newText);
  } catch {
    return unsafe("package.json is not parseable");
  }
  const { scripts: oldScripts = {}, ...oldRest } = before;
  const { scripts: newScripts = {}, ...newRest } = after;
  if (JSON.stringify(oldRest) !== JSON.stringify(newRest))
    return unsafe("a non-scripts field changed");
  const changed = [...new Set([...Object.keys(oldScripts), ...Object.keys(newScripts)])].filter(
    (k) => oldScripts[k] !== newScripts[k],
  );
  const lifecycle = changed.find((k) => LIFECYCLE.test(k));
  if (lifecycle) return unsafe(`lifecycle script "${lifecycle}" changed`);
  const build = new Set([
    ...scriptClosure(oldScripts, "build"),
    ...scriptClosure(newScripts, "build"),
  ]);
  const touched = changed.find((k) => build.has(k));
  if (touched) return unsafe(`"${touched}" is part of the build chain`);
  return { safe: true, changed, why: "only non-build scripts changed" };
}

/**
 * Pick the covering checks for a change list, or null for the full gate.
 * `ctx.packageDelta` (from packageScriptsDelta) lets a scripts-only package.json
 * edit run the checks that read it instead of everything; without it, package.json
 * is uncovered and default-deny applies.
 */
function scopeFor(paths, ctx = {}) {
  if (paths.length === 0) return null; // nothing changed → caller decides
  const picked = new Set(UNIVERSAL);
  if (paths.some((p) => CARRIES_SCRIPT.test(p))) picked.add("validate:js-syntax");
  if (paths.some((p) => LP_SEPARATION.test(p))) picked.add("validate:lp-separation");
  if (paths.some((p) => LP_CORE_DESIGN.test(p))) picked.add("validate:lp-core-design");
  for (const p of paths) {
    const rule = COVERAGE.find(([re]) => re.test(p));
    const verifier = rule ? null : checksRunningFile(p);
    if (verifier) {
      for (const c of verifier) picked.add(c);
      continue;
    }
    if (!rule) {
      if (p === "package.json" && ctx.packageDelta?.safe) {
        // `test` covers ci-scripts-exist / documented-gates-wired; gate-coverage
        // re-resolves the chains. A changed script runs only if it is itself a
        // read-only gate member — never an arbitrary script such as `deploy`.
        picked.add("validate:gate-coverage");
        picked.add("test");
        const gate = new Set(resolveSet(GATE));
        for (const name of ctx.packageDelta.changed) if (gate.has(name)) picked.add(name);
        continue;
      }
      return null; // default-deny → full gate
    }
    for (const c of rule[1]) picked.add(c);
  }
  return [...picked];
}

/* --------------------------------------------------------------------------
 * STUDIO LESSON SUBSET. `validate:studio-lab-browser` drives every bench on
 * 144 pages (~240s) and `validate:studio-enhancements-browser` a fixed sample
 * (~14s). Both serve the SOURCE tree and open one lesson's pages per browser
 * context, and nothing a studio page loads is another lesson's file (pages are
 * generated per lesson; the only runtime fetch is the shared lab stylesheet).
 * So when EVERY changed path belongs to one lesson, the pages of every other
 * lesson are byte-identical and load identical assets: their result cannot
 * change, and only the affected lessons need driving.
 *
 * Default-deny, like COVERAGE: a single changed path that is not lesson-scoped
 * (a shared runtime file, a generator, worlds.json, the finder, the Boost page,
 * the verifier itself, a lab module, anything unknown) returns null and the
 * sweep runs in full.
 * ------------------------------------------------------------------------ */
const UNIT4_PAGE = new Map(
  UNIT4.flatMap(([id, p, c]) => [
    [p, id],
    [c, id],
  ]),
);
const STUDIO_LESSON_PATH = [
  // the authored studio data for one lesson
  /^data\/practice-studio\/(\d+-\d+)\.json$/,
  /^data\/practice-studio-u4\/(4-\d+)\.json$/,
  // the two generated studio pages of one lesson
  /^math\/practice-studio\/(\d+-\d+)\/(?:challenge\/)?index\.html$/,
  // a lesson folder: never loaded by a studio page; it feeds only its own
  // lesson's studio (a variant folder such as 6-2-part2 maps to 6-2)
  /^lessons\/(\d+-\d+)(?:-[\w-]+)?\/./,
];
/** Inert for the studio sweeps: no studio page or verifier can load these. */
const STUDIO_INERT =
  /^(?:docs\/|access-practice-lab\/|scripts\/qa-run\.mjs$|tools\/(?:qa-run\.test|validate-reading-room|access-reading-room-e2e|access-reality-e2e|access-reality\.test|access-es-leak-scan|expand-reading-room-library|author-reading-room-additions|author-reading-room-sustained-reads)\.mjs$)|\.md$/;

/** Lesson ids whose studio pages a change set can affect, or null when it can affect all of them. */
function studioLessonSubset(paths) {
  if (!paths.length) return null;
  const ids = new Set();
  for (const p of paths) {
    if (STUDIO_INERT.test(p)) continue;
    const u4 = /^math\/unit-4\/([^/]+)\/index\.html$/.exec(p);
    const id = u4
      ? UNIT4_PAGE.get(u4[1])
      : STUDIO_LESSON_PATH.map((re) => re.exec(p)?.[1]).find(Boolean);
    if (!id) return null;
    ids.add(id);
  }
  return [...ids].sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
}

/* The lessons tools/verify-studio-enhancements-browser.mjs opens (3-5, and the
 * Unit 4 studios). Its other page, /math/practice-studio/boost/, is not
 * lesson-scoped, so a change to it never yields a subset. Pinned against the
 * verifier's own source by tools/qa-run.test.mjs. */
const ENHANCEMENTS_LESSONS = ["3-5", ...UNIT4.map(([id]) => id)];

/**
 * Narrow the two studio browser sweeps for a lesson-scoped change set.
 * Returns { checks, args } — `args` maps a check to the extra argv it runs with.
 */
function narrowStudioSweeps(checks, paths) {
  const relevantPaths = paths.filter((path) => !STUDIO_INERT.test(path));
  if (!relevantPaths.length) {
    const studioChecks = new Set([
      "validate:studio-enhancements-browser",
      "validate:studio-lab-browser",
    ]);
    return { checks: checks.filter((check) => !studioChecks.has(check)), args: {}, lessons: [] };
  }
  const lessons = studioLessonSubset(relevantPaths);
  if (!lessons) return { checks, args: {}, lessons: null };
  const args = {};
  if (checks.includes("validate:studio-lab-browser")) args["validate:studio-lab-browser"] = lessons;
  const keepEnhancements = lessons.some((id) => ENHANCEMENTS_LESSONS.includes(id));
  return {
    checks: keepEnhancements
      ? checks
      : checks.filter((c) => c !== "validate:studio-enhancements-browser"),
    args,
    lessons,
  };
}

/* --------------------------------------------------------------------------
 * Everything above is pure and exported for tools/qa-run.test.mjs, which pins
 * the safety property that matters: the FULL set must remain a superset of the
 * checks the old serial loop ran. A scheduler that quietly stops running a
 * gate is worse than a slow one.
 * ------------------------------------------------------------------------ */
/** Env for one check. `test` is told the build already ran in this gate.
 *
 * tools/build-injectors-idempotent.test.mjs re-runs the whole `build` chain
 * (~125s) to prove a build leaves the tree unchanged. In the full gate that is
 * already proved by `build` itself plus `build:generated-fresh`, which FAILS the
 * gate if the build changed a tracked file; on a clean tree a second run is the
 * same run. The re-run also made `test` the slowest non-browser check — which
 * matters because EXCLUSIVE checks wait for everything else to finish — and it
 * rewrote source and dist/ while other checks read them. Standalone `npm test`
 * (and CI) still run it. Only set when `build` is part of THIS run. */
function testEnv(name, checks, scopeFile = null, scope = {}) {
  // Strip first: this process may itself be running inside a gate's `test`
  // check (qa-run.test.mjs imports this), and a leaked flag would otherwise
  // reach checks that must not have it.
  const {
    QA_BUILD_VERIFIED: _inherited,
    QA_TEST_SCOPE_FILES: _scope,
    QA_TEST_VERIFY: _verify,
    QA_TEST_BASE_MANIFESTS: _bases,
    QA_TEST_PKG_SCRIPTS_ONLY: _pkg,
    ...env
  } = process.env;
  if (name !== "test") return env;
  // Every gated `test` run traces what each test reads and fails if that outruns
  // data/test-reads.json; a change list additionally scopes WHICH tests run
  // (tools/lib/test-scope.mjs). Standalone `npm test` and CI stay unscoped.
  return {
    ...env,
    ...(PUSH_MODE ? { QA_PUSH: "1" } : {}),
    QA_TEST_VERIFY: "1",
    ...(checks.includes("build") ? { QA_BUILD_VERIFIED: "1" } : {}),
    ...(scopeFile ? { QA_TEST_SCOPE_FILES: scopeFile } : {}),
    ...(scopeFile && scope.baseManifestsFile
      ? { QA_TEST_BASE_MANIFESTS: scope.baseManifestsFile }
      : {}),
    ...(scopeFile && scope.packageScriptsOnly ? { QA_TEST_PKG_SCRIPTS_ONLY: "1" } : {}),
  };
}

export {
  CARRIES_SCRIPT,
  COMMIT_FAST,
  COVERAGE,
  classifyResult,
  commitTier,
  ENHANCEMENTS_LESSONS,
  EXCLUSIVE,
  expand,
  GATE,
  NEEDS_DIST,
  narrowStudioSweeps,
  needsOf,
  packageScriptsDelta,
  resolveSet,
  scopeFor,
  studioLessonSubset,
  testEnv,
  UNIVERSAL,
};

/** Path of the file listing changed paths for the `test` check, when the change set is known. */
let testScopeFile = null;
/** What the gate could prove about a package.json / test-manifest edit; see baseScope(). */
let testScope = {};
/** Extra argv per check (the studio lesson subset); see narrowStudioSweeps(). */
let checkArgs = {};

/** Both refs a change list can be measured against (worktree vs HEAD, branch vs origin/main). */
const BASE_REFS = ["HEAD", "origin/main"];

function showAt(ref, file) {
  try {
    return execFileSync("git", ["show", `${ref}:${file}`], {
      cwd: ROOT,
      encoding: "utf8",
      maxBuffer: 1 << 26,
      stdio: ["ignore", "pipe", "ignore"],
    });
  } catch {
    return null;
  }
}

/**
 * Narrow the two global test triggers when the edit is provably small. Measured
 * against EVERY base ref, and any base that cannot be read leaves the trigger
 * global: only a positive proof narrows anything.
 *  - package.json: scripts-only, outside the build chain (packageScriptsDelta).
 *  - data/test-reads.json: hand the base manifests to run-tests so only tests
 *    whose recorded entry changed rerun, instead of all of them.
 */
function baseScope(paths) {
  const out = {};
  if (paths.includes("package.json")) {
    const current = readFileSync(join(ROOT, "package.json"), "utf8");
    const deltas = BASE_REFS.map((ref) => {
      const old = showAt(ref, "package.json");
      if (old === null) return { safe: false, changed: [] };
      return old === current ? { safe: true, changed: [] } : packageScriptsDelta(old, current);
    });
    out.packageDelta = {
      safe: deltas.every((d) => d.safe),
      changed: [...new Set(deltas.flatMap((d) => d.changed))],
    };
    out.packageScriptsOnly = out.packageDelta.safe;
  }
  if (paths.includes("data/test-reads.json")) {
    try {
      const bases = BASE_REFS.map((ref) => JSON.parse(showAt(ref, "data/test-reads.json")));
      if (bases.every((b) => b?.version === 1 && b.tests)) {
        out.baseManifestsFile = join(mkdtempSync(join(tmpdir(), "qa-bases-")), "bases.json");
        writeFileSync(out.baseManifestsFile, JSON.stringify(bases));
      }
    } catch {} // unreadable base -> trigger stays global
  }
  return out;
}

async function main() {
  /* --- Decide the check set ------------------------------------------------- */
  let checks;
  let label;
  if (ONLY) {
    checks = resolveSet(ONLY.split(",").map((s) => s.trim()));
    label = "explicit --only set";
  } else if (MODE_CHANGED) {
    const paths = changedPaths();
    if (paths.length) {
      testScopeFile = join(mkdtempSync(join(tmpdir(), "qa-scope-")), "changed.txt");
      writeFileSync(testScopeFile, `${changedPaths(true).join("\n")}\n`);
      testScope = baseScope(paths);
    }
    const scoped = scopeFor(paths, { packageDelta: testScope.packageDelta });
    if (scoped) {
      checks = resolveSet(scoped);
      if (
        (PUSH_MODE || !existsSync(join(ROOT, "dist", "index.html"))) &&
        checks.some((c) => NEEDS_DIST.has(c)) &&
        !checks.includes("build")
      ) {
        checks.unshift("build");
      }
      label = `change-scoped (${paths.length} changed file(s))`;
      const narrowed = narrowStudioSweeps(checks, paths);
      if (narrowed.lessons) {
        const dropped = checks.filter((c) => !narrowed.checks.includes(c));
        checks = narrowed.checks;
        checkArgs = narrowed.args;
        if (Object.keys(checkArgs).length || dropped.length)
          label += ` — studio sweeps scoped to lesson(s) ${narrowed.lessons.join(", ")}${dropped.length ? `; ${dropped.join(", ")} opens none of them` : ""}`;
      }
    } else if (PUSH_MODE && paths.length === 0) {
      checks = resolveSet(UNIVERSAL);
      label = "change-scoped (0 changed files vs origin/main)";
    } else {
      checks = resolveSet(GATE);
      if (paths.some((p) => LP_CORE_DESIGN.test(p)) && !checks.includes("validate:lp-core-design"))
        checks.push("validate:lp-core-design");
      label =
        paths.length === 0
          ? "FULL (no changes detected)"
          : "FULL (a changed path has no coverage rule)";
      // Name the paths that escalated: the evidence for the next COVERAGE rule.
      const uncovered = paths.filter((p) => !COVERAGE.some(([re]) => re.test(p)));
      if (uncovered.length) {
        const shown = uncovered.slice(0, 10).join(", ");
        const more = uncovered.length > 10 ? ` (+${uncovered.length - 10} more)` : "";
        console.log(`qa-run: no coverage rule for: ${shown}${more}`);
      }
      if (COMMIT_MODE) {
        checks = checks.filter((c) => !EXCLUSIVE.has(c));
        label += " — browser checks deferred to pre-push";
      }
    }
  } else {
    checks = resolveSet(GATE);
    label = "FULL gate";
  }

  if (COMMIT_MODE && !ONLY) {
    const { run: fast, deferred } = commitTier(checks);
    if (deferred.length) {
      checks = fast;
      label += ` — commit tier; ${deferred.length} heavier check(s) deferred to pre-push: ${deferred.join(", ")}`;
    }
  }

  const missing = checks.filter((c) => !SCRIPTS[c]);
  if (missing.length) {
    console.error(`qa-run: unknown script(s): ${missing.join(", ")}`);
    process.exit(2);
  }

  console.log("===============================================================");
  console.log(`EduWonderLab QA — ${label}`);
  console.log(`Checks: ${checks.length}   Concurrency: ${JOBS}`);
  console.log("===============================================================");

  if (LIST_ONLY) {
    const lines = checks.map((c) => {
      const after = needsOf(c).filter((d) => checks.includes(d));
      const extra = checkArgs[c] ? `  [lessons: ${checkArgs[c].join(" ")}]` : "";
      return `  ${c}${extra}${after.length ? `  (after ${after.join(", ")})` : ""}\n`;
    });
    // Exit only once the reader has it all: a pipe is written asynchronously, so a bare
    // process.exit() could cut the list short on a busy machine, and gate-coverage would
    // then report checks as unreached that are not.
    await new Promise((done) => process.stdout.write(lines.join(""), done));
    process.exit(0);
  }

  /* --- Preflight: the tree must match the lockfile --------------------------
   * Runs before `build`, which is the barrier every other check waits on. A
   * stale node_modules makes build fail with a bundler resolve error naming the
   * missing IMPORT and not the cause, so all 76 checks report FAILED and the
   * branch under test gets blamed for the environment. Cost a full three-stage
   * verification cycle on 2026-08-18. Fails fast, with the command that fixes it.
   */
  try {
    execFileSync("node", [join(ROOT, "tools", "validate-deps-installed.mjs"), "--quiet"], {
      cwd: ROOT,
      stdio: "inherit",
    });
  } catch {
    console.error("\nqa-run: preflight failed — not running the gate against a stale tree.");
    process.exit(2);
  }

  /* --- One browser gate at a time per machine --------------------------------
   * Sessions and worktrees share this Mac; concurrent gates drove the load
   * average to 30-60 and doubled everyone's wall time (see scripts/lib/qa-lock.mjs).
   * Only runs that include a browser check queue — scoped runs of plain
   * validators stay instant — and the wait is bounded and loud. Released on exit. */
  // A wide run of plain validators (7 workers, ~100 processes) overloads the Mac
  // just as a browser lane does, so it queues too; only small scoped runs stay instant.
  if (checks.some((c) => EXCLUSIVE.has(c)) || checks.length >= WIDE_RUN_CHECKS) {
    // A --push gate sits in front of a production deploy, so it goes first in the queue.
    await acquireGateLock({
      label: `${basename(ROOT)} · ${label}`,
      log: console.log,
      priority: PUSH_MODE ? 1 : 0,
    });
  }

  /* --- Run ------------------------------------------------------------------ */
  const LOG_DIR = join(ROOT, ".qa-logs");
  mkdirSync(LOG_DIR, { recursive: true });
  const LOG = join(LOG_DIR, `qa-${new Date().toISOString().replace(/[:.]/g, "-")}.log`);
  const logTo = (s) => {
    // Some checks clear scratch directories during cleanup. Recreate the log
    // directory before each asynchronous result is appended so that cleanup
    // cannot turn an otherwise completed gate into an ENOENT failure.
    mkdirSync(LOG_DIR, { recursive: true });
    appendFileSync(LOG, s);
  };
  logTo(`${label}\n`);

  const results = new Map();
  const pending = new Set(checks);
  const running = new Set();
  let exclusiveBusy = false;
  const started = Date.now();

  const ready = (c) => needsOf(c).every((d) => !checks.includes(d) || results.get(d)?.ok);
  const blocked = (c) =>
    needsOf(c).some((d) => checks.includes(d) && results.get(d) && !results.get(d).ok);

  /* Tracked files whose working-tree content differs from the INDEX.
   *
   * `build` regenerates ~100 tracked files (manifests, catalog, search index,
   * printables, study-pack copies …) and every freshness check in the gate
   * reads the working tree AFTER it, so a stale committed file was repaired on
   * disk before anything compared it: fresh vs fresh, green, and the stale copy
   * shipped. That is how data/curriculum-download-manifest.json sat stale on
   * main through four green gates (2026-10-02). tools/build-injectors-
   * idempotent.test.mjs is the right question but SKIPS in the gate, because by
   * then build has already dirtied the tree it needs clean.
   *
   * So the gate asks it here, once, for every generator: a file that matched
   * the index before `build` and differs after was stale in what is being
   * committed or pushed. Files already modified before the build are excluded
   * — they are the author's own edits and say nothing about the generators. */
  function trackedDrift() {
    try {
      return execFileSync("git", ["diff", "--name-only"], { cwd: ROOT, encoding: "utf8" })
        .split("\n")
        .filter(Boolean);
    } catch {
      return null;
    }
  }

  function checkGeneratedFresh(before) {
    const after = before ? trackedDrift() : null;
    const name = "build:generated-fresh";
    checks.push(name);
    if (!before || !after) {
      results.set(name, { ok: true, secs: "0.0", didNotRun: true });
      console.log(`SKIP  ${name.padEnd(32)} 0.0s  (not a git checkout)`);
      return;
    }
    const seen = new Set(before);
    const stale = after.filter((f) => !seen.has(f));
    results.set(name, { ok: stale.length === 0, secs: "0.0" });
    logTo(`\n===== ${stale.length ? "FAIL" : "PASS"} ${name} =====\n${stale.join("\n")}\n`);
    if (!stale.length) {
      console.log(`PASS  ${name.padEnd(32)} 0.0s`);
      return;
    }
    console.log(`FAIL  ${name.padEnd(32)} 0.0s`);
    console.log(
      `      | build regenerated ${stale.length} tracked file(s) that were stale in what is being committed/pushed:`,
    );
    for (const f of stale.slice(0, 12)) console.log(`      |   ${f}`);
    if (stale.length > 12) console.log(`      |   … and ${stale.length - 12} more`);
    console.log(
      "      | The regenerated copies are now on disk. Review and stage them:  git add -u",
    );
  }

  function runOne(name) {
    const driftBefore = name === "build" ? trackedDrift() : null;
    return new Promise((resolve) => {
      const t0 = Date.now();
      execGroup(
        "npm",
        ["run", name, ...(checkArgs[name] ? ["--", ...checkArgs[name]] : [])],
        {
          cwd: ROOT,
          env: testEnv(name, checks, testScopeFile, testScope),
          maxBuffer: 64 * 1024 * 1024,
          timeout: TIMEOUT_MS,
        },
        (err, stdout, stderr) => {
          const secs = ((Date.now() - t0) / 1000).toFixed(1);
          // Exit 3 is the repo-wide SKIP code (tools/lib/skip-exit.mjs): the
          // check could not run — no browser, no network, no credential — and
          // verified NOTHING. It is not a pass. `validate:lesson-boot` used to
          // exit 0 in exactly that situation and this table printed
          // `PASS validate:lesson-boot 4.6s`, indistinguishable from 16 pages
          // actually rendering. A gate that reports PASS without running is an
          // active false claim, which is worse than no gate at all.
          const { ok, skipped, timedOut, status } = classifyResult(err);
          results.set(name, { ok, secs, didNotRun: skipped, timedOut });
          if (name === "build" && ok) checkGeneratedFresh(driftBefore);
          logTo(`\n===== ${status} npm run ${name} (${secs}s) =====\n${stdout}\n${stderr}\n`);
          const note = timedOut
            ? `  (KILLED after ${(TIMEOUT_MS / 1000).toFixed(0)}s — hung, not slow)`
            : skipped
              ? "  (did not run)"
              : "";
          console.log(`${status}  ${name.padEnd(32)} ${secs}s${note}`);
          if (!ok) {
            const tail = `${stdout}\n${stderr}`.trim().split("\n").slice(-12);
            for (const l of tail) console.log(`      | ${l}`);
            // EXCLUSIVE serialises the browser checks against each other and
            // against the other ~100 checks in THIS run. It cannot see a
            // browser outside the run -- an editor preview, a Playwright/MCP
            // session, a Chrome window with a heavy tab -- and those cost the
            // same races. The signatures below are the ones that lie: each
            // names a real-looking page defect (an unresolvable module, a 404,
            // a dead socket) for a file that was on disk and correct the whole
            // time. On 2026-09-02 validate:visibility failed with the
            // web-vitals one while an agent's Playwright Chromium was open,
            // then passed 5/5 alone against the same dist/.
            //
            // Say so. An unexplained browser failure on a healthy tree is the
            // reason people reach for --no-verify.
            if (EXCLUSIVE.has(name)) {
              const CONTENTION = [
                /Failed to resolve module specifier/i,
                /ERR_HTTP_RESPONSE_CODE_FAILURE/i,
                /ERR_CONNECTION_(REFUSED|RESET)/i,
                /Timeout .* exceeded/i,
                /net::ERR_/i,
                /http404/i,
              ];
              const blob = `${stdout}\n${stderr}`;
              if (CONTENTION.some((re) => re.test(blob))) {
                console.log(
                  `      ^ ${name} is a browser check, and this failure matches a known ` +
                    "CONTENTION signature, not a known page defect.",
                );
                console.log(
                  "        Close other browsers (including any agent/MCP session) and re-run " +
                    `alone:  npm run qa:fast -- --only ${name}`,
                );
                console.log(
                  "        If it passes alone against the same dist/, the tree is fine and this " +
                    "was the machine. If it fails alone, it is real.",
                );
              }
            }
          }
          resolve();
        },
      );
    });
  }

  async function pump() {
    while (pending.size || running.size) {
      let launched = false;
      for (const c of [...pending]) {
        if (running.size >= JOBS) break;
        if (blocked(c)) {
          pending.delete(c);
          results.set(c, { ok: false, secs: "0.0", skipped: true });
          console.log(`SKIP  ${c.padEnd(32)} (dependency failed)`);
          continue;
        }
        if (!ready(c)) continue;
        // EXCLUSIVE means ALONE, not merely "not beside another exclusive".
        // These checks drive a real browser against a static server they start
        // themselves, and they lose races to ordinary CPU load, not just to
        // each other: smoke:injection failed EVERY full run at --jobs 8 with
        // `http404` on /games/3d/unit-2/ — a page that was on disk the whole
        // time and served 200 the moment the check ran by itself. The same run
        // passes 105/105 at --jobs 2. That is the failure the comment above
        // EXCLUSIVE already describes, and it was only half-fixed: serialising
        // the exclusives against one another still left ~100 other checks
        // saturating the machine beside them. A gate that fails on a healthy
        // tree is worse than a slow one — it is the reason people reach for
        // --no-verify. Costs ~11s on a full run.
        if (EXCLUSIVE.has(c)) {
          const exclusiveRunning = [...running].filter((r) => EXCLUSIVE.has(r)).length;
          if (running.size > exclusiveRunning || exclusiveRunning >= EXCLUSIVE_JOBS) continue;
          exclusiveBusy = true;
        } else if (exclusiveBusy) {
          continue;
        }
        pending.delete(c);
        running.add(c);
        launched = true;
        runOne(c).then(() => {
          running.delete(c);
          if (EXCLUSIVE.has(c)) exclusiveBusy = [...running].some((r) => EXCLUSIVE.has(r));
        });
      }
      if (!launched && running.size === 0 && pending.size) {
        for (const c of pending) {
          results.set(c, { ok: false, secs: "0.0", skipped: true });
          console.log(`SKIP  ${c.padEnd(32)} (unsatisfiable dependency)`);
        }
        pending.clear();
        break;
      }
      await new Promise((r) => setTimeout(r, 60));
    }
  }

  await pump();

  const didNotRun = checks.filter((c) => results.get(c)?.didNotRun);
  const failed = checks.filter((c) => !results.get(c)?.ok && !results.get(c)?.didNotRun);
  const passed = checks.length - failed.length - didNotRun.length;
  const wall = ((Date.now() - started) / 1000).toFixed(1);
  console.log("---------------------------------------------------------------");
  console.log(
    `PASS ${passed}/${checks.length}${didNotRun.length ? `   SKIPPED ${didNotRun.length}` : ""}   wall ${wall}s   log ${LOG}`,
  );
  // Every skipped check is NAMED. "What did this run actually verify?" must
  // have a visible answer, not one implied by a green summary line.
  if (didNotRun.length) {
    console.log(`SKIPPED (verified NOTHING): ${didNotRun.join(", ")}`);
  }
  const timedOut = checks.filter((c) => results.get(c)?.timedOut);
  if (timedOut.length) {
    console.log(
      `TIMED OUT (killed, verified nothing): ${timedOut.join(", ")} — a hung check is a failure, ` +
        "not a pass. Re-run it alone to see where it stops, or raise QA_TIMEOUT_MS if it is " +
        "genuinely this slow.",
    );
  }
  if (failed.length) {
    console.log(`FAILED: ${failed.join(", ")}`);
    console.log("Re-run one check with:  npm run qa:fast -- --only <name>");
    process.exit(1);
  }
  if (didNotRun.length && process.env.CI) {
    // In CI the missing browser/network/credential IS the defect. Locally a
    // skip warns and lets the push through, because a gate that blocks every
    // push over a missing browser is a gate that gets deleted.
    console.log("STATUS: FAIL — checks were skipped in CI, which must not report as a pass.");
    process.exit(1);
  }
  console.log(
    didNotRun.length
      ? `STATUS: PASS WITH ${didNotRun.length} SKIPPED — those checks verified nothing. No deploy, commit, or push performed.`
      : "STATUS: PASS — no deploy, commit, or push performed.",
  );
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main();
