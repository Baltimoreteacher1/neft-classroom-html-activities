# Expression Factory: rebuild design

## What was weak (played at 1366x768)
- Level 1 (the first thing most students see): pick one of three or four cards. A guess wins 25–50% of the time; the answer is handed over.
- Levels 2–4 had a good idea (the line is the expression) but were set up in a side form of drop-down menus that covered the line.
- A miss repeated the same numbers, so trial and error finished every order.
- Flat shapes, a small hero, empty walls, captions lying over the floor.

**Kept:** the machine-line idea, the four level ids, the order families of levels 2–4, `quiz.js` and Factory Run (`run/`, the 6-5 lesson link) untouched.

## One verb
Stamp mathematics into the line with its own keys, then pull the lever. Crates carrying numbers ride the belt; each machine changes the number on the crate.

| Level (id) | Lesson | The student supplies |
|---|---|---|
| Word Crates (`word-crates`) | 6-5 | 6 expressions from words; 3 evaluations (substitute, then value) |
| Assembly Line (`assembly-line`) | 6-5 | a sign and a number for each machine (after predicting one output); an expression for a built line |
| Twin Lines (`twin-lines`) | 6-6, 6-8 | a different line equal for every x (distribute, factor) |
| Streamline (`streamline`) | 6-14, 6-15 | two machines equal to a long line (like terms, distribute) |

## Honest failure
A wrong line still runs. Each crate arrives at the scale **too heavy** or **too light**; the wanted number is never printed unless the old line is already on screen. A miss gives a method hint, the next miss one concrete step, and the order is dealt new numbers (saved, so reload, restart and rewind cannot bring the seen ones back). Nothing is computed before the lever.

## Scene
A press hall: hazy window wall, belt with stamping machines and the crate dock, dark girders in front. Wren works the line, Ori watches. Order sign on top, brass keys on the machine's own console. Positions come from one pure layout (`layout.js`) shared by the picture and the buttons, so nothing covers a number at 1366x768, 390x844, 360x640 or 844x390.

Keyboard: digits, the letter, `+ - * / ( )`, Backspace, arrows to change plate, Enter to pull the lever.

## Factory Run (`run/`, what the 6-5 lesson link opens)

The lane cards are gone. Each question ends at one shut gate, and the student
stamps the answer on the console: an expression for words, then for substitution
the line with the number in, the × or ÷ part (two-step) and the value. A wrong
stamp keeps the gate shut and deals other numbers (saved under `deals` in the
same save key). Wren waits at a shut gate with no time limit. Stage ids, stars,
gears, shop and report shape are unchanged. `quiz.js` was removed.
Guessing: best constant stamp 1.3%; "letter + the number" 26.7% of word gates,
because half of the + and − stage really is addition.
