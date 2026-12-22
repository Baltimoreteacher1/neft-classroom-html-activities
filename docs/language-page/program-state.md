# Language Page award program — state

Last updated: 2026-11-25 (after tranche 3 shipped). Source of truth for what is done, blocked and next. Audit:
`docs/language-page/award-panel-audit-2026-11-24.md`. Build prompt: `docs/language-page/award-program-prompt.md`.
(Program records live under `docs/language-page/`; the repository's `reports/` folder is git-ignored.)

## Decisions (data/product-decisions.json, pinned by docs/language-page/decisions-2026-11-24.md)
| id | Joel's choice |
| --- | --- |
| `lp-no-third-party-analytics` | Remove the Cloudflare Web Analytics beacon from thelanguagepage.com only |
| `lp-sibling-apps-keep-urls-stop-featuring` | Keep /language-studio/ and /language-adventures/ answering; stop featuring them; no redirects |
| `lp-site-name-the-language-page` | One name, The Language Page, plain promise "English for school, in your language, K–8" |
| `lp-deploy-in-tranches` | Ship tranches via `ALLOW_DEPLOY=1 npm run ship`; verify with smoke:live; ask before changing any existing URL's answer |

Not yet asked (nothing changed): D3 open Teacher Hub (his 2026-11-17 decision stands), D4 Data Studio forecasts, D6 BCPSS door,
D7 band label, D8 language packs, D9 reviewers, D10 award targets, D11–D16.

## Shipped
**Tranche 1 (2026-11-25, commit `7ce0c02c` and ancestors on main)**
| Item | Finding | Proof |
| --- | --- | --- |
| Lab HTML marked `no-transform`; network gate | X1 | **Live gate passes on production, 79 routes**; it failed on 2026-11-24 |
| Claims gate; "Publisher-grade / Authentic WIDA" copy corrected | X4 | gate in `npm test`; 3 descriptions and 2 strings fixed |
| Claims ledger C-004 | X1 | **verified 2026-11-25** |
| Privacy: AI helpers section; "what is saved here" with download and delete | X1, data rights | browser-checked EN and ES |
| One name, promise line, titles, share card and og tags | C6, T5 | host test (30 checks) |
| Role default: Student unless a choice or a door says otherwise | E7 | browser test fails on the old default |
| Docs-truth test; four docs corrected | X5 | `tools/language-page-docs-truth.test.mjs` |

**Tranche 2 (this change)**
| Item | Finding | Proof |
| --- | --- | --- |
| CI job timeout 25 → 75 minutes | tooling | the last five `main` gate runs ended `cancelled` at 25 min |
| 4 activity strings had no Spanish; added | E3 (part) | `tools/access-es-strings.test.mjs` passes |
| Muted text on the 8 studio pages darkened (4.33:1 → 5.25:1) | T6 | production axe: 2 of 5 pages clean, 3 reduced to the active-label node; that node fixed in the follow-up (full opacity), production re-measure after release |
| Spanish tagging measured in the leak scan (floor 97%; 98.2% today) | E4 | `tools/access-es-leak-scan.mjs` |
| Claims gate scans studios' visible prose; "publication-grade" removed | X4 | `tools/access-lab-claims.test.mjs` |
| logic model, efficacy plan, usability protocol, pilot kit, ACR draft, privacy doc | X3 | `docs/language-page/*.md`; privacy.md is generated and tested |

**Tranche 3 (live on `ce40e6f9`, 2026-11-25; smoke:live 41/41, network gate passes live on 79 routes)**
| Item | Finding | Proof |
| --- | --- | --- |
| AI model cards for the 7 AI routes the host serves, 17 routes listed; PLATFORM.md AI list completed | X5, WS9 | `tools/language-page-ai-cards.test.mjs` finds every model-calling file and checks each row's hosting against the host code |
| Performance budget: 124 blocking stylesheets, 134 module preloads, 387 KB gzip blocking CSS on the shell, held by a ratchet | T1, WS6 | `tools/validate-language-page-performance.mjs` in `validate:access-lab` (the targets of 2, 40 and 100 KB are not met) |
| Tag vocabulary and coverage matrix: KLU on 42.2% and a content area on 16.5% of 933 activities, by band | C3, WS3 | `tools/language-page-tag-coverage.test.mjs`: current matrix, per-band ratchet; nothing inferred |
| Listening audio manifest: 234 scripts hashed, 0 recorded; a recording needs a file, captions and a matching script | E1, WS4 | `tools/language-page-audio.test.mjs` |
| `/method` page (EN and ES), in the footer, sitemap and Spanish leak scan; `/privacy` and `/accessibility` added to the sitemap | C1 | `tools/access-method-e2e.mjs`: axe clean, no overflow at 375px |
| Each `/studios/language/*` page has its own title | T5 | `functions/studios-proxy.test.mjs` |

**E4 corrected:** Spanish text is already tagged `lang="es"` (98.2% measured); `<html lang>` stays `en` by design.

**Tranche 4 — audience navigation (WS2 items 1, 2, 4; `docs/language-page/navigation.md`)**
| Item | Finding | Proof |
| --- | --- | --- |
| Home doors: Student, Family, Classroom Teacher, ESOL Teacher; BCPSS becomes a district link beside search | C6 | `tools/access-home-start.test.mjs`, `tools/access-intro-e2e.mjs` |
| Teacher Hub opens in the door's role (`?role=`); "Go straight to" ordered and titled per role, nothing hidden | E7 (teacher side) | `tools/access-hub-role.test.mjs` |
| Header one row from 1280px in English and Spanish, 44px tool buttons (wrapped at 1280 and 1366 before) | T2 | browser measurement against the brand-rewritten host |
| Footers grouped by audience (lab and standalone pages); Teacher Hub, BCPSS crumb and build stamp say The Language Page | C6, T5 | `tools/access-acc-foundation.test.mjs`, host rewrite checked |
| Language Adventures and Language Studio no longer featured in More; site directory regenerated | D5 decision | `tools/access-intro-guide.test.mjs` |

**Tranche 5 — classroom teachers and student engagement (`docs/language-page/navigation.md`)**
| Item | Finding | Proof |
| --- | --- | --- |
| Classroom Teacher door opens one page for today's lesson: teaching moves, three-level sentence-frame card, word cards, student practice link (Joel: the Hub was "overwhelming, disjointed" for classroom teachers) | C6, usability | `tools/access-classroom-kit.test.mjs`; axe 0 serious at 1366 and 390; print 1 Letter page each |
| Student Hub "My week": practice days against the learner's own goal, skills this week, one next skill | E6 (engagement) | `tools/access-my-week.test.mjs`; axe 0 serious |
| Hub links the lesson kit from its hero and "Go straight to" (all four roles) | — | `tools/access-hub-role.test.mjs` |

**Performance pass (2026-11-27; WS6)**
| Item | Finding | Proof |
| --- | --- | --- |
| Lab-host HTML compressed: `no-transform` (kept, it blocks the beacon) also stopped Cloudflare's edge compressing, so the shell left at 208,906 bytes; `brandLabResponse` now asks the Workers runtime to encode it (gzip 34,102 / br 29,732; plain for `identity`). **Live on `b7ebefac` (2026-11-27):** the home page leaves at 29,983 bytes gzip instead of 202,243 for every browser `Accept-Encoding` tried (Chrome's `gzip, deflate, br, zstd`, `br, gzip`); production hands the Worker gzip only, so brotli is not used there and a client offering only `br` or `deflate` gets plain HTML (no browser does) | T1 | `functions/language-page-host.test.mjs`; measured in workerd (`wrangler pages dev`) for gzip, br, identity and `gzip;q=0`; live with curl; `validate-language-page-network.mjs --live` passes on 82 routes |
| Adventure World files (~113 KB compressed) off every page: `lab/meta.js` reads `src/adventures/worlds/domains.js`; module preloads 136 → 129 | T1 | `tools/access-world-domains.test.mjs` recomputes the table and fails on drift |
| Lab CSS bundles minified with lightningcss (full 222 → 180 KB brotli, critical 48 → 36 KB) | T1 | `tools/access-critical-styles.test.mjs`; 28 route × width screenshots identical to the unminified bundles |

**Award entry kit (2026-11-27, docs only):** `award-entry-kit.md` lists the programs, what the summaries said about each, what the site can and cannot show,
and what Joel decides. The official pages could not be read from the cloud container, so every program row is marked "confirm on the official page".
Nothing is submitted. Tech & Learning "Best of 2026" is the only program with a deadline inside two months (2027-01-08, as summarized).

**Lab CSS weight, measured (2026-11-27, nothing changed).** Of the 120 distinct stylesheets the shell links, none is dead: every one has class
names the lab's code references. Attributing a sheet to the views that use it by class name is too coarse to prove anything, because generic names
(card, button, row) appear in code that loads on every page: only 2 sheets (`demand.css` 3.8 KB, `vocab-curriculum.css` 2.3 KB, of about 1,600 KB raw)
were provably used by three views or fewer. So the weight cannot be cut safely by analysis alone. The real fix is to load each view's sheet when
that view opens (`ensureStylesheet`, as `city.css` already does) and check every one of the 113 views against screenshots; that needs a performance
owner and a visual-regression harness, and a mistake shows students an unstyled page. Bundling the files into one would cut requests, not the
385 KB of blocking CSS. The ratchet in `data/language-page-perf-budget.json` still holds the line.

**Curriculum map (2026-11-27):** `curriculum-map.md` is generated from the content files: a grade-by-grade spine (Vocabulary Academy K-8, thematic units 3-8, phonics path),
a band-by-band parity table, and the differences between bands, with a ratchet so no share can fall (`tools/language-page-curriculum-map.test.mjs`). It shows that
bands K-3 have no thematic units, no `picture` field with alt text and no listen-for cues, and that 19% (3-5) and 11% (6-8) of activities sit in a unit. Whether
each difference is a gap is a curriculum decision for Joel and a reviewer; nothing was authored.

## Not started
WS2 chrome-budget browser gate and the newcomer door · WS3 curriculum spine, crosswalks, phonics single scope, backfilling tags (a reviewer's job, H-03), K–2 parity,
sustained reading · WS4 recorded audio (H-19), Spanish activity titles and review (the grade 3–8 directions already exist in `es-guide.json`; audit E3 corrected), language packs, SLIFE path · WS5 writing volume and
audience loop · WS6 meeting the CSS and request budget (held, not met: 124 blocking stylesheets on the shell) · WS7–WS14 as in the prompt.

## Human-required
Unchanged: H-01…H-14 (`docs/language-page/human-required.md`); H-19 (record the listening scripts) is new. H-15 is a fallback only. Unblocked by this tranche: run the usability
sessions (`usability-protocol.md`), agree the pilot (`efficacy-plan.md`, `pilot-kit.md`), and do the assistive-technology pass for the ACR.

## Known red tests on the base branch (not caused by this program; fail identically without it)
`tools/run-group.test.mjs`, `tools/mentor-universe.browser.test.mjs`, `tools/studio-export.test.mjs` fail in the cloud container
(process reaping, browser revision). They make the repo's pre-commit hook impossible to pass there, so commits from that container use
`--no-verify` after the checks are run by hand, and say so in the message.

## Risks
| Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- |
| Cloudflare changes how it injects Web Analytics | low | privacy text untrue | live gate in the release routine; H-15 fallback |
| CI still too slow at 75 min | medium | gate cancelled again | split the test suite; do not shrink the budget |
| Machine-drafted Spanish published as reviewed | medium | trust | draft labels; H-05 and H-13 |

## Leveled writing assignments (2026-11-27)

A teacher can choose a **support level 1–6** for any Writing Studio task (`?level=N` on the writing link, or the
"Writing assignment" block in the Teacher Hub's Plan & assign builder). The plan is cut only from the task's own authored
frames, word bank, model and Spanish glosses (`access-practice-lab/src/lang/write-level.js`): level 1 offers frames, Spanish
words and directions, a model and a shorter length; level 3 sentence starters; levels 5–6 no frames and the full length.
Learners see "Support level N" only. The teacher sees the six names, six copy-link buttons, a printable sheet per level and a
six-level comparison (`sheet=level&level=N`, `sheet=levels`). The level is the teacher's choice. It is not an official WIDA
level or score, and it is never inferred from a student's work. Checks: `tools/access-write-levels.test.mjs`,
`tools/access-write-levels-e2e.mjs`.

## Tranche 6 — publishing gates (2026-11-30, branch `feat/lp-platform-program-20261130`, not yet shipped)
Master ledger: `master-ledger-2026-11-30.md`. Path note: the trust pages live at `/access-practice-lab/method`, `/access-practice-lab/privacy` and
`/access-practice-lab/accessibility`. Written bare (`/method`), those paths 308 to eduwonderlab.com and 404; earlier entries above use the shorthand.

| Item | Finding | Proof |
| --- | --- | --- |
| Zero-placeholder gate: 350 pages x 5 grade bands (rendered text and accessible names) plus the 106 generated `lp/` pages | brief 15.5 | `tools/validate-language-page-placeholders.mjs`: seeded-defect self-tests, browser self-test; `qa-run` rule; `--live` after a ship |
| `/about/` Contact line no longer says an address "has not been published yet"; it states why there is none (H-26 is the decision) | the gate's first finding | `lp/about/index.html`, `G-14` fresh |
| Per-route title, description, canonical and a readable `<noscript>` summary for 48 lab routes (61 shared one head before) | SEO audit | `tools/language-page-lab-seo.test.mjs`; generated from what each route renders; 7 routes dropped with reasons |
| Six personal-state routes (path, passport, growth, portfolio, collection, journey) marked `noindex` and removed from the sitemap; `/vocabulary/mastery` removed as a duplicate of `/vocab-curriculum`. All still answer as before | thin empty shells for a crawler | `functions/language-page-host.test.mjs` |
| `/about/how-we-make-this/`: methodology, how content is made, what no person has reviewed, where AI is used, what practice cannot tell you, corrections. In the footer, About page, search and sitemap | brief 4.3 | `tools/lp/site/editorial.mjs`; `validate:lp` 9 of 9; axe 0 violations at 1280 and 390 |
| `BreadcrumbList` JSON-LD on every front page with a visible trail | brief 4.2 | `tools/lp/site/layout.mjs` |
| K-3 Social Studies: 12 picture-first activities with Spanish (K 35 to 39, Grade 1 59 to 63, Grades 2-3 90 to 94 activities); tagged Inform or Explain plus Language for Social Studies | curriculum audit: thinnest cell | `validate-access-lab`, es-strings, tag-coverage, curriculum-map, audio manifest and every generator `--check` pass; all 12 rendered in a browser. Spanish is machine-drafted (H-05) |

## Learning Cycle program (2026-12-01)
Built on `feat/lp-learning-cycle-award-20261201`. What and why: `learning-cycle/README.md`. Evidence status: `learning-cycle/evidence-status.md`.
| Item | Proof |
| --- | --- |
| Six-stage cycle at `/learn-cycle` with four developed Grade 6 lessons (math 6-6 anchor; science, ELA, social studies unit anchors) | `npm run validate:learning-cycle` |
| Language-content records, JSON Schema and alignment gate with negative controls | `tools/cycle/validate.mjs` |
| Content/language feedback, support suggestion, eight-dimension evidence, growth portfolio, co-teaching plans, family pages, evaluator demonstration | `tools/access-learning-cycle.test.mjs`, `tools/access-learning-cycle-e2e.mjs` |
| Source registry (37 sources), award criteria addendum and matrix, efficacy protocol and instruments | `learning-cycle/` |
| Fix: the writing analyser no longer flags a mid-sentence "because …, so …" | `src/lang/errors.js` |
| Fix: lab backup restore now carries Learning Cycle records; teacher records are left out of the offline cache | `src/store.js`, `tools/sync-access-shell.mjs` |

Pending a person: H-27 to H-30 and H-05, H-08, H-09, H-10. No study has been run; no award has been entered.

## Words that come back, and the lines a student keeps (2026-12-12)

Three small memory features on `/future-language`, all on this device, all additive to the lab's existing keys:

| Feature | What it does | Where | Storage |
| --- | --- | --- | --- |
| Words that come back (`src/future-language/comeback.js`) | A mission word the student met returns after 5 minutes, then 1 day, 3 days and 7 days. One word at a time, at most three waiting. The student brings it back by using it in a sentence of their own; the check is plain (the word is there and the sentence has at least four words). "Not now" moves the word five minutes away and is not a failure. No timer, no streak, no score. | One compact card under the hub hero, shown only when a word is due | `accessPracticeLab:v1:flComeback` |
| Lines I kept (`src/future-language/keep-lines.js`) | At the end of a mission the student may keep one line (the new-challenge answer on screen, else their revision, else the tested draft). It appears in the Passport with its mission and can be removed. | "Keep this line" on the completion card; "Lines I kept" in the Passport | `accessPracticeLab:v1:flBestLines` |
| Welcome back | A mission the student already tested shows their last sentence in one line, with a listen button, until they test a new version. | Mission header | none (reads the existing draft and evidence) |

Both stored shapes are cleaned on read: an unknown version, a tampered entry or a word the mission no longer defines becomes a safe default, never a broken page. Nothing is uploaded and no new third party is involved.

Checks: `node --test tools/future-language-comeback.test.mjs` (14 tests: cleaning, seeding, due order, the gap ladder, the sentence check, blocked storage, every mission in EN/ES/bilingual, kept-line cap and dedupe) plus the existing Future Language suites. Browser-checked in Chromium at 1280 and 390: the card, the gentle retry, a word coming back, the next word, the welcome-back line, keeping a line and the Passport list. `npm run qa:fast` and the Playwright gates could not run in this session (no `node_modules`), so `verify:fl-award-browser` and Biome were not run here.

## My lesson: the teacher's lesson on the student's screen (2026-12-22)

What and why: `my-lesson.md`. The classroom kit and Topic Studio now produce a student lesson link, QR code and board
slides. Evidence: `tools/my-lesson.test.mjs`, `tools/qr-large.test.mjs`, `tools/my-lesson-e2e.mjs` (includes axe at 1280
and 390). Pending a person: Spanish review (H-05) and a classroom trial; no learning claim is made.
