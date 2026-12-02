# MATH: mathematical visual language on the Language Page

Scope: Mathematics Literacy front pages (`/content/math/**`), the Math Fluency Lab (student shell, Family Math, game
screens, the full lab chrome). Before and after screenshots at 390, 768, 1280, 1440 and 1920 are in `before/` (live site,
2026-12-01) and `after/` (local server running the real host rewrite). `conventions.html` is the reference sheet for the
picture conventions (serve the repo root and open it; not shipped).

## Diagnosis

- `/math/fluency-lab/**` is a set of static files shared by both hosts. On thelanguagepage.com it looked like a separate
  product: Lexend and Fraunces, a plain navy bar, white cards on grey-cream paper, a blue primary button, an orange and
  blue quantity code that matches nothing else on the site.
- Pictures (studio engines, living models) are drawn with hard-coded hex fills and sat on a bare card with no common
  ground. Their palette (blue, orange, teal, crimson) was unrelated to the Atlas teal, navy, amber.
- Family Math (`fm2-*`) already used the brand navy and teal but on a blue-grey page ("mist") with flat cards.
- `/content/math/**` unit pages are language documents (standards, demands, frames, vocabulary) with no mathematical
  character: the vocabulary table, the frames by level and the standards looked like any other content page.
- No grade tuning: K-2, 3-5 and 6-8 shared one radius, one button and one density.
- No shared grammar for new math pictures, so each engine invented its own stroke, ticks and colours.

## LP-only mechanism

`functions/_lib/language-page.js` already rewrites every HTML response on thelanguagepage.com (`brandLabResponse`,
called from the middleware); other hosts never run it. I added `mathAtlasHtml(html, pathname)` to that path. For a math
path it writes, on the way out:

1. `data-lpm="front|shell|family|lab"` on `<html>` (the surface, from the path), and
2. `<link>`s to `/math/lp-atlas/lp-math.css` plus a surface sheet (`lp-math-front.css` or `lp-math-lab.css`), and for the
   lab surfaces the existing Atlas font bundle `inter-jetbrains-mono-plus-jakarta-sans-source-serif-4-lp.css`.

Every rule is keyed to `html[data-lpm="..."]`, so the sheets are inert anywhere else, and eduwonderlab.com is
byte-identical (pinned by `functions/lp-math-atlas.test.mjs`). The sheets load after the lab's own, so they re-point
tokens (`--navy`, `--q1..q3`, `--fm-*`) and add finish; nothing is removed or renamed. The Comfort "reading font"
setting keeps priority (`:not([data-reading-font="1"])`). The `?v=` hash covers the three sheets and the test fails when
it is stale (rerun the hash and update `MATH_ATLAS.version`).

Front pages are rewritten through the same function (their `lp-front` early return now passes through it), so FRONT's
generators and `site.css` are untouched.

## Changes

- `math/lp-atlas/lp-math.css` (all surfaces): tokens and helpers for new content. Stroke grammar (one weight, hairline,
  two tick lengths, K-2 heavier and 6-8 finer), the quantity code read off `math-*.svg` (A teal, B amber, C navy whole or
  result, X dashed coral; each also has a shape or label), `.lpm-fig` graph-paper frame, SVG roles (`.lpm-svg`,
  `.lpm-numberline`, `.lpm-tape`, `.lpm-frac`, `.lpm-coordinate`, `.lpm-placevalue`, `.lpm-axis`, `.lpm-tick`,
  `.lpm-a/b/c/x`, `.lpm-jump`, `.lpm-point`), `.lpm-table` (ratio and input-output tables), `.lpm-equation`,
  `.lpm-worked` (steps on a rail), `.lpm-vocab` (word, Spanish twin, meaning), `.lpm-feedback` (icon, word and border:
  right and "try again").
- `math/lp-atlas/lp-math-lab.css`: student shell re-tokened to Atlas (Plus Jakarta display, Inter UI, harbor bar with the
  four-colour rule, paper-step buttons and cards, number-line stepper, graph-paper picture ground, teal/navy/amber picture
  palette through the lab's own `--q1..q3` plus attribute remaps for the other engine fills, serif-italic Spanish term
  gloss, grade art on home and skill header). Grade bands use the lab's `html[data-band]`: k2 is rounder, larger and
  pill-shaped; 68 is square-cornered, flat and hairline-ruled. Family Math tokens (`--fm-*`) moved to paper, navy,
  teal and amber with the four-colour rule; ratio-lab model on graph paper. Full lab: the four-colour rule only.
- `math/lp-atlas/lp-math-front.css`: unit pages gain number-line section rules, standards as code chips, language
  demands topped in A/C/B colours, sentence frames by level with a tape that grows with the level, vocabulary as a
  glossary (navy header, display word, tier numeral, Spanish in serif italic).
- `functions/_lib/language-page.js` (hook), `functions/lp-math-atlas.test.mjs` (5 checks: surfaces, marker and sheets,
  other hosts untouched, version hash, palette parity with `engine/design/atlas.css` and no purple).

## Rubric (1-5, honest)

| Criterion              | Score | Evidence                                                                                                                                                        |
| ---------------------- | ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Brand distinctiveness  | 4     | `after/worked.1280.png`: harbor bar, four-colour rule, amber mark, grade scene; shell now reads as the same site.                                               |
| Graphic craftsmanship  | 4     | `conventions.html`: six figures share stroke, ticks and outlines; engine pictures recoloured but not redrawn.                                                   |
| Colour harmony         | 4     | Teal/navy/amber across shell pictures, tables and tape; the cost bar is coral (engine `#a3401f` hundreds), not amber.                                           |
| Typography             | 4     | Plus Jakarta display and tabular numerals, Inter UI, Source Serif gloss; family body stays Atkinson on purpose.                                                 |
| Editorial composition  | 3     | Home and skill header have art and hierarchy; lab and family pages keep their own layouts.                                                                      |
| Visual hierarchy       | 4     | One navy primary with paper step per screen; practice screen problem 2.6rem, answer and check grouped.                                                          |
| Instructional clarity  | 4     | Graph-paper ground, stepper as number line, feedback keeps icon and word; no content changed.                                                                   |
| Interaction quality    | 4     | Hover lift and press step, 3px teal focus (white on the bar), reduced-motion removes them; lab internals not touched.                                           |
| Age appropriateness    | 3     | k2/68 differ in radius, pill shape, weight and header art; no per-grade illustration inside pictures.                                                           |
| Accessibility          | 4     | axe serious/critical: 0 on all 9 surfaces at 390 and 1280 except `.table-wrap` scroll region on the unit page at 390 (present before this layer, FRONT markup). |
| Navigation efficiency  | 4     | Unchanged routes; stepper and tabs larger targets (44px kept).                                                                                                  |
| Cross-site consistency | 4     | Tokens mirror `atlas.css` (test); lab.html and Math Literacy Studio not unified.                                                                                |

## Left alone, and why

- Math Literacy Studio (`/access-practice-lab/math-literacy*`): a view of the lab SPA, which the lab Atlas shell already
  styles; its `mls*.css` loads lazily and the shell is shared with the other host and owned by LAB-HOME/LAB-ACT. No
  per-view LP marker exists, so I did not add one.
- `lab.html` internals (about 50 legacy sheets, game room, journeys, reality lab) and `/math/fluency-lab/reality/`,
  `ratio-studio/`, `mathsense/`, `v7/`: only the lab header rule is added. Restyling them safely needs a per-sheet pass.
- Studio engine pictures are recoloured by attribute selector, not redrawn; engine JS is unchanged.
- Family Math wordmark still says "EduWonderLab Family Math": a brand string, not presentation. The `web-vitals` module
  error in local runs comes from the source tree (no Vite build), not from this layer.
- Offline: the Fluency Lab service worker does not precache the new sheets, so an offline first visit after deploy shows the
  previous finish until the next online load.
- Vocabulary table scroll region on narrow screens (`.table-wrap`, no `tabindex`): FRONT's generator.

## Checks run

`node functions/lp-math-atlas.test.mjs` (5 pass), `node functions/language-page-host.test.mjs` (33 pass),
`npm run validate:lp` (pass), `validate:fluency-routes` (pass), `validate:fluency-family-session` (pass),
`validate:self-hosted-fonts` (pass), `validate:no-purple` (red: 110 findings in other families' files, none in
`math/lp-atlas` or `docs/design/lp-atlas/MATH`), axe at 390 and 1280 as above, Biome on the JS.
