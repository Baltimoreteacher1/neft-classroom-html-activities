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
