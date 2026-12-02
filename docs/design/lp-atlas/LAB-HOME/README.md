# LAB-HOME: Language Atlas for the lab shell, home, rooms, Language World, Passport, Road

Scope: thelanguagepage.com `/` and `/access-practice-lab/`: header and footer chrome, the home (four doors, grade
picker, video, skills), Language World (`/exhibition`), the four skill rooms, Passport, Road to ACCESS, Growth.
Presentation only. No route, id, `data-*`, answer, score, save or privacy behaviour changed.

Screenshots: `before/` (baseline: the pre-change source at 1280 and the live site at 390, 768, 1440, 1920) and
`after/` (`<page>.<width>[.es][.focus|.rm].png`). Pages: home, world, listening, reading, speaking, writing,
passport, road, growth at 390, 768, 1280, 1440, 1920 (EN); home and reading in ES at 390 and 1280; keyboard focus
and reduced-motion views of home and reading at 1280.

## Diagnosis (baseline)

- Home: a left-aligned title on cream, then four identical white cards (art on top, same type, same grey arrow
  chip), a grey "Jump straight in" card with the video wedged under the title and a flat grade row. No focal point,
  no colour blocking, the door art came from four unrelated older illustrations.
- The grade choice was five equal text boxes: no sense of K to 8 growth, no picture.
- Header and footer were the generic cream bar and a beige footer; the logo used a different set of four colours
  than the rest of the system. Nothing carried the four-skill idea.
- Rooms: a mint panel with a small illustration floating beside a stack of controls; the three support levels were
  three equal chips; activity strands were white cards with a count chip and plain rows (no type, no time, no mark).
- Language World: a good dark hero, but the four steps were four small white chips and legacy sage/copper tokens.
- Passport and Road: white cards everywhere; stamps were generic stat boxes, the 12-week road a grid of identical
  cards, the journey stops a bag of circles.
- `registers.css` (loaded last) restyled the home with high-specificity rules, so home-start.css could not win.

## Changes

| Area           | What                                                                                                                                                                                                                                                                                                                                                                       | Files                                                                                          |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Home hero      | Full-bleed Harbor band (paper-cut wave edge), display type with a serif-italic voice phrase, one amber primary action ("Choose your grade", jumps to the grade ribbon), four skill tags (colour + glyph + word), layered `scene-home` art on an offset teal sheet                                                                                                          | `src/views/home-audience.js`, `home-start.css`                                                 |
| Doors          | Asymmetric composition: one large Harbor Student panel + Family (coral), Classroom Teacher (blue), ESOL Teacher (amber); each uses its `aud-*` scene and its colour story; 3-column, 2-column and phone layouts; staggered entrance (`atlas-rise`)                                                                                                                         | same                                                                                           |
| Grade ribbon   | Sky band; five illustrated cards with `grade-*` art whose height steps up from K to 6-8; same `data-grade-pick` buttons; phone order stays grade, links, video                                                                                                                                                                                                             | `src/views/home-start.js`, `home-start.css`, `registers.css` (removed the old bare-home block) |
| Skills         | The Jump-in tiles are colour-blocked quadrants with `emblem-*` art; the signed-in start panel gets a four-colour rule                                                                                                                                                                                                                                                      | `home-start.css`, `registers.css`                                                              |
| Chrome         | Logo squares and wordmark in atlas colours, four-colour rule under the header; footer is a Harbor band under a paper-cut wave, four colour-coded link columns, on-dark tokens, amber 3px focus ring                                                                                                                                                                        | `registers.css`                                                                                |
| Rooms          | Domain hero (`scene-<domain>`, `.d-<domain>`, folded corner, offset sheet), studio name in serif italic with the emblem, progress badge, next step beside the scene; support level chooser is a three-rung ladder (rungs rise and fill, current rung solid); strands are ledgers: progress mark, emblem tile, title, type badge, time, grade pill, per-strand progress bar | `src/views/room.js`, `room.css`                                                                |
| Language World | Harbor-toned hero and amber CTA; the four steps are colour-blocked quadrants with glyph and number; task list as a ledger; support choice is the same ladder; flat Harbor wash on phones for AA text                                                                                                                                                                       | `src/views/exhibition.js`, `exhibition.css`                                                    |
| Passport       | Harbor hero, the book art on a tilted paper tile, three stat boxes redrawn as perforated stamps in skill colours; journey countries are paths of twelve stops with a milestone shape on every third stop (the culture-card stop)                                                                                                                                           | `progress.css`                                                                                 |
| Road           | Harbor hero; the 12 weeks as a road: dotted line joining nodes, finished weeks solid with a check, this week an amber node                                                                                                                                                                                                                                                 | `progress.css`                                                                                 |

Hooks kept: every `lpa-*`, `lph-*`, `act-*`, `strand*`, `tier*`, `ex-*`, `rd-*`, `journey-*`, `pass-*` class and every
`data-*`/`id`. Additive markup only: `lpa-bleed`, `lpa-hero`, `lpa-scene`, `lpa-skills`, `lph-grade-art`,
`room-studio-mark`, `act-glyph/type/time/grade` (inside the existing `.act-meta`), `ex-path-glyph`, a `--done` var on
`.strand`. The progress surfaces use existing data only; no score, level or prediction is shown or implied.

Full-bleed bands use `.lpa-bleed::before` (100vw) with `body:has(.lpa-bleed){overflow-x:clip}`, so no scrollbar
appears at any width (checked 390 to 1920).

## Checks

- `node --test tools/access-design-system.test.mjs`: 7/7 pass.
- `node --test tools/access-home-start.test.mjs`: 20/20; `tools/access-grade-focus.test.mjs`: 16/16.
- `node tools/access-lab-e2e.mjs`: PASS (includes no horizontal overflow at 375 on home, room, activity, passport).
- axe (WCAG 2.2 AA tags) on home, graded home, Language World, four rooms, Passport, Road, Growth at 390 and 1280,
  plus home and Reading in ES: zero violations of any impact.
- `npm run validate:self-hosted-fonts`: pass. `node tools/sync-atlas.mjs --check`: in sync. Biome on the four view files: clean.
- `npm run validate:no-purple`: fails on 41 `language-studio/studios/*` files (`the legacy violet hex`), none of them mine; none of the
  lab files I changed are in the findings.
- `npm run e2e:access-lab-axe` is the Language Game Studio axe run, not a shell page, so I ran axe directly (above).

## Rubric (1 to 5, honest)

| Criterion              | Score | Evidence                                                                                                                                          |
| ---------------------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Brand distinctiveness  | 4     | Harbor hero with wave edge, four-colour rule under the header, footer band: recognisable at a glance                                              |
| Graphic craftsmanship  | 4     | Original scenes, emblems and grade art used as layered, offset sheets; the Student panel crops its scene at 1120+                                 |
| Colour harmony         | 4     | Each audience and domain has one story; stamps, quadrants and rungs reuse the same four                                                           |
| Typography             | 4     | Display face with one serif voice phrase on home; room, World and Road headings follow; Passport body copy is still the old scale                 |
| Editorial composition  | 4     | Asymmetric doors, stepped grade ribbon, scene beside title in rooms; the signed-in start panel (below the doors) is still a quiet two-column card |
| Visual hierarchy       | 4     | One amber action in the hero, one Harbor Student panel, one next-step button per room                                                             |
| Instructional clarity  | 4     | Ladder shows more support to more independence; ledger rows show type, time, grade and status                                                     |
| Interaction quality    | 4     | Lift on hover, rise-in entrance, all off under reduced motion; unchanged logic                                                                    |
| Age appropriateness    | 4     | Mature palette and scenes for 6-8; grade art varies by age band                                                                                   |
| Accessibility          | 4     | axe clean, 3px focus rings (white on dark, navy on light), forced-colors and print rules; target sizes unchanged                                  |
| Navigation efficiency  | 3     | Same destinations; the grade is now one scroll below the hero with a jump link, not on the first screen                                           |
| Cross-site consistency | 3     | Shares tokens, bands and sheets with the front layer; Growth, Library and studios still carry the old flat card look                              |

## Remaining weaknesses

- Growth, Library, Tests and the studio screens were not redrawn (outside this scope or not reached); Passport below the
  first screen (portfolio, report, "Practice by skill") still uses the old card style.
- The signed-in start panel has an empty block under "Start practicing" on wide screens (inherited grid).
- `critical-styles.json` and the cache-busting `?v=` hashes in `index.html`/`app-shell` need the lead's regeneration; the
  header/footer CSS lives in `registers.css`, which is not in the critical bundle.
- The language banner and the header's Spanish wrap at 1280 ("More" drops to a second row) were already present.
- Phone: the "Start here" kicker sits beside the title in the room button (pre-existing).
