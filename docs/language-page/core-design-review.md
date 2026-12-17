# thelanguagepage.com core design review: parallel branches, 2026-12-16

Each branch was judged with `npm run validate:lp-core-design` against the baseline recorded from origin/main
`2e9b72992a` (`docs/language-page/core-design-baseline.md`). The gate covers 7 core pages at 1366x768 and 390x844
in EN, ES and EN+ES, 7 click paths from the homepage, and a keyboard pass. It checks role doors, the login bar, the
main nav, new axe serious/critical issues, 390px overflow, teacher path length and keyboard reach.

The method depended on the branch's state:

- **Uncommitted worktrees** were served read-only from the worktree itself (`--root /Users/joelneft/wt-…`).
- **Committed, unshipped branches** were test-merged into current origin/main (`9edc204cca`) in a throwaway
  worktree, since that is the tree a ship would actually produce. An earlier attempt that replayed commits with
  `cherry-pick -X theirs` was thrown out: it reverted later main fixes and blamed the branch for them.
- **Already-shipped branches** (`git cherry` all `-`, or squashed onto main under another SHA) are part of the
  baseline and were not run again.

Per-tree logs, `sweep.json` and screenshots for every page state are kept locally under
`reports/lp-core-design-review/<name>/`. They are not committed (25 MB).

## Summary

| Branch / worktree                                                                                         | State                                                                  | Gate                            | Severity                                            |
| --------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | ------------------------------- | --------------------------------------------------- |
| origin/main `9edc204cca` (includes engage shell, world map, Quick Builder, Class Quests behind flags)     | shipped                                                                | **PASS**                        | none                                                |
| `wt-lp-bridge-city` (feat/lp-bridge-city + uncommitted)                                                   | uncommitted                                                            | **PASS**                        | low (notes)                                         |
| `wt-lp-engage-builder`                                                                                    | uncommitted                                                            | **PASS**                        | none                                                |
| `wt-lp-engage-live`                                                                                       | uncommitted                                                            | **PASS**                        | low (notes)                                         |
| `wt-lp-engage-map`                                                                                        | uncommitted                                                            | **PASS**                        | none                                                |
| `wt-lp-alive-stage`                                                                                       | uncommitted                                                            | **PASS**                        | none                                                |
| `wt-lp-transform-20261216` (feat/lp-transform-20261216, all work uncommitted)                             | uncommitted                                                            | **PASS**                        | medium: needs Joel (route answers change)           |
| claude/lp-nav-friendly-20261216-e7d2c4 merged into main                                                   | committed, mostly shipped                                              | **PASS**                        | none (`sw.js` conflict)                             |
| feat/lp-premium-gold-20261216 (superset of gold-a..d) merged into main                                    | committed, partly shipped                                              | **PASS**                        | none                                                |
| feat/lp-family-fun-20261216                                                                               | shipped as `708b9720ab`                                                | in baseline                     | none; the branch no longer merges (generated pages) |
| feat/lp-live-engagement-20261216, ship/lp-engage-1/2                                                      | shipped as `89ceaa8419` / `9edc204cca`                                 | in baseline via main run        | none                                                |
| ship/lp-gold-d, lab-reading-two-column, teacher-findability, accounts-c, signin-runtime, fix/lp-red-gates | shipped                                                                | in baseline                     | none                                                |
| `wt-lp-readable-20261216` (feat/lp-readable-20261216, 888 dirty files)                                    | uncommitted, **51 commits behind main**                                | **FAIL, 120 findings**          | **high if landed as files**                         |
| `wt-student-nav-20261216` (feat/student-nav-20261216)                                                     | uncommitted, 49 behind; its changes are already on main except 2 files | FAIL, 120 findings (stale base) | low: the leftover conflicts with main               |

## Findings

### HIGH: `wt-lp-readable-20261216` would revert the shipped login bar, nav and teacher paths if its files land

The worktree is 51 commits behind origin/main and has 888 modified files, mostly regenerated `access-teacher/**/*.css`,
`bcpss-teachers/**/*.css|html`, `lp/connect/index.html`, `access-practice-lab/index.html`, `src/main.js` and `sw.js`.
Served as-is, the gate reports 120 findings. Every one of them is a feature shipped to main after the branch's base:

- `login-bar` (72): the student and teacher login links are not on the first screen of any page in any language
  (the account bar from ship/lp-accounts-c is missing).
- `main-nav`: "ESOL" and "Classroom" are gone from the header on home, Lesson Builder and Whole-Class Studio at both widths.
- `page-load`: `/connect/classroom/` returns 404 at every width and language.
- `teacher-path`: `teacher-sign-in` stops at step 1 (`.tlp-bar a[href^="/connect/classroom"]` not on `/`), and
  `teacher-bcpss-teach` stops at step 4 (`button[data-unit-id]` not on `/bcpss-teachers`).
- `keyboard`: Tab never reaches the login bar within 80 presses on the homepage.

Screenshot: `docs/language-page/core-design-review/readable-home-desktop-en.jpg` (no login bar, no ESOL/Classroom),
next to the baseline `docs/language-page/core-design-baseline/home-desktop-en.jpg`.

Applying its uncommitted diff onto current main with `git apply -3` gives **462 conflicting files**. The branch
needs a rebase onto main and regenerated output before anyone judges its own changes. Committing it on the old base
and shipping whole files (rather than a rebased, cherry-picked diff) would remove the login bar, two nav items,
the Connect classroom page and the BCPSS unit cards from production. Severity: high, but only if it lands as-is.

### MEDIUM, needs Joel: `wt-lp-transform-20261216` changes what two existing URLs answer

The gate passes; the homepage, nav, login bar and teacher paths are untouched. Two points still need a decision:

- `access-practice-lab/src/main.js`: `talk-worlds` now loads `./talk-city/view.js` instead of
  `shared/award/views/talk-worlds.js` (deleted), and `word-hunt` now loads `./word-hunt/view.js` instead of the
  supporting suite. The URLs stay the same but answer a different experience. Per the repo rule ("Never change what
  an existing URL ANSWERS without asking Joel first"), Joel should agree to this before it ships. Saved state under
  the old views should be checked too.
- `functions/access-practice-lab/[[path]].js`: `/access-practice-lab/word-hunt` is served with
  `Permissions-Policy` camera=(self) via `withCameraSelf`, scoped by `WORD_HUNT` to that route only; `.tflite` is
  added to the static extension list. The scope is narrow. It adds `access-practice-lab/vendor/mediapipe/` (a new
  vendored third-party runtime), which needs a provenance and licence check. `_headers` itself was not edited at
  review time.

Re-run the gate once it is committed: `npm run validate:lp-core-design -- --root /Users/joelneft/wt-lp-transform-20261216`.

### LOW: `wt-lp-engage-live` adds a short URL and a host prefix

`functions/_lib/language-page.js`: adds `/api/live/` to `LAB_PREFIXES` and `"/live": "live-join"` to
`STUDENT_SHORT`. `/live` is a new address and nothing answered it before, so this is not a route change. It is a
new student-facing short URL, so `npm run validate:route-contract` should run with it. The gate passes.

### LOW: `wt-lp-bridge-city` mounts a card on the homepage

`access-practice-lab/src/views/home.js` `mount()`: when the route has a grade, it dynamically imports
`../bridge-city/path-card.js` and inserts a card before `#lphFront`. `src/main.js` routes `/path/<k-1|2-3|4-5|6-8>`
to a new `city-path` view; bare `/path` still answers My Language Path. The gate passes because the baseline
homepage has no grade. The card only appears once a grade is chosen, so a graded homepage run (`?grades=3-5`) is
worth checking before ship to confirm the role doors stay on the first screen.

### LOW: `wt-student-nav-20261216` has nothing left that applies cleanly

Its nav rework (`src/nav.js` student mode, removal of `studentHeader()` in `src/shell.js`) is already on main.
Applied onto main, only `src/views/packs.js` (image alt text) and `student-chrome.css` (360px top-place spacing)
still differ, and both conflict with newer main edits. The 120 findings on the stale tree are the same
stale-base set as in readable. Note: the gate exercises the signed-out shell, not student mode
(`body[data-lab-student]`), so student-mode header changes are outside its coverage.

### Branches that pass with no finding

- **engage-builder, engage-map, alive-stage**: no core-surface files touched beyond lazy-loaded views; PASS.
- **nav-friendly** merged into main: only `access-practice-lab/sw.js` conflicted (cache hash list; main's side
  kept); PASS. Its Back control and 44px trail links are already on main.
- **premium-gold** merged into main: merges cleanly; changes are confined to `lp/strategies/**` (teacher
  workspace) and `docs/lp-premium/RUBRIC.md`; PASS.

## Coverage limits

- Features behind pilot flags (`engage_feedback`, `engage_interactions`, `world_map`, Quick Builder, Class Quests)
  are off by default, so the gate sees the default experience. A flag flip is a design change that should be
  re-judged with the flag on.
- Signed-in and student-mode shells are not swept. The gate's paths start signed out.
- Colour, typography and copy are deliberately not pinned. The gate catches structural, accessibility and
  reachability regressions, not taste.
