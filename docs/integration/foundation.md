# Integration: foundation (level engine, utterance banks, language registry, shared UI)

Branch `claude/site-and-flagship-foundation`. Read by the compiler, live and characters workers and by the lead.
All paths are under `access-practice-lab/` unless they start with `tools/`, `docs/` or `scripts/`.
**Rule for every consumer:** the level is a TARGET support level chosen by an author or teacher. Never display a
student "level" as a score, never call it a WIDA score, never store it as a student attribute.

## Level engine (`src/level/index.js`, pure ES, no DOM)

```js
import { analyzeText, levelFit, simplify, LEVEL_BOUNDS, protectedSpans } from "../level/index.js";

analyzeText(text, { lang: "en", math: false })
  -> { lang, math, truncated, sentences, words, avgSentenceWords, maxSentenceWords, longestSentence,
       maxClausesPerSentence, clauseRate, tier2Count, tier3Count, longWordCount, tier2Rate, tier3Rate,
       longWordRate, tier2Words[], tier3Words[], longWords[], mathTermCount, mathTermRate, mathTerms[],
       protectedCount, numerals[], markers:[{id,level,word,start}], passives[], idioms[], negations[],
       flesch, sentenceDetail:[{text,words,clauses}] }          // throws RangeError for lang !== "en"
LEVEL_BOUNDS                // frozen { 1..6: { level, name:{en,es}, avgSentenceWords, maxSentenceWords, ... } }
levelFit(text, targetLevel, { lang: "en"|"es", math: false })
  -> { ok, targetLevel, estimatedLevel, aboveTop, metrics,
       reasons: [{ code, message, messageEs, evidence, level, quote? }] }   // targetLevel must be integer 1-6, else RangeError
simplify(text, targetLevel, { math: false })
  -> { text, changes: [{ rule, kind: "word"|"split", from, to, at }], fit: levelFit(result), blocked }
```

Reason codes: `empty long-sentence avg-sentence clauses-per-sentence clause-rate tier2-words tier3-words long-words
math-terms marker-too-advanced passive-voice idiom complex-negation`. Pass `math: true` for math lesson text.
Also exported: `assertLevel, estimateLevel, reasonsFor, LEVELS, NOTICE, RULES_VERSION, MAX_TEXT_CHARS`.
Rules are data: `content/level-rules.json` (edit, then `node tools/generate-level-data.mjs`).
Do not import `level-rules.json` in the browser; the engine already carries it as `rules.generated.js`.

## Utterance banks (`src/level/utterances.js`)

```js
import { pickUtterance, seededRng, safeSlot, FUNCTIONS, defaultBank } from "../level/utterances.js";

pickUtterance({ fn, level, slots = {}, lang = "en", rng = Math.random, avoid = [] })
  -> { id, fn, level, text, bridge?, bridgeLang?, reviewStatus, fellBack, rejectedSlots[] }
```

- `fn` is one of `greet ask clarify encourage hint correct_gently move_on`. `correct` is accepted as an alias for
  `correct_gently` (docs/build-plan.md section 10 calls it `correct`).
- `text` is always English. `lang` is the learner's HOME language; when a bridge bank exists for it (today `es`)
  `bridge` carries the home-language line. Show a visible "draft" mark whenever `reviewStatus !== "reviewed"`
  (use `reviewBannerHTML` or `reviewMark`). Machine-assisted Spanish is `draft-unreviewed`.
- Slots are `{word}` and `{topic}`. Slot text must pass `safeSlot` (letters, numbers, inner space, apostrophe,
  hyphen; at most 40 characters and 4 words). An unsafe or missing slot makes the picker choose a line that needs
  no slot and sets `fellBack: true` and `rejectedSlots`. Always safe to call with untrusted slot text.
- Deterministic given `rng` (`seededRng(seed)` is provided). `avoid` is a list of recent ids to skip.
- Throws `TypeError` for an unknown `fn` or a non-function `rng`, `RangeError` for a level outside 1-6.
- Data: `content/utterances/en.json`, `es.json` (content-schema v2 blocks; 42 cells x 4 variants, 168 lines).
  Add a variant by editing the JSON and running `node tools/generate-level-data.mjs` (it re-stamps the hash).
  A test requires every line to pass `levelFit` for its own level.

## Language registry (`src/level/languages.js`)

```js
import { languages, languagesWith, getLanguage, supports, createLanguageRegistry } from "../level/languages.js";
languages()                 // [{ code, name, nativeName, dir, reviewStatus, features:{ui,family,captions,bridge}, sources, note }]
languagesWith("bridge")     // entries with that feature on (today: es only)
supports("es", "captions")  // boolean
```

`reviewStatus` is `none` or `draft-unreviewed` only; the registry cannot claim a review. A feature may be on only
for a language that has text. To add a language: add an entry to `content/languages.json`, run the generator.

## Shared UI (`src/ui/shared/`)

Each module exports `render<Name>HTML(props)` (returns an escaped HTML string) and `wire<Name>(root, handlers)`
(returns `{ destroy }`). Load the stylesheet once from the consumer: `await ensureSharedUi()` from
`src/ui/shared/index.js` (it calls `ensureStylesheet("shared-ui.css")`; the file lives at the lab root like every
route stylesheet so the offline precache finds it). Never add a `<link>` to `index.html`.
Strings use the lab's `T/S` pattern: pass `I` from `i18nFor(ctx)` (or `makeI18n(mode)`).
Exact prop and handler signatures are listed in the "Shared UI signatures" section below.

## Data-map flows

This feature adds no fetch, no AI call and no storage write. `record-control.js` uses `MediaRecorder` on the
device and hands a `Blob` to the caller; it never uploads. See `docs/integration/foundation.flows.json`.

## Shared UI signatures (as built)

`I` is `makeI18n(mode)` / `i18nFor(ctx)` from `src/i18n.js`. Every `render*HTML` returns an HTML string with all
interpolated text escaped. Every `wire*` takes the element that contains the markup (event delegation, nothing is
attached outside `root`) and returns an object with `destroy()`.

```js
import { ensureSharedUi, renderLevelChipHTML, wireLevelChip, renderReviewBannerHTML, wireReviewBanner,
  renderHomeLanguageToggleHTML, wireHomeLanguageToggle, renderRecordControlHTML, wireRecordControl,
  renderCaptionStripHTML, wireCaptionStrip, nextState } from "../ui/shared/index.js";

await ensureSharedUi();   // loads shared-ui.css once, by name, from the lab root

renderLevelChipHTML({ I, level: 1-6, kind: "support"|"reading"|"speaking" })   // "Level 3 support"; throws RangeError on a bad level/kind
wireLevelChip(root) -> { destroy }                                              // label only, nothing to wire

renderReviewBannerHTML({ I, detail?, blockId?, claim?, actionLabel?: {en,es} })  // "Teacher review required" unless claim = claimFor() result with reviewed:true
wireReviewBanner(root, { onReview(event) }) -> { destroy }                      // the optional [data-act="review"] button

renderHomeLanguageToggleHTML({ I, value: ""|code, languages?, feature = "bridge" })  // "English only" + registry languages with that feature
wireHomeLanguageToggle(root, { onChange(code) }) -> { destroy, set(code) }      // code "" = English only; arrow keys move focus

renderRecordControlHTML({ I, state = "idle" })                                  // states: idle asking recording recorded denied error unsupported
wireRecordControl(root, { I, onRecorded(blob), onDiscard(), onState(state), maxMs = 60000, env? })
  -> { state(), destroy() }       // renders itself into `root`; env = { getUserMedia, MediaRecorder, URL, Audio } for tests; destroy() stops tracks and revokes the URL

renderCaptionStripHTML({ I, lines: [{ id, text, lang?, lowConfidence? }], showSimpler = true, showCheck = true, label? })
wireCaptionStrip(root, { I, onSimpler(id), onCheck(id), maxLines = 6, showSimpler, showCheck })
  -> { setLines(lines), append(line), destroy }   // role="log" polite live region, text only, keeps the last maxLines lines
```

Notes for consumers:
- `record-control` never uploads, stores or recognises speech. The Blob is yours; a flow that keeps or sends it
  must be declared in your own data-map part.
- `caption-strip` shows `lowConfidence` lines with a "Check this" flag; "Say it again simpler" and "Tell the
  teacher to check this" call your handlers. Producing the simpler text is yours (use `simplify()` or an authored
  alternative, never a model writing student-facing text).
- `review-banner` is for teacher-facing drafts. Never pass a `claim` you built yourself; only `claimFor()` output.
- The stylesheet is `access-practice-lab/shared-ui.css` (lab root, like every route stylesheet, so the service
  worker precache finds it). The brief named `src/ui/shared/shared-ui.css`; `ensureStylesheet` only resolves names
  at the lab root and the sync script only precaches sheets named that way.
- Tests: `tools/level-engine.test.mjs` (engine, bank, registry, freshness) and `tools/shared-ui.test.mjs` (jsdom, axe, keyboard).
