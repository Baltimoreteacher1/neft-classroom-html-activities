# BCPSS Teacher Studio and Teacher Hub: "Teacher Edition" pass

Family: BCPSS (`/bcpss-teachers/`, `/bcpss-teachers/pathways`, `/bcpss-teachers/studio/`, `/access-teacher/` with the ESOL hub).
Screenshots: `before/` (live thelanguagepage.com, 2026-12-01) and `after/` (this worktree, served locally with the live
`/api/bcpss/*` read-only proxied), at 390, 768, 1280, 1440 and 1920 wide. Tab and picker shots are clipped to the first
1,700 px (2,600 px at 390) from the tab bar down.

## Diagnosis (baseline)

- The masthead was a white strip with a plain 36px title; nothing said "published teacher edition", and the page had no
  colour block, no art and no serif voice.
- Every panel was a white card with a 1px border on a cream page: the unit picker, the unit header, the resource pack,
  every Overview section, the Plan cards, the vocabulary cards. Cards sat inside cards (Overview sections held tinted
  sub-cards; the lesson workspace was a boxed form inside the boxed unit header).
- Four pill rows (grade, subject, WIDA filter, tabs) plus three button rows made the top of the page a wall of
  identical outlined chips. Nothing showed which subject you were in.
- The unit picker was a grid of near-identical cards; the unit number was 12px grey text and the essential question was
  clipped to one line.
- Language Studio rows used the four domain colours only as a thin left border and a letter-spaced caption. The lesson
  links inside each row rendered as default browser blue. Download buttons were four equal outlined buttons per row.
- The Key Language Use pills (Narrate, Inform, Explain, Argue) and the PDF badge used a plum "rose" (`#4a1f35`,
  hue 329) and the Math "game" colour `#be185d` (hue 333), both inside the forbidden purple/magenta band. The same plum
  was in the brand squares and favicon, and the hub's Speaking domain was `#8a3a5c` (hue 335).
- Year Pathways listed units in a three-column card grid with the same weight as the stat pills; no sequence was visible.
- The Teacher Hub hero was a 36px title on cream; the four domains were four near-identical bordered cards.

## What changed

Main page (`bcpss-teachers/index.html`, new `atlas-edition.css`, small render tweaks in `bcpss-teachers.js` and
`studio-tab.js`, `companion/visuals.js`)

- Harbor masthead band with the `scene-educators` art, "Teacher edition" eyebrow, display title with the serif voice word
  ("Studio"), a paper-cut wave edge, and the header actions as a single toolbar on the band. `h1` text is unchanged.
- Grade, subject and WIDA filter are one compact toolbar. Subject pills carry a colour spine; the active subject sets
  `body[data-bh-subject]` (new `syncSubjectTheme()`), which colours the unit contents, the unit title page and the
  index tabs. Key Language Uses get a shape plus a word plus a tone (circle Narrate, square Inform, triangle Explain,
  diamond Argue).
- Unit picker is a table of contents: big serif italic numeral, title, essential question in serif italic, KLU chip,
  activity count and format badges. Same `.bh-unit-card` buttons and `data-unit-id`; one click still opens a unit.
- The unit is a title page: subject spine, display title, serif summary, the essential question as a pull quote,
  standards in mono, and the lesson workspace as a compact planning strip. The complete-unit pack is a ledger strip.
- Language Studio tab: Harbor band for the studio and an amber domain band for the Writing Lab, folded corner, domain
  chips with glyphs. Activities are a ledger: cover tile (domain colour, serif numeral, tool art from
  `pictures/atlas/tool-*.svg`), domain chip (glyph + word + minutes + grouping), lesson links restyled, and actions as
  Play, Assign and three format badges (HTML, PDF, DOCX tones). Printables are a two-column ledger with typographic
  covers and a "Teacher only" tag.
- Overview becomes numbered editorial sections ("No. 1", "No. 2"), goals as serif pull statements, vocabulary as a
  glossary ledger. Plan & Respond (companion) gets sheet surfaces, serif numerals for the unit-at-a-glance, ledger rows.
  Emoji domain icons became drawn glyphs. Visual Vocabulary cards become glossary entries with a spine and serif term.
  Vocabulary Reading uses Source Serif 4 on a reading page. Family tips lay English and Spanish out as two columns
  with language tags (`lang` attribute unchanged).
- Real Source Serif 4 italics (variable weight) added with the exact `@font-face` URLs from `ds.css`.
- Palette: the plum and magenta values were replaced everywhere in `bcpss-teachers/**` (tokens, logo, favicon,
  pathways, studio, insights) with atlas coral tones. Brand squares use the four atlas colours.

Pathways (`pathways/pathways-atlas.css`, `index.html`)

- Harbor band with the quad pattern. Each subject lane is a scope-and-sequence strip: a line with numbered nodes, one
  column per unit (horizontal on desktop, a vertical timeline below 48rem, linear in print). Stats are serif numerals;
  the KLU bar uses the atlas tones with shapes on the labels. `Mark taught`, pacing and unit links are untouched.

Studio home (`studio/studio-atlas.css`, `views/home.js`, `studio/index.html`): Harbor hero with the scene and the
voice word "teaching" (text unchanged). Only the home view was restyled; the other studio views are not touched.

Teacher Hub (`access-teacher/hub.css`, `index.html` h1 only): edge-to-edge Harbor hero with scene, voice word, search
and the two program pills; section tabs as index tabs; grade band; the three paths as a contents list; the four
domains as spreads with a colour spine, emblem, serif blurb and a button in the domain colour; essentials and
shortcuts as ledger rows. Hardcoded domain hexes were replaced with atlas tokens.

## Rubric (1-5)

| #   | Criterion              | Score | Evidence                                                                                                                                                                                                                            |
| --- | ---------------------- | ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Brand distinctiveness  | 4     | `after/02-picker-explain.1920.png`: Harbor band, scene, amber serif "Studio", paper-cut edge; hub and studio home match.                                                                                                            |
| 2   | Graphic craftsmanship  | 4     | Folded corners, cover tiles with tool art, glyph chips, drawn domain glyphs (no emoji). Cover art for lessons is generic tool art, not per-activity.                                                                                |
| 3   | Colour harmony         | 4     | One palette from `atlas.css`; subject spine and domain colour never share a position; plum and magenta removed. Teal and amber appear in both systems.                                                                              |
| 4   | Typography             | 4     | Display sans, serif italic numerals and pull quotes, serif reading text, mono standards. Real italics loaded.                                                                                                                       |
| 5   | Editorial composition  | 4     | Contents list, title page, ledgers, numbered Overview sections, timelines. Creation Studio and Reading Practice panels still box their contents (`03-tab-create.1280.png`).                                                         |
| 6   | Visual hierarchy       | 4     | One display title, then the toolbar, then the contents; the unit title page dominates once a unit is open.                                                                                                                          |
| 7   | Instructional clarity  | 4     | Essential question and standards stay beside the title; activity meta reads as chip text; format badges name the file type.                                                                                                         |
| 8   | Interaction quality    | 4     | Same buttons and hooks; sticky tab bar; focus ring 3px; hover lift on grade pills only. Reduced motion respected.                                                                                                                   |
| 9   | Age appropriateness    | 5     | Teacher-facing: calm, scannable, no mascots; students never see these screens.                                                                                                                                                      |
| 10  | Accessibility          | 4     | axe (wcag2a/aa/21/22aa) 0 violations on 8 states plus 4 pathway views plus the hub at 390 and 1280; companion e2e axe, 44px and no-overflow checks 285/285. Forced-colors and print rules added. Not verified with a screen reader. |
| 11  | Navigation efficiency  | 4     | Click counts unchanged: grade, subject, unit, tab. The tab bar is now sticky and the WIDA filter is one row. Pathways is still a separate page.                                                                                     |
| 12  | Cross-site consistency | 3     | Matches the lead's tokens and the hub's ds.css. The main page loads its own copy of the token block (it does not load `ds.css`), so values must be kept in step by hand.                                                            |

## Routes covered

- `/bcpss-teachers/` (picker with WIDA filter, unit title page, tabs: Language Studio, Plan & Respond, Unit Overview,
  Visual Vocabulary, Vocabulary Reading, Creation Studio, Family & Evidence)
- `/bcpss-teachers/pathways` (Year map for grade 5, Co-plan, Play, Move atlas)
- `/bcpss-teachers/studio/` (home view)
- `/access-teacher/` including the ESOL hub (`#thEsolHub`)

Not restyled: `/bcpss-teachers/language-studio/*`, `/writing-lab/`, `/insights/`, `/activity/`, `/my-work/`, and the other
`/bcpss-teachers/studio/` views. They only inherit the palette fix.

## Checks

See the final report; commands: `validate:bcpss-companion-e2e`, `validate:bcpss-lesson-workspace-e2e`,
`validate:bcpss-module-e2e`, `validate:bcpss-studio-links-e2e`, `e2e:access-publisher`, `e2e:access-integration`,
`validate:self-hosted-fonts`, `validate:no-purple` (scoped to this family's files), axe script at 390 and 1280.
