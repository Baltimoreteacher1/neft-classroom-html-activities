# Strategy Studio content contract

Source files live in `tools/lp/data/strategies/`. The build (`tools/lp/build-site.mjs`) runs the validator
(`tools/lp/strategies/validate.mjs`) and fails on any missing or malformed field. The rules are code in
`tools/lp/strategies/schema.mjs`; this page explains them.

The complete reference file is `tools/lp/data/strategies/activities/think-pair-share.json`. Copy its shape.

## Activity file: `activities/<slug>.json`

| Field                                                                   | Rule                                                                                                                         |
| ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `id`                                                                    | `ss-<slug>`                                                                                                                  |
| `slug`                                                                  | lowercase-hyphen; same as the file name                                                                                      |
| `title`                                                                 | `{en, es}`                                                                                                                   |
| `objective`                                                             | content objective, `{en, es}`; English starts "Students …", Spanish "Los estudiantes …"                                      |
| `languageObjective`                                                     | `{en, es}`; English starts "Students …". Names the domain, the language function and a feature (word, sentence or discourse) |
| `purpose`                                                               | one or two sentences: why a teacher picks this                                                                               |
| `format`                                                                | `routine` (≤ 20 min) or `sequence` (≥ 15 min, a multi-step lesson segment)                                                   |
| `minutes`                                                               | `{min, max}`, 3–120                                                                                                          |
| `domains`                                                               | 1–2 of Listening, Speaking, Reading, Writing. The FIRST is the primary domain and drives scaffold tiers                      |
| `gradeBand`                                                             | `{min, max}`, 0 = Kindergarten, up to 12                                                                                     |
| `practice`, `subStrand`                                                 | ids from `taxonomy.json`; the sub-strand must belong to the practice                                                         |
| `keyLanguageUses`                                                       | subset of Narrate, Inform, Explain, Argue                                                                                    |
| `lessonFit`                                                             | `{bestUsedAs, alsoGreatFor[]}` from hook, direct, guided, independent, closure                                               |
| `focus`                                                                 | 1–5 ids from `taxonomy.focus`                                                                                                |
| `grouping`                                                              | ids from `taxonomy.groupings`                                                                                                |
| `prepLevel`                                                             | low, medium or high                                                                                                          |
| `writingRoutine`                                                        | `null` or an id from `taxonomy.writingRoutines`                                                                              |
| `understand.practiceBlurb`                                              | how this strategy serves its practice (1–3 sentences)                                                                        |
| `understand.before/during/after`                                        | the step-by-step implementation, 1–6 steps each                                                                              |
| `understand.contentExamples`                                            | exactly one each for math, science, ela, social-studies; concrete and accurate                                               |
| `understand.mlBenefits`                                                 | 2–5 reasons it helps multilingual learners                                                                                   |
| `teacherModeling`                                                       | 2–5: what the teacher shows or says first                                                                                    |
| `studentActions`                                                        | 2–5: what students do                                                                                                        |
| `scaffolds.high/moderate/light`                                         | `levels` exactly `"1–2"`, `"3"`, `"4+"` (en dash in 1–2); 2–6 tips each, written for the PRIMARY domain                      |
| `fading`                                                                | 2–4: when and how to reduce scaffolding                                                                                      |
| `ifStruggling`                                                          | 2–4: what to try when students struggle                                                                                      |
| `prepare.materials`                                                     | 1–6                                                                                                                          |
| `prepare.quickTips`, `prepare.watchOutFor`, `prepare.evidenceOfSuccess` | 2–6 each. `watchOutFor` holds common implementation errors                                                                   |
| `assessment`                                                            | 2–4 formative assessment opportunities                                                                                       |
| `extensions`                                                            | 1–4                                                                                                                          |
| `organizers`                                                            | 1–3 printable student pages (see below)                                                                                      |
| `relatedMissionIds`                                                     | `[]` (the build matches Language Quest missions by domain and key language use)                                              |
| `relatedModuleIds`                                                      | `[<practice id>]`                                                                                                            |
| `reviewed`                                                              | `{en: false, es: false}`: true only after a person has reviewed it                                                           |

### Organizers

```json
{ "id": "slug", "type": "organizer" | "directions", "name": {"en","es"},
  "content": { "en": {"title", "instructions": [1-6], "sections": [...]}, "es": { same shape } } }
```

Section kinds: `lines` (`lines`: 1–20 blank writing lines), `frames` (`items`: sentence frames, use `___` for blanks),
`table` (`columns`: 2–6 headers, `rows`: 1–15 empty rows), `boxes` (`items`: labelled boxes, e.g. the four parts of
a Frayer model), `checklist` (`items`), `steps` (`items`: numbered directions). Every section may have a `heading`.
The Spanish sections must match the English ones in kind and count.

## Writing rules

- **Original wording only.** Do not copy or paraphrase closely from any commercial product, publisher, WIDA document,
  The Writing Revolution materials, blog or website. Widely known technique names are fine; their descriptions must
  be your own.
- No claim of affiliation with or endorsement by WIDA, The Writing Revolution or any publisher. No efficacy statistics,
  citations or research claims inside activity files (the evidence register holds sources).
- Preserve grade-level cognitive demand. Supports change the language load, never the thinking. Never describe students
  at lower proficiency levels as less capable.
- Content examples must be factually and mathematically correct.
- Plain, direct teacher language. No hype, no filler.
- Spanish: student-facing organizers use "tú"; neutral Latin American Spanish; natural, not word-for-word.
- Assessment-prep strategies use original task formats only. Never reproduce or imitate actual ACCESS test items.
