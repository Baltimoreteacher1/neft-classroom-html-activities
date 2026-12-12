# Rain Garden Investigation: readiness packet (2026-12-12)

Status: **PILOT, PENDING HUMAN REVIEW.** Automated checks do not replace any sign-off below. Nothing here is a curriculum, ESOL/WIDA, bilingual, accessibility or science approval.

## Passed automatically
| Command | Result |
|---|---|
| `node tools/living-evidence/browser.mjs` | PASS: 6 stages, save/resume, delete, mic denial, 3D→2D fallback, 6 axe scans, no external requests |
| `node tools/living-evidence/audit.mjs` | 110/110: axe (wcag2a/aa/21/22aa + best-practice) on 6 stages × EN/ES/EN+ES, 44px targets, 320/390px reflow, Spanish-leakage, keyboard/focus ring, live regions, reduced motion, forced colors, 200% zoom proxy, 0 console/network errors, perf |
| `node --test tools/living-evidence/model.test.mjs` | 8/8 (includes Spanish coverage and `lang` restore) |
| `node --test tools/access-sw.test.mjs` | 17/17 |
| `node functions/access-practice-lab-prototypes.test.mjs` | see commit notes |

Performance (4x CPU throttle, throttled network, local server): load 0.6 s, 52 KB raw first-party (about 19 KB gzip), JS heap 2 MB, 0 WASM, three.js (1.27 MB) loads only after the 3D toggle, canvas disposed on return to 2D.

## Fixed in this pass
- 44px: "The Language Page" link, evidence checkboxes, recommendation select.
- 320px overflow: recommendation select and fieldset (`min-width`), EN+ES label wrapping.
- Focus ring missing on `<summary>`.
- ES/EN+ES: item titles on Inspect/Ask buttons, duplicate footer arrows, SVG label overlapping the drain ring.

## Known and remaining
- **Offline:** the pilot is online-only by design (service worker routes it to the network; commit 7a964d5d8f). Offline reload fails.
- Recommendation `<select>` truncates the selected value on 390px (native control); the full text shows when opened.
- `teacher.html` is English only. Spanish scope is the student page.
- ES mode replaces the English connectors with porque/pero/así que. The language objective is English connectors; EN+ES keeps both. ESOL reviewer to decide the default.
- Not tested: real screen readers, real Chromebook hardware, Safari/Firefox, live 401 gate in a browser (Joel to check).

## Teacher gate (no credentials printed)
`functions/_middleware.js` applies HTTP Basic Auth (realm EduWonderLab) when `isTeacherSurface()` (`functions/_lib/teacher-surface.js`) is true. The password is the Cloudflare Pages secret `SITE_PASSWORD`. Verified locally: `/access-practice-lab/living-evidence/teacher.html` → teacher surface; `/` and `/index.html` of the pilot → not. Locally `teacher.html` renders as a static page (audit axe-clean in the earlier suite) and shows the "Review pending" banner.

## Human review checklists (all PENDING)
**Curriculum (BCPSS):** [ ] `mission.js:6` provenance says alignment unverified; [ ] confirm grade 6 science fit (`mission.js:7-8` objectives, standards); [ ] confirm EPA sources (`mission.js:6`).
**ESOL / WIDA:** [ ] ELD-SC.6-8 Explain mapping (`mission.js:8`, `teacher.html:30-32`); [ ] sentence frames (`mission.js:31-35`); [ ] language support wording (`i18n.js` `disFrames`, `senFrames`, `expFrames`); [ ] stage 6 "no frames" independence.
**Bilingual EN/ES (all Spanish is MACHINE-DRAFTED):** [ ] every string in `mission-es.js` (lines 6-39) and `i18n.js` column 2. Terms to decide: *cama de cultivo* (garden bed), *desagüe* vs *sumidero* (drain), *escorrentía*, *jardín de lluvia*, *esquina baja*, *Sra./Sr.* titles, *Aplicar* (Transfer), *Taller de oraciones*; ES back-translation and regional register.
**Accessibility (manual):** [ ] NVDA/JAWS/VoiceOver pass of all 6 stages in 3 languages; [ ] live-region verbosity (`#status`, `#captions` in `player.js` draw()); [ ] `lang` attributes on mixed-language spans; [ ] Listen voices for `es-US` on school Chromebooks; [ ] switch/voice-control access; [ ] 3D mode has a 2D equivalent.
**Science accuracy:** [ ] drain/rain-garden claims (`mission.js:18-25`, `26-30`), [ ] "possible" language kept, no promise that a rain garden fixes ponding.
