# Learning Lab: two levels, MSTAR practice and games

What students see at `/math/studio/<lesson>/` (72 lessons, Units 2-9), and the rules for the data behind it.
Units 1 and 10 are out of scope. Pages are generated: edit data, assets or generators, never `math/studio/*`.

## Stages

(Properties, 6-6 only) → Understand → Practice → Apply → Reflect → **MSTAR Practice** → **Games**.
`mstar` and `games` never count in the lesson's evidence, hero picture or journey totals, so older finished work stays
finished.

## Levels

One switch in the stage bar, **Regular** / **Advanced** (Spanish: Regular / Avanzado), sets the whole page. The stored
key and URL stay `regular` / `challenge`. Both levels teach the same standard.

| Stage | Regular | Advanced |
| --- | --- | --- |
| Understand | all steps, one card at a time | the same cards plus an "Advanced example" card |
| Practice | Practice Studio, core version | Practice Studio, challenge version |
| Apply | word problem (guided), scenario, create | scenario, reasoning, create; hints stay available |
| Reflect | same questions, sentence frame open | same questions, sentence frame folded |
| MSTAR | 4 items | 4 other items, multi-step |
| Games | round set A | round set B |

**Help me** (one button, one tray, both levels) holds the adaptations: read aloud, bigger text, sentence starters, word
bank, fewer questions, and two or three lesson tips written for that level. Never use disability, language-level or
support-tier labels on a student page.

## Layout rule

At 1366 x 650 the question, the place to work and the Check button are on screen together in every stage and level.
At 390 px nothing scrolls sideways and every target is at least 44 px (inline word links excepted).

## Lesson data: `data/math-studio/plus/<lesson>.json`

Every student-facing string has a Spanish partner (`xEs`). Omit `xEs` only when the text is numbers and symbols.

```jsonc
{
  "lesson": "7-4",
  // The key idea as 2-4 short steps. At least one step has a figure; add one wherever it helps.
  "idea": [{ "en": "", "es": "", "figure": { "kind": "numberLine" } }],
  // Advanced worked example: harder numbers or a new situation, 3-5 lines, with a figure or frames.
  "advanced": {
    "title": "", "titleEs": "", "ask": "", "askEs": "",
    "lines": [{ "en": "", "es": "" }],
    "frames": [{ "at": 1, "figure": {} }]          // same shape as visuals/<lesson>.json frames
  },
  // 2-3 tips a level. Regular: how to start, what to look at. Advanced: how to check or extend. Never an answer.
  "tips": { "regular": [{ "en": "", "es": "" }], "advanced": [{ "en": "", "es": "" }] },
  // Spanish for words drawn inside this file's figures (axis names, point labels) that the shared list
  // data/math-studio/figure-labels-es.json lacks. The gate names every missing one.
  "labelsEs": { "greater": "mayor" },
  "starters": [{ "en": "I know ___ because ___.", "es": "" }],   // 2-3 sentence starters
  "mstar": { "regular": [], "advanced": [] },                    // exactly 4 items each, see below
  "game": { "regular": [], "advanced": [] }                      // exactly 8 rounds each, see below
}
```

Figures use the kinds in `engine/core/small-group-build-figures.js`; look at `data/math-studio/visuals/*.json` for
worked samples. A figure on a question shows the givens, never the answer.

### MSTAR items

Modelled on the public MSDE Grade 6 blueprint (`access-teacher/predictive/mstar/blueprints.js`, `math-6`): 1-point
machine-scored items (multiple choice, multiple select, technology-enhanced) and 3- or 4-point constructed responses for
Reasoning and Modeling. They are original practice items "in the style of" the test; never say they are real test items.

Each level has 4 items, in this order: (1) `mc` or `num`, Content; (2) `ms`, Content; (3) `tool`, or `two` when no tool
fits the skill, Content or Modeling; (4) `cr`, Reasoning or Modeling, 3 points (Regular) or 4 points (Advanced).

Common fields: `id` (`r1`-`r4`, `a1`-`a4`), `kind`, `claim` (`content|reasoning|modeling`), `points`, `prompt`,
`promptEs`, `explain`, `explainEs`, optional `figure`, and `verify`.

| kind | fields |
| --- | --- |
| `mc` | `choices` (4), `choicesEs`, `correct` (index), `why` (per choice, `""` for the key), `whyEs` |
| `ms` | `choices` (5-6), `choicesEs`, `correct` (2-3 indexes), `why`, `whyEs`; the prompt says "Select the two…" or "Select all…" |
| `num` | `answer` (number), optional `tolerance`, `unit`, `unitEs` |
| `two` | `a` and `b`, each `{prompt, promptEs, choices, choicesEs, correct}` with 4 choices |
| `tool` | `tool`: a `vis-tools` spec (`line`, `plane`, `inequality`, `table`, `shade`, `bars`, `sort`), as in `visuals/*.json` |
| `cr` | `parts` (2-3 of `{en, es}`), `rubric` (`{pts, en, es}`, points add up to `points`), `sample`, `sampleEs`, optional `final` (number) |

`verify` is a list of arithmetic facts that prove the key, as strings with one `=`, `<` or `>`:
`["3/4 / (1/8) = 6", "-7 < -5"]`. Use `+ - * / ^ ( )`, numbers, `sqrt() abs() min() max() mean() median() gcd() lcm()`.
Every item has at least one, except a purely verbal one, which has `"verify": []` and `"verbal": true`.

Wrong choices come from real mistakes, are the same length and form as the key, and the key moves around.

### Game rounds

`{ "id": "g1", "q": "", "qEs": "", "a": "", "aEs": "", "wrong": [{ "t": "", "tEs": "", "why": "", "whyEs": "" }], "why": "", "whyEs": "", "verify": [], "figure": {} }`

Three wrong answers a round. `q` at most 90 characters, answers at most 22, readable at a glance. All eight rounds
practice this lesson's skill only, from easy to hard. `why` is one sentence. `figure` is optional.

Gate: `node tools/validate-math-studio-plus.mjs <lesson> …` (no ids = all 72). It checks shape, both languages (the
same numbers in each), every `verify` fact, that figures and tools draw and check, lengths, and sentence length.

## Writing for students

- Grade 4-5 reading level around grade 6 math words. Keep the lesson's math vocabulary exactly.
- One idea per sentence, most under 14 words. Question last, on its own.
- Say what to do with a verb: "Find", "Compare", "Place", "Write". No "utilize", "determine the following", "refer to".
- Name the units. Use names and places a Baltimore sixth grader knows; mix names.
- Plain, warm, no slang, no exclamation chains, no em dashes, no "Great job!" filler.
- Spanish is natural Latin American Spanish with tú, same numbers, same meaning.
