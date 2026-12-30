# Learning Lab (Practice HTML)

Student-facing name since 2026-11-16 (Joel): **Learning Lab**, written "Learning Lab (Practice HTML)" where it is offered from a lesson row. The code, URLs (`/math/studio/`) and storage keys keep the original "Math Studio" name so no link or save changed.

One connected experience per lesson at `/math/studio/<lesson>/` (Units 2–9, 72 lessons), at two levels (**Regular** and **Advanced**, one switch for the whole page; the saved key is still `challenge`):
**Understand → Practice → Apply → Reflect → MSTAR → Games**. Lesson 6-6 opens with Properties. Every stage shows one card at a time. The level content (idea pictures, Advanced example, tips, sentence starters, MSTAR questions, skill game rounds) lives in `data/math-studio/plus/<lesson>.json`; its contract is [LEVELS.md](LEVELS.md). Finder: `/math/studio/`. Coverage: [COVERAGE.md](COVERAGE.md).

## What it is built from (nothing is re-authored)

| Stage      | Source                                                                                                                                                                                                                      |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Explore    | The lesson's Learning Lab model (`curriculum/learning-labs/shared/model.mjs`), mounted as a component, with the lab's investigation prompts                                                                                 |
| Understand | `launch.conceptIntro` (intro, key idea, I do / we do / you do), Notice & Wonder picture, vocabulary, `practice.commonMistake`, sentence frame                                                                               |
| Practice   | Regular: config `approaching`/`onLevel` multiple choice + the lab's core numeric items. Challenge: `extending` items, lab stretch items, error analysis. The Practice Studio **is** this stage (see "One Practice"); the lab's own questions are the optional "Extra questions" |
| Apply      | Reveal word problem, Connect scenario, the lab's Create mission, the `extending` open-response reasoning task; projects and stories as optional, non-evidence links                                                         |
| MSTAR      | Four questions per level in the test's item types, `plus/<lesson>.json` `mstar`; every key is proved by its `verify` facts (`tools/validate-math-studio-plus.mjs`)                                                          |
| Games      | Skill Quest (`assets/math-studio/skill-game/`, rounds from `plus/<lesson>.json` `game`), the lesson's Math Universe game, and the arcade games in `data/math-studio/games.json` that practice this lesson's own skill            |
| Reflect    | Exit ticket and a fresh transfer item (`familyCheck`, else `connect.check`), error analysis, written explanation with the lesson's sentence frame                                                                           |

## Files

- `scripts/generate-math-studio.mjs` (`npm run generate:math-studio`, `--check`) writes the pages, `data/math-studio/registry.json`, `COVERAGE.md`, and the stage bar on the hand-built Unit 4 studios.
- `scripts/lib/math-studio-registry.mjs` composes each lesson; `math-studio-page.mjs` is the markup (incl. `stageBar`, used by the Practice studio generator, and `labBar`, used by the Learning Lab generator); `math-studio-coverage.mjs` is the audit.
- `assets/math-studio/core.mjs` holds every rule (contracts, support ladder, answer checks, model adapters, saved state, evidence) and has no DOM; `items.mjs` is the question card; `studio.mjs` the page runtime; `studio.css` + `stage-bar.css` the design layer.

## Model ↔ practice

- **Practice → model**: a lab numeric item whose stated settings reproduce its answer in the model (`verifyHandoff`, checked at build time) gets "See it in the model". The hand-off is a validated `handoff` contract; the model opens on the item's numbers and "Back to my question" returns to the same item. Two shapes verify: settings → readout (`verifyHandoff`), and settings → the one missing quantity, e.g. solve for x or find the boundary (`verifySolve`: the balance must balance; an inequality answer must follow the rule while the next whole number does not). For the second shape the model opens on the given settings with the unknown at the lab default, so it never shows the answer. All 144 lab model items verify; an item that did not would get no hand-off. Multiple-choice items never claim a model state.
- **Model → practice**: "Make a question from my model" asks for the readout at the current settings (`predictItem`), then a transfer task from the lab's own `puzzle()` (`transferTask`), checked through the relationship so every valid answer counts.

## Support and evidence

Deterministic, no AI service: attention cue → model (only with a verified hand-off) or hint → structured hint → full worked example → a different question (`pickNext`, preferring a shared misconception). Misconception names appear only where the authored choice is tagged. Records keep **independent** (right first time, no hint/model/worked example), **supported**, and **revealed** apart; Reflect checks count the first try as independent evidence. The evidence panel is local-only, stores no name, and downloads as JSON. There is no teacher roster view: the site has no student identity, so none was invented.

## Save/resume

`localStorage` key `ewl:math-studio:v1:<lesson>` (versioned; additive load; a different version or lesson id starts fresh). Exempt from the generic Save/Resume widget in `tools/save-resume-config.js` because it keeps its own save, like Math Reality. Storage blocked → the page works without saving and says so.

## Routes and rollback

No existing URL changed what it answers. Practice studios, Unit 4 studios and Learning Labs keep their URLs, saves and behavior and gain the stage bar; the units hub row gains "Start Math Studio". To roll back without touching student progress: drop the `STUDIO_LINK` call in `scripts/generate-practice-studios.mjs`, the `stageBar` line in `practice-studio-pages.mjs`, `mathStudioBar` in `tools/generate-learning-labs.mjs`, regenerate, and (optionally) delete `math/studio/`. Saved Math Studio data lives under its own key and is untouched by the other surfaces.

## Design layer v3 (2026-12-14)

- Hero: the unit's emblem (`scripts/lib/math-studio-art.mjs`, decorative, mathematically correct: 3(x + 2) = 3x + 6, x + 3 = 7 on a level balance, 35 of 100 squares, mean 4 on a dot plot…), "Today's goal", and **Key words** chips (English + Spanish) that open the same word card as the underlined words.
- Each stage has a colour and icon (Understand teal, Practice amber, Apply terracotta, Reflect sage) on its heading and in the stage bar; text stays navy/ink.
- Lesson trail in Reflect (`assets/math-studio/journey.mjs`, Rive asset `lab-journey`, static SVG underneath).
- Question cards: one surface, larger prompt, feedback with a ✓ / ↻ symbol as well as colour.

## One Practice (2026-12-22)

The Practice Studio is the lab's Practice stage, so each lesson has one practice link on /curriculum/.

- `assets/math-studio/practice-frame.mjs` loads the studio page (`?embed=1`) in a same-origin frame the first time Practice opens. The frame grows with its content, follows the lab's language, and reports "done / total" into `state.practice.studio.<level>`. The Regular / Challenge tabs switch it (6-5 also has Part II).
- `practice-skin.css` gives the studio the lab's design and hides what the lab already shows. Generated and hand-built Unit 4 studios both use it.
- Studio pages, URLs, saves and SCORM packages are unchanged. Homework links and old bookmarks still open them.
- `scripts/lib/math-studio-overlap.mjs` finds lab questions the studio already asks (`practice.inStudio`). Those are not asked again, unless the student had already started one. Run `generate:practice-studios` before `generate:math-studio`.
- 6-8 keeps its hand-picked lab questions first; the studio is an optional set under them.
- "Start this lesson over" clears the lesson's studio saves too.

`experience.css` and `delight.mjs` hold the 2026-12-22 design: unit accents, a hero picture that takes colour from finished work (never from opening a stage), lettered answer cards, math keys on touch screens, and word cards that keep their picture. All motion stops for reduced motion and calm mode.

## Checks

- `npm run validate:math-studio` — Node: contracts, ladder, answer checks, adapters on all 72 models, hand-off verification, registry content, state migration, evidence, generated-file freshness (in `npm test`).
- `npm run validate:math-studio-browser` — Chromium: all 72 lessons through every stage, both hand-off directions, reload restore, Spanish, 390px overflow, axe sample, stage bar on studios and labs.

## Known limits

- Spanish shows wherever the source has Spanish; lab investigation prompts, Create missions, word problems and some vocabulary examples are English-only in the source. No native-speaker review.
- The Practice Studio engine runs in a frame rather than in the lab page: its runtime is ~40 global scripts with its own save, and one copy of it serves both places.

## Keep, Change, Flip in Understand (6-1)

Lesson 6-1 teaches dividing by a fraction, and its worked examples name the shortcut only in passing. Its Understand stage therefore has a **Keep, Change, Flip** step after "Watch me": the student picks one of the lesson's own problems (3 ÷ 1/4, 2 ÷ 1/3, 1/2 ÷ 4), reveals Keep, Change, Flip and Multiply one move at a time, then a bar model that gets the same answer. The problems live in `data/math-studio/keep-change-flip.json`; `scripts/lib/math-studio-kcf.mjs` checks each with exact rationals (the shortcut must equal the quotient and the model must show it, and a problem the model cannot draw is refused at build time) and draws the step. A lesson gets the step only by being listed in that file.

## Lessons with their own Explore model

A shared Learning Lab can model a neighbouring lesson's mathematics. `data/math-studio/explore-overrides.json` gives such a lesson its own Explore model, built on the lesson's own worked example; the registry then keeps only the lab practice items written for that lesson, and the shared lab page stops listing it. Audit of all 46 labs (2026-11-16):

| Lesson | Shared lab modelled | Explore model now |
| --- | --- | --- |
| 2-1 Statistical questions | histogram | Will the Answers Vary? (`stat-question.mjs`, the lesson's own question cards) |
| 2-8 Mean | MAD | Mean as a Fair Share (`fair-share.mjs`) |
| 2-11 Add/subtract decimals | decimal multiplication | Line Up the Decimal Points (`decimal-align.mjs`) |
| 3-2 Rates and unit rates | juice mixer | lab model `rate:shopping` (unit price) |
| 3-9 Equivalent ratios | unit conversion | lab model `ratio:mixer` (scale both quantities) |
| 5-1 Parallelograms | triangle | lab model `area:parallelogram` |
| 5-4 Composite figures | trapezoid | Composite Figures (`composite.mjs`) |
| 5-6 Nets and surface area | volume | lab model `solid:surface` |
| 5-10 Volume of prisms | polygon area | lab model `solid:net` (volume) |
| 6-5 Write and evaluate expressions | distributive property | Parts of an Expression (`parts.mjs`) |
| 6-8 Commutative/associative/identity | GCF lists | Properties Machine (`properties.mjs`) |
| 6-13 Prime factorization | LCM lists | Factor Tree (`prime-tree.mjs`) |
| 6-15 Combine like terms | distributive property | Like Terms Sorter (`like-terms.mjs`) |

The other lessons' labs match their objectives closely enough to keep. Each explorer exports `initialState`, `mount`, `questions` and `transfer`; `studio.mjs` lists them in `EXPLORERS`.
