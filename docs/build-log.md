# Build log: site enhancements and four flagship features

Branch: `claude/site-and-flagship`. One section per phase: what it did, what was verified, what was skipped and why.
Baseline: `npm run build` on a fresh worktree off `origin/main` passes (exit 0, 2m05s wall).

## Phase 0: audit and plan
- Four read-only audits: `docs/audit/01-privacy-and-ai.md`, `02-endpoints-and-data.md`, `03-existing-features.md`, `04-conventions-and-nav.md`.
- Plan: `docs/build-plan.md`. Brief for workers: `docs/build-brief.md`. Open decisions: `docs/DECISIONS-NEEDED.md`.

## Phase 2: foundation (worker `foundation`, branch `claude/site-and-flagship-foundation`)
- Level engine `access-practice-lab/src/level/`: `analyzeText`, `levelFit` (reasons with evidence, English and Spanish), `simplify` (authored rules, math-safe), `LEVEL_BOUNDS`; rules in `content/level-rules.json`; limits in `src/level/README.md`. Reuses `lang/text.js`, `lang/lexicon.js`, Word Lab lists and `demand/analyze.js`; no new readability copy.
- Authored utterance banks `content/utterances/{en,es}.json`: 42 cells x 4 lines, all pass `levelFit` for their own level; Spanish bridges are `draft-unreviewed`. Loader `pickUtterance` refuses unsafe slot text. Language registry `content/languages.json` + `src/level/languages.js`.
- Generator `tools/generate-level-data.mjs` (stamps bank hashes, writes `*.generated.js`; freshness is tested).
- Shared UI `src/ui/shared/`: level chip, review banner, home-language toggle, record control, caption strip, `shared-ui.css` (lab root).
- Tests: `tools/level-engine.test.mjs` (fixtures at all six levels, math-aware cases, simplify never changes numbers, bank completeness and self-fit, registry, freshness) and `tools/shared-ui.test.mjs` (jsdom, axe with colour-contrast off because jsdom has no layout, keyboard, fake recorder). `qa-run.mjs` COVERAGE row added so these paths skip the ~35 minute `validate:access-lab` chain.
- Verified: both test files green, biome clean on my files, `validate:no-purple`, `validate:css-integrity`, `validate:lp-review` pass, `sync-access-shell` run and committed.
- Not done / not verified: no browser check of the shared UI (axe in jsdom cannot test contrast or real layout), no real microphone test, `validate:access-lab` not run (long chain; no activity content touched). The first commit waited behind another session's QA lock; no hook was bypassed.

