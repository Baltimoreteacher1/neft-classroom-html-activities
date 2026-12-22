# Misconception investigations

One file per unit, `unit-<n>.json` (Units 2–9). The player is `/curriculum/almost-right-lab/investigate/`.
Check a unit with `node tools/math-investigations.test.mjs <n>`; check everything with no argument.

Each item: a fictional student solves a problem and goes wrong at one step. The learner finds that step, repairs it,
explains the idea, and solves a transfer problem.

## File shape

```json
{ "unit": 3, "items": [ { ... } ] }
```

Two or more items per lesson, ids `3-3-a`, `3-3-b`. The two items in a lesson use two different `trap` ids.

## Item

```json
{
  "id": "3-3-a",
  "lesson": "3-3",
  "level": 1,
  "trap": "ratio-scaled-additively",
  "who": "Tavi",
  "title": "A bigger batch",
  "titleEs": "Una tanda más grande",
  "problem": "A salsa uses 3 tomatoes for every 2 peppers. Tavi has 12 tomatoes. How many peppers does Tavi need?",
  "problemEs": "Una salsa lleva 3 tomates por cada 2 pimientos. Tavi tiene 12 tomates. ¿Cuántos pimientos necesita?",
  "figure": {
    "t": "table",
    "hd": ["Tomatoes", "Peppers"],
    "rows": [
      [3, 2],
      [12, "?"]
    ]
  },
  "answer": "8",
  "verify": "12 / 3 * 2",
  "studentAnswer": "11",
  "checks": ["12 / 3 == 4", "3 * 4 == 12", "8 / 12 == 2 / 3"],
  "steps": [
    {
      "work": "The first batch is 3 tomatoes and 2 peppers.",
      "workEs": "La primera tanda es 3 tomates y 2 pimientos."
    },
    {
      "work": "I went from 3 tomatoes to 12 tomatoes, so I added 9.",
      "workEs": "Pasé de 3 tomates a 12 tomates, así que sumé 9."
    },
    {
      "work": "Add 9 peppers too: 2 + 9 = 11 peppers.",
      "workEs": "Sumo 9 pimientos también: 2 + 9 = 11 pimientos."
    }
  ],
  "errorStep": 1,
  "stepHelp": [
    "This step copies the recipe correctly.",
    null,
    "The addition 2 + 9 = 11 is correct. It only carries out the choice made one step earlier."
  ],
  "stepHelpEs": [
    "Este paso copia bien la receta.",
    null,
    "La suma 2 + 9 = 11 está bien. Solo sigue la decisión del paso anterior."
  ],
  "why": "A ratio compares by multiplying. 3 tomatoes became 12 tomatoes because there are 4 batches, so the peppers also need 4 batches.",
  "whyEs": "Una razón compara multiplicando. 3 tomates pasaron a 12 tomates porque hay 4 tandas, así que los pimientos también necesitan 4 tandas.",
  "fixed": "12 ÷ 3 = 4 batches. 2 × 4 = 8 peppers.",
  "fixedEs": "12 ÷ 3 = 4 tandas. 2 × 4 = 8 pimientos.",
  "model": {
    "t": "dnl",
    "top": { "label": "Tomatoes", "vals": [0, 3, 6, 9, 12] },
    "bottom": { "label": "Peppers", "vals": [0, 2, 4, 6, 8] }
  },
  "modelNote": "Each jump is one batch: 3 more tomatoes and 2 more peppers.",
  "modelNoteEs": "Cada salto es una tanda: 3 tomates más y 2 pimientos más.",
  "repair": {
    "prompt": "Repair step 2. By what number should Tavi multiply both quantities?",
    "promptEs": "Arregla el paso 2. ¿Por qué número debe multiplicar Tavi las dos cantidades?",
    "answer": "4",
    "verify": "12 / 3",
    "hints": ["Ask how many batches of 3 tomatoes fit in 12 tomatoes.", "Divide 12 by 3."],
    "hintsEs": ["Pregunta cuántas tandas de 3 tomates caben en 12 tomates.", "Divide 12 entre 3."],
    "explanation": "12 ÷ 3 = 4, so both quantities are multiplied by 4.",
    "explanationEs": "12 ÷ 3 = 4, así que las dos cantidades se multiplican por 4."
  },
  "explain": {
    "prompt": "Why does adding the same number to both quantities change the salsa?",
    "promptEs": "¿Por qué sumar el mismo número a las dos cantidades cambia la salsa?",
    "frame": "The ratio stays the same only when ___ because ___.",
    "frameEs": "La razón se mantiene solo cuando ___ porque ___.",
    "words": ["multiply", "batch", "ratio"],
    "wordsEs": ["multiplicar", "tanda", "razón"]
  },
  "transfer": {
    "prompt": "A trail mix has 5 spoons of oats for every 3 spoons of raisins. How many spoons of raisins go with 20 spoons of oats?",
    "promptEs": "Una mezcla lleva 5 cucharadas de avena por cada 3 cucharadas de pasas. ¿Cuántas cucharadas de pasas van con 20 cucharadas de avena?",
    "answer": "12",
    "verify": "20 / 5 * 3",
    "hints": ["Find the number of batches first.", "20 ÷ 5 tells you the number of batches."],
    "hintsEs": ["Primero halla el número de tandas.", "20 ÷ 5 te dice el número de tandas."],
    "explanation": "20 ÷ 5 = 4 batches and 4 × 3 = 12 spoons of raisins.",
    "explanationEs": "20 ÷ 5 = 4 tandas y 4 × 3 = 12 cucharadas de pasas.",
    "mistake": {
      "answer": "18",
      "feedback": "18 comes from adding 15 to both. Count how many batches there are instead.",
      "feedbackEs": "18 sale de sumar 15 a las dos cantidades. Mejor cuenta cuántas tandas hay."
    }
  }
}
```

## Field rules

- `lesson` and the lesson's standard come from `data/curriculum/matrix.json`. Stay inside that lesson's objective.
- `trap`: an id in `data/practice-studio/misconceptions.json`. Never invent one.
- `level`: 1 on-level, 2 stretch.
- `who`: one of Zorin, Pixel, Nova, Quill, Tavi, Juno, Bex, Orla, Kip, Moss, Rio, Vee, Lumo, Fenn, Sable, Wren.
- `steps`: 3 to 5. Write the fictional student's reasoning in first person. `errorStep` (0-based) is the **first** step
  whose reasoning is wrong. Every earlier step must be fully correct. Vary `errorStep` across the file.
- `stepHelp`: for every step except `errorStep` (use `null` there), say why that step is not the first mistake.
- `answer` / `verify`: `answer` is a number, fraction (`3/4`) or mixed number (`2 1/3`), no units or symbols.
  `verify` recomputes it from the problem's numbers. It may use `+ - * / ^ ( ) | |`, `%`, and `mean() median() range()
  mad() q1() q3() iqr() gcd() lcm() min() max() sum() abs()` (there is no `mode()`). Do not just retype the answer.
  Omit `answer` and `verify` on the item when the problem has no numeric answer.
- `studentAnswer`: what the fictional student concluded (a number or a short phrase). If it is written in words, add `studentAnswerEs`.
- `checks`: true relations about the problem (`==`, `<`, `>`, `!=`), independent of the authored text.
- `repair` and `transfer` are each either typed (`answer`, `verify`) or multiple choice
  (`choices`, `choicesEs`, `correct`, optional `feedback`/`feedbackEs` with `""` at the correct index). Multiple choice
  may also give `verify` when the right choice is a number. Vary `correct`.
- A typed `transfer` needs `mistake`: the answer the same misconception would give on the new numbers.
- `transfer` is a **different situation**, not the same sentence with new numbers. No two items in the whole set may
  share wording that differs only in the numbers.
- Every `...Es` twin carries exactly the same digits as its English field. Use a decimal point, as the site does.
- Arithmetic written in correct text (problem, steps before the error, why, fixed, explanations, hints) is evaluated.
  Do not write a false equation there; write `≠` or describe it in words. Use `×` and `÷`, not the letter x.
- Describe the reasoning, never the learner.

## Figures (`figure`, `model`, `repair.figure`, `transfer.figure`)

Specs for `StudioViz.render` (`assets/studio-viz*.js`, contract in `docs/specs/practice-studio-v2.md` section 3):
`dots {data,min,max,step?,label?}`, `hist {bins:[{from,to,n}],xlabel?,ylabel?}`,
`box {min,q1,med,q3,max,scale:{min,max,step}}` or `{plots:[{label,...}],scale}`, `bars {labels,values,ylabel?,max?}`,
`coord {xmin,xmax,ymin,ymax,points:[{x,y,l?}],segments?,polygon?,line?:{m,b},grid?}`,
`nline {min,max,step,marks?:[{v,l?,open?}],ray?:{from,dir,open}}`,
`shape {s:"para"|"tri"|"trap"|"rect"|"rhombus"|"hex"|"lshape",dims,labels?,unit?}`, `prism {l,w,h,unit?,labels?,cubes?,net?}`,
`pyramid`, `tape {parts:[{v,l?}],total?,groups?}`, `dnl {top:{label,vals},bottom:{label,vals}}`,
`table {hd,rows,blank?}`, `bar1 {n,d,whole?}`.

`model` is the **correct** picture and is shown after the mistake is found. `figure` is shown with the problem and must
not give away any answer. Read the renderer before using a spec; the picture must be mathematically right for the item.
