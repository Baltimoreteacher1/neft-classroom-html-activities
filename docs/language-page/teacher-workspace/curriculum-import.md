# Bring my curriculum: import, map and drafts

Page: `/strategies/curriculum/`. Body: `tools/lp/site/curriculum-page.mjs`. Scripts: `lp/assets/strategies/pages/curriculum.js` and `cur-*.js`. Rules: `lp/assets/strategies/curriculum/` (no DOM except the PDF.js loader). Strings: `tools/lp/data/i18n/ss-cur.json`. Spanish is a draft awaiting native-speaker review.

## Import engine (shared with the lesson editor)

`read-source.js` exports `readSource(file, {onProgress, signal, limits})`, `readText(text, {name})`, `scanIdentifiers(source)`, `SourceError`, `SOURCE_ERRORS`, `SOURCE_WARNINGS`, `LIMITS` and `ACCEPT`.

- Office and text files are read in a module worker, or on the page when a worker cannot start. PDF uses the vendored PDF.js, which has its own worker.
- The file name and its first bytes must agree. Macro files, ActiveX, password-protected files and XML with a declaration are refused. Embedded objects are counted and never opened. External links are never fetched.
- ZIP sizes are checked twice: as declared, and as bytes actually unpacked.
- Text is data. It is never run or followed, and every page must escape it.
- Not read: comments, headers and footers, deleted tracked changes, footnotes, hidden sheets, equations with structure (marked `[?]`), charts, SmartArt, animation, media, and pictures in a PDF. What was skipped in the body is counted per part, except comments, footnotes, headers and footers.

## Stored record (`ws.state.curricula[]`)

`{id, title, grade, subject, sources[], units: [{id, title, lessons[]}], updated}`

- Lesson: `{id, facts, approved, map, gone?}`. `facts` has `title, grade, subject, dates, objective, standards, vocabulary, language`.
- Fact: `{v, src, flags, by, note, file?}`. `src` is `{sourceId, kind: row|page|slide|heading, at, part, quote}`. `by: "teacher"` means a typed value; `file` then holds what the file says.
- Map: `{klu, domain, words, picked, lang, langFrom, supports, evidence, match: {id, by}, edited, stale?}`. `match.id` is a catalog id, or `""` for a gap.
- Source: `{id, name, kind, imported, link?, text?}`. `text` exists only when the teacher asked to keep pasted text. The file is not stored.

Ids come from the unit and lesson names without their numbers, so a reordered lesson keeps its id.

## Newer versions of a file

`diffCurriculum(saved, incoming)`, `applyUpdate(saved, incoming, unitIds, source, now)` and `changedLessons(diff, unitIds)` in `reimport.js`. Lessons match by id, then by name, then by objective. Teacher values are kept. A lesson that is missing from the new file is marked `gone`, not deleted. A changed lesson loses its approval and its map row is marked `stale`.

## Matching

`makeMatcher(catalog)` ranks catalog rows. Grade is a limit, and a known different subject is excluded. A suggestion needs two shared topic words, or one that is in the lesson name or word list. The page shows what matched and what is not known. This is word matching: a lesson can be called a gap when a suitable activity uses other words, and a suggestion can be wrong.

## Drafts

`drafts.js` makes four templates in the Activity Builder block format. No AI model is used and no seam for one is built. `studentCopy(draft)` returns null until every `[[Add: ...]]` blank is filled and all six checks are ticked. It copies only known student fields, so `teacher` never leaves.

## Public page reader

`POST /api/workspace/source {url}` -> `handleSourceImport`. It is off unless `WORKSPACE_SOURCE_IMPORT=1`. Sites are listed in `ALLOWED_HOSTS` (`functions/_lib/workspace/source-import-address.js`), and the list is empty, so production reads nothing until a site is added in code. `WORKSPACE_SOURCE_HOSTS` adds names only when `WORKSPACE_ENV` is `local` or `staging`. Before adding a site, check that its terms allow it. The name check does not resolve DNS, so add only sites whose DNS you trust.

## Checks

```sh
node --test tools/lp/curriculum/*.test.mjs
node tools/lp/curriculum/curriculum-e2e.mjs      # after build-site.mjs
node tools/lp/curriculum/make-fixtures.mjs       # rebuilds the same fixture bytes
```
