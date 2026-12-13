# Unified Learning Experience export — native integration record

**Reviewed:** 2026-12-13  
**Source:** `~/Downloads/the-language-page (3)` (Google AI Studio export, downloaded 14:05)  
**Production source:** `neft-classroom-html-activities`, Cloudflare Pages through `npm run ship`

## Integration decision

The export is a React 19 / Vite 8 prototype with an Express server, a separate Gemini API, its own student/progress store, and a small demo catalog. The production site is a static-first Vite application with established route, local-progress, SCORM, Pages Functions and content-catalog contracts. Copying the export as a second app would split navigation, progress and accessibility behavior; its Express/Gemini service would also create a new student-text transmission and cost boundary.

The export was therefore integrated by mapping its capabilities to the existing native experiences and keeping the current first-party engines as the source of truth. No export server, API key, demo identity, generated progress record, external dependency or iframe is part of the release.

The downloaded project initially failed dependency installation: Vite resolved to 8.4.2, which requires esbuild `^0.27.0 || ^0.28.0`, while the export pinned a direct `^0.25.0` range. The local export manifest was corrected to `esbuild: ^0.28.2` for compatibility. This does not add the dependency to the production repository.

## Capability map

| Export capability | Existing first-party implementation | Integration status |
| --- | --- | --- |
| Unified activity flow, progress rail, next step and direct launch | ACCESS practice and playlist player in `access-practice-lab/src/views/activity.js`; compatible local records in `src/store.js`; canonical resource links in `src/resource-intelligence.js` | Native; preserves existing links and local progress keys |
| SCORM / legacy activity bridge | `assets/canvas-bridge.js`, `engine/core/scorm-bridge.js`, and the existing Save/Resume compatibility system | Native; the export's local mirror is not used as a substitute |
| Living Dictionary and vocabulary review | `access-practice-lab/src/glossary.js`, vocabulary studios and authored vocabulary catalogs | Native; existing vocabulary remains canonical |
| Contextual language help and graduated scaffolds | `access-practice-lab/src/views/activity.js`, `src/studio-ui.js`, `src/lang/adapt.js`, `src/practice-fade.js` and first-party Family Companion/Co-Pilot | Native, deterministic support stays available without a model call |
| Listening, speech, recording and interactive media | `access-practice-lab/src/speech.js`, `src/recorder.js`, the native Reading/Book Studios and Language Adventures | Native, using existing device-local media paths and controls |
| Corrective feedback, revision and completion | Shared activity player, grade/attempt services and studio feedback components | Native, with existing evidence and retry rules |
| Student learning pathways and recommendations | `access-practice-lab/src/resource-intelligence.js`, pathways, Road to ACCESS and the existing playlist flow | Native; recommendations use the platform catalog |
| Teacher and family workflows | `access-teacher/command-center.js`, teacher resource/playlist tools, and the ACCESS Family Hub and companion routes | Native; no new account or code system |
| Design and accessibility patterns | Existing site tokens, shared shell, responsive controls and language/accessibility profile | Extended through existing components; the export's Tailwind class system is not copied |
| Automated quality assurance | `tools/lp-unified-experience.test.mjs`, domain validators, route/content contracts and the existing browser suites | Native gates remain the release authority |

## Sample activity check

The export contains six sample records. The instructional targets are already served through the production catalog and studios:

| Export sample | Existing native equivalent |
| --- | --- |
| `seed-to-plant-k2` | Grade 1 Reading activity `g1-r-b-plant-grow` (“The Seed Grows”), with the existing Book Studio available for composition |
| `chesapeake-because-but-so` | Because / But / So writing practice and Writing Revolution Studio |
| `market-ratios-math-literacy` | Math Literacy ratio-table and explanation resources |
| `silk-road-museum-argument` | Language Museum and its evidence/argument missions |
| `access-weather-patterns-lab` | ACCESS Lab Listening/Reading practice with grade and support filters |
| `legacy-main-idea-bridge` | Existing main-idea activity bank plus the production SCORM bridge |

These records were not added a second time under new IDs. Their source export uses a different activity schema and a synthetic legacy HTML example; the platform's maintained catalogs and answer keys remain authoritative.

## Production and verification record

- The local `origin/main` source was `de1d96c5f8` (`feat(access-lab): add the living dictionary and the teacher vocabulary programs`). `npm run ship:verify` observed the live stamp advance from `d0160763a` to `de1d96c5f` and confirmed the production site was serving `de1d96c5f` after 140 seconds.
- `https://thelanguagepage.com/` returned HTTP 200. `https://eduwonderlab.com/` returned HTTP 401, consistent with its separate classroom access boundary.
- `node --test tools/lp-unified-experience.test.mjs`: **8 passed, 0 failed**.
- Static ACCESS checks: `validate-access-lab` passed for **1,060 activities / 17 tests / 5 grade bands**; `validate-access-studio` passed for **34 speaking tasks, 22 writing tasks, 168 exemplars, 9 missions and 25 patterns**.
- After correcting the export's esbuild peer conflict, its TypeScript lint passed and Vite 8.4.2 built **1,675 modules**. NPM reported **0 vulnerabilities**. The production JS chunk is **533.57 kB** (154.42 kB gzip), above Vite's 500 kB warning threshold; this prototype is not the deployed bundle. Build also warns that the Vite config uses `__dirname` and may need `import.meta.dirname` if the config loader changes.
- `nk check` passed for the changed repository files, including gitleaks. The
  repository-wide `nk security` command produced no output for 90 seconds and
  was stopped; that full scan is unknown, not passed.
- `npm run validate:access-lab` reached the browser suite but could not complete: Chromium terminated with macOS `SIGTRAP` at `MachPortRendezvousServer`. The suite's early static checks passed; browser coverage is **unverified**, not passed.
- The local visual/a11y browser tools could not start in this managed sandbox. No before/after screenshot comparison is claimed. No production student records were read.

## Permanent authoring rule

`AGENTS.md` now requires future generated activity integrations to use the maintained first-party route, storage, SCORM, vocabulary, media and QA contracts. New content must be authored in its canonical source model, use the existing deterministic scaffolds and local progress behavior, and add no new identity system, API boundary or framework without an explicit need and privacy review.

This record confirms the export-to-platform mapping; it does not claim that every route across the entire site has received a new visual redesign or a complete browser/accessibility audit.
