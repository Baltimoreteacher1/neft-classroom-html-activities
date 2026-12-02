# Family Practice v2 — progress

Updated as each part lands. "Shipped" means deployed with `ALLOW_DEPLOY=1 npm run ship` and verified live.

| Phase | Item | Status |
| ----- | ---- | ------ |
| 0 | Audit (AUDIT.md, scripts, before screenshots) | **Done**, committed |
| 1 | Per-lesson glossary + build check (3-1 `agua mineral`/`agua con gas`, scoops → `cucharadas`) | **Done**; gate `validate:pfa-v2` |
| 1 | Bilingual accessible names on every math visual (Spanish mode no longer announces English) | **Done**; gate 13 now requires an EN + ES label |
| 1 | Language modes: English / Español / both stacked, remembered | **Done** |
| 1 | First-visit language choice on the family hub | **Done** |
| 1 | Content lint: quoted-category stems (ratchet 20 → 0 in Phase 3), food runs (0) | **Done** |
| 1 | Design tokens / component library | **Not started**: the existing `design-system.css` tokens are reused as is; no new component library yet |
| 1 | i18n structure for a third language | **Not started** |
| 2 | Family hub "This week" card from the pacing calendar, three actions, Another-lesson picker | **Done**; tested on mocked dates incl. Dec 2 (Unit 6 review) and Dec 7/8 (Unit 7 starts) |
| 2 | Visual unit path with ticks | Existing unit pages already have one; hub still shows the unit cards |
| 2 | Tonight's 10 minutes flow, guess-first reveal, coach panel, answer sheet | **Not started** |
| 3 | Everything (misconception tagging of all distractors, parametric banks, adaptive path, new task types, explain rubric, spiral review) | **Not started** |
| 4 | Share-with-family summary and "Ask me about" | **Not started** |
| 5 | Print page, offline service worker, hub weight | **Not started** |
| 6 | Teacher assign flow, misconception heatmap | **Not started** |
