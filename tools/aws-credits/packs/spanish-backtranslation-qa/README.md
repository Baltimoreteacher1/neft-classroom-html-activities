# spanish-backtranslation-qa

**What.** Every EN/ES string pair the site ships, checked in two model stages and a set of free local checks, then ranked into a reviewer worklist.

1. **Blind back-translation.** The model sees only the Spanish and writes it back in English, translating what it says rather than what it was meant to say.
2. **Judge.** A second pass sees the English, the Spanish and that blind back-translation, scores meaning drift from 0 (same) to 5 (unrelated), and flags register against the audience, terminology against `data/family-glossary.json`, and English left in the Spanish.
3. **Local checks (free).** The same detectors as `npm run validate:family-spanish` (`tools/lib/family-spanish.mjs`): usted, vos or vosotros, tu/te in an adult (ustedes) line, ustedes in a student (tu) line, "el entero" for the whole, `60 %`, doubled labels, English left in, Spanish identical to the English, and a glossary term whose required Spanish term is missing. They follow `docs/family-homework-v3/es-style-guide.md`.

**Inputs.** Public tracked JSON: sibling `{en, es}` objects (family sidecars, glossary, ACCESS content, fluency items), `foo`/`fooEs` pairs including arrays (lesson configs), English-keyed maps in Spanish files (`es-strings.json`, `data/homework-*-spanish.json`, `data/family-game-pairs-es.json`) and `data/spanish-review-queue.json`. Pairs are deduplicated by text and keep their sources. Labels under three English words are skipped. Privacy-pattern paths are never read. 123,072 distinct pairs today.

**Cost** (dry run 2026-12-02, Claude Haiku 4.5 batch, 10 pairs per record, both stages): 24,616 records in 2 jobs, about 19.5M input and 9.8M output tokens, estimate about $37.60, approved at about $48.85. To check the families' pages first (about a fifth of the cost): `--opt kinds=family-sidecar,family-data,lab-strings`. `--opt judge=sonnet-4-6` uses a stronger judge in stage 2.

**Run (once Bedrock access exists).**

```sh
node tools/aws-credits/spend-guard.mjs set-cap W9 50      # once, after Joel approves
node tools/aws-credits/bedrock-batch.mjs spanish-backtranslation-qa --dry-run --opt kinds=family-sidecar,family-data,lab-strings
node tools/aws-credits/bedrock-batch.mjs spanish-backtranslation-qa --limit 100 --opt kinds=family-sidecar   # pilot, 1,000 pairs
node tools/aws-credits/bedrock-batch.mjs spanish-backtranslation-qa
```

**Output** (`reports/aws-bedrock/spanish-backtranslation-qa/`, git-ignored): `spanish-review-worklist.csv` (ranked, top 5,000 by default, `--opt top=N` and `--opt min=N` adjust), `spanish-qa-all.jsonl`, `summary.json`.

**Worklist format, for the LP review queue.** Columns: `rank, priority, block_hint, dimension, lang, source_kind, audience, source_file, key_path, pair_hash, english, spanish, back_translation, drift_score, flags, ai_notes, origin, review_state`. `dimension` is `translation`, `lang` is `es`, `origin` is `ai_triage`, `review_state` is `unreviewed` for every row. `block_hint` is `family:<page>`, `lesson:<id>` or the source file; `pair_hash` changes when either language changes, so a stale row is detectable. The review workflow on `feat/lp-review-20261202` was still uncommitted when this was built, so these names follow the existing review vocabulary in `migrations/0022_content_review.sql` (`dimension` `translation`, `lang`, block ids) rather than a committed import format. Map `block_hint` to a block id when importing. The database refuses a non-human actor, so the importer must create queue items, never review decisions.

**How a person uses it.** A reviewer who reads Spanish works down the CSV. High `drift_score` rows are where the Spanish says something different from the English; read the back-translation to see what a reader would take from it. `flags` lists register, terminology and untranslated-English findings; rows from the local detectors are deterministic, rows marked `(model)` are the model's opinion. ACCESS practice pages keep some English words on purpose and are flagged softly. Nothing here is a native-speaker review and nothing marks Spanish as reviewed.

**Tests.** `node --test tools/aws-credits/packs/spanish-backtranslation-qa/` runs offline, including both stages end to end through the real CLI with a mocked Bedrock.
