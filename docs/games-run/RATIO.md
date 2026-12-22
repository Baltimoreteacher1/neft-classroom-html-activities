# Ratio Rush rebuild: design

A rail line at dusk. You drive the Meridian locomotive from signal to signal; each signal is one
decision in ratios. Every run is played out exactly from the student's own values, so a wrong value
fails physically. A miss deals new numbers (kept in the save, so reload, restart and rewind cannot
bring the old ones back). No clock, no lists of answers.

## What the lessons teach (from lessons/3-x/config.json)
3-1 write and describe a ratio (part-to-part, part-to-whole, order) · 3-2 rates, unit rates, travel
time, better buy · 3-3 ratio tables · 3-4 graph ratio-table pairs · 3-5 compare ratios · 3-8 solve
problems with unit rates · 3-9 find and check equivalent ratios by × and ÷.

## Levels (ids keep their order; new ones go at the end and are `extra`, so grades do not change)
| # | id | lesson | three acts |
|---|----|--------|------------|
| 1 | coupling-run | 3-3 | pace a partner train with a gear you write: bigger than theirs, a long minute dial, smaller than theirs |
| 2 | junction-run | 3-5 | post both branch times, pull the lever for the faster one |
| 3 | charge-line | 3-8 | choose the thriftier motor, load exactly the cells; the other motor cannot make it on this rack |
| 4 | freight-yard | 3-1 | build a train: part-to-part, part-to-whole, same ratio as a train you read but longer |
| 5 | fuel-dock | 3-2 | price per barrel and buy the better one; minutes per mile and trip time; cheaper coal and its cost |
| 6 | signal-tower | 3-4 | plot table rows; continue a line with points of your own; a table listed miles-first |
| 7 | sorting-yard | 3-9 | give each train its scale factor (0 = no match); operation, factor and missing term; make a bigger and a smaller equal ratio |

## Rules that shape play
- A value the engine cannot take (breaks the stated dial, siding or rack limit) is refused: no run, no miss.
- Hints: none before a miss; method after one; one concrete step after two. Neither prints an answer.
- Reality Shift: a second reality with one of your values changed; both run at once.

## After the independent playtest

- Below a readable size, signs keep their own size and find free room (`place.js`); beside an open console on such a screen the console states them.
- The sample train is wrapped into rows that stop short of the crane.
- Money is typed in dollars and cents and fractions in simplest form, so the dividing is the student's.
- A Reality Shift never changes a choice between two; a miss message leaves with its numbers.
- A console opens at its top and keeps its data table in view; the driver checks every console at phone sizes.
- Countable pictures are painted over the engine, also while it drives off.
