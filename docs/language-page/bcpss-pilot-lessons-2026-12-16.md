# BCPSS pilot lessons: what changed, coverage and next steps

As of 2026-12-16. Four lessons, all waiting for a teacher's review. No classroom has used them yet.

| Lesson | Students decide | New task at the end | Why this task fits |
|---|---|---|---|
| `g1-ela-u2-l01` Grade 1 ELA | What helped the turtle most? | A porcupine and a fox | RI.1.2: use details from a short informational story. The story is original. |
| `g6-math-u2-l01` Grade 6 Math | Does 4 to 7 compare tomato plants to all the plants? | Cans and bottles, 3 and 5 | 6.RP.A.1: order, part to part and part to whole. Garden Bed Secrets is unchanged. |
| `g8-sci-u1-l01` Grade 8 Science | Does a force have to touch? | Two ring magnets that push apart | Contact and noncontact forces, and a measurement is not a force. |
| `g8-ss-u1-l01` Grade 8 Social Studies | Do Madison's words prove the states were safe? | The Tenth Amendment | D2.His.14 and D2.Civ.4: claim, source and context. Short public-domain quotations. |

Each lesson asks for a first idea, facts that help (and some that are true but do not help), an explanation, one change
after seeing a model, and a new task done alone. The content goal is the same at every level. Starter gets full
frames and may draw, say or use a home language. Core gets the start of each frame. Stretch gets a frame only on request.

## Before and after

| Grade 6 ratios, step 5 | |
|---|---|
| Before | "Say the ratio of bean plants to squash plants, then say the ratio of squash plants to bean plants." |
| After | "Kai says the ratio of tomato plants to all the plants is 4 to 7. Is Kai right?" Choose facts, explain, revise. |

| Grade 8 social studies, step 5 | |
|---|---|
| Before | "Tell a partner what “federalism” means and give one example." |
| After | "Madison wrote that national powers are few, so that proves the states were safe. Is that good reasoning?" |

## How checked

- Ratios: every answer is recomputed from the objects in the drawing (`tools/bcpss-pilot-lessons.test.mjs`).
- Quotations: compared word for word with the Avalon Project, Teaching American History and the National Archives.
- Spanish: taken from the unit's word cards or written as a draft. No fluent reviewer has checked it.
- Still needed from a person: science and history accuracy, alignment to the district map, Spanish, screen reader use.

## Adding the next lessons

1. Pick lessons from `bcpss-lesson-review-ledger.csv`. Start where "sameTaskInOtherUnits" is high.
2. Write `db/seeds/bcpss/v2/lessons-authored/<unit>.mjs` with `partial: true`. Lessons you do not write stay drafts.
3. In the `produce` step use `write_scaffold` with `decide`, `evidence` and `revise`. Add `feedback` for every wrong choice.
4. Give the `check` step new material. If another unit's title fits the task, rewrite it.
5. Run `node tools/validate-bcpss-lessons.mjs <unit>`, the pilot tests, then rebuild links, module facts and the ledger.
6. A teacher reviews each batch before the next one starts.

Suggested batches: the other 7 lessons in Grade 6 ratios; the other 9 in Grade 8 forces; Grade 1 ELA lessons 2 to 12;
Grade 8 social studies lessons 2 to 10. Then one unit per grade and subject.

## A small classroom check

Two classes, one lesson each, about 35 minutes. Use tallies only: no names, no recordings, no copied student work.

| Watch for | How to record it |
|---|---|
| Time to start | Minutes from opening the link until most students have made a first choice |
| Help needed | Tally: needed the task explained again, needed a word, needed neither |
| Quality of explanation | Tally: answer only, answer with a fact, fact connected to the answer |
| Success on the new task | Tally: first choice right or not, for each question |
| Changed thinking | Tally: changed the first idea after the facts, kept it |

Ask two questions at the end: What made you think? Where did you get stuck? These counts help improve the lesson.
They cannot show that the lesson caused learning gains.
