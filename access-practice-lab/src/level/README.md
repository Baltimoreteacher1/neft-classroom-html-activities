# Level engine (`src/level/`)

A classroom aid for checking and adapting text. **It is not an assessment.** It never states or implies an
official WIDA score, proficiency level or placement, and no screen may show a student a "level" as a score. The
engine is for authoring checks (is this prompt too hard for the support level I planned?) and for adapting text
with rules a teacher can read.

## What it does

| Export                             | What it gives you                                                                          |
| ---------------------------------- | ------------------------------------------------------------------------------------------ |
| `analyzeText(text, {lang, math})`  | Metrics: sentence length, clause words per sentence, tier 2 and tier 3 words, long words, discourse markers, passives, idioms, layered negation, FKGL (info only) |
| `LEVEL_BOUNDS`                     | The WIDA 1-6 bounds, read from `content/level-rules.json`                                  |
| `levelFit(text, level, {lang, math})` | `{ok, estimatedLevel, reasons:[{code, message, messageEs, evidence}]}`                  |
| `simplify(text, level, {math})`    | `{text, changes, fit, blocked}` using authored rewrite rules only                          |
| `pickUtterance({fn, level, slots, lang, rng})` (`utterances.js`) | An authored line, its Spanish bridge and its review status        |
| `languages()`, `languagesWith(feature)` (`languages.js`) | The home-language registry                                                |

`ok` means the text is **no harder than** the target. A text easier than the target is ok.
`estimatedLevel` is the lowest level whose rules the text meets (a planning estimate for a teacher). It is not a
score and must not be shown to students.

## Where the rules live

Every threshold, word list, marker, rewrite and reason message is data in `content/level-rules.json` (versioned,
inspectable). `rules.generated.js` is that file as a module, so the engine runs synchronously in node and in
browsers. Change the JSON, then run `node tools/generate-level-data.mjs`. A test fails when the module is stale.

Reused, not copied: `lang/text.js` (tokenize, sentences, syllables, FKGL), `lang/lexicon.js` (academic words,
domain hints), Word Lab (`content/wordlab-words.js` tiers), `demand/analyze.js` (idiom, passive and negation
detectors). Nothing here adds another readability implementation.

## Math-aware mode (`math: true`)

Numerals, operators, units and Grade 6 math terms (the list in `level-rules.json` plus every Word Lab word whose
subject is math) are the content of a math lesson, so they are not counted as general academic vocabulary. They are
reported as `mathTerms`, bounded by a separate generous share, and `simplify()` never edits them. `simplify()`
masks them before any rule runs, restores them after, and discards the whole rewrite if a single protected token
differs (`blocked: true`).

## Limits (read these before relying on a result)

- The bounds are authored planning thresholds. None comes from WIDA and none is a validated readability measure.
- Rules miss things and flag things that are fine. Every reason shows its evidence so a teacher can overrule it.
- Word tiers use the lab's own lists. A subject word that is not on a list is not counted as hard.
- English only. `analyzeText` throws for another `lang` rather than guessing.
- Very short texts: rates are noisy, so a rate only applies past a small free count, and the average sentence
  length only applies across two or more sentences.
- `simplify()` changes only what an authored rule names (word swaps and splitting at `, and`, `, but`, `, so`,
  `;`). It does not replace subject words it has no rule for; `fit.reasons` shows what remains above the target.
- Utterance lines are checked against `levelFit` with neutral slot words. A word a learner or lesson puts in a
  slot is not assessed.
- Passing `levelFit` does not make text good, accurate or appropriate. A teacher reviews anything students see.

## Utterance banks and review status

`content/utterances/en.json` and `es.json` are content-schema v2 blocks. Spanish bridges are machine-assisted and
stay `draft-unreviewed`; only a human decision in the review pipeline can change that, and a model can never
approve. `pickUtterance` returns that status with the line, so a screen can label it.
