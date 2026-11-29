# Family Practice content fixes

Updated 2026-11-29 after the Unit 1–9 visual and content pass.

`node tools/validate-family-mission-content.mjs` now checks all 166 generated pages and reports zero open findings. The gate ratchet at `data/family-mission-content-baseline.json` is empty; Unit 10 is included in the report and is clean, although the curriculum gate treats it as out of scope.

## Resolved

- Percent lessons now resolve to percent visuals and language for standard 6.AT.4; pattern lessons at 5.OA.B.3 use the sequence model instead of generic fallback art.
- Added Spanish prompts and labels to the remaining flagged matching, sorting, and explanation items in Units 2, 5, and 6. The 6-14 fallback power-up now uses the authored Spanish lesson title.
- Added regression coverage for English/Spanish choice-feedback alignment when authored English notes are missing. The generator retains its English fallback from the item's hint or explanation.
- Regenerated the 166 lesson homework pages, the PFA compiled data, and the PFA server bundle from their sources.

## Validation limits

- `validate:family-spanish` passes and reports 129 lesson-owned term/format findings for review; these are informational and are not included in the family mission content baseline.
- The mission audit recomputed 251 answer keys with zero mismatches. It also reports 2,482 items that its exact arithmetic checker cannot verify, including open responses, matching, and sorting. Those are uncheckable rather than verified.
