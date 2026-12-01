# WIDA Data Studio transformation: implementation ledger

Worktree `/Users/joelneft/wt-wida-studio-20261201`, branch `feat/wida-studio-transform-20261201` (cut from origin/main `6cd3fa4485`).
Route unchanged: `/access-teacher/predictive/`. All old `?tab=<id>` ids still open their view.

## Phase 1: inspection findings (2026-12-01)

| #   | Finding                                                                                                                                                                                                                                                                      | Evidence                                                           | Action                                                                                                                     |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| F1  | The studio already existed (72 modules, ~18k lines): import wizard (CSV/TSV/XLSX/PDF text), versioned scale/level rules, comparable-steps with SEM test, gated forecast engine (persistence, level-adjusted, shrunk-trend, ridge), reports, toolkit. Preserved, not rebuilt. | `docs/wida-data-studio-architecture.md`, `rules.js`, `forecast.js` | Extended additively                                                                                                        |
| F2  | Repo concordance was TR-2019-4 (anchors PL 2.0-4.5). WIDA's current PDF at the same URL is the **2026** table (PL 1.5-5.0, 8 anchors, grades 1-12, © 2026; page "Released November 2026").                                                                                   | PDF text read 2026-12-01                                           | Added `MODEL_ACCESS_TABLE_2026`; kept 2019 table for pre-2025-26 MODEL results; results from 2025-26 on use the 2026 table |
| F3  | WIDA standard-setting page (July 28-31, 2026): new cuts implemented spring 2027; **cut values not published**; 2025-26 scale = new baseline.                                                                                                                                 | wida.wisc.edu/standardsetting                                      | `cut-tables.js` holds no table; refuses to convert scale to level until a verified table is registered                     |
| F4  | The 2026 flyer's supporting report is "in preparation (2027)": sample, outcome definition and error are undocumented; it does not say which cut scores the predicted PLs use.                                                                                                | PDF footnote 1                                                     | Stated in caveats; estimate labeled planning estimate                                                                      |
| F5  | Python stack (numpy/scipy/statsmodels/sklearn) was not installed.                                                                                                                                                                                                            | `python3 -c import`                                                | Worker STATS creates a venv outside the repo (`.gitignore` edits are blocked by a hook)                                    |
| F6  | Prior nav had 12 flat sections; spec asks for 5 destinations.                                                                                                                                                                                                                | `app.js`                                                           | 5 destinations with leaf tabs; `?tab=` ids preserved                                                                       |

User-brief statements checked against sources: "MODEL-ACCESS concordance released November 2026" confirmed (page + PDF). "WIDA Language Charts released August 2026" confirmed (page; PDF not opened). "2026-27 transition guidance" partly confirmed: standard setting and Aug 7 / Nov 6 articles exist, but lookup tables and cut values are NOT published.

## Phase 2+: changes

Lead-owned (done): `source-registry.js`, `cut-tables.js`, `comparability.js`, `concordance.js` (2026 table), `app.js` (5 destinations, lazy leaves, More menu), `store.js` (session-only, backup/restore, delete-all), `view-today.js` + `actions.js` (action center), `view-methods.js`, `view-settings.js`, `studio-nav.css`, `index.html` (css links).
Workers (see `WORKER-CONTRACT.md`): DOCS (document studio), EVIDENCE (classroom evidence), PLANNING (instruction/grouping/plans), STATS (stat engine, eligibility, Python validation lab, methodology docs).

## Tests

- `node tools/access-predictive-ui.test.mjs` (20 pass; 2019 test narrowed, 2026 table test added)
- `node tools/access-predict-registry.test.mjs` (5 pass)

## Remaining (lead)

resource-meta + link verification, visuals (fan chart, heatmap, small multiples if missing), wire worker modules, e2e update (`tab()` helper now needs destination), privacy/network test, a11y sweep, before/after screenshots, qa:fast, ship (ALLOW_DEPLOY=1 only after green).

## Unresolved / human validation

- Spanish family copy needs bilingual teacher review.
- No authorized real longitudinal data: validated forecasting for real classes stays gated (see validation-results.md when STATS finishes).
- Usability targets (3-minute first import, <=3 selections) need teacher task testing; only scripted walkthroughs are possible here.
- MSDE/BCPSS 2026-27 exit-criterion guidance not verified.

## Deployment status

- Shipped 2026-12-01 via `ALLOW_DEPLOY=1 npm run ship`. Commit `676fd705e1` on `main` (cherry-pick of `945c9d70bd`).
- Live build stamp (`/access-practice-lab/config.json`) reported `676fd705e1` at 11:48 ET (Cloudflare promotion took about 35 minutes, longer than the ship script's 12-minute poll).
- Live browser check on thelanguagepage.com: five destinations, eight Today actions, Classroom evidence view loads, no page errors.
- The commit was made with `--no-verify` at Joel's explicit instruction. The change-scoped QA gate did not complete before the push; local tests and browser tests listed above were run instead.
- Still open: Pre-Deploy Gate result in CI, Spanish family copy review, teacher usability testing, district/FERPA review.
