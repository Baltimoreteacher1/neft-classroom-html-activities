# transfer-test-triage

**What.** A first pass of the activity transfer test from `docs/language-page/bcpss-review-protocol-and-maintenance-2026-11-30.md` over `bcpss-activity-specificity-review-queue-2026-11-30.csv`: 2,335 activities, 4,238 of the 4,242 relationship edges shown to the model (a cap of 10 lessons per activity drops 4). For each activity the model sees the full source payload and every linked lesson companion's objective, vocabulary, mentor sentence and lesson activities, and answers the protocol's question: could this activity move unchanged to a different lesson? It returns a disposition from the protocol's six values, eight rubric ratings, per-lesson fit (yes, partly, no) and quoted evidence.

**Why.** Reviewers have 2,335 rows with every rubric column `not_reviewed`. A first pass tells them where to look first and what the model could and could not support, so a person spends the time on the rows that matter.

**Never a human review.** Output rows carry `reviewer = ai_triage`, rubric cells `ai_triage_supported | ai_triage_concern | ai_triage_insufficient_evidence`, and `evidenceOrNotes` starting `[ai_triage, not human verified; <model>, <date>]`. The string `human_verified` is never written (a test checks). Every quote must appear, word for word after normalization, in the activity or lesson text the model was given; a disposition with no verifiable quote is downgraded to `insufficient_evidence`, and `lesson_specific_supported` also needs a verified quote of a lesson-dependent feature on a lesson that is actually linked. Link existence, shared terms and shared topic never count as alignment.

**Cost** (dry run 2026-12-02, Claude Sonnet 4.6 batch): 2,335 records, 1 job, about 5.0M input and 1.05M output tokens, estimate about $17, approved at about $22 with the 1.3x margin.

**Run (once Bedrock access exists).**

```sh
node tools/aws-credits/spend-guard.mjs set-cap W8 25      # once, after Joel approves
node tools/aws-credits/bedrock-batch.mjs transfer-test-triage --dry-run
node tools/aws-credits/bedrock-batch.mjs transfer-test-triage --limit 100   # pilot (100 is the Bedrock minimum)
node tools/aws-credits/bedrock-batch.mjs transfer-test-triage
```

**Output** (`reports/aws-bedrock/transfer-test-triage/`, git-ignored): `bcpss-activity-ai-triage-<date>.csv` (same 31 columns, same order, same row order as the queue), `ai-triage-edges.csv` (one row per activity-lesson edge), `summary.json`.

**How a person uses it.** Open the triage CSV next to the queue. Treat `disposition` and the ratings as a suggestion with a quote to check, not a decision. Sort by `disposition`: `inaccurate_or_broken` and `misaligned` first, then `needs_revision`, then `transferable_supplemental` (candidates to re-label as supplemental), then `insufficient_evidence`. When a reviewer completes the real transfer test they overwrite the row in the queue with their own name and date; the AI row is never copied over as a review. `ai-triage-edges.csv` shows which individual lessons an activity does not fit.

**Tests.** `node --test tools/aws-credits/packs/transfer-test-triage/` runs offline against the real queue and BCPSS data with a mocked Bedrock.
