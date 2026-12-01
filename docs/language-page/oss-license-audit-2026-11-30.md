# Third-party package and vendored asset audit — 2026-11-30

## Scope and evidence

This is a repository-pinned inventory for planning an open-source release. It records metadata observed in `package-lock.json`, checked-in vendor paths, local notice files, and `upstream-source-inventory-2026-11-30.json` (shallow-clone evidence). Versions below are the locked or filename-indicated versions at this checkout; package license values are npm lock metadata, not legal determinations. A repository/package license does not necessarily cover bundled fonts, models, generated output, transitive packages, or separately licensed features. This audit gives no blanket commercial clearance.

Scope is limited to root direct npm dependencies and runtime assets found under vendor directories or the shared `assets/vendor`. The lockfile has many transitive dependencies not enumerated here. Filename/path discovery is not a complete runtime reachability or shipped-bundle analysis. `docs/LICENSES.md` records certain first-party language content as original; it does not establish the provenance of the third-party files below.

## Direct npm dependencies

Versions and SPDX-like strings are read from each root dependency's `node_modules/<name>` record in `package-lock.json` v3. “Feature destination” names representative repository usage; production vs tooling status can differ by import path.

| Package | Manifest range → locked version | Lock license metadata | Feature destination / observed scope | Notice and follow-up |
| --- | --- | --- | --- | --- |
| `@neondatabase/serverless` | `^1.2.1` → `1.2.1` | MIT | Serverless database access, including Language Page server/API integration | Lock metadata only; confirm shipped server bundle and retain package notice where redistributed. |
| `@resvg/resvg-js` | `^2.6.2` → `2.6.2` | MPL-2.0 | SVG-to-raster generation/tooling | Check native/WASM payload and exact MPL notice/source obligations in the actual distributed form. |
| `docx` | `^9.7.1` → `9.7.1` | MIT | Editable DOCX exports and curriculum/teacher resource generators | Existing registry identifies MIT; npm metadata observed. Confirm bundled distribution notices. |
| `jsdom` | `^30.0.1` → `30.0.1` | MIT | DOM emulation in scripts/tests and server-side tooling | Determine whether excluded from deployment; transitive notices remain unaudited. |
| `pptxgenjs` | `^4.0.1` → `4.0.1` | MIT | Slide generation and resource exports | A matching versioned browser bundle and `assets/vendor/pptxgenjs-4.0.1/LICENSE` are checked in. Reconcile vendor and npm notices on release. |
| `three` | `^0.187.0` → `0.187.0` | MIT | Three-dimensional activities and game tooling | Separate older `0.160.0` copies also exist (see vendor table); inventory all copies before updating/removing. |
| `web-vitals` | `^6.0.1` → `6.0.1` | Apache-2.0 | Web performance measurement | Verify code is not sending telemetry and inspect actual production import/use; package name alone does not establish data behavior. |
| `@axe-core/playwright` (dev) | `^4.11.3` → `4.12.1` | MPL-2.0 | Browser accessibility checks | Development dependency. Confirm test tooling is excluded from public output; retain applicable notices for redistributed tooling. |
| `@biomejs/biome` (dev) | `^2.5.14` → `2.5.14` | MIT OR Apache-2.0 | Formatting/lint checks | Development-only; verify notice obligations if distributing binaries/tooling. |
| `@playwright/test` (dev) | `^1.61.0` → `1.62.1` | Apache-2.0 | Browser tests | Development-only; browser binaries are separately licensed/distributed. |
| `ajv` (dev) | `^8.20.0` → `8.20.0` | MIT | Schema validation and build/test tooling | Confirm whether any deployment path includes it; transitive closure not inventoried. |
| `minisearch` (dev) | `^7.1.2` → `7.2.0` | MIT | Search indexing/tooling; a separate vendored browser build is present | Reconcile package and vendor versions/notices; runtime copy is `7.1.2`, not the lock version. |
| `typescript` (dev) | `^7.0.2` → `7.0.2` | Apache-2.0 | Type checking/build tooling | Development-only; check distribution only if compiler/tool package is redistributed. |
| `vite` (dev) | `^8.3.5` → `8.3.5` | MIT | Site build/dev server | Development-only; generated output and bundled plugin dependencies need separate SBOM. |
| `vitest` (dev) | `^4.1.12` → `4.1.12` | MIT | Test runner | Development-only; verify excluded from deployed bundles. |

`package.json` also overrides `image-size` to `^2.0.3`; it is transitive, not a root direct dependency. This audit does not resolve all transitive license declarations or package-level embedded assets.

## Checked-in vendored runtime assets

Observed versions come from filenames, directory names, or embedded package headers where readily apparent. A missing notice means no colocated notice was found in the enumerated vendor tree, not proof that upstream provides none. Several legacy paths have no obvious version in the filename and require provenance recovery.

| Asset / observed version | License / notice evidence found in this checkout | Feature destination and scope | Status / uncertainty |
| --- | --- | --- | --- |
| PDF.js `3.11.174` (`assets/vendor/pdfjs-3.11.174*.js`) | Apache-2.0; version-specific `assets/vendor/pdfjs-3.11.174.LICENSE` | Teacher Create PDF text import; parser and worker are loaded locally on demand | Notice colocated. Registry pins upstream tag `v3.11.174`; verify notice completeness and exact distributed files. |
| Phaser `3.80.1` (`games/vendor/phaser/`) | MIT; `games/vendor/phaser/LICENSE.md` | Learning games and arcade runtime | Notice colocated. Registry pins `v3.80.1`; confirm all Phaser plugins/assets included are covered. |
| PptxGenJS `4.0.1` (`assets/vendor/pptxgenjs-4.0.1/`) | MIT; colocated `LICENSE` | Browser slide export | Notice colocated; compare bundle against npm package and included dependencies. |
| KaTeX `0.16.8` including JS, CSS, auto-render and fonts | License notice not found in this vendor folder | Mathematical notation in authored pages/activities | Recover upstream package notice and verify font files and any embedded fonts separately. |
| GSAP `3.12.5`, `3.12.2` | No colocated notice found | Motion/animation in activity/game pages | Two versions present; identify exact upstream distribution, commercial terms/feature tier, usage, and attribution/notice requirements. |
| Three.js `0.160.0` (`assets/vendor/three-0.160.0`, including OrbitControls and RoomEnvironment) | No colocated notice found | Legacy 3D/activity pages | MIT is commonly associated with Three.js, but exact notice is not evidenced here; recover exact upstream license and addon notices. |
| Three.js unversioned copy (`futures/xr-math/vendor`) | No colocated notice found | Experimental XR math | Version and provenance uncertain. |
| Three.js unversioned copy plus addons (`games/engine3d/vendor/three`) | No colocated notice found | 3D games; postprocessing, shaders, geometry and environment | Version/provenance uncertain; addon license/attribution and copied shader notices need inspection. |
| jsPDF `2.5.1` (`assets/vendor/jspdf-2.5.1.umd.min.js`) | No colocated notice found | PDF export in browser | Recover version-specific license and bundled dependency/asset notices; verify actual routes using it. |
| Tone.js `14.8.49` | No colocated notice found | Browser audio/music | Recover exact upstream notice and inspect whether bundled samples/assets exist. |
| MiniSearch `7.1.2` (`assets/vendor/minisearch-7.1.2.min.js`) | No colocated notice found | Client-side search/index features | Runtime copy differs from locked `7.2.0`; confirm whether this duplicate is still used. |
| es-module-shims `1.10.0` | No colocated notice found | Import-map compatibility/runtime bootstrapping | Recover exact upstream notice/version and determine browser coverage need. |
| canvas-confetti `1.6.0` | No colocated notice found | Celebration effects in activities | Recover exact upstream notice; review reduced-motion handling at call sites. |
| XLSX/SheetJS unversioned (`math/statistics/data-studio/vendor/xlsx.full.min.js`, `teacher-tools/forecast-engine/vendor/xlsx.full.min.js`) | No colocated notice found | Spreadsheet import/export in data and forecast tools | Version and distribution terms are unresolved; identify whether community or commercial edition and recover exact license. |
| Chart.js unversioned (`math/statistics/data-studio/vendor/chart.umd.min.js`) | No colocated notice found | Statistics/data-studio charts | Recover version and exact upstream notice. |
| JSZip unversioned (`card-builder/vendor/jszip.min.js`, lesson-plan generator vendor copy) | No colocated notice found | ZIP packaging of authored/downloadable resources | Recover exact versions/notices; investigate bundled copies/dependencies. |
| PDF.js unversioned ESM copy (`teacher-tools/lesson-plan-generator/vendor/pdf.min.mjs`, `pdf.worker.min.mjs`) | No colocated notice found in that vendor directory | Lesson-plan generator PDF reading/text extraction | Separate from versioned `assets/vendor` copy; determine version/source and add matched notice evidence. |
| Tesseract.js and OCR payloads (unversioned worker/core JS, two WASM JS wrappers, `eng.traineddata.gz`) | No colocated notice/model/data attribution found | Lesson-plan generator OCR | Runtime code, WASM/core build and English trained data can have distinct provenance/terms. Pin each, inspect model/data terms, and document language-data source. |
| DOCX UMD browser bundle (`teacher-tools/lesson-plan-generator/vendor/docx.umd.js`) | No colocated notice found | Lesson-plan generator DOCX export | Compare against root `docx@9.7.1`; identify embedded version and license. |
| QR code bundle (`lp/assets/vendor/qrcode.js`) | No colocated notice found | Lesson-plan/LP QR generation | Distinguish from repository-authored `shared/qr/qr-code.mjs` listed as original in `docs/LICENSES.md`; determine vendor provenance/version. |


Other vendor folders contain copied Three.js assets; no `LICENSE`/`NOTICE` file was visible in the recursive vendor path listing. Generated content, source maps, web fonts outside these folders, and assets imported from CDN or copied into individual pages may fall outside this bounded inventory.

## Upstream-source inventory interpretation

`upstream-source-inventory-2026-11-30.json` records shallow-clone HEAD commit snapshots and README/root-license/package metadata, not installed dependencies. Its own limitations say the sources were not executed and API/runtime compatibility was not fully tested. The registry reports existing-capability/candidate/defer dispositions for H5P, standalone H5P, SurveyJS, GrapesJS, Excalidraw, docx, pdfmake, PDF.js, Transformers.js, Kokoro, Whisper, Readium, foliate-js, inkjs, Phaser, Motion Canvas, PhET representatives, Apache ECharts and axe-core. Treat those observations as research leads only: the relevant commit/ref and the source’s own caveats remain in the JSON and registry. In particular, upstream repo licenses do not settle content-type/plugin, model/weight/tokenizer/voice, font, simulation-content or commercial-tier terms.

No additional candidate from that source inventory is an installed dependency solely because it was inspected. The locally present PDF.js and Phaser version pins and notices are separately recorded above.

## Open-source release follow-up

1. Generate a complete build-aware SBOM (direct and transitive production/dev packages, lock integrity, copied bundles, native/WASM binaries, fonts, generated assets and source maps). Compare it with the actual deployed artifact and route reachability; include duplicate/outdated vendor copies.
2. Run a license and notice scan over the lockfile and built output. Recover exact source/version/commit for every unversioned vendor file, bundle, addon, font and data file. Add or link required copyright, license, NOTICE and source-offer materials before redistribution; review MPL-covered modifications and all embedded dependency notices with counsel as appropriate.
3. Perform security review against current advisories for locked packages and vendored code, plus maintenance/EOL review. Record scanner/date, affected runtime exposure, remediation and exceptions; no vulnerability scan was performed for this inventory.
4. For ML/OCR/speech or other model/data assets, audit the exact model card, weights, tokenizer, training/data and voice terms, attribution, redistribution and commercial-use terms independently of runtime-code licenses. Review privacy, download, caching, egress, consent, retention and device-performance behavior.
5. Audit third-party content and content-like assets: H5P libraries, PhET simulations, sample media, diagrams, translations and curriculum source material. Record provenance and license per asset; upstream project licensing alone is insufficient.
6. Check required attribution in the UI/docs and bundled notices, then run release build, route/bundle coverage, offline/service-worker, accessibility, privacy/egress and performance checks. Confirm dev-only packages do not leak into production. These checks were not part of this metadata inventory.

## Verification boundary

This document was built from repository files and path enumeration only. It does not certify legal compliance, license compatibility, security, commercial use, complete attribution, bundle inclusion/exclusion, or the absence of remote requests. A qualified review should resolve the identified uncertainties before a public/commercial redistribution decision.
