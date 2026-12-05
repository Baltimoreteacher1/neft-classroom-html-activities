# Integration: Snap a Page (teacher tool)

Route `/access-practice-lab/snap-a-page` (view `snap-a-page`). Already added by this branch, append-only: `VIEW_LOADERS` entry and a `parseRoute` line in `src/main.js`, a `teach`-section entry in `src/sitemap.js` (id `snap-a-page`, icon `reading`, for teachers), `snap-a-page` in `src/download/mount.js` NOT_PAGES, flag `snap_a_page` in `shared/flags/registry.js` (and in the `READ_ONLY_ON` list of `tools/flags-service.test.mjs`), data-map flow `dev-snap-a-page` (`data/data-map.json`, page regenerated), perf ratchet `shellHtmlGzipKB` 29.4 to 29.5, scripts `test:snap-a-page` and `e2e:snap-a-page`, one `scripts/qa-run.mjs` COVERAGE row. Ran `build-offline-pack-manifests` and `sync-access-shell`; rerun both after merging.

For the lead (shared files this branch did not touch):
- Teacher Hub "Go straight to": label EN "Snap a page", ES "Foto de una página"; href `/access-practice-lab/snap-a-page`; text EN "Photograph a page and get editable text, a level check, key words and a simpler version, all on this device." ES "Fotografíe una página y obtenga texto editable, una revisión del nivel, palabras clave y una versión más sencilla, todo en este dispositivo."; icon `reading`; place beside Lesson Builder. The ES text is draft pending native review.
- Site guide (`tools/lp/site/guide.mjs`) and sitemap.xml: add the route only if the lab route list there is not generated from `src/sitemap.js`.
- `sw.js` precache: nothing needed. The OCR files load on demand from `/teacher-tools/lesson-plan-generator/vendor/tesseract/` (D-snap-04). Do not add them.
- Host note (D-snap-01): the OCR files are served on thelanguagepage.com and 401 on eduwonderlab.com without a teacher sign-in. Do not move the route to a host that does not serve that folder.
