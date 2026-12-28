# Rive experience layer

How Rive is used on eduwonderlab.com and thelanguagepage.com, and how to add the next experience without
rediscovering any of this. What shipped, and what did not, is in [LEDGER.md](LEDGER.md).

## The rules

1. **The page works without Rive.** Every Rive experience draws on top of an HTML/SVG version that already
   carries the meaning. Rive off, slow, unsupported, unlicensed, or reduced motion on: the visitor sees and uses
   the static version. A canvas is never the only way to read or do anything.
2. **Rive never decides anything.** The host computes state from its own model (Luma's panel state, the Future
   Language engine's `characterMood`, the Axiom book's gate checker) and writes it to the file's view model by
   name. Mathematics and evaluation stay in JavaScript and are tested there.
3. **One adapter, one runtime.** Every host calls `mountRiveAsset()` in `assets/rive/rive-stage.js`. The runtime
   (`@rive-app/canvas-lite` 2.57.1) is self-hosted in `assets/vendor/rive-canvas-lite-2.57.1/`; the CDN fallbacks
   are switched off. No page downloads it until a Rive host scrolls within 200px of the viewport.
4. **The canvas is decoration of a stated fact.** It is `aria-hidden`, `tabindex=-1` and `pointer-events: none`;
   the fallback underneath keeps its accessible name (it is made transparent, not hidden).
5. **Honest motion.** Luma's mouth moves on real speech word boundaries (word-timed, not lip-sync); the Future
   Language partner talks only while `speak()` is playing its line; the Axiom machine jams only when the book's
   own checker marked an answer wrong.

## Licensing (read before shipping)

**Status 2026-12-08: licensed.** Joel's workspace is on a paid Rive plan. Every project was republished with
`npm run build:rive -- --force`; all 13 assets in `assets/rive/manifest.json` are `watermarked: false`, so every
visitor gets the Rive versions (the static SVG/HTML stays underneath as the fallback). The rules below still
apply if a future asset is ever published from a Free workspace.

A `.riv` published from a **Free** Rive workspace plays a Rive splash screen ([rive.app/pricing](https://rive.app/pricing):
"Free exports play a Rive splash screen"; Free also allows 50 CLI publishes a month). Removing it needs the
Cadet plan or higher. The runtimes themselves are MIT and royalty-free.

`scripts/rive/build-rive.mjs` records `"watermarked": true` in `assets/rive/manifest.json` when the CLI reports
it. `mountRiveAsset()` does **not** mount a watermarked asset for ordinary visitors: they keep the static
version, and the runtime is not downloaded. `?rive=preview` (remembered on the device; `?rive=on` clears it)
shows watermarked assets, splash included, for review. **Never hide, crop or delay-reveal the splash**; that
would circumvent Rive's terms.

To turn everything on: move the workspace to a plan without the splash, then
`npm run build:rive -- --force` (re-publishes every project, updates the manifest), commit, ship.

Kill switches: `<html data-rive="off">`, `?rive=off` (remembered per device), `localStorage["rive:off"]="1"`.

## Files

| Path                            | What                                                                                                                                  |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `rive/<id>/`                    | Editable source: `rive.yaml`, `<id>.rml`, `contract.json`. Opens in the Rive editor via `rive push` / `--rev`. Not copied to `dist/`. |
| `assets/rive/<id>.riv`          | Compiled asset (written by `npm run build:rive`, never by hand).                                                                      |
| `assets/rive/manifest.json`     | Per asset: file, bytes, sha256, source hash, artboard, state machine, view-model contract, watermark flag, hosts.                     |
| `assets/rive/rive-stage.js`     | The adapter: lazy load, licensing gate, reduced motion, visibility pause, resize, failure fallback, value queue.                      |
| `scripts/rive/build-rive.mjs`   | `validate:rive` (offline check) and `build:rive` (verify, inspect, publish changed projects).                                         |
| `tools/rive-assets.test.mjs`    | Contract checker proven on 10 broken contracts, then run on the real projects (in `npm test`).                                        |
| `tools/verify-rive-browser.mjs` | `verify:rive-browser`: the journeys below in Chromium, with axe.                                                                      |
| `tools/rive/harness.html`       | Bare harness for one asset: `/tools/rive/harness.html?src=/assets/rive/<id>.riv&ab=<Artboard>&sm=<Machine>&rive=preview`.             |
| `assets/rive/rive-map.mjs` | **The one mapping**: which asset a lab model (`kind:mode`, then `kind`) gets, `null` where no asset draws its mathematics, and the per-model bilingual coach text with its misconception tag. Pure; read by the engine, `validate:rive-alignment` and the inventory. |
| `assets/rive/rive-math-engine.js` | Shared EduWonderLab Rive Mathematics Engine: maps host state to view-model values, picks the trap highlight the art depicts, renders the coach strip, lifecycle controller. Takes the asset and words from `rive-map.mjs`. |
| `tools/validate-rive-alignment.mjs` | `validate:rive-alignment`: every lesson's companion draws that lesson's standard topic (contract `topics`) and speaks its own words. |
| `tools/sweep-rive-coverage.mjs` | `sweep:rive-coverage`: what every lab, studio and homework page really mounts, observed in Chromium. |
| `scripts/rive/generate-future-engine-rml.mjs` | Generates `rive/fl-engine/` from the layout in `future-language/engine-progress.js` (`ENGINE_FRAME`, `ENGINE_LABS`), so the Rive file and the static SVG cannot drift. |
| `scripts/rive/generate-math-rml.mjs` | Programmatic RML + `contract.json` generator for the 7 reusable curriculum Rive assets. |
| `docs/rive/CURRICULUM_INVENTORY.md` | Machine-generated 84-lesson curriculum inventory (`data/rive-curriculum-inventory.json`) built by `scripts/rive/build-curriculum-inventory.mjs`. |

## Shipped experiences

| id             | Host                                                                                              | State comes from                                                                                                                                               | Fallback                                      |
| -------------- | ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| `luma`         | `lp/assets/luma/avatar.js` (every Luma surface: families welcome, panel, ACCESS lab family start) | `AVATAR_STATES` set by the panel (`thinking` while loading, `speaking` on real speech, `offline`, `listening` only with the mic really on), `look()`, `word()` | The existing SVG avatar                       |
| `partner`      | `access-practice-lab/src/future-language/partner-rive.js`                                         | `evaluateResponse().characterMood`, `mission.character.accent`, `speak()` promise                                                                              | `renderCharacterSVG()`                        |
| `gate-machine` | `graphic-novels/_shared/gn-machine.js`, loaded by `gn-layer.js` in all 72 Axiom City books | `.gatefeedback.bad`, `.gatesolved`, `#badges` | HTML status strip with the same words and bar |
| `family-guide` | `assets/rive/rive-math-engine.js` `attachFamilyGuide`, booted by `curriculum/family-connections/shared/family-shell.js` on `/lessons/<id>/homework` once the practice card `#hw_v4_card .hw-v4-stage` exists (built at runtime when the family starts practising; it is not in the static HTML) | Tab stage (`see`/`try_together`/`try_solo`/`explain`), check verdicts, `hwGoalSnapshot()` | Existing Family Studio CSS/SVG buddy |
| `math-balance` | `assets/rive/rive-math-engine.js` → `curriculum/learning-labs/shared/model.mjs` (labs, Practice/Challenge Studios, Family Practice "See it move"): `balance` (8-1..8-3). Inequalities (8-4..8-7) get none. | Authoritative `math.mjs` `lhs`/`rhs`/`value` and check outcomes | Authoritative SVG balance scale & readout |
| `algebra-tiles` | same hosts: `expression` (6-5, 6-6, 6-14, 6-15) | `groups`, `xScale`, `unitScale`, `distributed`, partial-distribution trap (distribute mode only) | Authoritative SVG area/tile diagram & readout |
| `ratio-percent` | same hosts: `ratio`, `rate`, `conversion`, `percent`, `growth:ratio-graph|rider` (Units 3, 4) | `partA`, `partB`, `percent`, `mode` (`tape`/`percent`/`rate_compare`), additive trap | Authoritative SVG tape / hundred-grid & readout |
| `number-coord` | same hosts: `line`, `coordinates` (Unit 7), `growth` input→output (Unit 9) | `posX`, `posY`, `magnitude`, `mode` (`number_line`/`coordinate`/`io_machine`) | Authoritative SVG number line / coordinate plane |
| `geometry-morph` | same hosts: `area:parallelogram`, `area:triangle`, `solid:net|faces|surface` (5-1, 5-2, 5-5, 5-6; lab 5-7/5-8). Trapezoid, polygon, pyramid and triangular-prism benches get none (the art draws none of them) | `baseScale`, `heightScale`, `morph`, `mode` (`parallelogram`/`triangle`/`prism_net`) | Authoritative SVG polygon/net + Three.js 3D |
| `stats-balance` | same hosts: `data:median`, `data:mean-mad`, `data:outlier` (2-3, 2-8, 2-9, 2-10) | `meanPos`, `medianPos`, `outlierPos`, `spread`, mean-vs-median trap (outlier mode only) | Authoritative SVG dot plot & readout |
| `long-division` | same hosts: `division` (2-6, 2-7) | groups of the divisor that fit the dividend, group length, remainder, decimal shift | Authoritative SVG model & readout |
| `decimal-place` | same hosts: `decimal:columns`, `decimal:receipt` (2-11, 2-12) | digits of the sum/difference or product by place value | Authoritative SVG columns / receipt & readout |
| `fraction-groups` | same hosts: `fraction` (6-1, 6-2, 6-9, 6-10, 6-11) | supply, serving size b/c, servings that fit, partial serving | Authoritative SVG model & readout |
| `exponent-grow` | same hosts: `power` (6-3, 6-4) | base^k bars against base × exponent, the +c after the power | Authoritative SVG copies picture & readout |
| `factor-multiple` | same hosts: `factors` (6-7, 6-8, 6-12, 6-13) | GCF blocks or LCM jump tracks | Authoritative SVG model & readout |
| `data-shape` | same hosts: `data:histogram`, `data:box`, `data:spread` (2-1, 2-2, 2-4, 2-5) | six bins, or min / Q1 / median / Q3 / max | Authoritative SVG histogram / box plot & readout |
| `fl-engine` | `access-practice-lab/src/future-language/engine-rive.js` (Future Language Lab hero, thelanguagepage.com `/access-practice-lab/future-language`) | `labProgress()` / `engineValues()` in `future-language/engine-progress.js`: missions finished per lab for the learner's band, overall share, and the lab filter (`focus`) | `renderEngineSVG()` constellation (same layout, `ENGINE_LABS`) + HTML legend stating each lab's count in words |
| `voice-mic` | `access-practice-lab/src/voice-mic-stage.js` via `components.js` `recorderHTML(..., { mic: true })` (Voice Lab shadow, ladder, retell) and `views/speak.js` (Speaking Studio) | `level` = smoothed RMS of the recorder's own AnalyserNode (`voice-mic-level.js`), `recording` = `isRecording`, `modelPlaying` = `playModelStudent`, `playing` = take `<audio>` events, `done` = recorder `onStop`. Numbers and flags only, never audio | The Lab microphone icon in a round face; the recorder's words carry the state |
| `sound-bridge` | `access-practice-lab/src/views/voice-sounds-rive.js` (Voice Lab Sound Bridge, `/voice/sounds/<set>`) | `game.goal`/`game.placed` via `bridgeValues()`, `choose()` result via `outcomeTriggers()`, prompt `speak()` promise | Existing HTML plank bridge + "Planks laid: N of M" |
| `wetland-scene` | `access-practice-lab/src/future-language/wetland-rive.js` (Future Language simulator `s68-wetland-ecosystem`) | `runSimulationModel("ecosystem-balance")` oxygen / fishPop / stable, wetland slider, mission targets (`wetland-model.js`); polite live text at most once a second | The simulator's data-chart SVG + text readout |
| `hero-harbor` | `access-practice-lab/src/views/home-hero-harbor.js` (lab home = thelanguagepage.com `/`) | `heroRoleFor()` on hover/focus of the five role doors (`hoverRole` 0-5, `beam`), `ready` on first draw; off under Comfort calm motion / low data; loads after `load` + idle | `language-current.svg` in `.lpa-stage` over the `scene-home.svg` lighthouse |
| `progress` | `access-practice-lab/src/progress-rive.js` (Journey Map `journey/ui/pages-map.js`, Passport `views/passport.js`) | `progress-model.js`, read-only: journey steps done / 72 and missions complete; Passport activities finished / total; `level` tier; `stamp` when the milestone count rises in-session | Inline SVG medallion with the progress in words (aria-label) |
| `mls-compass` | `access-practice-lab/src/mls/quest-rive.js` (Math Literacy Studio: landing student door and skill page "Four ways into this skill" via `src/mls/quest-ways.js`; Language Quest `/math-literacy/quest/<skill>` via `views/math-literacy-quest.js`) | `questValues()` in `src/mls/quest-model.js` (share of each WIDA domain station finished), `focusIndex()` of the station on screen or the domain card hovered/focused, `audio` only while `speak()` plays, `celebrate` once when `questComplete()` turns true | `compassSVG()` in `src/mls/quest-art.js` (same geometry; the RML is generated from it) in a role=img host with the progress in words |
| `mls-bridge` | same host, Language Quest Write station | `bridgeProgress()` (phrase tiles in order / all tiles, rounded to whole planks), `wobble` when `placeTile()` refuses a tile, `cross` when the sentence completes | `bridgeSVG()` plus the HTML sentence line and the "N of M phrases in place" readout |
| `holo-core` | `access-practice-lab/src/views/art-museum-holo.js` (Art Museum Holo Tour header) | `holo-model.js`, read-only: stations finished on the artwork in view (0-4); `mint` fires once on the render where the fourth station mints the holo card | Inline SVG core (`holoCoreHTML`) with the count in words (aria-label) |
| `phonics-mouth` | `access-practice-lab/src/sor/sor-rive.js` (Science of Reading Studio Sound Wall & K–2 Phonics pages) | `mouthValuesFor()` in `src/sor/sor-rive.js`: `mouthShape` enum (`smile`/`open`/`open_wide`/`round`/`pursed`/`lip_teeth`/`closed_lips`/`tongue_tip`), `airflow` (`none`/`puff`/`stream`/`nasal`), `voiced` throat-buzz ring, `speaking` flag, `celebrate` trigger | Inline SVG articulation diagram + mouth/airflow/voicing cue cards |
| `blending-train` | `access-practice-lab/src/sor/sor-rive.js` (Science of Reading Studio Sound-to-Print, K–2 Blending & Magic-E Labs, Phonics Path Player) | `blendingValuesFor()` in `src/sor/sor-rive.js`: `boxesTotal` (2-4), `boxesFilled` (0-4), `blendProgress` (0-100), `magicE` golden arch, `wordComplete`, `place`/`gentleRetry`/`celebrate` triggers | Semantic HTML Elkonin sound boxes, continuous blending slider, and word readout |
| `lab-journey` | `assets/math-studio/journey.mjs`, mounted by `studio.mjs` in the Reflect stage of every Learning Lab (Practice HTML) page `/math/studio/<lesson>/` | `journeyValues()` (tested in `tools/math-studio.test.mjs`) from the saved `state.visited` / `state.stage`: station lit per visited core stage, trail to the furthest station, ring on the stage on screen; `arrive` on a stage change, `complete` once per session when the fourth stage is first visited | `journeySVG()` (same geometry) under the HTML route buttons and the visible "N of 4 visited" count |

## Budgets (measured 2026-12-07)

| Item                                       | Size                                                 | When                                             |
| ------------------------------------------ | ---------------------------------------------------- | ------------------------------------------------ |
| `rive.js`                                  | 572 KB (129 KB gzip)                                 | Once per page, first Rive host near the viewport |
| `rive.wasm`                                | 915 KB (376 KB gzip)                                 | Same                                             |
| Each `.riv`                                | 18-22 KB; budget 80 KB (enforced by `validate:rive`) | Per host                                         |
| Default visit while assets are watermarked | 0 bytes of Rive                                      | Always                                           |

Playback pauses off-screen (IntersectionObserver) and in hidden tabs, and every instance is disposed when its host
leaves the DOM (`cleanup()`).

## Adding an experience (the pipeline)

1. **Read the source material** the experience serves (the lesson config, mission data, book data). Decide what
   the student or family must understand that motion makes clearer. If nothing, do not use Rive.
2. **Find the state that already exists** in the host (a mood, a verdict, a solved flag, a value). If the host
   has no such state, build it in the host first, in JavaScript, with tests. Rive never computes it.
3. **Make the static version first**: the HTML/SVG the page shows without Rive, carrying the full meaning.
4. **Write `contract.json`**: id, artboard, state machine, purpose, fallback, `usedBy`, and every view-model
   property with type, values/range and where the host gets it. A math companion also lists `topics` (the `data/ccss-standards.json`
   topic labels it draws) and, if needed, `standards`; then add its `kind:mode` rows and bilingual words to
   `assets/rive/rive-map.mjs`. `validate:rive-alignment` refuses a lesson whose topic the asset does not draw.
5. **Draw the art as an SVG with one `id` per moving part** (groups positioned at their pivots), then
   `rive svg art.svg --artboard=Name`. Re-use existing art where it exists (Luma was converted from avatar.js).
6. **Author the RML** (`rive docs format`, `rive docs data`, `rive docs state-machines` first): a view model
   named in the contract, one layer per independent behaviour (mood, mouth/talk, idle/blink), enum-driven
   `AnyState` transitions, `defaultStateMachineId` set. Every mood animation keys every shared property so no
   pose leaks between states. Bind numbers through `DataConverterRangeMapper` (+ `DataConverterInterpolator`
   to glide).
7. **Check**: `rive rive/<id> --verify`, `rive inspect rive/<id> --summary` (`problems: []`), then render the
   states headless with `--commands` (`data mood=x`, `advance 40`, `screenshot f.png`) and look at them.
8. **Publish**: `npm run build:rive` (only changed projects publish; each one spends one of the month's publishes).
9. **Host**: `mountRiveAsset(host, "<id>", { fallback, values })`, then `ctl.set(name, value)` wherever the
   host's state changes; `ctl.dispose()` when the host goes away.
10. **Verify in a browser**: add the journey to `tools/verify-rive-browser.mjs` (mounted, overlay box, state
    follows the host, keyboard path, fallback, reduced motion, 390px, axe) and run `npm run verify:rive-browser`.
11. **Record it** in the table above and in `LEDGER.md`.

Gotchas met so far: thelanguagepage.com's front-door CSP (`functions/_lib/lp-front.js`) must keep `'wasm-unsafe-eval'` or the runtime cannot compile (`verify:rive-browser` journey 8 serves `/lp/` with it); production serves `/lessons/<id>/homework` without `.html`, so a host must not match on the file extension; CLI `--data` takes colours as `FFRRGGBB` (the adapter takes `#rrggbb`); a host inside a flex
column needs an explicit width or it collapses; SVG draw order is reversed by `rive svg` (last SVG sibling =
first RML child = on top) so put hands that must cover a face later in the SVG.

## Tools that need the full runtime

The WIDA Data Studio graphics use `@rive-app/canvas`, hashed `.riv` files and their own bridge and gate. See
[../rive-pipeline.md](../rive-pipeline.md).
