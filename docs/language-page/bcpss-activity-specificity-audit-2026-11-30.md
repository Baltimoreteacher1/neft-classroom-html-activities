# BCPSS activity specificity audit and review queue

As of 2026-11-30. This is a complete item-level inventory and automated triage snapshot, not a completed human instructional audit. All records remain supplemental until a reviewer records evidence.

## Scope

- Units represented: **162**
- Lessons represented: **1584**
- Studio activities represented: **2335**
- Activities with at least one lesson relationship signal: **2335**
- Relationship edges: **4242**
- Human transfer tests completed in this queue: **0**

## Relationship signals

The existing relationship builder emits discovery signals. It does not certify curriculum alignment. An activity may have multiple signals and multiple lesson links.

| Signal | Relationship edges |
|---|---:|
| terms | 2800 |
| topic | 52 |
| uses | 1390 |

## Activity distribution

### By subject

| Subject | Activities |
|---|---:|
| ELA | 529 |
| Math | 763 |
| Science | 517 |
| Social Studies | 526 |

### By instructional domain

| Domain | Activities |
|---|---:|
| Game | 355 |
| Listening | 490 |
| Reading | 366 |
| Speaking | 324 |
| Vocabulary | 356 |
| Writing | 444 |

### By activity kind

| Kind | Activities |
|---|---:|
| cloze | 157 |
| clue_game | 162 |
| dictogloss | 162 |
| error_analysis | 133 |
| info_gap | 162 |
| listen_and_show | 324 |
| match | 162 |
| quiz | 42 |
| read_annotate | 162 |
| sentence_combine | 161 |
| sequence | 81 |
| talk_cards | 162 |
| unscramble | 134 |
| word_sort | 169 |
| write_scaffold | 162 |

## Disposition and limits

Every activity is currently classified **supplemental**. Relationship bases, terms, lesson titles, and objectives are included to help a reviewer find the intended context. They are not a finding that the activity passes the transfer test. The CSV pre-fills each review dimension as 'not_reviewed'; do not change that state without examining the activity task and expected response alongside its cited lesson.

This snapshot does not determine whether an activity is accurate, sufficiently rigorous, lesson-specific, well differentiated, sequenced appropriately, or usable in a classroom. Those judgments require the independent human review protocol. No reviewers, classroom users, or timing results are represented as having completed a review.

## Files

- Item-level queue: 'bcpss-activity-specificity-review-queue-2026-11-30.csv'
- Machine validation: 'node tools/generate-bcpss-activity-specificity-audit.mjs --check'
- Source and lesson coverage registry: 'data/bcpss-curriculum-registry.json'
