# Site enhancements: Phase 0 audit

Read-only audit of `origin/main` at `946b06d7b0`, 2026-12-02. Four parallel sweeps wrote the detailed
findings, each with file paths and line numbers. This page is the synthesis and the ranking that chooses
what Phases 1-5 build.

| Detail                                                                                        | Scope                                             |
| --------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| [A: privacy claims vs code](audit/site-enhancements/A-privacy-claims.md)                      | about 100 claims, 17 AI paths, third-party hosts  |
| [B: endpoints, storage, retention](audit/site-enhancements/B-endpoints-retention.md)          | every write endpoint, credential, delete coverage |
| [C: WIDA Data Studio](audit/site-enhancements/C-wida-data-studio.md)                          | import, compute, export, wish-list status         |
| [D: journeys, accessibility, speed, practice](audit/site-enhancements/D-journeys-practice.md) | three journeys, five practice candidates          |

What was and was not verified is stated in each detail file. Nothing here was measured on the live site.

## 1. Privacy claims against the code

Of about 70 judged claims: 22 true, 33 misleading, 10 false, 4 unverifiable. The worst:

1. `about/privacy.html:93-95` says every roster, gradebook and analytics endpoint needs a teacher key. It
   does not: `GET /api/scores`, roster reads by join code, save-code reads and `GET /api/supports/for` are open.
2. `about/privacy.html:84` says no photos or audio. The class platform stores shared recordings and Book
   Studio JPEGs in D1, and the photo coach sends photos to an AI vendor.
3. `about/privacy.html:78` says no email addresses. The family meeting scheduler stores a guardian email.
4. `bcpss-teachers/trust/index.html:241` says no student writing leaves the device. The Writing Lab
   download posts the writing to the server to build the file (not stored, not sent to AI).
5. The "deleted after 30 / 120 days" wording is weaker than it reads. Reads stop at the deadline, but rows are
   physically removed only inside `POST /api/class/create`, and no schedule runs the sweep.
6. `about/privacy.html` claims FERPA/COPPA alignment; `about/privacy-and-data` disclaims compliance. The two
   pages disagree, and compliance wording is out of scope for this work (see DECISIONS-NEEDED).
7. `lp/about/how-we-make-this:91` lists "no page contacts a third party" as an automated release check. The
   check behind it is not in `validate`, and its allowed-hosts list is empty. Third-party requests the gates
   miss: a Cloudflare Web Analytics script (`curriculum/ai-hub/index.html:10084`), Google Fonts on five pages,
   `api.qrserver.com` in six places, YouTube embeds, a Hugging Face model download, Google sign-in scripts.

AI paths: Anthropic (Haiku 4.5, claude-opus-5), Workers AI (live because the binding is declared), Gemini
(Mr. Neft guide and insights only), OpenAI (`ai/daily-update.js`, no caller). Student-written text reaches the
tutor, reasoning, teach-machine, study-pack, class AI helpers, Book Studio coach and the response grader.
`tutor`, `study-pack` and `screener-assist` are open (`ACAO *`, per-isolate rate limit). The Mr. Neft guide
keeps typed questions 90 days. The tutor returns raw model text; the class helpers select among authored ids.

## 2. Unauthenticated writes and class-code-only credentials

Open writes with `*` CORS, no byte cap and no rate limit: `/api/scores` and `/api/scores/progress`,
`/api/progress/{save,create,telemetry,family-signoff}`, `/api/monster-save/*`, `/api/signal/*`.
Also open: `manip-room/clear`, `sg-room` (600-character free text), `board/codes` (overwrite any saved code),
`showcase` POST, and `family-connections/schedule-request` (guardian email, no retention).
Class code only: roster reads (names), `class/join` (can fill the 60 seats), `progress/mine` (returns save
codes, which are bearers), `class-data/contribute`.
About 13 files compare `TEACHER_KEY` with `===` and accept it as `?key=`.

## 3. Stored data and delete coverage

- Progress rows written under the roster namespace (code plus name slug) are not matched by `delete-class` or
  `delete-student`, which look for class-platform codes and `s[a-f0-9]{10}` ids.
- `runRetention` has no trigger. Pages Functions have no cron, so a schedule needs a separate Worker (a
  decision, not something to add silently).
- Tables created inside request handlers are invisible to `tables.js`, `privacy-delete.test.mjs` and
  `docs/privacy/data-inventory.md`: `game_scores`, `game_progress`, `monster_saves`, `board_codes`,
  `lesson_telemetry` (student name), `family_signoff` (parent and student name), `supports_roster`
  (IEP and WIDA), `showcase_items`, scheduler state, `load_miss` (IP, pruned).
- `class_roster`, `insight_signal`, `class_data_*`, `sg_room_commit` are exempt and write no receipt.
- A teacher can delete a class from `math/fluency-lab/class/teacher.js:218-275`. There is no export flow
  anywhere, and `about/privacy-and-data` still says deletion is done by hand.

## 4. WIDA Data Studio today

It already imports CSV, TSV, paste, XLSX (first sheet), digital PDF and manual entry, parses in the browser
(5 MB cap), runs a seven-step wizard with mapping, validation, preview and undo, and keeps data in localStorage.
It computes domain profiles, growth with a measurement-error test (only when the teacher supplies SEM),
grouping, recommendations and gated forecasts. It exports 45 templates to DOCX; PDF is browser print.

| Wish-list item                                                    | Status                                                                        |
| ----------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Upload with template, validation, preview                         | exists; template has no SEM columns, no XLSX template, no sheet picker        |
| Domain profile, growth with margin of error, plain language       | partial; single-score ± band is written (`stat-growth.js:52`) but unused      |
| Recommendations linked to resources with why, accept/edit/dismiss | partial; no links to sentence frames, scaffold content or BCPSS items         |
| One-click assignment to a class code                              | partial; class-wide, 2 activities per domain, no due date, no group targeting |
| "Today's lesson kit" per flagged group                            | missing                                                                       |
| Progress sheet, class summary, conference sheets                  | exists (45 templates)                                                         |
| PDF and DOCX                                                      | partial; DOCX real, PDF is print dialog                                       |
| Bilingual                                                         | partial; 6 of 45 templates, Spanish unreviewed                                |

The docs say nothing leaves the device. The studio does call `/api/class` and fetches site content indexes.

## 5. Journeys

- Student: after joining a class from home, only a "Saved to class" chip shows; assignments appear only in
  `/class`. Grade cards say "coming soon" for bands with no content.
- Teacher: creating a class needs `TEACHER_KEY`, and the UI has no way to obtain one.
- Family: only Spanish is live. The smallest plan is ten minutes; there is no single "5 minutes tonight" card.
- Scaffold Studio is off for students (`content/scaffold/release.json`, `studentRelease: false`).
- Accessibility: no `<img>` without alt in the sample, 74 `outline: none` rules (two unresolved), reduced motion
  covered globally. 97 inline hex colours in 27 lab JS files bypass the token gate.
- Speed: the lab `index.html` is 216 KB because of a 1,659-entry import map. No low-bandwidth or save-data mode exists.
- `audit:links` passes (99,391 links, source only).

## 6. Top 10 enhancements, ranked by teacher time saved and student benefit

| #   | Enhancement                                                                                         | Why this rank                                                       | Phase |
| --- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | ----- |
| 1   | Make every privacy claim exactly true, with one machine-readable data map and a CI gate             | A teacher cannot defend a page that overstates; cheapest trust gain | 1     |
| 2   | Close open writes: strict CORS, size caps, rate limits, no cross-game listing                       | Open write surface is the largest real risk                         | 1     |
| 3   | Delete coverage for every table, plus teacher export and delete                                     | Closes the gap the privacy page cannot honestly describe            | 1     |
| 4   | ACCESS import polish: SEM-aware template, validation messages, score ± band                         | Every other ACCESS feature depends on clean input                   | 2     |
| 5   | Recommendations linked to existing frames, scaffolds, practice and BCPSS bridges, each with a "why" | Turns a profile into a plan, the main teacher time saver            | 2     |
| 6   | Group assignment with due date, and a lesson kit per flagged group                                  | Removes the manual assembly step                                    | 2     |
| 7   | Conference and EL-committee sheets in DOCX and PDF                                                  | Existing templates, small gap, high use                             | 2     |
| 8   | Student home shows the assigned work and one clear next step                                        | Students currently cannot find what was assigned                    | 3     |
| 9   | Per-item feedback from existing reasons and misconception tags                                      | Authored data exists and is unused for repeat misses                | 3     |
| 10  | AI guardrail tests and an eval harness                                                              | Enforces "select, never write, never score" in code                 | 4     |

Phase 3 builds #8, #9 and the family "5 minutes tonight" card, which D recommends over fading scaffolds and
the speaking flow: all three use authored data and on-device state, with no new collection or services. The
Scaffold Studio release needs a human content approval and is recorded as a decision. The speaking flow already
exists end to end; teacher visibility of recordings would need a server field and is out of scope.

## 7. Constraints this work respects

- `validate:auth-contract` is red on clean main (two pinned files changed). It stays red; this work adds none.
- No new tables through migrations: runtime `CREATE TABLE IF NOT EXISTS` is the existing pattern.
- No scheduled job, third-party service, paid binding or new student-data field. Each is built flag-off or
  local-only and logged in `docs/DECISIONS-NEEDED.md`.
