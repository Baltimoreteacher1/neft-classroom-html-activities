# MSTAR Predictions & Planning Lab

Route: `/access-teacher/predictive/mstar/` (`?demo=1` loads the 12-student fictional demonstration class).
Entry point from WIDA Data Studio: **Data analysis → MSTAR Predictions & Planning**.

## Easy plan (default view)

The lab opens on **Easy plan** (`?tab=easy`, `simple.js`): pick a student or the whole class and a subject, and one screen shows what to teach first, the week-by-week plan, sentence frames, a check, and (for a class) small groups, with Print, CSV, Copy and EN/ES family notes. Year and plan length sit under "Change"; the other tabs are listed under "More tools" and every one has a "Back to Easy plan" button. `nav.js` gives each tab change a browser history entry and keeps the view in the address, so Back and Forward work. Step 3 shows **language readiness by test part** (`parts.js`): per demand, the lowest WIDA level among the domains it loads divided by the level it usually needs (capped at 100%), averaged within the part. It is a planning aid, labelled as not a chance of passing or a score; no pass or score percentage is shown because MSDE has published no MSTAR cut scores and no MSTAR results exist. The forecast gate in `models.js` stays closed.

## Purpose

Connects a teacher's existing WIDA ACCESS and MODEL score reports directly to Maryland's state assessment transition from **MCAP** to **MSTAR** (*Maryland System of Testing Academic Readiness*), combining:

1. **Primary-source MSDE Blueprint & Standards Intelligence** — exact claim weights, Maryland content standard clusters (`NOS`, `AT`, `GR`, `DS`), Reasoning (`R.1–R.4`) and Modeling (`M.1–M.6`) evidence standards, ELA Reading Informational & Reading Literature sub-claims (`RI.1–RI.9`, `RL.1–RL.9`, `L.4–L.5`, `RF.3`) and Writing genre shifts (`W.1–W.3` in Grades 3–7 vs `W.1–W.2` in Grades 8 & 10), MSDE Holistic Scoring Rubrics, and the MSDE Mathematics Assessment Tools Policy v3 (2026–2028).
2. **WIDA 4-Domain Demand Mapping & Paired Diagnostics** — 4-lane WIDA proficiency profile, bullet-graph threshold matrix, and paired visual-vs-written diagnostic tasks separating conceptual understanding from English production load.
3. **Actionable 4-, 6- and 8-Week Instructional Planning** — visual weekly scaffold-to-independence roadmap, group & whole-class plans, ESOL × content-teacher cross-subject coordination briefs, bilingual (EN/ES) teacher-reviewed family summaries, and formula-injection-guarded CSV/JSON/HTML exports.

## Architecture & Module Map

Plain browser ES modules under `access-teacher/predictive/mstar/` (no build step required; copied cleanly by Vite `copyStandaloneHtml()`):

- `sources.js`: 25-entry versioned provenance registry (`status: "read"` with ISO read dates and official `msde.maryland.gov` / `wida.wisc.edu` HTTPS links).
- `registry.js`: Maryland phase-in applicability (`2025-26` MCAP → `2026-27` MSTAR Grades 3–8 Math & ELA/L → `2027-28` MSTAR Grade 10 ELA/L, Science 5 & 8, Social Studies 8, Life Science, American Government; sunsetting MCAP Algebra I, Geometry, Algebra II; pending MSTAR Integrated Mathematics).
- `blueprints.js`: Full primary-source form anatomy for MSTAR Math Grades 3–8, MSTAR ELA/L Grades 3–8 & 10, MCAP High-School Algebra I/Geometry/Algebra II, holistic rubrics (`rubricFor`), embedded calculator & CR Drawing Box tools policy (`toolsPolicyFor`), and MCAP-to-MSTAR structural shifts (`mstarShiftFor`).
- `demands.js`: Subject language demand catalogue tied to WIDA ELD Standards 2–5, Key Language Uses, communication modes, 0–3 domain load pips, and paired visual/written diagnostic tasks.
- `evidence.js`: Zero-duplicate reading of WIDA Data Studio stores (`../records.js`, `../store.js`, `../rules.js`, `../interpret.js`) plus browser-local academic evidence, plans and classroom observations.
- `models.js`: 3-tier capability ladder (A: active WIDA-to-MSTAR readiness; B: historical cross-test forecast; C: validated MSTAR forecast), `activationGate()`, and tested psychometric metrics (MAE, RMSE, Brier, clipped log loss, RPS, quadratic weighted kappa, ECE calibration bins, conformal intervals).
- `plan.js`, `grouping.js`, `scenario.js`, `progress.js`, `import.js`, `exports.js`, `resources.js`, `demo.js`, `ui.js`, `visuals.js`, `app.js`, `mstar.css`, `index.html`.

## Local Storage Keys (all registered in `access-teacher/predictive/store.js` `BACKUP_KEYS`)

- `accessTeacher:v1:mstar:mode`
- `accessTeacher:v1:mstar:academic:{real,demo}`
- `accessTeacher:v1:mstar:plans:{real,demo}`
- `accessTeacher:v1:mstar:observations:{real,demo}`

## Psychometric & Privacy Guardrails

- **No fabricated probabilities or cut scores:** MSTAR first administers in spring 2027, and MSDE sets performance levels after administration. Levels B and C remain closed until real linked outcomes pass `activationGate()`.
- **2025–26 ACCESS scale reset respected:** Pre-reset and post-reset WIDA records are never joined into a growth slope.
- **100% local privacy:** Student records never leave the browser, never enter URLs or network calls, and CSV exports guard against `= + - @` spreadsheet formula injection.

## Verification

- `node --test tools/mstar-lab.test.mjs`
- `npx biome check access-teacher/predictive/mstar tools/mstar-lab.test.mjs`
- `npm run validate:no-purple`
- Browser verification at `1280px` desktop and `390px` mobile widths across all 7 tabs.
