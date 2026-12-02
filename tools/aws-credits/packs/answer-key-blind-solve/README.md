# answer-key-blind-solve

**What.** For every keyed multiple-choice and numeric question in the public curriculum JSON, a strong model solves the question without the answer key, three times. Samples 2 and 3 show the choices in a different order, so a position habit cannot match the key by luck. The pack compares the model's answers with the authored key and writes a ranked sheet of disagreements, ambiguous stems, items with more than one correct choice, items with no correct choice, and items that need a figure or passage the model was not given.

**Why.** A wrong key marks a correct student answer wrong with no warning. `npm run validate:bank-answers` only recomputes stems that are pure arithmetic. This pack covers the word problems, the lesson configs (which key by `answer`, not `correctIndex`), the spiral-review bank, the family homework ladder and v3 sidecars, part-two practice, retrieval, the learning labs and the fluency guide.

**Inputs.** Tracked `*.json` outside `node_modules`, `dist`, `reports`, `audit` and any path matching the credits privacy rule (`roster|student-work|grades|submissions|private|backup|export`). Identical questions repeated across group1/group2/catch-up copies are asked once and keep every source. Explanations, hints and feedback are never sent: only the stem, the choices and any passage text next to it.

**Scale and cost** (dry run, 2026-12-02, Claude Sonnet 4.6 batch, us-east-2 regional prices in `prices.json`): 11,356 distinct items, 34,068 records in one job, about 8.1M input and 3.7M output tokens, estimate about $44, approved at about $57 with the 1.3x margin. `--model opus-5` is available and costs roughly 1.7x.

**Run (once Bedrock access exists).**

```sh
node tools/aws-credits/spend-guard.mjs set-cap W7 60        # once, after Joel approves
node tools/aws-credits/bedrock-batch.mjs answer-key-blind-solve --dry-run
node tools/aws-credits/bedrock-batch.mjs answer-key-blind-solve --limit 300   # pilot, 100 records is the Bedrock minimum
node tools/aws-credits/bedrock-batch.mjs answer-key-blind-solve               # full run
```

**Output** (`reports/aws-bedrock/answer-key-blind-solve/`, git-ignored): `answer-key-review.csv` (ranked), `answer-key-all.jsonl` (every verdict), `summary.json`.

**How a person uses it.** Work down the CSV from rank 1. `KEY_DISAGREE_UNANIMOUS` means all valid samples chose the same answer and it is not the authored key; check the key and the stem. `MULTIPLE_CORRECT` and `NO_CORRECT_CHOICE` usually mean a distractor needs editing. `AMBIGUOUS_SPLIT` means the samples disagreed with each other, which often points to an unclear stem. `NEEDS_CONTEXT` lists items that depend on a figure; these are not errors. Every row is `ai_flag_unreviewed`. The model can be wrong, so a person decides, then fixes the source file (never a generated copy) and re-runs the relevant gate. Nothing in this pack edits a key.

**Tests.** `node --test tools/aws-credits/packs/answer-key-blind-solve/` runs offline with a mocked Bedrock. One test runs the real `validate:bank-answers` gate and fails if this enumerator stops seeing every item the gate sees.
