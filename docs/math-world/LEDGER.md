# Grade 6 Math World: implementation ledger

Written 2026-12-22. It records what the brief asked for, what now exists, and what does not.
Lesson-by-lesson detail is in [INVENTORY.md](INVENTORY.md).

## What was added

| Route                                                                 | What it is                                                                                                                                                                                    |
| --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/curriculum/math-world/`                                             | 14 regions covering the 72 lessons of Units 2 to 9, in district teaching order. Map view and list view, region pages, a teacher path, a class board view and up to 3 "what next" suggestions. |
| `/curriculum/math-world/practice/?region=`                            | Mixed practice for one region with new numbers on request.                                                                                                                                    |
| `/curriculum/math-world/teacher-key/?unit=`                           | Answer key for the investigations. Password gated because the path contains "teacher".                                                                                                        |
| `/curriculum/almost-right-lab/investigate/`                           | 144 mistake investigations, 2 for each lesson in Units 2 to 9.                                                                                                                                |
| `/curriculum/almost-right-lab/investigate/print/?unit=` or `?lesson=` | Student sheets. One page per problem, two with Spanish on. No answers.                                                                                                                        |

No existing URL changes what it answers. The five Almost-Right missions, their addresses and their generator are untouched.
The "More creature labs, coming later" card on the lab index was replaced by the investigations card.

## Where things live

| Concern      | Files                                                                                                                                          |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Math content | `data/math-investigations/unit-N.json`, `assets/math-world/regions.mjs`, `assets/math-world/percent-gen.js`                                    |
| Published reference | `data/math-world/reference.json`, compiled by `scripts/generate-math-world-data.mjs` from two build-only files; a test fails when it is stale |
| Math rules   | `tools/lib/math-investigations-check.mjs` (exact rational checker), StudioGen (practice), `math-studio/core.mjs` (grading)                     |
| Drawing      | existing `assets/studio-viz*.js`                                                                                                               |
| Interaction  | existing `assets/math-studio/items.mjs` question cards, `assets/math-investigations/player.mjs`, `assets/math-world/world.mjs`, `practice.mjs` |
| Saved work   | `assets/math-investigations/store.mjs`, read-only summary in `assets/math-world/progress.mjs`                                                  |
| Suggestions  | `assets/math-world/recommend.mjs`                                                                                                              |

Saved work uses two new device-only keys, `ewl:math-investigations:v1` and `ewl:math-world:practice:v1:<region>`.
Progress is read from the keys Math Studio and Practice Studio already write; Math World never writes to them.
The new pages send no saved work anywhere.

## Suggestion rules

Evaluated in this order, at most 3, never the same lesson twice.

1. An investigation is started and not finished: continue it.
2. The same mix-up appeared 2 or more times: investigate it.
3. A lesson is mostly helped work and the lesson before it is not yet independent: open the earlier model.
4. A lesson is mostly helped work: open its model and examples.
5. A practice set is half done: keep going.
6. Independent work, not yet used in a new situation: try a transfer problem.
7. Independent work older than 7 days: short review.
8. Used in a new situation: challenge set.
9. Nothing saved: start at the first lesson.

Speed and time on task are never read. Nothing locks. "Helped" means solved with support or a shown answer.

## Counts against the brief's content targets

The brief called these production goals and asked for no padding.

| Target                       | Asked | Now                                                 | Note                                                                                                        |
| ---------------------------- | ----- | --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Lesson experiences           | 60    | 72                                                  | A station per lesson that gathers its existing tools plus the new investigations. They are not 72 new labs. |
| Misconception investigations | 150   | 144 new                                             | The 5 existing Almost-Right missions are separate.                                                          |
| Explanation tasks            | 100   | 144                                                 | One inside each investigation. Not graded.                                                                  |
| Transfer tasks               | 80    | 144                                                 | One inside each investigation.                                                                              |
| Visual examples              | 40    | 243 figures in the investigations, 14 region models | Drawn by the existing renderer.                                                                             |
| Practice templates           | 300   | 73                                                  | 68 existing generators plus 5 new percent generators. **Short of target.**                                  |

## The brief, section by section

| §      | Topic                  | Status                                                                                                                                                               |
| ------ | ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1      | Inventory              | Done: INVENTORY.md. Units 1 and 10 read only.                                                                                                                        |
| 2      | Architecture           | Done, built on the existing question cards and renderer. No framework added.                                                                                         |
| 3      | World map              | Done: 14 regions with goals, a setting, one model, stations, practice, explanation and transfer work, progress, list view.                                           |
| 4 to 9 | Six labs               | **Partial.** No new full labs were built. Each region has one new manipulative and links to the existing labs.                                                       |
| 10     | Practice engine        | **Partial.** Existing item types and checking reused. No new multiselect, table, plotting, labeling or ordering types.                                               |
| 11     | Almost Right expansion | Done for Units 2 to 9.                                                                                                                                               |
| 12     | Recommendations        | Done, rules above, tested in `tools/math-world.test.mjs`.                                                                                                            |
| 13     | Visual model library   | **Partial.** Existing renderer reused; no new input schemas.                                                                                                         |
| 14     | Content targets        | Table above.                                                                                                                                                         |
| 15     | ESOL, WIDA, writing    | English and Spanish, sentence frames and word banks. Frames do not fade. **Spanish has not been reviewed by a speaker.**                                             |
| 16     | Student journey        | Reload, two tabs, start over, damaged and blocked storage, newer data: covered. **No offline package** was added.                                                    |
| 17     | Teacher tools          | Teacher path links, board view, print, gated key. **No** station rotation builder, export or SCORM package for the new pages. Existing SCORM packages are unchanged. |
| 18     | Print                  | Student sheets and teacher key. On Letter paper all 144 problems print as 1 page each in English and 2 with Spanish, checked by PDF page count. |
| 19     | Design and access      | Repo palette, keyboard paths, 44px targets, no horizontal scroll at 390px. Automated axe checks only; no screen reader session.                                      |
| 20     | Math checks            | Every keyed answer is recomputed with exact fractions, and arithmetic written in prose is checked.                                                                   |
| 21     | Verification           | Recorded in the commit message and the handoff report.                                                                                                               |
| 22     | Milestones             | A, B, H to K and M done within the limits above. C to G are covered by investigations and region models, not by new labs. L: Units 2 to 9.                           |
| 23     | Done definition        | Not fully met: rows marked **Partial** or **No** above are the remaining work.                                                                                       |

## Known limits

- Investigation answers are in public files under `/data/`, because grading happens in the browser, as it does in Math Studio. Only the assembled key page is password gated.
- Words inside figures are English only.
- Standards per lesson are the repository's mapping and were not re-verified.
- `assets/studio-viz-geo.js` clips the default one-letter axis labels on coordinate planes on existing pages too. The new pages name their axes to avoid it; the shared renderer was not changed.
- Items the author was least sure of: 7-8-b (loose fit to its lesson), 7-1-b (its expected slip is only loosely tied to the mix-up), lesson 7-2 (no decimal item).

## Good next steps

1. A Spanish read-through of the investigations.
2. New item types (plotting, ordering, table) in the shared question cards, then more generators.
3. Fix the axis label clipping in the shared renderer and regenerate its consumers.
