# Language Atlas: summary, coverage and open items

Direction, tokens and art live in `BRIEF.md`, `engine/design/atlas.css` and `asset-provenance.md`.
Each surface family has its own README (diagnosis, changes, rubric, verification) in this folder.
Before/after screenshots are kept outside the repo in `~/reports/lp-atlas-evidence/<FAMILY>/` and `live/`.

## Route coverage

| Family   | Routes                                                                                                                                 | README      |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| FRONT    | `/`, `/practice/**`, `/tools/**`, `/content/**`, `/access-guide/**`, `/about/**`, `/styleguide/`, `/search/` on the Language Page host | `FRONT/`    |
| LAB-HOME | ACCESS Practice Lab home, rooms, exhibition, progress                                                                                  | `LAB-HOME/` |
| LAB-ACT  | activities (all four domains), audio, reading, writing, practice tests, comfort sheet                                                  | `LAB-ACT/`  |
| BCPSS    | `/bcpss-teachers/**`, `/access-teacher/` hub                                                                                           | `BCPSS/`    |
| DATA     | `/access-teacher/predictive/` (WIDA Data Studio)                                                                                       | `DATA/`     |
| MATH     | Math literacy and Math Fluency Lab on the Language Page host (`mathAtlasHtml`)                                                         | `MATH/`     |
| GAMES    | games, adventures, studios, Book Studio, arcade                                                                                        | `GAMES/`    |
| FAMILY   | family pages, family tour, teacher tour                                                                                                | `FAMILY/`   |

EduWonderLab pages are untouched; the math skin applies only on the Language Page host.

## Verification at ship (2026-12-01)

- `validate:lp`, `validate:language-page` (51/51), `validate:self-hosted-fonts`, `validate:design-tokens`,
  `validate:css-integrity`, `validate:js-syntax`, `validate:palette` (84 lessons, 0 forbidden paint), `validate:test-writes`.
- Browser suites: `e2e:access-games`, `e2e:access-publisher`, `e2e:access-family`, `e2e:access-studio` pass.
- `e2e:access-lab` fails one postcard-share check, and it fails the same way on pristine `origin/main`.
- `e2e:access-predictive`: one check followed upstream's new "Class data" destination; the test was updated.
- Two overflow bugs found by those suites were fixed before the final deploy (Teacher Hub paper-cut wave,
  Listening player at 320px with large bilingual text).
- Smoke after deploy: 41/41. Live build `9d1ddc9`.
- Not ours: `validate:no-purple` reports the legacy violet hex in `language-studio/**`; 32 Biome errors sit in
  files this change did not touch.

## Open items

- Grades 6-8 activity pages: the lesson-frame stack still pushes the task below the first screen.
- Reading annotate row and toolbar are busy.
- No Atlas completion illustration yet; the hint ladder only got a light restyle.
- Lab header and footer are not yet Harbor.
- Studio bodies, Creation Studio, Growth, Library and Tests are lighter than the hero surfaces.
- `language-studio/**` still carries the legacy violet hex (pre-existing, outside this change).
- The first Cloudflare Pages build of this change stalled and failed with no code error; a re-push built fine.
