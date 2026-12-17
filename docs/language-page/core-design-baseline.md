# thelanguagepage.com core design baseline (2026-12-16)

Recorded from `origin/main` at `2e9b72992a` (source tree, served the way the production host serves it) and checked
against the live site the same evening: the live site passes against this baseline, so the local server is faithful.
Machine-readable copy: [`data/lp-core-design-baseline.json`](../../data/lp-core-design-baseline.json). Screenshots:
[`core-design-baseline/`](core-design-baseline/) (`<page>-<desktop|phone>-<en|es|bi>.jpg`, first screen, taken on the
live site).

Why this exists: on 2026-12-16 many sessions started building features on the site at once. Joel asked to "ensure that
the other builds do not ruin the fundamental design of the site (the homepage, the usability/accessibility, etc... --
and the classroom teacher experience". The gate `npm run validate:lp-core-design` enforces this baseline; the judge is
in `tools/lib/lp-core-design.mjs`.

Viewports: 1366x768 (desktop) and 390x844 (phone). Languages: EN, ES and EN+ES, set with the header's language
switch. Reduced motion on, service workers blocked.

## The homepage `/`

The ACCESS Practice Lab shell is served at `/` (no redirect).

| Element                                                                                                                                                                                                                                                             | Desktop 1366                                                                                                                                                            | Phone 390                                                                                                                                                          |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Login bar (`.tlp-bar`): "Student Login and families" → `/connect/`, "Teacher Login" → `/connect/classroom/`                                                                                                                                                         | top strip, first screen                                                                                                                                                 | top strip, first screen, both 44px tall                                                                                                                            |
| Header: brand, main nav, grade select, EN / ES / EN+ES, Search, Read this page, Comfort, More                                                                                                                                                                       | one row                                                                                                                                                                 | brand + icon buttons, then the nav as a 4 + 1 grid of buttons                                                                                                      |
| H1 "Where would you like to begin?" with the harbor picture                                                                                                                                                                                                         | first screen                                                                                                                                                            | first screen                                                                                                                                                       |
| Role doors (`a.lpa-door`): I'm a Student → `/access-practice-lab/students`, I'm a Family Member → `/family-start`, I'm a Classroom Teacher → `/access-teacher/classroom/`, I'm an ESOL Teacher → `/access-teacher/?role=esol`, plus The Future of Language Learning | all four role doors start on the first screen (top ≈ 520px)                                                                                                             | Student and Family doors start on the first screen (EN, ES); Teacher and ESOL doors are the next screen. In EN+ES only the Student door starts on the first screen |
| Below the doors                                                                                                                                                                                                                                                     | four-skill tags, "Find resources", "Baltimore City teacher?" (`/bcpss-teachers`), "Take the tour", English for every class strip, footer with four audience link groups | same, stacked                                                                                                                                                      |

## Main nav

Six items, found by route: ESOL (`/access-teacher/?role=esol`), Classroom (`/access-teacher/?role=classroom`),
Students, Families, Find Resources (`/search`), Help (`/site-guide`).

| Page                                     | Desktop                                                             | Phone                                     |
| ---------------------------------------- | ------------------------------------------------------------------- | ----------------------------------------- |
| Home, Lesson Builder, Whole-Class Studio | all six in the bar                                                  | five in the bar; Help is in the More menu |
| Lesson kit `/access-teacher/classroom/`  | Teacher Hub nav: Teachers, Students, Families, Find Resources, Help | same, wrapped                             |
| `/connect/classroom/`                    | front-layer nav: Students, Families, Help                           | behind the menu button                    |
| Launch Studio                            | place nav (Students), Help in More                                  | same                                      |
| `/bcpss-teachers`                        | its own BCPSS header (no lab nav)                                   | same                                      |

Every nav destination answers HTTP 200 in all three languages.

## Classroom teacher paths (clicks from the homepage)

Scrolling is free; opening a menu counts as a click. Same counts at both widths.

| Path                                      | Route                                                         | Clicks | Launch action reached                                        |
| ----------------------------------------- | ------------------------------------------------------------- | ------ | ------------------------------------------------------------ |
| Student starts an activity                | Student door → Grades 6–8 → "Surprise me: 5 quick activities" | 3      | `/access-practice-lab/play?…`, activity frame showing        |
| Lesson kit (`/access-teacher/classroom/`) | Classroom Teacher door → grade 6 → Math → Unit 1              | 4      | "Assign all 3 activities" / "Share the whole unit"           |
| BCPSS teachers                            | "Baltimore City teacher?" → grade 6 → Math → Unit 1           | 4      | "Teach", "Student view", "Assign" on lesson 1                |
| Teacher sign-in                           | Teacher Login (login bar)                                     | 1      | "Sign in with Google" on `/connect/classroom/`               |
| Launch Studio                             | footer "Launch Studio"                                        | 1      | "Open student activity", "Copy link", "Print launch card"    |
| Lesson Builder                            | Launch Studio → "Open the Lesson Builder"                     | 2      | "One-tap start" cards, "Build my lesson"                     |
| Whole-Class Studio                        | More → More destinations → Whole-Class Studio                 | 3      | "Hide scaffolds", "Reveal question & model", "Print routine" |

## Accessibility

- **axe (WCAG 2.0/2.1 A/AA + 2.2 AA), serious/critical:** zero on all seven pages in EN and ES at both widths. In
  EN+ES there are pre-existing `color-contrast` failures: home (4 elements, the dimmed Spanish lines in the dark hero,
  e.g. "¿Por dónde te gustaría empezar?") and the Whole-Class Studio (2 elements). The gate allows exactly these rule ids
  on exactly these page states and fails any new one.
- **Horizontal overflow at 390px:** none, on any page, in any language.
- **Keyboard:** the login bar, main nav and a role door are all reachable by Tab with a visible focus ring. Focus order
  quirk: after load the app moves focus into the page (the home H1), so the first Tab lands on main content and the skip
  link and login bar are reached only after about 45 presses (the nav at 49, a role door at 62–67). Recorded as is; the
  gate checks reachability within 80 presses, not the order.
- **Targets:** every login-bar link, role door, visible nav item and language button is at least 24px (WCAG 2.5.8).
  Against the house 44px target, the counts of smaller visible controls are recorded per page (`under44`): home 13
  (desktop EN) / 18 (phone EN), Lesson Builder 31 / 27, BCPSS 17, Whole-Class 19 / 16. Main-nav buttons are 36–47px
  tall and language buttons 37px on phone. Reported, not gated.
- **Contrast:** apart from the EN+ES items above, axe finds no text contrast failure.
- **Overlap seen in screenshots:** on the lesson kit at 390px the floating "Aa" comfort button covers the start of
  "Teaching something else? Make a kit for any topic". In EN+ES on phone the language toast covers the top of the first
  role door for a few seconds after switching.
- **Language:** ES sets `<html lang="es">` on home and `/connect/classroom/`; teacher surfaces (lesson kit, BCPSS,
  Lesson Builder, Launch Studio, Whole-Class Studio) stay `lang="en"` with English copy in ES mode.

## What the gate holds (and what it does not)

`npm run validate:lp-core-design` sweeps the same 42 page states, 14 paths and 2 keyboard passes from the source tree and
fails when:

1. a homepage role door disappears, or leaves the first screen where it was on it;
2. a login-bar link leaves the first screen of any core page;
3. a main-nav item disappears from the bar (or from the More menu where it lived there), or its destination stops
   answering 200;
4. a new axe serious/critical issue appears on a core page state;
5. a core page overflows at 390px;
6. a path stops reaching its launch action or needs more clicks than above;
7. the login bar, nav or a door stops being keyboard-reachable or loses its focus ring, or one of those controls drops
   under 24px.

It pins no pixels, colours or copy. A redesign that legitimately changes one of these is agreed with Joel first, then
re-recorded (`node tools/validate-lp-core-design.mjs --record`) in the same commit, with the reason in the message.
