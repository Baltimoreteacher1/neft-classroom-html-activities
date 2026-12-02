# WIDA Data Intelligence Studio — architecture

**Route:** `/access-teacher/predictive/` (the existing analytics route, kept so bookmarks and links still answer; renamed in the UI). Teacher Hub card **WIDA Data Intelligence** → *Open Data Studio* and *Try with Sample Data* (`?demo=1`). `?tab=<section>` opens a section; `?demo=1&tour=1` starts **Teacher tour, Part 2** (linked from the end of Part 1 at `/start/tour`, `src/intro/tour/views-kit.js`).

**Hosting and access:** static ES modules served by Cloudflare Pages. `/access-teacher/*` sits behind the site's teacher gate (HTTP Basic) on eduwonderlab.com; thelanguagepage.com serves these paths with no password (`LAB_HOST_OPEN` in `functions/_lib/language-page.js`; Joel, 2026-11-17). Pages are `noindex`.

## Sections (`app.js`)

| Section | View | What it does |
| --- | --- | --- |
| Overview | `view-overview.js` | One student: latest result, domains, composites (reported / calculated / missing), relative profile, previous comparable result, data quality, next action. Whole class: coverage, overall-level distribution per assessment version (never pooled), comparable histories. |
| Students | `view-students.js` | Levels or scale scores (never one axis), composite cards, language-development starting points, every assessment on file, teacher and student-friendly goals linked to activities. |
| Growth | `view-growth.js` | Longitudinal charts (the line breaks at the scale reset and at cut-score changes), comparable change table with measurement-error test, "What changed / What is uncertain / What can I do / How was this calculated". |
| Forecasts & Scenarios | `view-forecasts.js` | Validated forecast ranges (`view-forecast-table.js`), targets (`view-probability.js`), Scenario Studio, MODEL to ACCESS, model quality (`view-validation.js`). Actual / validated / hypothetical are labelled apart. |
| Classroom Insights | `view-classroom.js` | Domain spread (median, middle half), temporary groups the teacher approves, grade-specific proficiency distributions and groups, coverage, practice-evidence groups, Data Explorer (`view-analyst.js`, `analyst.js`). |
| Instructional Planner | `view-planner.js`, `planner.js` | Findings → evidence to gather → what to teach → Language Page resources (`src/sitemap.js` ids) → assignment in the Teacher Hub's own format (`src/acc/adapt/assign.js`, saved to the hub's `assignments` setting). Practice-evidence bottlenecks below. |
| Reports | `view-reports.js` | Student, growth, classroom, family (English or Spanish), forecast (only when validated). Print/PDF via the browser, CSV export. |
| Toolkit | `view-toolkit.js` | Level guide (EN/ES), words to know, talking with families (EN/ES), student conference sheet, practice library by domain and band, the testing year, official WIDA links, templates. |
| Import data (header) | `view-data.js` | Seven-step wizard, data quality, record deletion, undo, audit log. |

## Logic modules

- `rules.js` — assessment registry, scale and cut-score versions, grade-aware proficiency-level comparability, cross-grade scale-score comparability, composite weights with sources.
- `records.js` — canonical ScoreRecord, draft validation, save/replace/remove.
- `import.js` — CSV/TSV parsing, header mapping, wide and long tables, validation against stores, apply, undo, CSV export.
- `import-template.js` / `import-hints.js` / `view-import-parts.js` — downloadable CSV and XLSX template (SEM columns, instruction lines, EXAMPLE rows that are skipped on import), plain-language fixes per validation message, template buttons, worksheet picker and the "What to fix" panel. The template XLSX uses the Document Studio's stored-ZIP writer (`doc-xlsx.js`); no library.
- `file-readers.js` — XLSX (ZIP + XML via `DecompressionStream`, every visible sheet), PDF text layer, score-report text parser.
- `student-card.js` / `view-student-card.js` — per-student "at a glance" card: five scores, Overall level, growth, a plain-language line for each. A margin of error shows only when the teacher supplied an SEM. Statistics come from `interpret.js` (`domainProfile`, `comparableSteps`); the single-score band reuses `scoreBand` from `stat-growth.js`, which uses the same 1.96 rule and is checked against `interpret.js` in `tools/access-predictive-import.test.mjs`.
- `interpret.js` — profile, comparable steps, guidance bands, class summary, quartiles.
- `scenario.js`, `concordance.js` (WIDA TR-2019-4 table), `planner.js`, `tour.js`.
- `practice.js` — Language Page activities for a domain, level and grade band, read from `src/sitemap.js` and `src/prep/registry.js` (no second list); links carry `?grades=`.
- `outlook.js` / `view-outlook.js` — Outlook card (validated forecast, WIDA MODEL estimate, goal math) and Practice next card on each student; Class outlook range chart under Forecasts.
- `usage.js`, `charts2.js` — practice-usage analytics and the visual kit.
- `classlink.js` / `view-class-live.js` — live class: reads the Teacher Hub's own class list (`accessPracticeLabClass:v1:teacher-classes`, code + teacher passcode), the class API client (`shared/class-platform/client.js`) for the roster and the practice summaries students' devices send, and writes assignments in the hub's format (`src/class/assign.js`; lab content-index activities so completion is tracked; support level A/B/C from the WIDA level). Counts only, never a level. The Sample class uses sample numbers and makes no calls. Test: `tools/access-studio-classlink.test.mjs`.
- `view-exit.js` — the state exit criterion from `src/predict/policy.js` (Maryland, Overall 4.5) against each latest reported Overall: a comparison, not a forecast or a decision.
- Overview "new since your last visit" (`state.seen`); Reports: Language story (results grouped into comparable eras) and whole-class printing (one page per student) for student, family and story reports.
- Forecast engine (unchanged, gated): `access-practice-lab/src/predict/*`; workspace layer `forecast.js`.

## Storage (browser, this device)

| Key | Owner | Holds |
| --- | --- | --- |
| `accessTeacher:v1:officialResults` | Teacher Hub (`evidence.js`) | Annual ACCESS / Kindergarten ACCESS rows, one per school year; schema 2 adds assessment, date, grade, form, scale/sem per score, composites, provenance, verified. Older rows read unchanged. |
| `accessTeacher:v1:predictive:interim` | Studio | MODEL Online / Paper / Kindergarten MODEL rows (several per year). |
| `accessTeacher:v1:predictive:real` / `:demo` | Studio | Targets, plans, goals, groups, scenarios, notes (demo never mixes with real). |
| `accessTeacher:v1:predictive:imports` | Studio | Last 10 import logs (undo). |
| `accessTeacher:v1:predictive:audit` | Studio | Last 500 events: action, time, counts. No names or scores. |

Forecasts are computed on demand and never stored over measured results.

## December 2026 transformation (additive)

Five destinations replace the flat section list; every old `?tab=<id>` id still opens its view. Sections sit under a destination as a second row of tabs and the heavier ones are loaded on first open (`lazy()` in `app.js`).

| Destination | Sections |
| --- | --- |
| Overview | Today (action center), Class at a glance, Student overview, Ask the data |
| Students | Student profiles, Classroom evidence |
| Growth | Growth, Forecasts & scenarios, Charts, Statistical lab, Deeper tools |
| Planning | Classroom insights, Flexible groups, Instructional planner, Cycle plans |
| Documents | Document studio, Reports, Toolkit |

Methods and sources, Data and privacy, and Import data sit behind the header (More menu, Import scores).

New modules: `source-registry.js` (versioned sources, how far each was read), `cut-tables.js` (scale-to-level tables; none loaded until WIDA publishes and a person verifies one), `comparability.js` (which pairs may be compared on scale or level, baseline notes), `actions.js` + `view-today.js` (deterministic next actions), `resource-meta.js` (tags on top of the existing site map, no second list), `charts3.js` + `view-charts.js` (distribution, small multiples, fan chart, goal progress), `view-methods.js`, `view-settings.js`, and the worker-built evidence (`evidence*.js`), instruction/grouping/plan (`instruction*.js`, `grouping.js`, `plan-builder.js`), statistics (`stat-*.js`, `model-eligibility.js`) and document (`doc-*.js`) modules. See `docs/wida-studio/` for the ledger, methodology, model cards and validation results.

`concordance.js` now holds two WIDA tables: the 2026 table (MODEL Online results from 2025-26 on) and the 2019 table (earlier results).

Storage additions (same browser, per mode, inside the existing `predictive:real` / `:demo` state): `evidence`, `cycles`, `reminders`, `feedbackLoops`, `groupPlans`, `plans2`. Existing keys are untouched. Session-only mode, backup/restore and delete-all are in `store.js`.

**Reports family (Document Studio, December 2026):** `doc-templates-reports.js` (data), `doc-sections-report.js` and `doc-strings-report.js` (sections and English/Spanish copy) add four templates after the original 45: student progress sheet, class summary, family conference sheet (English, Spanish or both) and EL committee sheet. `doc-pdf.js` builds a PDF on the device with the vendored pdfmake; it has no PDF tags, so the Studio also offers the browser print view for a tagged file. Test: `tools/access-predict-reports.test.mjs`.
