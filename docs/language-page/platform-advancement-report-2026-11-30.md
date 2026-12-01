# Language Page platform advancement — implementation report

**Status: partial release tranche, not completion of the full platform initiative.** The branch adds a local PDF-to-authoring workflow, checkpointed Activity Studio video, route-scoped styles, and corrected lesson-specific family content. The broader request spans multiple engines and destinations; the matrix below records what this tranche changes and what remains open.

## Implementation matrix

| Repository / technology | Feature built or retained | Existing destinations enhanced | Verification evidence | Remaining limitation |
| --- | --- | --- | --- | --- |
| PDF.js 3.11.174 | Same-origin, bounded text extraction from selectable-text PDFs into the existing teacher review flow; no upload/OCR | `/access-practice-lab/tools`, `/access-practice-lab/activity-studio` | 5 unit tests; real local PDF.js + worker browser flow at 390px; serious/critical axe violations: 0 | Layout, images, scan OCR, and PDF export are out of scope |
| Native Activity Studio schema/player | Timestamped choice checkpoints; pause, seek gate, explicit resume; local answer/completion persistence; Spanish or English caption-track metadata; transcript and print/standalone fallbacks | `/access-practice-lab/activity-studio` | 4 focused tests including simulated media events and reload; syntax/format checks | Actual media decoding, full SCORM round trip, Chromebook/device matrix, and human screen-reader review remain open |
| Existing native authoring / `docx` | Structured activity authoring, review, student preview, Word and print/HTML output retained | `/access-practice-lab/tools`, `/access-practice-lab/activity-studio` | PDF import was exercised in the existing Create dialog | Not a unified layout editor; no GrapesJS or Excalidraw layer was introduced |
| Phaser 3.80.1 | Existing vendored game runtime retained; exact-tag MIT notice added | Existing math games and Learning Labs | Vendor notice checked against the pinned release | No new game mechanics were built in this tranche |
| axe-core | Existing browser accessibility tooling retained | PDF Create dialog and existing ACCESS routes | PDF flow: no serious/critical axe findings; `/demand`: WCAG 2.2 AA axe pass | Automated scans are sampled and do not replace assistive-technology review |
| Existing native ACCESS and language tools | Demand analyzer and vocabulary curriculum CSS now load with their owning routes | `/access-practice-lab/demand`, `/access-practice-lab/vocab-curriculum/g4-use-evidence` | Browser checks confirmed stylesheet absent on home and loaded on route; phone overflow, Spanish route, and privacy checks passed | Full route-wide performance and visual regression remain open |
| Existing family/PFA pipeline | 6-6 family and homework content now matches the lesson's music-studio like-terms task; generated pages refreshed | `/lessons/6-6/family/`, `/lessons/6-6/homework/` | Family/homework alignment validators passed across 166 lessons and 250 rendered family/homework pages | Broader lesson-specific curriculum review remains open |
| Other requested repositories | Evaluated and explicitly deferred or reference-only where duplicate, unsuitable, unpinned, or lacking a validated use case | See the complete disposition table in the [integration registry](oss-integration-registry-2026-11-30.md) | 20 shallow research clones; repository refs and observed license indicators in the [source inventory](upstream-source-inventory-2026-11-30.json) | No full source, security, transitive license or runtime audit; H5P package/content, model, voice and media licensing need item-level review |

## Enhanced routes

- `https://thelanguagepage.com/access-practice-lab/tools` — existing teacher Create entry, with local bounded PDF text import.
- `https://thelanguagepage.com/access-practice-lab/activity-studio` — Activity Studio with checkpointed video block.
- `https://thelanguagepage.com/access-practice-lab/demand` — lazy route stylesheet for Language Demand Analyzer.
- `https://thelanguagepage.com/access-practice-lab/vocab-curriculum/g4-use-evidence` — lazy vocabulary curriculum stylesheet.
- `https://eduwonderlab.com/lessons/6-6/family/` and `https://eduwonderlab.com/lessons/6-6/homework/` — corrected family/homework content and regenerated pages.

These are routes changed or directly exercised in this tranche, not an exhaustive inventory of the platform.

## Performance comparison

| Shell measure | Before this tranche | Current branch | Change |
| --- | ---: | ---: | ---: |
| Blocking stylesheets | 117 | 115 | −2 |
| Blocking CSS, gzip | 376.7 KB | 374.8 KB | −1.9 KB |
| Shell HTML, gzip | 29.6 KB | 29.0 KB | −0.6 KB |
| Module preloads | 129 | 129 | no change |

The measurements use `tools/validate-language-page-performance.mjs`; the 29.0 KB budget is the measured rounded value. Demand and vocabulary curriculum CSS are fetched only when their routes load. PDF.js adds no npm dependency and loads only after a teacher selects a PDF.

## Regression and accessibility results

- Passed: `npm run build` (production Vite build and repository generators).
- Passed: PDF import unit tests (5/5) and video checkpoint tests (4/4).
- Passed: real PDF import browser flow; mobile viewport 390px; serious/critical axe violations 0.
- Passed: demand analyzer browser flow, including axe WCAG 2.2 AA, Spanish route, phone overflow, and no network request carrying teacher text.
- Passed: `validate:language-page-performance` at 115 stylesheets, 129 preloads, 374.8 KB gzip CSS, 29.0 KB gzip HTML.
- Changed-path browser suite `tools/access-lab-e2e.mjs` was run. The route and style checks passed, but the existing passport postcard ACCESS1 backup assertions failed in this run. This tranche does not change postcard persistence; treat the observed failure as an unresolved release limitation and investigate before claiming full regression coverage.
- A prior aggregate check also found an unrelated existing formatter issue in `tools/vocab-academy-model.test.mjs`; the unused proxy parameter was renamed. No full repository test-read regeneration was done.
- Human assistive-technology review, full SCORM checks, all-route screenshots, and the complete security/transitive-license audit were not completed.

## Licensing and architecture

The [OSS integration registry](oss-integration-registry-2026-11-30.md) records all requested upstream dispositions and integration notes. The [license audit](oss-license-audit-2026-11-30.md) records the direct dependency and vendored groups reviewed, with uncertainties preserved. The [source inventory](upstream-source-inventory-2026-11-30.json) records inspected repository refs. These are evaluation artifacts, not legal clearance or a complete SBOM.

```text
Teacher Create → local PDF.js + same-origin worker → bounded selectable text
              → existing classification/review → Activity Studio → HTML / print / DOCX

Activity Studio video → same-site media → timestamped choice checkpoint
                     → local response/completion state → explicit resume
                     → transcript / print / standalone fallback

Student routes ─X→ PDF upload endpoint, external PDF parser, third-party analytics
```

## Prioritized remaining work

1. Resolve the observed ACCESS1 postcard backup browser failure and rerun that flow.
2. Capture controlled before/after screenshots for changed routes and complete the route-wide visual/mobile review.
3. Verify real video decoding, caption switching, keyboard flow, reduced motion, print output and SCORM behavior in Chromium and on representative school devices.
4. Complete transitive SBOM, security advisory and item-level code/content/model/voice/asset license review before any commercial distribution claim.
5. Prioritize lesson-specific BCPSS activities and verified curriculum links; audit ACCESS, Math Literacy and family routes against the original capability matrix.
6. Define and implement the next validated resource-creation gaps (visual editing, organizer drawing and consistent HTML/DOCX/PDF page layout) without adding redundant engines.
7. Complete wider analytics validation, accessible text/table alternatives, privacy, offline and route/save-resume regression review.

The deployment of this branch, if completed, ships this tranche only. It must not be described as completion of the full 19-section initiative.
