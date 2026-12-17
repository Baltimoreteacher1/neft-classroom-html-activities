# Rate Works — Unit 9 flagship 3D game (design draft, one page)

Status: DRAFT for Joel's approval. No code yet.
Unit: Unit 9, Two-Variable Relationships (Reveal TOC numbering), lessons 9-1 to 9-4, standard 6.AT.11 (CCSS 6.EE.C.9).
Why this unit: the curriculum game audit (`reports/game-audit-curriculum.md`) found Unit 9 has one game where the student's math changes the world (Flux Plotter); every other Unit 9 game is a quiz-skin. Unit 4 is second thinnest.

## Premise and story
A floating workshop island, Rate Works, has gone dark. Each machine on the island turns one quantity into another at a steady rate. The student is the new apprentice to Inés, the island's engineer, and restarts the island one machine at a time so the supply boat can be loaded before it leaves port. (The boat has no clock. It leaves when the student chooses to send it.)

## The mechanic: the math is the engine
Every machine has an **input lever** (independent variable) and an **output hopper** (dependent variable), joined by a hidden constant rate k. The student never answers a question about a machine. They operate it, and the world only behaves if their two-variable reasoning is right.

| Level | Lesson | What the student does | How it can go wrong |
| --- | --- | --- | --- |
| 0. Word Bench | vocab intro | Meet the four words by touching real parts of the first machine: independent variable, dependent variable, table, equation (Spanish cognates shown). Each word is used, not quizzed. | Not a fail state; it unlocks Level 1. |
| 1. Wire It | 9-1 | Run cables from the thing you **choose** to the thing that **responds** (hours of light → plant height, tickets → cost). | Wiring the dependent quantity as the input jams the machine: it shakes, sparks, and costs one power cell. |
| 2. Fill the Order | 9-2 | Crank the input, watch points land on the machine's 3D table-and-graph panel, then set the input that fills an order exactly (need 36 lanterns at 4 per crank). | Overshoot wastes stock, undershoot the boat refuses the crate. Both cost a power cell. |
| 3. Program the Crane | 9-3 | Write y = kx in the crane's console so it runs a whole shift alone. The crane then actually runs: each order is computed from the student's equation. | A wrong k drops crates. The console highlights which (x, y) pairs disagreed with the student's rule. |
| 4. Take the Contract | 9-4 | Accept or decline big contracts (1,000 cars, 3 weeks of 8-hour shifts at 2.5 per hour) and choose which machines to staff. | Accepting an impossible contract strands the boat half full; declining a possible one loses island stars. |

**Strategy:** each level has a small budget of power cells and several machines. The student chooses which machine to restart first, whether to probe a machine (spend a cell to run it once and see a data point) or reason from the table already shown, and which contracts to take.
**Trivia test:** swap the numbers for trivia and nothing moves: the cables, cranks, crane runs and contracts are all computed from the student's numbers.

## Failure and recovery
Running out of power cells resets that machine (not the level), with new values from the same template so the student can't memorise the answer. Progress saves after every machine. No timers, streaks or countdowns anywhere.

## Hints (levelled, never the answer)
1. Point at the idea: "Which of these do you get to choose?"
2. Show the structure: highlight the table row pattern or the two axes, still blank.
3. Worked twin: the same steps on a different machine with different numbers. The student still sets their own answer.

## What winning teaches
To restart the whole island you must, in order: tell the independent variable from the dependent one, read a relationship from a table and a graph, write it as y = kx, and use that equation to make a real decision. The final screen asks the student to explain one machine in words with a sentence frame (TWR).

## Technical plan (pending Joel's toolkit decision)
- Three.js from the repo's vendored copy (`assets/vendor/three-0.160.0`, per repo CLAUDE.md), unless the toolkit names another version.
- Deterministic grading in a pure module (`game.logic.mjs`) with node tests; every generated value, answer and distractor checked by SymPy before it ships.
- Non-3D fallback: the same logic driven by an SVG/DOM version of each machine, used when WebGL is missing or reduced motion is on.
- Self-contained top-level folder, offline, local save/resume with `ewl_` keys, keyboard-first, 44px targets, 390px layout, original art and audio with a license manifest.
- New URL only (proposed `/math/games/u9-rate-works/`); no existing URL changes.
