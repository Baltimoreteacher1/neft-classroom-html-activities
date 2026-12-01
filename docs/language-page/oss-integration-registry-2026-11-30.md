# Open-source integration registry — 2026-11-30

This registry records shipped capabilities and upstream evaluation as of 2026-11-30. All requested upstream targets were shallow-cloned for metadata, README, license-indicator, and selected extension-point inspection. The pinned evidence is in [upstream-source-inventory-2026-11-30.json](upstream-source-inventory-2026-11-30.json). This is not a legal opinion, complete SBOM, transitive-license/security audit, or runtime compatibility certification.

## Existing and implemented integrations

| Upstream / pinned version | License status | Selected component and integration | Feature / existing pages | Runtime, security and attribution notes |
| --- | --- | --- | --- | --- |
| [docx](https://github.com/dolanmiu/docx), npm `docx@9.7.1` (package-lock) | npm metadata: MIT | Existing document builders create editable teacher and student `.docx` exports. | Create resource panel; Activity Studio; lesson and curriculum exports. | Node-side generation is excluded from student routes. No new runtime cost. Retain upstream MIT notice in dependency distribution. |
| [PDF.js](https://github.com/mozilla/pdf.js), vendored `3.11.174` (`assets/vendor/pdfjs-3.11.174*.js`) | Apache-2.0; exact tag `v3.11.174` notice colocated at `assets/vendor/pdfjs-3.11.174.LICENSE`. | Teacher Create import lazily loads the existing self-hosted parser and worker, extracts selectable text in-browser, then sends it into the existing conservative ingestion/review pipeline. | Create → “Use your own file or text”; digital PDFs up to 5 MB, at most 10 pages or 160,000 characters, explicit scanned/textless rejection and truncation review note. | Same-origin only; no upload, OCR, layout reconstruction, image extraction, or answer inference. |
| [Transformers.js](https://github.com/huggingface/transformers.js), npm `@huggingface/transformers@4.3.2` | Apache-2.0 runtime; exact notice at `access-practice-lab/src/whisper/licenses/TRANSFORMERS-APACHE-2.0.txt`. The model artifact has an unresolved license metadata discrepancy; see its notice. | Optional Whisper Tiny ONNX speech-to-text worker for learner-reviewed ACCESS speaking rehearsal. | ACCESS Voice Retell, rehearsal review after a recorded take. | Explicit opt-in; about 60 MB first use; immutable model snapshot; model/runtime GETs only; audio/transcript remain in memory; editable output stays unscored. English and Spanish Chromium inference were exercised, but transcript quality is limited and Spanish accuracy is not certified. |
| [Phaser](https://github.com/phaserjs/phaser), vendored `3.80.1` (`games/vendor/phaser/`) | MIT; exact tag `v3.80.1` notice colocated at `games/vendor/phaser/LICENSE.md`. | Existing game runtime for canvas and arcade learning games. | Math games, Learning Labs and curriculum arcade routes. | Loaded on game pages rather than the Language Page shell. Preserve contracts; do not add a second engine. |
| [InkJS](https://github.com/y-lohse/inkjs), browser UMD from npm `inkjs@2.4.0`, upstream commit `fdc440a2c5a69c1fdb1e7d9765490a06d4cd092b` | MIT; exact upstream `LICENSE.md` copied to `language-adventures/mystery-club/vendor/INKJS-LICENSE.md`; provenance in the colocated README. | A locally compiled Ink story powers one evidence-based branching conversation in the existing Mystery Club reader. The learner can take two inquiry routes, must revise an unsupported claim, then writes an explanation with criteria. | `/language-adventures/mystery-club/`, Lantern case 3, scene 5. | `tools/language-adventures-ink.e2e.mjs` (18 checks, including resume, retry, offline fallback, axe and no external requests). Runtime and story JSON load from the same origin only when the scene opens. |
| [axe-core](https://github.com/dequelabs/axe-core), npm `axe-core@4.12.1` and `@axe-core/playwright@4.12.1` (package-lock) | npm metadata: MPL-2.0 | Existing automated browser accessibility checks; the new focused PDF flow also runs axe against the teacher dialog. | ACCESS views, resource creation, games and other browser QA suites. | Development dependency only; no production payload or student data leaves the browser. Automated axe checks do not replace human assistive-technology review. |

## Requested projects not integrated in this release

Rows below were evaluated but not integrated in this release because existing capabilities cover the scoped work or a validated gap is still missing. InkJS is selectively integrated above as a local browser bundle. Before broader adoption, pin a release or commit, inspect the exact license and transitive dependency tree, record bundled assets/models, and measure production bundle and device behavior.

| Requested project | Current disposition and reason |
| --- | --- |
| [H5P](https://github.com/h5p) | Architectural reference only. The platform already has authored activity schemas, accessible native renderers, local persistence and assessment feedback. An iframe runtime would split interaction, style and persistence contracts. |
| [h5p-standalone](https://github.com/tunapanda/h5p-standalone) | Not added; it packages H5P rather than solving a gap in the native activity engine. Reconsider only if a concrete content migration justifies its runtime and license obligations. |
| [SurveyJS](https://github.com/surveyjs/survey-library) | Not added. Existing assessment schemas and scoring are integrated with classroom persistence and learning feedback; no separate form engine is needed. |
| [GrapesJS](https://github.com/GrapesJS/grapesjs) | Not added. Teacher authoring uses curated resource workflows and structured content. A general website editor would increase complexity and accessibility burden without a validated workflow gap. |
| [Excalidraw](https://github.com/excalidraw/excalidraw) | `@excalidraw/excalidraw@0.18.1` was evaluated and rejected: exact candidate `npm audit` reported 12 advisories. See [upstream issue #12640](https://github.com/excalidraw/excalidraw/issues/12640). Existing native organizer/diagram tools remain; revisit after a verified fixed version passes audit and route-specific privacy/accessibility review. |
| [PDFMake](https://github.com/bpampuch/pdfmake) | Integrated selectively as exact `pdfmake@0.3.15` (MIT): Activity Studio's teacher share dialog offers lazy, same-origin PDF-byte downloads for student worksheets and checks. Student-only validated render model excludes keys/teacher notes; HTML, print and DOCX remain. Exact npm audit: 0 findings. The dedicated Vite build emits 309.56kB gzip engine + 468.59kB gzip Roboto VFS, both loaded only after teacher action. Roboto fonts are SIL OFL 1.1; see colocated notices. |
| [Transformers.js](https://github.com/huggingface/transformers.js) | Integrated narrowly above for explicit local ACCESS speaking rehearsal; broader model use is not approved by this integration. The exact model-card license discrepancy and classroom device coverage remain open. |
| [Kokoro](https://github.com/hexgrad/kokoro) | Not added. Existing narration uses the browser's locally available speech voices. A commercial-use review of code, model weights and voices plus measured download/device costs is required before replacement. |
| [Whisper](https://github.com/openai/whisper) | Integrated as ONNX conversion `onnx-community/whisper-tiny` at immutable commit `ff4177021cc41f7db950912b73ea4fdf7d01d8e7`, only for explicit learner opt-in during rehearsal review. The conversion repo has no license file/field at this revision; base-model Apache-2.0 and OpenAI source-repo MIT indicators conflict, so redistribution status needs review. |
| [Readium Web](https://github.com/readium/web) | Not added. Existing Reading Room, Book Studio and reader views already provide the needed reading journeys; no EPUB interoperability gap has been established. |
| [foliate-js](https://github.com/johnfactotum/foliate-js) | Not added. It would duplicate current reading and book experiences without a scoped requirement for a second EPUB reader. |
| [Phaser](https://github.com/phaserjs/phaser) | Already integrated above; no duplicate package installation. |
| [Motion Canvas](https://github.com/motion-canvas/motion-canvas) | Not added. It is an animation authoring/rendering environment, not a learner-facing runtime need identified in the current platform. Existing CSS/canvas animation has reduced-motion handling. |
| [PhET Interactive Simulations](https://github.com/phetsims) | Reference-only pending a specific simulation and its asset/content license review. The inspected official representative repos `area-builder` and `area-model-algebra` state they are unmaintained and have no root license file; no assets are copied. |
| [Apache ECharts](https://github.com/apache/echarts) | Not added: Math Data Studio already has a single Chart.js 4.4.1 runtime powering ten charts. ECharts would duplicate that capability. Instead, the existing Chart.js config now produces an accessible, keyboard-openable semantic data table for each chart, with Spanish structural labels when the document language is Spanish. Verified by `tools/data-studio-chart-accessibility.test.mjs` and `tools/data-studio-chart-accessibility.browser.test.mjs`; see the colocated Chart.js MIT notice. This addresses the concrete gap without adding another renderer. |
| [axe-core](https://github.com/dequelabs/axe-core) | Already integrated above as a development/verification dependency; no production accessibility overlay is added. |

## Implementation matrix

| Capability requested | Existing platform destination | Disposition |
| --- | --- | --- |
| Choice, multi-select, match, sort, order, cloze, number, written response, identify, hotspot, number line, sentence build, error analysis, fill table and plot | Activity Studio question schema, player, validation, persistence and exports | Existing native engine; preserve accessible controls and keyed feedback. |
| Vocabulary, passages, audio/read-aloud, diagrams, animation, tables, organizers | Activity Studio structured content blocks | Existing. Speech uses device/browser voices; optional reviewed ACCESS Voice Retell practice now has a local Whisper fallback. |
| Branching scenarios and interactive stories | ACCESS scenarios, Language Reality Story Builder, Reading/Book Studio | Existing engines; full requested content parity across all activities remains unverified. |
| Interactive video checkpoints | Activity Studio schema/player | Implemented in this tranche: timestamped choice checkpoints pause playback, block scrubbing past unanswered cues, retain responses/completion locally, and resume on explicit action. English/Spanish caption track selection, transcript, print and standalone export fallback are included. Focused DOM tests cover simulated media events; actual video decoding and full SCORM conformance remain unverified. |
| PDF text import to teacher authoring | Create panel + conservative ingest/review pipeline | Implemented in this pass with local bounded parsing. |
| Whiteboard, generic page builder, separate survey runtime | Native structured authoring and organizer formats | Deferred: no validated accessible artifact contract justifies duplication. |
| Browser ML and local speech recognition | Existing browser SpeechRecognition + explicit local Whisper Tiny fallback for ACCESS rehearsal | The fallback is lazy, review-only, same-origin WASM, model-version pinned and unscored. Production Chromium smoke passes; ~59 MB first use and noisy Spanish output are limitations; model rights and representative Chromebook coverage remain open. |
| EPUB engine, narrative runtime, alternate PDF generator | Reading Room/Book Studio, branching engines, print and DOCX exports | Deferred pending an evidenced gap. |
| General simulations and charting | Native curriculum simulations, diagrams and purpose-built dashboards | Deferred; inspected PhET representative projects are unmaintained; no content copied. |
| Analytics, privacy, SCORM/offline, route contracts | First-party evidence and existing consent, storage, export/runtime checks | No third-party analytics or audio/transcript upload path added. The learner-triggered model GET goes to the pinned Hugging Face snapshot; route egress and storage checks passed for the focused Whisper flow. Full regression still required before declaring parity. |

## Upstream inspection evidence and limits

- The user named 19 upstream targets; H5P and PhET were organizations, so official representative repositories were inspected, producing 20 shallow clones. The JSON inventory records resolved repo, branch/ref, inspected commit, observed license, disposition, and suitability notes.
- On 2026-12-01, all 20 resolved repositories were re-cloned with `--depth=1 --filter=blob:none --no-checkout` into the isolated sibling `upstream-reference/` workspace, outside the production repository. Each clone HEAD matched the prior inventory commit; root tree, README entry point, package metadata when present, and root license-file location were inspected. See [the clone audit](upstream-clone-audit-2026-12-01.md). The local `clone-manifest.json` retains exact paths and clone timestamps.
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

ACCESS rehearsal review → learner opt-in → same-origin lazy worker + ONNX WASM
                       → pinned Whisper model/config GETs from Hugging Face
                       → editable unscored draft (audio and transcript stay in memory)
```

- PDF text stays in browser memory. The feature stores no file or extracted text and sends no request containing PDF bytes or text.
- Whisper model/runtime downloads begin only after the learner selects the clearly labeled local transcription action. Only model/configuration GETs leave for the pinned Hugging Face snapshot; audio and transcript stay in browser memory and are not saved, submitted, or scored.
- Existing 5 MB upload limit remains. Only the first 10 pages and at most 160,000 extracted characters are processed; a truncation notice is included in the teacher review list.
- Scanned PDFs are identified as unsupported when they have no selectable text; OCR and image extraction are not included.
- The normal activity ingestion pipeline still flags uncertain structures for teacher review. PDF extraction does not infer or silently repair answer keys.
- Verification added: `tools/create-pdf-upload.test.mjs` (mocked parser, page cap, cleanup, pipeline and textless error) and `tools/create-pdf-upload-e2e.mjs` (real local PDF.js + worker, synthetic digital PDF, mobile viewport, axe).
- Performance impact: no added npm dependency and no PDF.js request until a teacher selects a PDF. Route-only CSS was moved to owning views and shell module cache tokens were shortened with exact-byte verification retained; measured shell budget is 374.8 KB gzip CSS and 28.9 KB gzip HTML (the ratchets are 375.7 and 29.6 KB).

## Remaining audit work

- Complete the full SBOM, transitive license review, model/voice/asset licensing review, dependency security assessment and performance comparison before commercial distribution.
- The exhaustive activity/route inventory, before/after visual set, and end-to-end accessibility, privacy, SCORM and curriculum audits remain open. This focused feature and source inspection are not evidence those are complete.
