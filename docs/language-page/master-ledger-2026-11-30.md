# Language Page platform program — master ledger

Started 2026-11-30 on `feat/lp-platform-program-20261130` (worktree `~/wt-lp-platform-program-20261130`, cut from `origin/main` `83e68b74fb`).
Prior state of record: `program-state.md` (award program, tranches 1-5 and the performance pass). This file maps the 2026-11-30 master
directive to code, evidence and status. It does not repeat `program-state.md`; it points at it.

**Status words.** _Verified_ = a command was run this session and its result is cited. _Exists_ = the repo or a prior record says it ships; not
re-run here. _Gap_ = measured missing. _Human_ = needs a person (`human-required.md`). A requirement is not complete because code exists.

## Baseline (2026-11-30)

| Check                               | Result                                                                                                     |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Production serves `origin/main`     | Verified: `/access-practice-lab/config.json` commit `83e68b74fb`                                           |
| `npm run validate:lp`               | Verified: 9 of 9 gates pass                                                                                |
| Live crawl, 150 of 185 sitemap URLs | Verified (agent, curl): all 200; 61 lab URLs shared one title and description; 0 `<h1>` in raw lab HTML    |
| Coverage by authored resources      | Verified (agent, scripts in scratchpad): see "Curriculum" below                                            |
| Not measured this session           | Lighthouse, Core Web Vitals field data, VoiceOver/NVDA, Safari/Firefox, the 35 unfetched `/practice/` URLs |

## Requirements

| §       | Requirement                                          | Status                                | Evidence / owner                                                                                                                               | Next                                                                                                               |
| ------- | ---------------------------------------------------- | ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| 3.1     | Production inventory                                 | Verified (partial)                    | sitemap crawl above; lab routes in `functions/_lib/language-page.js`                                                                           | Crawl the 35 unfetched URLs                                                                                        |
| 4.1     | Clear positioning, audience doors                    | Exists                                | `program-state.md` tranches 4-5; doors are in the JS shell only (raw HTML of `/` is a 302)                                                     | Static door block (needs Joel: `/` answer)                                                                         |
| 4.2     | Per-route titles, descriptions, canonical, OG        | **Done this session**                 | `functions/_lib/language-page-lab-seo.js`, `tools/language-page-lab-seo.test.mjs`                                                              | Structured data (BreadcrumbList, WebSite)                                                                          |
| 4.2 | Structured data | **Done this session** (BreadcrumbList on every front page with a trail; WebSite and LearningResource already existed) | `tools/lp/site/layout.mjs`; no AlignmentObject on practice sets, because claim C-002 (WIDA alignment) is unverified | Rich-result validation in Google's tool (needs a person) |
| 4.2     | Readable content before JavaScript                   | **Done this session** (48 lab routes) | `<noscript>` summary per route                                                                                                                 | Home shell and 8 dropped routes                                                                                    |
| 4.2     | Do not index personal/empty shells                   | **Done this session**                 | `NOINDEX_LAB_PATHS` (6 routes), removed from sitemap                                                                                           | —                                                                                                                  |
| 4.3 | Editorial transparency pages | **Done this session** | `/about/how-we-make-this/` (`tools/lp/site/editorial.mjs`): methodology, content development, review status (what no person has reviewed), AI use, assessment-prep limits, corrections. Every statement traces to the ledger, human-required list, AI model cards or a G-gate; axe clean at 1280 and 390 | Spanish version (needs native-speaker review, H-05) |
| 4.3     | Contact and feedback pathway                         | Human                                 | **H-26**                                                                                                                                       | Joel chooses a channel                                                                                             |
| 5.1-5.3 | Design system, navigation                            | Exists                                | `access-practice-lab/DESIGN-SYSTEM.md`, `navigation.md`                                                                                        | Not re-verified                                                                                                    |
| 5.4     | Unified search with filters                          | Exists                                | `/access-practice-lab/search`, finder metadata                                                                                                 | Not re-verified                                                                                                    |
| 6.1-6.2 | Canonical resource model, single-source multi-format | Exists in parts                       | `data/lesson-resource-catalog.json`, Math Literacy export, Writing Lab print                                                                   | Audit for one schema across Studio/MLS/Writing Lab                                                                 |
| 6.3     | Editorial QA gates                                   | Exists                                | G-01..G-14, `validate:*`                                                                                                                       | **Zero-placeholder gate was missing: added**                                                                       |
| 7 | K-8 curriculum | Exists, uneven; **K-3 Social Studies +12 this session** | see Curriculum | Authoring targets 2-8 below |
| 8       | Interactive worlds, graphic novels, labs, studios    | Exists                                | `program-state.md`; graphic novels redirect to eduwonderlab.com (from host code, not tested live)                                              | Not re-verified                                                                                                    |
| 9       | Teacher workspace, exports                           | Exists                                | `validate:docx-a11y`, `validate:pdf-tagged`, MLS exports                                                                                       | Render and inspect a sample                                                                                        |
| 10-11   | Student/family paths, evidence                       | Exists                                | `program-state.md`                                                                                                                             | Not re-verified                                                                                                    |
| 12      | WCAG 2.2 AA                                          | Partial                               | axe in e2e; no assistive-tech pass (H-10, H-25)                                                                                                | Human                                                                                                              |
| 13      | Performance                                          | Held, not met                         | 124 blocking stylesheets; budget ratchet                                                                                                       | Per-view stylesheet loading (needs visual harness)                                                                 |
| 15.5    | Zero-placeholder release gate                        | **Done this session**                 | `tools/validate-language-page-placeholders.mjs`: 350 pages x 5 grade bands, rendered text and accessible names, self-tested                    | Run `--live` after each ship                                                                                       |
| 16      | Deploy                                               | Not started                           | ship rule: `ALLOW_DEPLOY=1 npm run ship -- <sha>`                                                                                              | After tranche review                                                                                               |

## Curriculum (authored resources, not plans)

Source: audit run 2026-11-30; counts by script, discipline by tag or keyword (about +/-15% for the bank). Quality is not measured.

- The BCPSS Language Studio / Writing Lab is the only complete K-8 by four-discipline spine: 162 units, 2,011 activities, 162 Writing Labs. It is tied to BCPSS curricula, so it is a district door, not a general shelf.
- **Thinnest cell everywhere: Social Studies.** K-3 has 6 SS activities in 184. Grade 8 is thin in the 6-8 bank (64 activities against 126 for grade 7).
- TWR routines: K 4 of 12, grade 1 6 of 12, 2-3 and 3-5 11 of 12, 6-8 all 12. Missing: grade 1 appositives/conjunctions/paragraph-parts/outline/revise/thesis; 3-5 thesis.
- 159 of 162 BCPSS lesson sets are `draft_standards_based` and labelled so; Vocabulary Academy is `auto-checked` throughout. No machine-blocked draft content except Scaffold Studio (`studentRelease: false`).

### Authoring targets, ranked (impact / effort)

1. ~~K, 1, 2-3 Social Studies~~ **Done 2026-11-30**: 12 activities, one per domain per band (K 35 to 39, Grade 1 59 to 63, Grades 2-3 90 to 94 activities). Still thin: K-3 has about 18 Social Studies activities in 196.
2. Grades 7-8 Social Studies and Science, Speaking/Writing/Listening. **Done, live on `f751e03100`** (2026-11-30): `tools/access-g68-content/{listening,speaking,writing,reading}-*.mjs`, `tools/build-access-g68-content.mjs`.
3. Grades 3-5 Social Studies. **Done, live on `f751e03100`** (2026-11-30): `tools/access-early-content/g45-*.mjs` (es/listening/reading/speaking/writing + `-2`/`-3` strand variants), `tools/build-access-g45-content.mjs`.
4. TWR `3-5/thesis`. 5. TWR `1/conjunctions`. **Both done, live on `f751e03100`** (2026-11-30): `access-practice-lab/content/twr/{3-5/thesis,1/conjunctions}.json`; TWR now 12/12 on every band.
5. Grade 6 Reading (Science, SS). 7. Reading Room grades 4-5 and K-3. 8. BCPSS hand-authored lessons (effort 5 per unit).

Cherry-picking the 7-8 and 3-5 Social Studies commits onto the same `origin/main` base conflicted in the shared compiled artifacts both regenerate (alignment index, audio manifest, tag-coverage matrix, curriculum map) plus the `activityBank` ratchet in `tools/access-alignment.test.mjs`. Resolved by rebuilding every compiled file from the merged source (`build-access-g45-content.mjs`, `build-access-g68-content.mjs`, `access-lab-index.mjs`, `generate-language-page-audio-manifest.mjs`, `generate-language-page-curriculum-map.mjs`, `generate-language-page-tag-coverage.mjs`) rather than hand-merging JSON, then setting the ratchet to the freshly computed `980`. `smoke:live` 41/41 after deploy.
Ratchet to remember: every new 3-5 activity needs both a KLU tag and a content-area tag or the tag-coverage test fails.

## Defects found by the work itself

| Defect                                                                                                                           | Found by         | State                                                                                                                                                  |
| -------------------------------------------------------------------------------------------------------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `/about/` said "A public contact address has not been published yet" (a placeholder on a live page)                              | the new gate     | Reworded to state the real reason (the site collects nothing); the channel itself is **H-26**                                                          |
| 61 lab URLs shared one title and description                                                                                     | SEO audit        | Fixed for 48 routes; 7 dropped with reasons (`tools/lib/language-page-lab-seo-rules.mjs`)                                                              |
| An old assertion pinned `/portfolio` in the sitemap                                                                              | host test        | It was an agent default (commit `7901d7ad4c`, not in `data/product-decisions.json`); replaced by the explicit noindex rule; the `portfolio?` pin stays |
| My first reading of "coming soon" strings in `tests.js`/`road.js` as live placeholders for K-3                                   | the gate passing | Wrong: `src/early/gate.js` sends K-3 away from those rooms; the strings are dead branches no band reaches                                              |
| Docs cite `/method`, `/privacy`, `/accessibility` as thelanguagepage.com paths; those bare paths 308 to eduwonderlab.com and 404 | SEO audit        | Live pages are `/access-practice-lab/method                                                                                                            | privacy | accessibility`; docs corrected in `program-state.md` |

## External blockers (isolated, everything else proceeds)

H-01..H-25 in `human-required.md`, plus **H-26** (public contact channel). Real-user research, assistive-technology passes, native-speaker Spanish
review, WIDA-trained tag review and recorded audio cannot be done by this program.

## Deployment history

None yet this program.
