# Art Museum Tour

Route: `/access-practice-lab/art-museum` (grade picker), `?grades=<band>` (lobby), `/art-museum/<room>?grades=<band>&task=<n>` (a gallery).
Separate from the Language Museum (`/museum`, `src/views/museum*`), which it does not touch.

## What it is

Each grade band (K, 1, 2-3, 3-5, 6-8, the same bands as `src/future-language/schema.js`) has two gallery rooms with two artworks each. Every room asks five tasks: describe, notice, compare, give an opinion with evidence, and tell the story behind a piece. Language functions, sentence frames, vocabulary and word targets are written per band (`src/art-museum/frames.js`, `model.js` `BAND_DEMAND`).

## Tiers

The learner picks a tier; the question never changes with it (`supportsFor` in `model.js`, proven in `tools/art-museum.test.mjs`).

| Tier | Support                                                                    |
| ---- | -------------------------------------------------------------------------- |
| 1    | The question and a sentence starter                                        |
| 2    | Sentence frames and a word bank (tap a word to add it)                     |
| 3    | Frames, word bank, picture words, an English/Spanish bridge and read-aloud |

K and Grade 1 are audio-first, so "Hear the question" is offered at every tier there.

The written check (`reviewWriting`) asks for the same thinking move at every tier (a detail, a noticing word, a comparing word, a reason, a time-order word) and a word count that rises by band. A recording also finishes a task. Progress and written answers are saved only on the device (`accessPracticeLab:v1:art-museum:<band>`); recordings stay in the tab and are never uploaded. It is practice, not an assessment, and it reports no proficiency level.

## Art

All 20 artworks are original drawings in code (`src/art-museum/art.js`), made in the manner of an art movement (cut-paper collage, folk art, cave painting, mosaic, Impressionism, quilt making, Pointillism, Japanese woodblock print style, Cubism, mural painting, medieval manuscript painting, Futurism, ancient Egyptian wall painting style, Art Deco, De Stijl, Expressionism, Mexican muralism, Surrealism). None copies an existing artwork, museum image or museum text. Each museum card describes the movement in our own words and says the piece was made for this tour.

## Gallery Lab (experiments)

Four extra rooms off the lobby, all at the same three tiers and all on-device. Pure logic is in `src/art-museum/{hotspots,games-model,lab-model}.js` (unit-tested in `tools/art-museum.test.mjs`); views are `src/views/art-museum-lab.js` and `art-museum-games.js`.

- **Look closer.** A button on each artwork opens five numbered spots (44px, `aria-pressed`, out of the tab order until opened). Each reveals a vocabulary word with a hear button; finding all five earns the "Closer look" badge.
- **Mystery Artwork** (`/art-museum/mystery`). Clues come from the artwork's own description, one at a time, plus a vocabulary clue and the art movement. Fewer clues earn more points. The learner then gives a reason that must reuse a word from the clues they saw.
- **Describe-to-Draw** (`/art-museum/barrier`). The learner describes a target scene; a "robot artist" parses the words (colour, shape, size, position, tolerating one-letter misspellings) and draws what it understood. A model description per scene is proven to reproduce its own target.
- **Remix Studio** (`/art-museum/remix`). Four sliders (warmer/cooler, brighter/darker, softer/sharper, more colorful/grayer) and a before/after wipe, using an SVG filter with no hue rotation, so no purple is ever made. The note must name what changed and give a reason.
- **Visitor's Journal** (`/art-museum/journal`). Eight badges (computed, never awarded for a score), written answers and remix notes, saved as a `.txt` file or printed.
- **Support fading.** After three finished tasks at a tier the lobby and gallery offer one step less help. The learner can say no.
- **Curator's nudge.** After a passing answer, one optional follow-up (a reason, a comparison or a feeling) for a move the answer left out.

Saved fields (`lab` inside the same per-band key) are rebuilt by `cleanLab`, which drops unknown ids and clamps values. Speech-to-text was left out on purpose: the page promises recordings never leave the device, and no on-device recognizer is proven here.

## Play rooms, XP and daily quest

Four more rooms and a progress layer, all at the same three tiers, all device-only, none timed. Logic is in `src/art-museum/play-model.js` (unit-tested); the view is `src/views/art-museum-play.js`.

- **Word Match** (`/art-museum/match`): three rounds of picture and word cards from the band's own vocabulary; no word repeats across rounds; cards are turned back by the next tap, not a timer.
- **Treasure Hunt** (`/art-museum/hunt`): read or hear a word, tap the matching spot in the artwork. A second miss gets a location hint ("Look at the top left part") that never names the word.
- **Curate an Exhibit** (`/art-museum/exhibit`): pick three artworks for a theme and explain the choice; the writing must give a reason and name at least two picks.
- **Chat with the Curator** (`/art-museum/chat`): three questions (describe, opinion, story). A thin answer gets a gentle follow-up, not a score.
- **XP, levels, streak, daily quest**: XP and level are derived from what was done (no stored score), the streak from visit dates, and one featured activity per day gives a bonus. Five new badges. The only new stored data are dates and the quest mark, rebuilt by `cleanLab`.

## The Artwork You Can't See (curator challenge)

One activity in four steps: **Notice, Describe, Revise, Curate**. Imani, a fictional and scripted visitor who is blind, makes raised-line drawings. The learner describes one part of an artwork; she draws only what the words say, asks one question that depends on them, and the learner revises and writes a museum label.

| Route (`/access-practice-lab/art-museum` +) | What it is |
| --- | --- |
| `/curator/<artwork>?grades=<band>&step=look\|describe\|revise` | Steps 1 to 3 |
| `/exhibit/<artwork>?grades=<band>` | Step 4, inside Curate an Exhibit |
| `/teach/<artwork>` | Projector routine, three levels of help, one-page gallery card, student link |
| `/at-home/<artwork>` | Five-minute family game in English and Spanish |

All four open without a login or a grade. Artworks: `hokusai-wave` (Grades 2 to 8), `k-farm` (K and 1), and the unfamiliar ones for independent work, `homer-whip` and `g1-winter`.

- **For lesson tools:** `src/art-museum/curator-catalog.js` exports `CURATOR_ACTIVITIES` with stable ids (`art-museum-curator:<artwork>`) and link builders.
- **To add an artwork:** write one entry in `curator-data.js` (evidence in words, every pair's relationships, known facts, ideas, unknowns) and one in the catalog. `validateCuratorWork` in `curator-model.js` names anything missing.
- **Rules kept by the tests:** the choices drive the drawing, the question and the replies. Typed words only fill in choices, and unclear ones are marked for the learner to check. Wording, length and accent never unlock anything. Several descriptions are accepted. There is no score.
- **Evidence for everyone:** the numbered list carries the same facts as the picture, so a blind or low-vision learner can be the curator. No blindfolds and no simulated blindness.
- **Saved** as `lab.curator` in the tour's per-band record. Older records read unchanged. Recordings stay in the tab.
- **Spanish** is a draft that needs review by a native speaker.

Tests: `tools/art-museum-curator.test.mjs` (in `npm test`) and `node tools/art-museum-curator-e2e.mjs` (Chromium; `SHOTS=<dir>` saves screenshots).

## Holo Tour (all four WIDA domains on one artwork)

`/art-museum/holo` is the one guided path that uses listening, reading, speaking and writing on a single artwork, in that order, with one station on screen at a time. The lobby shows it as a single door above the galleries; each gallery links to it under its language strip. Logic is in `src/art-museum/holo-model.js` (unit-tested); the view is `src/views/art-museum-holo.js`, styles in `art-museum-holo.css`.

- **Listen.** The audio guide reads the artwork's description (its alt text) aloud. The learner picks the art word the guide said from three. The right word is one of the artwork's own words that the description says; the other two are art words from the band's other artworks that it does not say (tested for every artwork). A wrong pick is crossed out and never reveals the answer. The guide's words can be shown as text, and are shown up front when the device cannot speak. The right word then lights up on the art.
- **Read.** The museum card, then one authored question per artwork (`READ_ITEMS`, English and a Spanish draft) that the card answers. Several wrong answers come from other cards, so the learner has to read the card.
- **Speak.** "Be the audio guide": describe the art for someone who cannot see it. A recording counts (recorder key `art-museum:holo:<artId>`), or "I said it to a partner" when there is no microphone.
- **Write.** The exhibit label: the band's minimum words and at least one art word from this artwork.
- **Holo card.** All four stations mint a card (art, title, the learner's label, the four domains) for the band's Holo Vault. Each card is worth 30 XP. Every station also lights that domain in the gallery's language strip.

Tiers apply as everywhere else (Tier 1 starter only; Tier 2 frames and word bank; Tier 3 adds pictures, Spanish and read-aloud). Saved as `lab.holo` (`{ [artId]: { listen, read, speak, write, label } }`), rebuilt by `cleanHolo`. The card tilt, scan lines and mint animation run only with `prefers-reduced-motion: no-preference`. Browser coverage: two cases in `tools/art-museum-e2e.mjs` (K Tier 3, Grades 6–8 Tier 1).

## Meet the Artists (real artworks)

`/art-museum/artists?grades=<band>` is a wing of 48 real artworks in the public domain or released as CC0, from about 1350 BCE to 1936: paintings, prints, a photograph, a bronze sculpture, a Greek vase, an embroidered tapestry, a Persian book page, a Mughal album page, a Chinese handscroll and a newspaper comic (Hokusai, Van Gogh, Monet, Vermeer, Bruegel, Leonardo, Rousseau, Cassatt, Kandinsky, Hilma af Klint, Dorothea Lange, Posada, Friedrich, Zhang Zeduan, the Nebamun tomb painters, Exekias, Rodin, the Bayeux embroiderers, Sultan Muhammad, Tanner, Velasco, Winslow Homer, Winsor McCay, Ustad Mansur). The second collection (2026-12-16) adds 24 works chosen so each grade band finds art that holds it: for K–2 Dürer's Young Hare, Cassatt's Little Girl in a Blue Armchair, Itō Jakuchū's rooster, Edward Hicks's Peaceable Kingdom, Franz Marc's Bull, Audubon's Harlequin Duck and an Egyptian cat coffin; for 3–5 Arcimboldo's Vertumnus, an Acoma parrot olla, Seurat's Grande Jatte, a Benin brass plaque, Kim Hong-do's Ssireum, Hiroshige's Sudden Shower, Rosa Bonheur's Lion and Harriet Powers's Pictorial Quilt; for 6–8 Fan Kuan's Travelers among Mountains and Streams, Caillebotte's Paris Street; Rainy Day, an Ilkhanid lustre mihrab tile, a Moche portrait vessel, a Chilkat Tlingit dance blanket, the Coronation Stone of Moctezuma, Raja Ravi Varma's Galaxy of Musicians, Kuniyoshi's Takiyasha and the Skeleton Spectre and Edmonia Lewis's The Old Arrow Maker. Images come from Wikimedia Commons (public domain or CC0) and the Art Institute of Chicago (CC0). Each work is picked for one or more grade bands in `masters-bands.js`; the gallery shows the band's picks first with a "Picked for …" badge and filter, and every work stays open to every band. Living or recent artists whose work is still under copyright (Kusama, Wiley, Ringgold, Lawrence, Bearden, Kahlo, Rivera, O'Keeffe, Carle) are not hosted. The lobby shows it as a door above the Holo Tour. Logic: `src/art-museum/masters-model.js`; content: `masters-data-a.js` to `masters-data-e.js`, grade picks in `masters-bands.js`; sources and licences: `masters-credits.js`; views: `src/views/art-museum-masters.js` and `art-museum-masters-stations.js`; styles: `art-museum-masters.css`.

Each artwork (`/art-museum/artists/<id>?grades=<band>&step=<station>`) has five stations, one on screen at a time:

1. **Bring it back.** The artwork starts faded. Each detail the learner names in a description (stems and one-letter slips are forgiven) paints that part back in full color; three details restore the whole work. A hint points to a part of the artwork and gives the first letter, never the word. K and Grade 1 tap word chips.
2. **Wake the art.** Speech bubbles on the artwork: the wave, the moon, a tired hunter, Achilles. Each one speaks (read aloud), asks the learner something, and answers back once the learner replies.
3. **Ask the artist.** An interview chat. The learner writes questions; the artist answers in the first person. Nine topics (who, when, where, how, why, colors, feeling, the hard part, a secret); three finish the station. A statement gets a request for a question, a missing question mark gets a tip, a question about a detail gets a question back. Early bands tap question cards.
4. **Be the artist.** A visitor asks the learner, now the artist, three questions. An answer needs the first person and one true fact from the artist's own answers (the interview notes can be opened). A recording also counts. Early bands pick which line the artist would say, then say it aloud.
5. **Studio card.** Choose where to hang the artwork and give a reason (because/so). The card goes on the learner's Studio Wall in the gallery.

The gallery also has genre filters and **Whose voice?**, five rounds of matching an artist's words (name hidden) to one of three artworks.

**Facts about real people.** Every answer keeps to well-documented facts about the artist and the work. Where the maker is unknown (Nebamun's tomb, the Bayeux Tapestry) the "artist" says so. Spanish is a draft, like the rest of the tour.

**Images.** Resized WebP copies of Wikimedia Commons files, each public domain or CC0 (`masters-credits.js` links the source page; each artwork shows its credit). They live in `access-practice-lab/masterworks/`, outside `pictures/`, so the offline worker does not precache 4 MB; a page loads only the artwork it shows. `validate:no-purple` skips these rasters because a reproduction must keep the artist's colors; code and text in the wing are still scanned.

Saved on the device only (`accessPracticeLab:v1:art-artists:<band>`, rebuilt by `cleanMasters`). Tests: `tools/art-museum-masters.test.mjs` (in `npm test`) and `node tools/art-museum-masters-e2e.mjs` (Chromium: all stations at Grades 3–5, the K tap path, axe, 390px, console).

## Open items

- **Spanish is a draft.** Every Spanish string (titles, alt text, museum cards, questions, frames, glosses) needs review by a native speaker before it is presented as reviewed. The tour says so on Tier 3.
- Emoji picture cues depend on the device's emoji font.
