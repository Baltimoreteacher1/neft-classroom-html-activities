# ACCESS Practice Lab JavaScript bundle (dist only)

Status: live, `defaultMode: "bundle"` (`data/language-page-js-bundle.json`). Since 2026-12-15 the loose source modules the
bundle contains are pruned from dist; see "Pruned source modules and rollback". The numbers in Results predate that.

## Why

A first visit to an activity deep link loaded about 180 JS modules (617 KB gzip) as a request waterfall. Bytes dominate
over request count on the throttled profile, so the fix is fewer, smaller, minified files that arrive without a
waterfall, not more preloads.

## Bundler

`rolldown` (Vite 8's bundler, already in `node_modules` and already used by `tools/bundle-dist-modules.mjs`). esbuild is
not a direct dependency of this repo. rolldown gives tree shaking, minification (oxc), and manual chunk groups.
Source modules, tests and the import map workflow are untouched; this runs after `bundle-access-styles.mjs` and
changes `dist/` only.

## Entry points and chunks

One entry, `src/main.js`. Every route view is a literal `import()` in `VIEW_LOADERS` (and ~400 more literal dynamic
imports across the app); rolldown makes each a chunk, discovered by the module graph, not hand-listed. Three
template-literal imports (`./specs/${id}.js`, `../content/journey/${id}.js`, `${BASE}/src/games/${name}.js`) are
expanded to static maps by the build plugin. Any other computed `import()` fails the build; the two that load vendored
runtimes by absolute URL are an explicit allowlist (`RUNTIME_URL_IMPORTS`).

Chunk layout (`tools/lib/access-js-chunks.mjs`):

- `boot`: everything in `main.js`'s static closure, one chunk, so the first paint of any route is entry + boot.
- `route-activity` and `common-activity`: modules only the activity view uses, and modules it shares with other routes.
  The default layout split an activity page into ~35 fragments, one per set of routes sharing each module; this
  collapses it to 2 requests at the cost of other routes loading `common-activity` whole when they share any of it
  (measured in the plan below).
- everything else: rolldown's default split, one chunk per route plus shared fragments.

Module identity: rolldown puts every module in exactly one chunk; `tools/access-js-bundle.test.mjs` asserts no module
appears twice. `import.meta.url` (one use, `mls/manips-b.js`) is rewritten to the module's source URL.

## Chunk names and the stale-cache trap

Chunk file name = `<name>.<first 12 hex of SHA-256 of the final minified bytes>.js`, so the Pages Function and the worker
can verify a chunk by name exactly as they verify `?v=` today.

Hashing needs an acyclic graph: static imports between chunks are checked acyclic and hashed in dependency order.
Dynamic imports (views link to each other, so these do form cycles) carry no file name. They compile to
`import(self.__lpc["key"])`, and the table `self.__lpc` (key to `/access-practice-lab/js/<name>`) is the first statement
of the entry chunk, which is hashed last. The build fails if a boot chunk calls `import()` while it is evaluated
(before the table exists). A visitor therefore gets the old entry with the old table and old chunks, or the new entry
with the new table and new chunks. The old chunk URLs for a tab opened before a deploy come from the worker's kept
previous cache (test: `access-js-bundle-e2e.mjs`, section 4).

## The four existing systems

1. `tools/sync-access-shell.mjs` (per-module `?v=` import map, early preload script, `sw.js` lists): unchanged, still
   runs first and still describes the source modules. The bundle step reads its output.
2. Pages Function `functions/access-practice-lab/[[path]].js`: now also treats `/access-practice-lab/js/<name>.<hex12>.js`
   as immutable when the bytes match the hash in the name, `no-store` otherwise (same rule, new place for the hash).
   `tools/access-sw.test.mjs` pins it.
3. Offline unit packs: `src/offline/manifest-g*.js` stay source (and stay the committed, tested manifests). The bundle
   step writes `dist/.../js/manifest-g*.js` whose `code` rows name chunks (url, bytes, hash); the bundled
   `pack-client.js` imports that file instead (stable URL, network-first in the worker). `sw-unit-packs.js` accepts
   `js/<name>.<hex12>.js` code rows. `tools/offline-unit-packs-e2e.mjs` runs against the bundled fixture
   (`ACCESS_E2E_DIST`).
4. `sw.js`: with the bundle default the entry + boot + home-route chunks join `PRECACHE_CORE`, every other chunk joins
   `PRECACHE_MORE` in the slot the source modules had, the replaced source modules leave both lists, and
   `BUILD_HASH` is recomputed from the final shell and critical list so the worker file always changes with the bundle.
   `route()` treats a hashed chunk name as immutable.

## Pruned source modules and rollback (2026-12-15)

Cloudflare Pages refuses more than 20,000 files and the lab's ~2,000 loose modules were the largest single lever, so
the build now deletes a source module from `dist/access-practice-lab/src/` when it is inside the chunks and nothing
outside the bundle loads it at its own URL (`tools/lib/access-js-prune.mjs`, run by `tools/bundle-access-js.mjs`).
Kept: every `src/` file the bundle never imports (workers, page entries), every `/access-practice-lab/src/...js` path
named by a text file in `dist/` (html, js, mjs, json, css, webmanifest, `_headers`, `_redirects`) or by `functions/`,
every relative import from a non-bundled script, every module a bundled module spells as a URL string, and everything
those import. A computed `import()` in a kept file or an outside file that names the lab fails the build.
`node tools/bundle-access-js.mjs --check` fails if the worker lists, the offline manifests or any kept module name a
file that is not in `dist`.

- `?src=1`, `?bundle=1`, `sessionStorage.lpJs` and `src-importmap.json` are gone; the shell loads the entry chunk.
- Rollback is build-time only: `ACCESS_JS_BUNDLE=off` for one build, or `defaultMode: "src"` in
  `data/language-page-js-bundle.json` (own commit). Either skips the bundle and prune steps, so the source shell, import
  map and every source file ship as before.
- `ACCESS_E2E_BUILT_DIST=<dist>` makes `tools/lib/access-serve.mjs` serve only the built tree (no repository fallback);
  `node tools/access-dist-crawl.mjs` uses it to load every route view with the worker registered and fails on any
  404 or console error under `/access-practice-lab/`.

## Checks

- `tools/bundle-access-js.mjs --check` and the same checks after every build (`tools/lib/access-js-check.mjs`): every
  name matches its bytes, every static import and table entry resolves, every chunk is reachable, the shell and worker
  agree with the chunk list, pack manifest rows have the right size and hash.
- `tools/access-js-bundle.test.mjs`: builds a fixture dist and asserts the above, plus negative controls (tampered,
  deleted chunk, missing worker entry, computed `import()`), determinism and idempotence.
- `tools/access-js-bundle-e2e.mjs`: real browser: first visit, `?lang=es`, `?src=1` ignored, warm then offline
  reload, old worker to new worker update with no stale mix, an old tab loading an unfetched chunk after the deploy,
  offline unit packs.

## Build order

`npm run build` runs `node tools/bundle-access-js.mjs` right after `bundle-access-styles.mjs` and before
`bundle-dist-modules.mjs`. It must come before that step: `bundle-dist-modules` replaces `math/fluency-lab/*.js` with its
own bundles, and the lab imports those modules by relative path. Bundled first, the lab chunks hold the original
modules, and the files stay in `dist` for the fluency pages exactly as before.

## Results (2026-12-02, throttled 1.6 Mbps / 150 ms / 4x CPU, fresh context, worker blocked, 3 runs, medians)

Same real `dist` (`vite build` plus the build's bundling steps), served with gzip. BEFORE = `defaultMode: "src"`,
AFTER = `defaultMode: "bundle"`.

| Measure | Before | After | Criterion |
| --- | --- | --- | --- |
| Activity deep link, time to content | 8,663 ms | 6,043 ms | <= 4,500 ms: NOT MET |
| JS requests before content | 153 | 12 | <= 20: met |
| JS gzip before content | 617 KB | 383 KB | <= 300 KB: NOT MET |
| Home first visit LCP | 1,568 ms | 1,484 ms | <= 2,200 ms: met |
| Shell HTML (dist) | 204 KB raw, 29 KB gzip | 10.5 KB raw, 3.6 KB gzip | n/a |
| Requests for the activity page | 191 | 39 | n/a |

The unthrottled origin/main surrogate tree used earlier (no real `/lp/assets` or `/shared`) measured 9.8 s and 718 KB JS
for the same URL; the table uses the real tree for both sides.

Why time to content stays above 4.5 s: before content the page still downloads 311 KB of CSS (the full lab stylesheet
blocks every route except an untouched home), 180 KB of content JSON and 74 KB of fonts, 565 KB that alone takes about
2.8 s at 1.6 Mbps before any script. The criterion needs a CSS and content change too, which this step does not touch.
JS is at 383 KB gzip: the `boot` chunk (the entry's static closure, 546 KB raw, 188 KB gzip) is the largest part, and
trimming it means lazy-loading modules `main.js` imports statically (sitemap, platform data, journey state,
evidence-notebook), a source change per module.

One source change was made because the bundle made it visible: `views/room.js` imported `tierFor` from `views/home.js`,
which pulled the whole home view into every route that imports `activityHref` from `room.js` (about 70 KB gzip on the
activity page). `tierFor` now lives in `util.js` (re-exported by `home-panels.js`, so `home.js` still exports it).

## What is not bundled, and why

- Source modules stay in `dist` (rollback, and other pages import them by URL: Family Tour host, arcade, prototypes).
- `src/offline/manifest-g*.js`: rewritten as `js/manifest-g*.js` (see above), not bundled.
- `import()` of vendored runtimes by absolute URL (`studio-video-mount.js`, `platform/vendor-loader.js`): left as written.
- `/access-family-tour/stops.js` (absolute dynamic import) and all other absolute-URL imports stay external.
- Classic scripts in the shell (`a11y-profile.js`, `save-resume-engine.js`, `nt-chrome.js`, `native-app.js`): unchanged.
- Stylesheets: unchanged (`bundle-access-styles.mjs` already handles them).

## Risks

- A change to a widely shared module renames every chunk that statically imports it (the file name hashes the
  imports), so a returning visitor re-downloads more than with per-module `?v=` tokens. In the update test one shared
  module and the entry changed 192 of 658 cached files.
- Two chunk layouts are a measured trade, not free: routes that share modules with the activity view load
  `common-activity` (102 KB gzip) whole.
- `dist` gains about 550 files (the 20,000-file Pages limit: `validate:dist-file-budget` after a full build).
- The worker warms every chunk (about 5.8 MB gzip), as it warmed every source module before.
