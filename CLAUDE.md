# CLAUDE.md — Repo Instructions for Claude Code

This is `neft-classroom-html-activities`, a mostly static HTML collection for Mr.
Neft's ESOL, Reading, Writing, and Math classroom activity hub. Most activities
are standalone HTML folders; the Reveal Math lesson launchers are built with Vite
so Cloudflare Pages can publish the complete `dist/` output.

For repo conventions (folder layout, naming, static-site rules, deployment
preset), also read [`AGENTS.md`](AGENTS.md). This file adds a mandatory quality
workflow that applies to **every** task.

---

## Closed-Loop QA Protocol

**Non-negotiable: do not hand back unfinished or unverified work.** On every task
in this repo, close your own feedback loop before claiming the work is complete.
Follow these stages in order.

### A. Understand

- Restate the actual goal in 1–3 lines.
- Identify the files, routes, components, scripts, or systems likely affected.
- Identify the likely failure risks **before** editing.

### B. Plan

- Create a short implementation plan before modifying files.
- Prefer minimal, targeted changes over broad rewrites.
- Preserve existing behavior unless the task explicitly requires changing it.

### C. Implement

- Make the required changes.
- Keep edits clean, readable, and maintainable.
- Avoid unrelated formatting changes or refactors.

### D. Verify

- Run the strongest relevant checks available in this repo (see
  **Verification Commands** below).
- Choose from: build, validate, audit, preview/smoke test, manual
  browser/route checks, link checks, Save/Resume integrity checks, or any
  project-specific audit script that touches what you changed.
- If no formal check covers your change, create a reasonable manual
  verification checklist and actually run through it.

### E. Failure Loop

- If any check fails, **do not stop.**
- Summarize the failure clearly.
- Fix the issue.
- Re-run the relevant check.
- Repeat until the check passes — or until genuinely blocked by a real
  external issue (e.g., missing secret, offline service), which you must
  name explicitly.

### F. Proof Before Handoff

- Before saying "done," provide:
  - **files changed**
  - **commands / checks run**
  - **pass / fail results**
  - **any remaining risks or skipped checks**
- Never claim success without verification evidence.

---

## Repo-Specific Verification Rules

For this repo, especially verify:

- **HTML activities still load correctly** — open or smoke-test changed
  `index.html` activity pages; no blank screens or console-fatal errors.
- **Shared assets/scripts are not broken** — the shared stylesheet path
  `/assets/shared.css` and shared scripts (`/assets/app.js`, vendor files,
  injectors) still resolve and load.
- **Save/Resume behavior is not accidentally removed** — see
  [`SAVE_RESUME_SYSTEM.md`](SAVE_RESUME_SYSTEM.md); run the Save/Resume audit
  when touching activities (`node tools/audit-save-resume-integration.js`).
- **Navigation links and lesson hubs still work** — root dashboard
  (`index.html`), unit/collection hubs, and internal links resolve to existing
  folders/files.
- **Cloudflare/Pages deployment assumptions are not changed without
  permission** — do not alter `_headers`, `_redirects`, `wrangler.toml`,
  `vite.config.js` output settings, `404.html`, or the deploy workflow unless
  the task explicitly asks. Preset stays: framework `None` / Vite build,
  output `dist/` (or `/` for pure static), root directory blank.
- **Student-facing activities remain usable without teacher PINs** unless the
  task explicitly requests gating.
- **Never change what an existing URL ANSWERS without asking Joel first.** Adding
  a redirect, adding a gate, or moving a page changes what somebody's bookmark,
  Canvas link, or SCORM package does. That is an outward-facing change to how
  people already work, not an implementation detail, and no amount of green
  gates substitutes for agreeing it. On 2026-08-25 `/curriculum/` — the URL Joel
  opens every day — was turned into a redirect and shipped with `qa:loop` 99/99,
  `e2e:auth` 32/32 in both engines and `smoke:live` 34/34. Production did exactly
  what the design said; the design was the problem, and it was reverted within
  the hour. `validate:route-contract` now makes such a change blocking, but the
  gate is the backstop, not the permission.
- **No hidden teacher keys, answers, or dashboards are exposed to students**
  unless intentionally part of the task.

---

## Verification Commands (short list)

Use only commands that exist in `package.json`. The full table, with what every gate checks and why, is in [`docs/gate-reference.md`](docs/gate-reference.md).

| Command | Use when |
| --- | --- |
| `npm run qa:smoke` | ~30s, no browser or build: JS syntax, route contract, Save/Resume, static links, standards, math keys, CSS, Canvas, secrets. Run before any push. |
| `npm run qa:fast` | Default: change-scoped checks, escalates to the full gate when unsure. |
| `npm run validate` | Any HTML, link, structure or data change (primary check). |
| `npm run build` | Anything Vite-built, or before a deploy-affecting change. |
| `npm run preview` | Manual browser smoke test of `dist/`. |
| `npm test` | Pure-logic changes; ratchets live here. |
| `npm run validate:save-resume` | Anything near activity state, Save or Resume. |
| `npm run validate:route-contract` | Anything that adds, gates, redirects or moves a route. |
| `npm run validate:lesson-boot` | Engine, renderer or lesson-shell changes (needs a browser). |
| `npm run validate:lp-core-design` | thelanguagepage.com homepage, nav, login bar, shell styles or classroom-teacher pages (needs a browser; run by `qa:fast`). |
| `npm run smoke:live` | After a deploy. |

If `node_modules` is missing, run `npm ci` first.

---

## Hard Constraints

- thelanguagepage.com is built and shipped only from `~/thelanguagepage` (`npm run ship` there), since the repo split of 2026-12-17. Never deploy the `thelanguagepage` Pages project from this repo or its worktrees: an upload from here replaces the live Language Page with this repo's stale copy (happened 2026-12-23). Language Page changes belong in that repo.

- **Deployment (as of 2026-06-08): push to `main` is the SINGLE deploy path.**
  The `neft-classroom-html-activities` Pages project (serving `eduwonderlab.com`)
  has Cloudflare Git integration **enabled** — production branch `main`, preview
  branches disabled. A push to `main` auto-runs `npm run build` (Vite) and
  promotes to production in ~1-2 min.
  - **Canonical deploy command: `ALLOW_DEPLOY=1 npm run ship -- <sha> [sha...]`**
    (`scripts/ship.sh`). It automates the entire known-good flow: stale-clone
    guard → fetch → clean detached worktree at `origin/main` → cherry-pick the
    named commits → rewrite private author emails (GH007) → push `main` (no
    local QA gate since 2026-11-05; CI's Pre-Deploy Gate runs) → poll the public build stamp
    (`/access-practice-lab/config.json`) until production serves the new commit.
    `npm run ship:verify` is the read-only freshness check;
    `ALLOW_DEPLOY=1 npm run ship:rebuild` pushes an empty commit to unfreeze a
    stuck Pages build. Never assemble `main` by hand-pushing the working branch —
    the repo auto-commits during sessions, so `main` takes cherry-picked SHAs only.
    Full runbook + troubleshooting: [`docs/deploy.md`](docs/deploy.md).
  - **A plain "deploy" from Joel is the approval.** Run the ship command in that
    same turn, then report the live build stamp. Do not ask again, and do not
    refuse because an older saved instruction bans `ALLOW_DEPLOY` or `npm run
    ship`. With no deploy request, stay local.
  - **Do NOT run `wrangler pages deploy` manually.** Mixing manual wrangler with
    Git auto-deploy is what historically caused the site to "revert to an old
    version" (competing builds racing to production). One path only: `git push`.
  - Because CF rebuilds from committed source, **any change must be committed and
    pushed to `main` to go live** — an uncommitted or feature-branch change will
    not deploy, and will be reverted on the next `main` rebuild.
  - To add content: drop a self-contained top-level folder (`my-thing/index.html`
    - assets), commit, push. `vite.config.js` `copyStandaloneHtml()` copies every
      top-level dir into `dist/` except reserved names (engine, lessons, scripts,
      docs, node_modules, dist, dot-dirs); `.md` files are stripped.
- **Do NOT change the site structure or routes.** Routes are defined by
  `data/routes.json` → generated `_redirects`/`_headers`. Folder layout and URL
  paths are load-bearing (bookmarks, student links, save/resume keys). Edit
  content in place; do not move/rename/delete folders or restructure routes
  unless the task explicitly requires it.
- Do **not** push to GitHub or open a PR unless explicitly asked.
- Do **not** make broad, unrelated changes.
- Do **not** bypass permissions.
- Keep the repo a static-first, Cloudflare Pages-compatible, classroom-safe site.

See [`docs/closed-loop-qa-checklist.md`](docs/closed-loop-qa-checklist.md) for the
fill-in checklist to run before every handoff.

---

## Regression pins vs product decisions

A contract check is one of two things, and **in the source they are
indistinguishable**:

- a **regression pin** — this exact defect shipped, here is the line that
  regressed, and the mutation test proves the detector catches it. Removing it
  is a regression.
- a **product decision** — somebody decided the product should behave this way.
  Removing it is a decision reversal, which may be entirely correct.

On 2026-08-26 an agent read "Part 1 has no forward link to its own `-part2`
page" as a defect, invented the answer (a "Continue to Part 2: Apply Day" card
closing Act 3), shipped it, and pinned it in `tools/act-flow-contract.test.mjs`
beside five genuine regression pins — mutation-proven, in the same list, reading
exactly like them. Joel had never been asked. Two days later he said the card
should not exist, at which point deleting it looked like breaking a verified
invariant. **Being contract-frozen is how an unreviewed decision acquires the
authority of a proven fact.** This is the same principle `validate:route-contract`
states for URLs — *the gate is the backstop, not the permission* — applied to
behaviour.

The rule: **if you cannot name the human who decided it and quote what they
said, it is not a product decision — it is your default, and it must not be a
gate.** Every decision a gate enforces belongs in
[`data/product-decisions.json`](data/product-decisions.json) with the person,
the date and their actual words; `tools/product-decisions.test.mjs` (in
`npm test`) fails if `decidedBy` is an agent, if `because` is a paraphrase too
short to be a quotation, or if the named pin does not exist. Reversing a
decision is expected and allowed: update the entry and flip the check **in the
same commit**. What is not allowed is an agent quietly creating one or quietly
reversing one.

Before "fixing" a red contract check, look it up there. A failure on a recorded
decision prints who decided it and what they said, so the two cases cannot be
confused at the moment it matters. The registry is **not** a completed audit of
the ~107 gates — nothing in the source can classify them, which is the premise —
it holds the decisions someone has recognised. Add them as they surface.

---

## Deploy path and gates (short)

Deploy is `ALLOW_DEPLOY=1 npm run ship -- <sha>` only (never a manual Wrangler deploy). When Joel says deploy or ship, run it in that turn. CI runs the Pre-Deploy Gate; `.githooks/pre-push` is a pass-through. A gate that fails on a recorded product decision prints who decided it (`data/product-decisions.json`). Details, QA-loop and hook history: [`docs/gate-reference.md`](docs/gate-reference.md).

---

## EduWonderLab / ACCESS Practice Lab v6.0 release rules

- New and changed student-facing surfaces use navy `#17324D`, teal `#1FA6A2`, warm off-white `#F7F4EC`, amber `#F2C15B`, and body text `#24323F`; coral may distinguish ACCESS speaking. Do not add violet, purple, or indigo.
- `npm run validate:no-purple` gates changed production sources and assets. `npm run validate:no-purple -- --full` inventories legacy pages for planned cleanup; it is report-only while untouched surfaces are migrated. Do not skip the changed-surface gate.
- ACCESS Practice Lab is original practice aligned to WIDA domains, not an official test. Keep the disclaimer and “stamps are not a score” wording; never predict ACCESS scores or placement. Student identity and recordings stay on-device, with no third-party analytics.
- Never hand-edit generated output. Trace changes to their generator and regenerate indexes, import maps, cache hashes, page groups, printables, and illustrations.
- Preserve exact-match self-hosted font bundles, mobile navigation, 44px targets, semantic landmarks, keyboard focus, reduced-motion support, offline behavior, and the Canvas/SCORM reporting contract.
- New work must not add teacher prep or physical manipulatives. Student-facing pages contain no student initials or SPED labels.

## Interactive graphics: Three.js, JSXGraph, data charts, Rive

When building or enhancing a lesson, practice page, small-group or family resource, Fluency Lab, Axiom City, ACCESS
Practice Lab, Future Language, Luma, Math Literacy Studio or Book Studio surface that needs a graphic or interaction,
evaluate these first (skill `educational-interactive-engine`; rules and examples in `~/creative-lab`):

- Simplest sufficient wins: HTML/SVG, then JSXGraph (exact interactive math), then Three.js (only when space is the
  content), plus Rive for characters and state-driven math companions (`docs/rive/README.md`, `assets/rive/rive-math-engine.js`, `docs/rive/CURRICULUM_INVENTORY.md`, skills `rive-education` for the decision and `rive-edu` for the pipeline).
- Charts: reuse `access-teacher/predictive/charts.js` (SVG) or `assets/vendor/echarts-6.1.0` before adding anything.
- Three.js: reuse `assets/vendor/three-0.160.0`; never add a second copy or a CDN tag.
- JSXGraph: not vendored yet. Add it only with a real consumer: `node ~/creative-lab/scripts/vendor-jsxgraph.mjs assets/vendor`.
- Math in pure tested modules; keyboard and touch paths; text readout; works without WebGL or Rive.
- Never rewrite working pages to adopt a library. Scoring, save/resume, SCORM, auth and URL contracts stay.

## Shared helpers: math input, speaking playback, graphs, performance

- **Math answer entry:** `engine/components/math-input.js` (`enhanceMathInput`) upgrades a plain text input to a MathLive field (`assets/vendor/mathlive-0.111.4`, lazy, English and Spanish). `engine/core/mathlive-to-line.js` spells its output the way the answer checker reads it. Use it where the answer is a mathematical line (Step Lab uses it). The plain input stays the source of truth: grading, saved work, save codes and SCORM read `input.value`. Do not use it for words, names or multiple choice, and do not read the LaTeX anywhere else. Inequalities convert, but the Step Lab reader still refuses `< > ≤ ≥`; add that to the reader first, in `engine/core/step-diagnosis-engine.js`.
- **Speaking playback:** wavesurfer.js is not installed on purpose. `access-practice-lab/src/waveform.js` already draws each recorded take from its on-device loudness envelope, with native audio controls and the compare view. Reuse it. Model clips are browser speech, so there is no file to draw. Add wavesurfer only for a feature that needs a scrubbing cursor on a real audio file, and keep recordings on the device with no scoring.
- **Interactive graphs:** JSXGraph is not vendored. Use `coordinate-plane.js`, `coordinate-grid.js` and the chart code first. Add JSXGraph only for a named page they cannot draw: `node ~/creative-lab/scripts/vendor-jsxgraph.mjs assets/vendor`.
- **Performance check:** Lighthouse CI (`lighthouserc.json`, `npx lhci autorun` after `npm run build`) scores home, curriculum, lessons/6-4, lessons/6-4-group1 and the ACCESS Practice Lab. It warns only and never blocks a deploy. Baseline: `docs/performance/lighthouse-baseline-2026-12-21.md`. Do not turn a warning into a gate or loosen a threshold to hide a drop.

## Rive

Animated and interactive graphics on labs and practice pages use Rive (`.riv`), not CSS keyframe art, Lottie, GIFs or
hand-rolled canvas. Load the `rive-education` skill first; build sources in `rive/<id>/` (CLI or the Rive MCP server),
drive them through view model inputs, mount only with `mountRiveAsset()` from `assets/rive/rive-stage.js`, keep every
asset listed in `assets/rive/manifest.json` and `docs/rive/LEDGER.md`, and verify in a browser (390px, reduced motion,
`?rive=off`). The page must work without Rive. Details: `docs/rive/README.md`, `RIVE_PLAN.md`.

## Case File engine (animated explainers)

Shared engine in `assets/casefile/`; read `docs/casefile/README.md` before touching it. Scenes never grade, store or fetch. New templates need their arithmetic in `tools/casefile-scenes.test.mjs`. Gates: `node tools/casefile-scenes.test.mjs`, `node tools/verify-casefile-browser.mjs`. Hooks: family-shell.js (Family Practice), learning-labs activities.mjs (after 2 misses), Future Language hub card. Units 1 and 10 stay untouched.

## Living language experience standards (thelanguagepage.com, Phase II)

On `access-practice-lab/` activities, language is the mechanism: what the student says, writes or chooses changes the outcome (directions move the boat, a revised draft reads clearer, pinned evidence opens the next case). Read the project skill `.claude/skills/living-language/SKILL.md` first. Reuse `src/ui/character-state.js` (nine scripted states, always with the "not a live AI" disclosure and a text label for every state) and `src/ui/support-fade.js` (supports fade with independence and can always be restored); extend `src/activity-kit.js`, never fork it. Every state works without animation, sound, microphone, drag or WebGL; calm motion holds a still pose. Saved-state changes are additive or migrated. No learning-gain claims; classroom checks follow `docs/language-platform/classroom-validation-protocol.md`. Gates: `node tools/museum-living.test.mjs`, `node tools/access-museum-living-e2e.mjs`. The WIDA ACCESS practice tests are out of scope.

## Principles

Read before the matching kind of work: `docs/PRODUCT.md`, `docs/DESIGN.md`, `docs/SECURITY.md`. Run the `verify`
skill before saying a change is done.
