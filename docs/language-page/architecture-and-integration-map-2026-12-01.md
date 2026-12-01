# The Language Page — architecture and integration map

**Evidence cut-off:** 2026-12-01. This map describes the checked-out repository and its implemented interfaces, not a claim that every capability is released or that one common engine already serves every product area. The public baseline was previously shipped at `d18a6136`; the staged follow-up changes described in the advancement report are not in that deployed baseline.

## Platform topology

```mermaid
flowchart TB
  Web[Cloudflare Pages static site and preserved route tree]
  Fn[Cloudflare Pages Functions and domain APIs]
  Deploy[Guarded ship workflow → GitHub main → Pages build stamp]
  Web --> Fn
  Deploy --> Web

  subgraph StudentTeacher[First-party learning and authoring surfaces]
    Access[ACCESS Practice Lab<br/>practice, studios, tests, family]
    BCPSS[BCPSS Teacher Studio<br/>unit and lesson workspace]
    Math[Math Literacy / Math Studio<br/>models, practice, teacher tools]
    Read[Reading Room and Book Studio<br/>reading, authored books, stories]
    Family[Family Connections and family routes]
    Analytics[Forecast Engine and Data Studio]
  end
  Web --> Access
  Web --> BCPSS
  Web --> Math
  Web --> Read
  Web --> Family
  Web --> Analytics
  Fn --> BCPSS
  Fn --> Analytics

  subgraph Reused[Shared or reusable first-party contracts]
    Activity[Activity Studio structured activity schema]
    Player[Accessible player, feedback, local response state]
    Export[HTML export, print/PDF flow, DOCX export]
    Validation[Schema validation, route checks, browser and accessibility tests]
    Local[Local browser storage and device-only practice state]
  end
  Access --> Activity
  Activity --> Player
  Activity --> Export
  Activity --> Validation
  Player --> Local
  BCPSS -. selected lesson context and supplemental links .-> Activity
  Math -. selected creator workflows .-> Activity
  Read -. selected share/create workflows .-> Activity

  subgraph SelectedOSS[Selected open-source components]
    PDF[Self-hosted PDF.js<br/>teacher-side selectable text import]
    DOCX[docx package<br/>editable Word output]
    PDFMake[PDFMake<br/>lazy student worksheet PDF bytes]
    Whisper[Transformers.js + pinned Whisper Tiny<br/>explicit local ACCESS practice transcription]
    Ink[InkJS<br/>one branching Mystery Club case]
    Phaser[Vendored Phaser<br/>selected arcade/game surfaces]
    Chart[Existing Chart.js<br/>semantic table alternatives]
    Axe[axe-core<br/>development QA only]
  end
  PDF --> Access
  DOCX --> Export
  PDFMake --> Export
  Whisper --> Access
  Ink --> Read
  Phaser --> Math
  Phaser --> Access
  Chart --> Analytics
  Axe --> Validation

  subgraph Independent[Domain engines that remain separate]
    BData[BCPSS seed / authored lesson data]
    MData[Math Literacy data and math engines]
    RData[Reading, Book Studio and story data]
    AData[ACCESS content bank and practice state]
    FData[Family resources and delivery]
  end
  BData --> BCPSS
  MData --> Math
  RData --> Read
  AData --> Access
  FData --> Family
```

## What is shared today

- The root site is a route-preserving static/Vite platform with Pages Functions for selected APIs. Domain paths remain owned by their existing applications; this initiative does not replace them with a new framework.
- Activity Studio has a reusable JSON schema, validator, browser player, editing store, local response/completion state and HTML/print/DOCX paths. Its schema and renderers are a real shared contract inside Activity Studio. They are not yet a universal content model for every BCPSS, Math Literacy, Book Studio, Family and analytics surface.
- Several products use local browser storage for drafts, progress or learner responses. Storage and identity contracts remain domain-specific; there is no unified student record service in this initiative.
- Localization and accessibility patterns include English/Spanish interfaces, semantic controls, keyboard flows, reduced-motion handling, text alternatives and automated axe checks. Support depth differs by route; an automated check is not human AT certification.
- The release path is protected by the repository's guarded `npm run ship` workflow. Direct wrangler upload is intentionally refused. Route and build stamps can be checked separately after a guarded release.

## Domain integration boundaries

| Domain | Primary route(s) | Data and engine boundary | Existing connections | Current gap |
| --- | --- | --- | --- | --- |
| ACCESS Practice Lab | `/access-practice-lab/`, `/access-practice-lab/activity-studio`, `/access-practice-lab/reading-room`, `/access-practice-lab/book-studio` | ACCESS content bank, practice engines, Activity Studio schema/player, local state; optional local Whisper worker for Voice Retell rehearsal only | ACCESS reading, listening, speaking and writing journeys; teacher Create entry; family paths; PDF.js remains teacher-side only | Whisper requires an explicit ~60 MB first-use download of model/runtime files; model GETs are pinned and visible, while audio/transcripts remain local and unscored. Spanish output is noisy. Does not prove uniform fidelity for all activities, grade bands, full SCORM/media behavior, school Chromebooks, or all teacher-reporting requests. |
| BCPSS Teacher Studio | `/bcpss-teachers/` and its lesson/workspace routes | BCPSS curriculum seed, authored lesson loaders, Pages Functions, lesson navigator and purpose-built studios | Selected lessons can carry context into language, vocabulary, writing, family and creation tools. The follow-up authoring change is still staged and unshipped. | 159/162 lesson sets are standards-based drafts per the current master ledger; exact publisher/source locators and human transfer review remain incomplete. |
| Math Literacy and math practice | `/access-practice-lab/math-literacy`, `/math/`, `/math/statistics/data-studio/`, family/math routes | Math Literacy Studio and fluency engines; grade/skill models and family practice are separate domain models | Existing visual models, problem generators, discourse tasks, teacher reports and family practice appear across several routes | No evidence here that all Grade 1–8 skills share one engine, that every model is Chromebook-tested, or that all desired language routines are integrated. |
| Reading and stories | `/access-practice-lab/reading-room`, `/access-practice-lab/book-studio`, curriculum reading routes | Native Reading Room, Book Studio, ACCESS reading content, first-party story/scenario engines | Vocabulary, narration/device speech, reading focus/support, response and branching journeys exist in several areas | Not a single publisher-grade reader. EPUB interoperability and all requested annotation, character, narration, story-map and uninterrupted comprehension behaviors are not audited end-to-end. |
| Games and animation | ACCESS game routes, Learning Labs/arcade and Math Studio routes | First-party games plus vendored Phaser in selected game surfaces; CSS/canvas/diagram/animation blocks elsewhere | Existing game engines include progression, hints, language-specific feedback, keyboard/touch and reduced-motion patterns on selected routes | Runtime and instructional quality vary by game. No platform-wide age-band, full device/performance or every-game accessibility audit is complete. |
| Assessment and analytics | `/access-practice-lab/tests`, `/teacher-tools/forecast-engine/`, `/math/statistics/data-studio/` | Practice assessment, teacher-entered/imported forecast data and purpose-built dashboards; Data Studio’s ten Chart.js charts now have chart-derived semantic-table alternatives | Some routes display domain results, reports and actions; student text and recordings are designed to remain local unless a route's documented workflow requires a service | ECharts/SurveyJS are not dependencies. Data Studio accessibility is checked by `tools/data-studio-chart-accessibility.browser.test.mjs`; broad held-out prediction/calibration evidence, alternatives for every chart on every route, and end-to-end need-to-resource linking are not demonstrated. |
| Family | `/curriculum/family-connections/`, ACCESS Family Corner/expedition and homework routes | Family Connections, family practice, translation and printable pipelines | English/Spanish directions, mobile practice, print, family share and optional at-home practice exist in selected journeys | Experiences are distributed across routes and products. Full accessibility, privacy, Spanish parity and family usability review remain open. |

## Key data and privacy flows

```text
Teacher imports selectable-text PDF
  → self-hosted PDF.js runs only after teacher selection
  → extracted text stays in browser memory and enters the existing review flow
  → teacher checks the resulting activity
  → shared Activity Studio model → player / standalone HTML / print-to-PDF / DOCX

Student activity
  → first-party renderer and answer feedback
  → local response / completion state where the route supports it
  → optional teacher/family export paths are explicit and route-specific

Student speech practice
  → browser/device recorder or device speech synthesis
  → optional, explicit Whisper Tiny download from one pinned Hugging Face revision
  → inference in a terminate-able worker with same-origin WASM
  → editable, unscored transcript kept in page memory; audio/text are not sent or persisted by this feature
  → the model download discloses its source and size before the learner chooses it

BCPSS selected lesson
  → lesson record + source/provenance status
  → lesson navigator and existing domain tools
  → supplemental recommendation/resource remains subject to teacher review
```

These flows describe intended contracts evidenced in code and tests; they do not certify every network request, every route's data retention, or legal compliance. The repository privacy review and route-specific egress tests remain the authorities for their respective areas.

## Technology decisions

| Upstream | Current decision | Integration evidence and limitation |
| --- | --- | --- |
| H5P organization and `h5p-standalone` | Do not add an iframe/package runtime; use first-party schema/player. | `access-practice-lab/src/studio/core/schema.js`, player and editor. H5P libraries/content types retain separate licensing and migration obligations. |
| SurveyJS | Defer: native assessment/content schemas already exist. | Activity Studio formats, validators and assessment routes; no requirement-to-feature parity audit proves all SurveyJS-style authoring needs are met. |
| GrapesJS | Defer: curated structured editor avoids arbitrary HTML output. | Activity Studio editor and teacher Create workflows. A curated visual layout designer is still an open capability, so the disposition does not satisfy that requested feature by itself. |
| Excalidraw | Defer after rejecting `@excalidraw/excalidraw@0.18.1`: exact candidate npm audit reported 12 advisories; see upstream issue #12640. | `organizer`, diagram editor/player, print and DOCX paths. Direct-manipulation authoring and exported drawing interoperability remain open. Reconsider only after a verified fixed candidate passes security, privacy and accessibility checks. |
| `dolanmiu/docx` | Existing package and output path. | Root lockfile, DOCX builders and export tests. Pin reconciliation across vendor UMD copies and complete transitive licensing review remain open. |
| PDFMake | Integrated selectively at `pdfmake@0.3.15` for lazy, teacher-requested PDF-byte downloads from Activity Studio worksheets/checks; exact npm audit reports 0 findings. | Student-only rendered content feeds local browser generation; HTML, print and DOCX remain. Engine/VFS chunks are 309.56/468.59kB gzip, loaded only on request. See colocated MIT and Roboto OFL notices and focused PDF export tests. |
| PDF.js | Existing, self-hosted teacher PDF text extraction. | Vendored 3.11.174, colocated Apache-2.0 notice, Create import tests. No OCR, student upload, layout/image extraction or automatic answer inference. |
| Transformers.js | Integrated narrowly as `@huggingface/transformers@4.3.2` for an explicit local ACCESS rehearsal option. | Dedicated static worker is bundled into production. English and Spanish synthetic route inference and cancel are covered; first use is about 60 MB. Spanish output quality is limited and Chromebook coverage is absent. |
| Kokoro | Defer: no chosen weights/voices and no commercial-use/device review. | Browser/device speech is the current read-aloud path; natural multi-speaker narration is not thereby fulfilled. |
| Whisper | Integrated narrowly as pinned `onnx-community/whisper-tiny` for learner-opt-in ACCESS practice review. | Model/config GETs use commit `ff4177021cc41f7db950912b73ea4fdf7d01d8e7`; no audio/transcript egress or persistence was observed in route and built-dist Chromium checks. Conversion-model license indicators conflict; both notices are preserved and legal status remains unresolved. |
| Readium Web and Foliate.js | Defer: no validated EPUB gap justifies a second reading runtime. | Native Reading Room/Book Studio routes. Interoperability and full requested reading feature parity remain incomplete. |
| InkJS | Defer: current first-party branching/scenario engines avoid another story runtime. | ACCESS story/scenario and Reading/Book Studio paths. Not all branching dialogue requirements have been audited. |
| Phaser | Existing selected game runtime. | Vendored Phaser 3.80.1 with MIT notice. It is not the sole engine on every educational game route. |
| Motion Canvas | Defer: authoring/rendering workflow does not justify a new runtime. | Existing CSS/canvas animation and native Activity Studio animation blocks; production animation breadth remains partial. |
| PhET | Architecture reference only; no simulation/assets copied. | Registry inspected `area-builder` and `area-model-algebra` representatives and records unmaintained/no-root-license concerns. Review did not cover every PhET simulation. |
| Apache ECharts | Defer: the current Data Studio uses one Chart.js runtime for ten charts, and no separate ECharts use case justified a duplicate renderer. | Instead, each existing chart receives a keyboard-openable data table derived from its Chart.js config. Exact Chart.js 4.4.1 MIT notice is colocated. This is route-scoped; cross-route accessible chart/table coverage remains open. |
| axe-core | Existing development-only automated accessibility dependency. | Browser checks in repository; no production overlay. Automated results do not replace screen reader and AT review. |

The detailed upstream refs, observed license indicators and package inventory remain in the [integration registry](oss-integration-registry-2026-11-30.md), [source inventory](upstream-source-inventory-2026-11-30.json), [license audit](oss-license-audit-2026-11-30.md), and [CycloneDX lockfile SBOM](sbom-2026-12-01.cdx.json). Those are evidence records, not blanket commercial clearance.

## Release and operational evidence

- Existing deploy architecture: Cloudflare Pages Git integration and Cloudflare Pages Functions; the release command is `ALLOW_DEPLOY=1 npm run ship -- <sha>`. See `docs/deploy.md`.
- Current staged follow-up is not part of production and must pass its change-scoped gate before any push/release. A previous gate failed, so no release is asserted for this work.
- There is no single authoritative architecture test that proves all edges in this diagram. The named route, build, browser, contract, privacy and export checks in the implementation matrix are the verification anchors, each with its stated boundary.
- This map does not certify that every upstream repository was deeply reviewed, that current security advisories were resolved, or that all copied assets are licensed for commercial use.
