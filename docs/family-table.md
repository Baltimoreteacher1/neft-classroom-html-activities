# Math at the table (family homework pilot)

Pilot lessons: 3-3, 5-2, 6-review. A lesson gets the experience when `assets/family-table/lessons/<id>.json` exists.

| What | Where |
| --- | --- |
| Page markup added at build time | `scripts/lib/family-table.mjs` |
| App, four parts (Play, Prove, Solve, Send), styles | `assets/family-table/` |
| Words for one lesson (English and Spanish) | `assets/family-table/lessons/<id>.json` |
| The Singing Mural (art and music, language building) | `assets/family-table/mural*.mjs`, `mural.json` |
| Narration | `assets/family-table/audio/` |

## Change it

1. Edit the JSON or the modules.
2. Lines with `"say": 1` are read aloud. After changing one: `~/hf-lab/.venv/bin/python tools/family-table/build-audio.py`.
3. `node scripts/generate-homework-html.mjs --only 6-review,3-3,5-2`.
4. `node tools/family-table-journey.mjs` (needs a built `dist` served locally).

## Rules it keeps

- No names, accounts, microphone or uploads. Storage keys are listed in `docs/privacy/data-inventory.md`.
- No timers. A wrong answer gets a reason and another try, never the answer.
- If a script fails to load, the full lesson page shows as before.
- Spanish is a draft that a fluent reader has not checked.
