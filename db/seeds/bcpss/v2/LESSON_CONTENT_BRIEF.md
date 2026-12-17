# Writing lesson records

Each BCPSS unit has one file, `lesson-content/<unitId>.mjs`, with one record for every row of that unit in
`curriculum-map.mjs`, in the same order. A row is a real lesson, question, week or objective from the curriculum the
district teaches. The record is the language lesson that goes with it. `functions/_lib/bcpss/lesson-generator.js` turns
each record into the six steps, the newcomer path, the exit check and the teacher card.

Full example: `lesson-content/g1-math-u2.mjs`. Contract: `lesson-record-checks.mjs`.

Check your work: `node tools/validate-bcpss-lesson-content.mjs <unitId> [unitId …]`

## The one rule that matters

A teacher who taught row N today must recognise today's content in record N: the same math, the same book and question,
the same investigation, the same history. If a record could sit under a different row, it is too general. Neighbouring
rows must not repeat each other's goal, example numbers, question or checks.

## Fields

| Field | What to write |
| --- | --- |
| `ref` | Copy the row's `ref`. |
| `t` | A 6–70 character lesson title, only when the row is a `question`, a `standard`, has `parts`, or its title does not fit. The validator says when. Name the content: “Why the Fox's Tail Saves Him”, not “Language Practice 2”. |
| `goal` | A verb phrase that finishes “I can …”. 12–110 characters, no period, plain words. It is the content goal of this row. |
| `fn` | `name`, `describe`, `sequence`, `retell`, `compare`, `explain`, `justify` or `ask`: what students do with language. Vary it across the unit. |
| `words` | Exactly 3 words this lesson needs. Use a plain string for a term on the unit's own word cards (`units/<unitId>.mjs`, `vocab[].term`, exact spelling) when it truly fits. Otherwise write `[term, part of speech, meaning, example, Spanish, cognate, emoji, picture clue]`. |
| `model` | One true sentence about this lesson's content, split into 3–6 parts with `\|`. Students rebuild it. Split at natural joints: before “because”, “so”, “when”, “but”, “and”. |
| `say` | `[question, sentence frame with ___, model answer]`. The question must not be answered by `model`: use a new number, character or case. The model answer fits the frame and gives a reason or example. |
| `do` | One partner activity. Pick the shape that fits the content and vary it (below). |
| `act` | 3–4 short commands a child can follow with their body, hands or a classroom object, about this lesson's content. A newcomer can do them without reading. |
| `check` | 2–3 rows of `[question, right answer, wrong, wrong, why]`. Right answer first; the page shuffles. They test this lesson's idea, with new examples. |
| `watch` | One sentence for the teacher: a mistake students really make here and what to do about it. |

`do` shapes:

- `{ sort: [["Group name", ["card", …]], ["Group name", […]]] }` 2–3 groups, 6–10 cards in all
- `{ title: "…", steps: ["First, …", …] }` 4–6 steps with only one sensible order
- `{ fix: [["sentence with a mistake", "best fix", "other", "other", "why"], …] }` 2–3 rows; the mistake is about the content
- `{ labels: ["Left", "Right"], match: [["a", "b"], …] }` 4–6 pairs, every pair clearly one-to-one
- `{ talk: [["prompt", "starter with ___", "follow-up question"], …] }` 3–4 cards
- `{ build: [["recount", ["re", "count"], "count again"], …] }` 3–5 words; the parts must join to the exact word

No shape more than half the time in a unit.

## Words

- The meaning never uses the word itself. The example always does. 8–130 characters each, at the grade's reading level.
- Spanish is what a school in the United States would use. `cognate` is `true` (looks alike, same meaning), `partial`
  (one part looks alike), `false_friend` or `none`. Check it: “suma / sum” true, “row / fila” none.
- The picture clue describes something a child could see. Do not write “a picture of”.

## Accuracy

- Work out every number twice. The validator recomputes plain equations, but not word problems, units, graphs or tables.
- Use only facts you are sure of. If you are not sure, choose a safer fact.
- Every wrong choice must be wrong, and every right answer must be the only right one.
- The right answer must not stand out: keep the three choices about the same length and style. Write wrong choices that
  match mistakes students make, never silly ones.
- Books: write about what happens and what the question asks. Never quote a book, poem, song or speech still under
  copyright, and never invent a quotation, page number or line. If you do not remember a detail of a book for certain,
  ask students to point to their own copy and write about what you do know.
- Publisher material: the row's title and number are references. Do not copy activities, problems or teacher text.
- History: name people and nations exactly. Say “enslaved people”, not “slaves”. Never ask students to act out
  violence, enslavement, or someone's sacred practice, or to argue that an injustice was right.

## Voice

Speak to the student. Reading level: K = 3–7 word sentences, grades 1–2 short simple sentences, 3–5 clear compound
sentences, 6–8 academic but plain. Use real things; Baltimore and Maryland places are welcome when they are true.

Never use: the unit's own title pasted into a sentence, “this unit”, timers, “ESOL”, “warrant”, “syntax”, “academic
language”, “tier 2”, “delve”, “unlock”, names of websites, or em dashes. Use straight apostrophes inside code strings or
curly ones consistently, and “curly quotes” for words being quoted.
