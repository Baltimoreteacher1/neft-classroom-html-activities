# DISCOVERY: The Language Page "Complete Wow Pass" (Phase 0)

Date: 2026-12-08. Method: static reading of the repo only. No code was changed, nothing was run in a browser, no
Lighthouse run. Click counts below are **counted from the link graph**; **seconds are not measured yet** (see section 4).

## 0. Headline: the brief assumes a greenfield; the repo is not one

Several things the master prompt asks us to build **already exist**. Phases 3, 4 and 5 must extend them, not replace them.

| Prompt asks for | What is already here |
| --- | --- |
| LumaGuide + Rive state machine, `luma.riv` "when present", write `LUMA_RIVE_SPEC.md` | **`assets/rive/luma.riv` exists** (9,157 B, artboard `Luma`, state machine `Luma`, `watermarked:false`, in `assets/rive/manifest.json`). Contract in `lp/assets/luma/contract.js`; 49 files in `lp/assets/luma/`; `docs/language-page/LUMA.md`; Rive runtime vendored (`assets/vendor/rive-canvas-lite-2.57.1`, `rive-canvas-2.58.0`); `rive-stage.js`. |
| Museum "replace the grade-first screen" with 5 rooms | `access-practice-lab/src/views/museum.js` (256 lines) already has a grade-first screen **and** a four-room lobby (harbor, garden, observatory, word machine), room stamps, a field notebook (export/print) and hotspot "specimen" buttons. Art is in `access-practice-lab/pictures/museum/*.svg`. |
| Hotspot scenes | `+` specimen buttons inside the Museum, and hotspot scenes in `src/book/` (Book Studio). Not a reusable JSON-driven `HotspotScene`. |
| Word Garden | Only a "garden" mention in `wordlab*.js` and a Museum "garden" room. No Word Garden feature. |
| "Try it now" hero | Not present on the front page (only matches in tour/scenario data). |
| Monday Morning teacher screen | Not present (matches are unrelated text). The Hub has `command-center.js`, `hub-home.js`, `hub-tasks.js` to build on. |
| View Transitions, parallax, time-of-day | None in the lab or front layer (`startViewTransition` has zero hits). Parallax exists only in Book Studio. |

## 1. Architecture and route map

**One Pages project, one codebase, two hosts.** `thelanguagepage.com` is served from the same Cloudflare Pages
project as `eduwonderlab.com` (`docs/language-page-migration.md`). Routing is decided in
`functions/_lib/language-page.js` (host + allow-list) and `functions/_lib/lp-front.js` (front routes + CSP).

Three layers serve the Language Page host:

1. **Front layer, static, generated.** `lp/` (193 routes, `lp/routes.json`) is built by `tools/lp/build-site.mjs` from
   `tools/lp/data/` (practice sets, tools, i18n). Plain HTML + a few small ES modules, no framework.
   Routes: `/` (1), `/practice/*` (55), `/content/*` (108), `/tools/*` (13), `/access-guide/*` (10), `/about/*` (4),
   `/search/`, `/styleguide/`. Served by a Pages Function with a strict CSP (`script-src 'self' 'wasm-unsafe-eval'`,
   no third-party), `Cache-Control: no-cache, no-transform`, mic permission only on `LP_MIC_ROUTES`.
   Service worker: `lp/sw.js` (cache `lp-front-v27`, network-first pages, cache-first assets, ~60 precached files).
2. **The ACCESS Practice Lab SPA.** `/access-practice-lab/*`: hand-written ES modules (`src/main.js` 1,060 lines,
   `VIEW_LOADERS` of literal `import()`s, ~244 files in the folder, 30 MB `src/`). Shell HTML is 213 KB raw and shows
   "Loading the lab…" (`index.html:1949`). Student routes: `students`, `family-start`, `search`, `explore`, `museum`,
   `daily-discovery`, `site-guide`, plus activity routes. A dist-only rolldown bundle exists but is **default OFF**
   (`docs/language-page/js-bundle-plan.md`: first-visit acceptance numbers not all met).
3. **Teacher Hub.** `/access-teacher/` (`index.html`, `hub.css`, `teacher.js`, `command-center.js`, `hub-home.js`,
   `hub-tasks.js`, `class-panel.js`, `predictive/` = WIDA Data Studio, `tools-catalog.js`). Open (no password) on the
   Language Page host (`LAB_HOST_OPEN = true`), behind Basic auth on eduwonderlab.com.

Other mounts on the host: `/language-adventures/`, `/language-studio/`, `/learning-studios/`, `/studios/`, `/tour/`,
`/bcpss-teachers/`, `/api/class/`, `/api/bcpss/`, `/api/signals/`, `/audio/*` (R2), `/math/*`, `/engine/*`.

**Two navigation systems today.** The front layer header (`lp/index.html`): Teachers (`/access-teacher/`),
Students (`/access-practice-lab/students`), Families (`/access-practice-lab/family-start`), Find Resources
(`/access-practice-lab/search`), Help (`/access-practice-lab/site-guide`) plus a separate **`/search/`** and three door
buttons (`/practice/`, `/tools/`, `/content/`). So the five nav items jump into the SPA while the home page's own
doors stay in the static layer. The "no new top-level nav items" rule is satisfiable as-is.

## 2. Components and tokens inventory

**Front layer** (`lp/assets/site.css`, 145 KB raw / 26.8 KB gz, 215 custom properties):
- Brand tokens (`:root`): `--navy #17324d`, `--navy-2 #24496c`, `--teal #1fa6a2` (fill only, 2.99:1), `--teal-ink #0b6e6a`
  (text), `--amber #f2c15b`, `--coral #f2765a`, `--bg #f7f4ec`, `--surface`, `--radius 14px`, fonts
  `Inter` (ui), `Source Serif 4` (read), `Plus Jakarta Sans` (display). "Atlas" paper tokens (`--paper*`) and dark values.
- Theming hooks: `--a11y-*` variables set by the accessibility profile (`a11y-profile.js`, `a11y-panel.js`,
  `a11y-extras.js`, `a11y-lowdata.js`): comfort panel, reading-friendly font, low-data mode.
- Language: `lang.js` (`<head>`, pre-paint; `?lang=` > `localStorage lp:lang` > lab prefs `accessPracticeLab:v1:prefs`).
  Event `lp:lang`. Languages come from a registry (`#lp-languages`), not hard-coded to EN/ES.
- Shared JS: `lib.js`, `site.js`, `prefs.js`, `palette.js`, `search-core.js` + `search-index.json`, `practice.js` (29.6 KB raw),
  `pathfinder.js`, `language-lens.js`, `playlist.js`, `my-practice.js`, `class-profile.js`.
- Luma: `lp/assets/luma/` (panel, agent, avatar, voice, mic, readalong, practice-loop, ~49 files); Rive host
  `assets/rive/rive-stage.js`; sprite `icons.svg` (the SVG icon names are a closed vocabulary in `tools/lp/data/SCHEMA.md`).
- Page generators: `tools/lp/site/*.mjs` (layout, practice, tools, atlas, guide, early, ...).

**Lab SPA**: `ds.css`, `premium.css`, `acc.css`, `acc-engine.css`, `comfort.css`, `museum.css` and ~60 other stylesheets;
`src/components.js`, `src/util.js` (`html`, `icon`, `storage`), `src/i18n.js` (`I.T(en, es)`), `src/grade.js`
(`grade-bands.js`, `grade-focus*.js`), `src/comfort.js`, `src/home-registry.js`, `src/home-resume.js`.

**Not in the repo**: a View Transitions helper, a shared waveform component for the front pages, a HotspotScene
component, a Web Audio SFX set (a vendored Tone.js exists in `assets/vendor`), a Lighthouse CI config for the Language Page
(see section 5, risk 7).

## 3. Existing gates the pass must live inside

`npm run validate:lp` (links, URL baseline, no-purple G-06, content integrity, answer math, privacy, disclaimer,
EN/ES strings, freshness), `check:lp` (axe, Lighthouse via `LIGHTHOUSE_DIR`, network, 320/768/1280 visual),
`validate:language-page-performance`, `validate:route-contract`, `validate:no-purple`, `validate:rive`,
`validate:save-resume`, `validate:js-syntax`, `validate:lesson-boot`. Existing Lighthouse budget in `tools/lp/check.mjs`
G-04: Perf >= 95, A11y 100, BP >= 95, SEO 100, home < 500 KB (mobile). Generated pages (`lp/`) are **never hand-edited**:
change `tools/lp/` then `npm run build:lp`.

## 4. Task baseline (clicks counted from the link graph; seconds not yet measured)

Entry = `thelanguagepage.com/`. A "click" = one navigation or tap. Seconds will be recorded in Phase 1 with Playwright
(Slow 4G, 4x CPU) before any change, in `PERF_REPORT.md`. Items marked `?` need a browser to confirm.

| Task | Path found | Clicks | Notes |
| --- | --- | --- | --- |
| (a) Student starts a Grade 4-5 speaking activity | Home, then "I'm a student" (`/practice/`), "Grades 4-5" (`/practice/grades-4-5/`), "Speaking" (`/practice/grades-4-5/speaking/`), a set | **4** (shortcut: home grade chips link to `/practice/grades-4-5/` directly: 3) | The home grade chip row skips the `/practice/` hop. Verify the first set page contains the activity (not another list). |
| (b) Family member finds an at-home activity in Spanish | Home, "Families" (`/access-practice-lab/family-start`), choose item | **2 to 3 ?** | Language must switch first (toggle = +1). Alternative: home "Families: practice at home" then `/access-guide/families/` then `/resources/`. Two competing family entry points. |
| (c) Teacher finds a printable with its answer key | Home, "Teachers" (`/access-teacher/`), tools/downloads panel, item | **3 to 4 ?** | Also `/tools/` -> specific tool. Answer keys live in the Hub's activity downloads (`activity-downloads.js`). Needs a browser trace of the Hub tab structure. |
| (d) ESOL teacher opens ACCESS practice for Writing | Home, `/practice/`, grade, "Writing" | **3** | Grade must be chosen first; no "all grades, Writing" route. `/access-guide/` is the explanatory path. |
| (e) Baltimore City teacher opens curriculum bridge for their grade | Home, "Baltimore City teachers" (`/bcpss-teachers`), grade | **2 ?** | Link is in the home footer area ("More ways in" candidate); grade step not verified. |

Acceptance target in the brief: each of these must end at equal or fewer clicks and less time. Candidates for quick wins are
(a), (d) (grade x domain deep links from home) and (b) (single Families entry).

## 5. Top 10 risks

1. **Brief vs. repo conflict on Luma (high).** The brief's `LumaMachine` inputs (`isListening`, `isSpeaking`, `mood` 0-4,
   `look x/y`, `celebrate`, `nudge`) are different from the shipped contract (`mood` enum of 12 states, `mouthOpen`, `lookX`...).
   Two machines would split Luma's behavior across the site. Recommendation: map the new behaviors onto the existing
   `contract.js`/manifest rather than create a second guide, and write `LUMA_RIVE_SPEC.md` as a delta. **Decision needed.**
2. **Brand color mismatch (high).** The brief says navy `#14294a`; the shipped brand, CLAUDE.md and `tokens.json` say `#17324d`.
   No token named `#14294a` exists. Using it would be a second navy and fails the "reuse tokens" rule. Recommend `#17324d`.
3. **Museum is not greenfield (high).** Existing rooms are harbor/garden/observatory/machine (four), not the brief's five
   (greenhouse, listening tower...). Saved progress lives under `accessPracticeLab:v1:museum:<band>` (per grade band). Re-keying
   rooms or bands would orphan learners' stamps and notes; any change needs a migration and a test.
4. **Two apps, two shells (high).** The front layer is static/CSP-locked/no framework; the lab is a 244-file SPA with its own
   router, CSS and storage. "One shared state for grade, language and comfort" crosses both: language is already shared through
   `lp:lang` + `accessPracticeLab:v1:prefs`; **grade has no shared key found** across the home chips, students page and header
   (needs a trace; see risk 9).
5. **Performance budgets are not reachable by tuning (high).** Lab shell is 213 KB raw; the 180-module waterfall (617 KB gz on a
   first deep link) is documented, and the fix (rolldown bundle) is built but **OFF** because acceptance was not met. The brief's
   170 KB gz first-load JS and LCP < 2.0 s are plausible for the front layer (home HTML 24 KB gz, site.js 3.9 KB gz) but not for the
   lab without turning that bundle on and finishing the work. Budgets should be per surface, not one number.
6. **CSP constraints (medium).** `script-src 'self' 'wasm-unsafe-eval'; style-src 'self'; img-src 'self' data: blob:`.
   No inline styles/scripts, no CDN fonts or runtimes, no third-party. `@rive-app/canvas` must come from the vendored copy
   (the repo vendors `canvas-lite`; the brief names `canvas`). View Transitions and Web Audio are fine. Per-element dynamic
   styles must go through CSSOM/classes. Brief item "Preload only what the next click needs" must respect `no-transform`.
7. **Lighthouse tooling absent locally (medium).** `node_modules` has Playwright and axe but **no Lighthouse**; `check.mjs`
   needs `LIGHTHOUSE_DIR`. Phase 1 baselines need that installed or provided, or we report axe + Playwright traces only.
8. **Service worker invalidation (medium).** `lp/sw.js` is network-first for pages with a hand-bumped cache name
   (`lp-front-v27`) and a ~60-file precache list; adding an app-shell/offline layer, new assets or renamed files without
   bumping and updating the list produces stale or broken offline pages. The lab has a second SW (`access-practice-lab/sw.js`).
9. **"Unify the three grade selectors" is underspecified (medium).** The audit found the home page grade chips (links), the
   students page and the header, but no single storage key. Unifying needs a defined key and migration, and must not change
   what existing URLs answer (CLAUDE.md "never change what an existing URL answers without asking Joel", enforced by
   `validate:route-contract`). Any route moves in this brief ("redirects where a page moves") need Joel's explicit sign-off first.
10. **Content/trust constraints on new features (medium).** Speaking "what I noticed" and "then and now" recordings must stay
    on-device (existing privacy/claims gates; never a score, never a prediction; ACCESS is "original practice", not official).
    New Spanish strings need the machine-draft review flag; new content passes `validate:lp` G-07 (original, reason per distractor,
    tags). "Show my garden" share card must not export student names. Shipping unreviewed Spanish as final is the risk.

Honorable mention: `/access-teacher/` horizontal overflow (brief item) is not located yet. `hub.css` has several
`overflow-x:auto` and `min-width` rules, but the cause needs a 390 px render; this is a Phase 1 measurement.

## 6. Suggested sequencing adjustments (for your review)

- Phase 1: add an Lighthouse/Playwright harness first; record section 4 in seconds before changing anything.
- Phase 3: extend the existing Luma (contract + `luma.riv`), add the new behaviors, do not create a parallel guide.
- Phase 4: evolve `museum.js` (add doors, parallax, notebook shelf) and keep `accessPracticeLab:v1:museum:*` readable.
- Phase 2/5/6 features (Try it now, Word Garden, HotspotScene, Monday Morning) are genuinely new; reuse `store`/`i18n` and
  `command-center.js`/`hub-home.js` respectively.

## 7. Questions I need answered before Phase 1

1. Navy: use shipped `#17324d` (recommended) or really introduce `#14294a`?
2. Luma: extend the shipped Rive contract (recommended) or replace it with the brief's input set?
3. Museum: keep four rooms and add the fifth, or reshape to the brief's five (greenhouse, listening tower) with a migration?
4. Perf: OK to turn on and finish the rolldown JS bundle for the lab (touches build/dist), or limit Phase 1 to the front layer?
5. Is a Lighthouse install (devDependency) acceptable, or will you supply `LIGHTHOUSE_DIR`?
6. Any route changes (grade deep links on home, a merged Families entry) require your approval per CLAUDE.md: which are allowed?
