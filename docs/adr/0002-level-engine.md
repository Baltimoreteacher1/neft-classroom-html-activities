# ADR 0002 - Level engine: rules as data, a classroom aid and never a score

Status: accepted, 2026-12-02. Scope: `access-practice-lab/src/level/`, `content/level-rules.json`.

## Context

Compiler, live captions, talking characters and Snap-a-Page all need to ask "is this text within reach of a
learner working at support level N (WIDA 1-6)?" and "make it simpler". The audit (docs/audit/03, D.3 and D.6) found
no function mapping text to a level and seven separate FKGL/syllable copies. The AI promise (docs/build-brief.md
rule 5) forbids a model giving a level or score and forbids model-written student work.

## Decision

1. One pure ES module set (`analyzeText`, `levelFit`, `simplify`, `LEVEL_BOUNDS`) that runs in node and browsers.
2. It extends what exists: `lang/text.js` primitives, `lang/lexicon.js` and Word Lab word lists, and the idiom,
   passive and negation detectors in `demand/analyze.js`. No eighth readability implementation.
3. Every threshold, word list, discourse-marker level, rewrite rule and reason message is data in
   `content/level-rules.json`, versioned and readable by a teacher. `tools/generate-level-data.mjs` writes
   `rules.generated.js` so the engine is synchronous without a fetch; a test fails when it is stale.
4. `levelFit` returns reasons with evidence (code, English and Spanish message, the quoted words), not a bare
   pass or fail. `ok` means no harder than the target. `estimatedLevel` is the lowest level whose rules the text
   meets and exists for authoring checks.
5. `simplify` uses authored rules only (word swaps, splitting at `, and`, `, but`, `, so`, `;`). Numbers, operators,
   units and Grade 6 math terms are masked before any rule and the result is discarded if any protected token
   differs. Math-aware mode counts those tokens apart from general academic vocabulary.
6. The UI never shows a student a level as a score. The chip says "Level 3 support" on a text, as a target.
   Docs state: not an assessment, not an official WIDA score or placement.

## Consequences

- Bounds are authored planning thresholds, not WIDA data and not validated readability cuts. The README lists
  limits plainly. A teacher can overrule any reason.
- Short texts are noisy: rates apply only past a small free count and the sentence average only across two or
  more sentences.
- Changing a bound means editing JSON and regenerating, then updating fixtures; the fixtures at every level make a
  silent drift visible.
- English only. Another source language is a data and detector change.
