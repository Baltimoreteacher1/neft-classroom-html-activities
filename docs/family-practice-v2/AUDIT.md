# Family Practice v2 — Phase 0 audit

Branch `family-practice-v2`, cut from `origin/main` `946b06d7b0` (2026-12-02). Measured locally with
`tools/pfa-v2/audit-data.mjs` and `tools/pfa-v2/audit-browser.mjs`; raw output in this folder
(`audit-data.json`, `before/audit-browser.json`, `before/*.png`). Nothing here touched production.

## Step 0 — where these pages really come from

These pages are **not static files and not hand-edited HTML.** They are rendered at request time by a
Cloudflare Pages Function, so they add zero files to `dist/` (which sits near Cloudflare's 20,000-file cap).

| Piece                         | Path                                                                                                                                                                       |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Route entry points            | `functions/lessons/[[path]].js` (`/lessons/<id>/{practice,family-guide,assignment,assignment-answer-key}`), `functions/practice-hub/[[path]].js` (hub, family hub, QR SVG) |
| Renderer                      | `functions/_lib/pfa/render.js` (`pfaResponse`, `routePfa`; 862 lines)                                                                                                      |
| Problem markup / visuals      | `problem-view.js`, `math-visuals.js`, `illustrations.js`, `model-studio*.js`, `premium.js`                                                                                 |
| Browser runtime (inlined)     | `client-runtime.js` (954 lines), `client-premium.js`, `model-studio-client.js`                                                                                             |
| Seeded generators             | `generators.js` (2,493 lines): 38 generators, 54 specs. Same source runs on the server and in the browser                                                                  |
| Strings                       | `strings.js` (UI strings, `{en, es}`)                                                                                                                                      |
| CSS                           | `design-system.css`                                                                                                                                                        |
| Content (data)                | `data/practice/<id>.json` (84), `data/family/<id>.json` (84), `data/assignments.json`, `data/misconception-taxonomy.json`, `data/family-glossary.json`                     |
| Compiler                      | `scripts/pfa/compile-pfa-data.mjs` (from `lessons/<id>/config.json` + `data/family-homework-notes/<id>.json` → `data/practice`, `data/family`)                             |
| Bundle                        | `scripts/pfa/build-pfa-bundle.mjs` → `functions/_lib/pfa/generated/bundle.generated.js` (`BUILD` id = the `pfa-build` meta tag)                                            |
| Commands                      | `npm run generate:pfa`, `validate:pfa`, `validate:pfa-browser`, `check:pfa`; local server `node tools/pfa/serve.mjs`                                                       |
| QR codes                      | Rendered on request by `shared/qr/qr-code.mjs` at `/practice-hub/qr/<id>/<kind>.svg`; no files on disk                                                                     |
| Downloads                     | Not part of PFA. Printable PDFs/DOCX per lesson are separate generators under `lessons/<id>/downloads/`. PFA print is CSS `@media print` on the pages                      |
| "Curriculum rebuild pipeline" | `npm run curriculum:rebuild`; PFA content flows in through `generate:pfa`                                                                                                  |

`/lessons/<id>/homework` is a **different, older system** (Family Math Studio v3, 166 static pages, pinned by ~20 gates).
This work does not touch it. The earlier `FAMILY_PRACTICE_AUDIT.md` in the repo root describes that system.

**The brief's premise is partly out of date.** PFA is not "tidy worksheets". On main today it already has:
per-choice misconception tags, three-rung hints (conceptual, procedural, worked parallel example), seeded
"similar problem" generators recomputed over 300 seeds, spiral review, Class Insight codes, local read-aloud,
Lighthouse 100 on production, a hands-on model studio and save/resume. v2 therefore extends this system; it does
not replace it.

## Quality gates found at baseline

| Check (local, `tools/pfa/serve.mjs`)                                        | Result                                                                                                                                                                  |
| --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| axe WCAG 2.0–2.2 A/AA serious+critical, 19 templates × EN/ES × 375/768/1280 | **0** on 114 page views                                                                                                                                                 |
| Horizontal overflow at 375/768/1280                                         | **none**                                                                                                                                                                |
| Lighthouse mobile `/practice-hub/family/`                                   | perf 99, a11y 100, LCP 1.5 s                                                                                                                                            |
| Lighthouse mobile `/lessons/3-1/family-guide`                               | pass, LCP 1.6 s, 206 KB transfer                                                                                                                                        |
| Lighthouse mobile `/lessons/3-1/practice`                                   | **perf 88** (below the 90 target), a11y 100, LCP 2.7 s, 407 KB transfer. Local server does not gzip; production gzip is ~88 KB. Still the heaviest page: 392 KB of HTML |

## What the brief found — verified or overturned

| Claim                                                       | Verdict                                                                                        | Evidence                                                                                                                                                                                                                     |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Family guide is static; parent sees nothing of child's work | **Confirmed**                                                                                  | 6-5 guide: 4 "Show the answer" buttons, text answers, no read of child progress. Nothing crosses from practice to guide                                                                                                      |
| Hub makes the parent choose; knows no calendar              | **Confirmed**                                                                                  | First screen is intro text + illustration; unit 6 card sits **3,641 px** down the page at 375 px (~4.5 screens). `/practice-hub/family/` never reads the pacing calendar. 46 lesson links on one unit page                   |
| Practice is a fixed 11-problem list                         | **Partly confirmed**                                                                           | 579 of 796 problems (73%) are authored and fixed. 217 (27%) are seeded `gen`/`table` items. "Try a similar problem" is seeded and does vary, but is one-shot per click and not adaptive                                      |
| 3-1 problems 1,2,5,6 share a structure                      | **Confirmed**                                                                                  | 3-1: 4 MC + 2 gen + 2 select + 1 table + error + explain; 7 distinct structures in 11 problems (36% of problems repeat a structure). Across all 84 lessons, mean repeat share is 35%                                         |
| Back-to-back same type                                      | **25 of 84 lessons** have a run of 3+ same-type problems (max run 5); 56 lessons run at most 2 |
| Sort tasks flattened into select-all with quoted category   | **Confirmed, exactly 20**                                                                      | `select` type, e.g. `3-1-p4: Select ALL that belong in "Part-to-Part"`, `3-1-p10 … "Correct Ratio"`, `2-12-p4 … "Product Greater Than Both Factors"`. 20 of 20 select items use the quoted-category stem; 0 real sorts exist |
| Translation inconsistency in 3-1                            | **Confirmed**                                                                                  | `sparkling water` → _agua mineral_ ×4 and _agua con gas_ ×3 in 3-1. Generator `ratioTable` renders "scoops of mix" as _cucharadas de mezcla_ (tablespoons, a different measure); the same pairing recurs in 3-4 and 6-1      |
| Spiral review is tiny (two fixed problems)                  | **Confirmed**                                                                                  | 2 problems from earlier lessons, same ones every visit                                                                                                                                                                       |
| Explain items get no feedback                               | **Confirmed**                                                                                  | `client-runtime.js:243`: an explain item passes at ≥ 8 words; the only response is "Compare with a model"                                                                                                                    |
| Sort/model/graph input never placed on the visual           | **Confirmed**                                                                                  | Existing report: tape diagram and number-line **placement** items do not exist as inputs (4 `line` items, 17 `table` items out of 796)                                                                                       |
| Medals go nowhere a parent can see                          | **Confirmed**                                                                                  | Progress is `localStorage` only. A "Class insight code" exists for teachers; parents get nothing                                                                                                                             |

## Feedback specificity

- 729 static wrong choices. **All 729 carry a `why`.** Only **261 (36%)** carry a per-choice misconception `tag`; the rest fall back to the problem-level tag (all 796 problems have one).
- 217 generated problems: **100% of distractors tagged** (0 untagged in 54 specs × 300 seeds).
- 984 distinct hint texts across 1,158 hints, so hints are authored per problem, not boilerplate. 18 `why` strings are reused across 41 distractors (taxonomy text), so reuse is low.
- **EN and ES feedback can say different things.** 250 of 729 Spanish `why` strings come from the taxonomy (`whyEsSource: "taxonomy"`), not from a translation of the English `why`. Example 3-1-p1 `1:4`: EN "The order matters — what is named first should be first"; ES "La razón está invertida. Etiqueta las dos cantidades…". Both are useful; they are not the same message. 18 are authored, 461 translated.
- The 25 generated `fixit` (fix-the-mistake) items carry no `hints` block; every other authored item has one.

## Variants per skill

54 generator specs, 300 seeds each, counting distinct English stems:

- 52 of 54 give **6+** fresh variants; median ~ 90; 5 give fewer than 20.
- Below target: `dataCount:dots` **4**, `dataCount:hist` **4**, `twoVar:equation` 8, `evalNumeric:power` 12, `inequality:test` 15.
- The brief's "~1 variant per skill" is true for the 579 authored problems (one fixed version each) and false for the generator-backed "similar problem".

## Contexts

No lesson crosses the 50%-food line by a keyword count, so the brief's "food-only runs" concern is **not
confirmed** at lesson level. By context, 3-1/3-2/3-4/3-5 are heavily recipe-themed (Unit 3 ratios), which is
natural but narrow. A context-diversity lint is added in Phase 1.

## Spanish-only mode

- 21 of 57 Spanish page views contain text a regex classes as English. Reading the hits, the real leak is
  **visual alt text / SVG titles written in English** in 5 templates (hundred grid, parallelogram, price table,
  tape diagram, prism). Screen-reader users in Spanish mode hear English for these.
- Hub and family hub keep both languages in the DOM and hide one with CSS. Visible text is clean.

## Timing and weight

| Measure                                          | Today                                                                                                                                                          |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Taps from family hub to first problem on a phone | **4 taps** (hub → unit → lesson guide → practice) + about **2,100 px** (~2.6 screens) of scroll to the first problem card on `/lessons/6-5/practice`           |
| `/practice-hub/` HTML                            | 490,536 B raw, **48,427 B gzip**; 5,700 DOM nodes; 252 QR `<img>` (already `loading="lazy"`, src `.svg` rendered on demand); 47 KB inline CSS, 79 KB inline JS |
| `/practice-hub/family/` HTML                     | 41,962 B gzip                                                                                                                                                  |
| `/lessons/3-1/practice` HTML                     | 392,213 B raw, 87,848 B gzip                                                                                                                                   |
| `/lessons/3-1/family-guide` HTML                 | 187,977 B raw, 48,491 B gzip                                                                                                                                   |
| Local load event (all pages median)              | ~50 ms (localhost, no network)                                                                                                                                 |

Hub already lazy-loads QR images, so the "rebuild the hub" work is mostly collapse-by-unit and trimming the
inline payload (490 KB raw vs the 300 KB target), not lazy-loading.

## Scorecard baseline

| Measure                                             | Today                                                                       | Target                         |
| --------------------------------------------------- | --------------------------------------------------------------------------- | ------------------------------ |
| Taps from family hub to first problem on a phone    | 4 (+ ~2.6 screens of scroll)                                                | ≤ 2                            |
| Distinct fresh variants per skill                   | authored 1; generator-backed 4–300 (52/54 ≥ 6)                              | 6+                             |
| Wrong-answer feedback tied to a named misconception | 100% generated; static 36% per-choice (100% have problem-level tag + `why`) | 100% of distractors            |
| Same-structure problems back-to-back beyond 2       | 25 lessons (max 5 in a row)                                                 | none                           |
| Parent-visible view of child's practice             | none                                                                        | share summary + "Ask me about" |
| Spanish-only mode leaks English                     | 5 visual alt-text templates                                                 | 0                              |
| `/practice-hub/` initial weight                     | 490 KB raw / 48 KB gzip                                                     | < 300 KB                       |
| Lighthouse mobile perf, practice page               | 88 local (100 live per earlier report)                                      | ≥ 90                           |

## Judgement calls to confirm

1. **Deploy.** Your message ends "Deploy when done" but the brief says "Do not push to production", and Spanish
   strings are unreviewed. This branch is committed locally and is not pushed. Shipping would be
   `ALLOW_DEPLOY=1 npm run ship -- <sha>...` after your go-ahead.
2. **Scope.** Six phases across 84 lessons is far more than one session. Progress per phase is stated in
   `PROGRESS.md`; anything not done is listed there, not hidden.
