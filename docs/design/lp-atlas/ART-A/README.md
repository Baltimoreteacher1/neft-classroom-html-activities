# ART-A: scenes, emblems, grade, subject and audience art

Generator: `node tools/art/atlas-scenes.mjs` writes 24 SVGs to `access-practice-lab/pictures/atlas/`.
Contact sheet: `contact-sheet.png` (all 24 files).

## Method
Original layered cut-paper vector: back tinted architecture or horizon (token colours at low opacity), mid furniture and
rooms, foreground figures with soft ground shadows. No outlines. People are round-head geometric figures (hair as a
back shape plus a fringe, no facial features), five skin tones and three hair tones, with posture carrying expression.
Domain motifs: listening = sound arcs, headphones, ear shape; reading = open book, shelves, rising page lines;
speaking = tailed bubbles, waveform; writing = chalk lines, underline, pencil cup.

## Quality loop
1. First render: faces hidden under hair, long hair read as a beard, ear read as a question mark, giant floor pencil
   and swash muddied the writing scene, lamp glow made a grey disc, sun clashed with the lighthouse, grade-k-1 invalid.
2. Fixes: fringe drawn over the face, long hair moved behind the torso, ear redrawn as a two-tone silhouette, pencil
   cup replaces the floor pencil, glow removed, sun moved, window sky bands made solid, bubble tails re-aimed, shapes
   pooled by colour and window grids turned into patterns to meet the 24 KB cap.
3. Second pass: grade/subject/audience composition (esol staircase, student laptop offset, civic building and map
   separated). Emblems checked at 96, 48 and 24 px on light and dark.

## Checks
- All files under 24 KB (largest: scene-home 22.5 KB); every hex is in the token/skin/hair set; hue 255-335 scan clean.
- `biome check tools/art/atlas-scenes.mjs`: clean.
- `npm run validate:no-purple` needs a build and reports 60+ pre-existing `the legacy violet hex` hits in `language-studio/`; none
  in `pictures/atlas`.

## Known limits
- The script is about 2.8k lines after biome formatting, over the repo LOC guideline; it was kept as one file as briefed.
- Faces are intentionally featureless; small figures read by posture only.
- `grade-2-3` and `aud-student` have large quiet floors by design for text overlays.
