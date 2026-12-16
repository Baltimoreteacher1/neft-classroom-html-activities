# Writing and reviewing a lesson pack

A pack is one JSON file in `tools/lp/data/packs/`. The pages, the student handout, the projector view, the Word file and the teacher notes are all made from it. You can revise or add a pack without writing code.

All eight packs were released by the site owner on 2026-12-16. That is a decision to publish, not a review: none of the six reviews has been recorded, and each teacher page says so. The Spanish still needs a native speaker.

## What readers see, and when

| Pack | Preview build | Production |
| --- | --- | --- |
| `"status": "candidate"` | Shown, with a "not reviewed by a person" banner | Not shown anywhere |
| `"status": "released"` with a current `release` record | Shown | Shown. The teacher page says which checks are open |
| `"status": "approved"` with six current reviews | Shown | Shown |
| `"status": "approved"` with a missing or out-of-date review | Shown, with the banner | Not shown. The check also fails |

Everything under `teacher` is served only when a teacher opens the notes. It never goes into a page, the pack list or a browser script. It is separate, not locked: the free beta has no accounts, so anyone can open the notes. The repository test looks for teacher text in the student and teacher pages and fails if it finds any.

## Revise a pack

1. Open `tools/lp/data/packs/<id>.json`.
2. Change the words between the quotation marks. Change the English and the Spanish together.
3. Add 1 to `revision`. A teacher's saved week remembers the revision it was made from.
4. If you changed a number, change it in the student text, in `teacher.answerKey`, in `teacher.sampleResponses` and in `teacher.checks`.
5. Run the checks:

   ```sh
   node tools/lp/packs/validate.mjs
   node --test tools/lp/packs/packs.test.mjs
   ```

6. Any change, even one letter, makes all earlier reviews out of date. A released or approved pack leaves production until it is released or reviewed again. Set `status` back to `candidate` while you work.

Do not change `id` after a pack has been used. Saved weeks and shared links depend on it.

## Add a pack

1. Copy the pack closest to yours and give the copy a new name. The file name and `id` must match: lowercase letters, numbers and hyphens.
2. Set `revision` to 1, `status` to `candidate` and `reviews` to `{}`.
3. Every pack belongs to a four-week plan, named in `progression`. A plan has exactly one pack for each of weeks 1 to 4, one for each subject, and all four language skills together. The two plans today are full. To add to them, replace a pack. To start a new plan, add it to `_progressions.json` and write all four packs. The check fails until the plan is complete.
4. Run the checks above. Each message names the field to fix. The tests also work out the numbers in the current packs again from the student text. Ask a developer to add your pack's numbers there.

## The fields

| Field | What to write |
| --- | --- |
| `title`, `topic`, `contentObjective`, `languageObjective` | `en` and `es` |
| `grades`, `cluster`, `subject`, `domains`, `klu` | Where the pack fits. The pack filters use these |
| `minutes` | The sum of the session minutes |
| `prerequisites`, `materials` | Matching lists in `en` and `es` |
| `sessions` | Three or four. The first is a start of 10 to 15 minutes. One is `talk`, one is `write` or `transfer`, one is `check` |
| `sessions[].refs` | Ids of activities already on the site. The check fails if one does not exist |
| `supports` | `demand` says what stays the same for everyone. `pictures`, `frames` and `independent` say how the help differs. Do not make the task easier in one of them |
| `vocabulary` | Term, plain definition, and both in Spanish. `icon` is optional |
| `family` | Short directions and steps in `en` and `es` |
| `alignment` | Only a code you are sure of, with its official `https` source. Keep `"status": "unverified"` until a person checks it |
| `rights` | Who made the text, pictures and numbers. Say so when the numbers are invented |
| `preview` | A short sample response and what to look for. These are public, so do not put an answer here |
| `teacher` | Notes for each session, three sample responses, answer key, common mix-ups, evidence guide, and how students say it again after feedback |
| `teacher.checks` | The math in the pack as statements, such as `"3/4 < 5/6"`. The check works each one out exactly |

Student blocks are `passage`, `table`, `listen`, `questions`, `frames`, `organizer`, `checklist`, `lines` and `diagram`. Copy one from a pack that already uses it. Type three underscores for a blank. A `diagram` is drawn from its numbers (`bars`, `loop` or `map`), so you change the data and not a picture. Its `alt` text must match the data.

Write Spanish for students with *tú* and for teachers with *usted*. Use plain words. Do not write HTML, and do not use an em dash. Do not claim that a pack raises scores or that WIDA endorses it.

## Review and approve a pack

Six reviews are needed. One person may do more than one if they are qualified for each.

| Review | The question to answer |
| --- | --- |
| `language` | Is the English clear and right for the grades and levels? |
| `spanish` | Does a native speaker find the Spanish correct and natural? Include the Spanish in the teacher notes, which is only in the JSON file |
| `subject` | Are the facts, numbers, answer key and sample responses correct? |
| `accessibility` | Do the pages work with a keyboard, a screen reader, large text and on paper? |
| `alignment` | Does each code match its official source, and does the task do what the code says? |
| `rights` | May we use everything in the pack? |

1. Finish all text changes first.
2. If the alignment reviewer agrees with a code, change its `status` to `verified`. Do this before the next step, because it changes the pack.
3. Get the fingerprint of the exact text: `node tools/lp/packs/validate.mjs --hash <id>`
4. Each reviewer reads the pack and adds their own record under `reviews`:

   ```json
   "spanish": { "reviewer": "Full name", "role": "Their role", "date": "2027-01-15", "hash": "the fingerprint from step 3" }
   ```

5. When all six are recorded, set `status` to `approved` and run the checks.

A review must be by a person. The check refuses the name of an AI model, but it cannot tell whether a person really read the pack. Never record a review for someone else. The records are kept in this repository, so use a name the reviewer agrees to share.

The Spanish and subject reviews can also be read in the review queue on your own computer: run `LP_PREVIEW=1 npm run generate:lp-review` and open `/access-teacher/review/` from a local server. Run `npm run generate:lp-review` again before committing, because the public queue must not list draft packs. A decision there does not approve a pack: the record in the JSON file does.

## Release a pack before its reviews

Only the site owner decides this. Finish the text, run the checks, then add the fingerprint from `--hash`:

```json
"status": "released",
"release": { "by": "site-owner", "date": "2026-12-16", "hash": "the fingerprint" }
```

Any later edit ends the release, so make a new one. When all six reviews are recorded, change the status to `approved` and remove `release`. Published packs are in the review queue at `/access-teacher/review/`; run `npm run generate:lp-review` after a change.

Teacher notes need `WORKSPACE_PACK_NOTES = "1"`, set in `wrangler.toml`. They are not locked: anyone can ask for them.
