# Case File engine

One scene descriptor, several outputs. Descriptors live in `assets/casefile/scenes.mjs` (pure data and arithmetic).

| Output | How |
| --- | --- |
| Web explainer (SVG, Web Animations API, reduced-motion aware) | `assets/casefile/stage.js`, styled by `casefile.css` |
| Narration (EN/ES, local Kokoro, per line) | `~/hf-lab/.venv/bin/python tools/casefile/build-audio.py` -> `assets/casefile/audio/` |
| MP4/WebM preview (kit renderer) | `tools/casefile/render-preview.sh` (uses `~/casefile-kit`, outside this repo) |
| Transcript and static alternative | always on the card ("Read every step"), plus the finished picture |

## Where it is wired

- **Family Practice** (`lessons/<id>/homework`): `curriculum/family-connections/shared/family-shell.js` calls `bootFamilyCaseFile()`. One card under the hero, a single Watch button, a think-first pause before the last step, a "how to help without giving the answer" line. Language follows the page.
- **Practice Labs** (`curriculum/learning-labs`): after 2 wrong tries on one item (`MISS_LIMIT`), `explainAfterMisses()` adds the explainer for that item's own lesson under the feedback line. The lab keeps its answer, score and retry. The rule is a visible miss count, not a diagnosis.

## Rules

1. Scenes never grade, store or fetch (enforced by `tools/casefile-scenes.test.mjs`).
2. Numbers are computed in `scenes.mjs` and recomputed independently in the test.
3. Units 1 and 10, `mstar-practice`, `fluency-adventures` and `language-studio` are never touched (`EXCLUDED_*`).
4. A lesson only gets a card if `LESSON_TEMPLATE` names a topic-matched template. Unmapped lessons get nothing.
5. Reduced motion: no autoplay, steps advance by button, no animation.
6. Add a template: write it in `scenes.mjs`, add its arithmetic to the test, map lessons, rerun `build-audio.py`.

## Grade bands

`BANDS` holds K-2, 3-5 and 6-8 tokens. Only 6-8 is used on the site today (every mapped lesson is Grade 6; the Future Language Case Files card shows at every grade band with the 6-8 treatment). The other bands are untested tokens.

## Licence note

The upstream Case File kit (https://bruce-case-story-file.pages.dev/) ships no LICENSE file and gates its download behind a social-post unlock. This repo contains none of its code or output: the kit lives in `~/casefile-kit`, and the web engine here is original. Any rendered video derived from the kit's code should stay unpublished until its terms are confirmed with the author.
