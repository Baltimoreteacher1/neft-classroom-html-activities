# Part 2 — Phase 0: what already exists

Repo: `neft-classroom-html-activities`, worktree `wt-lp-language-upgrade-part2-20261201`,
branch `feat/lp-language-labs-part2-20261201` (cut fresh off `origin/main`). Investigation only —
no feature code written.

## Headline findings (read these first)

1. **A general Review Queue already exists and is production-grade.** `bcpss-teachers/studio/views/review/`
   (`queue.js`, `detail.js`, `badges.js`, `diff.js`, `gate.js`, `api.js`) + backend
   `functions/api/review/` (`block/[id].js`, `decide.js`, `queue.js`, `bulk.js`, `bulk/sample.js`,
   `summary.js`, `verify.js`, `releases/*`, `log.csv.js`, `log.json.js`). It already has: a queue view,
   a per-block detail view with side-by-side diff against the last approved version, a decision form
   (Mark in review / Approve / Needs changes / Retire) that requires a named reviewer + role + date,
   per-dimension state (`pedagogy`, `language_qa`, `accessibility`, `bias_sensitivity`,
   `math_science_accuracy`, `translation` per language), full history, bulk sampling, and CSV/JSON
   export logs. `shared/bcpss-provenance.js` documents the invariant in its own header comment:
   _"Nothing here ever marks content 'reviewed': that state comes only from lessons[].review set by a
   person."_ Gates already enforce this: `tools/review-logic.test.mjs` has a negative control
   ("draft -> reviewed skips review") that must be refused; `tools/language-page/gates-misc.mjs` seeds a
   unit that lies about being reviewed and asserts the gate catches it; `tools/review-ui.test.mjs`
   asserts "a decision request must never carry a hash, date or non-human actor."
   **Feature 1 (Review Queue) should extend this system with a vocabulary-specific check set
   (definition / example / cognate-or-false-friend / picture) as a new dimension or a vocab-scoped
   block type, not a new reviewer UI from scratch.** The "exported as JSON/CSV that becomes a reviewed
   commit" requirement in the brief is already how `log.csv.js`/`log.json.js` behave.
2. **Offline Unit Pack (Feature 18) already exists**, close to spec: `bcpss-teachers/offline-mode.js`
   — "BCPSS Teacher Studio — Offline Unit Pinning & Low-Bandwidth Helpers. Same-origin only: pins a
   unit's JSON + shell assets via `/bcpss-teachers/sw.js` so teachers can open a pinned unit with the
   network disabled. Never writes to server or sends data off-device." Treat this as extend-and-verify
   (does it also pin recordings/saved work per the new features below?), not build-new.
3. **`dinner_table_prompts` (Feature 2) has no writer anywhere in the codebase.** `rg` across `db/`,
   `functions/`, `scripts/`, `tools/` finds exactly three hits, all readers:
   `functions/_lib/bcpss/db.js:193` (`maybeParseJson(row.dinner_table_prompts ?? null)`, i.e. reads a
   D1 column that nothing ever sets), `db.js:212` (a generic templated fallback used only inside
   `buildDerivedFamilyCard()`, which fires when there is no real DB row at all — a one-line EN/ES/AR/HT
   line, not unit-specific), and `functions/_lib/bcpss/unit-packet.js:217` (reads `familyCard
?.dinner_table_prompts || {}`). Every one of the 162 `db/seeds/bcpss/v2/family/<unit>.mjs` files
   already has a hand-authored, bilingual `talk[]` array (5 conversational prompts/unit, e.g. for
   g6-math-u1: "What shape did you work with today? Show me with your hands." / es). **This is not a
   from-scratch authoring job: the real gap is a seed-import step that was never written to copy/derive
   `dinner_table_prompts` from each unit's existing `family.talk[]`.** I could not get an exact live
   null-count (no local D1 sqlite under `.wrangler/`, so this needs either a live API sweep or
   `wrangler d1 execute` against the real DB) — but given zero writers exist for any unit, it is very
   likely null for all or nearly all 162, consistent with Joel's observation on g6-math-u1.
4. **Vocabulary "Draft: not yet reviewed" count is already documented in-repo, exactly**:
   `bcpss-teachers/vocab-studio.js:4` — _"reviewed (159 of 162 units are draft_standards_based), so
   nothing here is labelled 'verified'."_ That is the number to use; I did not need to re-derive it.
   Note the literal string `draft_standards_based` does not appear in any `db/seeds/bcpss/v2/units/*.mjs`
   file (checked all 162) — that classification is computed/stored elsewhere (likely a DB column or a
   build-time import flag), not read directly off these seed files. Whoever builds Feature 1 should
   confirm against the live `/api/review/queue` response rather than re-deriving it from seeds.
5. **Evidence-code infrastructure already exists, but it's the ACCESS/WIDA practice system, not the
   language-studio companion activities.** `bcpss-teachers/studio/core/evidence.js` (encode/decode,
   `scrub()` to strip anything identifying, `LPE1.<base64>` codes, `addClassEvidence`/`classEvidence`,
   capped at 400 per class) + `bcpss-teachers/studio/views/evidence.js` and
   `.../studio/views/wida/evidence.js` + `classes.js` (paste-codes UI, domain-level signals: "More
   language support likely needed" / "Steady" / "Ready to try fewer supports", a `MIN_ATTEMPTS`
   threshold before showing a pattern). This is a mature, already-proven, anonymous, device-local,
   paste-to-share pipeline — exactly the shape Part 1's "Language Snapshot" (feature 8) and this
   spec's Feature 6 "Flexible Groups" need. **It is wired to the ACCESS Practice Lab studio kinds, not
   to the `bcpss-teachers/companion/` or `bcpss-teachers/language-studio/` activities** (Box Detectives,
   listening items, mentor-sentence work). Confirms the dependency called out below.

## Dependency: Feature 6 (Flexible Groups) ⟶ Part 1 Feature 8 (Language Snapshot)

Confirmed hard dependency, but softer than "build from zero": the generic evidence-code engine
(`studio/core/evidence.js`) already exists and is reusable almost as-is. What's missing is a
companion-activity-side producer that `recordAttempt()`s with tags for "language function produced"
and "listening rung reached" — i.e., Part 1 Feature 8 needs to call into this _existing_ evidence
pipe (or a sibling of it scoped to `companion/`), after which Feature 6 can read the same
`classEvidence()` bucket and groups become a read-only aggregation over it. **Recommend: Part 1
Feature 8 and Part 2 Feature 6 should literally share the one evidence module, not grow two parallel
ones.** No string match for "evidence code" or "Language Snapshot" anywhere under
`bcpss-teachers/companion/` or `bcpss-teachers/language-studio/` — confirmed not built there yet.

## Human-only review-state invariant — exact location

`shared/bcpss-provenance.js`: `provenanceOf(set)` / `lessonProvenance(lesson)` / `effectiveBadge()`.
State lives on `lessons[].review.{pedagogy,language_qa}` (static, seed-authored) and is overlaid by
the live `/api/review` log (`effectiveBadge`: "a live 'draft' keeps the more specific static
'draft'/'authored' wording... a static 'reviewed' with a live state that disagrees is not shown as
reviewed: the log, not the seed, is the record of a review"). The only writer of a `"reviewed"`
transition anywhere in the repo is `functions/api/review/decide.js`, gated by `reviewerPayload()`
(name + role required) in `bcpss-teachers/studio/views/review/gate.js`. Any new Review Queue work
(Feature 1) must write through this same `decide.js` endpoint — do not add a second, parallel
"set reviewed" path for vocabulary.

## Per-feature existing/missing/extend-or-new

**Wave A**

1. **Review Queue** — Exists generically (see finding 1). Extend: add a vocab-term dimension/check
   set to the existing block/review model; reuse queue/detail UI and `decide.js`. Not new.
2. **Dinner-Table Prompts** — Data (`family.talk[]`) exists per unit; the DB column + seed-import
   writer does not (finding 3). Extend the family seed-import pipeline; the "author 3 prompts" step
   is largely "select/reshape 3 of the existing 5 `talk[]` entries," not fresh authoring, pending a
   format check (home-language-first framing, 2-minute answerable) against each unit's current text.
3. **Sub Plan Mode** — One weak keyword hit ("sub plan" in 1 file) — not confirmed built. Treat as
   new; reuses `companion/day-plan.js`, `companion-print.js` and the existing lesson-companion/minute
   data (`lesson_arc`) as inputs rather than inventing new per-minute data.
4. **Anchor Chart Builder** — "anchor chart" hits in 9 files — worth a closer look before building
   (likely partial existing print/poster generation under `studio/print/`), but not confirmed as this
   specific feature. Flag as needs-verification, lean extend.
5. **Exit Ticket Sorter, extended** — "exit ticket" is extremely well established (80 files:
   `creation-studio.js`, `companion/reteach.js`, `companion/work-check.js`,
   `companion/companion-print.js`, etc.). The existing "Sort exit tickets" view is real and central;
   this is a genuine extension, not new, but needs the specific by-error-type sort (missing unit /
   missing reason / wrong connector) added on top, and a reteach-plan print layer — check
   `companion/reteach.js` first, since the name strongly suggests it may already do part of this.
6. **Flexible Groups** — Not found under `companion/`/`language-studio/`; depends on Feature 8's
   evidence producer (see dependency section). New feature, but should sit directly on top of the
   existing `studio/core/evidence.js` primitives rather than a new storage model.

**Wave B** 7. **Unit Check and Reason Radar** — Not found as a standalone deterministic writing-coach module;
`bcpss-teachers/writing-lab/` exists (Writing Lab) and is the natural host. New logic, but the
inputs it needs (`common_language_misconception`, a redirect/teacher_redirect string) already exist
in the unit connections data per Part 1's findings — confirm the exact field name for
"teacher_redirect" in Phase 1 of Part 1's audit, since the brief's field name may not exactly match
the API's. 8. **Mentor Sentence Lab** — `mentor_sentence_unpacking` data exists (confirmed directly in
`db/seeds/bcpss/v2/units/g6-math-u1.mjs`: a full `mentor.{text,gist,chunks:[{text,role,tone,ask}]}`
structure, already role/tone-tagged per chunk — this is richer than the brief assumed and maps
almost directly onto "tap to color-code the parts"). New UI, but the data model already does most
of the hard categorization work; this should be a thin interactive wrapper over `mentor.chunks`. 9. **Sentence Gym** — No matches for "Sentence Gym." New; unit `connectors` array already exists
(confirmed: `["because","so","since","if … then","therefore","although"]` on g6-math-u1) as the
raw material. 10. **KLU Skeletons** — No matches for "KLU Skeleton." New; `wida_klu`/`syntax_pattern` fields are
the stated source per Part 1's API shape — confirm they're present per-unit before building. 11. **Retell Ladder** — "Retell" appears in 33 files across the repo — likely existing reading-retell
activities elsewhere (not scoped to listening items specifically). **Needs a direct look before
building** — do not assume new; could overlap with an existing retell engine. Flagged, not
resolved, in this pass. 12. **Word Parts Builder** — `vocab-word-parts.js` already exists at the top level of
`bcpss-teachers/`, and the vocab schema already carries a `family` array (word family, e.g.
`["decomposition","compose"]` on "decompose") — word-parts data itself (de- + compose style
morpheme split) was not confirmed present in the sampled unit; check schema for a dedicated
word-parts field before assuming it needs new authoring. Likely a mix of extend (UI) + possible
new authored field (parts), gated by Review Queue per the brief's own constraint. 13. **Close Call Words** — "Close Call" hits in 1 file only (weak/likely incidental) — new feature.
Must ship nothing until Review Queue approval per the brief's explicit instruction — ties directly
to Feature 1's extended checklist. 14. **Describe the Diagram / Number Shuffle** — `studio/data/activities/`, `studio/print/`, and
`studio/engines/` already hold SVG-generating, seeded, print-paired activity infrastructure
(confirmed structurally; not yet confirmed to include a second independent answer-checker for
nets/boxes/number lines specifically). New generator logic likely required for the independent
"recompute and reject on disagreement" check described in the brief, but it slots into an existing
engine pattern rather than a new pipeline from zero — `tools/studio-gen.test.mjs` /
`tools/studio-act.test.mjs` already run exactly this kind of "300 seeds × 4 levels, independent
check() that must agree with the key and must reject a corrupted key" pattern elsewhere in the repo
(per this repo's root `CLAUDE.md`), so Feature 14's 10,000-variant property test should follow that
existing pattern, not invent a new one.

**Wave C** 15. **Language Goals and Portfolio** — `studio.can_do.{content,language}` already exists per unit
(confirmed on g6-math-u1) and is already used for certificates in some studio kinds
(`studio-kinds/mission_escape.js`, `exit_check.js` both reference `can_do`/`certificate.can_do`).
"portfolio" also hits in 8 files already. Likely substantial reusable scaffolding — extend rather
than build fresh; needs a closer read of those 8 portfolio hits in Phase 1/2, not done here. 16. **Case File** — Only a loose, likely-coincidental match ("central-idea-detective" filename) — not
an existing case-file wrapper. New. 17. **ACCESS Bridge** — The WIDA evidence/domain-signal system under `studio/views/wida/` (finding 5)
is effectively this bridge's backend already (per-activity domain tagging, signal computation,
the existing "not an official WIDA test" disclaimer pattern should already exist somewhere near
it — confirm in Phase 1/2). Likely mostly a linking/UI task against data that already flows,
not a new scoring or practice-type system. 18. **Offline Unit Pack** — Already built (finding 2). Verify-and-extend: confirm it also covers
audio recordings and saved student work for the newer features in this spec, since
`offline-mode.js`'s stated scope is "unit's JSON + shell assets," which may not yet include
per-activity local recordings.

## Not done in this pass (flag honestly)

- No exact live/DB count for `dinner_table_prompts` nulls — needs a live API sweep or `wrangler d1
execute` against the real database; no local D1 sqlite file is present in this worktree to query
  offline.
- Retell (11), Word Parts (12), Portfolio (15) existing-file hits were located but not read in depth;
  flagged as "needs a closer look," not resolved, to stay inside Phase 0 scope and time budget.
- Did not inspect the Family & Evidence tab's rendered output (Joel's own open question from the
  Part 1 brief) — out of this fork's assigned scope.
