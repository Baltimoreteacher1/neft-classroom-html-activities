# ACCESS Practice Lab activity audit (before the picture-first upgrade)

Date: 2026-12-11. Scope: the assessment simulator at `/access-practice-lab/assess/<set>` (engine in
`access-practice-lab/src/acc/`), which delivers the 40 bank sets (320 items) and the two starter sets.

Method: `node tools/acc-activity-audit.mjs <out-dir> '<picks json>'` opens each sampled item in learning mode in
Chromium at 1280×800 and 375×812, records layout metrics, runs axe (WCAG 2.2 AA, serious and critical only) on the
canvas, and saves a screenshot. The screenshots are in git history at `245fceb47e` (`docs/activity-enhancements/before/`).

## What the bank carries (and what it does not)

- Domains: Listening 80, Reading 80, Speaking 80, Writing 80 items, split evenly across grades 3–5 and 6–8.
- Each item has a **practice band** (`meta.band`: early, building, strong). The bank states on purpose that bands are
  "practice bands, never WIDA levels". No item carries a WIDA proficiency level 1–6. The upgrade therefore drives
  its scaffold model from the band and does not invent level tags. Mapping used: early ≈ levels 1–2 support,
  building ≈ 3–4, strong ≈ 5–6.
- Item types: listening/multiple choice, multiple select, dropdown cloze, ordering, matching, category sort,
  constructed response, speaking response.
- Pictures: **none**. `image` is an allowed stimulus kind, but no item uses it.

## Scores (1 = poor, 5 = excellent)

| Sampled item                                      | Clarity | Picture support | Interaction | Feedback | Scaffold fit | Access. | Delight |
| ------------------------------------------------- | ------- | --------------- | ----------- | -------- | ------------ | ------- | ------- |
| Listening 3–5 early, choice (b35-listen-01 q1)    | 2       | 1               | 2           | 3        | 2            | 4       | 1       |
| Listening 3–5 early, ordering (b35-listen-01 q2)  | 2       | 1               | 2           | 3        | 2            | 4       | 1       |
| Listening 3–5 strong, matching (b35-listen-04 q5) | 2       | 1               | 2           | 3        | 3            | 4       | 1       |
| Listening 6–8 early (b68-listen-01 q2)            | 2       | 1               | 2           | 3        | 2            | 4       | 1       |
| Listening 6–8 strong, sort (b68-listen-03 q8)     | 2       | 1               | 3           | 3        | 3            | 4       | 1       |
| Reading 3–5 early, ordering (b35-read-01 q1)      | 2       | 1               | 2           | 3        | 2            | 4       | 1       |
| Reading 3–5 building, sort (b35-read-01 q4)       | 2       | 1               | 3           | 3        | 3            | 4       | 1       |
| Reading 6–8 strong, multi-select (b68-read-01 q3) | 3       | 2               | 2           | 3        | 4            | 4       | 1       |
| Speaking 3–5 early (b35-speak-01 q1)              | 2       | 1               | 3           | 2        | 1            | 4       | 1       |
| Speaking 6–8 strong (b68-speak-05 q1)             | 2       | 2               | 3           | 2        | 3            | 4       | 1       |
| Writing 3–5 early (b35-write-01 q1)               | 2       | 1               | 2           | 3        | 1            | 4       | 1       |
| Writing 6–8 strong (b68-write-04 q1)              | 3       | 2               | 2           | 3        | 3            | 4       | 1       |
| **Average**                                       | **2.2** | **1.3**         | **2.3**     | **2.8**  | **2.4**      | **4.0** | **1.0** |

Picture support at the strong band scores 2, not 1: text-only items are close to real test items there.

Measured facts behind the scores:

- **0 pictures** on all 12 sampled items. 18 stimuli in the bank describe pictures in words ("Look at the four scenes
  below", "Picture 1: …", "Imagine this scene") and show none.
- **30–41 interactive controls** are on screen before the student answers anything (desktop). The tool row alone has 14
  buttons, plus 8 question dots, 3 support buttons and 4 action buttons.
- On desktop the question stem starts at y≈540 px, below a page title and a second, duplicate set title. On a 375 px
  phone it starts at y≈760–1100 px: the student scrolls past the title, the tools disclosure, the audio panel and the
  dots before seeing the question.
- axe (serious/critical) on the canvas: **0 violations** on all 12. Keyboard paths for ordering, matching and sorting
  already exist. No horizontal overflow at 375 px.
- Page error in source mode on every load: `Failed to resolve module specifier "web-vitals"` (the import map does not
  list it in the local static server). Pre-existing and outside the canvas; noted, not fixed here.

## Top ten problems, ranked by student impact

1. **No visual support anywhere.** A level-1 newcomer must decode every word of the stem and every option. Nothing lets
   them show understanding through the picture. (All domains.)
2. **Prompts point at pictures that do not exist.** "Look at the four scenes below" (b35-speak-01), "Use the four
   pictures to write a story" (b35-write-02), "Picture the garden as a large rectangle…" (b68-write-03). The student
   reads a description of a picture instead of a picture: the language load is higher than intended, the opposite of
   what the item was written for.
3. **The question is far from the top.** Two titles, a two-row tool bar and the dots come first. On a phone the
   question is two screens down.
4. **Everything is visible at once.** Highlighter colours, line reader, zoom, cross-out, mark, three supports, Back,
   Check, Next, Review all. No single obvious next action; three buttons look primary on a phone.
5. **The same scaffolds for every band.** An early-band item and a strong-band item get the identical screen. Sentence
   frames sit behind a button labelled "2. Language support" for everyone; nothing fades with proficiency.
6. **Feedback is text only and does not point at the evidence.** "Not yet." plus a paragraph. The passage or
   transcript sentence that holds the answer is never shown.
7. **Speaking looks like equipment, not a conversation.** A microphone panel comes first; the prompt is a wall of
   text in the left pane; there is no partner, no frame or key words at the early band, and no model to compare with.
8. **Writing is a blank box.** No word bank or sentence builder at the early band, no planning help at higher bands;
   the self-checklist only appears after "Check".
9. **Listening controls are unclear.** A disabled "Stop" button and five dots with no meaning sit beside Play; the
   playing state is a text change only.
10. **Support labels are jargon.** "Strategic clue", "Language support", "Mentor model" mean little to a grade-3
    newcomer.

## Priorities this audit sets

1. Pictures where the item already describes one (problem 2) and picture cards where options are concrete (problem 1).
2. A calmer item shell: question first, tools behind one disclosure, one primary action (problems 3, 4).
3. A band-driven scaffold model (problem 5) that also decides what learning mode and test simulation show.
4. Evidence-pointing feedback (problem 6), then the speaking and writing flagships (problems 7, 8).

Where this differs from the brief: the brief asks for scaffolds by WIDA level 1–6. The bank has no such tag and says
so deliberately, so the model keys off the existing practice band. The brief's "home-language gloss" can only be
Spanish: the lab decided on 2026-10-21 (and Joel confirmed for this engine) that locales are English and Spanish only.
