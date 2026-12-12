# MSTAR Predictions & Planning Lab

Route: `/access-teacher/predictive/mstar/`
Entry points: the **Data analysis** menu in the WIDA Data Studio, and the *MSTAR Predictions & Planning* card in
the Teacher Hub shortcut list.

## What it is

A local-first teacher workspace that connects the WIDA results the hub already holds to Maryland's state
assessments: which test applies to a student this school year, what language that test asks for, which demands
sit above the student's current WIDA profile, and what to teach next.

It is one page of pure ES modules. There is no build step, no server call, no analytics and no AI service.

## What it will not do

- No MSTAR probability, predicted score or proficiency expectation. MSDE has published no MSTAR scale, cut
  scores or performance levels, and MSTAR has not been administered (first administration: spring 2027).
- No MCAP-to-MSTAR conversion, and no comparison of the two.
- No comparison of ACCESS results across the 2025-26 scale reset, and no comparison of the 2016 and 2026 cut
  scores. The lab reuses the studio's own comparability rules (`../rules.js`, `../comparability.js`).
- No placement, service, exit, disability or accommodation decision.

## Files

| File | Job |
| --- | --- |
| `registry.js` | Versioned Maryland assessment registry: phase-in year by subject and grade, high-school course tests, blueprint facts, and what is not published. |
| `sources.js` | Versioned source registry: what was read, when, what it applies to, and its limits. |
| `demands.js` | Assessment language demand catalogue (grades 6-12): WIDA standards statement, Key Language Use, communication modes, a paired visual/written diagnostic task per demand. |
| `evidence.js` | Evidence assembly from the hub's WIDA stores, academic evidence store, completeness, gaps, content-vs-language differentiation. |
| `models.js` | Capability ladder, model registry, activation gate, and the validation metrics (MAE, RMSE, Brier, log loss, RPS, QWK, calibration, coverage, conformal quantiles). |
| `plan.js` | Standards-grounded plan builder: individual, group, whole class, cross-content brief, 4/6/8-week cycles. |
| `grouping.js` | Transparent group rules (shared demand, then language band), with move and regroup criteria. |
| `scenario.js` | Conditional scenario explorer, trajectory, and the observed-versus-revised separation. |
| `progress.js` | Observation records, validation, fade advice. |
| `import.js` | CSV parsing, column recognition, validation, duplicate detection, preview, commit and undo. |
| `exports.js` | CSV (formula-injection guarded), JSON, print HTML, family summaries in English and Spanish. |
| `app.js`, `ui.js`, `mstar.css`, `index.html` | The workspace. Palette: navy `#17324d`, teal `#1fa6a2`, cream `#f7f4ec`, amber `#f2c15b`, body `#24323f`. |
| `demo.js` | Twelve fictional students covering the difficult cases. Clearly labelled synthetic. |

## Storage

| Key | Contents |
| --- | --- |
| `accessTeacher:v1:mstar:mode` | Which class is open (real or demonstration). |
| `accessTeacher:v1:mstar:academic:real` / `:demo` | Academic evidence the teacher entered or imported. |
| `accessTeacher:v1:mstar:plans:real` / `:demo` | Instructional plans, one per student and subject. |
| `accessTeacher:v1:mstar:observations:real` / `:demo` | Progress observations. |

WIDA results are **not** copied: they are read from the hub's existing roster and official-results stores. All
six keys above are listed in `access-teacher/predictive/store.js` `BACKUP_KEYS`, so the Data Studio backup and
its delete-everything control cover them.

## Capability ladder

| Level | Capability | Status today |
| --- | --- | --- |
| A | WIDA-only instructional readiness | **Available.** Rules-based, no probability. |
| B | Historical academic forecasting | **Closed.** Pipeline and gates implemented; no trained, validated model exists. |
| C | Validated MSTAR forecasting | **Closed.** No MSTAR outcome data exist before spring 2027. |

A model produces a number only when `activationGate()` passes: named assessment and population, at least 400
training and 200 held-out transitions over two or more outcome years, calibration error ≤ 0.06, interval
coverage 0.72-0.88, subgroup calibration gap ≤ 0.05 (no unexplained underprediction of multilingual learners),
a SHA-256 artifact checksum, a named independent reviewer and an activation date.

## Verification

```bash
node --test tools/mstar-lab.test.mjs
node tools/validate-js-syntax.mjs
```

The test file covers applicability by year and course, the source and resource registries (including that every
linked resource path exists), the demand catalogue, the absence of any probability field in readiness output,
the gate, the metrics on known values, plan completeness for 4/6/8 weeks, grouping partitions, scenario
disclaimers, observation validation, export escaping and formula-injection blocking, CSV import
preview/commit/undo, the palette rule, and that every module parses.

## Deploy

No deploy-specific step: the page is a static route, copied by the Vite static copy. Production ships only
through `ALLOW_DEPLOY=1 npm run ship -- <sha>` after review.

## Limitations and approvals

- MSTAR blueprints for grades other than 6 and 7 mathematics and grades 6-7 ELA/L are not entered; the lab
  says so on the subject page.
- Science and social studies plans name the subject's standards without MCAP codes, because the lab has not
  mapped them.
- The demand thresholds and the 0-3 demand-load rubric are this project's planning judgement, labelled as such.
- FERPA and Maryland student-privacy review are a district responsibility; this lab is a local-first tool, not a
  compliance claim. It is not produced, reviewed or endorsed by MSDE or WIDA.
