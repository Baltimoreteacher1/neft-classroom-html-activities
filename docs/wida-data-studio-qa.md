# WIDA Data Studio — QA

## Automated

- `node --test tools/access-predictive-ui.test.mjs` — 19 tests, including grade-aware level comparability and descriptive trends, cross-grade scale-score comparability, and 2025-26 rejection of 2026-cut labels, plus the import, provenance, forecast, scenario, report, planner and data-quality suites.
- `node tools/access-predict.test.mjs` — engine invariants (unchanged).
- `npm run e2e:access-predictive` — 46 browser checks, including editable and persistent English/Spanish family messages, plus hub card links; empty real mode; keyboard tabs; import correction and storage routing; provenance; comparability refusals; demo forecast intervals and hypothetical labelling; Data Explorer; Teacher tour Part 2; responsive overflow at 1280 and 390; axe when `@axe-core/playwright` is installed.

## Acceptance tests (brief §23)

| Test | Status |
| --- | --- |
| A Individual entry | e2e manual entry + overview |
| B Import with correction | e2e wizard |
| C Longitudinal growth | unit comparable steps, including grade match requirement; demo growth view |
| D Incompatible years | unit + e2e reset refusal |
| E MODEL interpretation | unit + e2e concordance refusal |
| F Forecast shown / disabled | e2e demo intervals; real mode no numbers; cut-score unit test |
| G Scenarios | unit + e2e hypothetical label |
| H Instructional planning | manual browser check: finding → Create assignment → Save to Teacher Hub |
| I Reporting | manual browser check of all five report types |
| J Demo mode | e2e |

## Not verified

- Real-format files were exercised in a browser (2026-11-17): an AMS-style .xlsx (openpyxl; first/last name and state ID columns, ACCESS + MODEL rows) imported 3/3 with provenance; a LibreOffice-generated PDF score report was read by the self-hosted PDF.js (student, year, grade, 8 scores) and imported. Actual WIDA-issued files were still not available.
- axe was not run locally (package not installed); no screen-reader pass.
- Spanish family summary is machine-drafted, not native-reviewed.
- Browser E2E and axe coverage must be run in an environment with Playwright and `@axe-core/playwright` installed.
- No validation on real student data (only synthetic).
