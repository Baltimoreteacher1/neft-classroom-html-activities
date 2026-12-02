# Audit D: journeys and student practice (read-only)

Repo: `~/wt-site-enhancements-20261202` (branch `claude/site-enhancements`, HEAD 946b06d7b0). Nothing in the repo was edited. No server, build or deploy was run. `dist/` does not exist, so dist-based checks did not run.

## 1. Checks run (exit codes)

| Command                                        | Exit    | Result                                                                                                                                                                                                                                |
| ---------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run audit:links`                          | 0       | 6,265 HTML files, 99,391 unique internal links, all resolve. Source-only: it skips `${...}` templated links and says nothing about the live site.                                                                                     |
| `npm run validate:design-tokens`               | 0       | 17 contrast pairs, 32 colour tokens, none forbidden.                                                                                                                                                                                  |
| `node tools/validate-family-design-tokens.mjs` | 0       | 429 contrast pairs, 93 tokens, 8 rendered runs, 9,698 elements.                                                                                                                                                                       |
| `npm run validate:family-a11y`                 | 0       | 8 pages x en+es x 390/1280px, 144 states. Warnings only: drawing text under 11px in `concept-svg`, `fm-hero__home`, `hw-visual-svg` (see `docs/family-homework-v3/a11y-manual-checks.md`). It drives a headless browser (about 167s). |
| `validate:dist-file-budget`                    | NOT RUN | needs `npm run build`. Config: `tools/validate-dist-file-budget.mjs` fails above 19,000 files, warns from 18,500 (Pages limit 20,000).                                                                                                |
| `npm run audit:a11y`                           | NOT RUN | needs a live URL or server (`scripts/audit-a11y.mjs`).                                                                                                                                                                                |

`docs/class-platform.md` names 19 files. All 19 exist.

## 2. Journeys (by code reading)

### Student

- Entry is the Language Page home. `views/home-start.js` `startHTML` gives one primary action, a grade ruler, "Next Recommended Unit" and shortcuts. `quick-start.js` "Jump in" gives 5-activity sets (`SET_SIZE = 5`) by skill. K to 3 get big tiles with a Hear button.
- Class join: `class/join-prompt.js` has code and nickname, `?join=` / `?class=` prefill, QR scan (`class/qr-scan.js`, BarcodeDetector), a "Practice on this device only" choice, and the student key shown once. `class/session.js` handles sign-back-in and a shared-cart sign-out.
- **Gap, verified by grep:** nothing on the home page reads the class's assignments. Only `/class` (`views/class.js:125-143`) shows To do / Done. After joining, the student sees a "Saved to <class>" chip and then has to know to open `/class`.
- Unverified: whether the assignments list survives a reload before the next sync. `class/link.js:92-95` keeps it in a module variable.
- Grade cards show "coming soon" (`views/home-start.js:174-178, 319-323`). A student can pick a grade with no content. I did not check which bands are not ready.
- Scaffold Studio (four-step fade, tap-to-hear word popovers, say-it-first rehearsal) is **off for students**. `content/scaffold/release.json` has `studentRelease: false`, with two pilot units (`growing-things`, `energy-inventions`). `scaffold/runtime.js:20` shows it to teachers and preview only.

### Teacher

- Hub: `access-teacher/index.html` loads 7 module scripts and 13 stylesheets. The class panel is the same module as `/class/teacher` (`access-teacher/class-panel.js`).
- **Dead end for any teacher other than Joel, as far as I can verify:** `functions/_lib/language-page.js:200` sets `LAB_HOST_OPEN = true` (no password). But creating a class needs the site `TEACHER_KEY` (`functions/api/class/[[path]].js:362-363`, `shared/class-platform/client.js:209`, `access-practice-lab/src/class/roster-panel.js:46,78,101-112`). The UI asks for "Teacher key (this tab only)" with no way to get one. I did not check how keys are issued.
- The teacher dashboard summary is counts only (`shared/class-platform/contract.js` `SUMMARY_FIELDS`). It has no speaking or self-check field, so the teacher sees speaking work only on the student's device or through a shared recording.

### Family

- Languages: English, Spanish, and bilingual (`access-practice-lab/FAMILY.md`). `functions/_lib/language-registry.js` lists exactly one live language, `es`. FAMILY.md says the insides of studios, missions, worlds, tests and the recorder labels stay English. I did not re-verify that list against current code.
- Surfaces: `/family` planner (5/10/15 minutes), `src/family/today.js` (a ten-minute plan), the BCPSS weekly plan (`family/bcpss/family-plan-view.js`, 3 sittings of 10 minutes or less, EN+ES side by side), coaching lines (`content/family-coach.json`, 3 variants per slot, EN+ES), and text tips of 160 characters or fewer (`bcpss-teachers/family-tips.js`).

## 3. Accessibility, design, speed

- **Focus:** 74 CSS rules in the lab, teacher hub and lp use `outline: none|0`. 60 have no replacement in the same rule. I sampled them. Most are programmatic-focus headings (`tabindex=-1`). The rest put the ring on a child or parent: `journey-scene.css:198` (.sc-hot-glyph), `wayfinding.css:413` (.xp-card:has), `language-labs-lab.css:598` (slider thumb). Two not verified: `ds.css:2175` (`.prep-act-title a:focus-visible`) and `wayfinding.css:709` (`.grade-select select`; a `:focus-within` rule exists at line 696).
- **Reduced motion:** `ds.css:1623` kills all animation globally, and `comfort.js:137` has a "Calm motion" toggle. Three CSS files animate without their own rule: `acc-engine.css` (:686, :799), `studios.css:1070`, `reader.css:139`. They are covered only when `ds.css` loads on the page, and the lab shell loads it as critical CSS (`index.html:75`). The teacher hub also links `ds.css`.
- **Labels and alt text:** I found no `<img>` without alt in static HTML (about/, families/, access-teacher/, lp home and practice) or in JS templates. Sampled teacher `<select>`s are wrapped in `<label>` (`access-teacher/activity-downloads.js:55-76`). This is a sample, not exhaustive.
- **Design consistency:** 97 inline `style="...#hex"` uses in 27 lab JS files (top: `views/access-prep.js` 16, `studios/speaking-sparring.js` 7). One is on the student home: `views/home-start.js:303-309` hard-codes `#eaf4f4` and `#1fa6a2`. 110 `ES-REVIEW` markers in 21 files mark Spanish not yet reviewed, including that same home block. `validate:design-tokens` does not catch inline styles in JS.
- **Speed:** `access-practice-lab/index.html` is 216 KB (31 KB gzip). It includes an 184 KB import map with 1,659 entries and 126 preload links. `access-teacher/predictive/` is 135 files and 1.6 MB, with one module entry (`app.js`, 27 static imports) and no JS file over 60 KB. Import waterfall depth is unverified. Large data files: `content/reading-room/lessons.json` 2.6 MB, `content/alignment-index.json` 1.9 MB, `content/es-strings.json` 972 KB. I did not trace which load eagerly on student routes.
- **Low bandwidth:** zero matches for low-bandwidth, save-data or effectiveType in the lab, lp, shared, teacher hub and functions. There is offline support (`sw.js` 186 KB, `sw-unit-packs.js`, `offline/manifest-g3-5.js`, `offline/manifest-g6-8.js`), but no low-data mode.

## 4. Practice candidates: what exists and the gap

### (a) Scaffolds that fade as a student succeeds

- **Exists, live:** Quest ladder rule `quest/pathway.js` `suggestRung`. Two strong runs in a row at one rung moves down one step. Two help requests in a row moves up. The teacher can pin or turn fading off. Used by `views/quest.js:151`. "I need more help" never counts as an error.
- **Exists, dark:** the Scaffold Studio four-step view (`scaffold/fading.js`) and a per-unit, per-domain profile (`scaffold/profile.js`: `recordRun`, `outgrown`, `fadeProgress`). `suggestStep` is exported but called nowhere. The initial step is just the saved dial (`scaffold/runtime.js:29-30`). All of it is behind `studentRelease: false`.
- **Exists, teacher-only:** `acc/adapt/mastery.js` `fadeAdvice` ("fade", "try-independent", "return-supports", "keep"), shown in `access-teacher/acc-insights-panel.js:11,49-58`. Item practice (`acc/engine/canvas.js`) records `attempt.tier` (supports opened) but the student never sees a fade suggestion.
- **Gap:** student-facing fading in the main item practice, and `suggestStep` is unused. Releasing Scaffold Studio is a content-approval step (`tools/validate-scaffold-content.mjs` fails the build if content is not approved), not code.
- **Effort:** M to feed on-device evidence rows into `fadeAdvice` and default supports closed or open. Releasing the Studio: S in code, blocked on human content approval.

### (b) Speaking rehearsal: record, listen back, self-check, teacher rubric, recordings stay on device

- **Mostly exists, live.**
  - `views/speak.js` runs plan, rehearse, record, listen back, review, re-record.
  - `recorder.js`: takes live in the tab as object URLs and are never uploaded.
  - `audio-store.js`: IndexedDB, only when the learner presses "Keep for my teacher", max 12.
  - `lang/rubrics.js` and `rubricHTML`: a student self-review, plus a teacher conference review (`speak.js:564-600`, saved on the device, criteria `lc/vu/lctl`, practice bands early/building/strong, explicitly not WIDA).
  - Item-level speaking has a self-check checklist saved as reflection evidence (`acc/engine/canvas.js:376-392`) and a state machine with optional prep time and two takes (`acc/audio/speaking-machine.js`).
  - Sharing a recording to the class is optional and per clip (`class/voice.js`, D1 BLOB, 30 days).
- **Gap:** the teacher sees rubric and self-check only with the student's device in hand. Showing it in the class dashboard needs a new `SUMMARY_FIELDS` field, which is new data sent to the server. Out of scope.
- **Effort:** S for small polish (for example, a link from the item-level checklist to the Speaking Studio conference view). Little student benefit left.

### (c) Better per-item feedback from existing reasons and misconception data

- **Exists:** the bank has 320 items across 40 files. All 87 choice items (17 multiple-choice, 19 multiple-select, 51 listening) have a `distractors` note per wrong option and a `meta.misconceptions` tag (validated by `acc/content/item-meta.js:56-57`). 160 items have an `explanation` (all non-speaking, non-constructed). Wrong-answer feedback shows the note for the option the student chose (`canvas.js:369`). Correct feedback shows the explanation. Constructed writing gets rule-based observations.
- The misconception tag is stored (`acc/engine/persist.js:121`) and counted for teachers (`acc/analytics/evidence.js:177`). **The student never sees it, and a repeated misconception is not detected.**
- 73 items (dropdown 16, matching 20, ordering 20, drag-drop 17) have only an explanation. A wrong answer gets "x of y parts are correct" or "Look again at the evidence" (`canvas.js:370-374`). I did not verify what `score.detail` holds for ordering and matching.
- Authored notes are marked `data-i18n-skip`, so they are English only.
- **Gap:** per-part feedback for the 73 non-choice items. A "you picked this reason before" message when the same misconception tag repeats. Showing the correct option's reason on a second miss.
- **Effort:** S for the repeat-misconception message and reason-on-second-miss. M for per-part hints on ordering and matching, if `score.detail` has the data. Authoring new per-pair notes is L and needs content work.

### (d) One-tap class entry, clear next step, short sessions, visible progress

- **Exists:** join card on home (code and nickname, `?join=CODE`, QR scan, device-only choice). `/class` shows assignments with To do / Done. Quick Jump-in 5-activity sets. Progress ring component (`scaffold/components.js progressRingHTML`). Weekly goal and word-goal modules exist (`word-goal.js`). I did not verify how prominent progress is on the student home.
- **Gap (verified):** the home front door does not show "your teacher assigned N, start the next one". Joining ends on a chip and a key notice. Not one-tap to an assigned activity.
- **Effort:** S to M. Read the cached class assignments and the `languageSummary` done set (`class/link.js`) and add one tile to `frontDoorHTML`. No new data or endpoint. First check that assignments persist across reloads (`class/link.js:92-95`).

### (e) Family 5-minutes-at-home prompts in supported languages

- **Exists:** 5/10/15-minute planner options (`src/family/state.js MINUTES`, `planner.js`). The smallest fixed plan is ten minutes (`family/today.js`). The BCPSS weekly plan is three sittings of 10 minutes or less, with tasks over 10 minutes split across days and risky tasks screened out. EN+ES coaching lines. 160-character text tips.
- **Languages:** Spanish only live (`functions/_lib/language-registry.js`). Another language needs reviewed translations (a reviewer rule is in the registry), so it is not buildable without new content work.
- **Gap:** no single "5 minutes tonight" card. A caregiver chooses a time and then gets a plan.
- **Effort:** S to M. Reuse the `today.js` content pools (`bandRows`, `loadTalkTable`) and the coach lines in a 5-minute variant. English and Spanish only.

## 5. Ranking and recommendation

| Rank | Candidate                                                | Effort   | Teacher time saved                                          | Student benefit     | New data or services?                       |
| ---- | -------------------------------------------------------- | -------- | ----------------------------------------------------------- | ------------------- | ------------------------------------------- |
| 1    | (d) assignments on the home front door                   | S-M      | High (fewer "what do I do?" interruptions on a shared cart) | High                | None                                        |
| 2    | (c) feedback from existing misconception and reason data | S-M      | Medium (less reteaching of repeated errors)                 | High                | None                                        |
| 3    | (e) 5-minute family card, EN+ES                          | S-M      | Medium (fewer family questions)                             | Medium              | None                                        |
| 4    | (a) student-facing fade in item practice                 | M        | Medium                                                      | Medium-high         | None, but reads on-device evidence          |
| 5    | (b) speaking rehearsal                                   | S polish | Low                                                         | Low (already built) | Dashboard visibility would need a new field |

**Build: (d), (c), (e).** All reuse authored data and on-device state. Run (a) next. Releasing Scaffold Studio needs a human content approval before any code matters.

## 6. Not verified

- Live rendering, console errors and the live site (no server or browser session was run, other than the family a11y gate).
- Which grade bands show "coming soon".
- How teacher class keys are issued.
- Contrast on the live pages beyond the two token validators.
- Import waterfall depth and which large JSON files load on student routes.
- What `score.detail` contains for ordering and matching items.
- Whether assignments persist across a reload.
