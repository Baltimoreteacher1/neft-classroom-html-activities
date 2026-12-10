# English Essentials (`/essentials`)

A short, self-paced course for newcomers (WIDA levels 1–2, K–8). It has six topics with three lessons each, and each
lesson shows one item per screen. The exercise kinds follow the common newcomer-ELD shapes: hear and choose, picture to
word, sentence frames, labeling a scene, building a word, building a sentence, reading a card, short dialogues,
dictation, picture talk and picture writing. Every item, picture choice and character is the site's own.

## Files

| File                               | Role                                                                                         |
| ---------------------------------- | -------------------------------------------------------------------------------------------- |
| `src/content/essentials.js`        | Topics, lessons, items, guides. Item fields are documented at the top. Emoji live here only. |
| `src/essentials/engine.js`         | Pure rules: answer checks, seeded tile order, stars, progress record, writing checklist.     |
| `src/essentials/items.js`          | Markup for one item screen. No state, no events.                                             |
| `src/views/essentials.js`          | Course map, lesson player, completion, certificate. Repaints only the stage on each tap.     |
| `essentials.css`                   | `es-` styles.                                                                                |
| `tools/access-essentials.test.mjs` | Content contract and engine tests (`npm test`).                                              |

## Where students find it

- Student Hub (grades 3–8 and K–3): the first link in each skill's row of places, opened at `?skill=<Skill>`, which marks
  the lessons that practice that skill and points "Start here" at the first unfinished one.
- K–3 band home: a card in the Phonics group.
- Search and the site directory (`essentials` in `src/sitemap.js`, not pinned to the main menu).

## Rules

- No timers. A wrong choice is ruled out (struck through) and the item continues; the answer is never printed on a miss.
  Tiles keep the correct beginning and return the rest. Dictation gives the first letter after two misses, and shows the
  answer only after three, which the learner must then type.
- Stars: 3 with no misses, 2 with one or two, 1 otherwise. Speaking and writing never cost a star.
- Writing feedback is a checklist: sentence count, capitals, end marks, a capital I, and the key words. There is no AI
  and no grade.
- Recordings stay in the tab as object URLs and are never saved or sent. The certificate name is stored on this device
  only.
- Progress is stored in `localStorage` under `accessPracticeLab:v1:essentials` and repaired on read (`readRecord`).
- Directions and chrome are bilingual through `I.T`. The English being practiced stays in English, marked `lang="en"`.

## Adding a lesson

Add it to a topic in `src/content/essentials.js`, then run `node --test tools/access-essentials.test.mjs` and
`node tools/sync-access-shell.mjs`. Pictures must exist (`vv:<id>` in `pictures/visual-vocab/`, `img:<file>` in
`pictures/`). For a `label` item, place spots by looking at the scene; x and y are percentages of the picture.
