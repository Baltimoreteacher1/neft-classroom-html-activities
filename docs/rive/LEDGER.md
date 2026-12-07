# Rive initiative: completion ledger

Started 2026-12-07 from the "Rive Initiative" brief. Branch `feat/rive-engine-20261207`. This ledger names only
what exists and was tested. Status words: **shipped** (in the code and verified in a browser), **built, off in
production** (works and is verified, but stays on the static version until the licensing item below is decided),
**not started**.

## Decision needed: Rive licensing

The Rive workspace is on the Free plan. Free exports play a Rive splash screen, and the CLI allows 50 publishes a
month. All three assets are therefore `watermarked: true` and **ordinary visitors see the existing SVG/HTML
versions**; `?rive=preview` shows the Rive versions. Cadet ($9/seat/month, per rive.app/pricing on 2026-12-07)
removes the splash. After an upgrade: `npm run build:rive -- --force`, commit, ship. No code change.

## Experiences

| #   | Experience                      | Route                                                                                                                      | Instructional purpose                                                                                                                                                                                                            | Source                                                       | Implementation                                                                                            | Test evidence                                                                                                 | Limits                                                                                                                                                      | Readiness                                            |
| --- | ------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| A   | Rive infrastructure             | all                                                                                                                        | One adapter, self-hosted runtime, licensing gate, reduced motion, failure recovery, manifest, budgets, pipeline                                                                                                                  | `rive/`, `assets/rive/manifest.json`                         | `assets/rive/rive-stage.js`, `scripts/rive/build-rive.mjs`, `assets/vendor/rive-canvas-lite-2.57.1/`      | `tools/rive-assets.test.mjs` (10 broken contracts caught, 3 projects consistent); `verify:rive-browser` 20/20 | Runtime is ~505 KB gzip on first use                                                                                                                        | shipped                                              |
| B   | Luma, animated                  | thelanguagepage.com `/access-guide/families/` and every Luma surface                                                       | Same family guide, now with idle, blink, breathing, 12 mood poses, word-timed mouth and a pointing arm, all driven by what the panel really does                                                                                 | `rive/luma/` (art converted from `lp/assets/luma/avatar.js`) | `lp/assets/luma/avatar.js`                                                                                | verify journeys 1-4, 7; axe on the welcome                                                                    | Mouth is word-timed, not lip-sync (browsers give word boundaries, not phonemes); the 44px launcher stays SVG on purpose                                     | built, off in production                             |
| C   | Future Language mission partner | thelanguagepage.com `/access-practice-lab/future-language/...`                                                             | The character visibly reacts to the student's language: the language-to-action engine's `characterMood` (curious, thinking, clarifying, encouraging, celebrating) drives the pose; it talks only while its line is really spoken | `rive/partner/`                                              | `access-practice-lab/src/future-language/partner-rive.js`, `illustrations.js`, `views/future-language.js` | verify journey 5 (student explanation -> engine -> celebrating partner); axe                                  | One rig for all mission characters (accent colour per mission); no new environments or missions were built                                                  | built, off in production                             |
| F   | Axiom City gate machine         | eduwonderlab.com all 72 `/graphic-novels/axiom-city/` books, incl. L6-6 The Twin Messages and L6-8 The Broken Code Machine | The mechanism each gate guards: jams on a wrong answer (the book's own feedback and hint ladder handle revision), unlocks on a solved gate, bar = gates solved                                                                   | `rive/gate-machine/`                                         | `graphic-novels/_shared/gn-machine.js`, `gn-layer.js`                                                     | verify journey 6 on L6-8 (wrong -> jammed + feedback + hint; keyboard revise -> unlocked, 25%); axe           | Generic machine for every book, not per-episode scene animation; jams on any failed check, including an incomplete one, because that is the book's own fail | built, off in production (HTML status strip is live) |
| M1  | Family Math Guide (`family-guide`) | eduwonderlab.com all 166 `/lessons/*/homework.html` pages | Articulated middle-school-respectful bilingual Family Math Guide reacting to tab stages (`see`→`try_together`→`try_solo`→`explain`), check verdicts, and goal progress | `rive/family-guide/` | `scripts/lib/homework-v4.core.js`, `assets/rive/rive-math-engine.js` | `rive-math-engine.test.mjs`, `rive-assets.test.mjs`, browser + axe verification | Watermarked on Free workspace until Cadet upgrade; CSS/SVG buddy remains live fallback | built, off in production (HTML/SVG fallback live) |
| M2  | Curriculum Rive Math Engine (6 reusable math assets) | eduwonderlab.com all 72 Practice/Challenge Studios (Units 2–9), all 46 Learning Labs, and Family Practice Explore (`#hw_motion`) | Shared Rive visual companion (`math-balance`, `algebra-tiles`, `ratio-percent`, `number-coord`, `geometry-morph`, `stats-balance`) driven by authoritative `math.mjs` state with misconception highlights and WIDA/TWR bilingual ESOL prompts | `rive/{math-balance,algebra-tiles,ratio-percent,number-coord,geometry-morph,stats-balance}/` | `assets/rive/rive-math-engine.js`, `curriculum/learning-labs/shared/model.mjs`, `assets/studio/kinds-lab.js`, `scripts/lib/homework-mission-js.mjs` | `rive-math-engine.test.mjs` (6/6), `rive-assets.test.mjs` (10/10), `validate:rive`, browser + axe verification | Watermarked on Free workspace until Cadet upgrade; authoritative SVG/JS models + ESOL coach strip remain live fallback | built, off in production (SVG/JS fallback live) |

Note on F: the HTML status strip (Gate locked / Jammed: revise and check again / Unlocked, with the progress
bar) is the fallback and therefore what visitors see now in all 72 books.

## Brief items not done

Not started in this pass, so nothing here is claimed:

- **D. Math manipulative library in Rive (Grades 1-8).** The site already has model-driven SVG manipulatives
  (`algebra-balance-scale/` with an exact rational model, `math/fluency-lab/` tiles, base-10, arrays, plots). The
  brief says not to replace reliable technology just to use Rive; a Rive version is worth building where motion
  explains structure (balance tilt, regrouping), but none was built.
- **E. Lesson-specific curriculum interactions.** Inventory checked: expressions are Unit 6 (6-3 to 6-15),
  one-step equations are Unit 8 (8-1 to 8-3). No new interactions were built.
- **Luma guided family demonstrations** (ACCESS domains, proficiency growth, home routines).
- **Future Language new environments** (transport hub, research station, and the rest) and grade-band variants
  beyond the existing missions.
- **G. ACCESS Practice Lab domain experiences** and the **Math Literacy Studio**.
- **Book Studio / interactive literacy**, **teacher configurators** (equation, ratio, vocabulary, scenario),
  **family math explanations** beyond the Luma upgrade.
- **Codex skill**: the Claude Code skill is `~/.claude/skills/rive-edu/`; a copy is in `~/.codex/skills/rive-edu/`.

## Rollback

Each layer can be switched off without a deploy: `?rive=off` per device, or `<html data-rive="off">`. To remove
the code: revert the branch's commits; hosts fall back to the exact markup they had before (the SVG and HTML are
unchanged apart from the Future Language wrapper span and the Axiom status strip).
