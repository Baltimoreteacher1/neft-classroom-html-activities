# games-run STATE (resume from here)

If Joel types "continue": read this, then carry on with **Next**. Joel makes only the calls marked STOP; everything else is delegated ("You make all decisions", 2026-12-21).

## Live
- **Phase 1** (main 4e36d3b2b): ten Math Universe games, 38 lessons with a Play button, arcade section. Older cabinet fixes (35aea1067, 426f2941e).
- **Percents, "Small as a Giant"** (4-1 to 4-5), shipped 2026-12-22 as main 695900231 with the shared art, light, motion and sound kit. 43 of 84 lessons.
- **The Long Nap** (6-7, 6-12, 6-13), shipped 2026-12-22 as main 7837e0aee, with the shared Canvas code window changes (name box, game language, waits for the ending). 46 of 84 lessons.

## Worktrees
- `/home/user/games-wave2`, branch `claude/games-wave2`: second-round work. Old base; never ship from it directly. Copy a finished game into a clean worktree at origin/main, wire it, check it, ship that commit.
- `/home/user/ship-p2`, branch `claude/games-percents`: the Percents batch, and the model for how to wire a new game.

## Wiring a new game (all in the clean worktree)
registry.js entry; GAME_DIRS in tools/validate-game-rules.mjs; card in math/games/index.html; tools/scorm/activity-catalog.json; `node tools/inject-uifr.js`; labs generator; then `node scripts/generate-universe-links.mjs`; picture from tools/universe/capture-shots.mjs; `npm run build` (refreshes the download manifest).

## Rebuilt here, not live
- Balance Breakout: passed its second play-test; last polish, then ship.
- Inequality Invasion: one false hint on level 2 being fixed, then ship with Balance Breakout.
- Food Truck (15 levels): third round of fixes. Restore the truck part of tools/universe/art-kit.test.mjs when it ships.
- NetFold: rebuilt, never tested independently.

## New games
| Design | Game | Lessons | Status |
| --- | --- | --- | --- |
| TWOVARIABLES.md | skywritten | 9-1..9-4 | false messages fixed, in third play-test |
| FACTORS.md | the-long-nap | 6-7, 6-12, 6-13 | LIVE |
| NUMBERLINE.md | opposite-of-falling | 7-1..7-4 | reworked, in second play-test |
| AREA.md | borrowed-wind | 5-1..5-4, 5-9 | designed |
| DECIMALS.md | legs-for-the-wind | 2-6, 2-7, 2-11, 2-12 | designed |
| CONVERSION.md | fathom | 3-6, 3-7, 3-10 | designed |

Three designs use wind. Skywritten keeps it; Borrowed Wind keeps sails as its law; Legs for the Wind should be pushed by something else (tide or a pulled rope) and renamed before art.

## Still to do after those
- Extensions: Ratio Rush 3-1, 3-2, 3-4, 3-9; Data Chase 2-9; Coordinate Couriers 7-7. New level ids go at the END.
- Studio-quality rebuilds: Ratio Rush, Data Chase, Couriers, Expression Factory, Power Plant, Final Reality.
- Known: Word Crates is still a three-card pick; Couriers `?lesson=7-5` files evidence under 7-8.

## Next
Ship each game above as its tester says SHIP, one or two at a time, then build Borrowed Wind, Legs for the Wind (new driver and name) and Fathom, then the extensions.
A live check can stop on the Food Truck's "How did you know?" window when the machine is slow; that is the test robot, not the game.

## Committing here
Agents leave half-written files in `/home/user/games-wave2`, and the commit hook checks the whole tree. Commit from `/home/user/commit-wt` (detached at the branch head), push `HEAD:claude/games-wave2`, then fast-forward the shared folder.
