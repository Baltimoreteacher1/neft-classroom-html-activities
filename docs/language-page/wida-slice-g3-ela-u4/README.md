# WIDA slice: Grade 3 ELA, Unit 4 "Artists Make Art" (Wit & Wisdom), Key Language Use: Explain

Built 2026-12-01 on branch `feat/lp-wida-slice-20261201`, cut from `origin/main`. Joel left the slice blank. Rule used: count existing content per grade and unit and take the largest. The Studio holds 16 activities for Grade 3 Unit 4, tied for the most with the K and Grade 2 ELA units (see `docs/language-page/bcpss-curriculum-coverage-2026-11-30.md`). Tie-break: Grade 3 is the youngest cluster where this repo carries both `g35-*` ACCESS-style tests and a Studio unit built around one language function, here cause and effect (Explain).

| File | What it holds |
| --- | --- |
| `01-phase0-inventory.md` | What the live site claims and what a real browser shows |
| `02-phase1-sources.md` | Primary sources fetched, research-database triage, evidence cards |
| `03-phase2-audits.md` | Language demand, alignment crosswalk, WCAG and Lighthouse, claims audit |
| `04-phase3-visuals.md` | Visual inventory, stack choice, budgets, the two flag-gated prototypes |
| `05-backlog.md` | Ranked backlog (12), items nobody outside Claude can verify, licensed-material flags |
| `06-student-test-plan.md` | One-page plan for testing with real students next week |
| `07-award-scoring.md` | The site scored against two programs' published criteria |
| `crosswalk.json` / `.csv`, `rater-2-blind.csv` | First-rater labels and the blind second-rater sheet |
| `language-demand.json` / `.csv` | spaCy profile per activity |
| `sources-manifest.json`, `research-triage.md` | Source URLs, retrieval dates, hashes; queue triage |

Reproduce: `node tools/wida-slice/dump-unit-corpus.mjs`, then `python3 -I tools/wida-slice/language-demand.py reports/wida-slice/phase2/corpus.json docs/language-page/wida-slice-g3-ela-u4` (needs spaCy 3.8, `en_core_web_sm`, `wordfreq`, `textstat` in a venv), `node tools/wida-slice/build-crosswalk-sheets.mjs`, `node tools/wida-slice-prototype-e2e.mjs`.

## What was not done, and why

- **Licensed Wit & Wisdom text was not used.** It needs Joel's files or his own sign-in, and this repository is public (`Baltimoreteacher1/neft-classroom-html-activities`), so licensed text must not be committed. Every language-demand number below describes the repository's own authored layer only (mentor sentence, frames, activity text, writing models), not the anchor texts students read. The anchor texts are where most of the language demand sits, so the profile understates it.
- **No student data was read.** The public WIDA dashboard shows aggregate counts for one named school; I read its table headers, its aggregate constants and its script, and no generated row.
- **Nothing was pushed or deployed from this file's own work.** See the final report for the deploy decision.
