# ART-B: tool vignettes, dividers, patterns, states, math, data explainers

Generator: `tools/art/atlas-icons.mjs` (`node tools/art/atlas-icons.mjs --check`). Output: 26 SVGs in
`access-practice-lab/pictures/atlas/`. Contact sheet: `contact-sheet.png`.

## Files
- Tool vignettes 320x200: `tool-game`, `tool-activity`, `tool-frames`, `tool-scaffold`, `tool-scores`, `tool-cards`,
  `tool-organizer`, `tool-readiness`, `tool-warmup`, `tool-playlist`.
- Dividers 1440x80 (`preserveAspectRatio="none"`, transparent above the waves): `divider-wave-paper` (sky, deep paper,
  paper), `divider-wave-harbor` (Harbor 700, 800, 900).
- Patterns 120x120, seamless, transparent, 14-22% opacity: `pattern-quad`, `pattern-lines`.
- States 360x260: `state-empty`, `state-complete`, `state-loading` (static; hooks `.atlas-loading__page`,
  `.atlas-loading__dot--1..3` for a host page that inlines it), `state-error`.
- Math 400x260: `math-number-line`, `math-fraction-bar`, `math-tape`, `math-ratio-table`, `math-coordinate`,
  `math-place-value`.
- Data explainers 560x260: `viz-observed-model-forecast`, `viz-growth-path`.

## Conventions
- Cut-paper flat vector: no outlines on illustration, one-step tone shadow (a darker copy offset 3-5 px), palette
  hex copied from `engine/design/atlas.css`, derived tints are mixes of those hexes.
- Math: 2 px navy structure strokes, 1 px grid hairlines, teal = given values, amber = the answer or point of
  interest, navy = structure and text. Labels are real `<text>`; every file carries `<title>` and `<desc>`.
- Data explainers follow `--viz-*`: solid navy = observed, dashed teal = model estimate, hatched amber band =
  forecast, labelled directly "forecast: range, not a promise". Data is illustrative and the chart says so in its
  `<desc>`.
- Text is Inter/system-ui at 11 px or larger. Largest file 7.1 KB (limit 24 KB).

## Math checks
Number line: P = -1.5 sits midway between -2 and -1, arc = 1.5 from 0. Fraction bar: 3 of 4 parts, 3/4 = 0.75.
Tape: 3:5 = 8 units, 24 / 8 = 3 per unit, A = 9, B = 15. Ratio table: 2:3 x2 = 4:6, x3 = 6:9. Coordinate: A(2, 3),
B(-2, 1). Place value: 3,000 + 400 + 0 + 8 + 0.5 + 0.02 = 3,408.52. Growth path gains 48 to 55 (+7), 55 to 59 (+4).

## Loop
Three render/critique rounds (Playwright, 1.5x contact sheets). Fixes: broken activity radios and missing grips,
invisible fourth checkbox, overflowing bars, scores arrow, rosette shading, book cover edges, label collisions in
both explainers, place-value header overflow, coordinate-plane label overlap, equation spacing, sparkline top margin,
flatter divider waves. Remaining weaknesses: pawn silhouettes in `tool-game` are simple; patterns are deliberately
faint, so check contrast of body text on the page it sits over; Inter is not embedded in an `<img>`, so labels render
in the system sans there.

## Checks run
`biome check` clean; 786 hex values scanned with `tools/lib/color-math.mjs` `isForbiddenHue`: 0 hits; no external
refs, no `rgb()`/`hsl()`; output is byte-identical across runs.
