# The Language Page — Open-Source Platform Advancement Report (2026-12-01)

This report documents the end-to-end integration of open-source educational technologies into The Language Page (`https://thelanguagepage.com`) on branch `feat/lp-oss-platform-20261201`, building directly on the 2026-11-30 baseline (`d18a613656`).

## 1. Implementation Matrix

| Repository | Technology Used | Feature Built | Existing Pages Enhanced | Verification | Remaining Limitations |
| --- | --- | --- | --- | --- | --- |
| `apache/echarts` | Apache ECharts `6.1.0` (Apache-2.0, lazy same-origin) | Accessible visualization engine (`mountAccessibleChart`) with zero-purple palette, `prefers-reduced-motion`, synchronized HTML `<table>` toggle, and 1-click differentiated resource action | `/access-teacher/predictive/` (Glance + Growth trajectory panels), `/access-practice-lab/family/progress` (bilingual EN/ES progress chart) | Unit tests (`tools/oss-analytics-bcpss.test.mjs`, 32/32 suite); real-browser Playwright + axe-core (`tools/oss-platform-e2e.mjs`, 0 serious/critical violations); screenshots `03` & `04` | Predictive models remain local deterministic models (no fabricated WIDA scores); broader multi-district validation dataset not yet integrated |
| `y-lohse/inkjs` | InkJS `2.4.0` (MIT, lazy same-origin `ink-full.mjs`) | Interactive branching storytelling & dialogue engine (`createInkStoryRunner`) with 2 original grade-banded Ink stories (*Science Fair Soil Mystery*, *Baltimore Harbor Water Quality Investigation*), vocab chips, Spanish glosses, Reading Focus Mode, sentence read-aloud, Save/Resume, and `branching` block in `lp-activity/1` | `/access-practice-lab/scenarios` (hub + branching story studio), `/access-practice-lab/activity-studio` (`lp-activity/1` schema) | Unit tests (`tools/oss-reading-audio-game.test.mjs`, 8/8; `tools/access-scenarios.test.mjs`, 9/9); real-browser Playwright + axe-core (`tools/oss-platform-e2e.mjs`); screenshot `01` | Teacher-authored Ink editor currently uses raw Ink text in Activity Studio rather than a node-graph UI |
| `bpampuch/pdfmake` | PDFMake `0.2.20` (MIT, lazy same-origin + `vfs_fonts.js`) | Programmatic client-side PDF generator (`buildActivityPdfDefinition`, `downloadActivityPdf`) producing Student Worksheets & Teacher Answer Keys (with rubrics, organizers, vocab tables, intelligent page breaks, student workspace) from the shared `lp-activity/1` model | `/access-practice-lab/activity-studio` (`share.js`), `/access-practice-lab/tools` (`create/panel.js`, `create/files.js`) | Unit tests (`tools/oss-studio-pdf-organizer.test.mjs`, 5/5); real-browser Teacher Create dialog + axe-core (`tools/oss-platform-e2e.mjs`); screenshot `05` | Mathematical notation in PDFs currently renders as clean plain text rather than rasterized KaTeX SVG |
| `excalidraw/excalidraw` | Open `.excalidraw` v2 schema + native SVG engine (MIT-compatible) | Interactive Graphic Organizer templates (Story Map, Vocabulary Web / Frayer, TWR Because/But/So, Math Tape Diagram) + white-background SVG renderer + bidirectional `.excalidraw` JSON export/import | `/access-practice-lab/activity-studio` (`content-panel.js`, `share.js`) | Unit tests (`tools/oss-studio-pdf-organizer.test.mjs`) verifying round-trip across all 4 templates and SVG output | Full freehand Excalidraw React canvas intentionally deferred to avoid 4 MB React runtime on school Chromebooks |
| `phaserjs/phaser` | Phaser `3.80.1` (MIT, lazy same-origin) | Shared Phaser Educational Game Framework (`mountPhaserBridgeGame`) + substantive *Harbor Bridge Math & Language Reasoning Lab* (Grades 3–5 & 6–8) with audio directions, hints, explanatory feedback, Save/Resume, and `prefers-reduced-motion` static SVG fallback | `/access-practice-lab/math-literacy` (landing + Grades 3–8 skill pages) | Unit tests (`tools/oss-reading-audio-game.test.mjs`); real-browser Playwright + axe-core (`tools/oss-platform-e2e.mjs`); screenshot `02` | Currently 2 missions per grade band (4 total); ready to expand using `BRIDGE_MISSIONS` data schema |
| `mozilla/pdf.js` | PDF.js `3.11.174` (Apache-2.0, lazy same-origin + worker) | Retained & verified local selectable-text PDF import into Teacher Create (5 MB / 10-page / 160k-char cap; rejects scanned PDFs) | `/access-practice-lab/tools` | Unit tests (`tools/create-pdf-upload.test.mjs`, 5/5); real-browser 390px E2E (`tools/create-pdf-upload-e2e.mjs`, 0 serious axe) | Scanned-PDF OCR and image extraction remain out of scope |
| `dolanmiu/docx` | `docx@9.7.1` (MIT, server/Node) | Retained editable Word `.docx` generation aligned with `lp-activity/1` | `/access-practice-lab/activity-studio`, `/access-practice-lab/tools` | Existing studio test suite (73/73 passing) | Diagram/organizer blocks in DOCX still use text/table summaries rather than embedded PNG |
| `dequelabs/axe-core` | `axe-core@4.12.1` + `@axe-core/playwright` (MPL-2.0, dev-only) | Automated WCAG 2.2 AA browser audits on all 5 new/enhanced OSS flows + PDF upload flow | All verified routes | 0 serious/critical violations across all 6 browser flows | Automated checks do not replace human screen-reader / assistive-technology testing |
| `hexgrad/kokoro`, `openai/whisper`, `huggingface/transformers.js` | Unified Audio Intelligence Controller (`oss-engines.js`) + Offline Pipeline CLI (`tools/audio-pipeline.mjs`) | Sentence-level read-aloud with speed control (`0.8x`–`1.15x`), descriptive speaking self-review feedback (`analyzeSpeakingResponse` with explicit fairness disclaimer), and deterministic SHA-256 offline listening audio pipeline CLI | `/access-practice-lab/scenarios` + offline listening asset pipeline (`tools/audio-pipeline.mjs`) | Unit tests (`tools/oss-reading-audio-game.test.mjs`) + `node tools/audio-pipeline.mjs --check` (278 scripts hashed, 30 cached, 248 pending) | 248 listening scripts still need offline batch TTS generation (Kokoro-82M/human) on a local workstation |
| `h5p`, `h5p-standalone`, `surveyjs`, `grapesjs`, `readium/web`, `foliate-js`, `motion-canvas`, `phetsims` | Architectural references (no redundant/GPL runtimes added) | Extended native `lp-activity/1` (`timeline`, `branching`, `organizer` templates) + BCPSS contextual lesson resource creation links + ACCESS1 postcard IndexedDB race fix | `/access-practice-lab/activity-studio`, `/bcpss-teachers/language-studio/`, `/access-practice-lab/passport` | `tools/oss-studio-pdf-organizer.test.mjs`, `tools/oss-analytics-bcpss.test.mjs`, `tools/studio-player.test.mjs` | See [oss-integration-registry-2026-12-01.md](oss-integration-registry-2026-12-01.md) for per-repo disposition details |

## 2. Architecture & Integration Map

```text
access-practice-lab/src/platform/
  ├── vendor-loader.js     (same-origin lazy loader + attribution registry; 0 external requests)
  ├── oss-engines.js       (ECharts accessible charts, InkJS runner, PDFMake export, Excalidraw organizer, Audio/Speaking intel)
  └── phaser-edu-game.js   (Phaser 3.80.1 educational game framework + Harbor Bridge missions)

assets/vendor/ (self-hosted, lazy-loaded, pinned LICENSE/NOTICE colocated)
  ├── echarts-6.1.0/       (Apache-2.0)  ──► /access-teacher/predictive/, /access-practice-lab/family/progress
  ├── inkjs-2.4.0/         (MIT)         ──► /access-practice-lab/scenarios, lp-activity/1 branching block
  ├── pdfmake-0.2.20/      (MIT)         ──► /access-practice-lab/activity-studio, /access-practice-lab/tools
  ├── pdfjs-3.11.174*.js   (Apache-2.0)  ──► /access-practice-lab/tools (local PDF import)
games/vendor/phaser/
  └── phaser-3.80.1.min.js (MIT)         ──► /access-practice-lab/math-literacy (+ 31 math games)

bcpss-teachers/language-studio/studio-lesson-links.js
  └── Contextual "Create Lesson Resource (HTML / DOCX / PDF)" ──► /access-practice-lab/tools?source=bcpss&lesson=...
```

## 3. Enhanced URLs

- `https://thelanguagepage.com/access-practice-lab/scenarios` — InkJS interactive branching stories, vocab chips, Spanish glosses, Reading Focus Mode, sentence read-aloud, and descriptive speaking reflection check.
- `https://thelanguagepage.com/access-practice-lab/math-literacy` — Phaser 3.80.1 *Harbor Bridge Math & Language Reasoning Lab* (Grades 3–5 & 6–8) with reduced-motion SVG fallback.
- `https://thelanguagepage.com/access-practice-lab/activity-studio` — PDFMake Student & Teacher Key PDF exports, Excalidraw-compatible organizer templates & `.excalidraw` export, and `timeline`/`branching` blocks.
- `https://thelanguagepage.com/access-practice-lab/tools` — 1-click PDFMake Student & Teacher Key downloads in Teacher Create alongside local PDF.js import.
- `https://thelanguagepage.com/access-practice-lab/family/progress` — Bilingual EN/ES Apache ECharts domain progress bar chart with accessible HTML table toggle.
- `https://thelanguagepage.com/access-teacher/predictive/` — Apache ECharts interactive class domain & student trajectory charts with accessible HTML tables and 1-click "Create differentiated resource" links.
- `https://thelanguagepage.com/bcpss-teachers/language-studio/` — Contextual lesson-level "Create Lesson Resource (HTML / DOCX / PDF)" bridge on verified BCPSS lessons.
- `https://thelanguagepage.com/access-practice-lab/passport` — Serialized IndexedDB write queue fixing the ACCESS1 postcard backup race condition.

## 4. Performance Comparison (`validate-language-page-performance.mjs`)

| Metric | Baseline (2026-11-30) | Current Branch (2026-12-01) | Delta |
| --- | ---: | ---: | ---: |
| Blocking stylesheets | 115 | **113** | **−2** |
| Blocking CSS, gzip | 374.8 KB | **365.7 KB** | **−9.1 KB** |
| Shell HTML, gzip | 29.0 KB | **28.8 KB** | **−0.2 KB** |
| Module preloads | 129 | **129** | 0 |

Migrating `twr.css` and `science-of-reading.css` to lazy `ensureStylesheet()` calls and self-hosting all new OSS runtimes under `assets/vendor/` improved **every** shell performance metric while adding 4 major open-source capabilities.

## 5. Verification, Accessibility & Visual Evidence

- **Unit & Schema Suites**: 29/29 passed across `oss-studio-pdf-organizer.test.mjs`, `oss-reading-audio-game.test.mjs`, `oss-analytics-bcpss.test.mjs`, `access-studio-video.test.mjs`, `create-pdf-upload.test.mjs`, `access-module-cache.test.mjs`; plus 73/73 existing studio tests, 32/32 analytics/BCPSS tests, and 9/9 scenarios tests.
- **Full-Repo JS Syntax Gate**: `npm run validate:js-syntax` — **PASS** (`9,530` script files, `8,233` inline blocks across `6,188` pages).
- **Offline Audio Pipeline**: `node tools/audio-pipeline.mjs --check` — **PASS** (278 scripts hashed, 30 cached, 3 license/metadata files verified).
- **Real-Browser Playwright + Axe-Core WCAG 2.2 AA (`tools/oss-platform-e2e.mjs` & `tools/create-pdf-upload-e2e.mjs`)**: **6/6 flows PASSED**, **0 external network requests**, **0 browser page errors**, **0 serious/critical axe violations**.
- **Verification Screenshots** (`docs/language-page/screenshots-2026-12-01/`):
  - `01-inkjs-branching-stories.png`
  - `02-phaser-harbor-bridge.png`
  - `03-echarts-family-progress.png`
  - `04-echarts-predictive-analytics.png`
  - `05-teacher-create-pdfmake.png`

## 6. Prioritized Remaining Opportunities

1. Run local Kokoro-82M batch generation via `tools/audio-pipeline.mjs` to populate the remaining 248 hashed listening scripts with static cached audio.
2. Expand `BRIDGE_MISSIONS` in `phaser-edu-game.js` to cover additional Grades 1–2 and 6–8 Math Literacy representations (ten-frames, coordinate planes, geometric nets).
3. Add a visual node-graph editor for teacher-authored InkJS branching scenarios in Activity Studio.
4. Complete human screen-reader (VoiceOver/NVDA) testing and full transitive npm SBOM legal clearance before any commercial distribution.
