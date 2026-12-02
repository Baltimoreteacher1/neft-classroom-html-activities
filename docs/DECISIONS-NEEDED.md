# Decisions needed

Calls that were deliberately not made during the site-enhancements work. Each lists options and a recommendation.
The feature behind each was built so it works without the decision (local-only, flag-off, or using what exists).

## D1. Re-pin the auth contract
- State: `validate:auth-contract` is red on clean main. `functions/_middleware.js` and `functions/_lib/teacher-surface.js` differ from `data/auth-baseline.json` (AUTH_CONTRACT.md §2 records a 2026-12-02 username change).
- Options: (a) run `npm run e2e:auth` in both engines, then `node tools/validate-auth-contract.mjs --update`; (b) revert the middleware change.
- Recommendation: (a), done by you, since it is an auth change.

## P1-sec-1. Schedule the retention sweep
- State: `runRetention` (`functions/_lib/privacy/retention.js`) deletes classes past June 30 plus 30 days with a receipt, and now covers the handler-created tables too. Nothing calls it. The only automatic sweep is `pruneExpired`, which runs when a class is created with the site key, and it does not touch `student_progress`, `formative_*` or the new linked tables. Pages Functions have no cron.
- Options: (a) a small Worker with a daily cron trigger that imports `runRetention` and has the D1 binding (`workers/deploy-watch` is the existing example of a cron Worker); (b) keep sweeping opportunistically: call `runRetention` from `POST /api/class/create` next to `pruneExpired`; (c) leave it manual and run it by hand each July.
- Recommendation: (a). It is one file, runs once a day, costs nothing at this volume, and makes the privacy page's "no retention schedule" sentence untrue for real. (b) is the fallback if you do not want a second Worker; it only fires when someone makes a class. Either choice needs your go-ahead (new cron, D1 write access from a new Worker).
- Also open: `pruneExpired` and `runRetention` use different rules (120 days idle vs end of school year). Pick one, or keep both and say so on the privacy page.

## P1-sec-2. Open write endpoints not hardened in this pass
- Done: `POST /api/scores/*` (origin allowlist, 8 KB cap, field validation, rate limit, listing needs the teacher key).
- Left as they were, with the audit's reason and a suggested order. Each is a separate small change with its own client to check; none was touched because each has a live caller that needs its own test.
  1. `POST /api/progress/save|create|telemetry|family-signoff` (`progress/[[path]].js`). Highest value: it holds typed names and parent notes, accepts any `class_code` and `student_id` from the client, and has no byte cap. It is also the Save/Resume path, so it needs the save-resume e2e before and after. Do next.
  2. `POST /api/monster-save/save` and `load`. Guessable 6-character codes with no read limit. Same pattern as scores: allowlist, cap, limiter on `load`.
  3. `POST /api/signal/*`. Header claims "same-origin-checked" but there is no Origin check. Low risk (counters), easy to reuse `functions/_lib/security/origin.js`.
  4. `POST /api/manip-room/clear`, `sg-room/*`, `board/codes`, `showcase`. Room and board ids are guessable, so anyone can clear or overwrite a room. Need a per-room token, which changes the client.
  5. `POST /api/family-connections/schedule-request` and `schedule-response`. Public by design for parents; needs a rate limit and a cap on open requests, and it sends email through a service binding, so it needs your input on limits.
  6. `POST /api/class/join` seat squatting (anyone holding the code can fill 60 seats). Needs a teacher-side "lock joins" switch or a join token; a design change to the class model.
- The shared helper `functions/_lib/security/origin.js` (allowlist, CORS headers, foreign-origin check) was added so items 1 to 4 can reuse it.

## P1-sec-3. TEACHER_KEY in the URL and non-constant-time compares
- State: about 13 endpoints compare `key === env.TEACHER_KEY` (string equality, not constant time), and most also accept `?key=` in the URL, so the secret can land in browser history, proxy logs and referrers. The class platform and `family-engagement` already use the constant-time `sameKey` and a header only. `GET /api/scores` (this pass) and the new `/api/privacy/export-*`, `delete-roster` use the header and `sameKey`.
- Options: (a) switch every endpoint to `sameKey` and header-only in one change, and update the teacher tools that put the key in a URL (`today`, `class-roster`, `gradebook` and others) to send a header; (b) accept `?key=` for one release with a console warning, then remove it; (c) leave as is.
- Recommendation: (a) after an inventory of which teacher pages still build `?key=` URLs. The compare change is safe on its own; removing `?key=` breaks bookmarked teacher links, so it needs a short notice. Rotate `TEACHER_KEY` after the URL form is gone, because the old value is in logs.

## P1-sec-4. Data that no delete can reach
- `monster_saves`, `board_codes`, `supports_roster`, `showcase_items`, `manip_points` and `family_meeting_scheduler_state` have no class or student key, so class and roster deletes leave them. Each is recorded with its reason in `EXEMPT_RUNTIME` (`functions/_lib/privacy/tables.js`) and annotated in the inventory.
- The family meeting scheduler holds guardian names and emails in one JSON row with no per-family delete and no retention. Options: (a) add an expiry that drops requests older than 90 days (a handler change, no migration); (b) add a teacher-key `DELETE` for one request; (c) both. Recommendation: (c).
- `showcase_items` deletes are soft (`state='removed'`), so a removed student submission stays in the table. Recommendation: hard delete on teacher remove.
- Receipts for roster deletions are recorded as class-scope receipts under the roster code, because `privacy_deletion_receipt.scope_type` only allows `class` and `student` and a migration was out of scope. Optional: a migration adding `roster` as a scope type.
## D-P3a. Release Scaffold Studio to students (not flipped)
- State: `access-practice-lab/content/scaffold/release.json` still has `studentRelease: false`. Its two pilot units need human content approval first (`tools/validate-scaffold-content.mjs` fails the build on unapproved content). Phase 3 did not change the flag.
- Deferred with it: fading scaffolds in item practice (audit D-a). `suggestStep` in `scaffold/fading.js` has no caller and the Studio is the place it belongs, so building a second fading path now would leave two. The Quest ladder already fades for students today.
- Also deferred: the speaking flow (audit D-b). It already records, plays back, self-checks and keeps takes on the device. The remaining gap, teacher visibility of rubric and self-check, needs a new `SUMMARY_FIELDS` field, which is new data sent to the server.
- Options: (a) a teacher approves the two pilot units, then flip `studentRelease`; (b) keep it teacher-and-preview only.
- Recommendation: (a) after you read the two pilot units. Then wire `suggestStep` into the Studio's start step.

## D-P3b. Review the wording of the repeat-mistake nudge
- State: after the same kind of wrong answer twice in one practice session, the lab shows one plain sentence and a button for the item's next support (`access-practice-lab/src/acc/feedback/miss-feedback.js`, `FAMILIES`). The five sentences are lab-team wording, not item-author text, and have had no human review. Tags with no matching family get a generic sentence (about half of the 200 bank tags). The sentences are English only and marked `lang="en"`.
- Options: (a) you read the five lines and the generic one and edit them; (b) have item authors write a line per tag.
- Recommendation: (a) now. (b) only if you want per-tag nudges; it is 200 short lines.

## D-P3c. Spanish drafts added in Phase 3
- State: Spanish headings and labels on the "Your next step" tile (`class/next-step-ui.js`) and the "5 minutes tonight" card (`family/tonight.js`) are a machine-assisted draft with an `ES-REVIEW` marker. The card's talk prompt, sentence start and Spanish activity title are existing authored text (Talk Table, `es-guide.json`), which carry their own "needs native review" notes.
- Recommendation: add both files to the next native-speaker review pass.
## D-P2C-1. Tagged PDF files from the Document Studio
- State: the Studio now downloads a real PDF built on the device with the vendored pdfmake 0.2.20 (`doc-pdf.js`). pdfmake 0.2 writes no structure tags, so that file has selectable text, a set language and title, repeating table header rows and no orphan headings, but screen readers get no heading or table roles. The "Print or save tagged PDF" button (browser print) is the route to a tagged file, and the UI says so. Whether a given browser tags its print-to-PDF output was not checked here.
- Options: (a) keep as is; (b) replace the vendored pdfmake with a release that writes tags (pdfmake 0.3 line) and turn tagging on, then re-run the PDF checks in `tools/access-predict-reports.test.mjs` plus a PDF/UA checker; (c) drop the downloadable PDF and keep only print.
- Recommendation: (b) when a pdfmake 0.3 build is vendored; it is a new third-party code drop, so it needs your approval and a supply-chain look. Until then (a).

## D-P2C-2. Native review of the Spanish family conference sheet
- State: the Spanish in `doc-strings-report.js` and the family sections is written for adults in the "ustedes" register of `docs/family-homework-v3/es-style-guide.md`. No native speaker has read it. Documents carry `meta.esReview: "needs_review"` and the Studio shows a notice when Spanish is selected.
- Options: (a) a bilingual colleague reads the strings in `doc-strings-report.js` and the family sentences in `doc-strings.js` before use with families; (b) use the existing `npm run export:family-spanish-review` reviewer flow if it can take these strings.
- Recommendation: (a) before the sheet goes home. Nothing in the product claims review.
## D-ACT-1. Group-targeted assignment needs an audience field
- State: the class contract (`shared/class-platform/contract.js`, `validateSettings`) stores assignments class-wide. There is no audience, group or student field on an assignment. The only per-student setting is `support` (A/B/C starting stage per domain), which is a new fact about each student held on the class server.
- What shipped: the Act view assigns to the whole class and says so in the confirmation. Group kits are printed or shared separately; the teacher tells the group which activities are theirs.
- Options: (a) add an optional `audience: [studentId]` to assignments (additive contract change, a migration-free JSON field, server-side filter in the student's assignment list, tests); (b) use `support` to steer group members (sends a stage per student, which is new student data on the server); (c) keep class-wide.
- Recommendation: (a), because it sends only existing student ids that the class already holds. It touches the class contract and the student assignment list, so it needs your go-ahead.

## D-ACT-2. Which resources count as assignable
- State: only lab activities (`content/index.json` rows) and BCPSS Language Studio / Writing Lab items are offered as assignments, because those are the ones the student side already matches and marks done. TWR sets, Talk Table prompts, sentence-building packs and frames are linked as teaching resources but not assignable. The Scaffold Studio layer (`content/scaffold/release.json`, `studentRelease: false`) is not linked at all.
- Options: (a) leave as is; (b) teach the class assignment list to recognise TWR set paths so completion marks work; (c) release the Scaffold Studio layer.
- Recommendation: (a) until (b) is tested on student devices.

## D-P1A-1. Compliance wording on the public privacy pages needs your or the district's review
- State: `about/privacy.html` used to claim FERPA and COPPA "alignment" and prompt deletion, and the Practice Lab privacy page listed COPPA, FERPA and the Maryland Student Data Privacy Act as "practices" (including "data is deleted when asked" and "shown only to the student and their teacher", neither of which the code supports). Both now describe only what is stored and what is not, and say the page is not a legal compliance statement. `about/privacy-and-data` already said this. `tools/access-front-door.test.mjs` no longer requires the three law names (the old text was inaccurate); it still requires "not legal advice".
- Options: (a) leave the pages factual; (b) have the district or counsel supply approved wording, then add it; (c) restore a compliance section only after a documented review.
- Recommendation: (a) now. The questions for counsel are listed in `docs/language-page/privacy.md`.

## D-P1A-2. Outside requests the map now lists
- State: `/about/data-map/` lists every other website the pages contact. Besides what was already disclosed: Google Fonts on 5 pages (Practice Lab arcade, Family Jeopardy, two Lesson 3-2 simulator pages, Monster Math Academy CSS), a hard-coded Cloudflare Web Analytics script tag on `curriculum/ai-hub/index.html`, `api.qrserver.com` in 6 files (the two planner apps send a pairing link that carries a sync code), YouTube embeds, Hugging Face (opt-in local transcript), GeoGebra, Google sign-in in the planner apps, and public data APIs in the correlation activity. Nothing was removed or added in this pass.
- Options: (a) accept and keep disclosing; (b) self-host the fonts and generate QR codes locally (no new service, removes two of the hosts); (c) remove the analytics tag from the AI hub page.
- Recommendation: (b) and (c). Each is a small change per page; (b) touches the planner apps' pairing flow, so it needs a look at that flow first.

## D-P1A-3. Spanish drafts added in the privacy work
- State: Spanish sentences added to `about/privacy-and-data`, the Practice Lab privacy page and the short Spanish note on `/about/data-map/` are machine-assisted drafts. No native speaker has reviewed them. The data map page states that.
- Recommendation: add these files to the next native-speaker review pass.

## D-P1A-4. Three Workers the map cannot describe
- State: `neft-school-hub-api`, `learning-studios` and `edupulse-gradebook-api` are called from this repository but their code and storage are not in it. The data map says "Not known" for their retention and deletion. Also not checked: whether `workbench-live`, `games-live` and the planner sync Workers are deployed, and how long `lti-worker` keeps launch records.
- Options: (a) add their source to the repository or link to it so the map and the gate can cover them; (b) confirm each by hand and record the answer in `data/data-map.json`.
- Recommendation: (b) the next time you open each Worker's dashboard.
| Id | Decision | Options | Recommendation | Shipped behaviour |
| --- | --- | --- | --- | --- |
| D-01 | Scores token signing key | New `SCORES_TOKEN_KEY` vs derive from `TEACHER_KEY` | Derive now; add dedicated secret when convenient (B-04) | Derived |
| D-02 | Third-party hosts still loaded (Google Fonts on `/access-practice-lab/arcade/`, `api.qrserver.com` for QR, Cloudflare edge analytics beacon) | Self-host fonts and QR encoder (`shared/qr/qr-code.mjs` exists) vs disclose | Self-host; disclose until done | Privacy pages disclose exactly what loads; QR uses the verified local encoder where wired |
| D-03 | Unauthenticated AI routes (`/api/teach-machine`, `/api/tutor`, `/api/study-pack`, `/api/screener-assist`, `/api/ai/daily-update`) | Require a class token or teacher key vs rate-limit only | Class token for student routes, teacher key for `daily-update` | Hardened in code only where it does not change an existing URL's answer for students; remainder logged here |
| D-04 | Recognizer for **teacher** live speech | Cloud `SpeechRecognition` vs on-device only | On-device only: `SpeechRecognition` with `processLocally` when the browser reports a local pack, else chunked on-device Whisper, else typed captions | On-device only; cloud recognition is never started |
| D-05 | Spanish and other home-language text written by a model or by this build | Publish as final vs label draft | Label draft until a native speaker reviews | Draft labels everywhere; review status in `content/languages.json` |
| D-06 | Browser translation of live captions | Chrome `Translator` API (on-device) vs server translation vs authored phrase bank only | `Translator` where available, authored bank and reviewed glossary otherwise, never a cloud call with student text | Implemented that way |
| Id | Decision | Options | Recommendation | Shipped behaviour |
| --- | --- | --- | --- | --- |
| D-01 | Scores token signing key | New `SCORES_TOKEN_KEY` vs derive from `TEACHER_KEY` | Derive now; add dedicated secret when convenient (B-04) | Derived |
| D-02 | Third-party hosts still loaded (Google Fonts on `/access-practice-lab/arcade/`, `api.qrserver.com` for QR, Cloudflare edge analytics beacon) | Self-host fonts and QR encoder (`shared/qr/qr-code.mjs` exists) vs disclose | Self-host; disclose until done | Privacy pages disclose exactly what loads; QR uses the verified local encoder where wired |
| D-03 | Unauthenticated AI routes (`/api/teach-machine`, `/api/tutor`, `/api/study-pack`, `/api/screener-assist`, `/api/ai/daily-update`) | Require a class token or teacher key vs rate-limit only | Class token for student routes, teacher key for `daily-update` | Hardened in code only where it does not change an existing URL's answer for students; remainder logged here |
| D-04 | Recognizer for **teacher** live speech | Cloud `SpeechRecognition` vs on-device only | On-device only: `SpeechRecognition` with `processLocally` when the browser reports a local pack, else chunked on-device Whisper, else typed captions | On-device only; cloud recognition is never started |
| D-05 | Spanish and other home-language text written by a model or by this build | Publish as final vs label draft | Label draft until a native speaker reviews | Draft labels everywhere; review status in `content/languages.json` |
| D-06 | Browser translation of live captions | Chrome `Translator` API (on-device) vs server translation vs authored phrase bank only | `Translator` where available, authored bank and reviewed glossary otherwise, never a cloud call with student text | Implemented that way |
| D-foundation-01 | Which languages the lab registry lists | Spanish only vs also list the languages named elsewhere (Arabic, Haitian Creole in Scaffold Studio; Mandarin, French, Ukrainian, Russian, Portuguese in the platform data) | List them with every feature off and `reviewStatus: none`, so adding one later is a data change; Spanish is the only language with features on. Family surfaces stay English and Spanish only (`data/product-decisions.json`). Say if you want the others removed | Listed, all features off |
| D-foundation-02 | Should the utterance bank blocks join the Spanish review queue | Extend `tools/lib/lp-review-build.mjs`, `shared/lp-review/targets.mjs` and regenerate `shared/lp-review/registry.generated.js` vs leave out | Register them in the lead's integration pass (shared generated file, merge conflicts if workers each do it) so a reviewer sees 168 pending Spanish lines | Not registered; state is `draft` in the block and `draft-unreviewed` per line |
| D-foundation-03 | Spanish bridge wording | Keep masculine forms (listo, bienvenido, seguro) vs neutral phrasing | A native speaker chooses during review; the bridges are labelled draft | Masculine forms, flagged in `es.json` note |
| D-foundation-04 | Level bounds in `content/level-rules.json` | Authored thresholds vs calibrate on teacher-approved texts | Keep authored now; calibrate with Joel's own texts and record changes in the rules `version` | Authored, documented as planning thresholds, not WIDA data |

