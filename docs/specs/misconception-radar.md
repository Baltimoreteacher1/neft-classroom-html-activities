# Misconception Radar (Family Practice feature 3)

Names the thinking behind a repeated wrong choice, on the device, and hands the Parent Coach (feature 4) a question to ask.

## What a family sees (flag `family_misconception_radar`, default off)

- A wrong pick on a tagged item shows the item's own feedback and one line, "Thinking spotted: <pattern>".
- The same pattern on **two different problems** opens a card: the pattern's plain-language description, a question a
  grown-up could ask, and "Try 3 quick problems". One pick alone is only a hint and is never labelled a pattern.
- The mini-practice is three problems built for that pattern. A wrong choice names the thinking and does not reveal the
  answer; the next button appears after a right choice. No score, points, timer or streak. "Try 3 more" gives the next
  seeded set.
- "Clear what Radar remembers on this device" erases the log. Nothing is sent anywhere: the only requests are
  `GET /api/flags` and the lesson's own practice file.
- Preview on one device before the flag flips: add `?radar=on` once (`?radar=off` removes it).

## Data

| File | Role |
| --- | --- |
| `data/misconception-radar/registry.json` | Radar-only grade-6 patterns (label, kind sentence, ask question; EN + ES, `needs_review`). |
| `data/misconception-taxonomy.json` | The other patterns; radar takes label and student text from it. Not extended: a Class Insight code stores a tag in 6 bits. |
| `data/misconception-radar/<lesson>.json` | Per item (matched by stem): a tag per choice, and feedback where the item has none. A lesson takes part when this file exists. |
| `engine/core/radar/radar.js` | Pure engine: `itemKey`, `buildRegistry`, `recordPick/Fixed/Practiced`, `detectPatterns`, `coachSnapshot`. Inlined into the page runtime, one implementation. |
| `engine/core/radar/mini-practice.js` | Seeded templates, verified with `engine/core/algebra` before they are returned. Runs at build time. |
| `scripts/lib/homework-radar*.mjs` | Build side: attaches tags and feedback, writes `assets/homework/homework-radar-<hash>.bundle.js` and `homework-radar-practice-<lesson>-<hash>.json`. Other lessons render byte for byte as before. |

## Parent Coach hook (feature 4 reads this)

- `window.EWLRadar.snapshot("en" | "es")` returns `{ last, patterns, hints }`. `last` and each entry carry `{ tag, label, kind, ask }`; `patterns` also carry `count` and `practiced`. `ask` is a question for the child and never contains an answer.
- The page dispatches `document` event `ewl:radar` with `detail: { lesson, en, es }` after every change.
- Log: `localStorage["ewl-radar:v1:<lesson>"]` = `{ picks: [{ item, tag, t }], fixed: [item], practiced: { tag: setsDone } }`. No name, no free text.

## Adding a lesson

1. Add `data/misconception-radar/<lesson>.json` (copy 6-6's shape). 2. Every distractor needs a tag from the registry and a mini-practice
template (`PRACTICE_TAGS`), and EN + ES feedback. 3. Regenerate that lesson's homework page. 4. `npm run validate:radar` (pass the lesson id).

## Human review needed

Spanish in the registry and the sidecar is `needs_review` (bilingual educator). Wording must stay asset-based.
