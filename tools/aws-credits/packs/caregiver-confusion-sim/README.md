# caregiver-confusion-sim

**What.** For each of the 167 family homework pages (`data/family-homework-notes/<page>.json`, the text a family reads) a model plays a caregiver with no math background, twice: an English-reading caregiver who reads only the English, and a Spanish-reading caregiver who reads only the Spanish and may know different math vocabulary. Each persona reads the page top to bottom and lists jargon, assumed knowledge, unclear steps and missing information, quotes the exact words that cause each problem, says where it would give up, rates readiness 1 to 5 and names the three changes that would help most.

**Why.** Many caregivers have no math background. `validate:family-readability` measures reading grade; it cannot tell that "double number line" means nothing to someone who never used one. This finds those places page by page.

**Inputs.** The authored family sidecars only (authored curriculum text; answer flags and internal comments are removed). 334 runs (167 pages since 2026-12-08; the cost line below is the 166-page dry run).

**Cost** (dry run 2026-12-02, Claude Sonnet 4.6 batch): 332 records, 1 job, about 0.75M input and 0.30M output tokens, estimate about $3.70, approved at about $4.82 with the 1.3x margin.

**Run (once Bedrock access exists).**

```sh
node tools/aws-credits/spend-guard.mjs set-cap W10 6      # once, after Joel approves
node tools/aws-credits/bedrock-batch.mjs caregiver-confusion-sim --dry-run
node tools/aws-credits/bedrock-batch.mjs caregiver-confusion-sim
```

**Output** (`reports/aws-bedrock/caregiver-confusion-sim/`, git-ignored): `caregiver-fix-list.csv` (one row per issue, ranked), `caregiver-page-summary.csv` (one row per page: readiness for each language, counts, the persona's top fixes), `jargon-by-term.csv` (terms flagged on several pages, so one glossary fix covers many), `caregiver-sim-all.jsonl`, `summary.json`.

**How a person uses it.** Start with `jargon-by-term.csv`: a term flagged on many pages is one edit in `data/family-glossary.json` or a shared phrase. Then work down `caregiver-page-summary.csv` from rank 1 and open the page's rows in the fix list. A quote the model cited that is not on the page is marked `quote_verified = no` and ranked lower; treat it as a hint only. The two personas are simulations, not real caregivers: they point at likely trouble, they do not replace asking a family. Suggested fixes are drafts. Edit the sidecar, never a generated page, and keep Spanish labeled needs-review (no native review is claimed).

**Tests.** `node --test tools/aws-credits/packs/caregiver-confusion-sim/` runs offline against the real sidecars with a mocked Bedrock.
