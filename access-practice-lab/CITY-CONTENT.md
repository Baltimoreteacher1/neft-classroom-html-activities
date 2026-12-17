# Bridge City content contract

Bridge City is the Path: one guided route per grade band (`k-1`, `2-3`, `4-5`, `6-8`), 60 episodes each, 240 in all.
Code: `src/bridge-city/`. Page: `/access-practice-lab/path/<band>[/<episode>]`. Bare `/path` is still My Language Path.
Gate: `npm run validate:city-episodes` (add `-- --band 4-5 --partial` while a band is being written).

## The shape

- 12 Road weeks = 12 weeks of 5 episodes. Season 1 = weeks 1–4, season 2 = weeks 5–8, season 3 = weeks 9–12.
- Episode file: `content/city/episodes/<band>/<season>/<nn>.json`, `nn` = 01–20. Episode 20 of each season is the finale.
- Story first: read `content/city/bibles/world.md` and `content/city/bibles/<band>.md`. No episode may contradict them.
- An episode is 2–4 minutes: `open` panels → `task` (closed, understand) → `line` (the learner's own language) →
  `strong` or `weak` panels → `end` panels. The `line` decides the branch. A wrong answer gets a hint and the story waits.
- The need at the end of `open` must be one only language can meet: a warning, a direction, a label, a reason, a kind word.
- The `line` changes something the next panel shows. `strong` and `weak` must show different results: with a weak line the
  listener half understands (goes to the wrong stall, brings one lantern and not three). Never shame, never a punishment.
- `end` shows the consequence, then a small question that makes tomorrow interesting.

Two-language text is a pair: `["English", "Español"]`. Spanish is natural Latin American Spanish, `tú` to children,
`usted` to families, sentence case, ¿ ¡ and accents correct.

## Episode JSON

```json
{
  "id": "s1-01", "band": "4-5", "season": 1, "n": 1, "week": 1,
  "title": ["The first stone", "La primera piedra"],
  "klu": "narrate",
  "domain": "Listening",
  "activity": "g35-l-a-morning-order",
  "open": [
    { "at": "bridge", "time": "rain", "cast": [["mateo", "point"], ["okafor", "think"]], "props": ["stone", "lantern"],
      "alt": ["Mateo points at a broken bridge in the rain. Mr. Okafor looks at it.", "Mateo señala un puente roto bajo la lluvia. El señor Okafor lo mira."],
      "t": ["The storm is over, but the bridge is in pieces.", "La tormenta terminó, pero el puente está en pedazos."],
      "say": ["okafor", "Every stone had a sentence on it.", "Cada piedra tenía una oración."] }
  ],
  "task": {
    "type": "choose",
    "clip": ["okafor", "First we find the stones. Then we clean them.", "Primero buscamos las piedras. Luego las limpiamos."],
    "ask": ["What do they do first?", "¿Qué hacen primero?"],
    "options": [
      { "id": "a", "t": ["Find the stones", "Buscar las piedras"], "ok": true },
      { "id": "b", "t": ["Clean the stones", "Limpiar las piedras"], "hint": ["That comes after. Listen for the word first.", "Eso va después. Escucha la palabra first."] }
    ],
    "hint": ["Listen again for the word first.", "Escucha otra vez la palabra first."]
  },
  "line": {
    "mode": "write",
    "ask": ["Write the sentence for the first stone. Tell what happened, in order.", "Escribe la oración de la primera piedra. Cuenta qué pasó, en orden."],
    "frame": "First, ___. Then ___.",
    "bank": ["storm", "bridge", "first", "then"],
    "min": 6,
    "need": [
      { "id": "order", "label": ["an order word", "una palabra de orden"], "any": ["first", "then", "next", "after", "finally"] },
      { "id": "what", "label": ["what happened to the bridge", "qué le pasó al puente"], "any": ["bridge", "storm", "stone*", "broke*", "fell"] }
    ],
    "samples": { "strong": "First, the storm came. Then the bridge broke.", "weak": "The bridge broke." },
    "hint": ["Tell two things that happened. Use first and then.", "Cuenta dos cosas que pasaron. Usa first y then."]
  },
  "strong": [ { "…panel…": "" } ],
  "weak": [ { "…panel…": "" } ],
  "end": [ { "…panel…": "" } ],
  "words": [ { "w": "stone", "es": "piedra", "def": ["a piece of rock", "un pedazo de roca"], "pic": "stone", "ex": "The stone is heavy." } ],
  "home": { "q": ["What is something old that your family keeps?", "¿Qué cosa antigua guarda su familia?"], "frame": "My ___ said that ___." },
  "item": "lantern",
  "sum": ["A storm broke the bridge. The friends find the first stone.", "Una tormenta rompió el puente. Los amigos encuentran la primera piedra."]
}
```

### Panels
`at`, `time`, `cast` (1–3 of `[character, pose]`), `props` (0–3) use only the names in `src/bridge-city/names.js`.
Tilo the fox has no pose rule: use `stand`, `cheer`, `think` or `point`. `say` is optional: `[character, English, Español]`,
and the speaker must be in the cast. `open` 3–4 panels, `strong` 1–2, `weak` 1–2, `end` 1–2.

### Tasks (`task.type`)
Every task has `ask`, `hint` and, for Listening, `clip` `[who, en, es]` (heard first; opening the words counts as help). For
Reading use `text: ["English", "Español"]`, a short sign, note, chart in words or letter. Clip or text holds the evidence.
- `choose`: 3 options (2 in `k-1` allowed), one `ok`, every wrong one with its own `hint`. Options in `k-1` may add `pic` (a prop).
- `order`: 3–4 `items` `{id, t, pic?}` listed in the right order (the page mixes them).
- `sort`: `bins` `[{id, t}]` (2) and 4–6 `items` `{id, t, bin}`.
- `evidence`: `sentences` (3–5 English strings) and `ok` (indexes): tap the sentence that proves it.
- `fix`: `tokens` (English words), `at` (index of the wrong word), `to` (the right word), `choices` (3, with `to`), one error only.

### Lines (`line.mode`)
All have `ask` and `hint`. The answer must never appear in `ask`, `hint`, the title, the alt text or the frame.
- `write` / `speak`: `frame`, `bank` (3–6), `min` words, `need` (2–3 ideas, each with an `any` list, `*` = any ending) and
  `samples`. The gate runs the page's own judge on both samples. `speak` uses the recorder and the learner's own check of
  each need; nobody claims to have heard it.
- `choose` (`k-1`, sometimes `2-3`): 3 `options` `{id, t, q: "strong"|"weak"|"off", hint}`: what you would say. `off` needs a hint.
- `build` (`k-1`, `2-3`): `tiles` (3–8 words), `strong` (accepted sentences) and `weak` (shorter, understandable ones), as plain strings.

Accept every reasonable answer: think of five things a real student would write and make sure `any` catches them.

### Language by band
| Band | Words per panel (English) | Task text or clip | `min` | Modes |
| --- | --- | --- | --- | --- |
| `k-1` | up to 12 | up to 16 | – | `choose`, `build`, `speak` (no typing, ever) |
| `2-3` | up to 22 | up to 40 | 4–7 | `build`, `write`, `speak`, a few `choose` |
| `4-5` | up to 35 | up to 70 | 6–12 | `write`, `speak` |
| `6-8` | up to 45 | up to 110 | 10–20 | `write`, `speak` |

Each week: the Road week's Key Language Use and focus, at least 3 of the 4 domains, at least 2 task types, at least 2 line
modes over two weeks. `activity` is an id from that Road week, offered as "more practice" (never required).
`words`: 3 key words from the episode, useful outside it, no repeats inside a season.

## Honesty and care
- No levels, scores, streaks, timers, points or "perfect". No claim that a listener graded the learner.
- No baby talk above grade 1. Humour comes from the story. Characters solve problems by talking, asking and explaining.
- People are people, not their countries. Names, food and languages appear because they are part of the day.
- Nobody is mocked for an accent or an error. No danger to children, no villains, no romance, no brands, no religion taught.
- Plain sentences. No "not X but Y", no slogans, no stacked adjectives.

## Files and budget
`dist` must stay under 19,000 files (the gate fails above that; it was 18,000 until the audio and the memorable moments took the build to 18,256). Panels are drawn in the page from one art kit, so an
episode ships no picture file. `tools/city/pack.mjs` packs each season's episodes into one JSON for the site, and
`tools/city/narrate.py` makes one English and one Spanish audio file per episode, so an episode costs two files.

## Keepsakes: time capsule and My Year (flags `memorable_time_capsule`, `memorable_my_year`)
Code: `src/bridge-city/capsule.js` (rules, device record), `capsule-ui.js` (rooms), `book.js` (books), `keepsakes.css`. Rooms: `/path/<band>/capsule`, `/year`, `/classbook[/demo]`.
- The capsule is one sentence, text only, in its own device key (`accessPracticeLab:v1:bcCapsule`). It is not in the city record, the ledger, the Passport code, My window or Tilo's facts. Grades K–1 have no capsule (no typing in K–1).
- A season has ended when its finale is done or 20 school days passed. The capsule then opens beside the newest sentence the learner wrote alone (independent, not spoken, a `write` episode) after the sealing, from that season only. The pair is kept at the first opening. With no such sentence the capsule stays sealed and does not run out.
- The checker names only: a link word the first sentence lacked (a fixed list, never "like" or "should"), a longest sentence 3 or more words longer, and an error pattern found in the first sentence and not the new one ("again" only when another earlier text shows it too). No score. When nothing differs it says so.
- My Year: the learner's My window picks, else up to 8 independent strong-path sentences, gold word cards, season postcards, capsule pages. Other features add pages with `addBookSource` in `book.js`.
- The class book holds no roster: this device has no per-student data. It prints this device's own work, or a labelled example class of four made-up students. Print sets no paper size, so A4 and Letter both work.
