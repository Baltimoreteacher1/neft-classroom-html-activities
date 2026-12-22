# games-run STATE (resume from here)

If Joel types "continue": read this, then carry on with **Next**. Joel makes only the calls marked STOP; everything else is delegated ("You make all decisions", 2026-12-21).

## Live
- **Phase 1** (main 4e36d3b2b): ten Math Universe games, 38 lessons with a Play button, arcade section. Older cabinet fixes (35aea1067, 426f2941e).
- **Percents, "Small as a Giant"** (4-1 to 4-5), shipped 2026-12-22 as main 695900231 with the shared art, light, motion and sound kit. 43 of 84 lessons.
- **The Long Nap** (6-7, 6-12, 6-13), shipped 2026-12-22 as main 7837e0aee, with the shared Canvas code window changes (name box, game language, waits for the ending). 46 of 84 lessons.
- **The Opposite of Falling** (7-1 to 7-4) with rebuilt Balance Breakout and Inequality Invasion, shipped 2026-12-22 as main dfadeee3a. 50 of 84 lessons.
- **Skywritten** (9-1 to 9-4), shipped 2026-12-22 as main a03f1b80d. 54 of 84 lessons.
- Code window fix (opens before the next level, asks for a name first) and Skywritten label fix, shipped as main c09ba2a6d.
- **Food Truck, 15 levels**, shipped 2026-12-22 as main c59d3e025.
- **NetFold, 15 levels**, shipped 2026-12-22 as main df531769b.
- **Borrowed Wind** (5-1..5-4, 5-9), shipped 2026-12-22 as main 4cad16ca4.
- **Long Legs, Low Tide** (2-6, 2-7, 2-11, 2-12), shipped 2026-12-22 as main d44277b3f, with a shared phone fix. 63 of 84 lessons.
- LATEST: Ratio Rush rebuild (+3-1,3-2,3-4,3-9) LIVE (adf98e373), 72 of 84 lessons. Report.js review-level score fix LIVE (ff54a6962).
- Another session of the owner's rebuilt Power Plant, Expression Factory, Final Reality on main (3c5040e25). Do not ship over it without the owner's yes. Tests: all three live fail the standard; this branch's Final Reality and Expression Factory pass; this branch's Power Plant fails (level 4 cannot be finished). Question put to the owner.
- Owner said yes: this run's Final Reality and Expression Factory replaced those rebuilds, LIVE (a22a662a4), both played on the site. Power Plant stays as the other session left it (it fails the miss rules; this branch's version cannot be finished at level 4).
- Open: main's GitHub quality gate has 10 failing test scripts (same without our change); data/test-reads.json not re-recorded (npm run test:reads takes over 15 min); Units 1/10 suggestions and outclassed-games list not written.
- LIVE 2026-12-22: Data Chase rebuild (+2-9, main 4a584b637 and pad fix 945b5b5fe), Coordinate Couriers rebuild (+7-7, ea0d42e8a), Fathom (3-6, 3-7, 3-10, af7ce8e97). 68 of 84 lessons.
- Ratio Rush rebuild: failed its test, being fixed, then retest. Next: studio rebuilds of Expression Factory, Power Plant, Final Reality.
- Browser drivers must not import game source files (dist bundles them).
- Failing on main, from other sessions' changes: resource-baseline (Practice Studio entries), save-resume (Fluency Arcade page).
- `validate:resource-baseline` fails on main since 184e771d3 (owner's Practice Studio merge, 133 entries); not ours, left alone, told the user.

## Worktrees
- `/home/user/games-wave2`, branch `claude/games-wave2`: second-round work. Old base; never ship from it directly. Copy a finished game into a clean worktree at origin/main, wire it, check it, ship that commit.
- `/home/user/ship-p2`, branch `claude/games-percents`: the Percents batch, and the model for how to wire a new game.

## Wiring a new game (all in the clean worktree)
registry.js entry; GAME_DIRS in tools/validate-game-rules.mjs; card in math/games/index.html; tools/scorm/activity-catalog.json; `node tools/inject-uifr.js`; labs generator; then `node scripts/generate-universe-links.mjs`; picture from tools/universe/capture-shots.mjs; `npm run build` (refreshes the download manifest).

## New games
| Design | Game | Lessons | Status |
| --- | --- | --- | --- |
| TWOVARIABLES.md | skywritten | 9-1..9-4 | LIVE |
| FACTORS.md | the-long-nap | 6-7, 6-12, 6-13 | LIVE |
| NUMBERLINE.md | opposite-of-falling | 7-1..7-4 | LIVE |
| AREA.md | borrowed-wind | 5-1..5-4, 5-9 | LIVE |
| DECIMALS.md | long-legs-low-tide (was legs-for-the-wind) | 2-6, 2-7, 2-11, 2-12 | LIVE |
| CONVERSION.md | fathom | 3-6, 3-7, 3-10 | failed first test, being fixed |


## Still to do after those
- Extensions: Ratio Rush 3-1, 3-2, 3-4, 3-9; Data Chase 2-9; Coordinate Couriers 7-7. New level ids go at the END.
- Studio-quality rebuilds: Ratio Rush, Data Chase, Couriers, Expression Factory, Power Plant, Final Reality.
- Known: Word Crates is still a three-card pick; Couriers `?lesson=7-5` files evidence under 7-8.

## Next
Ratio Rush: being fixed for covered signs, then test. Data Chase: in its test. Couriers (+7-7): being built.
Ship each game above as its tester says SHIP, one or two at a time, then build Fathom, then the extensions.
A live check can stop on the Food Truck's "How did you know?" window when the machine is slow; that is the test robot, not the game.

## Committing here
Agents leave half-written files in `/home/user/games-wave2`, and the commit hook checks the whole tree. Commit from `/home/user/commit-wt` (detached at the branch head), push `HEAD:claude/games-wave2`, then fast-forward the shared folder.
