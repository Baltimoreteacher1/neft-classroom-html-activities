# GAMES: games, arcade, adventures, Book Studio and studios

Scope: the Language Game Studio (23 games + hub), the Syntax Odyssey arcade, Adventure Worlds, Book Studio, and the
studio mastheads (Speaking/Writing/Newsroom/Word Builder/Construction/Conversation/Whole-class/City/Worlds).
Presentation only. No game logic, scoring, save/resume, ids, hooks or content changed (one exception, below).

Screenshots: `before/` is the live site on 2026-12-01, `after/` is this worktree served from source. JPEG, full
page capped at 1500 px (2200 px at 390). Widths 390, 768, 1280, 1440, 1920. Ten games (one per family, in the play
state after "Start the game"), the hub, Book Studio home and the Book Studio editor: `<game>.<width>.jpg`.

## Diagnosis (live, before)

- Every game wore the same chrome: breadcrumb, a white pill row (XP, streak, shield, accuracy, progress), a second
  white strip (title, tier, language, mic, reset), an empty pale progress track, a goal box and a "How to play" bar.
  About 500 px of generic furniture before any game, on every game, at every width.
- The stage was a white card inside a white card. `.cg-station` (a 2px teal outlined box) was the container for
  Grammar Jungle, Word Search, Word Bingo, Word Jeopardy, Match Mania, Mystery Word and Direction Dash. Seven
  different games, one frame and one background.
- Individual games had real personality inside (the jungle track, the case file, the canyon strip) but nothing
  around them: no place for the game to happen.
- The HUD showed "Streak: 0 / Shield Ready", a streak mechanic on a practice screen.
- Start screens were a scene and a form; the done screen was a stats grid in boxes. The hub was a teal-tinted hero
  over identical white cards.
- Syntax Odyssey opened on a bare settings form with an electric-blue button outside the palette.
- Book Studio editor: cream and teal like any form app. Studio heroes: pastel tinted rectangles, one per studio, no
  scene. The Mystery Museum world used a wine (`#8a3a5c`) that reads magenta.

## What changed

One shared shell (`games.css`), ten environments (`games-b.css`), and Atlas passes on the other sheets.

**Shared shell, all 23 games (`games.css`).**

- Ribbon: the two white strips are now one harbor object (score row, game strip, progress rule in the family colour).
  The streak and shield pill is hidden with `.gs-hud-pill:has(.gs-shield)`; the markup and the progress store are
  untouched. On phones the ribbon is two short scrolling rows instead of a stack of wrapped controls.
- Mission card: the language goal in a serif voice with the rules folded below, in a paper card with a family-colour
  top rule. At 70rem and wider it sits beside the stage and stays in view; below that it stacks.
- Stage, start screen and done screen read the same environment tokens. Start and done are a poster: scene in a paper
  mount, copy on one sheet, stats as a ledger (top rule, display numerals) instead of boxes. Support and length
  choices are tickets with a check mark when selected (shape, not colour alone).
- Hub: harbor hero over `scene-games.svg`, an arcade band, family-coloured cards (top rule, tinted art well, button
  in the family colour), pathways as a numbered timeline.
- Feedback grammar is unchanged and shared: the existing `.gs-feedback` / hint ladder / pips, one result panel per
  answer, no timer, no confetti. Motion is a 120 to 420 ms transition on progress width and button lift only, all
  off under `prefers-reduced-motion`. Projector theme, forced-colors and print drop the decoration.

**Ten families, ten places (`games-b.css`).** Each family sets `--fam*`, `--stage-bg`, a top ornament and a station
template (the box the game stands in). No two families share both a background and a template.

| Family     | Games                                                     | Place (background)                            | Station template                                      |
| ---------- | --------------------------------------------------------- | --------------------------------------------- | ----------------------------------------------------- |
| Garden     | Grammar Jungle, Word Search Adventure                     | leaf canopy over rolling hills, sage greens   | field-journal page, green spine, stacked second sheet |
| Chart      | Vocabulary Quest, Spelling Expedition                     | harbor chart: grid, waves, faint compass rose | chart card with a double rule                         |
| Case file  | Story Detective, Evidence Hunt, Mystery Word, Escape Room | oak desk, lamp glow                           | manila folder with a tab edge and a rounded corner    |
| Parlour    | Word Jeopardy, Word Bingo, Match Mania                    | navy stage, spotlight, amber awning           | marquee placard: amber border, navy inner rule        |
| Workshop   | Sentence Factory, Sentence Strategy, Sound & Word Studio  | pegboard on warm paper, tool rail             | hang tag with a thick colour header                   |
| Library    | Interactive Story World, Story Creator                    | shelf of book spines on parchment             | page block, gutter shadow, stacked page edges         |
| Theatre    | Read-Along Theater, Fluency Echo, Conversation Crossroads | proscenium, side curtains, scalloped valance  | playbill with double rules                            |
| Cliff      | Connector Climb, Direction Dash                           | sky, clouds, a stone cliff                    | stone tablet, heavy ledge                             |
| Expedition | Language Expeditions                                      | sunset mesas                                  | journal with a binding edge                           |
| Arcade     | Language Arcade                                           | night sky and floor grid                      | console with a bezel                                  |

Grades 6-8 never get a mascot-led or primary-colour treatment: palettes are muted harbor/earth tones and type is the
display face plus Source Serif for prose.

**Other surfaces.**

- Book Studio editor (`book-studio.css`): dark harbor app frame (title bar, chapter tabs, tool strip on paper with
  hairline dividers, page filmstrip with an amber current page), pasteboard with a stacked-sheet page, paper dock
  and inspector. Book pages keep the author's colours. Fixed a hidden-but-displayed empty collab bar and two
  contrast failures (comic mode card, connector relation label).
- Adventures (`adventures.css`): harbor masthead over `scene-home.svg`, paper cards with the world accent rule, world
  page on the world's deep ink with the mission path beneath. Mystery Museum accent moved from `#8a3a5c` to
  `#8a2f2f` (`src/adventures/worlds/mystery-museum.js`, 3 lines of theme data; the only non-CSS edit).
- Arcade (`arcade.css`): `--ax-*` tokens remapped to the atlas palette; the launcher sits in a night sky as one paper
  sheet; cards get the paper step. The canvas run itself is unchanged.
- Studios (`studios.css`, `worlds.css`): one masthead for Speaking/Writing-lab family heroes (`.sk-hero`, `.lx-hero`,
  `.vm-hero`, `.classroom-hero`, `.world-detail`): deep domain colour, the domain scene (`scene-<domain>.svg`),
  display type. `.room-hero` (skill rooms and craft studios) belongs to LAB-HOME and was not touched.

## Checks

- `npm run e2e:access-games`: PASS (43 checks). `npm run e2e:access-publisher`: PASS (62 checks). Both re-run after the
  last CSS edit.
- `npm run validate:game-rules`: clean (601 files, no countdowns, no hub links, no solution-on-miss).
- `npm run validate:no-purple` (changed-surface mode) reports 100 findings, all in `language-studio/**` (not mine). My
  files were checked directly with `findForbiddenLiterals`: clean. `validate:palette`, `validate:design-tokens`,
  `validate:css-integrity`, `validate:self-hosted-fonts`, `node --test tools/access-design-system.test.mjs`: pass.
- axe (wcag2a, 2aa, 22aa) at 390 and 1280 on the hub, 14 games in play state (every family), 3 start screens,
  Syntax Odyssey launcher, adventures hub and world, Book Studio home, Newsroom, Construction, Word Builder,
  Whole-class, Conversation, a world, City, Speaking: after the two fixes above, no violations. Book editor: one
  `target-size` hit on a decorative shape inside the template's own page content (`Shape 3 of 5`), present before
  and not part of the tool chrome.
- Overflow: 0 px horizontal at all five widths for every captured page.

## Rubric (1-5, with evidence)

| Criterion              | Score | Evidence                                                                                                                                 |
| ---------------------- | ----- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Brand distinctiveness  | 4     | Harbor ribbon + paper mission card on all 23 games; ten distinct environments (`after/*.1440.jpg`)                                       |
| Graphic craftsmanship  | 3     | Environments are CSS/SVG data-URI silhouettes, flat and clean but simpler than the scene art; hidden behind wide stations on desktop     |
| Colour harmony         | 4     | Family tokens sit on atlas ink and paper; arcade tokens remapped; no purple                                                              |
| Typography             | 4     | Display type for titles and numerals, serif for goals, mono unchanged; Spanish strings wrap in the ribbon without overflow               |
| Editorial composition  | 4     | Ribbon, side mission card, stage, ledger stats; hub hero over the games scene                                                            |
| Visual hierarchy       | 4     | The goal moved beside the game and the two strips merged, so the stage starts higher; one focal station per screen                                             |
| Instructional clarity  | 4     | Goal always visible beside the game; rules folded; feedback grammar and hint ladder unchanged                                            |
| Interaction quality    | 3     | Short lift and width transitions only; no new feedback choreography; in-game boards are as before                                        |
| Age appropriateness    | 4     | 6-8 uses muted environments, no mascots in the chrome; 3-5 uses the same environments (see weak list)                                    |
| Accessibility          | 4     | axe clean on the sample; 44px controls kept; focus ring is amber on dark chrome; reduced-motion, forced-colors, projector, print handled |
| Navigation efficiency  | 4     | Ribbon rows scroll instead of stacking on phones; breadcrumb and progress text unchanged                                                 |
| Cross-site consistency | 3     | Shares tokens, scenes and the masthead pattern with the rooms; studio body panels still use older white cards                            |

## Families still weak

- Vocabulary Quest / Spelling Expedition: no station frame on the main board, so the chart environment shows only
  around it; the quest board is still the old grey grid.
- Language Expeditions: strongest inner art, but its panels below the painted strip are still plain cards.
- Syntax Odyssey: only the launcher and tokens changed. The canvas run, HUD layout and results are as before.
- Book Studio home, create flow and reader: only tokens and two fixes. The editor is the redesigned surface.
- Studio bodies (Construction, Word Builder, Newsroom story picker, Whole-class): mastheads are new, the workbench
  panels beneath are the old white cards. Craft studios (Mentor, Sentence Lab, Argument Arena) use `.room-hero`
  and inherit whatever LAB-HOME ships.
- Grade 3-5 gets the same environments as 6-8; a younger tone (rounder stations, mascot in the ribbon) was not built.
- The mission rail leaves empty space under the card on tall stages at 1280 and wider.
- Left as is: `#8a3a5c` still appears in Book Studio template data, `ds.css` and `acc.css` (not mine or shared).
- Screenshot weight: `before/` and `after/` are about 8.6 MB each; thin them before committing if size matters.
