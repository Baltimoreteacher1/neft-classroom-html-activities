# Learning Cycle research instruments

**Status:** drafted 2026-12-01, never administered, not validated. A content teacher must check each task before use.
All tasks are original. They are kept out of the student lessons so a learner has not seen them. Do not publish
completed forms.

## Rubrics (score each response on all three; do not add them together)

| Score | A. Content | B. Reasoning | C. Language of the task |
| --- | --- | --- | --- |
| 0 | No answer, or off the question | No reason | Words or fragments that do not yet form an idea |
| 1 | A relevant idea with a major error | A reason that repeats the claim or does not connect | Ideas stated one by one; a reader must guess the links |
| 2 | Correct idea with a gap | A relevant reason with a gap | Ideas linked (because, but, first); meaning clear in most places |
| 3 | Correct and complete | Reason shows why, using the model, property, data or text | Linked and organised for the purpose, with precise subject words |

Score meaning, not accent, dialect or spelling. Score a home-language response on A and B by a reader of that
language; score C only for the language the task assesses and mark it not observed otherwise.

## Forms

Each lesson has two parallel forms (P1, P2) for baseline and post, one transfer task and one delayed task. Give half
of the classes P1 first and half P2 first. Read directions aloud on request; offer no frames or word banks.

## Equivalent expressions (m6-equivalent-expressions)

| Form | Task |
| --- | --- |
| P1 | Is 4(k + 5) equivalent to 4k + 20? Explain how you know. |
| P2 | Is 6(p + 3) equivalent to 6p + 18? Explain how you know. |
| Transfer | A club buys 7 kits. Each kit has a book that costs b dollars and a pen that costs 2 dollars. One student writes 7b + 2. Is that the total cost? Explain. |
| Delayed | Write an expression equivalent to 8y + 12 that uses parentheses. Explain why they are equivalent. |

## Particle motion (sc6-particle-motion)

| Form | Task |
| --- | --- |
| P1 | A tea bag colours warm water faster than cold water. Explain why using particles. |
| P2 | Perfume is noticed sooner in a warm car than in a cold car. Explain why using particles. |
| Transfer | Sugar is dropped into two glasses at different temperatures without stirring. Predict what you will see and explain. |
| Delayed | Plan a fair test of whether temperature changes how fast a smell spreads. Say what you change, what you keep the same, and what you expect and why. |

## Character change (la6-character-resilience)

| Form | Task |
| --- | --- |
| P1 | Original passage: 'Mateo stayed by the door while the others joined the circle. When the coach asked for a volunteer, Mateo studied the floor. By the last week he was the first to step forward, and he showed a new player where to stand.' How does Mateo change? Use two details. |
| P2 | Original passage: 'Rosa folded her poem into a small square and kept it in her pocket all morning. At the reading, her hands trembled, but she unfolded the paper. Afterward she asked if she could read another one next month.' How does Rosa change? Use two details. |
| Transfer | Original passage: 'Grandfather said the new phone was not for people like him and left it in the drawer. One night he asked his granddaughter to show him one button. In spring he sent the whole family a photograph of his tomatoes.' What changes in him, and what shows it? |
| Delayed | Choose a character from something you have read in class. Argue how that character changes, with two details. |

## Laws and fairness (ss6-hammurabi-fairness)

| Form | Task |
| --- | --- |
| P1 | An invented rule: 'A merchant who breaks a jar pays 1 coin. A servant who breaks a jar works 5 extra days.' Are the rules equal? Argue with evidence. |
| P2 | An invented rule: 'A guard who is late loses a meal. A captain who is late loses nothing.' Are the rules equal? Argue with evidence. |
| Transfer | Compare two classroom or community rules your teacher provides. Which treats people more equally? Use both. |
| Delayed | What can a written law code tell a historian about a society, and what can it not tell? Use one example from class. |

## Scoring sheet

One row per response. Keep names out; use the learner code.

```csv
learner_code,lesson,form,administration_date,response_language,help_requested,rater,content_0_3,reasoning_0_3,language_0_3,notes
```

For agreement, make one file per rubric and pair of raters, then run `node tools/cycle/irr.mjs scores.csv`:

```csv
item,rater_a,rater_b
1,2,2
```

## Teacher usability tasks (timed, think aloud)

1. Find the ESOL push-in plan for the mathematics lesson and download it.
2. Say what one learner needs next from the evidence view, and why.
3. Set that learner's language help and send the link.

Record time, wrong turns, and the teacher's words. Then the System Usability Scale.

## Accessibility script

Complete one lesson with keyboard only; with a screen reader (VoiceOver and NVDA); at 200% and 400% zoom; with
reduced motion and forced colours. Record every step that cannot be completed or is confusing. Not yet performed.
