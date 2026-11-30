# WIDA score rules used by the Data Studio

Source of truth: `access-teacher/predictive/rules.js` (`RULES_VERSION`). Primary-source review: 2026-11-30. This registry records the material used for supported interpretations; it does not establish state exit policy.

## Assessments

ACCESS (1-12), ACCESS for Kindergarten, MODEL Online, MODEL Paper, MODEL for Kindergarten. ACCESS families are annual; MODEL is interim. Families are never compared numerically with each other.

## Scale reset (2025-26)

WIDA revised ACCESS for 2025-26 to the 2020 ELD Standards Framework and reset the scale; 2025-26 scale scores cannot be compared with earlier years ([WIDA](https://wida.wisc.edu/news/what-know-wida-assessments-2025-2026-school-year), [revising ACCESS](https://wida.wisc.edu/revisingaccess)).

- `scaleVersionOf`: `access-2016-scale` before 2025-26, `access-2025-scale` from 2025-26 (Kindergarten: `access-k-…`).
- Scale scores are compared only within the same assessment family and scale version; no change is calculated across the reset, and charts break the line there.
- Proficiency levels are compared only when assessment family, scale version, cut-score version **and tested grade** all match (`levelComparable`). WIDA says proficiency levels are grade-specific. If grade is missing, the app withholds level comparisons and forecast trends based on those comparisons.

## 2026 standard setting

WIDA's October 2026 standard-setting article says the new proficiency-level cut scores first apply with the 2026-27 test administration ([standard-setting outcome](https://wida.wisc.edu/news/educators-center-access-standard-setting); [2026-27 guidance](https://wida.wisc.edu/news/everything-youve-ever-wanted-know-wida-access-2026-2027)). The 2025-26 Interpretive Guide says those levels use the prior cuts before standard setting. The Studio does not treat a 2025-26 score as reissued on 2026 cuts: WIDA's published timing does not support that mapping.

- `levelVersionOf`: before 2026-27 → `2016-cuts`; 2026-27 onward → `2026-cuts`. A file that labels a 2025-26 result with 2026 cuts is held for correction.
- Forecasts use only levels on the target year's cut-score version, so a 2026-27 forecast from 2016-cut levels is refused.

## Grade-specific proficiency levels

The 2025-26 WIDA ACCESS Interpretive Guide states that proficiency levels should not be compared across grades. The Studio therefore requires an exact, known tested grade for longitudinal level change, same-grade class distributions, group summaries and the descriptive trend shown in the forecast table. Grade clusters are not treated as interchangeable grades. Scale scores may still be compared across grades when assessment family and scale version match, because WIDA describes those as cross-grade comparable (but not cross-domain).

If a result has no tested grade, the Studio retains it, shows the data-quality gap and withholds the affected proficiency-level comparison. It does not infer grade from a roster band such as 6-8.

## Primary sources reviewed

- [ACCESS Scores and Reports](https://wida.wisc.edu/assess/access/scores-reports): four domains; standards-referenced interpretation; level and scale score ranges; score report confidence bands; accessible family materials; Alternate ACCESS has separate guidance.
- [WIDA ACCESS Interpretive Guide for Score Reports](https://wida.wisc.edu/sites/default/files/resource/Interpretive-Guide.pdf), © 2026, last revised February 2026: new 2025-26 scale baseline; no direct scale-score comparison with earlier years; grade-specific proficiency levels; SEM confidence bands; composite interpretation and Oral/Literacy/Comprehension weights. This edition predates the July 2026 standard-setting outcome, so it is used for those stable interpretation details, not the new-cut-score effective year.
- [ACCESS Standard Setting 2026](https://wida.wisc.edu/standardsetting) and [post-event outcome](https://wida.wisc.edu/news/educators-center-access-standard-setting): standard setting timing and the fact that new cut scores begin with the 2026-27 administration.
- [2026-27 ACCESS guidance](https://wida.wisc.edu/news/everything-youve-ever-wanted-know-wida-access-2026-2027): current administration context.
- [WIDA Language Charts](https://wida.wisc.edu/resources/wida-language-charts-pdf): current resource for making the 2020 ELD Framework's proficiency descriptors actionable. The Studio links educators to these charts; it does not copy unverified level-to-language conversion tables.
- [WIDA 2020 ELD Standards Framework](https://wida.wisc.edu/teach/standards/eld): instructional frame. The Studio's level-band guidance remains a starting point, not an official score conversion.

## Composites

| Composite | Weights (2016 ACCESS scale) |
| --- | --- |
| Oral Language | Listening 50%, Speaking 50% |
| Literacy | Reading 50%, Writing 50% |
| Comprehension | Listening 30%, Reading 70% |
| Overall | Listening 15%, Speaking 15%, Reading 35%, Writing 35% |

Sources: [WIDA 2025-26 Interpretive Guide](https://wida.wisc.edu/sites/default/files/resource/Interpretive-Guide.pdf) (Oral, Literacy and Comprehension); [WIDA scoring article](https://wida.wisc.edu/news/everything-youve-ever-wanted-know-scoring-access-ells) (Oral and Comprehension); [Wisconsin DPI table](https://dpi.wi.gov/wisedash/districts/about-data/access) (percentages); WIDA TR-2019-3 (Overall).

- Reported composites are always used when present.
- A missing composite **scale score** may be illustrated from reported domain scale scores on the 2016 scale and is labelled *Calculated (illustrative)*.
- A composite **proficiency level** is never calculated and never averaged from domain levels (WIDA converts with cut tables).
- No weights are applied to the reset scale, Kindergarten or MODEL until checked against WIDA's documentation for that version.

## Validation ranges

Levels 1.0-6.0 with at most one decimal. Scale scores 100-600 on the 2016 scale; no documented range is applied to other versions (a warning says so). School years `YYYY-YY`, not in the future. Measurement error must be positive.
