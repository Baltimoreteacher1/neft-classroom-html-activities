# Assessment simulator picture layer: design system

How the ACCESS Practice Lab assessment simulator (`/access-practice-lab/assess/<set>`) shows pictures, decides
supports, and points at evidence. It's written for authors who add pictures to items and for engineers who change the
layer.

Code: `access-practice-lab/src/acc/picture/`. Styles: `access-practice-lab/acc-picture.css`. Picture map:
`access-practice-lab/content/assess/pictures.json`. Tests: `tools/acc-picture.test.mjs` (unit),
`tools/acc-picture-e2e.mjs` (browser). Art review: `node tools/acc-picture-sheet.mjs out.png`.

## The switch

The layer is on by default. `?pictures=off` turns it off for that browser (remembered in `localStorage`
`acc.pictures`), and `?pictures=on` turns it back on. When it's off, the canvas gets no `deps.picture`, every engine
hook is skipped, and the simulator draws exactly as it did before. Turning it off needs no redeploy.

## Rules every screen keeps

1. **One focus.** The question comes first. Tools wait behind one summary (opened once, they stay open). There is
   one primary button.
2. **Every picture earns its place.** It shows what the item's words already say (a scene the prompt describes, a
   choice, a step, an object). Pure decoration is not allowed.
3. **Pictures never give the answer away.** A set of choices, steps, tokens or zones is pictured completely or not
   at all, and no two parts share a picture. The test enforces both. Characters' faces stay neutral when a later
   item asks how a character felt.
4. **Text is always real text.** Choice text stays in the DOM, and choice pictures are `aria-hidden` because the text
   names them. Scenes and story panels are `role="img"` with alt text that says what the picture shows.
5. **Supports fade by band and disappear in a test simulation** (see the scaffold model below).
6. **Help is honest.** Any on-demand help (a word gloss, choices read aloud, naming objects in a picture, helpers,
   an example answer) is saved with the session (`tools.helped`) and makes the item _supported_, never "on my own".

## Scene system

`art-kit.js` is the drawing vocabulary: palette `C`, skin tones `SKIN`, hair `HAIR`, backgrounds (`sky`, `ground`,
`wall`, `road`), props (`tree`, `kite`, `bus`, `lamp`, `magnet`, ...) and `person({...})`, the one cast builder
(skin, hair style, shirt, pose of arms and legs, expression, optional vest, apron, goggles or skirt).

- **Scenes** are 400 × 250 and live in `scenes-lr.js` (listening, reading) and `scenes-sw.js` (speaking, writing).
  Each one has `title`, `alt`, `objects` (`[id, label]` pairs) and `draw()`. Wrap each named object in
  `obj(id, markup)` so hotspots and feedback can find it.
- **Cards** are 160 × 120: one choice, step, token, zone or story panel. Each card has `alt` and `draw()`. A set of
  cards for one item shares the same background, so no card stands out.
- **Style:** flat fills, 1.5–2 px navy (`#17324D`) outline on people and key props, soft ground shadows, gradients
  only in the sky, and no purple. Palette: navy `#17324D`, teal `#1FA6A2`, off-white `#F7F4EC`, amber `#F2C15B`,
  and coral `#E07A5F` (speaking), plus nature colours.
- **Cast:** each named character has one look everywhere (`CAST` in each scenes file), with varied skin tones and
  hair, including a hijab.
- **Budget:** each scene stays under 40 KB gzipped (the test checks it). The real scenes run 1–3 KB because they're
  drawn from code and need no image downloads.

To add a scene: add an entry to the right scenes file, run `node tools/acc-picture-sheet.mjs /tmp/sheet.png` and look
at it, then run `node --test tools/acc-picture.test.mjs`.

## Picture map (`content/assess/pictures.json`)

Items and stimuli stay unchanged. The map says what goes where.

```json
{
  "stimuli": {
    "<set>:<stimulus>": { "scene": "park-kite" },
    "<set>:<passage>": { "scene": "puppet-setup", "after": 1, "caption": "..." },
    "<set>:<prompt>": { "panels": ["mitten-1", "mitten-2"], "panelLabel": "Scene" }
  },
  "items": {
    "<item>": {
      "options": { "<choice id>": "<card>" },
      "steps": { "<ordering id>": "<card>" },
      "tokens": { "<matching left / drag token id>": "<card>" },
      "zones": { "<matching right / drag zone id>": "<card>" },
      "evidence": ["a quote copied word for word from the stimulus"],
      "partner": true,
      "words": ["key", "words", "for speaking or writing"]
    }
  },
  "glosses": { "<set>:<passage>": { "word": { "def": "plain definition", "es": "Spanish" } } }
}
```

Custom sets (`/assess/custom?ids=...`) find the same pictures, because their stimulus ids are `<set>__<stimulus>`.
`validatePictures()` checks the following against the real bank: every key exists, every picture exists, the
all-or-none rule, no shared pictures, every evidence quote word for word, every gloss word in its passage, and
partners and key words only on speaking and writing items.

**Smart picture reuse.** An author makes a new picture item by naming a scene and cards in this file, with no new
art. Anything a learner sees comes from the library.

## Item shell

`engine/canvas.js` draws the frame: the prompt and stimulus pane, the question pane, the response, one primary
action and the question dots. The layer adds to it through five hooks, and each one is a no-op when the layer is off.

| Hook                                   | What it does                                                                                                                                                  |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `stimulus({stim, item, scroll})`       | Scene under the title, inline figure after a paragraph, or numbered panel strip. Learning mode adds "What is in the picture?" hotspots and passage word help. |
| `artFor(item)`                         | Card art for choices, steps, tokens and zones (renderers call `ctx.art.*`), plus "Hear" buttons for listening choices.                                        |
| `question({item, box, handle})`        | Speaking partner bubble, recorder steps, helpers, example compare. Writing helpers, planning strip, checklist. Adaptive offer.                                |
| `feedback({item, attempt, score, el})` | Evidence lens, soft chime, a gentle highlight on the right card.                                                                                              |
| `tools(details)`                       | Sound switch in the Tools panel.                                                                                                                              |

## Scaffold model (`scaffold.js`)

`scaffoldFor({ band, mode, fade })` is the only place that decides supports. `band` is the item's practice band
(`meta.band`). The bank deliberately has no WIDA level 1–6 tags, so the bands carry the brief's levels: early ≈ 1–2,
building ≈ 3–4, strong ≈ 5–6.

|                                                                                        | early                             | building         | strong                     | test simulation (any band)                          |
| -------------------------------------------------------------------------------------- | --------------------------------- | ---------------- | -------------------------- | --------------------------------------------------- |
| Choice pictures                                                                        | large cards                       | small cards      | text only                  | same as learning mode (pictures belong to the item) |
| "Hear" on choices (listening)                                                          | yes                               | yes              | no                         | no                                                  |
| Key words                                                                              | open                              | behind a summary | none                       | none                                                |
| Sentence frame                                                                         | open; writing shows starter tiles | behind a summary | none (Support ladder only) | none                                                |
| Planning strip (writing)                                                               | no                                | optional         | optional                   | none                                                |
| Word help, hotspots, evidence lens, captions, example compare, checklist while working | yes                               | yes              | yes (no glosses)           | none                                                |

`fade: 1` is the adaptive offer. It shows supports one band lighter but never removes the item's own pictures.

## Interaction primitives

All of them work with a keyboard and by touch. None needs a drag; real drag and drop stays as an extra path.

- **Picture-choice cards:** the existing radio and checkbox inputs with art inside the label. Arrow keys and the
  cross-out tool work as before.
- **Sequence strip:** the existing ordering list with a picture per step, and Up/Down buttons or Alt+Arrow.
- **Picture tokens and zones:** the existing select-then-place engine (matching, sorting) with art in the buttons.
- **Scene hotspots:** "What is in the picture?" opens a button per object. Pressing a button, or the object itself,
  lights the object up and says its name.
- **Tap-a-word glosses:** a dotted underline on the first use of a glossed word, plus a "Word help" list with a real
  button per word. The card shows the definition, a "Hear it" button and a "Show in Spanish" button. Spanish stays
  hidden until asked for, and the feature is off in test simulation.
- **Sentence builder:** starter tiles taken from the item's own frame. Tapping one adds it at the cursor. Nothing
  enters the writing unless the learner presses it.
- **Planning strip:** Who, What, Where, When and Why notes, saved with the session. Each note gets a soft tick when
  its words show up in the writing.
- **Recorder steps:** Get ready, Think, Talk, Listen back and Saved. They follow the recorder's real state machine.

## Feedback layer

After a right answer, or after the last try, the evidence quote is highlighted in the passage or transcript (the
transcript opens) and the feedback says where to look. After a miss with tries left, only the paragraph that holds
the evidence gets a soft outline ("Look again at paragraph 3"); the sentence isn't marked. A right answer gets a
two-note chime (switchable in Tools) and a small lift. Under reduced motion all motion is removed. The high-contrast
theme and forced colours have their own rules.

## Adding an item with pictures (checklist)

1. Pick or draw the scene or cards (keep to the style rules, and picture every part or none).
2. Add the entries to `pictures.json`. Copy evidence quotes from the stimulus; don't retype them.
3. Run `node --test tools/acc-picture.test.mjs`, then `node tools/acc-picture-e2e.mjs`.
4. Look at the item in both modes at 375 px and 1280 px.
5. Run `node tools/sync-access-shell.mjs` (cache hashes and the service worker), then commit.

## Not done here (by design)

- **New item types** (match-the-caption, select-the-detail) would be new assessment content. The bank's content
  rules require human review for that, so no such items were added.
- **Rive.** It was considered and not used. Scenes need addressable DOM objects for hotspots, screen-reader names and
  evidence highlighting, and the partner only needs idle and talking states, so inline SVG is the simplest
  sufficient tool.
- **Home-language glosses** are Spanish only, because the lab's locales are English and Spanish.
