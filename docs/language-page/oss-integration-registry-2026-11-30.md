# Open-source integration registry — 2026-11-30

This registry records shipped capabilities and upstream evaluation as of 2026-11-30. All requested upstream targets were shallow-cloned for metadata, README, license-indicator, and selected extension-point inspection. The pinned evidence is in [upstream-source-inventory-2026-11-30.json](upstream-source-inventory-2026-11-30.json). This is not a legal opinion, complete SBOM, transitive-license/security audit, or runtime compatibility certification.

## Existing and implemented integrations

| Upstream / pinned version | License status | Selected component and integration | Feature / existing pages | Runtime, security and attribution notes |
| --- | --- | --- | --- | --- |
| [docx](https://github.com/dolanmiu/docx), npm `docx@9.7.1` (package-lock) | npm metadata: MIT | Existing document builders create editable teacher and student `.docx` exports. | Create resource panel; Activity Studio; lesson and curriculum exports. | Node-side generation is excluded from student routes. No new runtime cost. Retain upstream MIT notice in dependency distribution. |
| [PDF.js](https://github.com/mozilla/pdf.js), vendored `3.11.174` (`assets/vendor/pdfjs-3.11.174*.js`) | Apache-2.0; exact tag `v3.11.174` notice colocated at `assets/vendor/pdfjs-3.11.174.LICENSE`. | Teacher Create import lazily loads the existing self-hosted parser and worker, extracts selectable text in-browser, then sends it into the existing conservative ingestion/review pipeline. | Create → “Use your own file or text”; digital PDFs up to 5 MB, at most 10 pages or 160,000 characters, explicit scanned/textless rejection and truncation review note. | Same-origin only; no upload, OCR, layout reconstruction, image extraction, or answer inference. |
| [Phaser](https://github.com/phaserjs/phaser), vendored `3.80.1` (`games/vendor/phaser/`) | MIT; exact tag `v3.80.1` notice colocated at `games/vendor/phaser/LICENSE.md`. | Existing game runtime for canvas and arcade learning games. | Math games, Learning Labs and curriculum arcade routes. | Loaded on game pages rather than the Language Page shell. Preserve contracts; do not add a second engine. |
| [axe-core](https://github.com/dequelabs/axe-core), npm `axe-core@4.12.1` and `@axe-core/playwright@4.12.1` (package-lock) | npm metadata: MPL-2.0 | Existing automated browser accessibility checks; the new focused PDF flow also runs axe against the teacher dialog. | ACCESS views, resource creation, games and other browser QA suites. | Development dependency only; no production payload or student data leaves the browser. Automated axe checks do not replace human assistive-technology review. |

## Requested projects not added as dependencies

“Not added” means the current platform has an existing native feature or no validated need for another runtime. No upstream repository was copied into production. Before any future adoption, pin a release or commit, inspect the exact license and transitive dependency tree, record all bundled assets/models, and measure the production bundle and device behavior.

| Requested project | Current disposition and reason |
| --- | --- |
| [H5P](https://github.com/h5p) | Architectural reference only. The platform already has authored activity schemas, accessible native renderers, local persistence and assessment feedback. An iframe runtime would split interaction, style and persistence contracts. |
| [h5p-standalone](https://github.com/tunapanda/h5p-standalone) | Not added; it packages H5P rather than solving a gap in the native activity engine. Reconsider only if a concrete content migration justifies its runtime and license obligations. |
| [SurveyJS](https://github.com/surveyjs/survey-library) | Not added. Existing assessment schemas and scoring are integrated with classroom persistence and learning feedback; no separate form engine is needed. |
| [GrapesJS](https://github.com/GrapesJS/grapesjs) | Not added. Teacher authoring uses curated resource workflows and structured content. A general website editor would increase complexity and accessibility burden without a validated workflow gap. |
| [Excalidraw](https://github.com/excalidraw/excalidraw) | Not added in this pass. Existing visual organizers and activity renderers remain native. An editor needs a scoped artifact model, keyboard-accessible alternative, export contract and persistence design first. |
| [PDFMake](https://github.com/bpampuch/pdfmake) | Not added. Existing print/PDF and DOCX generation already cover the documented teacher workflows; another PDF engine would be redundant until a measured export defect requires it. |
| [Transformers.js](https://github.com/huggingface/transformers.js) | Not added. No model, task, browser/device floor or licensed model artifact has been selected. Weight, caching and Chromebook performance are material unresolved constraints. |
| [Kokoro](https://github.com/hexgrad/kokoro) | Not added. Existing narration uses the browser's locally available speech voices. A commercial-use review of code, model weights and voices plus measured download/device costs is required before replacement. |
| [Whisper](https://github.com/openai/whisper) | Not added. The repository is a speech-recognition model implementation, not a ready browser feature. No model-hosting, device-size, consent or retention design is authorized by the current local-only recording contract. |
| [Readium Web](https://github.com/readium/web) | Not added. Existing Reading Room, Book Studio and reader views already provide the needed reading journeys; no EPUB interoperability gap has been established. |
| [foliate-js](https://github.com/johnfactotum/foliate-js) | Not added. It would duplicate current reading and book experiences without a scoped requirement for a second EPUB reader. |
| [inkjs](https://github.com/y-lohse/inkjs) | Not added. Existing scenario and story engines already author branching choices and consequences. A migration or capability gap must be demonstrated before adopting another story runtime. |
| [Phaser](https://github.com/phaserjs/phaser) | Already integrated above; no duplicate package installation. |
| [Motion Canvas](https://github.com/motion-canvas/motion-canvas) | Not added. It is an animation authoring/rendering environment, not a learner-facing runtime need identified in the current platform. Existing CSS/canvas animation has reduced-motion handling. |
| [PhET Interactive Simulations](https://github.com/phetsims) | Reference-only pending a specific simulation and its asset/content license review. The inspected official representative repos `area-builder` and `area-model-algebra` state they are unmaintained and have no root license file; no assets are copied. |
| [Apache ECharts](https://github.com/apache/echarts) | Not added. Existing dashboards and curriculum visualizations use smaller, purpose-built renderers. No charting gap currently warrants the additional runtime. |
| [axe-core](https://github.com/dequelabs/axe-core) | Already integrated above as a development/verification dependency; no production accessibility overlay is added. |

## Implementation matrix

| Capability requested | Existing platform destination | Disposition |
| --- | --- | --- |
| Choice, multi-select, match, sort, order, cloze, number, written response, identify, hotspot, number line, sentence build, error analysis, fill table and plot | Activity Studio question schema, player, validation, persistence and exports | Existing native engine; preserve accessible controls and keyed feedback. |
| Vocabulary, passages, audio/read-aloud, diagrams, animation, tables, organizers | Activity Studio structured content blocks | Existing. Speech uses device/browser voices. |
| Branching scenarios and interactive stories | ACCESS scenarios, Language Reality Story Builder, Reading/Book Studio | Existing engines; full requested content parity across all activities remains unverified. |
| Interactive video checkpoints | Activity Studio schema/player | Implemented in this tranche: timestamped choice checkpoints pause playback, block scrubbing past unanswered cues, retain responses/completion locally, and resume on explicit action. English/Spanish caption track selection, transcript, print and standalone export fallback are included. Focused DOM tests cover simulated media events; actual video decoding and full SCORM conformance remain unverified. |
| PDF text import to teacher authoring | Create panel + conservative ingest/review pipeline | Implemented in this pass with local bounded parsing. |
| Whiteboard, generic page builder, separate survey runtime | Native structured authoring and organizer formats | Deferred: no validated accessible artifact contract justifies duplication. |
| Browser ML, local speech recognition/synthesis models | Existing deterministic tools and browser speech support | Deferred: no model weights, tokenizer/voice terms, device floor, performance or retention design selected. |
| EPUB engine, narrative runtime, alternate PDF generator | Reading Room/Book Studio, branching engines, print and DOCX exports | Deferred pending an evidenced gap. |
| General simulations and charting | Native curriculum simulations, diagrams and purpose-built dashboards | Deferred; inspected PhET representative projects are unmaintained; no content copied. |
| Analytics, privacy, SCORM/offline, route contracts | First-party evidence and existing consent, storage, export/runtime checks | No third-party analytics or new student-data path added. Full regression still required before declaring parity. |

## Upstream inspection evidence and limits

- The user named 19 upstream targets; H5P and PhET were organizations, so official representative repositories were inspected, producing 20 shallow clones. The JSON inventory records resolved repo, branch/ref, inspected commit, observed license, disposition, and suitability notes.
- Scope was repository metadata, README, root license indicators, package metadata, and selected extension points. No upstream packages were installed or executed. Those HEAD SHAs are evidence snapshots, not dependency recommendations; installed pins are tracked separately in the lockfile/vendor assets. License notices for the already-vendored PDF.js and Phaser assets now match the exact versions and sit beside the assets.
- A repository license does not automatically cover plugins, packaged H5P libraries/content, model/tokenizer/voice assets, or commercial product tiers. Those require item-level review. No blanket commercial clearance is claimed.
- Current security advisories, complete transitive SBOM and license obligations, model/voice terms, and end-to-end runtime compatibility remain unreviewed. Exact-version PDF.js and Phaser notices are now beside their distributed assets; commercial redistribution review is still open.

## Integration map and evidence

```text
Teacher page → Create panel → local PDF.js + same-origin worker
                             → extracted text (10-page / 160k-character cap)
                             → existing ingestText classification and review
                             → existing activity builder and teacher preview/export

Student routes ─X→ PDF.js, authoring modules, file contents, third-party network
```

- PDF text stays in browser memory. The feature stores no file or extracted text and sends no request containing PDF bytes or text.
- Existing 5 MB upload limit remains. Only the first 10 pages and at most 160,000 extracted characters are processed; a truncation notice is included in the teacher review list.
- Scanned PDFs are identified as unsupported when they have no selectable text; OCR and image extraction are not included.
- The normal activity ingestion pipeline still flags uncertain structures for teacher review. PDF extraction does not infer or silently repair answer keys.
- Verification added: `tools/create-pdf-upload.test.mjs` (mocked parser, page cap, cleanup, pipeline and textless error) and `tools/create-pdf-upload-e2e.mjs` (real local PDF.js + worker, synthetic digital PDF, mobile viewport, axe).
- Performance impact: no added npm dependency and no PDF.js request until a teacher selects a PDF. Route-only CSS was moved to owning views and shell module cache tokens were shortened with exact-byte verification retained; measured shell budget is 374.8 KB gzip CSS and 28.9 KB gzip HTML (the ratchets are 375.7 and 29.6 KB).

## Remaining audit work

- Complete the full SBOM, transitive license review, model/voice/asset licensing review, dependency security assessment and performance comparison before commercial distribution.
- The exhaustive activity/route inventory, before/after visual set, and end-to-end accessibility, privacy, SCORM and curriculum audits remain open. This focused feature and source inspection are not evidence those are complete.
