# Part 2 — Spanish strings touched by Wave A Features 1–2

## Feature 1 — Review Queue (vocabulary checklist)

No new or changed Spanish strings. The four checklist labels
(`bcpss-teachers/studio/views/review/vocab-checklist.js`) and the "Include unreviewed vocabulary
anyway" print toggle (`bcpss-teachers/vocab-studio.js`) are teacher-facing reviewer-UI copy, English
only, matching the existing Review Queue's reviewer UI (`queue.js`, `detail.js`, `gate.js`), which is
also English-only. Nothing in this feature renders to students or families in Spanish.

## Feature 2 — Dinner-Table Prompts

No new or changed Spanish strings. `shared/bcpss/dinner-table-prompts.mjs` selects 3 of each unit's 5
already-authored `talk[]` prompts verbatim (`db/seeds/bcpss/v2/family/<unitId>.mjs`); it does not
translate, paraphrase, or generate any Spanish text. Those `es` strings were authored before this
change and are not new to this review sheet — a fluent reviewer who has already signed off on a
unit's Family Guide talk prompts does not need to re-review the same three sentences here.

**Gap, stated plainly (per the brief's "label the gap and carry on" rule):** the generic fallback's
`ar` / `fr_ht` lines (Arabic / Haitian Creole) in `functions/_lib/bcpss/db.js`'s
`buildDerivedFamilyCard` are left untouched by this feature, because the unit's `talk[]` seed has no
Arabic or Haitian Creole content to select from — inventing a translation would violate "never invent
vocabulary or standards." Those two languages' dinner-table line stays the pre-existing generic
template until someone authors real per-unit `ar`/`fr_ht` talk content.
