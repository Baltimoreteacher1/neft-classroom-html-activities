# Game audit: games reachable from /curriculum/

Audit date 2026-12-17, repo at commit 7bb465c0. Read-only audit: no game code was changed.

## Executive summary

**Correction to the brief's unit names.** The repo uses the current Reveal TOC numbering (`data/curriculum-unit-identities.json`, re-keyed 2026-08-13). Folder names such as `/math/unit-8/` and `u9-coordinate-quest` use the old numbering, so they do not match the units:

| Unit | Repo title | Content |
|---|---|---|
| U2 | Data Detectives | statistics (histograms, box plots, mean/median/MAD) **plus** multi-digit and decimal division/operations |
| U3 | Ratio City | ratios, ratio tables, unit rates, conversion |
| U4 | Percent Studio | percent, fraction/decimal/percent, part/whole |
| U5 | Area & Volume Architects | area, volume of prisms, nets, surface area |
| U6 | Expression Engine | **fraction division**, factors/GCF/LCM, exponents, expressions |
| U7 | Integer Outpost | integers, absolute value, rational numbers, coordinate plane |
| U8 | Equation Quest | one-step equations, inequalities |
| U9 | Relationship Lab | two-variable relationships (tables, graphs, equations) |

**Real games (math-as-mechanic, 30).** In these games the student's number changes the world, and a wrong number makes a visible failure such as a jam, tilt, spill or wrong height:
- the 9 "engine" games in `/math/games/engines/` (all except Polyhedral Forge)
- 9 of the 10 "Math Universe" games (all except Final Reality, which is mixed-unit and listed separately)
- the Expedition mode of all 11 cabinet games in `/math/games/uN-*`
- Final Reality (mixed-unit)

**Model-builders (4, "other").** The student builds the representation itself and a check judges it. There is no consequence system around it:
- Ratio Kitchen
- Fraction Foundry
- Area Architect
- Volume Vault

The classic (non-Expedition) Phaser mode of every cabinet game works the same way.

**Quiz-skins (22).** These are multiple-choice or answer-entry loops in theme art:
- Stats Slam, Discount Dash, Expression Engine, Equation Escape, Variable Velocity
- Polyhedral Forge
- all 8 Unit Adventure Reviews
- Review Expeditions, Practice Arcade, Review Arcade, Placement Quest
- Class Boss, Division Foundry, Unit Rate Market Mission, Gearworks
- Monster Math Academy [partly inferred]

Gearworks and Polyhedral Forge are the clearest cases of a game layer stuck onto a quiz: a 3D or platformer world where the math is a pick from options.

**Thinnest genuine coverage:**
1. **U9 Relationship Lab.** It has 1 math-as-mechanic game (Flux Plotter). There is no cabinet game and no Math Universe game. The only other U9 game is the quiz-skin Variable Velocity.
2. **U4 Percent Studio.** It has 2 (Percent Cylinder and Percent Power Expedition). There is no Math Universe game, and its flagship Discount Dash is a 3-lane multiple choice.
3. **U3, U5 and U7.** Each has 3.

U6 has the most, with 8, and U2 has 5.

**Timers.** No audited game has a countdown that limits answer time. The removals are commented in the code, for example `math/statistics/games/unit8-stats-slam.html:2240` ("Shot clock REMOVED"). The remaining kinds of pressure are:
- streak resets in Practice Arcade
- streak-scaled damage in Gearworks battles
- real-time drone hazards in Gearworks floors
- dodge-the-fireball hazards in Polyhedral Forge and Final Reality

All of these are non-math reflex layers.

## Per-game table

Key:
- Class: **M** = math-as-mechanic, **Q** = quiz-skin, **B** = model-builder (other), **S** = sim/explorer, **O** = other
- F+R = fail and recover
- Strat = meaningful strategy choice
- Press = timer, countdown or streak pressure
- RM = reduced-motion handling

Rows marked "via engine" or "via runtime" take that feature from the shared family files below:
- **Engines.** 2D canvas (`engines/core/engine.js:280`) plus a decorative Three.js badge (`engines/core/scene3d.js:110`). Keyboard is documented at `engine.js:10`. Reduced motion is at `engine.js:236`. CRA support tiers 0–2 (Independent / Guided / Hands-on) are at `engine.js:13,50-52`. Progress saves to IndexedDB (`engines/core/store.js:1-22`).
- **Universe.** 2D canvas (`universe/runtime/shell.js:137`). Arrow/WASD/Space keyboard (`universe/runtime/input.js:10-35`). Reduced motion (`shell.js:122-127`). localStorage save (`universe/runtime/save.js:25`). Hints come as lines from the "Ori" character (for example `expression-factory/game.js:417`) and are not tiered.
- **Cabinet.** Phaser 3.80 (`u3-ratio-rush/index.html:96`). The Expedition engine has a fixed loop of check → tiered hints → worked demo → revision twin → mastery (`math/games/shared/expedition-engine.js:6`), with localStorage save and arrow-key deck actions.

### Engines (`/math/games/engines/`)

| Game | U | Class | Mechanic evidence | F+R | Strat | Press | Hints | Save | Tech | Kbd | RM |
|---|---|---|---|---|---|---|---|---|---|---|---|
| u2-circuit-breaker | 2 | M | Slide conduits until decimal points align; misaligned digits arc (`game.js:5-11`, judge `:406-411`) | Y | partial-quotient chunk choice (`:8-11`) | N | tiers via engine | IndexedDB | canvas + 3D badge | via engine | via engine |
| u2-pulse-matrix | 2 | M | Shelf tilt = Σ(x−f), levels only at the mean (`game.js:5-6,236-250`) | Y | N | N | tiers | IndexedDB | canvas | Y | Y |
| u3-ratio-mixer | 3 | M | Glow colour indexed by the actual share of A; gears jam (`game.js:5-11,433`) | Y | N | N | tiers | IndexedDB | canvas | Y | Y |
| u4-percent-cylinder | 4 | M | Fluid level is the percent; overfill spills (`game.js:3-10,314`) | Y | N | N | tiers | IndexedDB | canvas | Y | Y |
| u5-polyhedral-forge | 5 | **Q** | 3-option MC (`correct`, `distractorA/B`, `game.js:30-98`) inside a platformer; a right pick "casts a spell" | hearts refill on 0 (`:412-420`) | N | fireball every 3.6 s (`:398-403`), not a countdown | tiers (`:281`) | IndexedDB | canvas | Y | Y |
| u6-assembly-matrix | 6 | M | Wrong crate jams and bounces (`game.js:4-12,525`) | Y | N | N | tiers | IndexedDB | canvas | Y | Y |
| u6-kinetic-slicer | 6 | M | Quotient programs the laser; it runs off the end or stops short (`game.js:3-12,302`) | Y | N | N | tiers | IndexedDB | canvas | Y | Y |
| u7-abyssal-drift | 7 | M | Thruster/ballast is the ordered pair; tether short/sag (`game.js:3-12,356`) | Y | N | N | tiers | IndexedDB | canvas | Y | Y |
| u8-aero-torque | 8 | M | Beam pitch = net torque; one-sided move pitches the craft (`game.js:3-10`) | Y | N | N (`:167` is a smoke-FX timer) | tiers | IndexedDB | canvas | Y | Y |
| u9-flux-plotter | 9 | M | Rule gear drives the piston; misses spark or stall (`game.js:3-12,95,377`) | Y | N | N | tiers | IndexedDB | canvas | Y | Y |

### Math Universe (`/math/games/universe/games/`)

| Game | U | Class | Mechanic evidence | F+R | Strat | Press | Hints | Save | Tech | Kbd | RM |
|---|---|---|---|---|---|---|---|---|---|---|---|
| balance-breakout | 8 | M | One-sided move tips the beam and jams the lock (`game.js:1-10`) | Y | machine choice (crane/changer/divider) | N | Ori lines | localStorage (runtime) | canvas | via runtime | via runtime |
| coordinate-couriers | 7 | M | Cable cars run only at the true distance; mirror pads (`game.js:1-8`) | Y | route choice | N | Ori | Y | canvas | Y | Y |
| data-chase | 2 | M (partly pick) | Statistical vs. non-statistical question opens one dot or a street; claims fact-checked against collected data (`game.js:1-9`); some steps are picks (`rules.js:184`) | Y | which sources to interview | N | Ori | Y | canvas | Y | Y |
| expression-factory | 6 | M (L2) / Q (L1 + `/run/`) | L2: machines stamp the operation on crates; truck rejects wrong values (`game.js:8-12`). L1 "Word Crates" is card picks (`quiz.js:1-8`). `?lesson=6-5` redirects to the Three.js runner "Factory Run" (`index.html:15`, `run/scene.js:4`) built on `quizPrompt` (`run/main.js:5`) | Y | machine placement | N | per-step hint (`game.js:381,417`) | Y | canvas; Three.js in `/run/` | Y | Y |
| final-reality | 2–9 | M | Console settings tested against codes; ring collapses only when exact (`rules.js:1-9,147-148`) | Y | climb order | floor pulses to jump (`game.js:1-8`), not a countdown | Ori | Y | canvas | Y | Y |
| fraction-food-truck | 6 | M | Ladle portions one serving at a time: short bowl or leftover (`game.js:1-8`). "No clock: customers wait." | Y | N | N | Ori (`game.js:315`) | Y | canvas | Y | Y |
| inequality-invasion | 8 | M | Gate inequality tests each glimmer in real time (`rules.js:43,61`) | Y | gate placement | N | Ori | Y | canvas | Y | Y |
| netfold-engineer | 5 | M | Net folds and closes or overlaps; paper too short leaves a face bare; cubes overfill (`game.js:1-9`) | Y | N | N | Ori | Y | canvas, custom 3D projection (`geo3d.js`) | Y | Y |
| power-plant | 6 | M | base^exp sets lift/bridge height; wrong = wrong height (`game.js:1-9`, `rules.js:6-7`) | Y | N | N | Ori | Y | canvas | Y | Y |
| ratio-rush (universe) | 3 | M | Gear ratio sets distance per minute; branch rate/length decides arrival; "Reality Shift" A/B compare (`game.js:1-15`) | Y | **Y** (branch, charge, parallel realities) | elapsed clock, "never a countdown" (`render.js:409`) | Ori | Y | canvas | Y | Y |

### Cabinet games (`/math/games/uN-*`)

Every cabinet game has two modes: a classic Phaser model-builder (B) and an Expedition mode (M).

| Game | U (registry) | Class | Mechanic evidence | F+R | Press | Tech |
|---|---|---|---|---|---|---|
| u1-decimal-dash | 2 | B / M | Classic: number-line placement (`index.html:217-225`). Expedition: wrong total makes the airship list (`expedition-missions.js:3-6`) | Y | N ("no reflex/timer" `index.html:217`) | Phaser |
| u8-data-dash | 2 | B / M | Expedition: histogram bars = student counts; fulcrum tested against tags (`expedition-missions.js` header) | Y | N (`index.html:628`) | Phaser |
| u3-ratio-rush (cabinet) | 3 | B / M | Classic: double number line, "no-fail" (`index.html:689-700`). Expedition: scorched fields, jammed gates, overflowing tanks (`expedition-missions.js:3-9`) | Y | N | Phaser |
| u4-percent-power | 4 | B / M | Classic: shade bar, earned hint tiers (`index.html:236-245`). Expedition: overload or brownout (`expedition-missions.js` header) | Y | classic "resets the independent-solve streak" (`index.html:243`) | Phaser |
| u5-area-attack | 5 | B / M | Classic: tile-cover the outline, "no lives, no fail state" (`index.html:234-242`). Expedition: bare patch / heap (`expedition-missions.js` header) | Y | N | Phaser |
| u10-volume-blast | 5 | B / M | Expedition: loader fills exactly N crates; gap or float (`expedition-missions.js` header) | Y | N (`index.html:639`) | Phaser |
| u1-factor-frenzy | 6 | B / M | Expedition: plate width that isn't a factor leaves loose tiles (`expedition-missions.js` header); DOM entry `expedition-mount.js` | Y | N (`index.html:722`) | DOM + Phaser |
| u2-fraction-frenzy | 6 | B / M | Classic: cut-and-shade bar (`index.html:219-227`). Expedition: frames gap or overhang (`expedition-missions.js` header) | Y | N | Phaser |
| u6-expression-express | 6 | B / M | Expedition: wrong order or 3²=6 sends the train to an empty siding (`expedition-missions.js` header) | Y | N | Phaser |
| u9-coordinate-quest | 7 | B / M | Expedition: rover probe/flags at elevations; grid nav (`expedition-missions.js` header) | Y | N | Phaser |
| u7-equation-quest | 8 | B / M | Classic: same move on both pans; illegal move tilts the beam (`index.html:234-242`). Expedition: tipped beam, cracked stone (`expedition-missions.js` header) | Y | N (`index.html:517`) | Phaser |

Shared features for all cabinet games: tiered hints plus a worked demo (engine), localStorage save, arrow-key actions (for example `u3-ratio-rush/expedition-flow.js:217`) and reduced-motion handling (for example `u3-ratio-rush/index.html:69,465`).

### Flagship adventures (registry `family: flagship` / standalone)

| Game | U | Class | Evidence | F+R | Press | Hints | Save | Tech | Kbd | RM |
|---|---|---|---|---|---|---|---|---|---|---|
| unit8-stats-slam | 2 | Q | `options: shuffle([correct, ...wrongs])` (`:1094`); answer buttons (`:2123-2126`) | "LIVES" HUD (`:1641,2567`) but never decremented in code | none ("Shot clock REMOVED" `:2240`) | Y | localStorage (`:1336`) | Phaser | Y (`:1605`) | Y (`:93`) |
| 6-rp-1game (Ratio Kitchen) | 3 | B | Scoops into two tubes; serves only when equivalent (`index.html:99-106`) | retry | N | 3 tiers after a try (`:106`) | Y | Phaser | Y (`:1049`) | Y (`:2136`) |
| unit4-discount-dash | 4 | Q | 3-lane pick of lowest sale price / original tag (`:150-160`) | retry | N ("No clock, no speed, no lives" `:160`) | 2 tiers | Y | Phaser | Y (`:1000`) | Y (`:744`) |
| unit5-area-architect | 5 | B | Build shape with steppers to match the blueprint (`:316-321`) | hearts refill (`:2530-2543`) | N | Y | Y | Phaser | Y (`:1441`) | Y (`:95`) |
| unit10-volume-vault | 5 | B | Set prism edges; seal at target volume (`:626-643`) | Y | N | 3 tiers (`:1416`) | Y | canvas | Y (`:1536`) | Y (`:83`) |
| unit2-fraction-foundry | 6 | B | Slice/bundle bar model (`:321-328`) | lives refill (`:1420-1433`) | N | Y | Y | Phaser | Y (`:667`) | Y (`:86`) |
| unit6-expression-engine | 6 | Q | `selectAnswer(idx)` over options (`:1696,1781`); 50/50-style removed choices (`:1745`) | retry | streak stars (`:145,667-677`); no on-screen clock (`:2069`) | Y | Y | Phaser | Y (`:2018`) | Y (`:160`) |
| unit7-equation-escape | 8 | Q | Room prompt with `options` (`:383,1561`) | retry | N | Y (`:1158`) | Y | Phaser | Y (`:2015`) | Y (`:120`) |
| unit9-variable-velocity | 9 | Q | `choices: shuffle(...)` (`:932,993,1054,1091`) | no lives (`:606`) | N | thin (1 hit, `:1313`) | Y | Phaser | Y (`:559`) | Y (`:88`) |

### Curriculum-hub games and review layers

| Game | U | Class | Evidence | F+R | Strat | Press | Save | Tech |
|---|---|---|---|---|---|---|---|---|
| unit-2…9-adventure-review (8 pages) | 2–9 each | Q | Item widgets on a zone map; U3 mix is 14 MC, 13 blanks, 4 CR, 3 plot, 2 each tf/tape/sort/match/dnl | retry | zone order | streak achievements only (`unit-3…/index.html:1714-1715`) | localStorage | DOM/SVG |
| review-expeditions | 2–9 packs | Q | Traversal layer; "Math stays in each game's existing checked content engine" (`voyage.js:1-2`); rewards from validated answers (`basecamp.js:1-10`) | Y | **Y** (route/shortcut rules per world, `voyage.js:5-14`) | N ("no timers" `voyage.js:2`) | localStorage | DOM |
| practice-arcade (`?unit=1…10`) | all | Q | Lesson-config MC/markers; "A miss resets your streak" (`index.html:1012`) | Y | N | **streak** | localStorage | Phaser |
| review-arcade | all | Q | "Arcade-style review quiz" (`index.html:10`) | Y | power-ups | N | localStorage | DOM |
| placement-quest | all | Q/O | Diagnostic game (`index.html:7`) | n/a | N | N | localStorage | DOM |
| class-boss | weekly mix | Q | Raid; attacks = class misconceptions; "NO TIMERS" (`boss.js:1-17`); `setInterval` at `:1327` is a 5 s health-bar poll (`:35`) | no-fail | N | N | localStorage | DOM |
| monster-math-academy | multi [inferred] | Q [partly inferred] | Built bundle only; source is outside the repo (`docs/game-studio/coverage.md:11`). Test "wrong answer shows hint and correct answer advances" (`tests/monster-math-academy.spec.ts:64`) | hint+retry | monster design | streak counters in bundle | localStorage | DOM + canvas |
| division-foundry | 2 + 6 | Q | Food truck: pick a stop (difficulty = pay), solve in notebook, type answer (`index.html:1702-1720`); workshops 2.6, 2.7, 6.1, 6.2 (`:3576,3738,3942,4360`) | retry | **Y** (difficulty/upgrade spend) | N | localStorage | DOM/SVG |
| unit-6-gearworks | 6 | Q | 3D Three.js 0.160 world (`index.html:19`); guardian battles where each correct answer is an attack (`gearworks-battle.mjs:4-7`) | shields reboot | N | **streak damage** (`gearworks-battle.mjs:4`); **real-time drones** move faster on alarm (`gearworks-drones.mjs:7`), paused during questions (`:9`), real time unless Calm/RM (`gearworks.mjs:2100`) | localStorage | Three.js |
| unit-rate-market-mission | 3 | Q | Practice tabs + "Deal Detective" arcade (`index.html:552,626`); Almost-Right shopper error analysis (`deal-lab-cases.mjs` header) | retry | build-a-deal | N | localStorage | DOM |
| almost-right-lab (equations) | 8 | O (error analysis) | Diagnose → explain → fix → practice; rewards spent on build tracks (`equations/adventure.js:1-15`) | creature retry | **Y** (build tracks) | N | localStorage | DOM |
| teach-the-machine | weekly mix | O (teach an AI) | Student explains until rubric checklist is met; "NO countdowns and no failure state" (`ttm.js:1-12`) | n/a | N | N | localStorage | DOM |
| ratio-studio | 3 | S | Batch stepper drives tape, table, double number line; one 3-option predict (`studio.js:1-40`) | n/a | N | N | explanation only | DOM |
| netfold-pro | 5 | S | "3D Net Folding Simulator" with SA/V calculators (`index.html:12`) | n/a | N | N | none in file | canvas |
| forge | — | O (not a game) | AI lesson generator; `setInterval` at `forge.js:228` is a generation-progress clock (`index.html:146`) | — | — | — | — | — |
| lumen-harbor | — | skipped | Next.js export (`_next/`) | | | | | |

**Units 1 and 10.** No dedicated game. The only coverage is Practice Arcade `?unit=1` / `?unit=10`. "u1-*" and "u10-*" folders map to U2, U5 and U6 in `data/arcade-games.json`.

**Not audited** (reachable from the hub but labelled as labs or simulators, not games):
- the 46 `/curriculum/learning-labs/*` labs
- `/curriculum/math-canvas/`
- `/curriculum/reality-lab/`

Some lab names overlap with Universe games, such as power-plant, fraction-food-truck and coordinate-couriers. Whether these are copies is [not checked].

## Coverage by unit (U2–U9)

Counts are of distinct games tagged to that single unit. Each cabinet game counts once, as M (Expedition mode). Mixed-unit games are listed separately.

| Unit | M (math-as-mechanic) | B (model-builder) | Q (quiz-skin) | S/O | M games |
|---|---|---|---|---|---|
| U2 Data + division | **5** | 0 | 3 (Stats Slam, U2 review, Division Foundry*) | 0 | circuit-breaker, pulse-matrix, decimal-dash, data-dash, data-chase |
| U3 Ratios & rates | **3** | 1 (Ratio Kitchen) | 2 (U3 review, Unit Rate Market) | 1 (Ratio Studio) | ratio-mixer, ratio-rush (cabinet), ratio-rush (universe) |
| U4 Percent | **2** | 0 | 2 (Discount Dash, U4 review) | 0 | percent-cylinder, percent-power |
| U5 Area & volume | **3** | 2 (Area Architect, Volume Vault) | 2 (Polyhedral Forge, U5 review) | 1 (NetFold Pro) | area-attack, volume-blast, netfold-engineer |
| U6 Fractions ÷, factors, exponents, expressions | **8** | 1 (Fraction Foundry) | 4 (Expression Engine, Gearworks, U6 review, Division Foundry*) | 0 | assembly-matrix, kinetic-slicer, factor-frenzy, fraction-frenzy, expression-express, expression-factory, fraction-food-truck, power-plant |
| U7 Integers & coordinate plane | **3** | 0 | 1 (U7 review) | 0 | abyssal-drift, coordinate-quest, coordinate-couriers |
| U8 Equations & inequalities | **4** | 0 | 2 (Equation Escape, U8 review) | 1 (Almost-Right Lab) | aero-torque, equation-quest, balance-breakout, inequality-invasion |
| U9 Two-variable relationships | **1** | 0 | 2 (Variable Velocity, U9 review) | 0 | flux-plotter |
| Mixed | 1 (Final Reality, U2–9) | — | 6 (Review Expeditions, Practice Arcade, Review Arcade, Placement Quest, Class Boss, Monster Math [inferred]) | 1 (Teach the Machine) | |

\*Division Foundry spans U2 and U6, so it is counted in both rows.

**Totals:**
- 31 math-as-mechanic: 30 single-unit and Final Reality
- 4 model-builders
- 22 quiz-skin titles (the 8 adventure reviews count as 8)
- 4 sim/other

**Thinnest:**
- **U9** has 1 genuine game. It has no Universe game and no cabinet game. Final Reality's rings draw on volume, powers, unit rate, inequality and equation (`final-reality/game.js:3-8`), so U9 is not among them.
- **U4** has 2 and no Universe game.
- **U3, U5 and U7** have 3 each.
- U6 is the richest with 8, though 3 of those (factor-frenzy, fraction-frenzy, expression-express) are cabinet games.

## Method

1. **Collected game links** from `curriculum/index.html`, `curriculum/arcade/index.html` and `math/games/index.html` (grep of hrefs). I also checked `curriculum/units/index.html` for gearworks, unit-rate-market-mission and netfold-pro.
2. **Took unit numbers** from `data/curriculum-unit-identities.json` and `data/arcade-games.json` (the canonical arcade registry), not from folder names.
3. **Ran a signal scan** with grep over each game's own HTML/JS: timer, streak, storage, Three/Phaser, canvas, keyboard, reduced-motion, hint, lives/fail and choices. Shared runtimes (`engines/core`, `universe/runtime`, `math/games/shared/expedition-engine.js`) were scanned separately and are credited "via engine" or "via runtime".
4. **Classified each game** from its mechanic header comment plus the judge or answer code:
   - option arrays and `selectAnswer` → Q
   - judges that change world state (jam, tilt, spill, height) → M
   - live representation built by the student and then checked, with no consequence system → B

   Every timer hit was opened and read. All were removals, elapsed-time logging, FX, a poll, or the Forge progress clock. None was an answer countdown.
5. **Limits:**
   - Engine and Universe classifications rest on header comments plus spot-checked judge code (cited), not a full read of every file.
   - Keyboard and reduced-motion handling are code evidence only. They were not tested in a browser.
   - Monster Math Academy is a minified bundle with its source outside the repo, so its row is partly inferred.
   - Pages were not run, so it is unverified which cabinet mode (classic or Expedition) students reach by default.
