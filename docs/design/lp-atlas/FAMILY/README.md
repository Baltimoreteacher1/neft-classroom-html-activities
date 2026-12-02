# FAMILY: families, family tour, teacher tour, intro tours

Scope: `/family` (home, setup, practice, progress, help, save), `/family/story`, `/family-start`, the Family Tour
(`/family-tour/`), the Teacher Tour (`/start/tour`), the intro/start pages, the family journey cards.
Before shots (live, 2026-12-01) are in `before/`, after shots (local source tree, port 4817) in `after/`.
File names are `<page>.<mode>.<width>.png` (mode `en`, `es`, `bi` = EN+ES) and `tour-<stage>.<lang>.<width>.png`.
Widths: 390, 768, 1280, 1440, 1920.

## Diagnosis (baseline)

1. `/family` buried the page. A journey-mission card, the curiosity recap, the Co-Pilot launcher and a "note from your
   teacher" card sat above the real hero, so the headline started about 1,200 px down on desktop.
2. Everything was the same white card with a 1px border. Four doors, three steps, four skills, tips and progress all used
   one surface, so nothing said "start here".
3. Bilingual mode appended the Spanish as a smaller grey line under every string. Spanish read as a footnote. Nothing
   marked which line was which language.
4. "Three easy steps" was three grey boxes with a number. No scene, no sense of a route from tonight to progress.
5. The family tour used a plum "speaking" colour (hue about 335, inside the banned range) and a single speech icon as its
   logo. The gate was a plain card; the welcome step had no preview of what a child would see; the finish was another card.
6. The tour progress was a thin bar plus small dots. The paired Spanish heading did not exist: switching language replaced
   English entirely.
7. The teacher tour was clean but flat: no domain colour on the five preview cards (a 3px top rule), a pale top bar, and on
   phones Mr. Neft's face overlapped his bubble text (a specificity clash between `tour.css` and `guided.css`).
8. The story page was a navy header plus identical white cards; bilingual mode stretched one 44rem column.
9. `/family-start` was a pale yellow box over three white boxes, with the language switch above the headline.

## Changes

Files: `family.css`, `family-hub.css`, `family-story.css`, `journey-family.css`, `tour.css` (teacher tour),
`family-tour/tour.css`, `family-tour/main.js`, `family-tour/lang/{en,es}.js`, `family-tour/steps/{welcome,look}.js`,
`src/family/{hub,ui}.js`, `src/family/story/render.js`, `src/views/family.js`, `src/intro/family-start.js`.
No route, `data-*`, id, class hook, storage key, recording, audio or privacy behaviour changed.

- **Two voices by design.** `voices()` / `voicesL()` in `src/family/ui.js` render a bilingual heading as two equal voices
  with EN and ES tags; the Spanish voice keeps `.bi-es` and `lang="es"`. `.fam-two` containers lay running text out with
  container queries: stacked and tagged on phones, English and Español side by side from 40rem. Elsewhere on a family page
  the Spanish carries an amber rule instead of grey. The Family Tour gate is two equal cards, one per language, and every
  tour stage shows its heading in the other language as a tagged second line.
- **Hub order.** Hero (one primary button, the rest as quiet links), journey ribbon, first-visit tour card, "What you can
  do tonight" as a numbered path (scene art `aud-family`, `tool-playlist`, `state-complete`), four doors, skills, the
  recommendation, then the weekly quest, teacher note, recap and Co-Pilot. The injected cards are now ordered in
  `src/views/family.js` (DOM order equals visual order), not hidden.
- **Wayfinding.** The four domain colours appear only on skill cards, skill chips and the story, always with icon and word.
  The doors use neutral Harbor plus the reading/speaking/writing rules as small marks, not domain claims.
- **Progress ribbon.** The six-step journey is a Harbor ribbon (amber for now, teal for done); the setup bar and the story's
  seven-day ribbon (`.fls-days`) show progress that already existed.
- **Family tour.** Atlas tokens (plum replaced by coral), four-square logo, Harbor progress ribbon, paper-step buttons,
  stage cards, a dark "where to begin" finish with three numbered stops, `state-complete` art and one amber Start button.
  New `steps/look.js`: an annotated interface preview drawn as one inline SVG (shapes and digits only) with a numbered
  legend in the family's language ("What your child will see"), shown on the welcome step below the two choices. No new
  step, no new requirement.
- **Teacher tour.** Harbor top band with a four-domain rule, amber "now" in the ribbon, paper panels, domain-coloured
  preview cards, and two phone fixes (Mr. Neft's face beside his name; the title no longer wraps four lines).
- **Story.** Harbor hero with folded corner, seven-day ribbon, domain-striped sheets, serif quote, side-by-side
  EN and ES in bilingual mode (`max 72rem`); print rules updated for the new wrapper.
- **Performance.** No JS added beyond one 60-line module that returns a string; scene art is `<img loading="lazy">` SVG;
  the tour preview is inline SVG about 3 KB; no fonts, no libraries.

## Checks

| Check                                                                                                                                                    | Result                                                                                                                                                                                                                                                                                                                                                   |
| -------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run e2e:access-family`                                                                                                                              | 350 PASS, 4 FAIL. None are in family files: three are page overflow in the lab shell menu on the Listening activity (`.lab-utilities-body`, `.menu-search`; LAB-HOME/LAB-ACT) and two in the Teacher Hub (`access-teacher/`, BCPSS). My first run also failed `/family/help` at 320px bilingual 140%; fixed (word wrapping, smaller padding below 420px) |
| axe (WCAG 2.2 AA tags), 390 and 1280, EN and EN+ES: hub, setup, family-start, teacher start, teacher tour, story, tour gate/welcome/practice/plan/finish | 0 serious or critical after two fixes (EN+ES subnav contrast, gate Spanish voice contrast)                                                                                                                                                                                                                                                               |
| Keyboard path through the family tour (gate, language, radio by Space, Continue by Enter)                                                                | passes, 3px outline on every stop                                                                                                                                                                                                                                                                                                                        |
| `node tools/access-intro-e2e.mjs`, `access-intro-family-e2e.mjs`, `npm run validate:family-tour`, `access-intro*.test.mjs` (180) | pass, except one intro-e2e assertion: "the doors sit near the top of the home (top 752px)" on the lab home (`.lpa-door`, LAB-HOME; no FAMILY file touches it) |
| `npm run validate:no-purple`                                                                                                                             | no finding in any FAMILY file (63 findings are in `language-studio/**`, not mine)                                                                                                                                                                                                                                                                        |
| `node --test tools/access-i18n.test.mjs`, `tools/access-family-story.test.mjs`, `node tools/family-tour.test.mjs`                                        | all pass                                                                                                                                                                                                                                                                                                                                                 |
| `node tools/sync-atlas.mjs --check`, `validate:self-hosted-fonts`, `tools/access-design-system.test.mjs`                                                 | pass                                                                                                                                                                                                                                                                                                                                                     |
| Biome on changed JS                                                                                                                                      | clean                                                                                                                                                                                                                                                                                                                                                    |

## Rubric (1-5, with evidence)

| Criterion              | Score | Evidence                                                                                                                                                                            |
| ---------------------- | ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Brand distinctiveness  | 4     | `after/hub.en.1440.png`: amber hero, four-square mark, route path with scene art; nothing reads as the old card grid. Hub below the fold still uses the older Co-Pilot/recap panels |
| Graphic craftsmanship  | 4     | Path scenes and skill art are the shared Atlas set; tour preview SVG is mine and simple. `tour-2welcome.en.1280.png`                                                                |
| Colour harmony         | 4     | Harbor, paper, amber with domain rules; plum removed. The skill art in `pictures/ds/domain-speaking.svg` is still plum-toned (not mine)                                             |
| Typography             | 4     | Plus Jakarta display, serif voice italic for Spanish; body 18px; hero h1 steps down in bilingual so both voices fit                                                                 |
| Editorial composition  | 4     | Asymmetric hero, path, ledger doors; the lower hub (quest, recap, tips) is still a stack                                                                                            |
| Visual hierarchy       | 4     | One filled button per hero; alternatives are underlined links. `hub.bi.390.png`                                                                                                     |
| Instructional clarity  | 4     | "What you can do tonight" and "What your child will see" explain the product before asking for anything                                                                             |
| Interaction quality    | 4     | Paper press on buttons, tile lift, reduced-motion respected; the tour keeps every control and hook                                                                                  |
| Age appropriateness    | 4     | Warm and plain for caregivers; no childish styling; no scores in the story or tour                                                                                                  |
| Accessibility          | 4     | axe clean at 390/1280, 3px focus, 44px targets, forced-colors and print rules; not screen-reader tested                                                                             |
| Navigation efficiency  | 4     | Hero to first activity is one click; the journey ribbon wraps rather than scrolls on tablets                                                                                        |
| Cross-site consistency | 3     | Tokens match, but the lab shell header (LAB-HOME) and some injected panels still carry old chrome next to the new body                                                              |

## Limitations

- Spanish is still machine-drafted (see `FAMILY.md`); the new `look.*` and tour heading strings are too. Native review is needed.
- Lower `/family` panels (Co-Pilot launcher, curiosity recap, journey mission card) were restyled only through shared
  tokens and `journey-family.css`; they are text-dense and could be folded in a later pass.
- `access-teacher/hub-tour.js` and `hub.css` belong to BCPSS; the Teacher Hub's inline 3-step tour was not restyled.
- The teacher tour has no new annotated mock-up or end screen: it already runs real activities inside the shell, so only
  its chrome changed.
- Only the family hub, setup and story were checked in all three language modes at all five widths; other family pages
  (practice, progress, help, save, trip, understand, today) inherit the shared rules and were checked at 1280 by the e2e
  (overflow and axe) but not screenshotted.
- Pre-existing red, not caused by FAMILY: Teacher Hub overflow, Listening activity shell overflow at 320 and 375.
