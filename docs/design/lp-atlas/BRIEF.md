# The Language Page: "Language Atlas" redesign brief

Target: thelanguagepage.com (not eduwonderlab.com). Repo: this worktree (`~/wt-publisher-visual-20261201`, branch
`feat/publisher-visual-20261201`). Publisher feedback: the site is bland, flat and unprofessional. Goal: a
commercial-publisher look across the real learning screens, not only the landing page. Read `AGENTS.md` rules first
(summarised in "Hard rules" below).

## Diagnosis (baseline screenshots from live site, 2026-12-01)

- Cream page + identical white cards + a small teal icon square on every card. The same card grid repeats on
  /practice/, /tools/, /content/ and the access guide. No illustration outside the lab home.
- The front pages (`lp/`) use Inter/Atkinson headings; the lab uses Plus Jakarta. Two typographic systems, two moods.
- Headings are plain, buttons are generic navy pills, section transitions do not exist, there is no colour
  blocking, no depth, no focal point. The four language domains have no visual identity on front pages.
- Practice screens are a white passage card beside a white question card: correct, but nothing says "reading".

## Creative direction: Language Atlas

An illustrated editorial field guide. The logo's four rounded squares (navy, teal, coral, amber) become the four
language domains, so colour carries meaning everywhere:

| Domain    | Colour | Motif (always with icon + word) | Tokens                       |
| --------- | ------ | ------------------------------- | ---------------------------- |
| Listening | teal   | concentric sound arcs, ear      | `--listen-*`, `.d-listening` |
| Reading   | blue   | open page, lines of text        | `--read-*`, `.d-reading`     |
| Speaking  | coral  | speech bubbles with tails       | `--speak-*`, `.d-speaking`   |
| Writing   | amber  | pencil stroke, underline, nib   | `--write-*`, `.d-writing`    |

Signature devices (all in `engine/design/atlas.css`, injected into `access-practice-lab/ds.css` and
`lp/assets/site.css` by `node tools/sync-atlas.mjs`; **do not edit the injected block, edit the source and re-run
the sync only if you own the foundation, otherwise ask the lead**):

1. `.atlas-band` colour-blocked Harbor (deep navy) sections, with `.atlas-band--paper|--sky|--warm` variants and
   `.atlas-edge` paper-cut wave transitions between bands.
2. `.atlas-fold` folded page corner on hero panels and "page" cards.
3. `.atlas-quad` / `.atlas-rule` the four-square mark as bullet and divider.
4. `.atlas-display*` editorial display type: Plus Jakarta 700, tight tracking, one serif-italic "voice" word in
   `<em>` (Source Serif 4 italic). `.atlas-eyebrow`, `.atlas-lede`.
5. `.atlas-sheet` stacked-paper surface (1px border + hard 3px offset shadow, lift on hover) instead of the generic
   white card; `--tint` and `--stripe` variants. Use it sparingly: vary layouts (asymmetric 2/3+1/3, full-bleed
   bands, ledger rows, timelines, step ribbons, split hero + scene) instead of card grids.
6. `.atlas-grain` selective grain on large colour fields only.
7. Domain emblem tag `.atlas-domain-tag`. Motion tokens `--dur-*`, `--ease-*`; `.atlas-rise` staggered entrance.
8. Illustration: layered flat-vector cut-paper scenes (back tinted horizon shapes, mid architecture/furniture,
   foreground figures/objects), no outlines, one-step tone shadows, 5 skin tones, faceless or minimal faces,
   palette = tokens. Every `<svg>` has `<title>`; decorative uses `<img alt="">`.

Typography everywhere (front layer too): Plus Jakarta Sans display, Inter UI, Source Serif 4 for reading prose and
the voice word, JetBrains Mono for codes. Self-hosted only; copy the exact `@font-face` blocks from `ds.css`
(`validate:self-hosted-fonts` is exact-match). Body >= 16px, 44px targets, 4.5:1 text, 3:1 UI, visible 3px focus.

Dark bands: text on `--harbor-900` uses `--on-dark*` tokens only (checked >= 7.6:1).

Audience tuning (same brand, different composition): Teachers = editorial, scannable, data-literate, dense but calm.
Students = illustrated environments, one clear focal point, grade-appropriate (Gr 6-8 mature, never childish).
Families = welcoming, bilingual as an intentional layout (not trailing text), low cognitive load.

## Art manifest (produced by the two illustrator workers; code against these paths)

All files live in `access-practice-lab/pictures/atlas/` and are served at
`/access-practice-lab/pictures/atlas/<name>.svg` on the Language Page host. If a file is not there yet when you
need it, build the layout so it degrades (an `<img>` with fixed width/height and a tinted background), and re-check
at the end.

- Scenes, viewBox 1200x520 (hero banners): `scene-listening`, `scene-reading`, `scene-speaking`, `scene-writing`,
  `scene-home`, `scene-educators`, `scene-families`, `scene-games`.
- Emblems, viewBox 96x96: `emblem-listening`, `emblem-reading`, `emblem-speaking`, `emblem-writing`.
- Grade scenes, 640x400: `grade-k-1`, `grade-2-3`, `grade-4-5`, `grade-6-8`.
- Subject scenes, 640x400: `subject-math`, `subject-science`, `subject-ela`, `subject-social`.
- Audience scenes, 640x400: `aud-student`, `aud-family`, `aud-educator`, `aud-esol-educator`.
- Tool glyph illustrations, 320x200: `tool-game`, `tool-activity`, `tool-frames`, `tool-scaffold`, `tool-scores`,
  `tool-cards`, `tool-organizer`, `tool-readiness`, `tool-warmup`, `tool-playlist`.
- Dividers/patterns: `divider-wave-paper`, `divider-wave-harbor` (1440x80, stretch), `pattern-quad`,
  `pattern-lines` (tileable 120x120).
- States, 360x260: `state-empty`, `state-complete`, `state-loading`, `state-error`.
- Math, 400x260: `math-number-line`, `math-fraction-bar`, `math-tape`, `math-ratio-table`, `math-coordinate`,
  `math-place-value`.
- Data explainers, 560x260: `viz-observed-model-forecast`, `viz-growth-path`.

Asset provenance: every file is original, generated by `tools/art/*.mjs` from palette tokens; recorded in
`docs/design/lp-atlas/asset-provenance.md`. No stock, no external fonts or images.

## Page families and file ownership (workers never edit another worker's files)

| Id       | Scope                                                                                                           | Owns                                                                                                                                                                                 |
| -------- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| ART-A    | scenes, emblems, grade, subject, audience SVGs                                                                  | `tools/art/atlas-scenes.mjs`, the files above                                                                                                                                        |
| ART-B    | tool, divider, pattern, state, math, viz SVGs                                                                   | `tools/art/atlas-icons.mjs`, the files above                                                                                                                                         |
| FRONT    | `lp/` front layer: /practice, /tools, /content, /access-guide, /about, practice-set pages, /search, /styleguide | `tools/lp/site/*.mjs`, `tools/lp/data/*`, `lp/assets/*` (not the atlas block), `lp/sw.js` precache list; runs `npm run build:lp`                                                     |
| LAB-HOME | lab shell + home, Language World, skill rooms, Passport, Road, header/footer chrome                             | `access-practice-lab/home.css`, `home-start.css`, `exhibition.css`, `room.css`, `progress.css`, `nav.js`/`src/nav.js`, `src/home*`, shell header/footer markup in `app-shell/`       |
| LAB-ACT  | activity shell, audio player, recorder, reading passages, writing, tests, feedback, completion                  | `activity.css`, `tests.css`, `acc.css`, `acc-engine.css`, `comfort.css`, `src/activity-kit.js`, `src/acc/*`, reading-room and writing view files                                     |
| BCPSS    | /bcpss-teachers and the Teacher Hub / ESOL hub                                                                  | `bcpss-teachers/**` css+js presentation, `access-teacher/hub.css`, `hub-*.js`, `esol-hub.js`                                                                                         |
| DATA     | /access-teacher/predictive/ and teacher data/reporting/print                                                    | `access-teacher/predictive/**`, `access-teacher/intel/**` presentation only (never the models, calculations or validation)                                                           |
| MATH     | Mathematics literacy + Math Fluency Lab on the Language Page host                                               | the LP-host presentation of `math/fluency-lab/**` and the math literacy views; check `functions/_lib/language-page.js` to see what is LP-only; never change EduWonderLab's rendering |
| GAMES    | games, arcade, adventures, Book Studio, craft studios, vocabulary experiences                                   | `games-*.css`, `arcade*.css`, `adventures.css`, `book-studio.css`, `book-collab.css`, `craft-studios.css`, `studios.css`, `city.css`, `worlds.css`                                   |
| FAMILY   | family hub, family story, family tour, teacher tour, intro tours, journey-family                                | `family*.css`, `family-tour/**`, `intro*.css`, `journey-family.css`, tour views                                                                                                      |

## Hard rules (from AGENTS.md / CLAUDE.md; violating any fails a gate)

- No purple, violet, indigo, magenta (hue 255-335). Palette in `atlas.css` only. `npm run validate:no-purple`.
- Presentation only. Do not change routes, URLs, answer keys, scoring, WIDA mappings, save/resume, offline behaviour,
  SCORM, privacy (no analytics, no third-party hosts, no network), statistical models, or lesson content.
- Generated files: change the generator (`tools/lp/site/*.mjs`, `scripts/*`), regenerate, never hand-edit output.
  `ds.css`, `index.html` and `critical-styles.json` belong to the lead: do not edit them; if you need a shared
  token or component, define it in your own sheet under your class prefix. Add no new `<link>` tags to shared shells.
- Keep every existing CSS class and `data-*`/`id` hook that JS or tests read. Add classes; remove only dead ones you
  proved dead.
- Accessibility: WCAG 2.2 AA, 44px targets, 3px visible focus, `prefers-reduced-motion`, `forced-colors`, print,
  200% zoom and 320px reflow, EN and ES strings must still fit (Spanish runs ~25% longer).
- Performance: no new JS libraries; CSS/SVG/WAAPI only; SVGs under 24 KB each, lazy-load below the fold, set
  width/height to prevent layout shift. No new fonts.
- Do not commit, push, stash or switch branches. The lead commits by path. Do not run `npm run qa:loop` or
  `npm run validate`. Run only the narrow checks for your files (see below). Biome: `node_modules/.bin/biome check <files>`
  (never pipe biome into `head`).
- Several workers edit this one working tree at the same time, each in its own files. If a file you do not own
  changes under you, carry on. Only FRONT runs `npm run build:lp`.

## Method for each page family (closed loop)

1. Before screenshots from the live site (390, 768, 1280, 1440, 1920) into
   `docs/design/lp-atlas/<ID>/before/`. A shoot script is at `$SCRATCH/shoot.mjs` (see below).
2. Write the diagnosis (5-10 bullets, specific to the screens) in `docs/design/lp-atlas/<ID>/README.md`.
3. Implement. Serve your files locally (look at how `tools/lp/server.mjs` or `tools/access-lab-e2e.mjs` serve the
   source tree) and open the real page in Chromium via Playwright. Inspect the screenshot yourself, critique it as a
   creative director, refine at least once more.
4. Test interactions (answer a question, open the dialog, toggle EN/ES, keyboard path), then `after/` screenshots at
   the same widths.
5. axe on the changed pages at 390 and 1280 (axe-core is in node_modules; see `tools/access-lab-axe.mjs` for the
   pattern). Zero serious/critical.
6. Score your family 1-5 on: brand distinctiveness, graphic craftsmanship, colour harmony, typography, editorial
   composition, visual hierarchy, instructional clarity, interaction quality, age appropriateness, accessibility,
   navigation efficiency, cross-site consistency, with one line of visual evidence each, in your README. Be honest;
   a 3 you can fix is better than a 4 you cannot defend.
7. Final report to the lead: at most 200 words: files changed, checks run with results, remaining weaknesses.

Scratch dir with the screenshot helper: `/private/tmp/claude-501/-Users-joelneft-Library-Application-Support-Claude-scratch-workspaces-5cd73471-994a-428c-9ff5-b0e42423af35-eade91ca-7409-4f92-a4da-d092fe9661ef-scratch-2026-12-01-61a58f/a2510e1e-b836-48fb-891e-551d46dd4c67/scratchpad`
(`node $SCRATCH/shoot.mjs <base> <outDir> <paths...>`; widths are hard-coded to desktop/tablet/mobile, extend it
for 1280 and 1920 in your own copy).

## Narrow checks

`node tools/sync-atlas.mjs --check`, `npm run validate:no-purple`, `npm run validate:lp` (FRONT),
`npm run validate:self-hosted-fonts`, `node --test tools/access-design-system.test.mjs`, plus the e2e script that
names your surface (`e2e:access-lab`, `e2e:access-studio`, `e2e:access-predictive`, `e2e:access-family`,
`e2e:access-games`, `e2e:access-publisher`): they serve the source tree and need a Chromium. A red check that is
also red on pristine `origin/main` is not yours; say so in the report.
