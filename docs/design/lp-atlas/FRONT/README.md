# FRONT: Language Atlas on the Language Page front layer

Scope: every generated page under `lp/` (home, practice, tools, content, ACCESS Guide, About, search, style guide),
the header, footer, breadcrumbs and Display panel. Presentation only: routes, URLs, answer keys, scoring, saved
progress, privacy and lesson content are unchanged.

## Diagnosis (baseline, `before/`)

- Flat cream page, identical white cards, one teal icon square per card. `/practice/`, `/tools/`, `/content/` and the
  guide were the same card grid with different words.
- No illustration anywhere on the front layer, no focal point, no section transitions, a white header that said nothing.
- Two type systems: Inter/Atkinson here, Plus Jakarta/Source Serif in the lab. Headings were plain Inter 700.
- The four skills had no identity on the front pages: "Listening" was a teal square like every other card.
- Practice sets: a white passage card next to a white question card. Wrong answers were red, so a normal attempt looked
  like a failure, and the done state was a heading and a number. (A hidden question list also stayed visible under the
  done card: `.items{display:grid}` beat `[hidden]`; fixed.)
- /tools/ showed 11 equal cards, six of them twice (quick starts and the list).

## Changes

- **Type**: `site.css` now carries the lab's exact `@font-face` blocks for Inter, Plus Jakarta Sans and Source Serif 4
  (Atkinson removed; Lexend stays for the Reading-friendly option, and it now also replaces display and voice faces).
  Headings use `--font-display-atlas`; passages and the voice word use Source Serif 4. `layout.mjs` reads the latin
  file of each face from `site.css` and preloads Inter, Plus Jakarta 700, Source Serif italic (all pages) and Source
  Serif regular (reading pages). CSP unchanged (`font-src 'self'`).
- **Chrome**: Harbor header and footer (the page opens and closes on the same colour), paper-cut wave above the footer,
  logo's navy square turns white on dark, visible white focus rings on dark.
- **Hero band** (`tools/lp/site/atlas.mjs`, `heroBand`): Harbor or domain-deep band with grain, scene art, serif-italic
  voice word in the H1 (each fragment is its own `data-i18n` node, so the voice word survives the EN/ES toggle),
  breadcrumbs inside the band, `.atlas-edge` into the page. Pages pass a `hero` object to `layout.page`.
- **/practice/**: three-panel illustrated grade ribbon (`grade-*`), four-column colour-blocked skill ledger with
  emblems, shelf row for My practice / playlist.
- **Grade page**: four domain blocks, each with its own `scene-*` and a domain-colour body (set titles listed).
- **Skill page**: hero in the skill's deep colour; sets as numbered ledger rows with a domain stripe.
- **Practice set**: compact domain strip with emblem; reading passage as a folded paper page in Source Serif with a
  38rem measure; question panel with domain-tinted progress; stacked-paper options. States: selected (domain outline +
  tint), correct (green, check mark, "Correct" tag), wrong (amber dashed, cross mark, "Hint" tag; "Pista" in Spanish)
  so no state is colour alone; calm completion with `state-complete`.
- **/tools/**: six quick starts as a bento of colour-blocked tiles with `tool-*` vignettes in paper windows; My class as a
  warm clipboard panel; Game Maker as a feature band, the other nine as a two-column ledger with thumbnails. Each tool
  page opens on a compact Harbor band with its vignette and a numbered step ribbon.
- **/content/**: four subject panels with `subject-*` art, a scope timeline (circles per grade, counts, links to the
  grade page, dashed for no units yet), a numbered "how a unit is organised" strip. Unit pages: hero, toolbar, level
  bands tinted light to dark.
- **/access-guide/**: chaptered guide; every chapter has a sticky rail (chapters plus the sections of the current page,
  generated from the `h2`s), a previous/next pager, and the families chapter lays English and Spanish side by side as two
  labelled panels. Home is four numbered chapter cards.
- **/about/**: editorial layout: pull quote in the serif voice, three-fact strip, heading-left/text-right sections.
  Privacy, Accessibility and How we make this use the same article frame.
- **Home**: hero with `scene-home` and three doors (student, teacher, planning) with audience art, asymmetric 7/5.
- **/styleguide/**: documents the domain colour stories (fill/ink/soft/bright/deep), Harbor and paper, the three type
  voices, band/edge/fold/sheet/quad, the four states, answer-choice states, plus the old component sections.
- **Themes**: dark and high-contrast re-map paper and tints in `site.css` (outside the Atlas block); the wave edges have
  dark variants. Reduced motion, forced colours and print are handled (hero prints white, art hidden).
- Service worker: cache `lp-front-v6`, atlas art added to the asset rule and precache.
- Bug fixes found on the way: hidden practice list under the done card; the Spanish nav no longer wraps and the menu
  now collapses at 72rem instead of 62rem so Spanish does not overflow.

## Verification

| Check                                                        | Result                                                                                                                                    |
| ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run build:lp`                                           | 107 pages, fresh (`--check` passes)                                                                                                       |
| `npm run validate:lp` (G-01, 02, 06, 07, 08, 10, 11, 12, 14) | 9 pass                                                                                                                                    |
| `npm run validate:self-hosted-fonts`                         | pass                                                                                                                                      |
| `node tools/sync-atlas.mjs --check`                          | in sync                                                                                                                                   |
| `npm run validate:no-purple`                                 | fails on `language-studio/**` and `docs/design/lp-atlas/ART-A/README.md` (not FRONT files); no finding in `lp/`, `tools/lp/` or `engine/` |
| 320px reflow, 20 page types                                  | no horizontal overflow after the chip fix                                                                                                 |
| 640px (200% zoom equivalent)                                 | no overflow on `/practice/` and a set page                                                                                                |
| Biome (`tools/lp/site`, `practice.js`)                       | clean                                                                                                                                     |
| `npm run check:lp`                                           | see the report line in the lead's summary                                                                                                 |

## Rubric (1-5, evidence)

| Criterion              | Score | Evidence                                                                                             |
| ---------------------- | ----- | ---------------------------------------------------------------------------------------------------- |
| Brand distinctiveness  | 4     | Harbor bands, serif voice word, four-colour skills read as one system on every page                  |
| Graphic craftsmanship  | 4     | Scenes and vignettes carry the pages; some small-door crops on home are tight                        |
| Colour harmony         | 4     | Four domain fills sit well on paper and Harbor; amber hero button repeats on every band              |
| Typography             | 4     | Display/serif/UI pairing is consistent; Spanish H1s run to four lines                                |
| Editorial composition  | 4     | Ribbon, quad ledger, bento, timeline, rail all differ; unit pages are still a long stack of sections |
| Visual hierarchy       | 4     | One focal H1 + scene per page, then a single next step                                               |
| Instructional clarity  | 4     | Hint/Correct tags and marks, calm wrong state, passage at 38rem measure                              |
| Interaction quality    | 4     | Lift and press on options and tiles; no motion under reduced-motion                                  |
| Age appropriateness    | 4     | Grade 6-8 panels use night scenes; nothing childish in type                                          |
| Accessibility          | 4     | 3px focus on dark and light, 44px targets, no colour-only state; axe/Lighthouse via `check:lp`       |
| Navigation efficiency  | 4     | Breadcrumbs in the hero, rail and pager in the guide, quick-start tiles                              |
| Cross-site consistency | 3     | Tokens, fonts and art match the lab; lab chrome (header/footer) is not yet Harbor                    |

## Screenshots

`after/` (JPEG, q70, ~20 MB; do not commit if repo size matters): `<route>.<width>.jpg` for widths 390, 768, 1280,
1440, 1920, plus `practice.es.1280.jpg` and `tools.es.1280.jpg`. `before/`: live-site baseline at 390, 820 and 1440
(`.390`, `.820`, `.1440`). Answered states (wrong, correct, done), keyboard focus and 200% zoom were captured in the
scratch folder during review (`set-wrong`, `set-right`, `set-done`, `focus-practice`, `focus-set`, `z-practice`, `z-set`).

## Route coverage

All of these use `heroBand` and the Atlas chrome: `/`, `/practice/`, `/practice/<3 grade bands>/`,
`/practice/<band>/<4 skills>/`, every practice set page (36), `/tools/`, all ten `/tools/<slug>/` pages, `/content/`,
`/content/<area>/`, `/content/<area>/grade-<n>/`, every unit page, `/access-guide/` and its four chapters, `/about/`,
`/about/privacy/`, `/about/accessibility/`, `/about/how-we-make-this/`, `/search/`, `/styleguide/`.
Not restyled beyond chrome and tokens (they keep the old `.page-head`, which now uses display type):
`/practice/playlist/`, `/practice/my-practice/`, `/tools/game-maker/play/`. The Game Maker and Activity Builder runtime
CSS under `lp/assets/game` and `lp/assets/activity` are untouched.

## Remaining weaknesses

- Playlist, My practice and the game player still use the plain page header.
- Unit pages keep their long section stack; only the frame changed.
- Spanish covers heroes, section heads and the main labels; practice content and unit text stay English by design.
