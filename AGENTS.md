# neft-classroom-html-activities Agent Instructions

## Repo Purpose

This repo powers Mr. Neft's EduWonderLab / Neft Teacher classroom activity collection: Grade 6 math, ESOL supports, WIDA scaffolds, TWR writing routines, MCAP review, interactive HTML activities, teacher tools, and curriculum launchers. It is mostly static HTML with a Vite build that packages standalone activity folders and generated lesson resources for Cloudflare Pages.

Preserve existing student-facing routes. This repo is live-classroom oriented: clarity, accessibility, deploy safety, and content accuracy matter more than cleverness.

## Folder Map

- `/index.html`: primary launch hub.
- `/assets/`: shared design system, browser helpers, vendor assets, and activity kit files.
- `/engine/`: reusable student activity components and core systems.
- `/lessons/`: generated Reveal Math lesson launchers, notes, handouts, slides, homework, and configs.
- `/math/`, `/unit-*`, `/number-system/`, `/ratios-proportions/`, `/expressions-equations/`, `/statistics-data/`: Grade 6 math hubs and activities.
- `/esol/`, `/esol-reading-writing/`, `/wida-access/`: language-development activities and supports.
- `/teacher-tools/`, `/teacher-data-dashboard/`, `/activity-studio/`, `/curriculum/`: teacher-facing tools and curriculum navigation.
- `/functions/`: Cloudflare Pages Functions.
- `/results-worker/`: separate Cloudflare Worker support package.
- `/tools/`: validation, CardForge, Apps Script, and generation utilities.
- `/scripts/`: curriculum generation, audit, QA, and asset-generation scripts.
- `/docs/`: plans, prompts, QA notes, setup docs, and Codex operating docs.
- `/.codex/`: repo-local Codex config, hooks, agents, and workflows.
- `/.githooks/`: optional Git hooks; do not enable automatically.

## Common Commands

- Install dependencies only when explicitly approved: `npm install`
- Dev server: `npm run dev`
- Preview build: `npm run preview`
- Change-scoped fast QA (preferred inner-loop & pre-commit check): `npm run qa:fast`
- Full parallel QA sweep (all 120+ checks): `npm run qa:loop`
- Lint & format check (Biome): `npm run check`
- Typecheck ratchet: `npm run typecheck`
- Unit test suite: `npm run test`
- Build: `npm run build`
- Codex preflight: `scripts/codex/codex-preflight.sh`
- Codex verification (delegates to `npm run qa:fast`, or `qa:loop` with `--full`): `scripts/codex/codex-verify.sh`

## Build, Test, Lint, Typecheck, Deploy

- Package manager: npm with `package-lock.json` when present.
- Fast change-scoped gate: `npm run qa:fast` (`node scripts/qa-run.mjs --changed`) — runs only the validators and browser suites covering files changed in the working tree or `origin/main...HEAD` (default-deny: unmapped paths escalate to the full gate).
- Full validation command: `npm run qa:loop` (parallel) or `npm run validate` (serial chain; avoid running the whole serial chain during iteration when `npm run qa:fast` or a targeted `npm run validate:<surface>` suffices).
- Domain-specific browser suites (`validate:project-studio-browser`, `validate:fluency-workshops-browser`, `validate:learning-labs-browser`) are change-scoped in `scripts/qa-run.mjs` `COVERAGE` so unrelated deploys do not pay ~170s for them.
- Build command: `npm run build`
- Static validation: `npm run validate:static`
- Reveal Math validation: `npm run validate:reveal-math`
- Deploy command: `ALLOW_DEPLOY=1 npm run ship -- <sha> [sha...]` — cherry-picks the
  named commits onto a clean detached worktree at `origin/main`, fixes private author
  emails (GH007), pushes to `main` (`.githooks/pre-push` is a pass-through since 2026-11-05;
  CI runs the Pre-Deploy Gate), then polls the public
  build stamp until production actually serves the new commit.
- `npm run ship:verify` (read-only) polls the live build stamp; `ALLOW_DEPLOY=1 npm run
  ship:rebuild` pushes an empty commit to unfreeze a stuck Cloudflare Pages build.
- When Joel says deploy (also "ship", "release", "push live"), that request is the
  approval. Run `ALLOW_DEPLOY=1 npm run ship -- <sha>...` in that same turn, poll the
  live build stamp, and report what is live. Do not ask a second time and do not stop
  at a clean local commit. With no deploy request in the task, do not deploy.
  `npm run ship` without `ALLOW_DEPLOY=1` must still fail.
- These repo deploy rules win over older saved agent instructions that forbid
  `npm run ship` or `ALLOW_DEPLOY=1` outright.
- `npm run deploy` is a permanent hard refusal (`scripts/guard-deploy.js`) — manual
  wrangler deploys froze production for 16 days in 2026-06; never re-enable them.
- Never push the working branch or working tree state to `main` directly — the repo
  auto-commits during sessions; `main` is assembled only by cherry-picking reviewed SHAs
  (which `npm run ship` automates). Full runbook: `docs/deploy.md`.

## Default Workflow

1. Inspect relevant files, scripts, configs, generated outputs, and docs before editing.
2. Check `git status --short --branch`; preserve existing dirty work.
3. Identify whether the change belongs to standalone HTML, the Vite build, engine components, generated lesson assets, Cloudflare Functions, or Apps Script tools.
4. Make the smallest complete change in the primary codepath.
5. Avoid changing generated outputs unless the task is about generated artifacts or the repo's existing workflow requires it.
6. Run the narrowest relevant verification first. For local work that is not immediately shipping, run `npm run qa:fast` (or `scripts/codex/codex-verify.sh`). When shipping, the `ship` pre-push hook no longer runs a gate (pass-through since 2026-11-05), so run `npm run qa:fast -- --push` yourself first if you want one; CI still runs the Pre-Deploy Gate.
7. Review changed files before final response.

## Definition Of Done

- Requested behavior is implemented in the correct repo area.
- Existing activity routes, save/resume behavior, analytics-free assumptions, and shared assets are preserved unless explicitly targeted.
- Student-facing UI remains accessible and classroom-ready.
- Curriculum/math/ESOL content is accurate and scaffolded.
- Cloudflare/Vite build assumptions are respected.
- Verification commands run, or blockers are reported exactly.
- Final response includes `Changed`, `Verified`, and `Notes / Risks`.

## Accessibility Requirements

- Use semantic HTML, labels, ordered headings, visible focus states, and keyboard-friendly controls.
- Keep body text at least 16px; student directions and primary actions should usually be larger.
- Maintain high contrast in normal, hover, focus, disabled, and selected states.
- Avoid clipped text, horizontal scrolling, hover-only interactions, tiny controls, and hidden instructions.
- Test meaningful UI changes on Chromebook/tablet/mobile widths.
- Provide print/PDF-friendly alternatives when useful for students, families, or offline classroom recovery.

## Student Privacy Rules

- Collect only what the activity truly needs. Prefer first name, initials, or local-only identifiers.
- Do not add trackers, analytics, external forms, or network submission without explicit approval.
- Do not expose student responses, teacher-only data, answer keys, secrets, KV/D1 IDs beyond existing config, or environment values in student screens.
- Keep save/export local unless the task explicitly requires Cloudflare, Google Workspace, or another backend.

## ESOL, WIDA, And TWR Expectations

- Use clear grade-level language, chunked directions, and short task steps.
- Include WIDA-friendly supports when helpful: vocabulary previews, visuals, sentence frames, word banks, examples, and repeatable routines.
- Use Spanish vocabulary/cognates only when accurate and helpful; avoid large unreviewed translations.
- For TWR writing, include clear prompts, evidence/reasoning stems, and explain-your-thinking routines.
- For math, verify standards alignment, examples, units, answer logic, common misconceptions, and feedback.

## Student Activity Rules

- Student name entry only when relevant; no PIN by default.
- No teacher dashboard unless requested.
- Save/export/print controls must be real if displayed.
- Use retries, hints, feedback, and writing explanations where learning improves.
- Keep answer keys separate from student-facing screens unless Joel requests a teacher-only reveal flow.
- Preserve simple navigation: home/back/retry/reset/print paths should be obvious.
- Scored practice that records progress follows the evidence conventions in `docs/language-page/language-missions.md` ("Instructional quality conventions"): first try kept apart from tries after feedback, repeated clicks are not tries, a wrong choice gets feedback written for that choice, help that was shown is not logged as help that was asked for, completion is never mastery, and the teacher view separates observations from possible reasons. The Language Mission model (`lp/assets/mission-model.js`) is the reference implementation, with tests in `tools/lp/mission.test.mjs`.

## Unified Language Activity Integration

When integrating an AI Studio export or another generated learning prototype, extend the existing first-party activity routes and engines. Do not ship a second app, iframe, cloned progress store, or duplicate student/family/teacher portal.

- Map each capability to its existing owner before changing code:
  - `access-practice-lab/src/views/activity.js` and `src/store.js` own practice and resume.
  - `src/resource-intelligence.js` owns discovery, differentiation, pathways and shareable playlists.
  - `src/glossary.js` and the vocabulary studios own word support; `src/speech.js` and the recorder own media.
  - Existing Family and Teacher hubs own those workflows.
- Author content in its maintained source catalog or studio model, then regenerate
  derived indexes. Preserve production routes, storage keys, SCORM and suspend
  data contracts, and direct-link launch behavior. Do not add duplicate samples
  without a specific content need.
- Reuse local feedback, scaffolds, retries, revision and completion patterns.
  Keep the learning objective and challenge intact while adding optional language
  access. Author English/Spanish copy and audio alternatives; do not guess them at
  runtime.
- Keep progress local or use an existing approved integration. Do not add demo
  learner codes, default names, fake progress, a new identity system, client-side
  secrets, or external transmission of student responses. Optional AI must be
  nonessential, privacy-reviewed and served through an existing protected API;
  deterministic local support must remain available.
- Reuse existing dependencies and design tokens. Do not add a framework, server
  runtime, or paid API to package output designed for static Cloudflare Pages.
- For cross-studio changes, update the coverage inventory and route/content
  validators. Run `node --test tools/lp-unified-experience.test.mjs`, the relevant
  domain validator and browser suite, and `npm run qa:fast` for release-ready
  changes. Browser checks that cannot launch are unverified, never passes.

## Cloudflare, Vite, And Static HTML Rules

- Keep Cloudflare Pages output directory as `dist` unless explicitly changing deployment architecture.
- Preserve `_headers`, `_redirects`, `404.html`, `robots.txt`, and production route assumptions.
- Keep Vite copy rules aligned with standalone activity folders and lesson generated assets.
- Do not commit secrets or print environment values.
- Do not run `npm run deploy`, `wrangler deploy`, or `wrangler pages deploy` without explicit request.
- thelanguagepage.com is built and shipped only from `~/thelanguagepage` (`npm run ship` there), since the repo split of 2026-12-17. Never deploy the `thelanguagepage` Pages project from this repo or its worktrees: an upload from here replaces the live Language Page with this repo's stale copy (happened 2026-12-23). Language Page changes belong in that repo.
- Do not bypass the production deploy guard. `ALLOW_DEPLOY=1` is set only when Joel asks to deploy in the current prompt; the words deploy, ship, release or push live are that request.
- Do not add dependencies unless clearly justified and approved.

## QA Expectations

- Run `npm run qa:fast` (or `scripts/codex/codex-verify.sh`) after changes; `ship` no longer runs a pre-push gate.
- Run `npm run build` when Vite/build behavior or `dist/`-dependent surfaces change and the selected QA gate does not already include `build`.
- Reserve `npm run qa:loop` (or `QA_FULL=1 git push`) for when a full 120+ check sweep is explicitly needed.
- Verify no broken local links/assets, placeholder text in newly touched student pages, hidden answer keys, fake save/export features, or console-breaking scripts.
- For Apps Script, verify valid platform APIs and provide run/setup instructions; do not create triggers or deploy scripts without approval.

## EduWonderLab / ACCESS Practice Lab v3.0

- New or changed student-facing surfaces use the shared navy `#17324D`, teal `#1FA6A2`, warm off-white `#F7F4EC`, amber `#F2C15B`, and body `#24323F` palette; coral may distinguish ACCESS speaking. Do not introduce purple, violet, or indigo.
- `npm run validate:no-purple` checks changed production surfaces and image assets. The broader legacy inventory remains available as `npm run validate:no-purple -- --full`; treat that as a report while legacy pages are migrated, not as a reason to skip the changed-surface gate.
- ACCESS Practice Lab is original WIDA-aligned practice, never an official test or score predictor. Keep the disclaimer, local-only learner identity/audio, no analytics, no student-facing initials/SPED labels, and exact-match self-hosted fonts.
- For generator-owned pages, import maps, cache hashes, indexes, print packets, and artwork, change the source generator and regenerate. Do not hand-edit generated output.
- Keep mobile targets at least 44px, preserve keyboard/focus/landmarks and reduced-motion behavior, and verify changed student flows in Chromium at phone and desktop sizes.
- Avoid new teacher prep and physical manipulatives. Keep Save/Resume, Canvas/SCORM, route, and privacy contracts intact.

## Vendored Agent Skills

`.claude/skills/` (Claude Code) and `.agents/skills/` (Codex) carry seven third-party skills alongside the repo's own: `accessibility`, `core-web-vitals`, `performance`, `seo`, `best-practices`, `web-quality-audit` (addyosmani/web-quality-skills, MIT) and `workers-best-practices` (cloudflare/skills, Apache-2.0). Sources, pinned commits and the update procedure are in `docs/vendored-agent-skills.md`.

They are general web advice, so this repo's rules win wherever they disagree:

- Add no third-party host to thelanguagepage.com (analytics, tag managers, CDN fonts or scripts, Search Console tags). `data/language-page-third-parties.json` is empty on purpose and `data/product-decisions.json` records why.
- Performance work lowers a ratchet in `data/language-page-perf-budget.json` or `data/family-performance-budget.json`; it never raises one to admit growth.
- No purple, violet or indigo, even where a skill suggests a palette.
- SEO changes must not alter what an existing URL answers (`validate:route-contract`), and must not touch `_headers`, `_redirects` or `robots.txt` without Joel's approval.
- Never deploy with `wrangler`. Production ships only through `ALLOW_DEPLOY=1 npm run ship`.

## When Unsure

Inspect first, choose the smallest safe change, preserve route stability, verify, and report exactly what changed. If a change crosses repo/project boundaries, identify the active root before editing.

## Do Not Do

- Do not delete, move, rename, or overwrite user work without explicit request and backups.
- Do not bypass approvals, configure `danger-full-access`, or change global Codex config.
- Do not deploy, install MCP servers, authenticate services, or install dependencies unless Joel asks. A deploy request approves the `ALLOW_DEPLOY=1 npm run ship` path only, never `wrangler`.
- Do not create cron jobs, launch agents, daemons, or background processes.
- Do not add fake features, unsupported APIs, placeholder student copy, dark text on dark backgrounds, tiny fonts, or cluttered navigation.
- Do not expose secrets, credentials, private files, production data, or answer keys in student-facing pages.

## Rive experiences

Animated characters, mechanisms, and interactive math visualizers (Luma, Future Language partner, Axiom City gate machine, Family Math Guide, and the 6 reusable Grade 6 Math Engine assets covering Units 2–9) use Rive.
Read [`docs/rive/README.md`](docs/rive/README.md) and [`docs/rive/CURRICULUM_INVENTORY.md`](docs/rive/CURRICULUM_INVENTORY.md) before touching `rive/`, `assets/rive/` or a Rive host. In
short: the page works without Rive; Rive only draws state the host computed; every host goes through
`mountRiveAsset()` in `assets/rive/rive-stage.js` (or `assets/rive/rive-math-engine.js` for curriculum math); `npm run build:rive` publishes changed sources (workspace is on a paid plan since 2026-12-08, so published
assets are unwatermarked; a Free-published asset would stay off for visitors); `npm run validate:rive`, `node --test tools/rive-math-engine.test.mjs`, and
`npm run verify:rive-browser` are the checks. Never hide or crop the Rive splash screen.

## Interactive graphics: Three.js, JSXGraph, data charts, Rive

When building or enhancing a lesson, practice page, small-group or family resource, Fluency Lab, Axiom City, ACCESS
Practice Lab, Future Language, Luma, Math Literacy Studio or Book Studio surface that needs a graphic or interaction,
evaluate these first (skill `educational-interactive-engine`; rules and examples in `~/creative-lab`):

- Simplest sufficient wins: HTML/SVG, then JSXGraph (exact interactive math), then Three.js (only when space is the
  content), plus Rive for characters (`docs/rive/README.md`, skills `rive-education` for the decision and `rive-edu` for the pipeline).
- Charts: reuse `access-teacher/predictive/charts.js` (SVG) or `assets/vendor/echarts-6.1.0` before adding anything.
- Three.js: reuse `assets/vendor/three-0.160.0`; never add a second copy or a CDN tag.
- JSXGraph: not vendored yet. Add it only with a real consumer: `node ~/creative-lab/scripts/vendor-jsxgraph.mjs assets/vendor`.
- Math in pure tested modules; keyboard and touch paths; text readout; works without WebGL or Rive.
- Never rewrite working pages to adopt a library. Scoring, save/resume, SCORM, auth and URL contracts stay.

## Case File engine (animated explainers)

Shared engine in `assets/casefile/`; read `docs/casefile/README.md` before touching it. Scenes never grade, store or fetch. New templates need their arithmetic in `tools/casefile-scenes.test.mjs`. Gates: `node tools/casefile-scenes.test.mjs`, `node tools/verify-casefile-browser.mjs`. Hooks: family-shell.js (Family Practice), learning-labs activities.mjs (after 2 misses), Future Language hub card. Units 1 and 10 stay untouched.

## Living language experience standards (thelanguagepage.com, Phase II)

On `access-practice-lab/` activities, language is the mechanism: what the student says, writes or chooses changes the outcome (directions move the boat, a revised draft reads clearer, pinned evidence opens the next case). Read the project skill `.claude/skills/living-language/SKILL.md` first. Reuse `src/ui/character-state.js` (nine scripted states, always with the "not a live AI" disclosure and a text label for every state) and `src/ui/support-fade.js` (supports fade with independence and can always be restored); extend `src/activity-kit.js`, never fork it. Every state works without animation, sound, microphone, drag or WebGL; calm motion holds a still pose. Saved-state changes are additive or migrated. No learning-gain claims; classroom checks follow `docs/language-platform/classroom-validation-protocol.md`. Gates: `node tools/museum-living.test.mjs`, `node tools/access-museum-living-e2e.mjs`. The WIDA ACCESS practice tests are out of scope.

## Site audits

After changing pages, links or assets run `npm run audit:changed -- --site=eduwonderlab` (or `--site=languagepage --repo=<path>`). Details: `docs/browser-audit/README.md`.
