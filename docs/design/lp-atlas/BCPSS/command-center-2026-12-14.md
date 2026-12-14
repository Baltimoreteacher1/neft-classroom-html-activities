# BCPSS Teacher Studio: Command Center (2026-12-14)

Scope: `/bcpss-teachers/` — the teacher entry page for the K–8 BCPSS curriculum and language bridge.
No student-facing route, activity player, API route or stored-data contract changed.

## What was flat, and what changed

| Problem (before) | Change |
| --- | --- |
| The page opened on a two-step form. A teacher had to know the grade and content area before anything on the page was useful, and nothing showed what was available. | A **Start here** rail is the first thing on the page: a large search box, the four real entry paths (open a unit, find a lesson activity, map the year, browse teacher tools), a resume line, and the recently opened units. It disappears as soon as a grade is chosen. |
| Finding a unit meant grade → content area → scroll. Finding an activity meant opening a unit, then a tab, then a filter. | **Search everything** (⌘K / Ctrl+K, or `/`), also on a header button. It searches every unit in all nine grades and four content areas at once, plus the open unit's lesson companions and activities, plus 14 teacher tools. Arrow keys move, Enter opens, results carry the grade, content area, KLU, activity count and standards. |
| A teacher visually scanning the page for "what goes with Lesson 5?" had to open a one-choice dropdown per lesson. | The Language Studio tab's lesson filter is now a **lesson rail**: one chip per lesson with its activity count, "All" first, filtering the grid in one tap and naming the count in the status line. |
| Keyboard support was limited to a few arrow-key groups, and nothing told a teacher what the keys were. | Global shortcuts with a written list: ⌘K / Ctrl+K and `/` for search, `?` for the shortcut dialog, Alt+1…7 for the studio tabs, Esc to close. Every shortcut has a button equivalent. |
| Nothing on the page suggested the teacher had been there before. | **Jump back in**: the six most recently opened units, saved on this device only. |

## Files

- `bcpss-teachers/command-center.js` (new): the palette, the Start here rail, the shortcut dialog.
  Reuses `shared/bcpss/unified-search.js` (`buildSearchIndex`, `searchUnits`) for unit relevance
  instead of a second index. Loads the 36 grade × content-area unit lists in batches of six, caches
  them in `sessionStorage` for six hours, and warms the index in an idle callback after first paint.
- `bcpss-teachers/command-center.css` (new): the rail, the palette, the shortcut dialog, the lesson
  rail, the header search button. Presentation only: no existing class, id or `data-*` hook renamed.
- `bcpss-teachers/index.html`: the header **Search everything** button, the `#startHere` host, one
  stylesheet link. `h1`, routes and anchors unchanged.
- `bcpss-teachers/bcpss-teachers.js`: mounts the command center, passes the page's own state and
  handlers in (`openUnitById`, `chooseLesson`, `setActiveTab`), shows the rail only before a grade is
  chosen, and stores recent units locally.
- `bcpss-teachers/studio-tab.js`: the lesson rail replaces the one-choice lesson `<select>`; the
  filter logic reads the rail's state.

## Accessibility notes

- The palette is a `dialog` with a real `combobox` input, `aria-expanded`, `aria-controls` and
  `aria-activedescendant`; results are `role="option"` inside `role="listbox"`. Enter and click both
  open a result; Esc and a visible Close button both close it.
- Every control is at least 44px tall, including the new chips, the palette close button and the
  header search button. Focus rings are 3px and use the amber token.
- Micro-labels are 0.8125rem (13px) or larger for keys and badges, 0.875rem (14px) for the row
  kickers, matching the 2026-11-24 premium audit floor; body text stays at 16px.
- Reduced motion removes the hover lift and transitions; forced-colors draws borders; print hides the
  rail, the palette and the shortcut dialog.
- No purple, violet or indigo: the rail and palette use the Harbor navy, teal, amber and coral tokens
  already in `atlas-edition.css`.

## Privacy

No fetch of student data, no analytics, no external host, no name or class identifier. The palette
reads the same public `/api/bcpss/units` endpoints the page already calls. Recents and the unit cache
are `localStorage` / `sessionStorage` only.

## Checks

`npm run build`, `npm run qa:fast`, and a local Chromium pass on `/bcpss-teachers/` at 1440 and
390 wide: rail renders, palette opens from the header button, ⌘K, `/` and the rail, results rank a
title match above a body match ("ratio" → Ratios & Rates first), opening a unit hides the rail, the
lesson rail filters 14 activities down to a lesson's own set, and no horizontal overflow.

## Phone palette

At 390 wide the palette covers the full width with a vertical margin, so the result list keeps its
own scroll instead of the page scrolling under it. A first attempt pinned it to the top-left corner
because `100dvh` plus `margin: 0` fought the browser's own dialog box; the shipped rule lets the
dialog size itself and centers it with `margin: auto`.

## Deploy

Shipped with `ALLOW_DEPLOY=1 npm run ship -- <sha>`. The ship's own post-deploy smoke aborted with
`ERR_MODULE_NOT_FOUND … lib/page-templates.mjs`: the script it ran was the shipped commit's newer
`smoke-live.mjs`, but the copy step came from this worktree's older `ship.sh`, which did not copy
that helper. `origin/main` already copies it (`scripts/ship.sh`), so no change was pushed for this.
Running the current main smoke by hand against production gave `26/26 checks passed`.
