# Math Literacy Studio: changelog

## 2026-11-28: first release

Grades 1 to 8, reached from the Teachers area at `/access-practice-lab/math-literacy` (see the route decision in `deployment-readiness.md`).

- **Content:** 85 skills, original text, with a locked inventory (`content/mls/inventory.json`); 10 progressions; 30 roles.
- **Teach, Create, Support:** three doors; search that understands ordinary teacher language; 22 resource types with independent mathematics and language dials; edits that survive regenerate, hide and compare; save, duplicate and collections on the device.
- **Exports:** print and PDF, HTML, DOCX and PPTX, with a separate answer key.
- **Student activities:** 12 engines, 30 manipulatives, 12 games, 30 picture kinds, 60 problem families whose generated problems are re-solved by independent solvers.
- **Wiring:** sitemap and teacher site guide, home registry, early-grade gate, QA coverage rule, `validate:mls` and `e2e:mls` chained into `validate:access-lab`.

### Fixed during release testing

- A resource's teacher edits (directions, replaced questions) were lost when a question was regenerated, hidden or the compare view toggled, because the page unmounted on every re-render. Edits now carry across re-renders of the same resource only. Found by the builder scenario.
- The in-page preview frame carried the Print button's script, which its sandbox blocks. The preview now omits the button and script.
- A game's Back button did nothing useful inside the studio; the host now returns to the skill page (`onBack`).
- The Studio had no "you are here" entry in the lab sitemap (`locate()` returned nothing); fixed, and the generated site directory guide was regenerated.
- Check harnesses made portable (macOS select keys and select-all, font lookup, browser path, Python path).

### Known limits

See `deployment-readiness.md`.

## 2026-11-28: teacher alias

- `thelanguagepage.com/teachers/math-literacy[/...]` redirects to `/access-practice-lab/math-literacy[/...]` (`functions/_lib/language-page.js`, tested in `functions/language-page-host.test.mjs`). Other `/teachers/` paths are unchanged.

## 2026-11-30: Kindergarten is a full grade

- **Content:** 10 Kindergarten skills (`g0.*`, inventory 85 -> 95): count to 20, compare groups and numbers to 10, teen numbers, add and take away within 10, partners of 10, shapes, position words, sort and count, compare length, height and weight, and repeating patterns (Mathematical Practice 7 only; patterns are not a K content standard). Full authored records in `skills/g0.json`, family text in English and Spanish (Spanish unreviewed by a native speaker).
- **Mathematics:** `count` (steps "ones") and `maketen` (partners) reused by params; eight new families in `families/gk.js` with independent solvers in `tools/mls-verify/gk.mjs`. Plain stems are read-aloud short; no cue-word stems.
- **Pictures and tools:** four new picture kinds (`pictures`, `position`, `attribute`, `solid`; 30 -> 34) in `visuals-k.js`, `shape` takes `rot`; two select-only K manipulatives (position board, pattern builder; 30 -> 32).
- **Word Lab:** `wordlab-skills-gk.js`, a `pattern` solution recomputed by `tools/mls-wordlab-verify.mjs`, Spanish for the K terms.
- **Everywhere a grade is chosen:** `src/mls/grades.js` (0 = Kindergarten, "no grade" = null); teacher grade menu, home, create, support, search ("kindergarten shapes"), collections, progressions (a K statement in each strand), builder, play, Word Lab links, present quick start and exports say "Kindergarten".
- **Fluency Lab:** all 9 Kindergarten sources now link to K Studio skills (`docs/math-literacy/fluency-inventory.json` regenerated).
- **Fix:** sentence frames "A {term} is ___" now use only naming (content) terms, so position and comparison words no longer produce "A above is ___" (all grades).
