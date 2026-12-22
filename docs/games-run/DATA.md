# The Data Chase: studio rebuild and lesson 2-9

You report for the Meridian Ledger. Walk the street, collect values, then build the story on a
desk whose controls are the objects themselves. Press PRINT and the desk shows what your claim does.

## Kept
Level ids `the-tip`, `the-outlier`, `two-districts` and their lessons, mechanic ids, misconception
tags and save record. New level `steady-shots` (2-9, 6.DS.6c) goes last with `extra: true`, so a
finished student stays finished (report.js). A save that finished `two-districts` opens it.

## Desks (all values dealt from seed + level + deal number)
| Level | Desk | Lesson | The student decides and supplies | A miss looks like |
| --- | --- | --- | --- | --- |
| 1 | Corkboard | 2-1 | files 4 question cards: send to the street, or one answer only | one dot, or a jammed drawer |
| 1 | Type case | 2-2 | picks bin width, drops every slip into its column | the proofreader circles a column |
| 2 | Headline press | 2-3, 2-10 | stamps MEAN or MEDIAN, rolls the number (slips can be lined up) | a line across the dots, readers below it |
| 2 | Tip jars | 2-8 | sets one fill line for every jar | jars run dry, or coins are left |
| 3 | Box rigs (2) | 2-4 | drags five posts onto a blank number line | real dots fall and miss the box |
| 3 | Front page | 2-5 | rolls both IQRs, stamps the steadier district | tapes that do not fit the boxes |
| 4 | Balance beam | 2-8 | places the fulcrum, then lets go | the beam tips |
| 4 | Ribbon loom | 2-9 | pulls each distance ribbon, then sets the equal cut | ribbons miss their balls; tape runs out or is left over |
| 4 | Practice court | 2-9 | places five balls with a given mean and MAD (many answers) | the ribbons it makes are not the coach's |

## Rules
- Nothing starts with a value. Dials read "—", posts wait in a tray. No ruler on the tape.
- True screen: a draft is only the student's claim. Real dots appear after PRINT.
- A miss: method first, one concrete step second, then NEW NUMBERS. Deal numbers are saved at the
  moment of the miss, so reload, restart and rewind cannot bring the old ones back.
- Controls are DOM buttons laid over the drawn objects (keyboard: Tab, arrows, digits, Enter;
  touch: tap and drag; 44 px targets). Escape steps back from a desk.

## Files
`math.js` statistics, `deal.js` numbers, `levels.js` town, `rules.js` judging, `benches.js` desks,
`hotspots.js` controls on objects, `render.js` street, `strings.js`, `game.js`.

## Shared files still needed (not edited here)
`registry.js`: add `"2-9"` to data-chase `lessons` and `"6.DS.6c"` to `standards`, then regenerate the
universe links. `steady-shots` is `extra`, so finishing only it reports no Canvas score.

## Measured (4,000 seeds, `node tools/universe/data-chase.test.mjs --rates`)
Best constant guess: stamps 7.9%, commute 13.7%, tip line 15.2%, balance point 13.4%, MAD 11.2%.
Shortcuts: midrange 11.4%, unsorted box plot 0.3%. District pick alone 50.0% (longer whiskers 49.9%), and the claim also needs
both IQRs (best fixed pair 0.5%). A miss deals new numbers.
