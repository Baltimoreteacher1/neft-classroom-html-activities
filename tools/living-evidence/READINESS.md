# Rain Garden Investigation: readiness packet (2026-12-12)

Status: **PILOT, PENDING HUMAN REVIEW.** Automated checks do not replace any sign-off below. Nothing here is a curriculum, ESOL/WIDA, bilingual, accessibility or science approval.

## What changed (student-facing redesign, 2026-12-12)
The first release was a dense dashboard. It is replaced by a scene-first mission:
- One illustrated scene per step (`art.js`, pure SVG, no libraries). Clues are glowing buttons placed on the picture (with a list equivalent under it). Garden view and a Side view that shows the bed higher than the puddle.
- One primary action per screen (fixed Next/Back bar), a 6-step trail, and Luma (existing `lp/assets/luma` avatar, lazy, hidden if it fails to load) giving one short line per step.
- One language at a time. Spanish or English shows first; a small "In English / En español" reveal shows the other. EN+ES in Settings shows both.
- Chat bubbles for the Ms. Rivera conversation; colour-coded because/but/so cards with tap-to-add word chips; picture-supported next-step cards; a printable case file.
- Settings, Delete my work and the teacher link moved into a Settings menu. The 2D/3D toggle and three.js (1.27 MB) are removed. Scores, timers and streaks: none.

## Passed automatically (local server sending production `_headers`)
| Command | Result |
|---|---|
| `node tools/living-evidence/browser.mjs` | PASS: six stages, clue pins, chat, word chips, next-step picks, case file, save/resume, language, delete, mic denial, no-audio, 390px, axe on all stages and teacher.html |
| `node tools/living-evidence/audit.mjs` | 107/107: axe (wcag2a/aa/21/22aa + best-practice) on 6 stages × EN/ES/EN+ES, 44px targets, 320/390px reflow, Spanish-leakage, keyboard/focus ring, live regions, reduced motion, forced colors, 640px zoom proxy, 0 console/network errors, perf |
| `node --test tools/living-evidence/model.test.mjs` | 8/8 (includes an old saved `mode` field being dropped on restore) |
| `node --test tools/access-sw.test.mjs` | 17/17 |
| `node functions/access-practice-lab-prototypes.test.mjs` | 6 checks pass |
| `npm run validate:no-purple` | 0 findings on changed surfaces |

Performance (4x CPU throttle, throttled network): load 0.9 s, 83 KB raw first-party (about 29 KB gzip), JS heap 2.3 MB, 0 WASM, no three.js. Luma loads lazily after first paint.

## Known and remaining
- **Offline:** online-only by design (service worker routes the pilot to the network). Offline reload fails.
- `teacher.html` is English only. Spanish scope is the student page.
- ES mode shows the English connectors only inside the "In English" reveal, while the sentence cards use porque/pero/así que. The language objective is English connectors; ESOL reviewer to decide the default.
- Luma uses the shared avatar; no new Rive asset was authored for this pilot (Rive editor connection was unavailable).
- The earlier shipped version (build 39fd7dc77) is the dashboard layout. This redesign is **not deployed** until Joel has seen it and approves.
- Not tested: real screen readers, real Chromebook hardware, Safari/Firefox, live 401 gate in a browser (Joel to check). No student has used this version.
- The Pre-Deploy Gate runs for the earlier push were cancelled (superseded), so no green CI result exists for that commit.

## Teacher gate (no credentials printed)
`functions/_middleware.js` applies HTTP Basic Auth (realm EduWonderLab) when `isTeacherSurface()` (`functions/_lib/teacher-surface.js`) is true. The password is the Cloudflare Pages secret `SITE_PASSWORD`. Verified locally: `/access-practice-lab/living-evidence/teacher.html` → teacher surface; `/` and `/index.html` of the pilot → not. Locally `teacher.html` renders as a static page (audit axe-clean in the earlier suite) and shows the "Review pending" banner.

## Human review checklists (all PENDING)
**Curriculum (BCPSS):** [ ] `mission.js:6` provenance says alignment unverified; [ ] confirm grade 6 science fit (`mission.js:7-8` objectives, standards); [ ] confirm EPA sources (`mission.js:6`).
**ESOL / WIDA:** [ ] ELD-SC.6-8 Explain mapping (`mission.js:8`, `teacher.html:30-32`); [ ] sentence frames (`mission.js` sentence frames and `chips`); [ ] language support wording (`i18n.js` `disFrames`, `senFrames`, `expFrames`); [ ] stage 6 "no frames" independence.
**Bilingual EN/ES (all Spanish is MACHINE-DRAFTED):** [ ] every string in `mission-es.js` (including the new `chips`) and `i18n.js` column 2 (95 keys, including Luma lines and praise lines). Terms to decide: *cama de cultivo* (garden bed), *desagüe* vs *sumidero* (drain), *escorrentía*, *jardín de lluvia*, *esquina baja*, *Sra./Sr.* titles, *Aplicar* (Transfer), *Taller de oraciones*; ES back-translation and regional register.
**Accessibility (manual):** [ ] NVDA/JAWS/VoiceOver pass of all 6 stages in 3 languages; [ ] live-region verbosity (`#status`, `#captions` in `player.js` draw()); [ ] `lang` attributes on mixed-language spans; [ ] Listen voices for `es-US` on school Chromebooks; [ ] switch/voice-control access; [ ] clue pins have a list equivalent (`views.js` tray) and the picture description (`#view-description`) reads well.
**Science accuracy:** [ ] drain/rain-garden claims (`mission.js:18-25`, `26-30`), [ ] "possible" language kept, no promise that a rain garden fixes ponding.

**Student walkthrough (pending, needs a real 6th-grade ESOL student):** [ ] can a student say what to do on the first screen within 5 seconds; [ ] do the glowing pins read as tappable; [ ] is Luma speech helpful or distracting; [ ] is the Side view understood as "heights".
