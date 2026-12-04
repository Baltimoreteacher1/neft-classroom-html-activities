# Phonics studio (2026-12-04)

The phonics activities share one visual system and one set of parts, so a child who learns one knows the others.

## What a child sees

- **Letter blocks** are keycaps with a ledge that press down on a tap. Colour carries one phonics convention:
  vowels are coral (`#c2452d`), consonants are teal (`#0e7c7b`), letter teams (sh, ch, th, ck, wh, ng) are gold
  (`#f2c15b`). White text on coral and teal is 5:1 or better; ink text on gold is 8:1. A legend sits under every tray.
- **Sound boxes** (Elkonin boxes): one box per sound with a dot under it, a speaker in every empty box, and a rail that
  sweeps left to right once the word is built, as the whole word is said.
- **Picture frame**: pictures are emoji set in a frame sized so no glyph is clipped.
- **Garden / pond**: one pot (or lily pad) per word. A built word blooms; the last one grows with a short animation.
- **Letterforms**: Andika (SIL OFL), drawn for early readers, with a single-storey `a` and `g`. Files:
  `public/assets/fonts/andika-{400,700}-<hash>.woff2`, declared in `access-practice-lab/sor-path.css`.
- Motion answers a tap and is off under `prefers-reduced-motion` and `data-comfort-motion="calm"`.
  No timers, no points lost, a wrong block goes back and the sound is said again.

## Where it lives

| Surface                                | Route                                      | Module                                                                                  |
| -------------------------------------- | ------------------------------------------ | --------------------------------------------------------------------------------------- |
| Sound Builder                          | `/early/phonics`                           | `src/early/phonics.js` (logic exports unchanged: `SOUNDS`, `tilesFor`, `place`, `SETS`) |
| Word-Builder (3 levels, 10 words each) | `/early/progression`                       | `src/early/phonics-progression.js`                                                      |
| Sound Swap (new)                       | `/early/swap`                              | `src/early/swap.js`, chains in `src/early/swap-content.js`                              |
| Rhyme & Rhythm Pond                    | `/early/rhyme`                             | `src/early/rhyme.js`                                                                    |
| Phonics Path (58 lessons)              | `/science-of-reading/path`, `/lesson/<id>` | `src/sor/path.js`, `src/sor/player.js`                                                  |

Shared parts: `src/early/ph-ui.js` (`blockHTML`, `kindOf`, `speakerHTML`, `pictureHTML`, `gardenHTML`, `padsHTML`,
`segmentsHTML`, `stepsHTML`, `legendHTML`). Styles: the `Phonics studio` and `Phonics Path` sections of
`access-practice-lab/sor-path.css` (selectors are `.ph*` and `.sor2-*`).

## Sound Swap

Each chain changes exactly one sound per step (hat, cat, cap, map, mop). The child hears the new word, taps the sound
that has to change (a wrong box says both words and highlights nothing), then picks from three blocks of the same kind.
Chains are authored in `swap-content.js` and gated by `tools/access-phonics-studio.test.mjs`: one changed unit per step,
the right block offered once, the old sound never offered, every sound speakable.

## Phonics Path

Units are collapsed `<details>`; the unit holding the next lesson opens. The 58-lesson page went from about 14,500px to
about 5,000px. Lesson stages use the same blocks; the Learn cards, sound boxes and build tiles are coloured by kind.

## Not done

- Spanish strings are teacher-drafted and unreviewed (`// ES-REVIEW`).
- No classroom or child testing yet. Pictures are emoji, so they render differently per device.
- Sight Word Treasures and Picture Word Cards keep their earlier look.
