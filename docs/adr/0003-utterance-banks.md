# ADR 0003 - Authored utterance banks and the review pipeline

Status: accepted, 2026-12-02. Scope: `content/utterances/{en,es}.json`, `src/level/utterances.js`, `content/languages.json`.

## Context

Talking characters, captions helpers and prompts need short, kind lines at each support level. The AI promise says
a model may choose among moves the author wrote and never writes learner-facing text. Spanish written by a model
is draft until a native speaker reviews it (D-05).

## Decision

1. Lines are authored data: 7 functions (greet, ask, clarify, encourage, hint, correct_gently, move_on) x 6 levels,
   at least 4 variants per cell, one of them needing no slot. `correct` is accepted as an alias for `correct_gently`.
2. Each bank file is a content-schema v2 block (`kind: lp_lab`) with provenance and a content hash, stamped by
   `tools/generate-level-data.mjs`. Review state is `draft` for every dimension and for `translation.es`; only a
   human decision through the review pipeline (`shared/content-schema/v2.mjs`, `functions/api/review/*`) can change
   it, and a model can never approve. The generator resolves `effectiveState()` in node and embeds the result, so
   browsers need no review code and a changed line reads as in-review again.
3. Spanish is a bridge (a home-language gloss beside the English line), each marked `draft-unreviewed` and
   `machineAssisted`. `pickUtterance` returns that status with the line so a screen can label it.
4. A test requires every line to pass `levelFit` for its own level (slots filled with neutral sample words), to be
   free of scoring and shaming words, and to have a bridge with the same slots.
5. Slot filling accepts only short plain text (letters, numbers, inner space, apostrophe, hyphen; at most 40
   characters and 4 words). Anything else is refused and the picker uses a line that needs no slot.
6. The language registry (`content/languages.json`) lists languages and per-feature switches (ui, family,
   captions, bridge). It can hold only `none` or `draft-unreviewed`; it cannot claim a review. A feature can be on
   only for a language that has text. Adding a language is a data change plus the generator.

## Consequences

- 168 English lines and 168 Spanish bridges need a human read before they leave draft. Gendered Spanish forms
  (listo, bienvenido, seguro) need a native speaker's choice.
- The utterance data ships twice (JSON for review and precache, generated module for synchronous use); a
  freshness test keeps them identical.
- The lp-review registry (`shared/lp-review/registry.generated.js`) is not extended here, so these blocks do not
  yet appear in the reviewer queue. See D-foundation-02.
