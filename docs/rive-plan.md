# WIDA Data Studio Rive upgrade: plan and decision log (2026-12-08)

How to add the next graphic: [rive-pipeline.md](rive-pipeline.md).

## Hook points

| Where                          | Change                                                                           |
| ------------------------------ | -------------------------------------------------------------------------------- |
| `predictive/app.js` `render()` | dispatches `lp:state` with `{ ws, tab, root }`                                   |
| `predictive/view-data.js`      | `signal()` dispatches `lp:import` with a phase and counts only                   |
| `predictive/charts.js`         | exports `startsNewLine`, the one line-break rule for chart, explorer and ladders |
| `predictive/index.html`        | loads `rive/studio.js` and `rive/rive.css`                                       |

## Colours

`rive/tokens.json`. Domain fills mirror `DOMAIN_FILL` in `domain-style.js`; viz colours mirror `--viz-*` in
`ds.css`. `heroArtN` are the illustration colours of the original hero SVG.

## Decisions

- **Extended the existing Rive layer** (`rive/<id>/`, `build-rive.mjs`, `assets/rive/manifest.json`) instead of
  adding a second manifest and a `rive/contracts/` folder. Each contract is `rive/<id>/contract.json`.
- **Runtime `@rive-app/canvas` 2.58.0.** 24 level ladders, 4x CPU throttle, median of 5: canvas boot 178 ms,
  draw 275 ms, frame p95 18 ms; webgl2 (offscreen renderer) boot 118 ms, draw 382 ms, p95 18 ms. Canvas draws
  sooner, has the smaller wasm and no context limit.
- **Many ladder canvases** rather than one list canvas: measured as a tie (871 ms against 697 ms to draw visible
  ladders, same p95), and separate canvases keep a text equivalent per ladder.
- **No fonts in `.riv` files.** All words are DOM text, so the site owns copy and screen readers read it.
- **Initial "Loading the workspace…" stays text.** The app renders before a 790 KB wasm can arrive; the loader
  scene is used for lazily loaded views.
- **Evidence key `Glyph` component dropped:** each glyph appears once.
- **Level 0 / y 0 in a list means a visible gap** at a report-version boundary.
- **Rejected:** Rive pointer listeners as the only way to act (DOM controls drive every interaction); hero
  parallax inside the file (the canvas sits behind the hero text, so it is a CSS shift).
- **Not built (priority 3 in the brief):** Today queue chips, Rive coach marks (the studio already has a tour),
  RTL and long-string tests (no text is drawn by Rive).

- **Not built as the brief described:** no semantic or focus nodes inside the `.riv` files (accessibility is the
  DOM text, labels and controls beside each canvas); `next`, `prev` (evidence key) and `progress` (dropzone) are
  declared but drawn by nothing, because JS owns the step and the app measures no read progress; hero parallax
  is CSS.

## Rive features used

| Graphic | Features |
| --- | --- |
| states | four artboards, view model, enum, state-machine layers for motion and contrast |
| hero-board | layers (motion, class mode, domain focus, contrast), TrimPath, DashPath |
| uncertainty-explorer | list view model, enums, trigger, signed Luau ScriptedLayout |
| evidence-key | TrimPath, DashPath, ClippingShape, trigger conditions |
| level-ladder | list view model, enums, signed Luau ScriptedLayout |
| import-dropzone | enum, boolean and trigger conditions, three layers |

## Measured

Local server, 4x CPU throttle, median of 5. "Before" is the page with the Rive layer blocked.

| Tab                   | FCP          | LCP          | Long tasks | Frame p95  |
| --------------------- | ------------ | ------------ | ---------- | ---------- |
| Today before / after  | 108 / 76 ms  | 128 / 132 ms | 2 / 4      | 19 / 19 ms |
| Growth before / after | 116 / 148 ms | 140 / 176 ms | 2 / 5      | 19 / 18 ms |

Bytes (brotli): runtime JS 135 KB, wasm 791 KB, six `.riv` files 16 KB together (42 KB raw). The runtime loads
only when a graphic nears the viewport and is then cached for a year.

## Not verified

Screen reader output; Safari and Firefox; touch dragging of the target; high contrast in a real browser (CLI
captures only); a real classroom Chromebook.

## Editor polish targets

`rive push` has not been run. Worth opening in the Editor: `hero-board` (gesture timing, figures),
`states` (the four small scenes), `evidence-key` (step transitions).
