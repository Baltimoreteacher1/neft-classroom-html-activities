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

- **Units 1 and 10.** Six labs still show labels as small as 5px on phones: Math Detectives, Neighborhood
  Makers, Pattern Studio, Invention Playground, My Math Next and Symmetry Safari. They were left exactly as
  they are; the same change applies to them when Joel says so.
- **Lumen Harbor.** The live export includes a comic redesign whose source is not on disk, and the
  origin remote returns 403. Do not run `tools/sync-lumen-harbor.mjs` from the current checkout: it
  would replace the redesign.

## Checks on this branch

- 18 of the 20 heavier gates passed. `npm test` hit the runner's 15-minute limit inside that run and was rerun alone.
- Seven unit test scripts and `validate:studio-linked-models-browser` (the 6-6 studio) fail the same way on the
  base commit `4a584b6377`: content-preservation, curriculum-source-ratchet, fluency-gated-imports,
  fluency-problem-types, lp/visualize, readable-type, tts/clip-index.
