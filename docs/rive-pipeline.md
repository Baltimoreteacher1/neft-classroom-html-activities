# Rive pipeline for Language Page tools

How to add a Rive graphic to a tool. The older site-wide adapter and its rules are in
[rive/README.md](rive/README.md); this file covers tools that need the full runtime (layouts, semantics,
data-bound lists), first used by the WIDA Data Studio (`/access-teacher/predictive/`). Both share one source
folder (`rive/<id>/`), one build script and one manifest.

## Rules

1. Rive is presentation only. The tool computes every number; the file draws it.
2. The page works without Rive. A host takes no space until it has drawn; replaced art is hidden only after
   `ready` resolves true.
3. Everything is same-origin: runtime, wasm and `.riv`. No CDN, no analytics, no fonts in `.riv` files.
4. Visible words are DOM text. No student name or id goes into a view model or canvas label.
5. Colours come from `rive/tokens.json`. No purple. No vector feathering (the canvas runtime lacks it).

## Add a graphic

1. Make the page version first (HTML/SVG/text) so the meaning exists without Rive.
2. `rive/<id>/contract.json`: `studio: true`, artboard, state machine, purpose, fallback, `usedBy`, and every
   view model property with its type (`number string boolean color enum trigger list viewModel`; a list names its
   `item` view model and `fields`).
3. `rive/<id>/rive.yaml` and `<id>.rml`, written by hand (`rive docs`, `rive schema`; a script that generates
   RML would drop the Editor's ids). Every artboard needs a state machine.
4. Check: `rive rive/<id> --verify`, `rive inspect rive/<id> --summary` (no problems), headless screenshots with
   `--commands`, and look at them.
5. Release: `npm run rive:release -- --only=<id>`. It publishes only changed projects, writes
   `assets/rive/studio/<id>.<hash8>.riv` and the manifest entry, and says when a publish is spent.
   `npm run rive:build` is the offline check and spends nothing.
6. Mount through the bridge: add a module in the tool's `rive/` folder exporting `attach(ctx)`, and list it in
   `studio.js`. The tool dispatches `lp:state` after each render; the bridge destroys instances whose host left
   the page.
7. Gate: add the graphic to `EXPECTED` in `tools/verify-rive-studio.mjs` (and a honesty case if it can show a
   forecast), then `npm run verify:rive-studio`.

To use the bridge on another tool, give that tool its own `studio.js` and import `bridge.js`.

## Runtime package

`@rive-app/canvas` 2.58.0, vendored at `assets/vendor/rive-canvas-2.58.0/` (MIT).

- `canvas-lite` (what older hosts use) has no layout or text support.
- `webgl2` adds vector feathering, which no studio art needs, and brings WebGL context limits; the Students tab
  mounts many small graphics. Its wasm is also larger (872 KB brotli against 791 KB).

Measurements are in [rive-plan.md](rive-plan.md).

## Preferences, reduced motion, semantics

`predictive/rive/prefs.js` merges the device (`prefers-reduced-motion`, `prefers-contrast`) with the Language
Page access profile (`window.lpA11y`) and writes `prefersReducedMotion` and `highContrast` into every instance,
live. Data saver mode means no Rive at all. `?rive=off` and `<html data-rive="off">` switch it off.

Unlike the older adapter, the bridge keeps graphics mounted under reduced motion, so **every file needs a still
path**: a state machine layer keyed on `prefersReducedMotion` that shows end states without travel.

A meaningful graphic gets a generic `label` (role img, semantics enabled where the runtime supports it) and
adjacent DOM text. Decorative graphics get no label and are `aria-hidden`. Interactions always have a real DOM
control; Rive pointer listeners are extra.

## Editor and CLI hand-off

RML in git is the source of truth. To polish a file in the Editor: `rive push` from `rive/<id>/`, edit, then
`rive pull` **before** anyone edits the RML again, review the diff, and release. A push counts against the
monthly CLI allowance, like a publish. The CLI has no command that reports the remaining balance.

## Serving

`_headers` sends `immutable` for the versioned runtime folder and for `assets/rive/studio/` (hashed names).
A new runtime version means a new folder and a new rule. The site sets no `script-src`, so wasm needs no CSP
change.
