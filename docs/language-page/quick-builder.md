# Quick Builder and Class Quests

Two pilot features of The Language Page. Both are off until their flag is on (`shared/flags/registry.js`).
Preview: add `?pilot=pilot-all` to any lab page; `?pilot=off` ends the preview.

## Quick Builder (`quick_builder`)

`/access-practice-lab/quick-builder` turns a teacher's word list into four games: Word Jeopardy, Mystery Word, Word
Search and Word Tiles.

- **Device only.** Nothing is uploaded. A set is shared as a file (`*.words.json`) or a link whose part after `#` holds
  the whole set. A browser does not send that part to a server.
- **No invented meanings.** A word with no definition is marked, and the site's glossary may offer one. The teacher must
  mark every definition as checked before anything can be shared. A file that is opened starts unchecked again.
- **Limits** (`src/quick-builder/set.js`): 4 to 30 words, 30 characters a word, 160 a definition, 140 an example.
  Text with blocked words, links, email addresses or phone numbers cannot be shared.
- **Words left out of a game are named** with the reason (a space, ñ, too long, no example sentence).

| File in `src/quick-builder/` | Job |
| --- | --- |
| `parse.js` | pasted text to rows |
| `set.js` | shape, limits, review rules, strict reader for files and links |
| `codec.js` | link code and file |
| `content.js` | each game's content shape, and which words fit each game |
| `store.js` | drafts and opened sets under `accessPracticeLabLocal:v1:*` |
| `builder.js`, `play.js`, `tiles.js` | teacher page, student page (`/quick-set`), Word Tiles |
| `live.js` | `liveItemsFromSet(set)`: the same set as Live Class items |

The keys are outside `accessPracticeLab:v1:` on purpose: that prefix is copied to a student's class and Passport code.
"Start everything fresh" and class sign-out clear them.

The three studio games run in `src/views/games.js` through `ctx.custom`: `{ id, content, back, doneHTML, read, write }`.

## Class Quests (`class_quests`)

A quest is a class goal (`settings.goal`) with one of four kinds (`activities`, `spoken`, `texts`, `words`), a target and
the Monday of its week. Teachers set it in the class panel. Students see it on My class; `/class/quest?code=ABC234` is the
big-screen view. There is no new table and no migration.

- A student's device sends its counts for the quest's week in `summary.quest`, only while the class has a quest. The
  server accepts whole numbers from 0 to 200 for each kind.
- `info`, `digest` and `roster` replies carry the class total and never a student's quest counts.
- Counts: `activities` = activities and studio games finished; `spoken` = speaking results or recordings (the larger
  number); `texts` = Reading results; `words` = words right in the word trainer plus rounds of the word games.
- In a very small class a change in the total can show who practiced. The teacher form says so.

## Checks

```sh
node --test tools/access-quick-builder.test.mjs tools/access-class-quests.test.mjs
node tools/access-quick-builder-e2e.mjs   # SHOTS=<dir> saves screenshots
node tools/access-class-quests-e2e.mjs
```

All Spanish is a draft that nobody has reviewed.
