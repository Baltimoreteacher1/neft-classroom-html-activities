# Rive initiative: completion ledger

Started 2026-12-07 from the "Rive Initiative" brief. Branch `feat/rive-engine-20261207`. This ledger names only
what exists and was tested. Status words: **shipped** (in the code and verified in a browser), **built, off in
production** (works and is verified, but stays on the static version until the licensing item below is decided),
**not started**.

## Rive licensing (Resolved 2026-12-08)

The Rive workspace is now on a paid plan. All 11 Rive assets were republished unwatermarked (`watermarked: false`) via `npm run build:rive -- --force` and are **live by default for all visitors** (with full HTML/SVG fallbacks for reduced motion, offline, or `?rive=off`).

## Experiences

| #   | Experience                      | Route                                                                                                                      | Instructional purpose                                                                                                                                                                                                            | Source                                                       | Implementation                                                                                            | Test evidence                                                                                                 | Limits                                                                                                                                                      | Readiness                                            |
| --- | ------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| A   | Rive infrastructure             | all                                                                                                                        | One adapter, self-hosted runtime, licensing gate, reduced motion, failure recovery, manifest, budgets, pipeline                                                                                                                  | `rive/`, `assets/rive/manifest.json`                         | `assets/rive/rive-stage.js`, `scripts/rive/build-rive.mjs`, `assets/vendor/rive-canvas-lite-2.57.1/`      | `tools/rive-assets.test.mjs` (10 broken contracts caught, 3 projects consistent); `verify:rive-browser` 20/20 | Runtime is ~505 KB gzip on first use                                                                                                                        | shipped                                              |
| B   | Luma, animated                  | thelanguagepage.com `/access-guide/families/` and every Luma surface                                                       | Same family guide, now with idle, blink, breathing, 12 mood poses, word-timed mouth and a pointing arm, all driven by what the panel really does                                                                                 | `rive/luma/` (art converted from `lp/assets/luma/avatar.js`) | `lp/assets/luma/avatar.js`                                                                                | verify journeys 1-4, 7; axe on the welcome                                                                    | Mouth is word-timed, not lip-sync (browsers give word boundaries, not phonemes); the 44px launcher stays SVG on purpose                                     | **live check 2026-12-08: dead on thelanguagepage.com** (front-door CSP `script-src 'self'` blocked `rive.wasm`; every host fell back to SVG). CSP fixed (shipped in `3eda3957c5`); **seen live 2026-12-08**: Luma `data-rive=on`, drawn, no splash, no flag |
| C   | Future Language mission partner | thelanguagepage.com `/access-practice-lab/future-language/...`                                                             | The character visibly reacts to the student's language: the language-to-action engine's `characterMood` (curious, thinking, clarifying, encouraging, celebrating) drives the pose; it talks only while its line is really spoken | `rive/partner/`                                              | `access-practice-lab/src/future-language/partner-rive.js`, `illustrations.js`, `views/future-language.js` | verify journey 5 (student explanation -> engine -> celebrating partner); axe                                  | One rig for all mission characters (accent colour per mission); no new environments or missions were built                                                  | **live check 2026-12-08: dead on thelanguagepage.com** (front-door CSP `script-src 'self'` blocked `rive.wasm`; every host fell back to SVG). CSP fixed (shipped in `3eda3957c5`); **seen live 2026-12-08**: Luma `data-rive=on`, drawn, no splash, no flag |
| F   | Axiom City gate machine         | eduwonderlab.com all 72 `/graphic-novels/axiom-city/` books, incl. L6-6 The Twin Messages and L6-8 The Broken Code Machine | The mechanism each gate guards: jams on a wrong answer (the book's own feedback and hint ladder handle revision), unlocks on a solved gate, bar = gates solved                                                                   | `rive/gate-machine/`                                         | `graphic-novels/_shared/gn-machine.js`, `gn-layer.js`                                                     | verify journey 6 on L6-8 (wrong -> jammed + feedback + hint; keyboard revise -> unlocked, 25%); axe           | Generic machine for every book, not per-episode scene animation; jams on any failed check, including an incomplete one, because that is the book's own fail | shipped: seen live 2026-12-08 on L6-8 (`data-rive=on`, machine drawn, no splash) |
| M1  | Family Math Guide (`family-guide`) | eduwonderlab.com `/lessons/<id>/homework` (the runtime-built practice card `#hw_v4_card`) | Bilingual guide reacting to tab stage, check verdicts and goal progress | `rive/family-guide/` | `assets/rive/rive-math-engine.js` `attachFamilyGuide`, booted by `curriculum/family-connections/shared/family-shell.js` after the family's first tap or key | `verify:rive-browser` family-guide journey (6-6, clean URL) | Until 2026-12-08 it never booted for visitors (boot checked `/homework.html`; the URL is `/homework`); after that fix it loaded the runtime on every first view, now deferred to the first action | shipped |
| M2  | Curriculum Rive Math Engine (lesson companions) | eduwonderlab.com Learning Labs, Practice/Challenge Studios, Family Practice "See it move" | One companion per lesson model, chosen by `assets/rive/rive-map.mjs` (`kind:mode`), drawing that lesson's mathematics with that lesson's bilingual miss text: 12 assets (6 shared, 6 lesson-specific added 2026-12-08) | `rive/<id>/` | `rive-map.mjs`, `rive-math-engine.js`, `curriculum/learning-labs/shared/model.mjs`, `family-shell.js` | `validate:rive-alignment`, `verify:rive-browser` (one journey per new asset + family), `sweep:rive-coverage` 2026-12-08: 62 of 72 Unit 2-9 lessons seen with a topic-matched companion, 0 wrong-topic | Units 1 and 10 unchanged at Joel's word (12 lessons, still the old assets: open question); 10 lessons have none (trapezoid, polygon, pyramid, triangular prism, inequalities) | shipped |
| L1  | Language Studio Coach (`lp-coach`) + upgraded Luma (`luma`) | thelanguagepage.com `/practice/...`, `/access-practice-lab/domain-lab/...`, `/access-guide/families/`, `/access-practice-lab/family` | Live Rive + SVG Language Studio Coach inside every practice set and Context Lab activity reacting to mood (`ready`/`listening`/`thinking`/`hint`/`right`/`retry`/`celebrate`), progress ring, domain accent, and speaking playback; upgraded Luma with celebratory stars, voice waves, pointer eye-tracking, voice greeting, and Tonight's 5-Minute Plan; interactive Family WIDA Score Explorer, Everyday Routine Builder, and Teacher Question Picker | `rive/lp-coach/`, `rive/luma/` | `lp/assets/coach-stage.js`, `lp/assets/practice.js`, `bcpss-teachers/language-studio/studio-coach.js` (every Language Studio activity, 2026-12-10), `lp/assets/family-tools.js`, `lp/assets/luma/{avatar,luma}.js`, `access-practice-lab/src/views/domain-lab.js`, `access-practice-lab/src/family/hub.js` | `validate:rive`, `rive-assets.test.mjs`, `validate:js-syntax`, `verify:rive-browser`, `verify:luma-demos-browser`, `verify:domain-lab-browser` | Full HTML/SVG fallbacks preserved for reduced motion / `?rive=off` | **live check 2026-12-08: dead on thelanguagepage.com** (front-door CSP `script-src 'self'` blocked `rive.wasm`; every host fell back to SVG). CSP fixed (shipped in `3eda3957c5`); **seen live 2026-12-08**: Luma `data-rive=on`, drawn, no splash, no flag |
| V1  | Voice Lab / Speaking Studio mic (`voice-mic`) | thelanguagepage.com `/access-practice-lab/voice/{shadow,ladder,retell}/...`, `/access-practice-lab/speak/<task>` | Shows the microphone hears the student: rings follow their own loudness, waves while the model speaks, a pulse on playback, a settle when a take ends; never judges speech | `rive/voice-mic/` | `voice-mic-stage.js`, `voice-mic-level.js`, `components.js`, `views/speak.js`, `main.js`, `recorder.js` | `voice-mic-rive.test.mjs` (6/6); journey `voice-mic.mjs` | Rive gets one number and four flags; shadow comparison stays SVG (decision in contract); `studios/speaking-sparring.js` not wired | shipped: published unwatermarked 2026-12-08, `verify:rive-browser` 93/93, **seen live** (`data-rive=on`, canvas drawn) after `3eda3957c5` |
| L2  | Sound Bridge (`sound-bridge`) | thelanguagepage.com `/access-practice-lab/voice/sounds/<set>` | A small Luma steps one stone per sound heard right; a miss gets a gentle sway and nothing is lost; no clock, lives or score | `rive/sound-bridge/` | `views/voice-sounds-rive.js`, `voice-sounds.js`, `lang/sound-bridge-rive.js` | `sound-bridge-rive.test.mjs` (6/6); journey `sound-bridge.mjs` | Art drawn for 8 stones; a trigger fired before the file loads is dropped | shipped: published unwatermarked 2026-12-08, `verify:rive-browser` 93/93, **seen live** (`data-rive=on`, canvas drawn) after `3eda3957c5` |
| C2  | Chesapeake wetland scene (`wetland-scene`) | thelanguagepage.com `/access-practice-lab/future-language/simulations/s68-wetland-ecosystem` | The cascade the student explains: marsh grows, water clears, fish return, a lamp settles when the mission's own targets are met | `rive/wetland-scene/` | `future-language/wetland-rive.js`, `wetland-model.js` | `wetland-scene-rive.test.mjs` (9/9); journey `wetland-scene.mjs` | Fish drawn up to 200 (readout keeps the real number); other five labs listed, not built | shipped: published unwatermarked 2026-12-08, `verify:rive-browser` 93/93, **seen live** (`data-rive=on`, canvas drawn) after `3eda3957c5` |
| H1  | Home lighthouse (`hero-harbor`) | thelanguagepage.com `/` | Decorative: the beam turns toward the role door the visitor hovers or focuses | `rive/hero-harbor/` | `views/home-hero-harbor.js`, `home-audience.js` (`.lpa-stage`) | `hero-harbor-rive.test.mjs` (5/5); journey `hero-harbor.mjs` | Static path overlay now aligned to the lighthouse (slightly larger on desktop); early hub gets the wrapper, no Rive | shipped: published unwatermarked 2026-12-08, `verify:rive-browser` 93/93, **seen live** (`data-rive=on`, canvas drawn) after `3eda3957c5` |
| P1  | Progress medallion (`progress`) | thelanguagepage.com `/access-practice-lab/journey/map`, `/access-practice-lab/passport`, `/access-practice-lab/twr` (writing journey, 2026-12-10, `twr/hub-extras.js`) | How much saved practice is finished, with a stamp when a new mission or stamp is earned; never a score | `rive/progress/` | `progress-rive.js`, `progress-model.js`, `journey/ui/pages-map.js`, `views/passport.js` | `progress-rive.test.mjs` (9/9); journey `progress.mjs` | Growth Map not wired (it refuses a single number by design); Spanish needs review | shipped: published unwatermarked 2026-12-08, `verify:rive-browser` 93/93, **seen live** (`data-rive=on`, canvas drawn) after `3eda3957c5` |
| A1  | Holo Tour core (`holo-core`) | thelanguagepage.com `/access-practice-lab/art-museum/holo?task=N` | A ring around four station nodes (Listen, Read, Speak, Write) fills as the learner finishes each WIDA domain on one artwork; the centre gem bursts once when the holo card is minted; never a score | `rive/holo-core/` | `views/art-museum-holo.js` (`holoCoreHTML`, `mountCore`) | journey `holo-core.mjs`; `verify:rive-browser` 191/191 (2026-12-10); `art-museum-e2e` PASS | Header core only; the minted card itself stays CSS (tilt + shine) | shipped 2026-12-10, published unwatermarked (2,983 bytes) |
| S1  | Phonics Mouth Articulation Coach (`phonics-mouth`) | thelanguagepage.com `/access-practice-lab/science-of-reading` (Sound Wall & `/k`, `/1`, `/2`, `/k-2`) | Shows 8 mouth/lip/tongue postures, 4 airflow patterns (plosive puff, fricative stream, nasal resonance, none), and voiced throat vibration ring for speech-to-print phoneme awareness | `rive/phonics-mouth/` (`scripts/rive/generate-sor-rml.mjs`) | `src/sor/sor-rive.js`, `src/views/science-of-reading.js`, `src/sor/k2-studio.js` | `validate:rive`, headless screenshot verification, Playwright + axe SoR studio journey | Mouth postures are pedagogical diagrams, not real-time mic lip-sync | built & published unwatermarked 2026-12-14 (5,754 bytes) |
| S2  | Continuous Blending & Magic-E Track (`blending-train`) | thelanguagepage.com `/access-practice-lab/science-of-reading` (`/k`, `/1`, `/2`, `/k-2`, `/lesson/<id>`) | Sound carriages (1..4 dots + colour tokens) glide smoothly together along a continuous blending track as the learner slides `blendProgress` 0->100, lighting a golden Silent-E arch from final `e` back to the long vowel when `magicE=true` | `rive/blending-train/` (`scripts/rive/generate-sor-rml.mjs`) | `src/sor/sor-rive.js`, `src/views/science-of-reading.js`, `src/sor/k2-studio.js`, `src/sor/player.js` | `validate:rive`, headless screenshot verification, Playwright + axe SoR studio journey | Draws up to 4 carriages; words with 5+ units clamp visual carriages at 4 while HTML shows every box | built & published unwatermarked 2026-12-14 (4,320 bytes) |

Note on F: the HTML status strip (Gate locked / Jammed: revise and check again / Unlocked, with the progress
bar) is the fallback, shown under reduced motion, `?rive=off` or a runtime failure. Since the unwatermarked
republish (2026-12-08) visitors see the Rive machine.

Correction 2026-12-08: the licensing section above said every asset was "live by default for all visitors". In a
real browser that morning only the eduwonderlab.com hosts were: thelanguagepage.com's CSP blocked WebAssembly
(rows B, C, L1) and the family homework pages never booted Rive at their clean URLs (row M1). Rows now state
what was seen.

## Second pass: shipped 2026-12-07 (main `4ca178177d`)

These are HTML/SVG experiences, not Rive files (the licensing gate above would have kept new .riv art off). Each
was tested on its own branch with a unit test and a Chromium journey (wrong answer, revision, keyboard, reduced
motion, 390px, axe). After merging, the site build and the unit tests ran; the browser journeys were **not** rerun
on the combined build, and the live check was a page-load check, not a journey.

| Experience                                      | Route                                                                                                   | Tests (`tools/`)                          |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| Expression & Equation Lab (Units 6 and 8)       | eduwonderlab.com `/curriculum/expression-lab/?lesson=6-5`                                               | `expression-lab`                          |
| Math manipulatives, Grades 1-4 (15 models)      | eduwonderlab.com `/math/fluency-lab/manipulatives/`                                                     | `manip-g1-4`                              |
| Math manipulatives, Grades 5-8 (21 models)      | eduwonderlab.com `/math/fluency-lab/manipulatives/g5-8/`                                                | `manipulatives-g5-8`                      |
| Visual Model Builder (teacher) and student page | eduwonderlab.com `/teacher-tools/model-builder/`, `/models/?m=...`                                      | `visual-model-builder`                    |
| Family explainers                               | eduwonderlab.com `/curriculum/family-connections/explainers/`; LP `/access-guide/families/language-at-home/` | `family-explainers`                  |
| Luma step-by-step family guides (6)             | thelanguagepage.com `/access-guide/families/` and inside Luma                                           | `luma-demos`                              |
| ACCESS Context Lab (19 activities per band)     | thelanguagepage.com `/access-practice-lab/domain-lab`                                                   | `access-domain-lab`                       |
| Math Literacy: Represent & Explain              | thelanguagepage.com `/access-practice-lab/math-literacy/explain`                                        | `mls-explain`                             |
| Book Studio Story Explorer (3 books)            | thelanguagepage.com `/access-practice-lab/book-studio/explore`                                          | `book-explore`                            |
| Future Language world missions (18)             | thelanguagepage.com `/access-practice-lab/future-language/<system>/fw35-...?band=3-5`                   | `future-language`                         |

Also fixed: `engine/core/algebra/index.js` is now published, so Family Math Studio no longer fails on a 404.

A separate session added a Rive mathematics engine the same day (`assets/rive/rive-math-engine.js`, seven .riv
files). It loads through the same adapter and licensing gate. It is not reviewed or tested by this ledger.

## Third pass: Language-to-Action Engine (2026-12-08)

| Experience | Route | Purpose | Source | Implementation | Test evidence | Limits | Readiness |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Future Language engine (`fl-engine`) | thelanguagepage.com `/access-practice-lab/future-language` hero; home door "The Future of Language Learning" uses the same art (`pictures/atlas/future-engine.svg`) | The learner sees their own path through the six labs: a voice core with six lab stars that fill as that lab's missions are finished for their band; the legend states each count in words and filters the labs | `rive/fl-engine/` (generated by `scripts/rive/generate-future-engine-rml.mjs`) | `future-language/engine-progress.js` (decides progress), `illustrations.js` `renderEngineSVG()`, `engine-rive.js`, `views/future-language.js` | `tools/future-language.test.mjs` (2 new tests: band-only counting, repeat evidence, corrupt state, SVG fill/focus, contract keys); `verify:rive-browser` journey 8 (overlay box, values from evidence, keyboard focus via legend, live canvas after re-render, default visit mounts the licensed engine, axe, 390px) | Progress counts finished transfer tasks only; a started mission shows in no star. Home door art is static (an `<img>`), not Rive | live for every visitor (Rive over the static SVG + legend) |

## Licensed and switched on (2026-12-08)

Joel moved the Rive workspace to a paid plan. `c94d2a3b20` republished the existing assets with no splash, and
`fl-engine` was published from the paid workspace on top of it (a `npm run build:rive -- --force` run on that head
reproduced the other 12 files byte for byte). All 13 manifest entries are `watermarked: false`, 1.8-9.6 KB each.
Every row above marked "built, off in production" is now **live for every visitor**; the static SVG/HTML versions
remain the fallback (reduced motion, `?rive=off`, `<html data-rive="off">`, runtime failure). `verify:rive-browser`
27/27, with the default-visit journeys asserting that licensed assets mount.
## Assessed, not built (2026-12-08)

- Language Museum rooms (clue gallery/harbor, sentence workshop/garden, harbor radio/observatory, word machine):
  flat SVGs of 1.8-3.9 KB (15-35 paths, gradients only, no filters or raster) that `rive svg` converts cleanly, but
  with no named moving parts and only "detail tapped" and the exhibit's check result as host state. About 1-2 hours
  and one publish per room. Not clearly cheap enough to build now.
- Future Language labs other than the wetland: Worlds (`worldState`, `characterMood`, clues found, `simulateWorld()`
  outcome/progress), Encounters (mostly covered by `partner`), Voice (rubric coverage, `modelPlaying`, `recording`),
  Director (setting/mood enums, beats filled 0-3), Council (choice, stakeholders persuaded, twist shown).
- Fixed 2026-12-08: `rive/lp-coach/lp-coach.rml` `progressHalo` bound property keys 15 and 16 (rotation, scaleX), so
  the halo stretched sideways instead of growing. Now 16 and 17 (scaleX, scaleY); headless renders at progress 0 and
  100 show a round halo growing; republished (1 publish).

## Correction, 2026-12-08

The M1 and M2 rows above said "all 166 homework pages", "all 72 Practice/Challenge Studios" and "Family Practice Explore
(`#hw_motion`)". A browser sweep the same morning (`npm run sweep:rive-coverage`, report in
`~/Documents/EduWonderLab/reports-2026-12-08/`) found: 0 of 145 Unit 2-9 homework pages loaded the engine; 15 of 72
lesson benches showed a companion about other mathematics (2-6/2-7/2-11/2-12 the mean/median balance, 6-1..6-13 the
algebra tiles), and the coach said the same unit-wide line on every miss; the curriculum inventory's "integrated" came
from a per-unit lookup table, not an observation. Fixed in two ships: the mapping became per lesson model and those 15
lessons first lost the wrong companion, then got their own (six new assets); the inventory now takes "integrated" only
from the sweep (`data/rive-coverage-sweep.json`).

Open question for Joel: Units 1 and 10 (12 lessons) still show the algebra tiles / mean-median / number-line companions
they had; left as they were at his word ("do not do units 1 and 10").

## Known limits

- All new Spanish is a draft without native-speaker review.
- Lesson pages do not link to the Expression & Equation Lab; the curriculum home does.
- The Model Builder is behind the teacher gate and was not viewed live.
- Story Explorer interactions are authored as data in code; a learner's own Book Studio book cannot carry them.
- Grades 1-4 add/subtract stops at three digits.
- Future Language and Context Lab feedback matches keywords and phrases; unusual wording can be misread.
- Read-aloud was tested with a scripted speech engine, not device voices.
- No independent instructional review of any new activity.

## Rollback

Each layer can be switched off without a deploy: `?rive=off` per device, or `<html data-rive="off">`. To remove
the code: revert the branch's commits; hosts fall back to the exact markup they had before (the SVG and HTML are
unchanged apart from the Future Language wrapper span and the Axiom status strip).

## Luma practice rail

`luma-practice` is a paid-workspace export with no watermark. The progress value comes from the current practice step in `lp/assets/luma/practice-loop.js`. The numbered order and current step remain in HTML. Site reduced motion, low-data mode and Rive load failure keep the HTML rail. The rail uses the existing front-layer WebAssembly policy and self-hosted runtime.

## WIDA Data Studio (2026-12-08)

Six studio graphics on thelanguagepage.com `/access-teacher/predictive/`: `states`, `hero-board`,
`uncertainty-explorer`, `evidence-key`, `level-ladder`, `import-dropzone`. They use the full canvas runtime and
their own bridge and gate (`npm run verify:rive-studio`). Decisions, measurements, what was not built and what
was not verified (screen reader, Safari, Firefox, touch, a real Chromebook): [../rive-plan.md](../rive-plan.md).

## Expression Lens: assessed for Rive, built as HTML/SVG (2026-12-08)

A tile-and-tray Rive companion for the expressions studios (`rive/expression-lens/`) was built, published and then
removed the same day: Joel found the picture confusing twice and chose "arrows on the expression" instead. Arrows must
land on exact characters of page text, which a Rive artboard cannot measure, so the shipped Expression Lens
(`assets/studio/expression-lens.mjs`) is HTML text with SVG arrows and CSS motion. It loads on every studio whose
standard topic is `expressions` (6-4, 6-5, 6-6, 6-8, 6-14, 6-15, 9-1..9-4) and shows only on items it can rewrite
exactly. Proof: `tools/expression-lens.test.mjs`, `npm run verify:expression-lens-browser`.

## Reference map and agent tooling (2026-12-09)

Request: "permanent Rive integration across Claude Code, Codex and Antigravity", including 14 reference components.
Audited against origin/main before building anything. Result: 7 of 14 already shipped as licensed assets with hosts and
gates; the rest are decisions, not omissions. Nothing new was built into production.

| Requested | Status | Where |
| --- | --- | --- |
| Number line | shipped | `number-coord` (Units 7, 9) |
| Fraction model | shipped | `fraction-groups` |
| Factor-pair array builder | partial | `factor-multiple` draws GCF/LCM; factor-pair arrays are HTML manipulatives |
| Algebra tiles | shipped, sensitive | `algebra-tiles`; Joel rejected tile pictures twice (2026-12-08), mock up before changing |
| Ratio / proportional model | shipped | `ratio-percent` |
| Step-by-step explanation | not Rive | Expression Lens (HTML), picked by Joel from 3 mockups; Rive cannot point at page text |
| Hint and feedback | shipped | coach strip in `rive-math-engine.js`, words in `rive-map.mjs` |
| Luma states | shipped | `luma`: 12 moods (idle, greeting, listening, thinking, speaking, explaining, pointing, asking, encouraging, celebrating, uncertain, offline) |
| Vocabulary visualization | not built | no host event a Rive file would draw; HTML Word Flip and vocab popups ship |
| Sentence builder | partial | `luma-studio` sentence bar; builder is the HTML sentence-frames tool |
| Conversation scenario | partial | `sound-bridge`, `wetland-scene` (driven by real simulator state) |
| Visual sequencing | not built | needs a host event and a mockup first |
| Proficiency scaffolding | not Rive | WIDA supports are HTML; `level-ladder` is teacher data |
| Family navigation guide | shipped | `family-guide`, Luma family guides |

Rule for the 3 not-built rows: build only after Joel picks one from a mockup and the host names the event or state the
asset would draw. Otherwise it is decoration.

Preview: `tools/rive/reference.html` (not published; `tools/` is excluded from the build) maps each request to its asset
and links every manifest entry into `tools/rive/harness.html`.

Agent setup (outside this repo): skill `rive-education` is canonical in `~/.agents/skills/rive-education/` and linked
into `~/.claude/skills`, `~/.codex/skills`, `~/.gemini/skills`; the Rive Desktop MCP (`http://127.0.0.1:9791/mcp`) is
registered in Claude Code, Codex, Antigravity IDE (`~/.gemini/config/mcp_config.json`), `~/.agents/mcp.json` and Gemini CLI.

## Wave 1 and 2: new assets and reused hosts (2026-12-09)

Built from the three audits (`~/reports/rive-audit-*.md`). Every row names the real host state it draws; Rive never
decides. Each has a unit test and a Chromium journey (390 and 1280px, `?rive=off`, reduced motion, keyboard, axe, console).

| Experience | Route | Asset | Host state drawn | Test |
| --- | --- | --- | --- | --- |
| Word parts (vocabulary visualization) | ACCESS Lab, Vocab Academy Word Builder | `word-parts` (new) | slots placed; `wordReal` only after the game validates a real word | `tools/word-parts-rive.test.mjs`, `verify:rive-games-browser` |
| Story path (visual sequencing) | ACCESS Lab, Story Creator | `story-path` (new) | panels finished in the fixed four-panel order | `tools/story-path-rive.test.mjs`, `verify:rive-games-browser` |
| Talk turns (conversation scenario) | ACCESS Lab, Conversation Crossroads | `talk-turns` (new) | real phase, real recording state, pick outcome; no simulated AI | `tools/talk-turns-rive.test.mjs`, `verify:rive-games-browser` |
| Mic on every recorder | ACCESS Lab recorders (about 18 hosts), Readiness Kit | `voice-mic` (reused) | `recorderHTML` default `mic = true`; level and recording state from the real recorder | `tools/verify-rive-mic-browser.mjs` |
| Assigned work ring | Student Hub "From your teacher" | `progress` (reused) | finished / total of assigned work; no due dates or overdue | `tools/assigned-progress.test.mjs`, `tools/verify-rive-hub-progress-browser.mjs` |
| Escape Room lock | ACCESS Lab, Escape Room | `gate-machine` (reused) | `rs.status`, `rs.tries`, chambers cleared; revealed round stays jammed | `tools/escape-room-rive.test.mjs`, `tools/verify-rive-escape-room-browser.mjs` |
| Expedition world scene | eduwonderlab.com Learning Labs, Units 2-9 (40 labs) | `expedition-world` (new) | `expedition.repaired`, `selected`, theme; Units 1 and 10 labs keep their SVG | `tools/expedition-world-rive.test.mjs`, `tools/verify-rive-expedition-browser.mjs` |

Decided against (reasons in the audit reports): Room Timer rotation (no-timer rule), badge-earned (streak feel), the
expedition game engine (combo streaks), trapezoid/pyramid/prism/inequality companions (motion figures, JSXGraph and
Three.js already cover them), Fluency Buddy (affective only), connector climb, word garden, journey rail.

Shared stage helper for views that re-render their whole page: `access-practice-lab/src/views/rive-keep.js`.
Spanish text added by this wave: none new except the talk-turns turn line, which is unreviewed.
Open: Reality recorder Record button did nothing in one probe (not traced, change is additive markup only); Safari and
real-device checks not run; Spanish review of the talk-turns line.

## Answer cue on the shared coach toast (2026-12-09)

| Experience | Route | Asset | Host state drawn | Test |
| --- | --- | --- | --- | --- |
| Coach toast mark | every page that loads `assets/game-fx.js` (math-lab-missions, games, labs; misconception-lab opts out via `<meta name="gfx-rive" content="off">`) | `answer-cue` (new, 1 KB) | `showCoachToast` kind: good = star, tip = lightbulb; the page's own checker decides | Chromium probe (good and tip draw; reduced motion keeps the emoji) |

Open: Safari and real-device checks not run; the pre-existing `web-vitals` console error on mission pages is unrelated.

## Future Language 10x: partner archetypes (2026-12-09)

`partner` republished (10,686 bytes, under the 80 KB cap). Two new view-model inputs, both set by the host from data
it already has: `archetype` (enum, from `archetypeFor(character)` in `character-archetypes.js`: scientist, engineer,
commander, elder, caretaker, civic, explorer, guide) picks the accessories, and `energy` sets how lively the idle
breathing and sway are. `mood` still comes only from `evaluateResponse()`; Rive scores nothing. The static fallback is
`renderArchetypePortraitSVG()`, which draws the same archetype and mood. Mounted only through `mountRiveAsset()` in
`partner-rive.js`; `?rive=off` and reduced motion keep the SVG portrait. Verified by `validate:rive`,
`verify:rive-browser` and `tools/verify-fl-award-browser.mjs` (390/1366/1440, calm mode, `?rive=off`).

`fl-engine` republished (9,634 bytes) the same day: its six lab colours move onto the site palette (Bright Teal,
Soft Sky, Warm Sun, Terracotta, Botanical Green, light Warm Sun) to match `ENGINE_LABS` in `engine-progress.js`. The
old council pink `#f08cbb` sat inside the banned violet/magenta hue range. Mood and values are unchanged.

## Math Literacy Studio: Language Quest, Language Compass, Sentence Bridge (2026-12-10)

| Experience | Route | Asset | Host state drawn | Test |
| --- | --- | --- | --- | --- |
| Language Compass | `/access-practice-lab/math-literacy` (student door), `/math-literacy/skill/<id>` (Four ways into this skill), `/math-literacy/quest/<id>` | `mls-compass` (new, 8.3 KB) | four WIDA domain rings from `questValues()`, focus from the station on screen or the hovered domain card, `audio` while the listening script plays, `celebrate` on completion | `tools/mls-quest-e2e.mjs`, `tools/mls-quest.test.mjs` |
| Sentence Bridge | `/math-literacy/quest/<id>` Write station | `mls-bridge` (new, 4.6 KB) | `bridgeProgress()` whole planks, `wobble` on a refused tile, `cross` on the finished because-sentence | same |

Both RML sources are generated by `scripts/rive/generate-mls-rml.mjs` from `access-practice-lab/src/mls/quest-art.js`,
the module that also draws the static SVG fallbacks, so the two cannot drift. Rive decides nothing: answers, tiles and
progress are checked in `quest-model.js` (tested on all 95 skills at all three support levels). Verified in Chromium at
1280 and 390 px with axe (WCAG 2.2 AA), `?rive=off`, reduced motion and keyboard, on K, grade 3, grade 6 and grade 8 skills.
Open: Safari and real-device checks not run; the Quest's Spanish UI strings are machine-drafted and unreviewed.

## Book Maker: the student's own book studio (2026-12-10)

| Experience | Route | Asset | Host state drawn | Test |
| --- | --- | --- | --- | --- |
| The growing book | `/access-practice-lab/book-studio/make/<id>` (page, author and finished screens) | `book-maker` (new, 6.2 KB) | `pagesTotal`, `pagesDone` (pages with words or a recording), `current`, `ink` (words / the grade group's goal) from `maker.js`; `flip` on a page turn, `added` on a picture, feeling, mood or author picture, `finish` once | `tools/book-maker.test.mjs`, Chromium walk of K / 3-5 / 6-8 at 1280 and 390 px with axe |
| Record my voice | same, stage tools | `voice-mic` (reused, contract unchanged) | `level` from `recorder.js` onLevel (smoothed in `maker-voice.js`), `recording`, `done` when the take is saved | same |
| Book coach | every Book Maker screen | `lp-coach` (reused, via `lp/assets/coach-stage.js`) | `mood` from real events (a picture chosen, the word goal met, listening while Say it / Record runs, celebrate when finished), `talking` while read-aloud plays, `progress` = pages done | same |

Mounted only through `mountRiveAsset()` (`access-practice-lab/src/book/maker-stage.js`, coach through `coach-stage.js`).
Each host shows an SVG first (book, microphone, coach orb); the page dots, word meter and recorder buttons carry the
same state in words. Verified: `?rive=off` and reduced motion keep the SVGs and stop the page-turn and pop-in motion; no
console errors from the maker. Open: Safari, real-device microphone and screen-reader checks not run.

## Language Studio living scene (2026-12-14)

| Experience | Route | Asset | Host state drawn | Test |
| --- | --- | --- | --- | --- |
| Scene banner above every Studio activity | `/bcpss-teachers/language-studio/?unit=…&a=…` (all 32 activity kinds) | `studio-scene` (new, 24 KB; generated by `scripts/rive/generate-studio-scene-rml.mjs`) | `built` 0–5 from the activity's own meter, or one per right answer when there is no meter, and 6 on `done()`, never lowered; `domain` sky; `right` sparkle, `retry` tree sway, `celebrate` fireworks and parallax | `tools/twr-unit-index.test.mjs` (wiring); Chromium probe: word sort solved by tapping built 0→5→6, win card shown |

Mounted only through `mountRiveAsset()` from `bcpss-teachers/language-studio/studio-play.js`, fed by the shared answer
signals in `studio-signals.js` (the coach reads the same events). The page judges every answer; the scene only draws
what the page already decided, and shows no score, streak, count or timer. The host shows a sky gradient with the
domain art first. Verified: `?rive=off` and reduced motion keep that still; 390px reflows with no horizontal scroll;
canvas `aria-hidden`. No Feather in this file: `@rive-app/canvas-lite` paints feathered fills as hard-edged shapes,
so soft light is drawn with gradients. Open: Safari and real-device checks not run.

## Learning Lab journey trail (2026-12-14)

| Experience | Route | Asset | Host state drawn | Test |
| --- | --- | --- | --- | --- |
| The lesson route | `/math/studio/<lesson>/` (all 72 lessons), Reflect stage (moved from the route map 2026-12-22) | `lab-journey` (new, 3.2 KB) | `journeyValues()`: `s1`-`s4` visited core stages, `trail` to the furthest station, `current` stage; `arrive` on a stage change, `complete` once per session on the first visit to the fourth stage | `tools/math-studio.test.mjs` (journeyValues), `validate:math-studio-browser` |

Visits are navigation cues, never grades. Static `journeySVG()` underneath; the stage bar carries
the same state in text (EN/ES). Reduced motion keeps the SVG. Verified in Chromium at 1280 and 390 px (Rive on at 1280;
at 390 the trail mounts when scrolled near). Open: Safari and real-device checks not run.

## 4-Domain 3D + Rive Interactive Studios (Listening, Reading, Speaking, Writing) (2026-12-14)

| Experience | Route | Asset | Host state drawn | Test |
| --- | --- | --- | --- | --- |
| 3D Sound & Signal Stage | `/access-practice-lab/Listening`, `/access-practice-lab/Listening/<tier>/<id>`, `/access-practice-lab/domain-lab/Listening[/<id>]`, `/wida-access/listening/` | `studio-listening` (new, 9.6 KB) + Three.js 3D Orbit Lab | `progress` (0..1) and `stage` (0..3) from audio plays, signal clues, and verified answers; `playing` while audio/speech plays; `pulse` trigger on clue/check | `tools/domain-studios-3d.test.mjs`, `tools/rive-journeys/domain-studios-3d.mjs` |
| 3D Reading Atelier & Evidence Prism | `/access-practice-lab/Reading`, `/access-practice-lab/Reading/<tier>/<id>`, `/access-practice-lab/reading-room[/<id>]`, `/access-practice-lab/domain-lab/Reading[/<id>]`, `/wida-access/reading/` | `studio-reading` (new, 12.9 KB) + Three.js 3D Orbit Lab | `progress` (0..1) and `stage` (0..3) from passage reading, pinned evidence/annotations, and verified comprehension; `scanning` while evidence tools are active; `unlock` trigger | same |
| 3D Expression Amphitheater | `/access-practice-lab/Speaking`, `/access-practice-lab/Speaking/<tier>/<id>`, `/access-practice-lab/speak[/<id>]`, `/access-practice-lab/domain-lab/Speaking[/<id>]`, `/wida-access/speaking/` | `studio-speaking` (new, 10.0 KB) + Three.js 3D Orbit Lab | `progress` (0..1), `stage` (0..3), `speaking` boolean, and `energy` (0..1 loudness envelope) from plan slots, word pins, recorded takes/turns, and self-checks; `celebrate` trigger | same |
| 3D Composition Architect | `/access-practice-lab/Writing`, `/access-practice-lab/Writing/<tier>/<id>`, `/access-practice-lab/write[/<id>]`, `/access-practice-lab/domain-lab/Writing[/<id>]`, `/wida-access/writing/` | `studio-writing` (new, 12.9 KB) + Three.js 3D Orbit Lab | `progress` (0..1), `stage` (0..3), and `drafting` boolean from plan notes, word/sentence count, academic linking words, evidence quotes, and draft revisions; `build` trigger | same |

All four RML projects are generated by `scripts/rive/generate-domain-studios-rml.mjs` from `access-practice-lab/src/domain-studios/studio-art.js`, the same module that draws the deterministic 2.5D isometric SVG fallbacks. Rive and Three.js compute no scores or grades: `studio-model.js` derives milestone states strictly from observable device practice. Verified in Chromium at 1280 and 390 px with axe (WCAG 2.2 AA), `?rive=off`, reduced motion, and keyboard controls. Open: Safari and real-device checks not run.
