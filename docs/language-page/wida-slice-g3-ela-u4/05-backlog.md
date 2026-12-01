# Phase 4: ranked backlog (12), unverifiable list, licensed-material flags

Ranked by risk to students first, then by evidence strength. "Verifier" is who or what outside Claude confirms the item is done.

| # | Problem | Evidence | Proposed change | Acceptance test | Outside verifier |
| --- | --- | --- | --- | --- | --- |
| 1 | `/wida-access/` is public and ungated, with 347 row-level score rows (Row ID, grade, school, years in program, prior, current) for one named school; the page says "All rows anonymized" | Playwright on live, 2026-12-01: 4 tables, 348 `tr` in the largest, headers read; no row read | **Decision recorded 2026-12-01 (Joel: "you decide"): not changed in this deploy.** The table is embedded in the committed file `wida-access/index.html` of a **public GitHub repository**, so gating the page would not remove the exposure; and `/wida-access/` sits outside the frozen teacher-gate (`functions/_lib/teacher-surface.js`, pinned by `validate:auth-contract`), so a gate means an auth-contract change and a route-contract change that deserve their own reviewed deploy. Next steps, in order: (1) whoever owns the data confirms whether the rows are de-identified; (2) if not, take the data out of the file and the page, and decide on history cleanup of the public repo; (3) then gate or aggregate the page | An anonymous request returns no row-level table | District or school data-privacy lead confirms de-identification is adequate for a small school |
| 2 | Horizontal scroll at 375 px on `/practice/grades-2-3/writing/how-a-seed-grows/` | Playwright: `scrollWidth` 1,137; `LI.q-card` right edge 1,137 | Constrain the question card width in its stylesheet | `scrollWidth ≤ innerWidth` at 320 and 375 px on the three grade bands' writing pages | Playwright number, then one real phone |
| 3 | Language buttons break Label in Name: visible "EN / ES / EN+ES", accessible name "English" etc. | Lighthouse 13.6.0 `label-content-name-mismatch`, lab home | Make each `aria-label` begin with the visible text, or drop the `aria-label` | Lighthouse audit passes; axe stays at 0 | A VoiceOver user confirms the spoken name |
| 4 | Alignment labels have one rater and no agreement figure | `crosswalk.json`: 16 items, one rater | A colleague fills `rater-2-blind.csv`; run `agreement.mjs`; resolve disagreements with a WIDA-trained reader | Kappa and percent agreement recorded for primary KLU and dimension. Proposed bar: 0.6 or higher, and disagreements resolved in writing. Until then no "WIDA-aligned" wording | Second rater plus a WIDA-trained reader |
| 5 | Language demand of the Wit & Wisdom anchor texts is unmeasured | Phase 2.1 covers only the repo's authored layer | Joel supplies the unit files; run `language-demand.py` on them; keep text in git-ignored `reports/` | Table for each anchor text comparable with the authored layer | Joel's licensed materials (source unit, lesson, page recorded per text) |
| 6 | Slice page blocks the main thread for 2,040 ms at 4x CPU; cause unattributed | Lighthouse: TBT 2,040 ms, bootup "Unattributable" 2,602 ms, 322 KiB | Profile with a trace; fix the biggest task; consider rendering less DOM up front | Proposed bar: Lighthouse TBT ≤ 600 ms at 4x CPU on three runs | Lighthouse numbers, then a real school Chromebook (Joel to name the model) |
| 7 | Spanish in the unit and in the prototype is unreviewed | `about/how-we-make-this` states it; `build-proto-data.mjs` Spanish lines are new | Native Spanish teacher reviews the prototype strings and the unit's Spanish | Reviewer's signed corrections applied; `reviewStatus.spanish` updated | Native Spanish reviewer |
| 8 | No evidence the cause/effect animation helps students | Prototype exists; no study | Think-aloud sessions across levels with the 2D chain (plan in `06-student-test-plan.md`) | Per-session notes: can the student say a because-sentence after the steps? Proposed bar: majority of students at levels 2 to 4 produce a cause clause with support | Student think-alouds |
| 9 | 3D scene adds a second context the unit does not use | Phase 3 coherence concern; no comparison data | Compare 2D alone against 2D plus 3D in the same sessions | Keep 3D only if students produce at least as many correct cause sentences and say the scene helped | Student think-alouds |
| 10 | "Explain" at Grade 3 ELA is not an ELD-LA expectation; labels may overclaim | Framework p. 27 (Explain "Present" in ELD-LA at 2–3); card `d1a115df…` | Label Explain items cross-standard (ELD-SI.K-3.Explain) wherever the site shows a standard; add Narrate and Inform labels where they fit | Tag-coverage test still passes; a WIDA-trained reader accepts the labels | WIDA-trained reader |
| 11 | Studio records lack the BCPSS source document, edition, year and lesson locator; 12 lesson companions are unmapped | `bcpss-curriculum-coverage-2026-11-30.md`: missing for all records | Joel supplies the map; record a locator per unit and lesson (teacher-only) | Locator present for the slice's 12 lessons; coverage doc regenerated | Joel against the licensed scope and sequence |
| 12 | Docs drift: ledger says 933 activities (live index 980); `/method` cited at a path that 404s | Crawl and `content/index.json` | Regenerate the count in the ledger; point the doc at `/about/how-we-make-this/` | The docs-truth test (`tools/language-page-docs-truth.test.mjs`) covers both | That test, in CI |

## Unverifiable by anyone outside Claude (no verifier available yet)

- Whether the 3D scene or the 2D chain would pass Mayer-style principles for these students: those principles come from published research on other populations; this site has no data.
- Predictive value of the dashboard's "likely real?" and "needed growth to target" tables: no validation data in the repository, and no outside reviewer named.
- Fidelity of "inspired by ACCESS" item types: public documents do not show an Explain item and the sample items are restricted from AI tools. A person with access must compare.
- Maryland Grade 3 standard text: the copy used is a county copy; MSDE's page returned 403 to a bot. A person must read the MSDE page.
- The Teacher Hub tab panels: five of six tabs showed identical text under my probe; a person must click through.

## Licensed BCPSS material in this change

Nothing in this change quotes or adapts licensed Wit & Wisdom, Reveal Math, SABES or IQWST text. The mentor sentence used by the prototypes is original text in `db/seeds/bcpss/v2/units/g3-ela-u4.mjs`. Items that **would** use licensed material, for Joel's review before anything ships:

| Item | Source location to record | Output |
| --- | --- | --- |
| 5 (anchor-text analysis) | Unit, lesson, page of each text (to be supplied) | Teacher-only |
| 11 (lesson locators) | Scope and sequence page per lesson | Teacher-only |
| Any student-facing task adapted from an anchor text | Unit, lesson, page | **Public-facing: needs Joel's review first** |
