# Family Math Studio v3.0: lesson-keyed content contract

Why: until v3.0 the family homework page took its Learn-stop co-learning content (bridge, Socratic prompts, worked example, transfer
problem, spot-the-glitch, spiral check, kitchen-table prompt) from a UNIT-level topic bank (`TOPIC_CO_LEARNING_BANK`) with a
`"ratios"` default. 89 of 166 pages printed another lesson's content (a smoothie ratio on a percent page, "Jordan says 3:5" on an area
page). A unit cannot choose a lesson's story. v3.0 removes the bank and the default: **a lesson with no authored `v3` block fails the
build.** Working copies of the two briefs: `docs/family-homework-v3/brief-content.md`, `brief-design.md`.

## Where it lives

`data/family-homework-notes/<id>.json` gains ONE new top-level key, `v3`. Nothing else in the file changes. Existing keys that v3 REUSES
(do not re-author them): `bigIdea`, `learningTonight`, `conceptSteps`, `watchFor`, `tryTogether`, `stuckTips` (`say` becomes the
Socratic prompts), `bridge` (`class` = "in class today", `before` = "how you may have learned it", `why`), `corner`, `basicPractice`,
`vocabulary` (Part 2), and the lesson `config.json` (`title`, `standard`, `vocabulary`, `launch.conceptIntro.iDo` = the worked example).

## Shape (every `{en, es}` has both languages; Spanish is natural US Spanish, see `docs/family-homework-v3/es-style-guide.md`)

```jsonc
"v3": {
  "version": 1,
  "kind": "math",                       // "math" | "mindset" (Unit 10 "Math is ..." lessons use "mindset": no model, no transfer/spiral)
  "topicKey": "percent-find-whole",     // lowercase-kebab slug that names THIS lesson's idea; unique across lessons
  "standardPlain": { "en": "", "es": "" },  // one friendly sentence for config.standard. The CODE is never authored here; it comes from config.standard.
  "hook": {                             // "The Spark": a 20-second question in the family's world, answered by the end. SAME story/numbers as bigIdea + worked example.
    "style": "price-tag",               // price-tag | recipe | scoreboard | map | ticket | receipt
    "en": "", "es": "",                 // the mystery, <= 40 words, ends in a question
    "guess": { "en": "", "es": "" },    // estimate-first prompt ("more or less than $42?")
    "reveal": { "en": "", "es": "" }    // shown after a first try; names the answer + one reason
  },
  "classModel": { "name": { "en": "the 10% stepping stone", "es": "el peldaño del 10%" } },  // the lesson's own model/method name, used in headings and alt text
  "model": {                            // data -> SVG (assets/design/family/art/math-models.mjs). kind "none" only for mindset lessons.
    "kind": "tape",                     // tape | doubleline | ratiotable | area | grid | numberline | coord | barplot | fraction | balance | order | kcf | gcf | none
    "data": { },                        // shape per kind below, built from the lesson's OWN numbers
    "alt": { "en": "", "es": "" }       // a real text alternative describing the math, mentions the numbers
  },
  "transfer": {                         // ONE new-context problem (not tonight's story). Omit for mindset.
    "stem": { "en": "", "es": "" },
    "choices": [ { "en": "", "es": "", "correct": false, "misconception": "multiplied-instead-of-divided" }, ... 3 choices, exactly one correct ],
    "reasoning": { "en": "", "es": "" },
    "calc": { "expr": "27 / 0.30", "value": 90, "unit": "$" }   // recomputed by validate:family-math; the correct choice must show `value`
  },
  "glitch": null,                       // REQUIRED object on "-part2"/"-part3" pages, null elsewhere:
                                        // { "scenario":{en,es}, "steps":[{en,es,isGlitch}, x3 exactly one glitch], "fix":{en,es}, "frame":{en,es},
                                        //   "calc": { "expr": "...", "value": n } }   // checks the CORRECT step
  "spiral": [                           // exactly 2 items, from lessons that are genuinely EARLIER in the sequence
    { "from": "4-3", "q": { "en": "", "es": "" }, "options": ["", "", ""], "correctIdx": 0, "exp": { "en": "", "es": "" },
      "calc": { "expr": "0.25 * 80", "value": 20 } }
  ],
  "kitchenTable": { "en": "", "es": "" },     // household-object challenge, <= 5 minutes of setup, no pencil needed to talk
  "vocab": [                            // 3-6 entries, one per term the page shows (term must match a vocabulary term, EN)
    { "term": "Whole",
      "example": { "en": "", "es": "" },      // uses THIS page's story or is labeled "A different situation:"
      "nonExample": { "en": "", "es": "" },
      "frame": { "en": "The whole is ___ because ...", "es": "..." } }   // a real sentence frame about THIS idea; never "I can use <term> to explain why"
  ],
  "confused": [                         // exactly 3 rounds, escalating; the "Confused Grown-Up" says a believable wrong answer for THIS lesson
    { "wrong": { "en": "42 times 0.6 is 25.2, so the whole is 25.2.", "es": "" },
      "coach": { "en": "Should the whole be bigger or smaller than the part?", "es": "" },   // an open question, no answer inside
      "why":   { "en": "", "es": "" },
      "misconception": "multiplied-instead-of-divided",
      "calc": { "expr": "42 / 0.6", "value": 70 } }
  ]
}
```

### `calc`

`expr` uses only numbers, `+ - * / ( )` and `^`; `validate:family-math` evaluates it with exact rational arithmetic
(`scripts/lib/rational.mjs`) and requires it to equal `value` and the correct answer text to contain `value` (thousands separators,
`$`, `%` and trailing units tolerated). Money rounds to cents. `calc` is how the build proves an answer without parsing prose.

### `model.data` by kind (all labels are `{en, es}` unless a plain string is safe in both languages, e.g. "$42")

| kind         | data                                                                                                                                                  |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tape`       | `{ parts, highlight, partLabel, wholeLabel, blockLabel, unknown: "whole"\|"part"\|null }` (equal blocks; `highlight` of `parts` blocks form the part) |
| `doubleline` | `{ top: { label, ticks: [..] }, bottom: { label, ticks: [..] }, unknown: [indexes] }`                                                                 |
| `ratiotable` | `{ headers: [a, b], rows: [[x, y], ...], unknownCells: [[row, col]], arrows: [{ from, to, label }] }`                                                 |
| `area`       | `{ shape: "rectangle"\|"parallelogram"\|"triangle"\|"trapezoid", dims: { base, height, ... }, unit, cutAndSlide }`                                    |
| `grid`       | `{ rows, cols, filled, groupSize: 5\|10, label }`                                                                                                     |
| `numberline` | `{ min, max, step, points: [{ value, label, kind: "given"\|"unknown"\|"answer" }], unit }`                                                            |
| `coord`      | `{ xmax, ymax, points: [{ x, y, label }], quadrants: false }`                                                                                         |
| `barplot`    | `{ categories: [{ label, value }], unit }`                                                                                                            |
| `fraction`   | `{ parts, shaded, label }`                                                                                                                            |
| `balance`    | `{ left: [..], right: [..], unknown }`                                                                                                                |
| `order`      | `{ steps: [{ rule: "start"\|"P"\|"E"\|"MD"\|"AS", expr }] }` — the expression rewritten one step per line; every line must equal the first (exact arithmetic), rules walk the ladder downward |
| `kcf`        | `{ dividend, divisor }` — each a whole number, a fraction ("3/4") or a mixed number ("1 1/2"); drawn as the problem, both numbers as fractions (only when something converted), Keep / Change / Flip, then multiply across and simplify |
| `gcf`        | `{ a, b }` — two whole numbers from 2 to 200; the renderer computes everything else. Drawn as two panels: "List the factors" (every factor of each number, shared ones filled in both rows, the greatest ringed, caption with the shared list and the GCF) and "Prime factors" (each number as prime circles, shared primes filled and joined to their partner, result box multiplying them). Hands-on: tap the shared factors, then the greatest; then match shared primes across the rows to build the product. GCF 1 keeps the picture without the hands-on panel |
| `none`       | `{}`                                                                                                                                                  |

## Rules the gates enforce

- No string of 60+ characters appears on more than 3 lessons (UI chrome allow-listed). Base lesson and its `-part2` are different sessions.
- Ratio signatures (smoothie, compost, "Jordan says 3:5", "keep the taste/color the same") appear only on ratio lessons.
- `hook`, `bigIdea`, `model` and `transfer`-contrast use ONE story; no hint 1 or 2 states an answer; the Socratic ("Ask") prompts contain no answer.
- Spiral `from` ids are earlier than the lesson (by unit, then lesson number) and exist.
- English family-facing text is grade 5 or lower (math vocabulary defined on the page excepted); no brands, no real people, no timers,
  no "co-pilot/engine/enterprise" words, SPED labels never appear.
- Spanish: `el total` for the whole (Reveal glossary), `tú` for the student, `ustedes` for adults, `60%` with no space.
- Unit 10 ("Math is ...") uses `kind: "mindset"`: hook, classModel, kitchenTable, vocab (mindset words), confused (self-talk
  misconceptions such as "if I am stuck I am bad at math"); `transfer`, `spiral`, `model.kind: "none"`.

## Tonight's Game

The main way in to a lesson's family practice, about seven minutes, for two people or one. Code: `assets/family-studio/game*.mjs`
(`game-entry.mjs` adds the button to the hero, `game-deck.mjs` deals, `game-rounds.mjs` plays, `game-end.mjs` closes). It downloads on
the first tap and writes no math of its own: every question, answer, mix-up and explanation is the lesson's own.

- **Shape:** mystery and a guess (`v3.hook`) → two rounds → one team question (`v3.transfer`) → the mystery solved → a small celebration
  and the kitchen-table challenge.
- **Rounds:** Truth or Trick, Straight Face, Pop the Tricks, Change My Mind, Secret Word (`v3.vocab`) and Broken Step
  (`v3.glitch`). The first four use the lesson's own questions (`basicPractice` and power-up), always shown whole, with every choice listed. `v3.confused` is not
  used: its lines lean on the worked example and cannot be judged alone. Pairs rotate by lesson, so a session and the one after it do not play the same pair. A replay deals a new game.
- **Feel** (`game-fx.mjs`): short synthesized sounds, a phone buzz, confetti, and a sealed answer the family opens at the end. Every one
  repeats something already in words. A speaker button turns sound off (`fs_game_sound_v1`); reduced motion turns movement off. No file downloads.
- **Where:** `playsGame(id)` in `shared/try-first.js`. Every unit has it; the Math at the table lessons keep their own front door.
  Unit 10 notes hold no questions, so its games read the multiple-choice problems already on the page (`game-page.mjs`).
  `?play=1` opens the game straight away; the hub's Tonight card uses it.
- **Rules:** optional and ungraded. No clock, score, streak or locked lesson. A wrong call shows why and moves on. The adult is never
  asked to know the math. Everything stays on the device (`fs_game_<id>`, `fs_game_tiles_v1`).
- **Done:** finishing the game marks tonight done on the hub and counts one family math night. It does not mark any problem solved.
