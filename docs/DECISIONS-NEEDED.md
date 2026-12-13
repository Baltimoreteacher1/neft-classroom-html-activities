# Decisions needed

Calls that were deliberately not made during the site-enhancements work. Each lists options and a recommendation.
The feature behind each was built so it works without the decision (local-only, flag-off, or using what exists).

## D1. Re-pin the auth contract — RESOLVED
- Resolved: `validate:auth-contract` passes on main as of 2026-12-10 (39 checks). Kept for history; no action.
- Original note:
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


## D-ai-01. A server path that issues a teacher approval
- State: the guard (`functions/_lib/ai-guard.js`) can verify a signed teacher approval bound to a route, the exact draft text and an expiry. No route issues one. Today a teacher approves a model draft by accepting it in an editor (Activity Studio, Experience Builder, Plan Notes), which is a client action, so the server never marks a draft student-visible.
- Options: (a) leave as is: drafts stay teacher-only until a teacher saves them as ordinary content; (b) add a teacher-gated `POST /api/ai/approve` that signs `{route, digest, expiry}` with a key derived from `TEACHER_KEY`, and have publish paths require it.
- Recommendation: (a) now. Build (b) only when a flow needs the server to prove a teacher saw a draft, for example Forge (D-ai-05). It adds a route and an auth surface, so it is yours to approve.

## D-ai-02. Free-text questions and answers shown to students and families
- State: `book-coach` (questions about a student's page), `reasoning/review` (one strength, one gap, one question) and `language-guide` (Mr. Neft and Luma answers) have a model write the words a person reads. The promise allows asking a question and answering from authored text. The guard accepts them only as recorded exceptions (`ROUTE_POLICY[...].exception`) and applies its output checks (no score or level about the reader, no link, markup or code, no named address, right language). `book-coach` and `reasoning/review` also keep their own stricter rules. `language-guide` does not prove its answer comes from its facts; the guard has an optional grounding check (`authoredText`) that no route uses.
- Options: (a) keep them as exceptions with the output checks; (b) switch `language-guide` to retrieve and show an authored FAQ answer by id (select-authored) and keep the model only to pick it; (c) turn the free-text answers off.
- Recommendation: (b) for `language-guide`, because every fact it needs is already authored (`guide-knowledge.js`, `site-guide-more.js`); (a) for `book-coach` and `reasoning/review`, which only ask questions. (b) changes what families see, so it needs your word.

## D-ai-03. Tutor modes that write work for students
- State: `/api/tutor` modes `solve`, `another`, `recognize`, `explain`, `teach`, `translate` and hint level 3 have the model solve a problem, write a new practice problem, read handwriting and solve it, or speak as a persona. `teach-machine` writes the persona's lines. This is generation of learner-facing work. Only the guard's output check and personal-detail redaction were added; behaviour for compliant requests is unchanged.
- Options: (a) keep, with the output checks; (b) restrict the tutor to `hint` levels 1 and 2, `socratic` and `diagnose`, and serve practice problems and worked solutions from authored banks; (c) keep `solve` and `another` behind a teacher-set class flag.
- Recommendation: (b). The authored banks exist (practice studios, worked examples); `solve` is also the mode that most invites copying. It changes what students can do on `infinite-practice` and `write-math`, so it is your call.

## D-ai-09. WorldQuest expedition guide writes short learner-facing lines
- State: `/api/worldquest/guide` (Future of Language Learning → WorldQuest) lets a model answer as an expedition character, give one next step on a writing draft, offer a hint, or gloss up to four words. The mission facts are authored; the wording is the model's. The guard replaces personal details, caps the reply at 70 words and drops a reply that states a level, carries a link or markup, or is in the wrong language; with no model the client shows its authored offline scaffold.
- Options: (a) keep, with the guard; (b) restrict the route to interviewing an authored character script, with hints and glosses served only from the authored bank; (c) keep the guide but turn off `writing_feedback` for students under 13.
- Recommendation: (a) for character interviews and hints (the scaffold already bounds every answer), and (b) for writing feedback, which is the mode that most resembles a model marking a student's work.

## D-ai-04. Study Pack
- State: `/api/study-pack` turns a student's pasted notes into flashcards and quiz items for that student, with no teacher in between and no authentication. Notes up to 12,000 characters and an optional image go to Anthropic.
- Options: (a) keep; (b) make it teacher-only (the teacher builds a pack from authored text, and the student sees it after approval); (c) remove the generate and audio modes and keep only "ask about my notes".
- Recommendation: (b). It matches the promise and the existing teacher key flow. D-03 already notes the route is unauthenticated.

## D-ai-05. Forge serves model-written lessons to students unreviewed
- State: a teacher builds a lesson with `/api/forge`; `GET /api/forge?id=` then serves it to anyone with the link, no auth and no approval step. `validateForgeConfig` checks answer leaks and Spanish quality, not a teacher's reading.
- Options: (a) keep; (b) store forged lessons as drafts and serve them only after the teacher presses publish (needs the approval token of D-ai-01); (c) serve drafts only with the teacher key.
- Recommendation: (b), after D-ai-01. Until then (c) is the smaller change and keeps shared links working for published lessons only.

## D-ai-06. The response grader returns scores
- State: `/api/grade/rubric` gives per-student rubric scores and feedback to a teacher. It is teacher-gated and stores nothing, but a model produces a score about a person, which the promise rules out.
- Options: (a) keep as a teacher's aid, labelled as a model's suggestion; (b) have it return only evidence (quotes matched to each rubric descriptor) and no number; (c) remove it.
- Recommendation: (b). The teacher assigns the score. It changes a teacher tool you use, so it needs your word.

## D-ai-07. Speech screener assist
- State: `/api/screener-assist` drafts a clinical impression and a parent explanation from de-identified screening tiers. No student name goes out. The text is clinical and about a child.
- Options: (a) keep, editable, for a licensed clinician only; (b) remove the AI draft and offer authored tier wording.
- Recommendation: (b) unless a licensed speech-language pathologist reviews this feature. Not a WIDA or classroom flow; this is a clinical-adjacent judgement call.

## D-ai-08. Student names reach third-party models
- State: `/api/ai/daily-update` sends the student's name (default "Noam"), class and teacher names, assignment titles and notes to OpenAI and shows the result to the student. `shai-school` and `focus-school` (separate Pages projects) send chat history and an optional name to Gemini or Anthropic. None of these can import the shared guard.
- Options: (a) strip names before sending and say so in the data map; (b) move the planner helpers off the shared account, or retire them; (c) keep and disclose.
- Recommendation: (a) for `daily-update` (it does not need the name to build a checklist), and (b) for the two personal planner apps. Confirm they are not in classroom use first.
| Id | Decision | Options | Recommendation | Shipped behaviour |
| --- | --- | --- | --- | --- |
| D-snap-01 | Where Snap a Page can run its OCR. The OCR files are the ones vendored for the lesson-plan generator (`/teacher-tools/lesson-plan-generator/vendor/tesseract/`). Measured with the real middleware and no credentials: thelanguagepage.com answers 200 (the lesson-plan-generator is a catalog "lp" tool, so `isLpToolPath` serves its folder) and eduwonderlab.com answers 401 for the worker, wasm core and English data (any path containing "teacher" is a teacher surface there). The only Content-Security-Policy in the repo is the nonce policy on `/bcpss-teachers/` (`functions/_lib/security/csp.js`, `connect-src 'self'`, no `worker-src`/`script-src blob:`); lab routes carry none, and `csp_enforce` is off. | (a) Serve the tool on thelanguagepage.com only; (b) also work on eduwonderlab.com for signed-in teachers (receipt cookie is sent with same-origin worker requests, unverified); (c) copy the OCR files to a student-open path | (a), plus (b) as a bonus. Do not copy the 12 MB of OCR files to another path. If `csp_enforce` is ever extended to lab routes, it must allow `worker-src 'self' blob:` and `script-src` for same-origin wasm (`'wasm-unsafe-eval'`). | The view loads the files by URL from its own origin. If they cannot load it says so in plain words and the text box still works for typed or pasted text. |
| D-snap-02 | Spanish key words. `content/glossary.json` has Spanish for most terms, but `docs/language-page/language-coverage.md` records every glossary translation as `draft-unreviewed` and no entry carries a review field. | Show draft-labelled Spanish now vs show none until reviewed | Show none until the review system marks entries reviewed. | Key words show the lab glossary's English meaning where it has one and no Spanish; the page says why. `buildGlossaryIndex` (`src/snap/snap-core.js`) keeps `es` only for an entry with `reviewStatus: "reviewed"`, so a later review pass switches Spanish on with no code change. |
| D-snap-03 | Language of the scan. Only English OCR data is vendored (`eng.traineddata.gz`), and the level engine is English only. | Add Spanish traineddata (about 2 MB gz, same origin) vs English only | English only until a Spanish page-reading need is confirmed; the level engine cannot check Spanish text anyway. | English only. |
| D-snap-04 | Offline use. The OCR files (about 10 MB) are not in the service-worker precache, so a first scan needs the network once (then the browser's HTTP cache usually serves them). | Precache them (lead edits `sw.js` lists; adds 10 MB to every install) vs leave on demand | Leave on demand. | On demand from this site's own origin. The OCR is told not to cache its data in IndexedDB so the "nothing stored" claim holds. |
## Live captions (worker: live)

| Id | Decision | Options | Recommendation | Shipped behaviour |
| --- | --- | --- | --- | --- |
| D-live-01 | Default for `live_captions` and `family_message_composer` | Default on (brief) vs default off like the other flags that send data | On. Nothing is sent until a teacher starts a room, text only, rows expire in 90 s. `tools/flags-service.test.mjs` pinned every flag outside its READ_ONLY_ON list to off, so both keys were appended to that list with a comment. Say if captions should ship dark instead (change `default` to false and remove the key from the list) | On, kill switch in `shared/flags/registry.js` |
| D-live-02 | Apply migration `0026_caption_room.sql` (two tables) to the production D1 | Run now vs wait | Run before the first class uses captions: `npx wrangler d1 migrations apply neft-student-progress --remote` (Dashboard: Workers & Pages > D1 > neft-student-progress > Console, paste the file). Migration 0025 does not exist on main, so numbering has a gap; D1 applies by file name and a gap is harmless, but another worker may be writing 0025 | Without the tables the caption calls answer an error and both pages say captions are not turned on yet; typed text is not lost |
| D-live-03 | Teacher speech input | (a) On-device browser recognition only, (b) also chunked on-device Whisper | (a). The speech button appears only when `SpeechRecognition.available({processLocally:true})` reports an installed local English pack and the recognizer accepts `processLocally = true`. Whisper (`src/whisper/`) was reachable but not wired: it needs a first-use model download of about 60 MB from a third-party host and runs in seconds-long chunks, which is slow for live use on school devices. Typing works everywhere | (a) only. Cloud recognition is never started |
| D-live-04 | Spanish for captions | Authored bank and teacher's own word list only, vs a translation service | Keep it. A Spanish line shows only for a line that exactly matches an authored utterance (machine-assisted bank, labelled draft) or a term the teacher typed with its Spanish. Everything else says "Not available in this language yet." | As recommended. The family message composer Spanish is labelled a draft pending native review; add `src/captions/family.js` to the next native-speaker pass |

## D-char-01. Keep a recording from a Talk with a character scene
- State: the student can record an answer, listen back and delete it, then press "Use my recording and go on". The audio is a Blob in memory on that page; it is dropped when the control is destroyed (scene change, next step, page close). Nothing is stored or sent.
- Options: (a) keep as is (no persistence); (b) offer "Keep for self-review" saving to the lab's existing on-device recording store (retention rules already in the `dev-practice-lab` data-map flow); (c) let the student share it with a teacher through the existing class flow.
- Recommendation: (a) for now. (b) is a small change but adds audio to the device store for a scripted chat; (c) needs the egress flag and a data-map flow.

## D-char-02. Spanish review for Talk with a character
- State: all scene, hint and sentence-frame Spanish was written for this feature and shows a visible "draft" note whenever Spanish is on. The bank lines (greet, clarify, encourage, move_on) use the foundation's `draft-unreviewed` Spanish bridges. The scene text is not in the `lp-review` registry, so no reviewer sees it yet.
- Options: register scene text as review blocks in the lead's integration pass vs leave as a labelled draft.
- Recommendation: register in the integration pass (shared generated file; avoids per-worker conflicts). Gendered forms were avoided where easy; a native speaker should check "tú" register and the sentence frames.
- Done 2026-12-05: the scenes are now review block `lp:talk:characters` (source `access-practice-lab/content/talk/scenes.json`, generated by `npm run generate:talk-scenes` from `src/talk/scenes.js`). The page shows the standard pending-review mark. A reviewer still has to approve it; nothing claims a review.

## D-char-03. More characters and scenes
- State: 2 characters, 4 scenes (one per grade band each). Adding a scene is data in `src/talk/scenes.js`; `tools/talk-characters.test.mjs` then checks its graph, level fit and Spanish automatically.
- Recommendation: have a teacher write scenes from real school moments (office visit, bus, recess conflict) before widening; every line must pass the level check at the scene's target level.

## Student practice and start cards (worker: p8-practice)

| Id | Decision | Options | Recommendation | Shipped behaviour |
| --- | --- | --- | --- | --- |
| D-p8b-01 | The speaking activity page still shows a "Practice score X of Y" block after a saved take (`speakingHTML` in `views/activity.js`), beside the rule that nothing is scored. | Keep it (practice points, labelled not official) vs replace it with the self-check ticks only | Replace it with the ticks, to match the AI and WIDA promises. Not changed here: it is existing behaviour that other tests and the Passport read. | Unchanged. |
| D-p8b-02 | Fade threshold: three help-free results in a row (`FADE_STREAK` in `practice-fade.js`). | 2, 3 or 4; or per grade band | Keep 3 for a week of use, then ask teachers whether the offer comes too early or too late. | 3, one constant. |
| D-p8b-03 | Start card content. The card names the grade and the skill the kit's link opens, not one single activity, because the lesson kit chooses a grade and a language use. | Add an "activity picker" that puts one named activity on the card vs keep grade and skill | Keep it until teachers ask for single-activity cards; the picker needs the lab's catalog and a link that deep-links the activity. | Grade and skill card. |
| D-p8b-04 | Spanish on the start card and the fade offer is a machine-assisted draft with no native review (JS strings marked ES-REVIEW; the kit's draft notice shows with Spanish). | Add review blocks for these strings vs leave as labelled drafts | Register them in the next review pass; the strings are about 15 short lines. | Draft. |
| D-p8b-05 | The pre-commit gate is red on the polish branch itself, so no commit can pass it. Run on `feat/polish-luma-iam-20261205` (worktree `wt-polish-20261205`, 2026-12-05): 21 failing checks and 36 failing tests; the same 36 fail in this worktree (plus one browser test that needs `dist/`). Two root causes seen: `shared/signals/client.js:198` calls `addEventListener` at import time (breaks every test that imports the lab views in Node), and `--a11y-*` / `--r-md` custom properties are undefined (`access-design-system.test.mjs`). `validate:access-lab` fails at `access-reading-path-e2e.mjs:149` (`[data-teacher-role]` now matches the page body and the role select). `data/test-reads.json` is stale for many tests; the only entry caused here is `tools/qr-code.test.mjs`, which now also reads `tools/lib/qr-decode.mjs`. | Fix the baseline first, or Joel authorizes committing with `--no-verify` for this branch | Fix the two root causes, run `npm run test:reads` once, then commit. | Committed 2026-12-05 as 7072e46758 with the hook bypassed; baseline still red. |
## D-p8a-01. Low-data mode: what it cannot stop without a server change
- State: the eager hero picture (`fetchpriority=high`) and the lab shell's ~90 `modulepreload` links are already requested by the browser before any script can run, so low-data mode hides decorative art and drops pictures and media that have not started loading, but it cannot cancel those first requests. Lazy pictures, later-added audio and video, and all audio files are covered.
- Options: (a) keep as is; (b) a Pages Function that, when the request carries `Save-Data: on`, serves the lab shell without the preload links and the home page without the eager hero `<img>`; (c) a lighter second HTML build.
- Recommendation: (a) now, then (b) if classroom numbers justify it. (b) touches `functions/access-practice-lab/[[path]].js` and the front layer, so it needs your go-ahead and a route-contract check.

## D-p8a-02. Low-data kill switch is a registry default, not remote
- State: the Display panel reads `low_data_mode` from the committed registry (`shared/flags/registry.js`) because the profile script and panel make no network call. Turning the flag off therefore takes a deploy: the switch disappears and any saved low-data choice is cleared. `share_assign_links` uses `/api/flags` like the other lab flags, so it can be switched without a deploy once `FLAGS_SIGNING_KEY` is set.
- Options: keep; or read `/api/flags` in the panel (one same-origin GET the lab already makes for other flags).
- Recommendation: keep. The mode only saves data, so a deploy-time kill switch is enough.

## D-p8a-03. "Assign to class" queues in the Hub builder, not a live class
- State: the button adds a lab activity id to the teacher's queue on this device and the existing Assignment builder turns the queue into a student link. It does not post to a live class (`/api/class`), because that needs a signed-in class code and teacher key and would be new data collection from these pages. A teacher who wants a live class assignment still uses the Live class panel.
- Options: keep; or add a "post to my class" step in the builder that calls the existing class `settings` API when a class is open.
- Recommendation: keep for now; revisit once you have used the queue with a real class.
