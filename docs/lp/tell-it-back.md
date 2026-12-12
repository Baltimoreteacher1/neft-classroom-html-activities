# Tell it back (retell step)

One short step after the questions of every reading and listening set: the student says the big idea in their own
words, uses a word from the set, hears it back, checks it, and saves it on the device. It is the language-production
step the 2026-12 enhancement review found missing ("nothing asked a student to use the set's own words again").

## Where it lives

| Piece | Path |
| --- | --- |
| Renderer, word chips, print sheet, client data | `tools/lp/site/retell.mjs` |
| Runtime (chips, timer, read-back, save) | `lp/assets/retell.js` |
| Pure rules (word count, words used, support fade, record cleaning) | `lp/assets/retell-model.js` |
| Styles | `lp/assets/retell.css` |
| Mounted by | `tools/lp/site/practice.mjs` (`setPage`, reading and listening only) |
| Scripts, styles and data | `tools/lp/site/routes.mjs` |
| Tests | `tools/lp/retell.test.mjs` (pure, every set), `tools/lp/retell-e2e.mjs` (browser) |

## What the student does

1. **Say it out loud: 30 seconds.** A private timer, no recording, no microphone. The prompt says what to do.
2. **Write it.** Three prompts follow the set's Key Language Use (Narrate, Inform, Explain, Argue). The set's own
   glossary words are chips: tap one to hear it and put it in the answer.
3. **Hear it back.** The device voice reads the retell, so the student hears their own sentence.
4. **Check it.** Three self-checks: the topic, one detail, one word from the set.
5. **Save it.** The record stays in `localStorage` under `lp:retell:<setId>`.

## Rules the build and tests hold

- **Generated, never authored twice.** Prompts come from the set's Key Language Use; chips come from its glossary and
  pictures. Nothing is separately written, so nothing can disagree with the set.
- **No answer leak.** The panel and the print sheet quote no passage sentence and no script line
  (`retell.test.mjs` checks every reading and listening set). That is why the step is safe on listening sets, where the
  Word Lab stays locked until the questions are finished.
- **No score.** There is no percentage, level or WIDA claim. The count says how many words the student wrote and how
  many of the set's words they used; it is encouragement, not a grade.
- **Supports fade and return.** Full frames (topic, detail, word) → light frames (topic, detail) → on my own. The next
  visit opens light only after a completed retell with 25+ words and 2+ set words. The three buttons are always there,
  so a student can bring every frame back.
- **Local only.** No network call, no upload, no analytics. "Clear my progress" on My practice removes the record.
- **Complete without JavaScript.** The prompts, frames, words, text area and print sheet are in the HTML. The script
  adds the chips, the timer, read-back, the fade and the save.
- **Print.** The set's print output carries a Tell it back sheet: the prompts, a word box and five ruled lines. The
  interactive card is `no-print`.
- **English and Spanish.** Every interface string is in `tools/lp/data/i18n.json`; G-12 checks both languages.
- **Offline.** `lp/sw.js` precaches the runtime and model (`lp-front-v32`); the styles are cached on first use like every other versioned asset.

## Storage

`lp:retell:<setId>`:

```json
{ "v": 1, "draft": "…", "words": 26, "used": ["absorb", "surfaces"], "checklist": [true, false, true], "support": "full", "doneAt": 1765… }
```

`cleanRecord` in `retell-model.js` drops a wrong version, removes words that are not the set's, clamps the draft to
4000 characters, and turns a tampered field into a safe default. A missing or malformed record is a fresh step.

## Checks

```bash
node --test tools/lp/retell.test.mjs
node tools/lp/retell-e2e.mjs
npm run validate:lp
npm run check:lp
```

The browser check covers: the step on a reading set, a chip, the count, save and reload, the support fade and its
return, the finish screen's link and focus, My practice, Spanish, 390 px overflow, keyboard order, axe (zero serious or
critical) and console errors.
