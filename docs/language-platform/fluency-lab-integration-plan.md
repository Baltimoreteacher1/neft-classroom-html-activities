# Math Fluency Lab integration into The Language Page — plan

## What this is actually touching

`thelanguagepage.com` and `eduwonderlab.com` are the same Cloudflare Pages project
(`neft-classroom-html-activities`), so the Math Fluency Lab (`math/fluency-lab/`)
and The Language Page front layer (`lp/`, built by `tools/lp/build-site.mjs`) are
siblings in one repo and one deploy. This is a same-site integration, not a
cross-origin one — no iframes needed, no CORS/CSP work, just internal links and
new data-driven sections.

`lp/` is the correct integration target. `access-practice-lab/` /
`access-teacher/` / `bcpss-teachers/` are a separate, older "ACCESS Practice
Lab" product that `lp/` only links to from its footer as sibling destinations —
they do not share code, nav, or i18n with `lp/`. Several other worktrees are
actively editing that older product today (`wt-lp-bcpss-teachers-*`,
`wt-lp-wida-slice-*`, etc.), so this integration **stays inside `lp/` and
`tools/lp/` only** and does not edit `access-practice-lab/`, `access-teacher/`,
or `bcpss-teachers/` directly, to avoid colliding with that concurrent work.
Where the task asked for something inside those products (the BCPSS math
bridge, the ACCESS Practice Lab family pages), this plan links out to them from
`lp/`, exactly the way `lp/`'s footer already does — it does not edit them.

## Scope decision: K-8 (confirmed with Joel)

`lp/content/math/` has full authored unit pages (Standards → Language demands
→ Objectives → Frames → Vocabulary → Activity → Warm-up → Related practice)
for **Grade 6 only** (11 units). The Fluency Lab itself is fully built K-8 with
CCSS-tagged skills for every grade. Joel confirmed: K-8 coverage means wiring
Fluency Lab deep links (by grade band) into every grade K-8 via the pages that
already exist — `/practice/grades-2-3`, `/practice/grades-4-5`,
`/practice/grades-6-8`, `/content/math` (the hub), `/tools/`, and the footer —
using the Lab's own K-8 skill data. It does **not** mean authoring new
Standards/Frames/Vocabulary unit pages for K-5 or 7-8; that is a separate,
much larger curriculum-authoring project, left as a follow-up (as the original
brief itself called it).

There is no `/practice/grades-k-1` page on the site, and building one (new
route, nav, sitemap, i18n, gates) was not asked for. K-1 coverage is delivered
through the `/content/math` hub block instead of inventing that route.

## Crosswalk

`docs/fluency-lab-crosswalk.json` — built entirely from verified codes already
in both systems (`tools/lp/data/content/math/*.json`'s `standard.code` and
`math/fluency-lab/problem-bank.js`'s `S(id, title, strand, generator, config,
standard, ...)` registrations). 8 of 11 units match a Fluency Lab skill on the
exact standard code (`matchType: "exact"`), one matches on content with a
differing code prefix the Lab itself uses (`area-of-polygons` → `triangle-area`,
Lab code `6.GR.A.1` vs this unit's `6.G.A.1` — same content, flagged
`exact-content`, not silently treated as identical), and two have no Fluency
Lab skill at that exact standard yet (`variable-relationships` 6.EE.C.9,
`statistical-questions` 6.SP.A.1) — both are marked `none-yet` with an honest
note and the closest available skill(s) instead of an invented alignment. Every
entry also carries one authentic prerequisite skill pulled from the Lab's own
lower-grade data (not guessed), or says plainly when none exists below Grade 6.

## Design decision: body copy stays English, chrome stays bilingual

Every existing body section on an `lp/content/math/grade-6/*` page (`Standards`,
`Language demands`, `Activity`, the "note" sections on `/practice/` and
`/tools/`, etc.) is plain English with **no** `data-i18n` attribute — confirmed
in `tools/lp/site/content.mjs`, `practice.mjs`, `tools-pages.mjs`. Only true
chrome (nav items, footer link labels, dialog/button labels) carries
`data-i18n`. This matches the sitewide design note in `tools/lp/data/i18n.json`:
_"Practice content stays in English on purpose: students are practicing
English."_ New sections this integration adds (Build fluency, Say it then
solve it, the hub's "Practice the math" block, the practice/tools notes) follow
that same convention — plain English body copy, matching every sibling section
on the same pages — while new footer links get real `data-i18n` keys, exactly
like the footer's existing links.

## Files touched

- `docs/fluency-lab-crosswalk.json` — new, the crosswalk above.
- `tools/lp/data/content/math/*.json` (11 files) — add a `fluencyLab` field per
  unit (skill id, deep link, why, prerequisite) and extend the existing
  `crossLinks` array with one Fluency Lab link.
- `tools/lp/site/content.mjs` — `unitPage()` gets two new sections: **Build
  fluency** (deep links + why + "Back up a grade" prerequisite link) after
  Activity, and a one-line **Say it, then solve it** callout in the Warm-up
  section that sends the student to the Lab and back to this page's own
  Frames section (reuses existing frames; invents none). Also adds the Math
  Writing Studio link for the unit's KLU.
- `tools/lp/site/content.mjs` `contentHome()` — "Practice the math" block with
  K-8 band entry points (including K-1, which has no dedicated practice page).
- `tools/lp/site/practice.mjs` — a grade-matched Fluency Lab note on
  `practiceHome()` and each `clusterPage()` (2-3, 4-5, 6-8).
- `tools/lp/site/tools-pages.mjs` `toolsHome()` — a note linking the Lab's
  teacher studio, checkup, print packets, Writing Studio, Ratio Studio, and
  Math Reality, matching the existing external-link note pattern (same as the
  "full Practice Lab" note), not fake `tools.json` entries (those pages are
  natively LP tools; the Lab's are not).
- `tools/lp/site/layout.mjs` footer — one new Fluency Lab link in the Practice
  column and one in the Teachers column, `data-i18n` keyed like its siblings.
- `tools/lp/data/i18n.json` — EN/ES pairs for the handful of new chrome labels
  above only (not body copy, per the decision above).

## Guardrails followed

- No scraping/copying/re-hosting Lab content; every integration point is a
  real link to `/math/fluency-lab/...` inside the same site.
- WIDA disclaimer untouched; no claim that the Lab is WIDA-aligned or ACCESS
  prep.
- No efficacy claims; "why" lines describe what a student does.
- No analytics/trackers added by this change. The Lab's own privacy page
  already states progress stays on-device unless a class code is joined; this
  integration adds nothing that changes that.
- `access-practice-lab/`, `access-teacher/`, `bcpss-teachers/` not edited.

## Deferred / explicit follow-ups (not done here, and why)

- **New authored unit pages for K-5 and 7-8** (full Standards/Frames/Vocabulary
  pages like Grade 6 has) — out of scope per the confirmed decision above; a
  separate curriculum-authoring project.
- **BCPSS math bridge update** (`bcpss-teachers/pathways/pathways-coverage.js`
  already has a real math CCSS crosswalk) — not edited directly because it's a
  different product under active concurrent edits today; `lp/`'s footer link
  to `/bcpss-teachers` already exists and needs no change for this task.
- **Spanish deep-link parameter on Lab links** — the Lab supports `lang=es`,
  but `lp/` pages are static HTML with the language switched client-side, so a
  static link can't know the visitor's chosen language at build time. Links
  omit `lang=` and rely on the Lab's own persisted language preference
  (`ewl-fluency-lang-v1`, already same-origin). Wiring the on-page language
  toggle to rewrite Lab link hrefs live would need a `site.js` change; left as
  a follow-up rather than done speculatively here.
- **Search index** — no special engineering added; the new sections are real
  indexed page content, so terms like "fluency," "ratio," "percent" are found
  by the existing `/search/` index once `npm run build:lp` regenerates it.
