# Site enhancements log

Branch `claude/site-enhancements`, worktree cut from `origin/main` at `946b06d7b0` on 2026-12-02.
One entry per phase: what it did, what was verified, what was skipped and why.

## Baseline (clean origin/main, before any change)

| Check                                                                                              | Result                                                                                                                                                                                                                                                                                              |
| -------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run validate:auth-contract`                                                                   | **FAIL (pre-existing)**: `functions/_middleware.js` and `functions/_lib/teacher-surface.js` differ from the pinned baseline. AUTH_CONTRACT.md §2 records a 2026-12-02 username change that was never re-pinned. Not touched by this work; re-pinning is an auth decision (see DECISIONS-NEEDED.md). |
| `validate:privacy-inventory`, `validate:privacy-forbidden`, `test:privacy`                         | pass                                                                                                                                                                                                                                                                                                |
| `validate:route-contract`, `validate:external-scripts`, `validate:shared-claims`, `validate:about` | pass                                                                                                                                                                                                                                                                                                |
| `npx biome check`                                                                                  | pass                                                                                                                                                                                                                                                                                                |

Because `validate:auth-contract` is red on main for reasons outside this work, every phase below checks that
this branch adds **no new** auth-contract problems (same two files, same count) rather than expecting green.

## Phase 0: read-only audit (done)

- Output: `docs/site-enhancements-audit.md` (synthesis, top-10 ranking) and four detail files in `docs/audit/site-enhancements/`.
- Method: four parallel read-only sweeps (privacy claims, endpoints and retention, WIDA Data Studio, journeys and practice). No repo files were edited by them.
- Verified: validators run by the sweeps were `audit:links`, `validate:design-tokens`, `validate:family-design-tokens`, `validate:family-a11y`, `validate:external-scripts`, `validate:self-hosted-fonts`, `validate:about` (all exit 0), and 15 WIDA Studio unit-test files (206 tests pass).
- Not run: browser e2e, `validate:language-page-network`, `audit:a11y`, anything against the live site. Those are unknown, not passed.
- Findings that shape later phases: open write endpoints, handler-created tables outside the privacy tooling, an unscheduled retention sweep, no export flow, and several privacy sentences that overstate.

### Phase 1 security and deletion (branch claude/se-p1sec)

- `/api/scores`: no wildcard CORS (allowlist in `functions/_lib/security/origin.js`), foreign Origin on POST gets 403, 8 KB body cap while streaming (413), typed and length-limited fields with unknown keys dropped (400 on a bad shape), per-IP limiter (429), `GET` without `gameId` needs `x-teacher-key` (constant-time, header only), row cap, no internal error text. `games/engine3d/progress.js` now drops permanent 4xx refusals and bounds retries of 408/429/5xx (queue cap 200, 6 tries, 3 days). `teacher-tools/live-pulse` sends the saved teacher key and asks for it on 401.
- Deletion: `delete-class` and `delete-student` now also clear `game_scores`/`game_progress` rows linked by save code, family sign-offs linked by typed name and period, blank the typed name on linked `lesson_telemetry`, and remove a deleted student from `class_platform_pairing` groups. New roster namespace (`delete-roster`, `export-roster`) reaches the engine's `student_progress` rows, `class_roster` and `insight_signal`. Handler-created tables are registered (`shared/privacy/runtime-tables.mjs`, annotations in `d1-runtime.js`) and each is in a plan or in `EXEMPT_RUNTIME` with a reason. Inventory regenerated.
- Teacher export and delete: `GET/POST /api/privacy/export-class` (same credential as delete), a "Download this class's data" button and a delete prompt that names what is removed on `math/fluency-lab/class/teacher.html`.
- Verified: see the commit report. Not run: browser e2e of the Fluency Lab teacher page and live-pulse (Chromium e2e not run here).
||||||| parent of 383eb55f2b (feat(practice): next-step tile, repeat-mistake nudge and 5-minutes-tonight family card)
### Phase 3: scaffolds and practice quality (branch `claude/se-p3`)

- Smoother start: the student home shows a "Your next step" tile for a joined learner (earliest-due open assignment, length when the content index knows it, "N of M done", one Start link, "no timer"). Verified first that `class/link.js` held assignments only in a module variable; they are now also kept on the device (`accessPracticeLabClass:v1:assignments`, keyed by class code, assignment fields only, cleared on leave, sign-out and Start fresh) and seed the in-memory list at load, which also stops the first sync after a reload from sending an empty done list. Offline keeps the saved list and says so. No new endpoint or data.
- Wrong-answer feedback: a miss shows the author's note beside the words the learner chose, and multiple-select now shows a note for each wrong pick (it showed none before). The same kind of miss twice in a session (counted from the session's own checked attempts) adds one plain nudge and a button for the item's next support. The tag text and the answer are never shown; the first miss still states no answer. Dropdown, matching, ordering and drag-drop items are unchanged: they have no per-option notes, and per-part hints would need new authored content. Explanation-on-second-miss was not built, because it would state the answer and lower the demand.
- Family: "5 minutes tonight" card on the family home, built from the same pick "Today at home" makes (`pickPlan`, now shared): one activity of 5 minutes or less and one Talk Table prompt with sentence start, English, Spanish or both.
- Generated files: `node tools/sync-access-shell.mjs` regenerated `index.html`, `app-shell` and `sw.js` (hashes and precache lists). `bundle-access-styles` reads `dist/` and was not run.
- Tests: `tools/access-next-step.test.mjs` (7), `tools/access-miss-feedback.test.mjs` (12, includes a sweep of all 87 bank choice items), `tools/family-tonight.test.mjs` (8), `tools/access-p3-e2e.mjs` (browser, 390 and 1280 px, axe, offline, EN and ES). All run from `validate:access-lab`.
- Left alone on purpose: Scaffold Studio release flag, fading scaffolds, speaking flow (see DECISIONS-NEEDED D-P3a to D-P3c).
