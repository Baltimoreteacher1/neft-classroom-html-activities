# WIDA Practice Tests — content contract (v2, matches the ACCESS Online 2026–27 design)

Full practice forms in the ACCESS for ELLs Online format, one folder per grade-level cluster:
`content/wida/<cluster>/{form,listening,reading,speaking,writing}.json` for clusters `1`, `2-3`, `4-5`,
`6-8`, `9-12`. Kindergarten ACCESS is a paper, one-on-one kit; the hub explains that.

Every item, passage, picture and script is ORIGINAL to The Language Page. The forms follow the published
design of ACCESS Online (WIDA 2020 standards; the 2020–21 ACCESS Online technical report; WIDA's
"Preparing Students for ACCESS Online" and sample-item scripting, revised 9/2026), never secure test
content. Do not use WIDA's character names (the test administrator and model student here are our own).
Validate with `node tools/validate-wida-practice.mjs`.

## The design the player reproduces

**Listening and Reading** — folders of 3 items on one theme, items in rising order of difficulty.
Folder difficulty: `A` targets PL 1–3 (items 1, 2, 3), `B` targets PL 2–4 (2, 3, 4), `C` targets PL 3–5
(3, 4, 5). Stages 1 and 2 are the two `entry` folders, both Standard 1 (`SIL`), items 1, 2, 3 then 2, 3, 4.
After every folder the player re-estimates the level: ≥ 5.0 → the next stage's `C` folder, ≤ 2.5 → `A`,
otherwise `B`. Every later stage has an `A`, a `B` and a `C` folder on the SAME standard (and usually the
same theme family), so the order of standards is the same for everyone.

| Domain    | Stages                  | Folders in the bank | A student sees | Early stop                                   |
| --------- | ----------------------- | ------------------- | -------------- | -------------------------------------------- |
| Listening | 8 (2 entry + 6 routed)  | 2 + 6×3 = 20        | 24 items       | still ≤ 2.5 after stage 6 → stops (18 items) |
| Reading   | 10 (2 entry + 8 routed) | 2 + 8×3 = 26        | 30 items       | still ≤ 2.5 after stage 8 → stops (24 items) |

Answer choices: Listening always 3 (mostly pictures). Reading: clusters 1 and 2-3 always 3; clusters 4-5
and up 3 choices for items targeting PL 1–2 and 4 choices for PL 3–5. Item types: `mc` (text choices) and
`picture` (each choice is a picture with a short label). Routed stages 3+ must cover all four content
standards (`LoLA`, `LoMa`, `LoSc`, `LoSS`); `SIL` may appear again.

**Speaking** — 3 folders on one theme each (one `SIL`, one `LoMa` or `LoSc`, one `LoLA` or `LoSS`), each
with three tasks: `pl1` (describe what is happening in a picture), `pl3`, `pl5`. Tier A takes `pl1` + `pl3`
in each folder (6 tasks), Tier B/C takes `pl3` + `pl5` (6 tasks), Pre-A takes the three `pl1` tasks. The
test administrator gives the input and asks; the model student first answers a parallel `modelQuestion`.

**Writing** — Tier A: 2 tasks, task 1 `LoLA`, task 2 `LoSc`, aimed up to PL 3. Tier B/C: 2 integrated
tasks, task 1 `LoLA`+`LoSS`, task 2 `LoMa`+`LoSc`, aimed up to PL 5. Clusters 1 and 2-3 write in a paper
booklet (`writingMode: "paper"`); 4-5 and up type (`"keyboard"`).

**Grades 6-8 Writing** is three picture-sequence tasks per tier instead of the two core tasks (the validator
enforces this for cluster `6-8` only). Each task has `"format": "sequence"` and a numbered-panel SVG as
`picture`: a seed growing into a tree (6 panels), then two shade investigations (ice, then water; 4 panels
each, open vs. closed shade with thermometer readings). Standards are `LoSc`, optionally with `LoMa`.
Students describe what is happening in each panel; Tier B/C also calculate, explain and predict. Sequence
tasks have lower source-word minimums (`SW_MIN.writeSeq`) because the pictures carry the input.

## Files

`form.json`

```jsonc
{
  "cluster": "6-8",
  "grades": ["6", "7", "8"],
  "title": "Grades 6–8 Practice Form",
  "writingMode": "keyboard",
}
```

`listening.json` / `reading.json`

```jsonc
{
  "practice": [Item],                  // 1–2 sample items shown before the test (Listening practice items carry `script`)
  "folders": [Folder]                  // 20 (Listening) or 26 (Reading)
}
```

**Folder**

```jsonc
{
  "id": "68-l-s3-b",                   // unique; cluster prefix (1-, 23-, 45-, 68-, 912-)
  "stage": 3,                          // 1..8 Listening, 1..10 Reading
  "level": "B",                        // "entry" (stages 1–2) | "A" | "B" | "C"
  "standard": "LoSc",
  "theme": "Testing Paper Towels",
  "intro": "Listen to a class plan a science test.",
  "picture": { "svg": "pictures/wida/68-paper-towels.svg", "alt": "…" },   // optional, or { "emoji": [..], "alt": "…" }
  "script": ["Teacher: …", "Girl: …"], // Listening only; plays once after the student presses Play
  "passage": { "title": "…", "paragraphs": ["…"] },   // Reading only
  "items": [Item, Item, Item]          // exactly 3, targetLevel rising as above
}
```

**Item**

```jsonc
{
  "id": "68-l-s3-b-1",
  "type": "mc", // mc | picture
  "stem": "Why does the class test the paper towels?",
  "audio": ["Teacher: …"], // Listening, optional: a short segment played before this item
  "options": [{ "id": "a", "text": "…", "emoji": "🧻" }],
  "answer": "b",
  "targetLevel": 3,
  "keyUse": "explain", // narrate | inform | explain | argue
  "rationale": "The teacher says they want the towel that holds the most water.",
}
```

`speaking.json`

```jsonc
{
  "folders": [
    {
      "id": "68-s-1",
      "standard": "SIL",
      "theme": "A New Student",
      "intro": ["Narrator: …"], // the test administrator sets the scene
      "picture": { "svg": "…", "alt": "…" },
      "tasks": [
        {
          "id": "68-s-1-pl1",
          "level": "pl1",
          "targetLevel": 1,
          "keyUse": "inform",
          "modelQuestion": "…",
          "modelResponse": "…",
          "prompt": "…",
          "responseSeconds": 30,
          "lookFor": ["…", "…"],
          "exemplars": { "1": "…", "2": "…" },
        },
        {
          "id": "68-s-1-pl3",
          "level": "pl3",
          "targetLevel": 3,
          "…": "…",
          "exemplars": { "2": "…", "3": "…", "4": "…" },
        },
        {
          "id": "68-s-1-pl5",
          "level": "pl5",
          "targetLevel": 5,
          "…": "…",
          "exemplars": { "4": "…", "5": "…", "6": "…" },
        },
      ],
    },
  ],
}
```

`writing.json`

```jsonc
{ "tierA": [WritingTask, WritingTask], "tierBC": [WritingTask, WritingTask] }
```

**WritingTask**: `id`, `tier` ("A" | "BC"), `standards` (["LoLA"] / ["LoSc"] for Tier A;
["LoLA","LoSS"] / ["LoMa","LoSc"] for Tier B/C), `keyUse`, `title`, `directions`, `stimulus` [strings],
`picture` (optional), `model` (optional sentence starter or model shown with the input), `prompt`,
`planning` [2+], `suggestedMinutes`, `anchors` (three consecutive levels: Tier A within 1–4, Tier B/C
within 2–6), `checklist` [3+].

## Kindergarten (`content/wida/K/kinder.json`)

WIDA ACCESS for Kindergarten (redesigned 2025–26) is one-to-one and paper-based: a test administrator reads a
storybook aloud, then gives Listening and Speaking together (pointing items in rounds with spoken answers the
adult scores Meets / Approaches against an EXPECT box), then Writing (an unscored drawing warm-up, the child's
name, two sets of three PL 1 items, two sets of three PL 2 items, one extended PL 3–5 task), then Reading
(pointing). There are no tiers; the adult tallies at stopping points and stops a domain at the child's limit.
Our practice uses its OWN story and art (never the test's community-garden storyline).

```jsonc
{
  "cluster": "K", "title": "Kindergarten Practice", "theme": "…",
  "story": { "title": "…", "pages": [ { "text": "…", "picture": { "svg"|"emoji", "alt" } } ] },   // 6–10 pages
  "listenSpeak": {
    "model": { "say": "Let's point to the …", "options": [Choice x3+], "answer": "b" },   // practice, unscored
    "rounds": [   // 3–4 rounds; each = listening items then speaking items; a stop check after each round
      { "id": "K-ls-1", "listening": [PointItem x3–4], "speaking": [SpeakItem x1–2], "stopIfFewerThan": 2 }
    ]
  },
  "writing": {
    "warmup": { "say": "Draw yourself here." },
    "name": { "say": "Write your name here." },
    "sets": [ { "id": "K-w-1", "level": 1, "items": [WriteItem x3], "stopIfFewerThan": 1 } ],   // two level-1 sets, then two level-2 sets
    "extended": { "id": "K-w-ext", "say": "…", "picture": {…}, "starter": "I like …", "wordBank": ["…"], "anchors": { "2": "…", "3": "…", "4": "…" } }
  },
  "reading": { "model": PointItem, "sets": [ { "id": "K-r-1", "items": [PointItem x3], "stopIfFewerThan": 2 } ] }   // 3–4 sets, rising
}
```
**PointItem** `{ id, say, picture?, options: [ {id, text, emoji|svg} ] (3–4), answer, targetLevel 1–5, rationale }`
(Reading `say` asks the child to point to a word or sentence; options are printed words/sentences, `emoji` optional.)
**SpeakItem** `{ id, say, picture?, expect, targetLevel 1–5, exemplars: { "meets": "…", "approaches": "…" } }`
**WriteItem** `{ id, say, picture?, expect, prompt?: "Say 'bag.' Now write the word 'bag' here." }`
