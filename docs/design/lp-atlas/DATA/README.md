# DATA: WIDA Data Studio, Language Atlas pass

Scope: `/access-teacher/predictive/` presentation only. No calculation, model, validation, import pipeline or number gate changed.
Before/after screenshots (sample class, `?demo=1`) are in `before/` and `after/` at 390, 768, 1280, 1440 and 1920 px
(`before/` has no `students-kid`; the first capture of that view missed its selector). Print captures: `after/report-print.pdf`,
`after/forecast-print.pdf` (PNG previews beside them).

## Diagnosis (baseline)

- Every screen was the same cream page of white boxes; the hero was a pale card with a gradient. Nothing said "analytics for educators".
- Domain colours disagreed across charts: the profile chart used teal/rust/blue/green, the trajectory chart navy/teal/rust/amber, the tiles a third set. Writing was green in one place and amber in another.
- Evidence types were not distinguishable: observed lines, the validated forecast and a recommendation all looked alike, and the forecast band was a faint rectangle with no label.
- Today led with 18 identical "collect evidence" rows, then four equal stat cards, then limits at the bottom. The three questions teachers bring had no structure.
- "How sure are we?" had no picture: forecast ranges existed only as a table of text.
- Small trajectory charts were unreadable at 390 px (labels about 6 px), and ECharts end labels collided.
- Print had no chart treatment; bands and lines relied on colour.

## Changes

- **Hero**: harbor band, serif voice word, three-question guide, scene-educators art (hides itself and shows a CSS data motif if the file is absent), four-colour domain stripe, domain legend with icons.
- **Hierarchy**: Today is three question bands: "Who needs what next?" (ranked, numbered, annotated actions, each with a recommendation tag and a reason), "Is growth on track?" (readiness ledger), "How sure are we?" (warm callout stating limits plainly plus evidence strength). Planner findings are ranked "Priority n" cards with domain stripe and icon.
- **Domain identity**: one source, `domain-style.js` (colour + icon + word + marker shape), feeds SVG, ECharts and CSS. Listening teal, reading blue, speaking coral, writing amber everywhere.
- **Profile**: four-bar profile with domain icon, label, value, track; calculated composites stay dashed outlines.
- **Trajectories**: `growthChart` now draws observed = solid navy line with filled points; model estimate = dashed teal line ending in an open ring; forecast = hatched amber band labelled "range, not a promise"; direct labels on the marks; every point is a keyboard-focusable element with a text tooltip; the existing data-table toggles remain. ECharts lines get distinct marker shapes and de-collided end labels.
- **New dumbbell** (Forecast ranges): last observed, model estimate and 80% range per validated series. Series without a validated forecast are listed as withheld, never drawn.
- **Evidence key**: a persistent one-row key (observed / model estimate / forecast range / recommendation, each with its own line, marker or pattern) on every data screen, plus a compact key under every chart.
- **Print**: B/W-safe: solid vs dashed vs hatch, filled vs open markers, borders instead of fills, chrome hidden, charts and cards kept whole across pages.
- Hooks: all ids, classes, `data-*` and test ids kept. New files: `atlas-data.css`, `domain-style.js`.

## How certainty is protected

- Numbers still come only from the existing forecast engine; presentation reads them. A band, ring or dumbbell is built only when `f.numbers` exists (validated). Real mode with no data still renders zero `[data-pi-number]` nodes (e2e).
- Forecast = hatched, labelled "range, not a promise" in the chart, the key, the figure text and the accessible name. The model estimate is never a solid line; only observed data is solid.
- Recommendations are an outlined arrow tag, visually unlike data.
- Evidence key and limits callout sit on every screen; "How sure are we?" is a named section, not a footnote.
- Scale reset breaks stay; calculated composites stay "illustrative" and dashed; grade-specific refusals keep their text.
- Colour is never the only signal: icon + word + marker shape + pattern.

## Checks

- `node --test tools/access-predictive-ui.test.mjs` 20/20 (file untouched); `node tools/access-predict.test.mjs` exit 0.
- `npm run e2e:access-predictive`: 127 PASS, 0 FAIL (includes axe at 1280/390, sample and real modes, every section).
- Separate axe sweep over 13 sections x {sample, real} x {1280, 390}: 0 serious/critical.
- `node --test tools/access-design-system.test.mjs` 7/7; `validate:self-hosted-fonts` PASS; Biome clean.
- `npm run validate:no-purple`: red on 101 findings, none under `access-teacher/predictive/` (they are `language-studio/**` `the legacy violet hex` and `docs/design/lp-atlas/ART-A/README.md`, other owners). Not verified against pristine `origin/main`.

## Rubric (1-5, honest)

| Criterion                             | Score | Evidence                                                                                                        |
| ------------------------------------- | ----- | --------------------------------------------------------------------------------------------------------------- |
| Brand distinctiveness                 | 4     | harbor hero + scene + quad stripe + serif voice word, `after/today.1280.png`                                    |
| Graphic craftsmanship                 | 4     | hatched band, dumbbell, icon profile, `after/forecasts-forecast.1280.png`; hero fade seam is visible            |
| Colour harmony                        | 4     | one domain palette across SVG/ECharts/CSS; heat map still teal sequential by design                             |
| Typography                            | 4     | Jakarta display + Inter UI + serif voice; many dense tables remain Inter 14 px                                  |
| Editorial composition                 | 3     | Today and Forecasts are composed; Class at a glance and the evidence/toolkit tabs keep the old box layout       |
| Visual hierarchy                      | 4     | three question bands, ranked actions, `after/today.1920.png`                                                    |
| Instructional clarity                 | 4     | "range, not a promise" and limits callout on the chart itself                                                   |
| Interaction quality                   | 3     | focusable points + tooltips; charts scroll sideways at 390 instead of reflowing                                 |
| Age appropriateness (adult educators) | 4     | calm, dense but scannable                                                                                       |
| Accessibility                         | 4     | axe 0 serious/critical; 44 px targets; tooltip text; forced-colors and print rules; screen-reader pass not done |
| Navigation efficiency                 | 3     | destination rail unchanged; key adds one row per screen                                                         |
| Cross-site consistency                | 4     | uses Atlas tokens and the same domain grammar as the lab                                                        |

## Known weaknesses

- Document studio, Toolkit, Cycle plans, Groups and Classroom evidence were restyled only through shared tokens and surface rules, not redesigned.
- ECharts is canvas; its points are not individually keyboard-focusable (the table toggle is the accessible path).
- Spanish string fit on the new labels was not checked (strings are English-only in this studio).
- Narrow screens: growth and forecast charts scroll horizontally inside a focusable region.
