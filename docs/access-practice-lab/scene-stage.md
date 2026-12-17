# Scene Stage

A picture the learner acts on: put things in place, follow a path, or build a scene. It sits on top of an existing
activity. The activity file does not change, its own question still decides the result, and "Show as text" brings the
original page back. If the stage cannot load, the original page is what the learner sees.

| File | Job |
| --- | --- |
| `access-practice-lab/content/scene-stages.json` | one descriptor per activity id |
| `src/scene-stage/registry.js` | the ids that have a scene (the only part every activity page loads) |
| `src/scene-stage/answer.js` | grading and moves: ids and order only, no DOM |
| `src/scene-stage/stage.js` | the picture, places, tray, keyboard, drag, messages |
| `src/scene-stage/index.js` | puts a stage on an activity page |
| `src/scene-stage/sets.js`, `art/*.js` | the drawn picture sets |

Descriptors are kept out of the activity objects because `tools/access-lab-integrity.mjs` pins every activity by hash.

## Descriptor

```json
"activity-id": {
  "type": "scenePlace",
  "set": "classroom35",
  "job": { "en": "Put the book where she asks.", "es": "..." },
  "spots": [{ "id": "shelf", "en": "on the shelf under the window", "es": "...", "many": false }],
  "pieces": [{
    "id": "book", "en": "the book", "es": "el libro",
    "answer": "shelf",
    "see": { "en": "Yes. The book is on the shelf.", "es": "..." },
    "notes": { "desk": { "en": "Why this place is not right yet.", "es": "..." } }
  }],
  "hear": ["One sentence, exactly as in the activity's script."],
  "hint": { "en": "Listen for the place word.", "es": "..." },
  "done": { "en": "What to say or write next.", "es": "..." },
  "keepPicture": false
}
```

- `scenePlace`: right when every piece is on a spot in its `answer` (a string or a list). A spot holds one piece unless `many`.
- `sceneFollow`: `steps: [{ answer, hear?, cue?, see, hint }]` instead of `pieces`. Right when the taps equal the steps in order.
- `sceneBuild`: no single right answer. `min` pieces, or `stack: true` (an ordered pile), or
  `route: { from, to, links: [[a, b]] }` (any path without jumps). A piece may carry `at: { spot: { en, es } }`, a fact
  about that place.
- Name spots as place phrases ("on the rug") when pieces go there, and as nouns when the learner taps them.
- Do not list spots or pieces in the answer order. `validate:access-lab` checks this, the ids, the Spanish names, and that
  every `hear` line is in the script word for word.
- `keepPicture`: leave the activity's original picture on the page as well.

## On my own

`solo` scenes accept every move and say only where it went. No hint, verdict, printed name, sentence replay, reaction in
the drawing, or Spanish for the practiced words. In the supported mode the first checked move, hint or replay is recorded
as help through the page's `noteHelp`. Answers made with help and on your own are saved under different keys.

## A picture set

```js
export default {
  roomName: {
    w: 640, h: 400,
    picture: "pictures/file.svg",            // or base: () => svgString
    spots: { shelf: { box: [x, y, w, h], at: [x, y], pin: [x, y] } },   // target, where a piece stands, marker
    piece: (id, spot) => svgString,          // spot is "" in the tray
    live: ({ placed, trail, list, react }) => svgString,
    under: (state) => svgString,             // optional, drawn behind the pieces
    start: "school", road: (a, b) => points, walker: (dir) => svgString,   // optional, for paths
  },
};
```

`react` is false on my own: never draw a right or wrong result unless it is true. Make a spot at least 44px wide when the
picture is 358px wide (about 79 units in a 640 unit picture), and keep spots apart.

## Checks

```bash
node tools/validate-access-lab.mjs
node --test tools/access-scene-stage.test.mjs
SHOTS=/some/folder node tools/access-scene-stage-e2e.mjs   # real browser; look at the pictures
```
