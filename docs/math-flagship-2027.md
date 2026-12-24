# Math Flagship 2027 brief: status of branch `feat/math-flagship-2027` (2026-12-22)

Nothing here is pushed or deployed. Units 1 and 10 keep their earlier pictures.

## What this branch changes

- New pictures in five labs (Best Buy Boulevard, Decimal Design Shop, Delivery Dispatch, Scale and Sail,
  World Expedition): number-line jumps, shipment bar, unit-price tape, conversion tape. Code:
  `curriculum/learning-labs/shared/rate-pictures.mjs`. At 390px wide their smallest label is 12px.
- Phone layout in 40 labs: the picture takes the full width with the number fields under it (above it in
  Power Plant), so picture labels went from as small as 5px to at least 10.5px at 390px wide. The first
  control now sits a median 309px below the top of the picture, was 156px. This reverses the earlier
  choice to keep the fields beside the picture.
- Rounded results are written with `≈`; exact quotients no longer say they may be rounded.
- Answer checking reads commas only as thousands grouping, so `3,5` is no longer read as 35.
- A studio hint no longer reveals the answer: with `≈` equations, and in the data labs.
- The rate equation writes money to the cent (`$1.50`).
- Tests: `tools/learning-labs-pictures.test.mjs`, new cases in `tools/learning-labs.test.mjs`.

## The 20 phases

| Phase                           | Status on this branch                                                                                 |
| ------------------------------- | ----------------------------------------------------------------------------------------------------- |
| 1 Audit of 84 lessons           | Partly: lab models, story choices, printed arithmetic. No per-lesson matrix.                          |
| 2 Shared activity shell         | Not done here. Main has the lab and studio merge (184e771d3) from other work.                         |
| 3 Lumen Harbor                  | Partly: 26 of 40 story choices rewritten in `math-story-verse` (commit 632b246). Not live, see below. |
| 4 Novel engine                  | Not done                                                                                              |
| 5 Novel coverage                | Not done                                                                                              |
| 6 Learning Labs                 | Partly: five new pictures; phone labels in 40 labs |
| 7 Simulations                   | Not done                                                                                              |
| 8 Practice HTML                 | Not done                                                                                              |
| 9 Answer checking               | Partly: decimal comma                                                                                 |
| 10 Misconceptions               | Not done                                                                                              |
| 11 Math notebook                | Not done                                                                                              |
| 12 Pedagogy                     | Not done                                                                                              |
| 13 Adventure games              | Not done here                                                                                         |
| 14 Unit review                  | Not done                                                                                              |
| 15 Progress and recommendations | Not done                                                                                              |
| 16 Visual quality               | Partly: lab picture labels on phones |
| 17 Content and math auditor     | Partly: tests for `≈`, frame bounds and hint leaks in lab pictures                                    |
| 18 QA                           | Change-scoped gates on this branch only                                                               |
| 19 84-lesson quality matrix     | Not done                                                                                              |
| 20 Release report               | This file. No release.                                                                                |

## Open items

- **Units 1 and 10.** Released on 2026-12-23 at Joel's request ("continue and handle everything"): their six
  labs use the same phone layout as the other 40. On lab pages the floating Pocket Reference button now sits at
  the end of the page on phones, so it no longer covers picture labels.
- **Studio pages** that embed these lab models were not measured at phone width. The label sizes above are
  for the lab pages only.
- **Before any ship:** the branch merges into `main` without textual conflicts, but `main` also changed
  `best-buy-boulevard/content.json`. After merging, run the lab, practice studio, math studio and
  curriculum context generators, then `node scripts/inject-u4-lab-bench.mjs`, and rerun the lab checks.
- The fixes made after the independent review were not reviewed a second time.
- **Lumen Harbor.** The live export includes a comic redesign whose source is not on disk, and the
  origin remote returns 403. Do not run `tools/sync-lumen-harbor.mjs` from the current checkout: it
  would replace the redesign.

## Checks on this branch

- 18 of the 20 heavier gates passed in one run. The other two:
  - `npm test` hit that run's 15-minute limit. Run alone on `058a82c980`: 1631 of 1643 scripts passed, 10
    failed, 2 were skipped, and 1 opt-in test did not run. Two failures came from this branch (ten stale
    Unit 4 studio pages, and an expectation in `motion-decimals`); both are fixed and those two tests
    pass. The full suite was not rerun after that.
  - `validate:studio-linked-models-browser` fails on the 6-6 studio, and fails the same way on the base
    commit `4a584b6377`. With 6-6 left out, its other 292 checks pass.
- Seven unit test scripts fail identically on the base commit: content-preservation,
  curriculum-source-ratchet, fluency-gated-imports, fluency-problem-types, lp/visualize, readable-type,
  tts/clip-index.
- `math/fluency-lab/e8/games.browser.test.mjs` is flaky: it failed in the full run, passed alone on this
  branch and failed alone on the base commit.
- All 46 labs measured at 390px: no new overlaps or clipped labels in the 40 changed labs, and the six
  Unit 1 and 10 labs measure the same as the live site.

## Status on 2026-12-23, after the releases above

The table and notes above describe the first branch before it shipped. Since then, these are live: the lesson
path next step and My Progress view of saved work, story read-aloud on the Axiom City books, unit skill review
for Units 2 to 9, "possible mix-up" and small repair cases in Math Studio, 16 typed expression, equation and
inequality questions (Units 6 and 8), phone labels in all the labs, and two corrected Lumen Harbor statements.

Still not done (coverage counts from the 84-lesson matrix run on 2026-12-23):

- Labs: a linked second representation in 76 of 84 lessons (the other 8 are Unit 1 and 10 lessons, which need
  Joel's say-so) and a context bridge in 38 of 84. No Spanish lab
  body text and no read-aloud on labs.
- Units 1 and 10 (12 lessons): no Math Studio, Practice Studio or universe game.
- Unit review items tagged to the lesson: 54 of 84. Some older tags are stale.
- Stories: no per-scene art, no Spanish, no full screen, bookmarks or branching in the episode books. Lumen
  Harbor cannot be re-exported until the source has the live redesign.
- Misconception repair and typed answers are not in the labs or Practice Studios.
- No offline, screen-reader and touch test matrix or performance baseline for labs, studios and stories.
- Spanish written by agents has not had a human review.
