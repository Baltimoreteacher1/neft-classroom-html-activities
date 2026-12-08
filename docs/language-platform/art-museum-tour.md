# Art Museum Tour

Route: `/access-practice-lab/art-museum` (grade picker), `?grades=<band>` (lobby), `/art-museum/<room>?grades=<band>&task=<n>` (a gallery).
Separate from the Language Museum (`/museum`, `src/views/museum*`), which it does not touch.

## What it is

Each grade band (K, 1, 2-3, 3-5, 6-8, the same bands as `src/future-language/schema.js`) has two gallery rooms with two artworks each. Every room asks five tasks: describe, notice, compare, give an opinion with evidence, and tell the story behind a piece. Language functions, sentence frames, vocabulary and word targets are written per band (`src/art-museum/frames.js`, `model.js` `BAND_DEMAND`).

## Tiers

The learner picks a tier; the question never changes with it (`supportsFor` in `model.js`, proven in `tools/art-museum.test.mjs`).

| Tier | Support |
| --- | --- |
| 1 | The question and a sentence starter |
| 2 | Sentence frames and a word bank (tap a word to add it) |
| 3 | Frames, word bank, picture words, an English/Spanish bridge and read-aloud |

K and Grade 1 are audio-first, so "Hear the question" is offered at every tier there.

The written check (`reviewWriting`) asks for the same thinking move at every tier (a detail, a noticing word, a comparing word, a reason, a time-order word) and a word count that rises by band. A recording also finishes a task. Progress and written answers are saved only on the device (`accessPracticeLab:v1:art-museum:<band>`); recordings stay in the tab and are never uploaded. It is practice, not an assessment, and it reports no proficiency level.

## Art

All 20 artworks are original drawings in code (`src/art-museum/art.js`), made in the manner of an art movement (cut-paper collage, folk art, cave painting, mosaic, Impressionism, quilt making, Pointillism, Japanese woodblock print style, Cubism, mural painting, medieval manuscript painting, Futurism, ancient Egyptian wall painting style, Art Deco, De Stijl, Expressionism, Mexican muralism, Surrealism). None copies an existing artwork, museum image or museum text. Each museum card describes the movement in our own words and says the piece was made for this tour.

## Open items

- **Spanish is a draft.** Every Spanish string (titles, alt text, museum cards, questions, frames, glosses) needs review by a native speaker before it is presented as reviewed. The tour says so on Tier 3.
- Emoji picture cues depend on the device's emoji font.
